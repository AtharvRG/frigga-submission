import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export function ServiceModal({ initial, onClose, onSave }) {
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onClose);
  const isEditing = Boolean(initial?._id);
  const [form, setForm] = useState({
    name: initial?.name || '',
    environment: initial?.environment || 'production',
    status: initial?.status || 'operational',
    owner: initial?.owner || '',
    endpointUrl: initial?.endpointUrl || '',
    slaTarget: initial?.slaTarget ?? 99.9,
    description: initial?.description || ''
  });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Service name must be at least 2 characters.');
      return;
    }
    if (!form.owner.trim()) {
      setError('Owner team or engineer is required.');
      return;
    }
    if (form.endpointUrl && !/^https?:\/\/.+/.test(form.endpointUrl.trim())) {
      setError('Endpoint URL must start with http:// or https://');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        name: form.name.trim(),
        owner: form.owner.trim(),
        endpointUrl: form.endpointUrl.trim(),
        slaTarget: Number(form.slaTarget),
        description: form.description.trim()
      });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="service-modal-title" tabIndex={-1}>
        <div className="modal-header">
          <h2 id="service-modal-title">{isEditing ? 'Edit Service' : 'Register Service'}</h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {error && <div className="form-error" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="service-name">Service Name *</label>
            <input
              id="service-name"
              name="name"
              className="input"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Auth Gateway"
              required
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="service-env">Environment</label>
              <select
                id="service-env"
                name="environment"
                className="select"
                value={form.environment}
                onChange={handleChange}
              >
                <option value="production">Production</option>
                <option value="staging">Staging</option>
                <option value="development">Development</option>
              </select>
            </div>

            <div className="field">
              <label htmlFor="service-status">Health Status</label>
              <select
                id="service-status"
                name="status"
                className="select"
                value={form.status}
                onChange={handleChange}
              >
                <option value="operational">Operational</option>
                <option value="degraded">Degraded</option>
                <option value="outage">Outage</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="service-owner">Owner / Team *</label>
              <input
                id="service-owner"
                name="owner"
                className="input"
                value={form.owner}
                onChange={handleChange}
                placeholder="e.g. Platform Infra"
                required
              />
            </div>

            <div className="field">
              <label htmlFor="service-sla">SLA Target (%)</label>
              <input
                id="service-sla"
                name="slaTarget"
                type="number"
                step="0.01"
                min="90"
                max="100"
                className="input"
                value={form.slaTarget}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="service-url">Health Endpoint URL</label>
            <input
              id="service-url"
              name="endpointUrl"
              className="input"
              value={form.endpointUrl}
              onChange={handleChange}
              placeholder="https://api.example.dev/health"
            />
          </div>

          <div className="field">
            <label htmlFor="service-desc">Description</label>
            <textarea
              id="service-desc"
              name="description"
              rows={2}
              className="textarea"
              value={form.description}
              onChange={handleChange}
              placeholder="What does this service handle?"
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Service'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
