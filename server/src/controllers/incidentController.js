import { Incident, INCIDENT_STATUSES } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { syncServiceHealth } from '../services/healthSync.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginationMetadata, parsePagination } from '../utils/pagination.js';

export const listIncidents = asyncHandler(async (req, res) => {
  const { status, severity, serviceId, search } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (status) filter.status = status;
  if (severity) filter.severity = severity;
  if (serviceId) filter.service = serviceId;
  if (search) {
    filter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { assignee: { $regex: search, $options: 'i' } }
    ];
  }

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate('service', 'name environment status owner')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Incident.countDocuments(filter)
  ]);

  res.json({
    success: true,
    count: total,
    pagination: paginationMetadata(page, limit, total),
    data: incidents
  });
});

export const getIncidentById = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id)
    .populate('service', 'name environment status owner')
    .lean();

  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  res.json({ success: true, data: incident });
});

export const createIncident = asyncHandler(async (req, res) => {
  const { title, description, service: serviceId, severity, assignee } = req.body;

  const serviceDoc = await Service.findById(serviceId);
  if (!serviceDoc) {
    throw new AppError('Referenced service does not exist', 404);
  }

  const incident = await Incident.create({
    title,
    description,
    service: serviceId,
    severity,
    assignee: assignee || 'Unassigned',
    status: 'investigating',
    timeline: [
      {
        message: 'Incident reported and investigation started.',
        status: 'investigating',
        author: assignee || 'On-Call Engineer'
      }
    ]
  });

  await syncServiceHealth(serviceId);

  const populated = await incident.populate('service', 'name environment status owner');
  res.status(201).json({ success: true, data: populated });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  const { title, description, severity, status, assignee, rootCause } = req.body;
  const previousStatus = incident.status;

  if (title !== undefined) incident.title = title;
  if (description !== undefined) incident.description = description;
  if (severity !== undefined) incident.severity = severity;
  if (assignee !== undefined) incident.assignee = assignee;
  if (rootCause !== undefined) incident.rootCause = rootCause;

  if (status !== undefined) {
    if (!INCIDENT_STATUSES.includes(status)) {
      throw new AppError('Invalid incident status', 400);
    }
    incident.status = status;
    if (status === 'resolved' && !incident.resolvedAt) {
      incident.resolvedAt = new Date();
    } else if (status !== 'resolved') {
      incident.resolvedAt = null;
    }

    if (status !== previousStatus) {
      incident.timeline.push({
        message:
          status === 'resolved' && rootCause
            ? `Incident resolved. Root cause: ${rootCause}`
            : `Status changed from ${previousStatus} to ${status}.`,
        status,
        author: assignee || incident.assignee || 'On-Call Engineer'
      });
    }
  }

  await incident.save();
  await syncServiceHealth(incident.service);

  const populated = await incident.populate('service', 'name environment status owner');
  res.json({ success: true, data: populated });
});

export const addTimelineUpdate = asyncHandler(async (req, res) => {
  const { message, status, author, rootCause } = req.body;
  if (!message || !message.trim()) {
    throw new AppError('Timeline update message is required', 400);
  }

  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  const nextStatus = status || incident.status;
  if (!INCIDENT_STATUSES.includes(nextStatus)) {
    throw new AppError('Invalid incident status', 400);
  }

  incident.status = nextStatus;
  if (nextStatus === 'resolved') {
    incident.resolvedAt = incident.resolvedAt || new Date();
    if (rootCause) {
      incident.rootCause = rootCause;
    }
  } else {
    incident.resolvedAt = null;
  }

  incident.timeline.push({
    message: message.trim(),
    status: nextStatus,
    author: author?.trim() || incident.assignee || 'On-Call Engineer'
  });

  await incident.save();
  await syncServiceHealth(incident.service);

  const populated = await incident.populate('service', 'name environment status owner');
  res.status(201).json({ success: true, data: populated });
});

export const deleteIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  const serviceId = incident.service;
  await incident.deleteOne();
  await syncServiceHealth(serviceId);

  res.json({ success: true, message: 'Incident deleted' });
});
