import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { connectDB } from './config/db.js';
import { Service } from './models/Service.js';
import { Incident } from './models/Incident.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/incidentpulse';

async function seed() {
  await connectDB(MONGODB_URI);

  await Incident.deleteMany({});
  await Service.deleteMany({});

  const services = await Service.insertMany([
    {
      name: 'Auth Gateway',
      environment: 'production',
      status: 'operational',
      owner: 'Platform Security',
      endpointUrl: 'https://auth.example.dev/health',
      slaTarget: 99.99,
      description: 'Handles OAuth2 token issuance, session validation, and RBAC checks.'
    },
    {
      name: 'Billing Engine',
      environment: 'production',
      status: 'degraded',
      owner: 'Payments Team',
      endpointUrl: 'https://billing.example.dev/health',
      slaTarget: 99.95,
      description: 'Processes subscription invoices, webhooks, and usage metering.'
    },
    {
      name: 'Telemetry Ingestor',
      environment: 'staging',
      status: 'outage',
      owner: 'Observability Squad',
      endpointUrl: 'https://telemetry-stg.example.dev/health',
      slaTarget: 99.5,
      description: 'Collects distributed traces and service heartbeat metrics.'
    },
    {
      name: 'Notification Worker',
      environment: 'production',
      status: 'operational',
      owner: 'Core Infra',
      endpointUrl: 'https://notify.example.dev/health',
      slaTarget: 99.9,
      description: 'Dispatches Slack, webhook, and email alerts for active incidents.'
    }
  ]);

  const now = Date.now();
  await Incident.insertMany([
    {
      title: 'Elevated 502 errors on webhook processor',
      description: 'Stripe webhook retries are timing out after 5s due to connection pool saturation.',
      service: services[1]._id,
      severity: 'high',
      status: 'identified',
      assignee: 'Atharv G.',
      timeline: [
        {
          message: 'Automated alert triggered for >5% 5xx rate on Billing Engine.',
          status: 'investigating',
          author: 'AlertBot',
          createdAt: new Date(now - 55 * 60000)
        },
        {
          message: 'Identified connection pool exhaustion in PgBouncer; scaling pool limit.',
          status: 'identified',
          author: 'Atharv G.',
          createdAt: new Date(now - 25 * 60000)
        }
      ],
      createdAt: new Date(now - 55 * 60000)
    },
    {
      title: 'Telemetry Ingestor queue consumer crash-looping',
      description: 'Staging Kafka consumer pods are OOMKilled on malformed span batches.',
      service: services[2]._id,
      severity: 'critical',
      status: 'investigating',
      assignee: 'Priya S.',
      timeline: [
        {
          message: 'Ingestor health check failing across all 3 staging replicas.',
          status: 'investigating',
          author: 'Priya S.',
          createdAt: new Date(now - 20 * 60000)
        }
      ],
      createdAt: new Date(now - 20 * 60000)
    },
    {
      title: 'JWKS cache refresh latency spike',
      description: 'Brief 400ms latency spike during key rotation window.',
      service: services[0]._id,
      severity: 'low',
      status: 'resolved',
      assignee: 'Atharv G.',
      rootCause: 'Stale-while-revalidate header missing on internal JWKS cache.',
      resolvedAt: new Date(now - 90 * 60000),
      timeline: [
        {
          message: 'Investigating p99 latency spike on /oauth/token.',
          status: 'investigating',
          author: 'Atharv G.',
          createdAt: new Date(now - 120 * 60000)
        },
        {
          message: 'Deployed cache-control patch and verified p99 back under 35ms.',
          status: 'resolved',
          author: 'Atharv G.',
          createdAt: new Date(now - 90 * 60000)
        }
      ],
      createdAt: new Date(now - 120 * 60000)
    }
  ]);

  console.log('Seeded 4 services and 3 incidents.');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
