import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

// A modal sheet on the native <dialog>. `open` drives it; `onClose` fires
// however it is closed (close button, Escape, backdrop click). Its contents
// mount only while open, so a form inside starts fresh every time and can
// clean up after itself on unmount.
function Sheet({ open, onClose, title, className = '', children }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // A click whose target is the dialog itself but lands outside its box was on
  // the backdrop.
  const handleClick = (event) => {
    const dialog = ref.current;
    if (event.target !== dialog) return;
    const r = dialog.getBoundingClientRect();
    const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom;
    if (!inside) dialog.close();
  };

  return (
    <dialog ref={ref} className={`sheet ${className}`.trim()} aria-labelledby={titleId} onClose={onClose} onClick={handleClick}>
      {open && (
        <>
          <div className="sheet-head">
            <h2 id={titleId} className="sheet-title">{title}</h2>
            <button type="button" className="icon-btn" aria-label="Close" onClick={() => ref.current.close()}>
              <X aria-hidden="true" />
            </button>
          </div>
          {children}
        </>
      )}
    </dialog>
  );
}

export default Sheet;
