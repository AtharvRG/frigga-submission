import { useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { StatusBadge } from './StatusBadge';
import { useDialogAccessibility } from '../hooks/useDialogAccessibility';

export function IncidentDrawer({ incident, onClose, onAddTimeline, onDelete }) {
  const dialogRef = useRef(null);
  useDialogAccessibility(dialogRef, onClose);
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState(incident.status);
  const [author, setAuthor] = useState(incident.assignee || '');
  const [rootCause, setRootCause] = useState(incident.rootCause || '');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!message.trim()) {
      setError('Please enter an update message.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddTimeline(incident._id, {
        message: message.trim(),
        status,
        author: author.trim(),
        ...(status === 'resolved' && rootCause.trim() ? { rootCause: rootCause.trim() } : {})
      });
      setMessage('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="drawer-backdrop">
      <div className="drawer" ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby="incident-dialog-title" tabIndex={-1}>
        <div className="modal-header" style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <StatusBadge value={incident.severity} />
            <StatusBadge value={incident.status} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(incident._id)}
              aria-label="Delete incident"
            >
              <Trash2 size={14} />
            </button>
            <button type="button" className="btn btn-sm" onClick={onClose} aria-label="Close drawer">
              <X size={16} />
            </button>
          </div>
        </div>

        <div>
          <h2 id="incident-dialog-title" style={{ fontSize: '1.15rem', marginBottom: 6 }}>{incident.title}</h2>
          <p className="muted" style={{ fontSize: '0.86rem' }}>
            Service: <strong>{incident.service?.name || 'Unknown'}</strong> ({incident.service?.environment || 'n/a'}) · Assignee:{' '}
            <strong>{incident.assignee || 'Unassigned'}</strong>
          </p>
        </div>

        <div className="kpi-card" style={{ padding: 14 }}>
          <div className="kpi-label" style={{ marginBottom: 6 }}>
            Description
          </div>
          <p style={{ fontSize: '0.9rem' }}>{incident.description}</p>
          {incident.rootCause && (
            <p style={{ fontSize: '0.86rem', marginTop: 10, color: '#6ee7b7' }}>
              <strong>Root Cause:</strong> {incident.rootCause}
            </p>
          )}
        </div>

        <div>
          <h3 style={{ fontSize: '0.92rem', marginBottom: 12 }}>Investigation Timeline</h3>
          <div className="timeline">
            {(incident.timeline || []).map((entry, idx) => (
              <div key={entry._id || idx} className="timeline-item">
                <div className="timeline-meta">
                  <StatusBadge value={entry.status} />
                  <span>{entry.author}</span>
                  <span>·</span>
                  <span>{new Date(entry.createdAt).toLocaleString()}</span>
                </div>
                <p style={{ fontSize: '0.88rem' }}>{entry.message}</p>
              </div>
            ))}
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
          <h3 style={{ fontSize: '0.92rem' }}>Post Update</h3>
          {error && <div className="form-error" role="alert">{error}</div>}

          <div className="form-row">
            <div className="field">
              <label htmlFor="timeline-status">Transition Status</label>
              <select
                id="timeline-status"
                className="select"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="investigating">Investigating</option>
                <option value="identified">Identified</option>
                <option value="monitoring">Monitoring</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="timeline-author">Author</label>
              <input
                id="timeline-author"
                className="input"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Engineer name"
              />
            </div>
          </div>

          {status === 'resolved' && (
            <div className="field">
              <label htmlFor="timeline-rootcause">Root Cause Summary</label>
              <input
                id="timeline-rootcause"
                className="input"
                value={rootCause}
                onChange={(e) => setRootCause(e.target.value)}
                placeholder="What caused this incident?"
              />
            </div>
          )}

          <div className="field">
            <label htmlFor="timeline-message">Update Note *</label>
            <textarea
              id="timeline-message"
              rows={2}
              className="textarea"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Share findings, mitigation steps, or verification..."
              required
            />
          </div>

          <div className="modal-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {submitting ? 'Posting...' : 'Post Timeline Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
