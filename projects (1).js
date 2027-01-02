// My Projects: each user's projects live at profiles/{their id}/projects
import {db,log} from './auth.js';
import {collection,query,orderBy,getDocs,addDoc,doc,updateDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
export const STYLES=['Clean & Minimal','High Energy','Cinematic','Educational','Comedy','Luxury Editorial','Freestyle'];
const $=id=>document.getElementById(id),el=(tag,cls,text)=>Object.assign(document.createElement(tag),{className:cls||'',textContent:text||''});
export function mount(user){
  const grid=$('pgrid'),state=$('pstate'),col=collection(db,'profiles',user.uid,'projects');
  async function load(){
    grid.querySelectorAll('.project').forEach(c=>c.remove());grid.classList.remove('empty');$('pcount').textContent='';$('retry').hidden=true;state.textContent='Loading your projects…';
    try{const snap=await getDocs(query(col,orderBy('createdAt','desc')));
      snap.forEach(d=>grid.append(card(d.id,d.data())));
      grid.classList.toggle('empty',snap.empty);state.textContent='';$('pcount').textContent=snap.size+(snap.size===1?' project':' projects');
    }catch(e){console.error(e);state.textContent='We couldn’t load your projects.';$('retry').hidden=false}
  }
  async function act(job){state.textContent='Saving…';try{await job();await load()}catch(e){console.error(e);state.textContent='That didn’t save. Please try again.'}}
  function card(id,p){
    const c=el('article','pc project'),open=el('a','open'),thumb=el('span','shot'),ref=doc(col,id);
    open.href='#create';open.onclick=()=>window.openId=id;
    if(/^(https:\/\/|data:image\/jpeg)/.test(p.thumbnailUrl||''))thumb.style.backgroundImage=`url("${p.thumbnailUrl.replace(/"/g,'')}")`;
    if(p.duration>0)thumb.append(el('em','',Math.floor(p.duration/60)+':'+String(Math.floor(p.duration%60)).padStart(2,'0')));
    const name=el('b','',p.name),made=p.createdAt?.toDate().toLocaleDateString(undefined,{dateStyle:'medium'})||'';
    open.append(thumb,name,el('small','',made),el('span','chip',STYLES.includes(p.style)?p.style:'No style yet'));
    const menu=el('details','dots3'),list=el('div'),ren=el('button','','Rename'),dup=el('button','','Duplicate'),del=el('button','','Delete');
    menu.append(el('summary','','⋯'),list);list.append(ren,dup,del);
    ren.onclick=()=>{const f=el('form'),i=Object.assign(el('input'),{value:p.name,maxLength:80,required:true});i.ariaLabel='Project name';f.append(i,el('button','','Save'));list.replaceChildren(f);i.select();
      f.onsubmit=e=>{e.preventDefault();const v=i.value.trim();if(v)act(async()=>{await updateDoc(ref,{name:v,updatedAt:serverTimestamp()});log('project_edited','projects','Project renamed',v,id)})}};
    dup.onclick=()=>{dup.disabled=true;act(async()=>{await addDoc(col,{...p,name:(p.name+' copy').slice(0,80),createdAt:serverTimestamp(),updatedAt:serverTimestamp()});log('project_created','projects','Project duplicated',p.name)})};
    del.onclick=()=>{if(del.dataset.sure)act(async()=>{await deleteDoc(ref);log('project_deleted','projects','Project deleted',p.name,id)});else{del.dataset.sure=1;del.textContent='Tap again to delete'}};
    c.append(open,menu);return c;
  }
  $('retry').onclick=load;addEventListener('hashchange',()=>{if(location.hash==='#projects')load()});load();
}
