import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Service } from '../src/models/Service.js';
import { Incident } from '../src/models/Incident.js';

let mongod;
let app;

before(async () => {
  process.env.NODE_ENV = 'test';
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});

beforeEach(async () => {
  await Incident.deleteMany({});
  await Service.deleteMany({});
});

after(async () => {
  await mongoose.disconnect();
  if (mongod) {
    await mongod.stop();
  }
});

describe('IncidentPulse API Integration Tests', () => {
  it('GET /api/health returns ok status', async () => {
    const res = await request(app).get('/api/health').expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('creates, lists, updates, and validates services', async () => {
    const created = await request(app)
      .post('/api/services')
      .send({
        name: 'Auth Gateway',
        environment: 'production',
        owner: 'Platform Security',
        endpointUrl: 'https://auth.example.dev/health',
        slaTarget: 99.99
      })
      .expect(201);

    assert.equal(created.body.data.name, 'Auth Gateway');
    assert.equal(created.body.data.status, 'operational');

    // Duplicate service in same environment -> 409
    await request(app)
      .post('/api/services')
      .send({
        name: 'Auth Gateway',
        environment: 'production',
        owner: 'Platform Security'
      })
      .expect(409);

    // Invalid URL -> 400
    const badUrl = await request(app)
      .post('/api/services')
      .send({
        name: 'Billing API',
        environment: 'production',
        owner: 'Payments',
        endpointUrl: 'ftp://invalid-url'
      })
      .expect(400);

    assert.equal(badUrl.body.success, false);
    assert.equal(badUrl.body.error.message, 'Validation failed');

    const listRes = await request(app).get('/api/services').expect(200);
    assert.equal(listRes.body.count, 1);
  });

  it('manages incident lifecycle, syncs service health, and computes analytics', async () => {
    const svcRes = await request(app)
      .post('/api/services')
      .send({
        name: 'Telemetry Ingestor',
        environment: 'production',
        owner: 'Observability'
      })
      .expect(201);

    const serviceId = svcRes.body.data._id;

    // Create critical incident -> service should become outage
    const incRes = await request(app)
      .post('/api/incidents')
      .send({
        title: 'Ingestor consumer crash-looping',
        description: 'Kafka consumer OOMKilled on malformed batch',
        service: serviceId,
        severity: 'critical',
        assignee: 'Atharv G.'
      })
      .expect(201);

    const incidentId = incRes.body.data._id;
    assert.equal(incRes.body.data.status, 'investigating');
    assert.equal(incRes.body.data.timeline.length, 1);

    const svcAfterIncident = await request(app).get(`/api/services/${serviceId}`).expect(200);
    assert.equal(svcAfterIncident.body.data.status, 'outage');

    // Cannot delete service while active incident exists -> 409
    await request(app).delete(`/api/services/${serviceId}`).expect(409);

    // Post timeline update & resolve incident -> service returns to operational
    const resolvedRes = await request(app)
      .post(`/api/incidents/${incidentId}/timeline`)
      .send({
        message: 'Patched batch parser and restarted pods.',
        status: 'resolved',
        author: 'Atharv G.',
        rootCause: 'Unbounded memory allocation on empty span array'
      })
      .expect(201);

    assert.equal(resolvedRes.body.data.status, 'resolved');
    assert.ok(resolvedRes.body.data.resolvedAt);
    assert.equal(resolvedRes.body.data.timeline.length, 2);

    const svcAfterResolve = await request(app).get(`/api/services/${serviceId}`).expect(200);
    assert.equal(svcAfterResolve.body.data.status, 'operational');

    // Analytics reflects 100% operational & 1 resolved incident
    const analyticsRes = await request(app).get('/api/analytics').expect(200);
    assert.equal(analyticsRes.body.data.services.operationalPercent, 100);
    assert.equal(analyticsRes.body.data.incidents.active, 0);
    assert.equal(analyticsRes.body.data.incidents.resolved, 1);
  });

  it('returns 400 for invalid ObjectId and 404 for missing routes', async () => {
    await request(app).get('/api/services/not-a-valid-id').expect(400);
    await request(app).get('/api/nonexistent-route').expect(404);
  });
});
