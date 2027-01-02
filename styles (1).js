// Styles: built-in styles, community marketplace, private favourites and cart
import {db,log} from './auth.js';
import {collection,doc,query,where,getDocs,setDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js';
const OFFICIAL=[['Clean & Minimal','Subtle captions, smooth cuts and minimal effects.','Soft captions · Straight cuts','#dcebf7,#6f93b5'],['High Energy','Fast cuts, animated text, zooms and sound effects.','Punch zooms · Animated text','#5aa8ff,#12225c'],['Cinematic','Film grading, atmospheric music and dramatic pacing.','Colour grade · Slow pacing','#7c6a62,#081522'],['Educational','Key phrases, diagrams, illustrations and clear narration.','Key phrases · Diagrams','#5fb8b0,#0c3340'],['Comedy','Reaction zooms, comedic timing and playful sound effects.','Reaction zooms · Timing','#a99be8,#243a78'],['Luxury Editorial','Elegant transitions, restrained typography and polished visuals.','Refined type · Soft transitions','#b9c4d2,#1b2433']];
const $=id=>document.getElementById(id);
const el=(tag,cls,text)=>Object.assign(document.createElement(tag),{className:cls||'',textContent:text??''});
const button=(text,fn,cls)=>{const b=el('button',cls||'btn',text);b.type='button';b.onclick=fn;return b};
/* Discovery, no AI: a daily shuffle with one style per creator. Replace this function to plug in AI later. */
const discover=list=>{const day=Math.floor(Date.now()/864e5),h=s=>[...s+day].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7),seen=new Set();
 return [...list].sort((a,b)=>h(a.id)-h(b.id)).filter(s=>!seen.has(s.creatorId)&&seen.add(s.creatorId))};
export async function mount(root,user){
 const mine=name=>collection(db,'profiles',user.uid,name);
 let all=[],favs=new Set(),cart=new Set(),failed=false;
 root.innerHTML=`<h1>Styles</h1><p class="sub">VYRO originals first, then styles from the community.</p><div id="official" class="sgrid"></div>
 <div class="tools"><input id="sq" placeholder="Search styles, creators, tags…" aria-label="Search community styles"><select id="sf" aria-label="Filter"><option value="">All</option><option value="free">Free</option><option value="paid">Paid</option><option value="popular">Most popular</option><option value="new">Recently published</option><option value="low">Lowest price</option><option value="high">Highest price</option></select>
 <button class="btn" data-tab="market">Marketplace</button><button class="btn" data-tab="favs">Favourites</button><button class="btn" data-tab="cart">Cart</button><button class="btn" data-tab="wallet">Wallet</button></div>
 <div id="market"></div><p class="sub">QR code import and publishing your own styles are coming soon.</p><dialog id="detail"></dialog>`;
 OFFICIAL.forEach(([n,d,t,c])=>{const a=el('article','official');a.style.background=`linear-gradient(140deg,${c})`;
  a.append(el('span','badge','VYRO original · Included'),el('h2','',n),el('p','',d),el('small','',t),button('Use this style',()=>{window.preStyle=n;location.hash='create'}));$('official').append(a)});
 let tab='market';
 const toggle=async(set,name,id)=>{try{const ref=doc(mine(name),id);if(set.has(id)){await deleteDoc(ref);set.delete(id)}else{await setDoc(ref,{addedAt:serverTimestamp()});set.add(id);if(name==='favorites')log('style_favorited','marketplace','Style favourited',all.find(s=>s.id===id)?.name,id)}draw();return true}catch(e){console.error(e);alertLine('That didn’t save. Please try again.')}};
 const alertLine=t=>$('market').prepend(el('p','',t));
 function card(s){const c=el('article','mine');if(/^https:\/\//.test(s.previewUrl||'')){const i=el('img');i.src=s.previewUrl;i.alt='';c.append(i)}
  c.append(el('h3','',s.name),el('small','','by '+s.creatorName),el('p','',s.price>0?s.price+' coins':'Free'),el('small','',`${s.favoriteCount||0} favourites · ${s.purchaseCount||0} purchases`));
  const row=el('div','row');row.append(button(favs.has(s.id)?'♥':'♡',()=>toggle(favs,'favorites',s.id)),button('Details',()=>details(s)));
  if(s.price>0)row.append(button(cart.has(s.id)?'Remove':'Add to cart',()=>toggle(cart,'cart',s.id)));c.append(row);return c}
 function details(s){const d=$('detail'),buy=button(s.price>0?'Buying opens soon':'Downloads open soon');buy.disabled=true;
  d.replaceChildren(el('h2','',s.name),el('p','','by '+s.creatorName),el('p','',s.description),el('small','',(s.tags||[]).join(' · ')),buy,button('Close',()=>d.close()));d.showModal()}
 function section(title,list){if(!list.length)return;const g=el('div','sgrid');g.append(...list.map(card));$('market').append(el('h2','',title),g)}
 function empty(title,text){const e=el('div','none');e.append(el('h2','',title),el('p','',text));$('market').append(e)}
 function draw(){const m=$('market');m.replaceChildren();const q=$('sq').value.trim().toLowerCase(),f=$('sf').value;
  root.querySelector('[data-tab=cart]').textContent='Cart ('+cart.size+')';
  if(tab==='wallet')return empty('VYRO Coins','Wallets aren’t open yet, so there’s no balance or history. Buying coins and earning from sales will come later.');
  if(failed){empty('We couldn’t load the marketplace','Check your connection, then try again.');m.append(button('Try again',load));return}
  if(tab!=='market'){const set=tab==='favs'?favs:cart,list=all.filter(s=>set.has(s.id));
   if(!list.length)return empty(tab==='favs'?'No favourites yet':'Your cart is empty','Styles you add will appear here.');
   section(tab==='favs'?'Your favourites':'Your cart',list);
   if(tab==='cart'){const buy=button('Purchasing opens soon');buy.disabled=true;m.append(el('p','','Total: '+list.reduce((a,s)=>a+s.price,0)+' coins'),buy,button('Clear cart',async()=>{for(const id of [...cart])await toggle(cart,'cart',id)}))}return}
  if(!all.length)return empty('The community shelf is waiting','No styles have been published yet. When creators share them, they’ll appear here.');
  const by=(k,l=all)=>[...l].sort((a,b)=>(b[k]?.seconds??b[k]??0)-(a[k]?.seconds??a[k]??0));
  if(q||f){let l=all.filter(s=>[s.name,s.creatorName,s.description,...(s.tags||[])].join(' ').toLowerCase().includes(q));
   if(f==='free')l=l.filter(s=>!s.price);if(f==='paid')l=l.filter(s=>s.price>0);if(f==='popular')l=by('purchaseCount',l);if(f==='new')l=by('publishedAt',l);
   if(f==='low')l.sort((a,b)=>a.price-b.price);if(f==='high')l.sort((a,b)=>b.price-a.price);
   return l.length?section('Results',l):empty('No matches','Try another word or filter.')}
  section('Community Favorites',by('favoriteCount').filter(s=>s.favoriteCount>0).slice(0,8));section('Most Purchased',by('purchaseCount').filter(s=>s.purchaseCount>0).slice(0,8));
  section('Recently Published',by('publishedAt').slice(0,8));section('New Creators',discover(all.filter(s=>(s.publishedAt?.seconds||0)>Date.now()/1000-2592e3)).slice(0,8));section('Recommended For You',discover(all).slice(0,8));
 }
 async function load(){$('market').replaceChildren(el('p','','Loading styles…'));failed=false;
  try{const [s,f,c]=await Promise.all([getDocs(query(collection(db,'styles'),where('status','==','published'))),getDocs(mine('favorites')),getDocs(mine('cart'))]);
   all=[];s.forEach(d=>all.push({...d.data(),id:d.id}));favs=new Set();f.forEach(d=>favs.add(d.id));cart=new Set();c.forEach(d=>cart.add(d.id))}catch(e){console.error(e);failed=true}draw()}
 root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;draw()});$('sq').oninput=$('sf').onchange=()=>{tab='market';draw()};load();
}
document.head.append(el('style','',`
#stylesview{animation:in .5s}#stylesview h1{font-size:34px}#stylesview .sub{color:var(--soft);margin:4px 0 16px}
.sgrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,220px),1fr));gap:14px;margin-bottom:22px}
.official{min-height:230px;border-radius:24px;padding:18px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:6px;color:#fff;text-shadow:0 1px 8px #0008;box-shadow:inset 0 1px 0 #ffffff77;transition:transform .35s}.official:first-child,.official:nth-child(2){grid-column:span 1}.official:hover{transform:translateY(-5px)}
.official h2,.official p{margin:0}.official h2{font:300 28px/1.1 Inter}.badge{margin-bottom:auto;font-size:11px;padding:4px 10px;border-radius:99px;background:#ffffff33}
#stylesview .btn,#stylesview select,#sq{padding:8px 15px;border-radius:99px;border:0;background:#ffffff24;color:inherit;font:inherit;box-shadow:inset 0 1px 0 #ffffff66;cursor:pointer}#stylesview select option{color:#000}#stylesview .btn:disabled{opacity:.55;cursor:default}
.tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:16px}#sq{flex:1;min-width:200px}.mine{padding:12px;border-radius:18px;background:#ffffff14}.mine img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px}.row{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.none{text-align:center;padding:42px 20px}#detail{margin:auto;max-width:min(440px,90vw);border:0;border-radius:24px;padding:24px;background:#12386b;color:#fff}#detail[open]{display:flex;flex-direction:column;gap:10px}#detail::backdrop{background:#0008;backdrop-filter:blur(6px)}`));
