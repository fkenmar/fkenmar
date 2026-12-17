import {createHash,randomBytes} from 'node:crypto';

const prefix = '__Secure-goose-';
const scope = '/api/goose-account';
// Cookies are scoped to /api so the multiplayer socket (/api/flock) can verify the Dev role.
const cookiePath = '/api';
const prod = 'https://www.kenmar.dev';
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const usernamePattern = /^[A-Za-z0-9_]{3,16}$/;
function cookie(name,value,maxAge){
  return prefix+name+'='+encodeURIComponent(value)+'; Path='+cookiePath+'; Max-Age='+maxAge+'; HttpOnly; Secure; SameSite=Lax';
}
function legacy(name){
  return prefix+name+'=; Path='+scope+'; Max-Age=0; HttpOnly; Secure; SameSite=Lax';
}
function cookies(req){
  const result=Object.create(null);
  for(const token of (req.headers.cookie||'').split(';')){
    const i=token.indexOf('='); if(i<0)continue;
    const key=token.slice(0,i).trim();
    if(key.startsWith(prefix))try{result[key.slice(prefix.length)]=decodeURIComponent(token.slice(i+1));}catch{}
  }
  return result;
}
function origins(){
  return new Set([prod,'https://kenmar.dev',...[process.env.VERCEL_URL,process.env.VERCEL_BRANCH_URL].filter(Boolean).map(v=>'https://'+v)]);
}
function config(){
  const url=process.env.GOOSE_SUPABASE_URL||'';
  const key=process.env.GOOSE_SUPABASE_PUBLISHABLE_KEY;
  const providers=(process.env.GOOSE_AUTH_PROVIDERS||'').split(',').map(s=>s.trim()).filter(p=>['google','apple','email'].includes(p));
  return /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)&&key&&providers.length?{url,key,providers}:null;
}
function send(res,status,body){res.status(status).json(body);}
function clear(res){
  res.setHeader('Set-Cookie',[...['access','refresh','verifier'].map(n=>cookie(n,'',0)),...['access','refresh','verifier'].map(legacy)]);
}
function save(res,s){
  res.setHeader('Set-Cookie',[
    cookie('access',s.access_token,Math.min(3600,s.expires_in||3600)),
    cookie('refresh',s.refresh_token,30*24*60*60),
    cookie('verifier','',0),
    legacy('access'),legacy('refresh'),legacy('verifier')
  ]);
}
async function upstream(c,path,{token,method='GET',body,prefer}={}){
  const headers={apikey:c.key,Accept:'application/json'};
  if(token)headers.Authorization='Bearer '+token;
  if(body)headers['Content-Type']='application/json';
  if(prefer)headers.Prefer=prefer;
  const r=await fetch(c.url+path,{method,headers,body:body?JSON.stringify(body):undefined,cache:'no-store',signal:AbortSignal.timeout(8000)});
  return {ok:r.ok,status:r.status,value:await r.json().catch(()=>null)};
}
async function session(c,jar,res){
  if(jar.access){
    const r=await upstream(c,'/auth/v1/user',{token:jar.access});
    if(r.ok&&r.value?.id)return {token:jar.access,user:r.value};
    if(![401,403].includes(r.status))throw Error('Auth unavailable');
  }
  if(!jar.refresh)return null;
  const r=await upstream(c,'/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:jar.refresh}});
  if(!r.ok){if(r.status>=500||r.status===429)throw Error('Auth unavailable');return null;}
  const s=r.value;
  if(!s?.access_token||!s?.refresh_token||!s?.user?.id)throw Error('Missing session');
  save(res,s);return {token:s.access_token,user:s.user};
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('Referrer-Policy','no-referrer');
  const c=config(), jar=cookies(req), action=req.query?.action||'session';
  if(!c)return send(res,200,{enabled:false});
  const hostOrigin='https://'+req.headers.host;
  const origin=origins().has(hostOrigin)?hostOrigin:prod;
  const back=(error=false)=>{res.setHeader('Location',origin+'/campus-goose/?account='+(error?'error':'open'));return res.status(303).end();};
  try{
    if(req.method==='GET'&&action==='callback'){
      const code=req.query?.code;
      if(typeof code!=='string'||code.length>160||!jar.verifier)return back(true);
      const r=await upstream(c,'/auth/v1/token?grant_type=pkce',{method:'POST',body:{auth_code:code,code_verifier:jar.verifier}});
      if(!r.ok||!r.value?.access_token||!r.value?.refresh_token)return back(true);
      save(res,r.value);return back();
    }
    if(req.method==='GET'&&action==='session'){
      const s=await session(c,jar,res);
      if(!s)return send(res,200,{enabled:true,providers:c.providers,signedIn:false});
      // Move cookies from the old /api/goose-account path to /api (one-time migration).
      if(s.token===jar.access&&jar.refresh)res.setHeader('Set-Cookie',[cookie('access',jar.access,3600),cookie('refresh',jar.refresh,30*24*60*60),legacy('access'),legacy('refresh')]);
      const [r,p,g]=await Promise.all([
        upstream(c,'/rest/v1/goose_inventory?select=item_id&order=granted_at.asc',{token:s.token}),
        upstream(c,'/rest/v1/goose_profiles?select=username',{token:s.token}),
        upstream(c,'/rest/v1/goose_roles?select=role',{token:s.token})
      ]);
      if(!r.ok)throw Error('Backpack unavailable');
      if(!p.ok||!Array.isArray(p.value))throw Error('Profile unavailable');
      const username=p.value[0]?.username||null;
      const role=g.ok&&Array.isArray(g.value)&&g.value[0]?.role||null;
      return send(res,200,{enabled:true,providers:c.providers,signedIn:true,email:s.user.email||null,username,role,items:r.value.map(row=>row.item_id)});
    }
    if(req.method!=='POST')return send(res,405,{error:'Method not allowed.'});
    if(req.headers.origin!==origin||!String(req.headers['content-type']||'').startsWith('application/json'))return send(res,403,{error:'Open Campus Goose and try again.'});
    const body=req.body&&typeof req.body==='object'?req.body:{};
    if(action==='oauth'&&['google','apple'].includes(body.provider)&&c.providers.includes(body.provider)){
      const verifier=randomBytes(32).toString('base64url');
      const challenge=createHash('sha256').update(verifier).digest('base64url');
      const u=new URL(c.url+'/auth/v1/authorize');
      u.search=new URLSearchParams({provider:body.provider,redirect_to:origin+scope+'?action=callback',code_challenge:challenge,code_challenge_method:'s256'}).toString();
      res.setHeader('Set-Cookie',cookie('verifier',verifier,600));return send(res,200,{url:u.href});
    }
    if((action==='send'||action==='verify')&&c.providers.includes('email')){
      const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
      if(email.length>254||!emailPattern.test(email))return send(res,400,{error:'Enter a valid email address.'});
      if(action==='send'){
        const r=await upstream(c,'/auth/v1/otp',{method:'POST',body:{email,create_user:true}});
        return r.ok?send(res,200,{sent:true}):send(res,r.status===429?429:503,{error:r.status===429?'Wait a minute before requesting another code.':'Email sign-in is unavailable right now.'});
      }
      const code=body.code;
      if(typeof code!=='string'||!/^\d{6,10}$/.test(code))return send(res,400,{error:'Enter the code from your email.'});
      const r=await upstream(c,'/auth/v1/verify',{method:'POST',body:{email,token:code,type:'email'}});
      if(!r.ok||!r.value?.access_token||!r.value?.refresh_token)return send(res,400,{error:'That code is invalid or expired. Try a new one.'});
      save(res,r.value);return send(res,200,{signedIn:true});
    }
    if(action==='login'&&c.providers.includes('email')){
      const email=typeof body.email==='string'?body.email.trim().toLowerCase():'';
      const password=typeof body.password==='string'?body.password:'';
      if(email.length>254||!emailPattern.test(email)||!password||password.length>128)return send(res,400,{error:'Enter your email and password.'});
      const r=await upstream(c,'/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});
      if(r.status===429)return send(res,429,{error:'Too many tries. Wait a minute and try again.'});
      if(!r.ok||!r.value?.access_token||!r.value?.refresh_token)return send(res,400,{error:'Wrong email or password. Choose Forgot password to get an email code.'});
      save(res,r.value);return send(res,200,{signedIn:true});
    }
    if(action==='setup'){
      const s=await session(c,jar,res);
      if(!s)return send(res,401,{error:'Sign in again to finish your account.'});
      const username=body.username===undefined?undefined:String(body.username).trim();
      const password=body.password===undefined?undefined:String(body.password);
      if(username!==undefined&&!usernamePattern.test(username))return send(res,400,{error:'Usernames are 3–16 letters, numbers or underscores.'});
      if(password!==undefined&&(password.length<8||password.length>128))return send(res,400,{error:'Use at least 8 characters for your password.'});
      if(username===undefined&&password===undefined)return send(res,400,{error:'Nothing to save.'});
      if(username!==undefined){
        // A setup retry can follow a successful profile insert and a failed
        // password update. A player never competes with their own username.
        const profile=await upstream(c,'/rest/v1/goose_profiles?select=username',{token:s.token});
        if(!profile.ok||!Array.isArray(profile.value))throw Error('Profile unavailable');
        const own=profile.value[0]?.username;
        if(!own||own.toLowerCase()!==username.toLowerCase()){
          const path='/rest/v1/goose_profiles'+(own?'?owner_id=eq.'+encodeURIComponent(s.user.id):'');
          const r=await upstream(c,path,{method:own?'PATCH':'POST',token:s.token,body:own?{username}:{owner_id:s.user.id,username},prefer:'return=minimal'});
          if(r.status===409||r.value?.code==='23505'){
            const current=await upstream(c,'/rest/v1/goose_profiles?select=username',{token:s.token});
            if(!current.ok)throw Error('Profile unavailable');
            if(current.value?.[0]?.username?.toLowerCase()!==username.toLowerCase())return send(res,409,{error:'That username belongs to another account. Try another.'});
          }else if(!r.ok)throw Error('Profile unavailable');
        }
      }
      if(password!==undefined){
        const r=await upstream(c,'/auth/v1/user',{method:'PUT',token:s.token,body:{password}});
        if(!r.ok){
          const code=r.value?.error_code||r.value?.code;
          if(code==='reauthentication_needed')return send(res,400,{error:'For security, sign in with an email code again, then set your password.'});
          if(code==='weak_password'||r.status===422)return send(res,400,{error:r.value?.msg||'Pick a stronger password.'});
          throw Error('Password unavailable');
        }
      }
      return send(res,200,{saved:true});
    }
    if(action==='claim'){
      const s=await session(c,jar,res);
      if(!s)return send(res,401,{error:'Sign in to save your pin.'});
      const r=await upstream(c,'/rest/v1/goose_inventory?on_conflict=owner_id,item_id',{method:'POST',token:s.token,body:{owner_id:s.user.id,item_id:'starter-pin'},prefer:'resolution=ignore-duplicates,return=minimal'});
      if(!r.ok)throw Error('Claim unavailable');
      return send(res,200,{saved:true});
    }
    if(action==='signout'){
      const s=await session(c,jar,res);
      if(s){const r=await upstream(c,'/auth/v1/logout?scope=local',{method:'POST',token:s.token});if(!r.ok&&r.status!==401)throw Error('Sign-out unavailable');}
      clear(res);return send(res,200,{signedOut:true});
    }
    return send(res,404,{error:'Sign-in option not available.'});
  }catch{
    return req.method==='GET'&&action==='callback'?back(true):send(res,503,{error:'Accounts are unavailable right now. You can still play.'});
  }
}
