// Create Video: upload > prepare > style > (freestyle) > waiting for the editing engine
import {db,log} from './auth.js';
import {collection,doc,getDoc,setDoc,updateDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const STYLES={'Clean & Minimal':'Subtle captions, smooth cuts and minimal effects.','High Energy':'Fast cuts, animated text, zooms and sound effects.','Cinematic':'Film grading, atmospheric music and dramatic pacing.','Educational':'Key phrases, diagrams, illustrations and clear narration.','Comedy':'Reaction zooms, comedic timing and playful sound effects.','Luxury Editorial':'Elegant transitions, restrained typography and polished visuals.','Freestyle':'Describe your own editing direction.'};
/* Video files are kept in this browser (free). Swap these two for cloud storage later. */
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('vyro',1);r.onupgradeneeded=()=>r.result.createObjectStore('videos');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function store(mode,job){const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('videos',mode),q=job(t.objectStore('videos'));t.oncomplete=()=>ok(q.result);t.onerror=t.onabort=()=>no(t.error)})}
const put=(k,f)=>store('readwrite',s=>s.put(f,k)),get=k=>store('readonly',s=>s.get(k));
const $=id=>document.getElementById(id),size=n=>(n/1048576).toFixed(1)+' MB',clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0');
const probe=file=>new Promise((ok,no)=>{const v=document.createElement('video');v.muted=v.playsInline=true;v.preload='auto';const url=URL.createObjectURL(file),fail=()=>no(new Error('unreadable'));
 v.onerror=fail;const t=setTimeout(fail,15000);
 v.onloadeddata=()=>{v.currentTime=Math.min(1,v.duration/2||0)};
 v.onseeked=()=>{clearTimeout(t);const c=document.createElement('canvas');c.width=400;c.height=225;const k=Math.max(400/v.videoWidth,225/v.videoHeight);
  c.getContext('2d').drawImage(v,(400-v.videoWidth*k)/2,(225-v.videoHeight*k)/2,v.videoWidth*k,v.videoHeight*k);URL.revokeObjectURL(url);
  ok({duration:v.duration,width:v.videoWidth,height:v.videoHeight,thumb:c.toDataURL('image/jpeg',.7)})};
 v.src=url});
let root,user;
const view=html=>{root.innerHTML=html};
const head=(t,s)=>`<h1>${t}</h1><p class="sub">${s}</p>`;
const col=()=>collection(db,'profiles',user.uid,'projects');
function upload(){
 view(head('Create a video','Start with your footage.')+`<label class="drop" id="drop"><b>Drag your video here</b><span class="btn">Browse files</span><small>MP4, WebM or MOV · up to 500 MB</small><input id="file" type="file" accept="video/mp4,video/webm,video/quicktime" hidden></label><p id="err" role="status"></p>`);
 const d=$('drop'),pick=async f=>{if(!f)return;const err=$('err');
  if(!/^video\/(mp4|webm|quicktime)$/.test(f.type))return err.textContent='That file type isn’t supported.';
  if(f.size>524288000)return err.textContent='That file is over 500 MB.';
  err.textContent='Reading your video…';
  try{chosen(f,await probe(f))}catch(e){err.textContent='This browser can’t read that video. Try an MP4.'}};
 $('file').onchange=e=>pick(e.target.files[0]);d.ondragover=e=>{e.preventDefault();d.classList.add('over')};d.ondragleave=()=>d.classList.remove('over');
 d.ondrop=e=>{e.preventDefault();d.classList.remove('over');pick(e.dataTransfer.files[0])};
}
function chosen(file,m){
 view(head('Ready when you are','Nothing is saved until you continue.')+`<div class="box"><img src="${m.thumb}" alt=""><b id="fn"></b><small>${size(file.size)} · ${clock(m.duration)} · ${m.width}×${m.height}</small><div class="row"><button class="btn" id="go">Continue</button><button class="btn" id="no">Remove or replace</button></div></div>`);
 $('fn').textContent=file.name;$('no').onclick=upload;$('go').onclick=()=>prepare(file,m);
}
async function prepare(file,m){
 view(head('Preparing your video','Saving it so you can come back to it.')+`<div class="box"><img src="${m.thumb}" alt=""><progress id="bar" max="3" value="0"></progress><p id="step" role="status"></p><div class="row" id="after"></div></div>`);
 const step=(n,t)=>{$('bar').value=n;$('step').textContent=t};
 const ref=doc(col()),key=user.uid+'/'+ref.id;
 try{step(1,'Saving the video on this device…');await put(key,file);
  step(2,'Creating your project…');await setDoc(ref,{ownerId:user.uid,name:file.name.replace(/\.[^.]+$/,'').slice(0,80)||'Untitled Project',createdAt:serverTimestamp(),updatedAt:serverTimestamp(),style:'',status:'draft',duration:m.duration,thumbnailUrl:m.thumb,videoPath:'device:'+key,meta:{width:m.width,height:m.height,size:file.size}});
  log('project_created','projects','Project created',file.name,ref.id);step(3,'Saved to My Projects.');$('after').innerHTML='<button class="btn" id="go">Choose a style</button>';$('go').onclick=()=>styles(ref.id);
 }catch(e){console.error(e);step(0,'We couldn’t save this. Check your storage space and connection.');$('after').innerHTML='<button class="btn" id="go">Try again</button>';$('go').onclick=()=>prepare(file,m)}
}
const save=async(id,data)=>{await updateDoc(doc(col(),id),{...data,updatedAt:serverTimestamp()});log('style_selected','projects','Editing style selected',data.style,id)};
function styles(id){
 view(head('Choose your editing style','You can change this later.')+'<div class="styles">'+Object.entries(STYLES).map(([n,d])=>`<button data-n="${n}"><i></i><b>${n}</b><small>${d}</small></button>`).join('')+'</div><p id="err" role="status"></p>');
 const pre=window.preStyle&&root.querySelector(`[data-n="${window.preStyle}"]`);window.preStyle=null;if(pre){pre.style.outline='2px solid #fff';pre.querySelector('b').textContent+=' · Selected in Styles'}
 root.querySelectorAll('[data-n]').forEach(b=>b.onclick=async()=>{const n=b.dataset.n;if(n==='Freestyle')return freestyle(id);
  try{await save(id,{style:n});waiting(id)}catch(e){$('err').textContent='That didn’t save. Please try again.'}});
}
async function freestyle(id){
 const p=(await getDoc(doc(col(),id))).data()||{};let refs=p.refs||[];
 view(head('Freestyle','Describe pacing, captions, transitions, sound and colour.')+`<div class="box"><textarea id="ins" maxlength="4000" rows="6" placeholder="Quick cuts on the beat, big captions, warm colours…"></textarea>
 <label class="btn">Add reference videos<input id="rf" type="file" accept="video/*" multiple hidden></label><ul id="list"></ul>
 <input id="link" type="url" placeholder="Reference link (saved as a note, not downloaded)"><small>References guide the editing style. Your video isn’t a copy of theirs.</small>
 <div class="row"><button class="btn" id="go">Continue</button><button class="btn" id="back">Back</button></div><p id="err" role="status"></p></div>`);
 $('ins').value=p.instructions||'';$('link').value=p.link||'';
 const draw=()=>{$('list').replaceChildren(...refs.map((r,i)=>{const li=document.createElement('li'),b=document.createElement('button');li.textContent=r.name+' ';b.textContent='Remove';b.onclick=()=>{refs.splice(i,1);draw()};li.append(b);return li}))};draw();
 $('rf').onchange=async e=>{for(const f of e.target.files){if(refs.length>=5||f.size>524288000){$('err').textContent='Up to 5 references, 500 MB each.';continue}
   const key=user.uid+'/'+id+'/'+Date.now()+f.name;try{await put(key,f);refs.push({name:f.name.slice(0,100),key});draw()}catch(x){$('err').textContent='Couldn’t save that reference on this device.'}}};
 $('back').onclick=()=>styles(id);
 $('go').onclick=async()=>{const ins=$('ins').value.trim(),link=$('link').value.trim();
  if(!ins)return $('err').textContent='Tell us how you want it edited.';
  if(link&&!/^https?:\/\//.test(link))return $('err').textContent='Links should start with https://';
  try{await save(id,{style:'Freestyle',instructions:ins,link,refs});waiting(id)}catch(e){$('err').textContent='That didn’t save. Please try again.'}};
}
async function waiting(id){
 const p=(await getDoc(doc(col(),id))).data();
 view(head('Your project is saved','The editing engine isn’t connected yet, so nothing is being edited.')+`<div class="box"><div class="orbit"></div><video id="pv" controls playsinline></video><b id="fn"></b><small id="st"></small><div class="row"><button class="btn" id="ch">Change style</button><a class="btn" href="#projects">Back to My Projects</a></div></div>`);
 $('fn').textContent=p.name;$('st').textContent=p.style+' · '+clock(p.duration||0);$('ch').onclick=()=>styles(id);
 const f=await get((p.videoPath||'').replace('device:','')).catch(()=>null);
 if(f)$('pv').src=URL.createObjectURL(f);else{$('pv').remove();$('st').textContent+=' · The video file is on the device you added it from.'}
}
export async function open(el,who,id){
 root=el;user=who;
 if(!id)return upload();
 view('<p>Opening your project…</p>');
 try{const p=(await getDoc(doc(col(),id))).data();p.style?await waiting(id):styles(id)}catch(e){console.error(e);view('<p>We couldn’t open that project.</p><a class="btn" href="#projects">Back to My Projects</a>')}
}
document.head.append(Object.assign(document.createElement('style'),{textContent:`
#createview{animation:in .5s;min-height:540px;text-align:center}#createview h1{font-size:34px}#createview .sub{color:var(--soft);margin-bottom:18px}
.drop,.box{display:flex;flex-direction:column;align-items:center;gap:12px;max-width:620px;margin:auto;padding:28px;border-radius:26px;background:#ffffff14;box-shadow:inset 0 1px 0 #ffffff66,inset 0 0 0 1px #ffffff22}
.drop{min-height:300px;justify-content:center;border:1.5px dashed #ffffff55;cursor:pointer;font-size:16px}.drop.over{background:#6fb8ff33}
#createview .btn{display:inline-block;padding:10px 22px;border-radius:99px;background:#ffffff26;box-shadow:inset 0 1px 0 #ffffff88;cursor:pointer}
.box img,.box video{width:100%;max-height:300px;object-fit:contain;border-radius:16px}.row{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}progress{width:100%;accent-color:#8cc8ff}
.styles{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px;text-align:left}.styles button{padding:10px;border-radius:18px;background:#ffffff14;box-shadow:inset 0 1px 0 #ffffff55;text-align:left;transition:transform .3s}.styles button:hover{transform:translateY(-4px)}
.styles i{display:block;aspect-ratio:16/9;border-radius:12px;margin-bottom:8px;background:linear-gradient(140deg,#6ea8d8,#0d2746)}.styles b{display:block}
.box textarea,.box input[type=url]{width:100%;padding:12px 14px;border-radius:14px;border:0;background:#ffffff1f;color:inherit;font:inherit}.box li{list-style:none}.box li button{text-decoration:underline}
.orbit{width:54px;height:54px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#6fb0e8 35%,#123560 75%);animation:bob 2s ease-in-out infinite alternate}`}));
