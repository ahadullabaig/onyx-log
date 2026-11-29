import React from 'react';

// A job or category icon on a slanted tile, like a livery decal. Decorative:
// the name always sits beside it, so it is hidden from screen readers.
// tone: 'urgent' (overdue or due soon) or 'unset' (no baseline yet).
// size: 'sm' or 'xs'; default is the size used in job rows.
function Decal({ icon: Icon, tone, size }) {
  const className = `decal${tone ? ` is-${tone}` : ''}${size ? ` is-${size}` : ''}`;
  return (
    <span className={className} aria-hidden="true">
      <span>
        <Icon />
      </span>
    </span>
  );
}

export default Decal;
