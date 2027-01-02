// Activity: a private timeline and wheel built only from recorded events
import {db} from './auth.js';
import {collection,doc,query,orderBy,getDocs,updateDoc} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const COLORS={green:['#47d18c','Normal activity and successful actions'],blue:['#4aa8ff','Purchases and financial activity'],yellow:['#ffcc4d','Important notices'],red:['#ff6b6b','Warnings, restrictions and guideline violations']};
const SEGMENTS=[['Video','Projects',['project_created','video_uploaded','project_deleted'],'Projects you created or removed.'],['Editing','Activity',['project_edited','project_saved','style_selected'],'Changes, saves and style choices.'],['Video','Exports',['video_exported'],'Finished videos you exported.'],['Market','Activity',['style_favorited','style_downloaded','listing_updated'],'Favourites, downloads and listings.'],['Styles','Created',['style_published'],'Styles you published.'],['Styles','Bought',['style_purchased'],'Community styles you bought.'],['Coins','Earned',['coins_earned'],'Times you earned coins.'],['Coins','Spent',['coins_spent','coins_purchased'],'Coin purchases and spending.'],['Your','Account',['profile_updated','password_changed','email_changed'],'Profile and security changes.']];
const $=id=>document.getElementById(id),el=(t,c,x)=>Object.assign(document.createElement(t),{className:c||'',textContent:x??''});
const xy=(r,a)=>[200+r*Math.cos(a),200+r*Math.sin(a)].map(n=>n.toFixed(1)).join(' ');
const GLOBE='<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></svg>';
const dot=s=>{const d=el('i','dot '+(s==='blue'?'globe':''));d.style.setProperty('--c',COLORS[s][0]);if(s==='blue')d.innerHTML=GLOBE;return d};
export async function mount(root,user){
 const col=collection(db,'profiles',user.uid,'activity'),on=new Set(Object.keys(COLORS));let events=[];
 root.innerHTML=`<h1>Activity</h1><p class="sub">What’s happened on your account.</p><div class="asplit"><div><div class="tools" id="chips"></div><div class="tools"><select id="acat" aria-label="Area"><option value="">Every area</option><option value="projects">Projects</option><option value="marketplace">Marketplace</option><option value="coins">Coins</option><option value="account">Account</option><option value="platform">Platform notices</option></select><input id="aq" placeholder="Search activity" aria-label="Search activity"></div><div id="line" class="line"></div></div>
 <div class="wheelbox"><div id="nums" class="nums"></div><svg id="wheel" viewBox="0 0 400 400" role="group" aria-label="Activity wheel"></svg><p id="tip">Select a segment to see what it counts.</p></div></div><div class="legend" id="legend"></div>`;
 Object.entries(COLORS).forEach(([k,[,text]])=>{const row=el('span');row.append(dot(k),el('span','',k[0].toUpperCase()+k.slice(1)+': '+text));$('legend').append(row)});
 $('legend').append(el('p','','Each wheel segment is one area of VYRO. Its number counts recorded events, and the centre is the total. It isn’t a rating of you or your work.'));
 const chip=(label,k)=>{const b=el('button','chip2');b.type='button';if(k)b.append(dot(k));b.append(label);b.onclick=()=>{if(!k)Object.keys(COLORS).forEach(c=>on.add(c));else on.has(k)?on.delete(k):on.add(k);draw()};b.dataset.k=k||'';$('chips').append(b)};
 chip('All');Object.keys(COLORS).forEach(k=>chip(k[0].toUpperCase()+k.slice(1),k));
 function draw(){
  root.querySelectorAll('.chip2').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k?on.has(b.dataset.k):on.size===4));
  const cat=$('acat').value,q=$('aq').value.toLowerCase(),list=events.filter(e=>on.has(e.severity)&&(!cat||e.category===cat)&&(e.title+' '+e.description).toLowerCase().includes(q));
  $('line').replaceChildren(...list.map(e=>{const c=el('article','ev'+(e.read?'':' unread'));c.style.setProperty('--c',COLORS[e.severity][0]);
   c.append(dot(e.severity),el('b','',e.title),el('p','',e.description),el('small','',e.createdAt?.toDate().toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})||'Just now'));
   if(!e.read){const b=el('button','chip2','Mark as read');b.onclick=async()=>{try{await updateDoc(doc(col,e.id),{read:true});e.read=true;draw()}catch(x){b.textContent='Try again'}};c.append(b)}return c}));
  if(!list.length)$('line').append(el('p','none',events.length?'Nothing matches those filters.':'No activity yet. Create a project and it will show up here.'));
 }
 function wheel(){const n=SEGMENTS.length,step=Math.PI*2/n;let html='';
  SEGMENTS.forEach(([a,b,types],i)=>{const s=i*step-Math.PI/2+.02,e=s+step-.04,[x,y]=xy(138,(s+e)/2).split(' '),count=events.filter(v=>types.includes(v.type)).length;
   html+=`<g tabindex="0" role="button" aria-label="${a} ${b}: ${count}" data-i="${i}"><path d="M${xy(190,s)}A190 190 0 0 1 ${xy(190,e)}L${xy(84,e)}A84 84 0 0 0 ${xy(84,s)}Z"/><text x="${x}" y="${y-14}">${a}</text><text x="${x}" y="${+y}">${b}</text><text class="n" x="${x}" y="${+y+22}">${count}</text></g>`});
  $('wheel').innerHTML=html+`<circle cx="200" cy="200" r="72"/><text class="big" x="200" y="206">${events.length}</text><text class="cap" x="200" y="230">${events.length?'recorded events':'just getting started'}</text>`;
  $('wheel').querySelectorAll('g').forEach(g=>{const pick=()=>{const [a,b,types,d]=SEGMENTS[g.dataset.i];$('wheel').querySelector('.sel')?.classList.remove('sel');g.classList.add('sel');$('tip').textContent=`${a+' '+b}: ${events.filter(v=>types.includes(v.type)).length} recorded. ${d}`};g.onclick=g.onpointerenter=g.onfocus=pick});
  $('nums').replaceChildren(...[['Projects created','project_created'],['Style choices','style_selected'],['Favourites added','style_favorited']].map(([label,t])=>{const d=el('div');d.append(el('b','',events.filter(v=>v.type===t).length),el('small','',label));return d}));
 }
 $('acat').onchange=$('aq').oninput=draw;$('line').textContent='Loading your activity…';
 try{const s=await getDocs(query(col,orderBy('createdAt','desc')));s.forEach(d=>events.push({...d.data(),id:d.id}));draw();wheel()}
 catch(e){console.error(e);$('line').textContent='We couldn’t load your activity.';const b=el('button','chip2','Try again');b.onclick=()=>mount(root,user);$('line').append(b)}
}
document.head.append(el('style','',`
#activityview{animation:in .5s}#activityview h1{font-size:34px}#activityview .sub{color:var(--soft);margin-bottom:14px}
.asplit{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:24px;align-items:start}
.tools{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}.chip2,#acat,#aq{display:inline-flex;align-items:center;gap:6px;padding:7px 13px;border-radius:99px;border:0;background:#ffffff1c;color:inherit;font:inherit;cursor:pointer}.chip2[aria-pressed=false]{opacity:.4}#acat option{color:#000}#aq{flex:1;min-width:140px}
.dot{display:inline-block;width:12px;height:12px;border-radius:50%;background:var(--c);flex:none}.dot.globe{width:18px;height:18px;background:#1d6fd0;color:#fff}.dot svg{display:block;width:18px;height:18px}
.line{position:relative;padding-left:30px}.line::before{content:"";position:absolute;left:8px;top:8px;bottom:8px;width:2px;background:#ffffff40}
.ev{position:relative;padding:12px 14px;margin-bottom:10px;border-radius:16px;background:#ffffff17;box-shadow:inset 3px 0 0 var(--c),inset 0 1px 0 #ffffff55}.ev>.dot{position:absolute;left:-28px;top:16px}.ev>.dot.globe{left:-31px}.ev.unread{outline:1.5px solid var(--c)}
.wheelbox{text-align:center}.nums{display:flex;justify-content:center;gap:26px;margin-bottom:12px}.nums b{display:block;font:300 28px Inter}
#wheel{width:100%;max-width:420px;height:auto;filter:drop-shadow(0 14px 30px #00081855)}#wheel path{fill:#f3f8fd;stroke:#f3f8fd;stroke-width:6;stroke-linejoin:round;transition:.25s;cursor:pointer}#wheel .sel path{fill:#b9dcff;stroke:#b9dcff}
#wheel g:focus{outline:none}#wheel g:focus-visible path{fill:#b9dcff;stroke:#b9dcff}#wheel text{fill:#14304d;stroke:none;font:600 11px Inter;text-anchor:middle;pointer-events:none}#wheel .n{font-size:17px;font-weight:300}#wheel circle{fill:#0c223d;stroke:#ffffff55}#wheel .big{fill:#fff;font:300 40px Inter}#wheel .cap{fill:#b4c9dc;font-size:10px}
.legend{display:flex;flex-wrap:wrap;gap:10px 22px;margin-top:22px;padding:16px;border-radius:18px;background:#ffffff12}.legend>span{display:flex;align-items:center;gap:8px}.legend p{width:100%;color:var(--soft)}`));
