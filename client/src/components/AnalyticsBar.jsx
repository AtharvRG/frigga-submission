import { Activity, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';

export function AnalyticsBar({ analytics }) {
  const services = analytics?.services || {
    total: 0,
    operational: 0,
    degraded: 0,
    outage: 0,
    operationalPercent: 100
  };
  const incidents = analytics?.incidents || {
    total: 0,
    active: 0,
    resolved: 0,
    avgResolutionMinutes: 0,
    severityBreakdown: { critical: 0, high: 0, medium: 0, low: 0 }
  };

  const urgentCount =
    (incidents.severityBreakdown?.critical || 0) + (incidents.severityBreakdown?.high || 0);

  return (
    <section className="kpi-grid" aria-label="Operational metrics">
      <div className="kpi-card">
        <div className="kpi-label">
          <span>System Health</span>
          <Activity size={16} />
        </div>
        <div className="kpi-value">{services.operationalPercent}%</div>
        <div className="kpi-sub">
          {services.operational}/{services.total} services operational
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-label">
          <span>Active Incidents</span>
          <AlertTriangle size={16} />
        </div>
        <div className="kpi-value">{incidents.active}</div>
        <div className="kpi-sub">
          {incidents.severityBreakdown?.critical || 0} critical ·{' '}
          {incidents.severityBreakdown?.high || 0} high
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-label">
          <span>Urgent Alerts</span>
          <AlertTriangle size={16} />
        </div>
        <div className="kpi-value">{urgentCount}</div>
        <div className="kpi-sub">
          {services.outage} outage · {services.degraded} degraded
        </div>
      </div>

      <div className="kpi-card">
        <div className="kpi-label">
          <span>Mean Time to Resolve</span>
          <Clock size={16} />
        </div>
        <div className="kpi-value">{incidents.avgResolutionMinutes}m</div>
        <div className="kpi-sub">
          <CheckCircle2 size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
          {incidents.resolved} resolved total
        </div>
      </div>
    </section>
  );
}
