// Icons in the field directory.
const shapes={
 soccer:'<circle cx="50" cy="50" r="42" fill="#ffffea"/><path d="m49 31 17 12-6 20H39l-6-20Z M18 24l9-7 15-7 9 9-2 2-17 2-9 11Z M86 30l5 17-6 14-8-9-4-18Z M10 45l15 12 2 15-9 5-9-17Z M42 89l-1-9 18-9 12 8-7 10Z" fill="#183958"/><path d="m34 44-10-17m26 4 1-12m15 24 12-5m-38 25L27 68m33-5 2 12" stroke-width="3"/>',
 pad:'<path d="M19 28C8 29 3 77 9 79c10 5 19-14 27-14h28c7 0 17 19 27 14 6-2 0-50-11-51-10-4-19 2-30 2s-21-6-31-2Z" fill="#eefaff"/><path d="M20 47h19M29.5 38v18" stroke-width="7"/><circle cx="64" cy="51" r="5" fill="#28bbae"/><circle cx="77" cy="42" r="5" fill="#ff7756"/>',
 ring:'<circle cx="50" cy="50" r="40" fill="#ff694d"/><path d="m35 14 10 23h10l10-23M14 35l23 10v10L14 65m72 0L63 55V45l23-10M35 86l10-23h10l10 23" fill="white" stroke="none"/><circle cx="50" cy="50" r="19" fill="#53ccd6"/>',
 goose:'<path d="M9 64q18 27 54 22 27-3 23-34L57 43q-6 18-48 21Z" fill="#fff"/><path d="M61 55q-4-15-3-23c-1-23 31-28 33-6q0 7-9 12l4 17Z" fill="#243851"/><circle cx="79" cy="24" r="3.6" fill="white" stroke="none"/><path d="m90 25 8 7h-9Z" fill="#ffbf42" stroke-width="3"/><path d="M38 68q34 5 25-13-4-9-30 1L12 50q10 16 26 18Z" fill="#bd9772"/>',
}
export const art=id=>'<svg viewBox="0 0 100 100" aria-hidden="true" fill="none" stroke="#173653" stroke-width="4.4" stroke-linejoin="round" stroke-linecap="round">'+shapes[id]+'</svg>'
export const badges=['soccer','ring','goose']
