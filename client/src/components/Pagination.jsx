export function Pagination({ label, pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;

  return (
    <nav className="pagination" aria-label={`${label} pages`}>
      <span className="muted" aria-live="polite">
        Page {pagination.page} of {pagination.totalPages} · {pagination.total} total
      </span>
      <div>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onPageChange(pagination.page - 1)}
          disabled={pagination.page <= 1}
          aria-label={`Previous ${label} page`}
        >
          Previous
        </button>
        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onPageChange(pagination.page + 1)}
          disabled={pagination.page >= pagination.totalPages}
          aria-label={`Next ${label} page`}
        >
          Next
        </button>
      </div>
    </nav>
  );
}
