// A shared viewBox keeps the outlines legible in both the badge and reward list.
const icon=body=>'<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#173653" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>'
const star='<path d="M0-10 3-3.5 10-2 5 3 6 10 0 6.5-6 10-5 3-10-2-3-3.5Z" fill="#ffcf36" stroke-width="2.8"/>'
const rewards={
 // Varsity visor
 16:`<g transform="rotate(-9 32 32)">
   <path d="M6 24C6 8 51 6 52 22v16H6Z" fill="#1151af"/>
   <ellipse cx="29" cy="23" rx="17" ry="6" fill="#fff5c4"/>
   <path d="M6 23q19-4 46 1v14Q35 35 6 41Z" fill="#2385ff"/>
   <path d="M11 28h8m21 1h7" stroke="#fffdf2" stroke-width="3"/>
   <path d="M6 40q19-8 45-3l9 7q0 9-22 7Z" fill="#f5a223"/>
   <path d="M6 38q19-8 45-3l9 7q-5 6-21 5Z" fill="#ffda4f"/>
   <g transform="translate(30 29) scale(.79)">${star}</g>
  </g>`,
 // Wing chef
 17:`<path d="M14 43 3 54l8-1 1 8 14-14M12 45Q-1 26 30 26t22 17" fill="#ef334f"/>
  <path d="M48 39 59 53 48 50 46 58 33 43Z" fill="#ef334f"/>
  <g transform="rotate(12 32 26)">
   <path d="m26 32-10 7c2 7-8 8-8 2-7-1-5-11 3-8l10-8Z" fill="#fff5d7"/>
   <path d="M17 26c2-6 7-6 10-12C36-3 58 2 56 18c-1 10-11 11-19 14-6 3-9 9-16 5q-7-4-4-11Z" fill="#f26324"/>
   <path d="M30 19q6-12 14-9" stroke="#ffc560" stroke-width="5"/>
   <path d="m46 21 2-1m-22 8 3-2m8-4 1-1" stroke="#b12e18"/>
  </g>
  <path d="M9 39q22-13 44-5l2 11q-18-4-43 6Z" fill="#ff4450"/>
  <path d="M16 42q16-7 32-5" stroke="#fff5d7" stroke-width="3.5"/>`,
 // Blizzard beanie
 18:`<g transform="rotate(-7 32 32)">
   <circle cx="32" cy="12" r="9" fill="#fffdf6"/>
   <path d="M27 12q1-6 7-5" stroke="#ff4650" stroke-width="3.5"/>
   <path d="M8 39Q8 16 32 15q24 1 24 24Z" fill="#1778f0"/>
   <path d="M13 28q18-5 38 0" stroke="#fffdf6" stroke-width="7"/>
   <path d="M12 30q19-6 40 0" stroke="#e42f49" stroke-width="4"/>
   <path d="M9 41v10q0 9 7 9 9-1 9-19m30 0v10q0 9-7 9-9-1-9-19" fill="#2353b7"/>
   <path d="M6 39q1-4 6-5 18-4 40 0 6 1 6 5v6q0 4-6 3-18-4-40 0-6 1-6-3Z" fill="#328eff"/>
   <path d="M14 40v2m7-3v2m22-2v2m7-1v2" stroke="#a0e5ff" stroke-width="3"/>
   <path d="M32 30v14m-6-10 12 7m-12 0 12-7" stroke="#fffdf6" stroke-width="3.5"/>
  </g>`,
 // Bison horns
 19:`<path d="M21 24Q9 24 7 10C-1 22 5 37 19 38m24-14q12 0 14-14c8 12 2 27-12 28" fill="#ffda92"/>
  <path d="M6 19q2 11 13 12m39-12q-2 11-13 12" stroke="#fff9de" stroke-width="5"/>
  <path d="M15 30q-6-8 5-12 1-10 13-6 9-5 13 7 11 2 4 13 8 8 1 13l2 7-11-4-6 6-6-6-9 5 1-6-11 4 3-8q-8-6 1-13Z" fill="#8c4826"/>
  <path d="M16 28q-4-7 5-9 1-9 12-6 9-4 12 7 9 2 3 10 1 9-9 7l-8 7-2-8q-17 8-13-8Z" fill="#bc6c39" stroke-width="3"/>
  <path d="M21 26q0-4 6-4 1-5 5-4m6 4q3 0 3 3" stroke="#ffc477" stroke-width="4"/>`,
 // Aurora crown
 20:`<path d="M12 38 8 11l14 7 8 20m22 0 4-27-14 7-8 20" fill="#9e67f8"/>
  <path d="m12 17 8 15-5-3Zm40 0-8 15 5-3Z" fill="#ffd6ff" stroke="none"/>
  <path d="M32 4 20 20l12 24 12-24Z" fill="#1ad9c7"/>
  <path d="m32 8-8 12 8 16V19l8 1Z" fill="#acfff1" stroke="none"/>
  <path d="m4 26 17 9 11-11 11 11 17-9-8 26q-19 8-40 0Z" fill="#ffcf39"/>
  <path d="M11 46q21 7 42 0" stroke="#cf7628" stroke-width="4"/>
  <path d="m32 33 7 10-7 10-7-10Z" fill="#8050e3" stroke-width="3"/>
  <path d="M16 42h2m28 0h2" stroke="#fff9b2" stroke-width="4"/>`
}

export const rewardArt=hat=>icon(rewards[hat]??'')
export const passportArt=()=>icon(`
 <g transform="rotate(-8 32 32)">
  <path d="M11 12q0-6 7-6h34v52H18q-7 0-7-7Z" fill="#153d78"/>
  <path d="M17 46h34v9H17a4.5 4.5 0 0 1 0-9Z" fill="#fff5b9" stroke-width="2.8"/>
  <path d="M11 51V11q0-6 7-6h33v41H18q-7 0-7 5Z" fill="#194b8c"/>
  <path d="M18 8v34" stroke="#487ce6" stroke-width="3"/>
  <path d="M24 39q5-4 4-10C16 13 44 9 44 24q0 7-8 8l2 7Z" fill="#fffdf1" stroke-width="2.5"/>
  <path d="M31 24q2-4 5 0" stroke-width="2.6"/>
  <path d="M41 24q9 0 9 5-4 4-11 0Z" fill="#ffad2b" stroke-width="2.2"/>
  <path d="M26 39h14" stroke="#fed149" stroke-width="3"/>
  <g transform="translate(50 10) scale(.86)">${star}</g>
 </g>`)
