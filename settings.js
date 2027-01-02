// Settings: profile, appearance, security, subscription. Looks are saved to profiles/{id}/settings/look
import {db,saveName,changeEmail,sendReset,logOut,friendly,log} from './auth.js';
import {doc,getDoc,setDoc} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const $=id=>document.getElementById(id),DEF={color:'#16355c',opacity:45,blur:22,bg:'',photo:'',image:''};
let saved={...DEF};
const ref=u=>doc(db,'profiles',u.uid,'settings','look');
const jpeg=s=>/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(s||'');
export function apply(v){
 const hex=/^#[0-9a-f]{6}$/i.test(v.color)?v.color:DEF.color,a=Math.round(Math.min(85,Math.max(0,v.opacity))*2.55),h=n=>Math.round(n).toString(16).padStart(2,'0');
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)),light=(.299*r+.587*g+.114*b)>150&&v.opacity>35;
 let st=$('look');if(!st){st=document.createElement('style');st.id='look';document.head.append(st)}
 const custom=v.color!==DEF.color||v.opacity!==DEF.opacity||v.blur!==DEF.blur;
 st.textContent=custom?`.win.glass,.rail.glass{background:linear-gradient(160deg,${hex}${h(a*.55)},${hex}${h(a)});backdrop-filter:blur(${+v.blur}px) saturate(150%);-webkit-backdrop-filter:blur(${+v.blur}px) saturate(150%)}${light?'.win,.rail{--ink:#10263f;--soft:#2f4c6a;color:#10263f}':''}`:'';
 if(v.bg==='custom'&&jpeg(v.image))document.documentElement.style.setProperty('--photo',`url(${v.image})`);else window.backdrop?.(v.bg==='custom'?'':v.bg);
 if(jpeg(v.photo))document.querySelectorAll('.av').forEach(e=>{e.style.backgroundImage=`url(${v.photo})`;e.textContent=''});
}
export async function load(user){try{const s=await getDoc(ref(user));saved={...DEF,...(s.data()||{})};apply(saved)}catch(e){console.warn(e)}}
async function shrink(file,max,limit,square){
 const img=await createImageBitmap(file);let side=max,q=.86,out;
 do{const c=document.createElement('canvas'),m=Math.min(img.width,img.height),sw=square?m:img.width,sh=square?m:img.height,k=Math.min(1,side/Math.max(sw,sh));
  c.width=sw*k;c.height=sh*k;c.getContext('2d').drawImage(img,(img.width-sw)/2,(img.height-sh)/2,sw,sh,0,0,c.width,c.height);out=c.toDataURL('image/jpeg',q);q-=.1;if(q<.5){q=.8;side*=.8}}while(out.length>limit);
 return out;
}
export async function mount(root,user){
 await load(user);
 const name=$('who').textContent,pw=user.providerData?.some(p=>p.providerId==='password');let draft={...saved},newName=name;
 root.innerHTML=`<h1>Settings</h1><p class="sub">Make VYRO yours.</p><div class="set"><nav>${['Profile','Appearance','Security','Subscription','Account'].map((t,i)=>`<button type="button" data-p="${i}">${t}</button>`).join('')}</nav><div>
 <section><h2>Profile</h2><label>Username<input id="sname" maxlength="60"></label><label class="btn">Upload profile picture<input id="sphoto" type="file" accept="image/*" hidden></label><small>Cropped to a square.</small></section>
 <section><h2>Background</h2><div class="row">${[['','Random'],['0','Sunset'],['1','Storm'],['2','Coast']].map(([v,t])=>`<button type="button" class="btn" data-bg="${v}">${t}</button>`).join('')}<label class="btn" data-bg="custom">Upload your own<input id="simg" type="file" accept="image/*" hidden></label></div>
  <h2>Glass</h2><div class="row"><input type="color" id="pick" aria-label="Pick a glass colour"><input id="hex" maxlength="7" aria-label="Colour code" placeholder="#16355c"></div>
  <label>Strength<input type="range" id="op" min="0" max="85"></label><label>Blur<input type="range" id="bl" min="0" max="40"></label><button type="button" class="btn" id="reset">Reset glass</button></section>
 <section><h2>Password</h2><p>We’ll email you a secure link to change it.</p><button type="button" class="btn" id="spw">Email me a password link</button>
  <h2>Email</h2><p id="cur"></p>${pw?'<form id="sem"><input id="nem" type="email" placeholder="New email" required><input id="epw" type="password" placeholder="Current password" required autocomplete="current-password"><button class="btn">Send confirmation email</button></form><small>Your email changes only after you open the link sent to the new address.</small>':'<small>You sign in with Google, so your email is managed there.</small>'}
  <h2>Phone</h2><small>Phone numbers aren’t supported yet, because text messages cost money to send.</small></section>
 <section><h2>Your plan</h2><div class="plan"><b>Free</b><small>Paid memberships aren’t open yet. You haven’t been charged anything.</small></div><h2>VYRO Coins</h2><small>Wallets aren’t open yet.</small></section>
 <section><h2>Account</h2><p id="since"></p><small>Linking social accounts is planned for February 28 2027.</small><button type="button" class="btn" id="sout">Log out</button></section>
 <p id="smsg" role="status"></p></div></div><div id="savebar" hidden><span>You have unsaved changes</span><button type="button" class="btn" id="undo">Discard</button><button type="button" class="btn" id="save">Save changes</button></div>`;
 const say=t=>$('smsg').textContent=t,tabs=root.querySelectorAll('[data-p]'),panes=root.querySelectorAll('section');
 const show=i=>{tabs.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));panes.forEach((s,j)=>s.hidden=i!==j);say('')};tabs.forEach((b,i)=>b.onclick=()=>show(i));show(0);
 const fill=()=>{$('sname').value=newName;$('pick').value=$('hex').value=draft.color;$('op').value=draft.opacity;$('bl').value=draft.blur;root.querySelectorAll('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bg===draft.bg))};
 const dirty=()=>$('savebar').hidden=newName===name&&JSON.stringify(draft)===JSON.stringify(saved);
 const set=(k,v)=>{draft[k]=v;apply(draft);root.querySelectorAll('[data-bg]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.bg===draft.bg));dirty()};
 fill();$('cur').textContent=user.email;const made=user.metadata?.creationTime;$('since').textContent=made?'Member since '+new Date(made).toLocaleDateString(undefined,{dateStyle:'long'}):'';
 $('sname').oninput=e=>{newName=e.target.value;dirty()};
 $('pick').oninput=e=>{$('hex').value=e.target.value;set('color',e.target.value)};
 $('hex').oninput=e=>{let v=e.target.value.trim().replace(/^#?/,'#');if(/^#[0-9a-f]{3}$/i.test(v))v='#'+[...v.slice(1)].map(c=>c+c).join('');if(/^#[0-9a-f]{6}$/i.test(v)){$('pick').value=v;set('color',v.toLowerCase())}};
 $('op').oninput=e=>set('opacity',+e.target.value);$('bl').oninput=e=>set('blur',+e.target.value);
 $('reset').onclick=()=>{Object.assign(draft,{color:DEF.color,opacity:DEF.opacity,blur:DEF.blur});fill();apply(draft);dirty()};
 root.querySelectorAll('button[data-bg]').forEach(b=>b.onclick=()=>set('bg',b.dataset.bg));
 $('sphoto').onchange=async e=>{try{set('photo',await shrink(e.target.files[0],256,90000,true));say('Picture ready. Save to keep it.')}catch(x){say('Couldn’t read that picture. Try a JPG or PNG.')}};
 $('simg').onchange=async e=>{try{draft.image=await shrink(e.target.files[0],1600,700000);set('bg','custom')}catch(x){say('Couldn’t read that picture. Try a JPG or PNG.')}};
 $('undo').onclick=()=>{draft={...saved};newName=name;apply(saved);fill();dirty()};
 $('save').onclick=async()=>{const n=newName.trim();if(!n)return say('Please enter a username.');$('save').disabled=true;say('Saving…');
  try{await setDoc(ref(user),draft);if(n!==name){await saveName(user,n);$('who').textContent=n;$('name').value=n}
   saved={...draft};log('profile_updated','account','Settings updated');await mount(root,user);$('smsg').textContent='Saved to your account.'}
  catch(x){console.error(x);say(friendly(x));$('save').disabled=false}};
 $('spw').onclick=async e=>{e.target.disabled=true;try{await sendReset(user.email);say('Check your email (and spam) for the link.')}catch(x){say(friendly(x));e.target.disabled=false}};
 if(pw)$('sem').onsubmit=async e=>{e.preventDefault();try{await changeEmail($('nem').value.trim(),$('epw').value);e.target.reset();say('Confirmation sent to the new address.')}catch(x){say(friendly(x))}};
 $('sout').onclick=()=>logOut();
 window.leaveSettings=()=>apply(saved);
}
document.head.append(Object.assign(document.createElement('style'),{textContent:`
#settingsview{animation:in .5s;min-height:540px}#settingsview h1{font-size:34px}#settingsview .sub{color:var(--soft);margin-bottom:16px}
.set{display:grid;grid-template-columns:170px minmax(0,1fr);gap:18px}.set nav{display:flex;flex-direction:column;gap:4px}.set nav button{text-align:left;padding:10px 14px;border-radius:99px}.set [aria-pressed=true]{background:#ffffff38;box-shadow:inset 0 1px 0 #ffffff99}
.set section{display:flex;flex-direction:column;align-items:flex-start;gap:10px;padding:20px;border-radius:22px;background:#ffffff14;box-shadow:inset 0 1px 0 #ffffff44}.set section[hidden]{display:none}
.set label:not(.btn){display:flex;flex-direction:column;gap:5px;width:100%;max-width:340px}.set input:not([type=color]):not([type=range]){padding:10px 14px;border-radius:12px;background:#ffffff1f;width:100%;max-width:340px}#hex{width:130px!important}
#pick{width:52px;height:42px;border:0;background:none;cursor:pointer}#sem{display:flex;flex-direction:column;gap:8px;align-items:flex-start;width:100%}.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#settingsview .btn{display:inline-block;padding:9px 18px;border-radius:99px;background:#ffffff26;box-shadow:inset 0 1px 0 #ffffff88;cursor:pointer}#settingsview .btn[aria-pressed=true]{background:#ffffff55}.plan{padding:16px;border-radius:16px;background:#ffffff1a}.plan b{font-size:22px;display:block}#smsg{min-height:20px;margin-top:10px}
#savebar{position:sticky;bottom:14px;z-index:6;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:center;width:fit-content;max-width:100%;margin:12px auto 0;padding:10px 12px 10px 20px;border-radius:99px;color:#fff;background:linear-gradient(160deg,#ffffff33,#1b4a80cc);backdrop-filter:blur(20px);-webkit-backdrop-filter:blur(20px);box-shadow:inset 0 1px 0 #ffffffaa,0 14px 34px #00081866}#savebar[hidden]{display:none}#save{background:#eaf5ff!important;color:#0d2a4a}
@media(max-width:760px){.set{grid-template-columns:1fr}.set nav{flex-direction:row;flex-wrap:wrap}#savebar{bottom:86px;border-radius:22px}}`}));
