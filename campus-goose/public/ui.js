// Pause menu and campus map layout. Game logic stays in the bundle; this file only
// restyles and relabels the existing buttons, so every handler keeps working.
const by=id=>document.getElementById(id);
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>';
const icons={
 union:icon('<path d="M4 21V10l8-6 8 6v11"/><path d="M9 21v-6h6v6"/>'),
 goose:icon('<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>'),
 sound:icon('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/>'),
 muted:icon('<path d="M4 10v4h4l5 4V6L8 10z"/><path d="m17 10 4 4m0-4-4 4"/>'),
 pad:icon('<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7.5 10.5v4M5.5 12.5h4"/><circle cx="16" cy="11.5" r=".6" fill="currentColor"/><circle cx="17.5" cy="14" r=".6" fill="currentColor"/>'),
 close:'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg>'
};
const panel=by('panel'), page=by('pausePage');
if(panel&&page){
 by('close').innerHTML=icons.close;
 // "Return to start" ran the same teleport as "Back to Student Union"; keep one.
 by('start').hidden=true;
 const intro=page.querySelector('p');if(intro)intro.remove();
 const row=(el,ico,title,sub)=>{el.classList.add('pause-row');el.innerHTML='<span class="pause-ico">'+ico+'</span><span class="pause-text"><strong>'+title+'</strong><small>'+sub+'</small></span>';};
 const list=document.createElement('div');list.className='pause-list';
 const union=by('unionMeetup'),edit=by('editGoose'),sound=by('sound'),outfit=by('outfitButton');
 row(union,icons.union,'Go to Student Union','Teleport to the meetup spot');
 row(outfit,icons.goose,'Change outfit','Keep your spot on campus');
 row(edit,icon('<path d="M10 4H4v16h6M9 12h12m-5-5 5 5-5 5"/>'),'Leave campus','Return to the start screen');
 list.append(outfit,union,sound,edit);
 by('resume').after(list);
 sound.classList.add('pause-row','pause-sound');sound.setAttribute('role','switch');
 const paintSound=()=>{
  const t=sound.textContent.trim();
  if(t!=='Sound on'&&t!=='Sound off')return;
  const on=t==='Sound on';
  sound.setAttribute('aria-checked',String(on));
  sound.innerHTML='<span class="pause-ico">'+(on?icons.sound:icons.muted)+'</span><span class="pause-text"><strong>Sound</strong><small>'+(on?'Nearby voices, honks and effects':'All game sound is off')+'</small></span><i class="pause-switch" aria-hidden="true"></i>';
 };
 new MutationObserver(paintSound).observe(sound,{childList:true,characterData:true,subtree:true});
 paintSound();
 // Controls reference: collapsed, so actions come first.
 const guide=by('guide'),help=document.createElement('details');help.className='pause-help';
 help.innerHTML='<summary><span class="pause-ico">'+icons.pad+'</span><strong>Controls</strong></summary>';
 guide.before(help);help.append(guide);list.after(help);
 // Heading for the map page vs. pause page is set by the game; add an overline.
 const over=document.createElement('small');over.className='pause-over';over.textContent='Campus Goose';
 by('heading').before(over);
}
const css=document.createElement('style');
css.textContent=`
#veil{background:#081d3a8f;-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}
#panel{background:#fffdf4;color:#143351;border:3px solid #163754;border-radius:30px;box-shadow:0 6px #142d49,0 14px 32px #03142540;width:min(395px,calc(100vw - 24px));padding:20px 18px 18px;text-align:left}
#pausePage .options{display:none!important}
#panel .pause-over{display:block;color:#3a6180;font:1000 11px Nunito Variable,sans-serif;letter-spacing:.09em;text-transform:uppercase;margin:2px 0 0}
#panel #heading{font:600 28px/1.1 Fredoka,sans-serif;color:#143351;margin:1px 44px 14px 0;text-align:left}
#panel #close{display:grid;place-items:center;position:absolute;top:16px;right:16px;width:34px;height:34px;border-radius:50%;background:#e0eaf2;color:#143351;border:none;box-shadow:none}
#panel #close svg{width:18px;height:18px;stroke:currentColor}
#panel #close:focus{outline:none}
#panel #close:focus-visible{box-shadow:0 0 0 3px #1464c5}
#panel #resume{display:block;width:100%;min-height:54px;margin:0 0 14px;border-radius:16px;background:#ffda54;border:2px solid #142e4b;box-shadow:0 3px #142e4b;color:#142e4b;font:600 21px Fredoka,sans-serif}
#panel .pause-list{display:grid;gap:0;border:2px solid #142e4b;border-radius:20px;background:#fff;box-shadow:0 3px #142e4b;overflow:hidden}
#panel .pause-row{display:flex!important;align-items:center;gap:12px;width:100%;min-height:62px;margin:0;padding:9px 12px;border:0;border-radius:0;background:#fff;color:#143351;text-align:left;font:inherit}
#panel .pause-row[hidden]{display:none!important}
#panel .pause-row+.pause-row{border-top:1.5px solid #e3e9ef}
#panel .pause-row:hover{background:#fff8dc}
#panel .pause-row:focus-visible{outline:3px solid #1464c5;outline-offset:-3px}
#panel .pause-ico{display:grid;place-items:center;flex:none;width:40px;height:40px;border-radius:13px;background:#cbe9ff;color:#173653;box-shadow:inset 0 -3px #11294524}
#panel .pause-ico svg{width:22px;height:22px}
#panel .pause-text{flex:1;min-width:0}
#panel .pause-text strong{display:block;font:600 18px/1.15 Fredoka,sans-serif}
#panel .pause-text small{display:block;margin-top:2px;font:800 13px/1.25 Nunito Variable,sans-serif;color:#52677d}
#panel .pause-switch{position:relative;flex:none;width:46px;height:28px;border-radius:20px;background:#c5d2de;border:2px solid #142e4b;transition:background .15s}
#panel .pause-switch:after{content:"";position:absolute;top:2px;left:2px;width:20px;height:20px;border-radius:50%;background:#fff;border:2px solid #142e4b;transition:transform .15s}
#panel .pause-sound[aria-checked=true] .pause-switch{background:#18a865}
#panel .pause-sound[aria-checked=true] .pause-switch:after{transform:translateX(18px)}
#panel .pause-help{margin:14px 0 0;border-radius:16px;background:#eef4f9}
#panel .pause-help summary{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 12px;cursor:pointer;list-style:none;font:600 17px Fredoka,sans-serif;color:#143351}
#panel .pause-help summary::-webkit-details-marker{display:none}
#panel .pause-help summary:after{content:"";margin-left:auto;width:9px;height:9px;border-right:2.5px solid #3a6180;border-bottom:2.5px solid #3a6180;transform:rotate(45deg) translateY(-3px);transition:transform .15s}
#panel .pause-help[open] summary:after{transform:rotate(225deg) translate(-2px,-2px)}
#panel .pause-help .pause-ico{width:34px;height:34px;background:#fff}
#panel .pause-help .pause-ico svg{width:20px;height:20px}
#panel #guide{display:grid;grid-template-columns:auto 1fr;gap:7px 14px;margin:0;padding:2px 14px 14px;background:none;border-radius:0}
#panel #guide dt{margin:0;font:900 14px Nunito Variable,sans-serif;color:#52677d}
#panel #guide dd{margin:0;text-align:right;font:900 14px Nunito Variable,sans-serif;color:#143351}
/* Campus map page on the same paper style */
#panel #mapPage .legend{color:#143351;font-weight:900}
#panel #mapPage .legend b{color:#9a6a00}
#panel #mapReadout{color:#1362b6}
#panel #mapPage .credit{color:#52677d}
#panel #mapPage h2,#panel #mapPage h3,#panel #travel:before{color:#143351!important}
#panel #travel button{background:#fff;color:#143351;border:2px solid #142e4b;box-shadow:0 2px #142e4b;border-radius:14px;font-weight:900}
#panel #travel button:hover{background:#fff5cf}
#panel #map{border:2px solid #142e4b}
`;
document.head.append(css);
