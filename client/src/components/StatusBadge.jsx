export function StatusBadge({ value }) {
  const normalized = (value || 'neutral').toLowerCase();
  const known = [
    'operational',
    'degraded',
    'outage',
    'critical',
    'high',
    'medium',
    'low',
    'investigating',
    'identified',
    'monitoring',
    'resolved',
    'healthy',
    'unhealthy',
    'blocked',
    'unknown'
  ];
  const variant = known.includes(normalized) ? normalized : 'neutral';

  return (
    <span className={`badge badge-${variant}`}>
      <span className="badge-dot" aria-hidden="true" />
      {value}
    </span>
  );
}
