const base = {
  width: 16,
  height: 16,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

const make = (children) => (props) => <svg {...base} {...props}>{children}</svg>

export const Icon = {
  Up: make(<path d="m18 15-6-6-6 6" />),
  Down: make(<path d="m6 9 6 6 6-6" />),
  Left: make(<path d="m15 18-6-6 6-6" />),
  Right: make(<path d="m9 18 6-6-6-6" />),
  Plus: make(<path d="M12 5v14M5 12h14" />),
  Minus: make(<path d="M5 12h14" />),
  Fit: make(<path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />),
  Pin: make(<><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></>),
  Edit: make(<><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></>),
  Trash: make(<><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /></>),
  Search: make(<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>),
  Sun: make(<><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>),
  Moon: make(<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />),
  Image: make(<><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-5-5L5 21" /></>),
  Check: make(<path d="M20 6 9 17l-5-5" />),
  X: make(<path d="M18 6 6 18M6 6l12 12" />),
  List: make(<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />),
}
