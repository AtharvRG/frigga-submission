import { useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export function IncidentModal({ services, onClose, onSave }) {
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onClose);
  const [form, setForm] = useState({
    title: '',
    service: services[0]?._id || '',
    severity: 'high',
    assignee: '',
    description: ''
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

    if (form.title.trim().length < 4) {
      setError('Incident title must be at least 4 characters.');
      return;
    }
    if (!form.service) {
      setError('Please select an affected service.');
      return;
    }
    if (!form.description.trim()) {
      setError('Description is required.');
      return;
    }

    setSaving(true);
    try {
      await onSave({
        ...form,
        title: form.title.trim(),
        assignee: form.assignee.trim() || 'Unassigned',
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
      <div className="modal" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="incident-modal-title" tabIndex={-1}>
        <div className="modal-header">
          <h2 id="incident-modal-title">Report Incident</h2>
          <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close modal">
            <X size={16} />
          </button>
        </div>

        <form className="form-grid" onSubmit={handleSubmit}>
          {error && <div className="form-error" role="alert">{error}</div>}

          <div className="field">
            <label htmlFor="incident-title">Incident Title *</label>
            <input
              id="incident-title"
              name="title"
              className="input"
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Elevated 502 errors on /checkout"
              required
            />
          </div>

          <div className="form-row">
            <div className="field">
              <label htmlFor="incident-service">Affected Service *</label>
              <select
                id="incident-service"
                name="service"
                className="select"
                value={form.service}
                onChange={handleChange}
                required
              >
                {services.map((svc) => (
                  <option key={svc._id} value={svc._id}>
                    {svc.name} ({svc.environment})
                  </option>
                ))}
              </select>
            </div>

            <div className="field">
              <label htmlFor="incident-severity">Severity</label>
              <select
                id="incident-severity"
                name="severity"
                className="select"
                value={form.severity}
                onChange={handleChange}
              >
                <option value="critical">Critical</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="field">
            <label htmlFor="incident-assignee">Assignee</label>
            <input
              id="incident-assignee"
              name="assignee"
              className="input"
              value={form.assignee}
              onChange={handleChange}
              placeholder="e.g. Atharv G."
            />
          </div>

          <div className="field">
            <label htmlFor="incident-desc">Impact &amp; Symptoms *</label>
            <textarea
              id="incident-desc"
              name="description"
              rows={3}
              className="textarea"
              value={form.description}
              onChange={handleChange}
              placeholder="Describe observed errors, affected endpoints, or customer impact..."
              required
            />
          </div>

          <div className="modal-actions">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving || services.length === 0}>
              {saving ? 'Submitting...' : 'Create Incident'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
