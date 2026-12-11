import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardAnalytics = asyncHandler(async (_req, res) => {
  const [services, incidents] = await Promise.all([
    Service.find().select('status environment').lean(),
    Incident.find().select('status severity createdAt resolvedAt').lean()
  ]);

  const totalServices = services.length;
  const operationalServices = services.filter((s) => s.status === 'operational').length;
  const degradedServices = services.filter((s) => s.status === 'degraded').length;
  const outageServices = services.filter((s) => s.status === 'outage').length;

  const activeIncidents = incidents.filter((i) => i.status !== 'resolved');
  const resolvedIncidents = incidents.filter((i) => i.status === 'resolved' && i.resolvedAt);

  const severityBreakdown = {
    critical: activeIncidents.filter((i) => i.severity === 'critical').length,
    high: activeIncidents.filter((i) => i.severity === 'high').length,
    medium: activeIncidents.filter((i) => i.severity === 'medium').length,
    low: activeIncidents.filter((i) => i.severity === 'low').length
  };

  let avgResolutionMinutes = 0;
  if (resolvedIncidents.length > 0) {
    const totalMs = resolvedIncidents.reduce(
      (sum, inc) => sum + Math.max(0, new Date(inc.resolvedAt) - new Date(inc.createdAt)),
      0
    );
    avgResolutionMinutes = Math.round(totalMs / resolvedIncidents.length / 60000);
  }

  res.json({
    success: true,
    data: {
      services: {
        total: totalServices,
        operational: operationalServices,
        degraded: degradedServices,
        outage: outageServices,
        operationalPercent: totalServices > 0 ? Math.round((operationalServices / totalServices) * 100) : 100
      },
      incidents: {
        total: incidents.length,
        active: activeIncidents.length,
        resolved: resolvedIncidents.length,
        avgResolutionMinutes,
        severityBreakdown
      }
    }
  });
});
