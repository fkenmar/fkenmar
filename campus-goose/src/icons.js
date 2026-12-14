// Original line icons shared by the wardrobe and the play HUD.
const paths={
 mic:'<rect x="9" y="2" width="6" height="13" rx="3" fill="currentColor" stroke="none"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3m-4 0h8"/>',
 micOff:'<path d="M3 3l18 18M9 5a3 3 0 0 1 6 0v5m-6 0v2a3 3 0 0 0 4.7 2.5M5 10v2a7 7 0 0 0 11.9 5M19 10v2a7 7 0 0 1-.3 2M12 19v3m-4 0h8"/>',
 headphones:'<path d="M3 12a9 9 0 0 1 18 0v4M3 12v4"/><rect x="3" y="12" width="5" height="9" rx="2"/><rect x="16" y="12" width="5" height="9" rx="2"/>',
 dice:'<rect x="3" y="3" width="18" height="18" rx="4" transform="rotate(-10 12 12)"/><path d="M7.5 9h.1m3.7 3h.1m4 3h.1m-7 1.4h.1M15.1 7.4h.1" stroke-width="3"/>',
 arrow:'<path d="M4 12h16m-7-7 7 7-7 7"/>',
 left:'<path d="m14 5-7 7 7 7"/>',right:'<path d="m10 5 7 7-7 7"/>',
 chat:'<path d="M6 19a9 9 0 1 1 6 2 10 10 0 0 1-3-.5l-6 1 1.6-4"/><path d="M8 12h.1m3.9 0h.1m3.9 0h.1" stroke-width="2.7"/>',
 people:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M16 4a4 4 0 0 1 0 8m2 2q4 1 4 6"/>',
 x:'<path d="m6 6 12 12M6 18 18 6"/>',
 tick:'<path d="m5 12 4 4 10-10" stroke-width="3"/>',
 send:'<path d="m3 3 19 9-19 9 3-9-3-9Zm4 9h14"/>',
 none:'<circle cx="12" cy="12" r="8"/><path d="M6 6l12 12"/>',
 cap:'<path fill="var(--fabric)" d="M4 14v-2a8 8 0 0 1 16 0v3l-16 1Z"/><path fill="var(--fabric)" d="M4 14h15l4 3-6 1-9-1-4-1Z"/><path d="M12 4q3 2 3 10M10 4h2"/>',
 beanie:'<circle fill="#fff" cx="12" cy="4" r="2.4"/><path fill="var(--fabric)" d="M4 15Q5 6 12 6t8 9"/><rect fill="var(--fabric)" x="3" y="14" rx="1.5" width="18" height="5"/><path d="M8 15v3m4-3v3m4-3v3"/>',
 crown:'<path fill="#ffd447" d="m3 7 5 4 4-7 4 7 5-4-2 12H5Z"/><path d="M5 16h14"/>',
 shades:'<path d="M2 10h20M2 10l2-3m18 3-2-3"/><path fill="#274162" d="M3 11h7v3a3.5 3.5 0 0 1-7 0Zm11 0h7v3a3.5 3.5 0 0 1-7 0Z"/><path stroke="#fff" stroke-width="1" d="m5 14 1-1m10 1 1-1"/>',
 spin:'<path d="m3 7 1 5 5-1M4 12a8.1 8.1 0 1 1 2 5"/>',
 edit:'<path d="m15 5 4 4M4 16 17 3a1.4 1.4 0 0 1 2 0l2 2a1.4 1.4 0 0 1 0 2L8 20l-5 1Z"/>'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>'
