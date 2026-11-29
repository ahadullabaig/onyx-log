import React from 'react';

// A short value led by an icon: "10,000 km / 1 yr" after a repeat arrow. The
// icon is decorative, so `label` ("Every") is read out before the value.
// tone: 'accent' for orange, 'strong' for white.
function Chip({ icon: Icon, label, tone, children }) {
  return (
    <span className={`chip${tone ? ` is-${tone}` : ''}`}>
      <Icon aria-hidden="true" />
      {label && <span className="visually-hidden">{label} </span>}
      <span>{children}</span>
    </span>
  );
}

export default Chip;
