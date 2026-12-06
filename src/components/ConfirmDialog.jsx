import { Icon } from './Icons';

// Native-style confirmation modal for destructive actions.
export default function ConfirmDialog({ open, title, body, confirmLabel = 'Confirm', danger, onConfirm, onCancel }) {
  if (!open) return null;
  return (
    <div className="confirm" role="dialog" aria-modal="true" aria-label={title} onClick={onCancel}>
      <div className="confirm__panel glass" onClick={(e) => e.stopPropagation()}>
        <span className={`confirm__icon ${danger ? 'confirm__icon--danger' : ''}`}>
          <Icon name={danger ? 'trash' : 'check'} size={22} />
        </span>
        <h3 className="confirm__title">{title}</h3>
        <p className="confirm__body">{body}</p>
        <div className="confirm__actions">
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className={`btn ${danger ? 'btn--danger' : 'btn--primary'}`} onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}
