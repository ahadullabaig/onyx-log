import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';

// Delete with an inline second step instead of window.confirm. `onConfirm`
// may be async; errors are the caller's to report.
function ConfirmDelete({ label, onConfirm }) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!asking) {
    return (
      <button type="button" className="icon-btn" aria-label={label} title={label} onClick={() => setAsking(true)}>
        <Trash2 aria-hidden="true" />
      </button>
    );
  }

  const confirm = async () => {
    setBusy(true);
    try {
      await onConfirm();
    } finally {
      setBusy(false);
      setAsking(false);
    }
  };

  return (
    <span className="confirm" role="group" aria-label={label}>
      <span className="confirm-text">Delete?</span>
      <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={confirm}>
        <span>{busy ? 'Deleting…' : 'Delete'}</span>
      </button>
      <button type="button" className="btn btn-ghost btn-sm" autoFocus disabled={busy} onClick={() => setAsking(false)}>
        <span>Keep</span>
      </button>
    </span>
  );
}

export default ConfirmDelete;
