// Small silhouettes for both the map canvas and the fast travel list.
const base='<path d="M4 42h40" stroke-width="3.5"/>'
const pictures={
 campus:`
  <path d="M6 42V25l18-5 18 5v17" fill="#eb7954"/>
  <path d="M4 25h40M11 31v4m26-4v4"/>
  <path d="M16 42V14h16v28" fill="#ffc858"/>
  <path d="M13 15 24 3l11 12Z" fill="#36bda6"/>
  <circle cx="24" cy="23" r="6" fill="#fffdee"/>
  <path d="M24 20v3l2 1" stroke-width="2"/>
  <path d="M21 42v-6a3 3 0 0 1 6 0v6" fill="#246acc"/>${base}`,
 hall:`
  <path d="M6 42V19h36v23" fill="#e37952"/>
  <path d="M4 18 24 6l20 12v3H4Z" fill="#fff5d4"/>
  <circle cx="24" cy="14" r="2.4" fill="#256bc6" stroke="none"/>
  <path d="M12 27v8m24-8v8" stroke="#fff5d4" stroke-width="4"/>
  <path d="M19 42V28h10v14" fill="#88d7fc"/>${base}`,
 lake:`
  <circle cx="38" cy="10" r="5.5" fill="#ffcf37" stroke-width="2.5"/>
  <path d="M22 4v22H5Z" fill="#fffdf1"/>
  <path d="M28 11v15h13Z" fill="#ffb623"/>
  <path d="m4 31 5 8h28l7-8Z" fill="#e95735"/>
  <path d="M4 40q5-5 10 0t10 0 10 0 10 0" fill="none" stroke-width="5"/>
  <path d="M4 41q5-5 10 0t10 0 10 0 10 0" fill="none" stroke="#42bbff" stroke-width="3"/>`,
 park:`
  <path d="M4 42q16-17 40-7l-1 7Z" fill="#9fd441"/>
  <path d="M29 41q-7-4 1-8" stroke="#fff3b4" fill="none" stroke-width="5"/>
  <path d="M35 33v-7" stroke-width="4"/>
  <path d="m35 9-9 17h18Z" fill="#87d94f"/>
  <path d="M17 36v-9" stroke-width="5"/>
  <path d="M17 3 7 18h4L4 29h25l-7-11h4Z" fill="#1fb787"/>
  <path d="m17 9-9 17h5Z" fill="#84eb98" stroke="none"/>${base}`,
 stadium:`
  <path d="M6 36C3 16 18 3 37 6q5 1 5 6c2 18-11 32-31 30q-4-1-5-6Z" fill="#b55729"/>
  <path d="M9 23q2 12 15 16M24 9q3 13 16 15" fill="none" stroke="#fff5d4" stroke-width="4"/>
  <path d="m16 32 16-16" stroke-width="5"/>
  <path d="m16 32 16-16m-16 9 7 7m-2-12 7 7m-2-12 7 7" stroke="#fff5d4" stroke-width="2.6"/>`,
 shop:`
  <path d="M9 15h30l4 25q-1 3-5 3H10q-4 0-5-3Z" fill="#ffce41"/>
  <path d="m8 37 33-4 .4 7-33 .8Z" fill="#ffa22d" stroke="none"/>
  <path d="M16 19v-7a8 8 0 0 1 16 0v7" fill="none" stroke-width="3.8"/>
  <path d="m24 21 2.5 5 5.5.8-4 3.8.9 5.4-4.9-2.5-5 2.5 1-5.4-4-3.8 5.5-.8Z" fill="#176bd5" stroke-width="1.9"/>`,
 food:`
  <path d="m23 30-9 9a4 4 0 1 1-8-1q-5-6 3-8l9-8Z" fill="#fff4d1"/>
  <path d="M14 26c1-4 5-6 6-10C27-2 46 5 43 19c-1 7-7 9-14 11-5 2-6 7-12 4q-5-3-3-8Z" fill="#ed5724"/>
  <path d="M23 20q4-11 12-8" stroke="#ffbc52" stroke-width="4" fill="none"/>
  <path d="m31 23 3-2m-14 7 2-1" stroke="#9d3319"/>
  <path d="M7 19C2 13 13 11 8 6m7 6q4-4 1-9" stroke="#d94122" fill="none"/>`,
 plaza:`
  <path d="M7 42V17h34v25Z" fill="#ffcf51"/>
  <path d="M12 42V27h9v15m5-14h10v8H26Z" fill="#97e3ff" stroke-width="2.6"/>
  <path d="M10 7h28l6 10q0 9-8 4-6 5-12 0-6 5-12 0-8 5-8-4Z" fill="#fff9dc"/>
  <path d="M11 9 6 17q-1 5 5 2l4-10Zm10 0-2 10q5 4 10 0L27 9Zm12 0 4 10q6 3 5-2L37 9Z" fill="#ef5145" stroke="none"/>
  <path d="M6 17h36" stroke-width="2.1"/>${base}`,
 art:`
  <path d="M5 23C6 6 26-1 39 11c9 8 4 21-6 18q-9-3-6 5c7 14-25 11-22-11Z" fill="#ffce77"/>
  <circle cx="14" cy="19" r="4" fill="#f04632" stroke-width="1.7"/>
  <circle cx="24" cy="13" r="4" fill="#2274e0" stroke-width="1.7"/>
  <circle cx="35" cy="19" r="4" fill="#23bc8e" stroke-width="1.7"/>
  <circle cx="16" cy="31" r="3.4" fill="#173653"/>`,
 school:`
  <path d="M24 16V4l12 3-12 5" fill="#ffbf2f"/>
  <path d="M6 42V24h36v18" fill="#247add"/>
  <path d="M14 42V22l10-8 10 8v20" fill="#ffd34a"/>
  <path d="m11 24 13-10 13 10" fill="none" stroke-width="4"/>
  <circle cx="24" cy="24" r="2.6" fill="#173653" stroke="none"/>
  <path d="M20 42V31h8v11" fill="#fff4d9"/>${base}`,
 ice:`
  <path d="M12 32v9m19-9v9M6 42h31q5 0 6-5" stroke-width="3.6" fill="none"/>
  <path d="M7 6h16q0 13 10 15 10 2 8 12H6Q4 22 7 14Z" fill="#fffef1"/>
  <path d="M7 6h16v7H7Zm-1 22h35v5H6Z" fill="#398ceb"/>
  <path d="m20 18 6-2m-3 7 7-4" stroke-width="2.7"/>`
}

// Same order as stops in spots.js. Several stops share one image.
const kinds=[
 'campus','park','art','hall','hall','hall','lake','campus','hall','hall','stadium','stadium',
 'plaza','plaza','food','ice','park','lake','school','plaza','stadium',
 'shop','plaza','shop','shop','plaza','plaza'
]
export const landmarkKind=index=>kinds[index]
export function landmark(kind){
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96" aria-hidden="true" fill="none" stroke="#173653" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+pictures[kind]+'</svg>'
}
export function landmarkImages(){
 return new Map(Object.keys(pictures).map(kind=>{
  const image=new Image()
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(landmark(kind))
  return [kind,image]
 }))
}
