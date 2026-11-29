import React from 'react';
import { SECTIONS } from '../lib/nav';

// Phone-only section nav, fixed to the bottom of the screen (hidden on desktop
// by CSS, where the nav sits in the page header instead).
function TabBar({ active, go }) {
  return (
    <nav className="tabbar" aria-label="Sections">
      {SECTIONS.map(({ id, short, Icon }) => (
        <button
          key={id}
          type="button"
          className="tab"
          aria-current={active === id ? 'page' : undefined}
          onClick={() => go(id)}
        >
          <span>
            <Icon aria-hidden="true" />
            {short}
          </span>
        </button>
      ))}
    </nav>
  );
}

export default TabBar;
