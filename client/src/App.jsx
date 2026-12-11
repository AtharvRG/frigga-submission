import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  Edit2,
  Plus,
  RefreshCw,
  Server,
  Trash2
} from 'lucide-react';
import { analyticsApi, incidentsApi, servicesApi } from './api/client';
import { AnalyticsBar } from './components/AnalyticsBar';
import { IncidentDrawer } from './components/IncidentDrawer';
import { IncidentModal } from './components/IncidentModal';
import { ServiceModal } from './components/ServiceModal';
import { StatusBadge } from './components/StatusBadge';

export default function App() {
  const [tab, setTab] = useState('incidents');
  const [services, setServices] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState(null);

  // Filters
  const [incidentSearch, setIncidentSearch] = useState('');
  const [incidentStatus, setIncidentStatus] = useState('');
  const [incidentSeverity, setIncidentSeverity] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceEnv, setServiceEnv] = useState('');

  // Modals & Drawers
  const [serviceModal, setServiceModal] = useState(null); // null | { mode: 'create' | 'edit', service? }
  const [showIncidentModal, setShowIncidentModal] = useState(false);
  const [selectedIncident, setSelectedIncident] = useState(null);

  const showToast = useCallback((message, isError = false) => {
    setToast({ message, isError });
    setTimeout(() => setToast(null), 3200);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [svcRes, incRes, anaRes] = await Promise.all([
        servicesApi.list({ search: serviceSearch, environment: serviceEnv }),
        incidentsApi.list({
          search: incidentSearch,
          status: incidentStatus,
          severity: incidentSeverity
        }),
        analyticsApi.get()
      ]);
      setServices(svcRes.data || []);
      setIncidents(incRes.data || []);
      setAnalytics(anaRes.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [incidentSearch, incidentStatus, incidentSeverity, serviceSearch, serviceEnv]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleSaveService = async (payload) => {
    if (serviceModal?.mode === 'edit' && serviceModal.service?._id) {
      await servicesApi.update(serviceModal.service._id, payload);
      showToast('Service updated');
    } else {
      await servicesApi.create(payload);
      showToast('Service registered');
    }
    await loadAll();
  };

  const handleDeleteService = async (service) => {
    if (!window.confirm(`Delete service "${service.name}"?`)) return;
    try {
      await servicesApi.remove(service._id);
      showToast('Service deleted');
      await loadAll();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  const handleCreateIncident = async (payload) => {
    await incidentsApi.create(payload);
    showToast('Incident reported');
    await loadAll();
  };

  const handleAddTimeline = async (incidentId, payload) => {
    const res = await incidentsApi.addTimeline(incidentId, payload);
    setSelectedIncident(res.data);
    showToast('Timeline updated');
    await loadAll();
  };

  const handleDeleteIncident = async (incidentId) => {
    if (!window.confirm('Delete this incident permanently?')) return;
    try {
      await incidentsApi.remove(incidentId);
      setSelectedIncident(null);
      showToast('Incident deleted');
      await loadAll();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <Activity size={18} />
            </div>
            <div>
              <h1>IncidentPulse</h1>
              <span>Service Health &amp; Incident Tracker</span>
            </div>
          </div>

          <div className="topbar-actions">
            <button type="button" className="btn" onClick={loadAll} disabled={loading}>
              <RefreshCw size={15} />
              Refresh
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => setServiceModal({ mode: 'create' })}
            >
              <Server size={15} />
              Add Service
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => setShowIncidentModal(true)}
              disabled={services.length === 0}
              title={services.length === 0 ? 'Register a service first' : 'Report a new incident'}
            >
              <Plus size={15} />
              Report Incident
            </button>
          </div>
        </div>
      </header>

      <main className="container">
        <AnalyticsBar analytics={analytics} />

        {error && (
          <div className="form-error" style={{ marginBottom: 16 }}>
            <strong>API Error:</strong> {error}
          </div>
        )}

        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'incidents'}
            className={`tab-btn ${tab === 'incidents' ? 'active' : ''}`}
            onClick={() => setTab('incidents')}
          >
            <AlertCircle size={16} />
            Incidents ({incidents.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'services'}
            className={`tab-btn ${tab === 'services' ? 'active' : ''}`}
            onClick={() => setTab('services')}
          >
            <Server size={16} />
            Service Registry ({services.length})
          </button>
        </div>

        {tab === 'incidents' ? (
          <>
            <div className="toolbar">
              <input
                className="input search-box"
                placeholder="Search incidents by title or assignee..."
                value={incidentSearch}
                onChange={(e) => setIncidentSearch(e.target.value)}
              />
              <select
                className="select"
                value={incidentStatus}
                onChange={(e) => setIncidentStatus(e.target.value)}
                aria-label="Filter by status"
              >
                <option value="">All Statuses</option>
                <option value="investigating">Investigating</option>
                <option value="identified">Identified</option>
                <option value="monitoring">Monitoring</option>
                <option value="resolved">Resolved</option>
              </select>
              <select
                className="select"
                value={incidentSeverity}
                onChange={(e) => setIncidentSeverity(e.target.value)}
                aria-label="Filter by severity"
              >
                <option value="">All Severities</option>
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="panel">
              {loading && incidents.length === 0 ? (
                <div className="empty-state">Loading incidents...</div>
              ) : incidents.length === 0 ? (
                <div className="empty-state">
                  <h3>No incidents found</h3>
                  <p>
                    {services.length === 0
                      ? 'Register a service first, then report an incident.'
                      : 'All quiet! Adjust filters or report a new incident.'}
                  </p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Incident</th>
                        <th>Service</th>
                        <th>Severity</th>
                        <th>Status</th>
                        <th>Assignee</th>
                        <th>Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {incidents.map((inc) => (
                        <tr
                          key={inc._id}
                          style={{ cursor: 'pointer' }}
                          onClick={() => setSelectedIncident(inc)}
                        >
                          <td>
                            <div style={{ fontWeight: 600 }}>{inc.title}</div>
                            <div className="muted" style={{ fontSize: '0.78rem' }}>
                              {(inc.timeline || []).length} timeline updates
                            </div>
                          </td>
                          <td>
                            <div>{inc.service?.name || 'Unknown'}</div>
                            <div className="muted mono">{inc.service?.environment}</div>
                          </td>
                          <td>
                            <StatusBadge value={inc.severity} />
                          </td>
                          <td>
                            <StatusBadge value={inc.status} />
                          </td>
                          <td>{inc.assignee || 'Unassigned'}</td>
                          <td className="muted">{new Date(inc.createdAt).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        ) : (
          <>
            <div className="toolbar">
              <input
                className="input search-box"
                placeholder="Search services by name or owner..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
              />
              <select
                className="select"
                value={serviceEnv}
                onChange={(e) => setServiceEnv(e.target.value)}
                aria-label="Filter by environment"
              >
                <option value="">All Environments</option>
                <option value="production">Production</option>
                <option value="staging">Staging</option>
                <option value="development">Development</option>
              </select>
            </div>

            <div className="panel">
              {loading && services.length === 0 ? (
                <div className="empty-state">Loading services...</div>
              ) : services.length === 0 ? (
                <div className="empty-state">
                  <h3>No services registered</h3>
                  <p>Click "Add Service" to start tracking your infrastructure.</p>
                </div>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Service</th>
                        <th>Environment</th>
                        <th>Health</th>
                        <th>Owner</th>
                        <th>SLA Target</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {services.map((svc) => (
                        <tr key={svc._id}>
                          <td>
                            <div style={{ fontWeight: 600 }}>{svc.name}</div>
                            {svc.endpointUrl && (
                              <div className="muted mono">{svc.endpointUrl}</div>
                            )}
                          </td>
                          <td style={{ textTransform: 'capitalize' }}>{svc.environment}</td>
                          <td>
                            <StatusBadge value={svc.status} />
                          </td>
                          <td>{svc.owner}</td>
                          <td className="mono">{svc.slaTarget}%</td>
                          <td style={{ textAlign: 'right' }}>
                            <div style={{ display: 'inline-flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-sm"
                                onClick={() => setServiceModal({ mode: 'edit', service: svc })}
                                aria-label={`Edit ${svc.name}`}
                              >
                                <Edit2 size={13} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteService(svc)}
                                aria-label={`Delete ${svc.name}`}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {serviceModal && (
        <ServiceModal
          initial={serviceModal.service}
          onClose={() => setServiceModal(null)}
          onSave={handleSaveService}
        />
      )}

      {showIncidentModal && (
        <IncidentModal
          services={services}
          onClose={() => setShowIncidentModal(false)}
          onSave={handleCreateIncident}
        />
      )}

      {selectedIncident && (
        <IncidentDrawer
          incident={selectedIncident}
          onClose={() => setSelectedIncident(null)}
          onAddTimeline={handleAddTimeline}
          onDelete={handleDeleteIncident}
        />
      )}

      {toast && (
        <div className={`toast ${toast.isError ? 'toast-error' : ''}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
