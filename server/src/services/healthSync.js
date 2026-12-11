import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';

/**
 * Recompute a service's health status from its active (non-resolved) incidents.
 * Critical active incident -> outage
 * High/medium active incident -> degraded
 * Otherwise -> operational
 */
export async function syncServiceHealth(serviceId) {
  const activeIncidents = await Incident.find({
    service: serviceId,
    status: { $ne: 'resolved' }
  }).select('severity');

  let nextStatus = 'operational';
  if (activeIncidents.some((inc) => inc.severity === 'critical')) {
    nextStatus = 'outage';
  } else if (activeIncidents.some((inc) => inc.severity === 'high' || inc.severity === 'medium')) {
    nextStatus = 'degraded';
  }

  await Service.findByIdAndUpdate(serviceId, { status: nextStatus });
}
