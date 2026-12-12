import { Service } from '../models/Service.js';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginationMetadata, parsePagination } from '../utils/pagination.js';

export const listServices = asyncHandler(async (req, res) => {
  const { environment, status, search } = req.query;
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};

  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { owner: { $regex: search, $options: 'i' } }
    ];
  }

  const [services, total] = await Promise.all([
    Service.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Service.countDocuments(filter)
  ]);
  res.json({
    success: true,
    count: total,
    pagination: paginationMetadata(page, limit, total),
    data: services
  });
});

export const getServiceById = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id).lean();
  if (!service) {
    throw new AppError('Service not found', 404);
  }
  res.json({ success: true, data: service });
});

export const createService = asyncHandler(async (req, res) => {
  const { name, environment, status, owner, endpointUrl, slaTarget, description } = req.body;
  const service = await Service.create({
    name,
    environment,
    status,
    owner,
    endpointUrl,
    slaTarget,
    description
  });
  res.status(201).json({ success: true, data: service });
});

export const updateService = asyncHandler(async (req, res) => {
  const allowedFields = ['name', 'environment', 'status', 'owner', 'endpointUrl', 'slaTarget', 'description'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
    if (updates.endpointUrl !== undefined) {
      updates.endpointHealth = 'unknown';
      updates.endpointLastCheckedAt = null;
      updates.endpointLastStatusCode = null;
      updates.endpointLastError = '';
    }
  }

  const service = await Service.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true
  });

  if (!service) {
    throw new AppError('Service not found', 404);
  }

  res.json({ success: true, data: service });
});

export const deleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) {
    throw new AppError('Service not found', 404);
  }

  const activeCount = await Incident.countDocuments({
    service: service._id,
    status: { $ne: 'resolved' }
  });

  if (activeCount > 0) {
    throw new AppError(
      'Cannot delete a service with active incidents. Resolve or reassign them first.',
      409
    );
  }

  await Incident.deleteMany({ service: service._id });
  await service.deleteOne();

  res.json({ success: true, message: 'Service deleted' });
});
