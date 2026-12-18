const by=id=>document.getElementById(id);
const panel=by('gooseAccountDialog'), launcher=by('gooseSignIn'), bag=by('gooseBackpack'), hud=by('gooseHudBackpack'), reward=by('gooseSaveReward');
const form=by('gooseEmailForm'), verify=by('gooseCodeForm'), feedback=by('gooseAccountStatus');
const providers=['google','apple'];
let state={},pendingEmail='',busy=false,pending=false,authMode='password',setupOpen=false;
let rewardView='',celebrateWhenReady=false,sessionStatus='loading',sessionRequest,checkedAt=0;
const equipKey='campus-goose.equipped-pin.v1';
let equipped=false;
try{equipped=localStorage.getItem(equipKey)==='1';}catch{}
const pinArt='<svg viewBox="0 0 80 80" aria-hidden="true"><path d="M40 10 61 17 69 37 60 60 39 70 18 61 11 39 19 18Z" fill="#c1822d" stroke="#143450" stroke-width="3"/><circle cx="40" cy="38" r="25" fill="#173c5b" stroke="#ffde70" stroke-width="5"/><path d="m40 20 5 12 13 1-10 8 3 13-11-7-11 7 3-13-10-8 13-1z" fill="#ffe290"/></svg>';
const item=document.createElement('div');
item.id='goosePinItem';item.hidden=true;
item.innerHTML='<div class="goose-item-art">'+pinArt+'</div><div class="goose-item-copy"><strong>Campus Pin</strong><span>Solo challenge reward</span></div><button id="gooseEquipPin" type="button" aria-pressed="false">Equip</button>';
const inventory=by('gooseInventory');
inventory.after(item);
const equipButton=item.querySelector('button');
const retry=document.createElement('button');
retry.id='gooseAccountRetry';retry.type='button';retry.textContent='Try again';retry.hidden=true;
feedback.before(retry);
const section=panel.querySelector('section');
const mark=document.createElement('div');
mark.className='goose-prize-mark';
mark.setAttribute('aria-hidden','true');
mark.innerHTML='<span>'+pinArt+'</span>';
mark.hidden=true;
const overline=document.createElement('div');
overline.className='goose-prize-label';
overline.hidden=true;
section.insertBefore(mark,by('gooseAccountTitle'));
section.insertBefore(overline,by('gooseAccountTitle'));
const rewardNext=document.createElement('button');
rewardNext.type='button';rewardNext.id='goosePrizeNext';rewardNext.hidden=true;
const later=document.createElement('button');
later.type='button';later.id='goosePrizeLater';later.textContent='Claim later';later.hidden=true;
section.insertBefore(rewardNext,form);
section.insertBefore(later,feedback);
const login=document.createElement('form');login.id='gooseLoginForm';login.hidden=true;
login.innerHTML='<label for="gooseLoginEmail">Email</label><input id="gooseLoginEmail" type="email" autocomplete="username" maxlength="254" required><label for="gooseLoginPassword">Password</label><input id="gooseLoginPassword" type="password" autocomplete="current-password" maxlength="128" required><button type="submit">Sign in</button>';
form.before(login);
const toCode=document.createElement('button');toCode.type='button';toCode.id='gooseUseCode';toCode.className='goose-link';toCode.textContent='Create account';
const forgot=toCode.cloneNode(false);forgot.id='gooseForgotPassword';forgot.textContent='Forgot password?';
const links=document.createElement('div');links.id='gooseLoginLinks';links.append(toCode,forgot);
login.after(links);
const toPassword=document.createElement('button');toPassword.type='button';toPassword.id='gooseUsePassword';toPassword.className='goose-link';toPassword.textContent='Back to sign in';
verify.after(toPassword);
const setup=document.createElement('form');setup.id='gooseSetupForm';setup.hidden=true;
setup.innerHTML='<input id="gooseSetupEmail" type="email" autocomplete="username" hidden readonly><div id="gooseUsernameField"><label for="gooseUsername">Username</label><input id="gooseUsername" autocomplete="nickname" autocapitalize="off" spellcheck="false" maxlength="16" pattern="[A-Za-z0-9_]{3,16}" required><small>3–16 letters, numbers or _</small></div><label for="gooseNewPassword">Password</label><input id="gooseNewPassword" type="password" autocomplete="new-password" minlength="8" maxlength="128" required><small>At least 8 characters</small><button type="submit">Save account</button>';
inventory.before(setup);
const changePassword=document.createElement('button');changePassword.type='button';changePassword.id='gooseChangePassword';changePassword.className='goose-link';changePassword.textContent='Change password';changePassword.hidden=true;
const bagIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6V5a3 3 0 0 1 6 0v1M5 21V11a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v10zM8 16h8v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const personIcon='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M4 21a8 8 0 0 1 16 0" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
const bagHead=document.createElement('h3');bagHead.id='gooseBackpackHead';bagHead.innerHTML=bagIcon+'<span>Backpack</span>';bagHead.hidden=true;
inventory.before(bagHead);
const closeIcon='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="m6 6 12 12M6 18 18 6"/></svg>';
// Creator: Sign in sits in the title row beside the dice, styled like it.
// Creator: account link sits under the intro line; the title row stays title + dice.
const intro=by('hangoutIntro');if(intro)intro.after(launcher);
launcher.innerHTML=personIcon+'<span></span>';
const launcherText=launcher.querySelector('span');
// HUD: badge shows a pin when it is equipped, a gold dot when a reward is waiting.
const hudBadge=document.createElement('i');hudBadge.className='goose-hud-badge';hudBadge.setAttribute('aria-hidden','true');hud.append(hudBadge);
// The HUD button opens your account; the backpack is a section inside it.
hud.querySelector('svg')?.remove();hud.insertAdjacentHTML('afterbegin',personIcon);
const hudText=hud.querySelector('span');
// Dialog header, matching the Minigames panel: icon tile, overline, title.
const head=document.createElement('div');head.className='goose-dialog-head';
const headIcon=document.createElement('span');headIcon.className='goose-dialog-icon';headIcon.innerHTML=personIcon;
const headText=document.createElement('div');
const headOver=document.createElement('small');headOver.textContent='Campus Goose';
section.insertBefore(head,by('gooseAccountTitle'));
head.append(headIcon,headText);headText.append(headOver,by('gooseAccountTitle'));
by('gooseClose').innerHTML=closeIcon;
// Hide Backpack during matches without a page-wide :has() selector.
const score=by('fieldScore');
const syncScore=()=>document.documentElement.classList.toggle('goose-match-live',!!score&&!score.hidden);
if(score){new MutationObserver(syncScore).observe(score,{attributes:true,attributeFilter:['hidden']});syncScore();}
const artwork=document.createElement('style');
artwork.textContent=`
#gooseBackpack{display:none!important}
#fieldStart .options:has(#gooseSaveReward:not([hidden])){flex-wrap:wrap}
#fieldStart .options #gooseSaveReward{flex:1 0 100%;min-height:36px;margin:0;padding:4px 0 0;background:none;border:0;box-shadow:none;color:#ffe290;font:800 14px Nunito Variable,sans-serif;text-decoration:underline;text-underline-offset:3px}
#designer #gooseSignIn{display:inline-flex;align-items:center;gap:6px;justify-self:start;width:max-content;min-height:40px;margin:-10px 0 calc(var(--space) - 6px);padding:0;border:0;background:none;box-shadow:none;color:#1454a0;font:600 15px Fredoka,sans-serif;text-decoration:none}
#designer #gooseSignIn svg{width:17px;height:17px;flex:none}
#designer #gooseSignIn span{text-decoration:underline;text-decoration-thickness:1.5px;text-underline-offset:3px;text-decoration-color:#1454a066}
#designer #gooseSignIn:hover span{text-decoration-color:currentColor}
#gooseHudBackpack{position:relative;display:flex;align-items:center;justify-content:center;gap:7px;height:var(--size);padding:0 15px 0 12px;border-radius:50px;color:#fff;font:600 clamp(16px,1.4vw,20px) Fredoka,sans-serif}
#gooseHudBackpack svg{width:24px;height:24px;flex:none}
#gooseHudBackpack .goose-hud-badge{display:none;position:absolute;right:-4px;top:-5px;width:20px;height:20px;border-radius:50%;background:#173c5b url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m12 4 2.3 5 5.4.5-4.1 3.6 1.2 5.3L12 15.6l-4.8 2.8 1.2-5.3-4.1-3.6 5.4-.5z' fill='%23ffe290'/%3E%3C/svg%3E") center/14px no-repeat;border:2px solid #ffd54a;box-shadow:0 1px 3px #0006}
html[data-campus-pin-equipped] #gooseHudBackpack .goose-hud-badge{display:block}
html[data-goose-reward-waiting] #gooseHudBackpack .goose-hud-badge{display:block;width:13px;height:13px;top:-3px;right:-2px;background:#ffd54a;border:2px solid #fff}
@media(max-width:640px){#gooseHudBackpack{width:var(--size);padding:0}#gooseHudBackpack span{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}#gooseHudBackpack svg{width:21px;height:21px}}
html.goose-match-live #gooseHudBackpack{visibility:hidden}
#gooseAccountDialog{width:min(395px,calc(100% - 24px));padding:0;background:#fffdf4;color:#143351;border:3px solid #163754;border-radius:30px;box-shadow:0 6px #142d49,0 14px 32px #03142540;max-height:calc(100dvh - 30px)}
#gooseAccountDialog::backdrop{background:#081d3a8f;-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)}
#gooseAccountDialog section{padding:22px 20px 18px}
#gooseAccountDialog .goose-dialog-head{display:flex;align-items:center;gap:11px;margin:0 40px 4px 0}
#gooseAccountDialog .goose-dialog-icon{display:grid;place-items:center;flex:none;width:48px;height:48px;border-radius:16px;background:#cbe9ff;color:#173653;box-shadow:inset 0 -4px #11294524}
#gooseAccountDialog .goose-dialog-icon svg{width:28px;height:28px}
#gooseAccountDialog .goose-dialog-head small{display:block;color:#3a6180;font:1000 11px Nunito Variable,sans-serif;letter-spacing:.09em;text-transform:uppercase}
#gooseAccountDialog h2{margin:1px 0 0;font:600 26px/1.08 Fredoka,sans-serif;color:#143351;text-wrap:balance}
#gooseAccountDialog p{color:#52677d;font:750 15px/1.4 Nunito Variable,sans-serif;margin:10px 0 14px}
#gooseAccountDialog label{display:block;font:900 14px Nunito Variable,sans-serif;color:#143351;margin:2px 0 4px}
#gooseAccountDialog input{border:2px solid #142e4b;border-radius:14px;padding:11px 13px;font:800 16px Nunito Variable,sans-serif;margin:0 0 10px}
#gooseAccountDialog input:focus{outline:3px solid #1464c5;outline-offset:2px}
#gooseAccountDialog button{border-radius:16px}
#gooseAccountDialog #gooseClose{display:grid;place-items:center;position:absolute;right:14px;top:14px;width:34px;height:34px;min-height:0;padding:0;margin:0;border:none;border-radius:50%;background:#e0eaf2;color:#143351}
#gooseAccountDialog #gooseClose svg{width:18px;height:18px}
#gooseAccountDialog #gooseClose:hover{background:#d2e0ec}
#gooseAccountDialog button:focus-visible,#gooseHudBackpack:focus-visible,#gooseSignIn:focus-visible{outline:3px solid #1464c5;outline-offset:3px}
#gooseAccountDialog #goosePrizeNext,#gooseAccountDialog #gooseClaim,#gooseAccountDialog button[type=submit]{min-height:52px;background:#ffda54;border:2px solid #142e4b;box-shadow:0 3px #142e4b;color:#142e4b;font:600 19px Fredoka,sans-serif}
#gooseAccountDialog #goosePrizeNext:hover,#gooseAccountDialog #gooseClaim:hover,#gooseAccountDialog button[type=submit]:hover{background:#ffe57d}
#gooseAccountDialog #goosePrizeLater,#gooseAccountDialog #gooseChangeEmail,#gooseAccountDialog #gooseSignOut{border:none;background:transparent;color:#3a6180;font:900 14px Nunito Variable,sans-serif;min-height:40px;margin:2px 0 0}
#gooseAccountDialog #goosePrizeLater:hover,#gooseAccountDialog #gooseChangeEmail:hover,#gooseAccountDialog #gooseSignOut:hover{background:#e9f1f7}
#gooseAccountDialog #gooseSignOut{margin-top:22px;border-top:1.5px solid #e3e9ef;border-radius:0;padding-top:12px;font-size:13px;color:#6a7f93}
#gooseAccountDialog #gooseSignOut:hover{background:transparent;color:#143351}
#gooseAccountDialog #gooseSignOut[data-confirm]{color:#b3261e;font-weight:1000}
#gooseAccountDialog .goose-link{width:100%;min-height:40px;margin:2px 0 0;border:none;background:transparent;color:#1454a0;font:900 14px Nunito Variable,sans-serif;text-decoration:underline;text-underline-offset:3px;text-decoration-color:#1454a066}
#gooseLoginLinks{display:flex;justify-content:space-between;align-items:center;gap:10px}
#gooseAccountDialog #gooseLoginLinks button{width:auto;padding:6px 0}
#gooseAccountDialog .goose-link:hover{background:#e9f1f7}
#gooseAccountDialog #goosePrizeNext.goose-skip{min-height:40px;background:transparent;border:none;box-shadow:none;color:#3a6180;font:900 14px Nunito Variable,sans-serif}
#gooseAccountDialog form small{display:block;margin:-6px 0 10px;font:800 12px Nunito Variable,sans-serif;color:#6a7f93}
#gooseAccountDialog #gooseSetupForm{margin:12px 0 4px;padding:14px;border:2px solid #142e4b;border-radius:20px;background:#fff;box-shadow:0 3px #142e4b;text-align:left}
#gooseAccountDialog #gooseAccountRetry{background:#fff;border:2px solid #142e4b;box-shadow:0 2px #142e4b;font:600 17px Fredoka,sans-serif}
#gooseAccountDialog #gooseInventory{margin:14px 0 6px;padding:14px;border:2px dashed #9fb6cb;border-radius:18px;text-align:center}
#gooseAccountDialog #gooseAccountStatus{margin:8px 0 0;font-size:14px;color:#2d5a3f;text-align:center}
#gooseAccountDialog #gooseAccountStatus:empty{display:none}
/* Reward screen */
#gooseAccountDialog[data-reward]{text-align:center;overflow-x:hidden}
#gooseAccountDialog[data-reward] .goose-dialog-head{display:block;margin:0}
#gooseAccountDialog[data-reward] .goose-dialog-icon{display:none}
#gooseAccountDialog[data-reward] .goose-dialog-head small{display:none}
#gooseAccountDialog[data-reward] h2{font-size:30px;margin:4px 0 0}
#gooseAccountDialog[data-reward] section{padding-top:24px}
#gooseAccountDialog[data-reward] form{text-align:left}
#gooseAccountDialog .goose-prize-mark{position:relative;display:grid;place-items:center;width:200px;height:156px;margin:-4px auto 8px}
#gooseAccountDialog .goose-prize-mark:before{content:"";position:absolute;width:210px;height:210px;border-radius:50%;background:repeating-conic-gradient(#ffe48a 0 12deg,#fff6d6 12deg 24deg);-webkit-mask:radial-gradient(closest-side,#000 55%,transparent);mask:radial-gradient(closest-side,#000 55%,transparent);animation:gooseRays 18s linear infinite}
#gooseAccountDialog .goose-prize-mark span{position:relative;display:grid;place-items:center;width:118px;height:118px;border-radius:30px;background:#cbe9ff;border:3px solid #142e4b;box-shadow:0 5px #142e4b,inset 0 -7px #11294524;animation:goosePop .55s cubic-bezier(.3,1.6,.5,1) both}
#gooseAccountDialog .goose-prize-mark svg{width:96px;height:96px;filter:drop-shadow(0 4px #17365333)}
#gooseAccountDialog[data-reward=saved] .goose-prize-mark span{background:#d8f2e4}
#gooseAccountDialog .goose-prize-label{display:inline-block;margin:0 0 4px;padding:4px 10px;border-radius:20px;background:#173c5b;color:#ffe290;font:1000 11px Nunito Variable,sans-serif;letter-spacing:.09em;text-transform:uppercase}
@keyframes gooseRays{to{transform:rotate(1turn)}}
@keyframes goosePop{from{transform:scale(.4) rotate(-12deg);opacity:0}}
@media(prefers-reduced-motion:reduce){#gooseAccountDialog .goose-prize-mark:before,#gooseAccountDialog .goose-prize-mark span{animation:none}}
#gooseAccountActions{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:20px;padding-top:10px;border-top:1.5px solid #e3e9ef}
#gooseAccountActions:not(:has(> :not([hidden]))){display:none}
#gooseAccountDialog #gooseAccountActions #gooseSignOut,#gooseAccountDialog #gooseAccountActions #gooseChangePassword{width:auto;margin:0;border:none;padding:8px 4px;font-size:14px;white-space:nowrap}
/* Backpack: a section inside the account panel */
#gooseBackpackHead{display:flex;align-items:center;gap:8px;margin:16px 0 2px;padding-top:14px;border-top:1.5px solid #e3e9ef;font:600 19px/1.2 Fredoka,sans-serif;color:#143351;text-align:left}
#gooseBackpackHead svg{width:21px;height:21px;flex:none}
#gooseBackpackHead+#gooseInventory{margin-top:8px}
/* Backpack item */
#goosePinItem{display:grid;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:11px;background:#fff;border:2px solid #142e4b;box-shadow:0 3px #142e4b;border-radius:21px;text-align:left;padding:9px;margin:14px 0 6px}
#goosePinItem .goose-item-art{position:relative;width:64px;height:64px;display:grid;place-items:center;background:#cbe9ff;border-radius:17px;box-shadow:inset 0 -5px #11294524}
#goosePinItem svg{width:54px;height:54px}
#goosePinItem strong{display:block;font:600 21px/1.1 Fredoka,sans-serif;color:#143351}
#goosePinItem .goose-item-copy span{display:block;font:900 13px Nunito Variable,sans-serif;margin-top:3px;color:#3a6180}
#goosePinItem[data-equipped]{background:#fff8dc;border-color:#142e4b}
#goosePinItem[data-equipped] .goose-item-art{background:#ffe48a}
#goosePinItem[data-equipped] .goose-item-copy span{color:#00754c}
#goosePinItem[data-equipped] .goose-item-art:after{content:"";position:absolute;right:-6px;bottom:-6px;width:24px;height:24px;border-radius:50%;background:#18a865 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='m6 12.5 4 4 8-9' fill='none' stroke='white' stroke-width='3' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/16px no-repeat;border:2px solid #fff;box-shadow:0 1px 2px #0005}
#gooseAccountDialog #gooseEquipPin{width:auto;min-width:84px;min-height:44px;padding:0 14px;margin:0;border:2px solid #142e4b;box-shadow:0 2px #142e4b;background:#ffda54;color:#142e4b;font:600 17px Fredoka,sans-serif}
#gooseAccountDialog #gooseEquipPin[aria-pressed=true]{background:#fff}
#gooseAccountDialog #gooseEquipPin[aria-pressed=true]:hover{background:#f1f5f9}
`;
document.head.append(artwork);
const key='campus-goose.pending-starter.v1';
try{pending=localStorage.getItem(key)==='1';}catch{}
function show(id,on){by(id).hidden=!on;}
async function call(action,body){
 const url='/api/goose-account?action='+action;
 const res=await fetch(url,body===undefined?{cache:'no-store',signal:AbortSignal.timeout(10000)}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await res.json();
 if(!res.ok)throw Error(data.error||'Please try again.');
 return data;
}
// A signed-in account's goose always uses its username; the server enforces this too.
// Signing out restores the guest name that was there before.
let guestName=null,account=null;
function lockName(){
 const field=by('nickname');
 if(!field)return;
 const name=state.signedIn&&state.username||'';
 const was=field.value;
 if(name){
  if(guestName===null)guestName=field.value;
  field.value=name;
 }else if(guestName!==null){
  field.value=guestName;guestName=null;
 }
 // A guest can't use an account's name, so don't hand your username back as the guest name.
 if(!name&&typeof account==='string'&&field.value.trim().toLowerCase()===account.toLowerCase()){
  const names=['Maple','Pip','Dumpling','Bagel','Pebble','Zippy','Mochi','Waffles','Scout','Mango','Sprout','Noodle'];
  field.value=names[Math.floor(Math.random()*names.length)]+Math.floor(10+Math.random()*90);
 }
 field.readOnly=!!name;
 if(name)field.dataset.guest=guestName||'';
 else delete field.dataset.guest;
 field.setAttribute('aria-describedby','gooseNameLock');
 document.documentElement.toggleAttribute('data-goose-name-locked',!!name);
 let note=by('gooseNameLock');
 if(!note){
  note=document.createElement('span');note.id='gooseNameLock';
  document.querySelector('label.traitTitle[for=nickname]')?.append(note);
 }
 note.textContent=name?'Your account name':'';
 if(field.value!==was)field.dispatchEvent(new Event('input'));
 // Signing in mid-game reconnects the goose, so the server re-checks the account
 // and it rejoins in place under your username. Signing out leaves the game for
 // the wardrobe, where you continue as a guest.
 if((name||null)!==account){
  const signedOut=typeof account==='string'&&!name;
  account=name||null;
  dispatchEvent(new CustomEvent('goose:account',{detail:{name:field.value,signedIn:!!name}}));
  if(signedOut&&(!document.body.classList.contains('dressing')||by('studio').classList.contains('editing'))){panel.open&&panel.close();by('editGoose')?.click();}
 }
}
const activity=document.createElement('a')
activity.href='/campus-goose/stats.html'
activity.target='_blank';activity.rel='noopener'
activity.textContent='View player activity ↗'
activity.style.cssText='display:block;text-align:center;color:#13589e;font-weight:900;margin:12px auto'
by('gooseSignOut').before(activity)
function render(){
 lockName();
 activity.hidden=state.role!=='founder'||!!rewardView||setupOpen;
 const enabled=!!state.enabled,signedIn=!!state.signedIn,owned=state.items?.includes('starter-pin');
 launcher.hidden=hud.hidden=false;bag.hidden=true;
 reward.hidden=!enabled||!pending||owned;
 launcherText.textContent=signedIn?(state.username?'@'+state.username:'Finish your account'):'Sign in';
 const hudLabel=signedIn&&state.username?state.username:signedIn?'Account':'Sign in';
 hudText.textContent=hudLabel;hud.setAttribute('aria-label',signedIn?'Your account':'Sign in');hud.title=hud.getAttribute('aria-label');
 document.documentElement.toggleAttribute('data-goose-reward-waiting',!!(enabled&&pending&&!owned));
 item.toggleAttribute('data-equipped',!!(owned&&equipped));
 item.querySelector('.goose-item-copy span').textContent=equipped?'✓ Equipped':'Solo challenge reward';
 document.documentElement.toggleAttribute('data-campus-pin-equipped',!!(owned&&equipped));

 equipButton.textContent=equipped?'Remove':'Equip';
 equipButton.setAttribute('aria-pressed',String(equipped));
 item.hidden=!owned;
 retry.hidden=sessionStatus!=='error';
 const needsSetup=signedIn&&(!state.username||setupOpen);
 const codeMode=authMode!=='password'||!!pendingEmail;
 const recovery=authMode==='recover';
 by('gooseAccountTitle').textContent=signedIn?(state.username?(setupOpen?'Change password':state.username):'Finish your account'):codeMode?(pendingEmail?'Enter your code':recovery?'Reset password':'Create account'):pending?'Save your pin':'Sign in';
 headOver.textContent=signedIn?'Your account':'Campus Goose';
 by('gooseAccountIntro').textContent=needsSetup?(state.username?'Pick a new password for your account.':'Pick a username and password. Next time you sign in with your email and password, no code.'):signedIn?(state.email?'Signed in as '+state.email:'You’re signed in.'):codeMode?(pendingEmail?'We sent a code to '+pendingEmail+'.':recovery?'We’ll email you a code so you can choose a new password.':'Verify your email, then choose a goose name and password.'):pending?'Save your free Campus Pin. Use the same sign-in next time to get it back.':'Use your email to get your goose name and saved items.';
 providers.forEach(p=>show('goose-'+p,!signedIn&&state.providers?.includes(p)));
 const emailOn=state.providers?.includes('email');
 login.hidden=signedIn||codeMode||!emailOn;
 links.hidden=signedIn||codeMode||!emailOn;
 show('gooseEmailForm',!signedIn&&codeMode&&!pendingEmail&&emailOn);
 show('gooseCodeForm',!signedIn&&!!pendingEmail);
 toPassword.hidden=signedIn||!codeMode||!emailOn;
 setup.hidden=!needsSetup;
 by('gooseUsernameField').hidden=!!state.username;
 by('gooseUsername').required=!state.username;
 by('gooseSetupEmail').value=state.email||'';
 setup.querySelector('button[type=submit]').textContent=state.username?'Save password':'Save account';
 changePassword.hidden=!signedIn||!state.username||setupOpen;
 show('gooseInventory',signedIn);
 by('gooseInventory').textContent='No items yet. Win a solo challenge to earn the Campus Pin.';
 show('gooseInventory',signedIn&&!owned&&!needsSetup);
 bagHead.hidden=!signedIn||needsSetup;
 if(needsSetup)item.hidden=true;
 if(sessionStatus==='loading'&&!state.enabled)by('gooseAccountIntro').textContent='Checking your account…';
 if(sessionStatus==='error'&&!state.enabled)by('gooseAccountIntro').textContent='Sign-in couldn’t load. Try again, or keep playing as a guest.';
 show('gooseClaim',signedIn&&pending&&!owned);
 show('gooseSignOut',signedIn);
 if(!rewardView){
   inventory.after(item);
   delete panel.dataset.reward;
   mark.hidden=overline.hidden=rewardNext.hidden=later.hidden=true;
   return;
 }
 panel.dataset.reward=rewardView;
 bagHead.hidden=true;
 if(rewardView==='saved')rewardNext.before(item);
 mark.hidden=overline.hidden=false;
 const saved=rewardView==='saved';
 item.hidden=!saved||!owned;
 const entering=rewardView==='signin';
 overline.textContent=saved?'Saved to backpack':'Solo challenge complete';
 by('gooseAccountTitle').textContent=saved?'Campus Pin saved!':'You earned a Campus Pin!';
 by('gooseAccountIntro').textContent=saved?'It’ll be there next time you sign in.':
   signedIn?'Save your first cosmetic to your backpack.':
   entering?(codeMode?'New here? We’ll email you a one-time code.':'Sign in to keep this reward across devices.'):'Your first cosmetic is ready. Sign in to keep it across devices.';
 rewardNext.hidden=!saved&&(signedIn||entering);
 rewardNext.textContent=saved?'Back to campus':'Sign in to keep it';
 later.hidden=saved||entering;
 login.hidden=!(entering&&!signedIn&&!codeMode&&emailOn);
 links.hidden=login.hidden;
 show('gooseEmailForm',entering&&!signedIn&&codeMode&&!pendingEmail&&emailOn);
 show('gooseCodeForm',entering&&!signedIn&&!!pendingEmail);
 toPassword.hidden=!(entering&&!signedIn&&codeMode&&emailOn);
 setup.hidden=!(saved&&signedIn&&!state.username);
 if(!setup.hidden){setup.after(rewardNext);rewardNext.textContent='Skip for now';rewardNext.classList.add('goose-skip');}
 else{rewardNext.classList.remove('goose-skip');if(saved)item.after(rewardNext);}
 changePassword.hidden=true;
 if(saved&&signedIn&&!state.username)by('gooseAccountIntro').textContent='Now pick a username and password so next time you can sign in without a code.';
 show('gooseInventory',false);
 show('gooseClaim',!saved&&signedIn&&pending&&!owned);
 show('gooseSignOut',false);
 providers.forEach(p=>show('goose-'+p,entering&&!signedIn&&state.providers?.includes(p)));
}
function open(){render();if(!panel.open)panel.showModal();}
async function refresh(){
 if(sessionRequest)return sessionRequest;
 sessionRequest=(async()=>{
   try{const next=await call('session');if(!next.enabled)throw Error('Sign-in is not available right now.');state=next;sessionStatus='ready';checkedAt=Date.now();}
   catch(err){sessionStatus='error';throw err;}
   finally{render();}
 })();
 try{return await sessionRequest;}finally{sessionRequest=null;}
}
// Resolve any cookie rotation before opening a socket. Never put auth tokens
// in a WebSocket URL, a join message or browser storage.
window.gooseIdentity=async(force=false)=>{
 if(sessionRequest)await sessionRequest.catch(()=>{})
 else if(force||sessionStatus==='error'||(state.signedIn&&Date.now()-checkedAt>60000))await refresh().catch(()=>{})
 return state.signedIn&&state.username||null
}
function run(work){
 return async event=>{
   event.preventDefault();
   if(busy)return;
   busy=true;
   if(sessionRequest)await sessionRequest.catch(()=>{});feedback.textContent='';
   try{await work(event);}catch(err){feedback.textContent=err.message;}finally{busy=false;}
 };
}
for(const button of [launcher,bag,hud])button.addEventListener('click',()=>{
 open();
 if(sessionStatus==='error')refresh().catch(()=>{});
});
retry.addEventListener('click',()=>refresh().catch(()=>{}));
equipButton.addEventListener('click',()=>{
 if(!state.items?.includes('starter-pin'))return;
 equipped=!equipped;
 try{localStorage.setItem(equipKey,equipped?'1':'0');}catch{}
 render();feedback.textContent=equipped?'Campus Pin equipped.':'Campus Pin removed.';
});
window.addEventListener('pageshow',event=>{if(event.persisted&&!busy)refresh().catch(()=>{});});
// Keep the sign-in cookie fresh so the multiplayer server can still verify the account.
setInterval(()=>{if(state.signedIn&&!busy&&!document.hidden)refresh().catch(()=>{});},25*60*1000);
render();
function openPrize(){
 if(!state.enabled||state.items?.includes('starter-pin'))return;
 if(panel.open){celebrateWhenReady=true;return;}
 rewardView='earned';
 feedback.textContent='';
 open();
 (state.signedIn?by('gooseClaim'):rewardNext).focus();
}
reward.addEventListener('click',openPrize);
rewardNext.addEventListener('click',()=>{
 if(rewardView==='saved'){panel.close();return;}
 rewardView='signin';render();
 (pendingEmail?by('gooseCode'):authMode!=='password'?by('gooseEmail'):by('gooseLoginEmail')).focus();
});
later.addEventListener('click',()=>panel.close());
panel.addEventListener('close',()=>{
 const shouldOpen=celebrateWhenReady;
 celebrateWhenReady=false;
 if(rewardView){pendingEmail='';feedback.textContent='';}
 rewardView='';render();
 if(shouldOpen&&pending)openPrize();
});
by('gooseClose').addEventListener('click',()=>panel.close());
panel.addEventListener('click',e=>{if(e.target===panel)panel.close();});
providers.forEach(provider=>by('goose-'+provider).addEventListener('click',run(async()=>{
 const {url}=await call('oauth',{provider});location.assign(url);
})));
form.addEventListener('submit',run(async()=>{
 const email=by('gooseEmail').value;
 await call('send',{email}); pendingEmail=email;render();
 feedback.textContent='Check your email for a sign-in code.';by('gooseCode').focus();
}));
async function afterSignIn(viaCode){
 if(sessionRequest)await sessionRequest.catch(()=>{})
 const authModeBeforeSignIn=authMode;
 await refresh();authMode='password';
 if(rewardView){
   if(!state.items?.includes('starter-pin')&&pending){await call('claim',{});await refresh();}
   if(state.items?.includes('starter-pin')){pending=false;try{localStorage.removeItem(key);}catch{}rewardView='saved';render();(state.username?rewardNext:by('gooseUsername')).focus();}
   else by('gooseClaim').focus();
   return;
 }
 if(viaCode&&state.username&&authModeBeforeSignIn==='recover')setupOpen=true;
 render();
 if(!state.username)by('gooseUsername').focus();else if(setupOpen)by('gooseNewPassword').focus();
}
verify.addEventListener('submit',run(async()=>{
 await call('verify',{email:pendingEmail,code:by('gooseCode').value.trim()});
 pendingEmail='';by('gooseCode').value='';await afterSignIn(true);
 if(setupOpen)feedback.textContent='Signed in. Set a new password, or close to keep your old one.';
 else if(state.username&&!rewardView)panel.close();
}));
login.addEventListener('submit',run(async()=>{
 await call('login',{email:by('gooseLoginEmail').value,password:by('gooseLoginPassword').value});
 by('gooseLoginPassword').value='';await afterSignIn(false);
 if(state.username&&!rewardView)panel.close();
}));
setup.addEventListener('submit',run(async()=>{
 const body={password:by('gooseNewPassword').value};
 if(!state.username)body.username=by('gooseUsername').value.trim();
 await call('setup',body);
 by('gooseNewPassword').value='';setupOpen=false;await refresh();
 feedback.textContent='Saved. Next time, sign in with your email and password.';
}));
for(const button of [toCode,forgot])button.addEventListener('click',()=>{authMode=button===forgot?'recover':'code';feedback.textContent='';const e=by('gooseLoginEmail').value;if(e)by('gooseEmail').value=e;render();by('gooseEmail').focus();});
toPassword.addEventListener('click',()=>{authMode='password';pendingEmail='';feedback.textContent='';render();by('gooseLoginEmail').focus();});
changePassword.addEventListener('click',()=>{setupOpen=true;feedback.textContent='';render();by('gooseNewPassword').focus();});
by('gooseChangeEmail').addEventListener('click',()=>{pendingEmail='';feedback.textContent='';render();by('gooseEmail').focus();});
by('gooseClaim').addEventListener('click',run(async()=>{
 await call('claim',{});await refresh();
 if(state.items?.includes('starter-pin')){
   pending=false;try{localStorage.removeItem(key);}catch{}
   if(rewardView)rewardView='saved';
   render();
   if(rewardView)rewardNext.focus();else feedback.textContent='Campus Pin saved to your backpack.';
 }
}));
const signOut=by('gooseSignOut');
// Account actions sit together below the backpack, not inside it.
const accountActions=document.createElement('div');accountActions.id='gooseAccountActions';accountActions.append(changePassword,signOut);section.append(accountActions);
let confirmTimer=0;
function resetSignOut(){clearTimeout(confirmTimer);delete signOut.dataset.confirm;signOut.textContent='Sign out';}
signOut.addEventListener('click',run(async()=>{
 if(!signOut.dataset.confirm){signOut.dataset.confirm='1';signOut.textContent='Tap again to sign out';confirmTimer=setTimeout(resetSignOut,4000);return;}
 resetSignOut();await call('signout',{});pendingEmail='';await refresh();panel.close();
}));
panel.addEventListener('close',()=>{resetSignOut();setupOpen=false;if(!state.signedIn){authMode='password';pendingEmail='';}});
window.addEventListener('goose:solo-complete',()=>{
 if(pending||state.items?.includes('starter-pin'))return;
 pending=true;try{localStorage.setItem(key,'1');}catch{}render();
 if(state.enabled)queueMicrotask(openPrize);
 else celebrateWhenReady=true;
});
refresh().then(()=>{
 if(celebrateWhenReady&&pending){celebrateWhenReady=false;openPrize();}
 const url=new URL(location.href), result=url.searchParams.get('account');
 if(!result)return;
 url.searchParams.delete('account');history.replaceState(null,'',url);
 if(!state.enabled)return;
 open();if(result==='error')feedback.textContent='Sign-in didn’t finish. Try again or keep playing as a guest.';
}).catch(()=>{});
