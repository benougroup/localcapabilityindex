'use strict';
const $ = s => document.querySelector(s);
const app = $('#app'), popup = $('#popup');
const page = document.body.dataset.page;
const params = new URLSearchParams(location.search);
const key = 'kitty.academy.v1';
const empty = () => ({version:1, stars:[], lessons:{}, attempts:[], rounds:{}, reports:[], sound:false});
let data = empty(), durable = true, active=false, playing=false;
try { const old=JSON.parse(localStorage.getItem(key)); if(old?.version===1)data=old; }
catch {durable=false}
function save(){
  try { localStorage.setItem(key, JSON.stringify(data)) }
  catch { durable=false; if(!$('#storage'))app.insertAdjacentHTML('beforeend','<p id="storage">Saving is off. Choose any stage next time.</p>') }
}
const esc = v => String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const go = href => location.assign(new URL(href,document.baseURI));
const pathTo = n => n==='home'? 'index.html': n+'/index.html';
const shuffle = a => {
  let b=a.slice();
  for(let i=b.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]]}
  return b;
};
function stamp(id){ if(!data.stars.includes(id))data.stars.push(id); save() }
const paths={
 home:'<path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/>',
 back:'<path d="m14 5-7 7 7 7M7 12h14"/>',next:'<path d="m9 5 7 7-7 7"/>',
 sound:'<path d="M3 9h4l6-5v16l-6-5H3zM17 8q4 4 0 8M20 5q6 7 0 14"/>',
 mute:'<path d="M3 9h4l6-5v16l-6-5H3zM17 9l5 6m-5 0 5-6"/>',
 pause:'<path stroke-width="4" d="M8 5v14M16 5v14"/>',
 play:'<path fill="currentColor" d="M6 4q0-2 2-1l13 8q1.5 1 0 2L8 21q-2 1-2-1Z"/>',
 map:'<path d="M2 6 9 3l6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6 3V6"/>',
 check:'<path d="m4 12 5 5L20 6"/>', close:'<path d="M5 5l14 14M5 19 19 5"/>',
 redo:'<path d="M4 11a8 8 0 1 1 2 7M4 5v6h6"/>',
 star:'<path fill="#ffca46" stroke="#dc8318" stroke-width="1.4" d="M10.9 2q1.1-2 2.2 0l2.7 5.7 6.2.9q2 .3.4 2l-4.5 4.5 1.1 6q.2 2-1.7 1L12 19.2 6.7 22q-2 1-1.7-1l1-6-4.4-4.5Q0 9 2 8.6l6.2-.9Z"/><path d="m9.8 9 1.6-3" stroke="white" stroke-width="1.5"/>',
 grown:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a8 6 0 0 1 16 0v2Z"/>',
 pen:'<path d="m3 21 1-5L17 3q1-1 3 1t1 3L8 20Zm11-15 4 4"/>',
 paw:'<g fill="currentColor" stroke="none"><ellipse cx="4" cy="10" rx="2.5" ry="3.5"/><ellipse cx="9" cy="5" rx="2.5" ry="3.5"/><ellipse cx="15" cy="5" rx="2.5" ry="3.5"/><ellipse cx="20" cy="10" rx="2.5" ry="3.5"/><path d="M5 18q0-3 4-6 3-3 6 0 4 3 4 6 0 5-7 3-7 2-7-3"/></g>'
};
const icon=(name,size=24)=>`<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4">${paths[name]}</svg>`;
const art={
 leaf:'<path d="M51 6C13 8 4 28 15 44S58 57 51 6Z" fill="#86d880"/><path d="M8 58 40 21M20 44l1-18m5 10h14" stroke-width="4"/>',
 bolt:'<path d="M33 4 11 37h17l-4 23 30-36H37L46 4Z" fill="#ffce57" stroke-width="3"/>',
 book:'<g transform="rotate(-8 32 32)"><path fill="#46a99e" d="M4 14q15-5 28 2 14-7 28-2v39q-14-3-28 3-14-6-28-3Z"/><path fill="#fffef2" d="M9 9q10-3 23 4 11-7 23-4v38q-10-3-23 4-12-7-23-4Z"/><path d="M32 13v38"/><path stroke="#7eb4b9" d="m15 21 11 2m-11 5 11 2m-11 5 8 2m15-13 10-2m-10 9 10-2m-10 9 7-2"/><path fill="#ff8455" d="M42 10v10l4-3 4 2V9Z"/></g>',
 quiz:'<g transform="rotate(9 30 32)"><rect x="9" y="9" width="43" height="50" rx="7" fill="#a786ed"/><rect x="14" y="14" width="33" height="40" rx="3" fill="#fffcf0"/><path d="M25 7q5-9 10 0h5v9H20V7Z" fill="#ffcb4a"/><path d="m19 27 3 3 6-7m-9 17 3 3 6-7" stroke="#208975" stroke-width="3.3"/><path d="M33 27h8m-8 13h8" stroke="#8786b1"/></g>',
 battle:'<path d="m10 5 10 3 32 35-8 7L11 16ZM56 5 54 16 21 50l-8-9L46 8Z" fill="#c0e8ff"/><path stroke="white" d="M20 40 49 11"/><path d="m29 45-16 16-8-7 16-16Zm8 0 15 16 8-7-16-16Z" fill="#cc7452"/><path fill="#ffcb47" d="m9 32 22 21-5 5L4 37Zm46 0-22 21 5 5 22-21Z"/>',
 clock:'<circle fill="#82d9d3" cx="32" cy="32" r="28"/><circle fill="#fffaf0" cx="32" cy="32" r="22"/><path stroke-width="4" d="M32 16v16l12 7"/><circle cx="32" cy="32" r="3" fill="#fa905b"/>',
 maths:'<rect x="4" y="6" width="56" height="52" rx="12" fill="#ffc759"/><path stroke="#674428" stroke-width="4" d="M14 20h10m-5 5V15m20 5h10M15 37l9 9m0-9-9 9m24-7h10m-10 6h10"/>'
};
const badge = k=>`<svg width="56" height="56" viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="#303c58" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5">${art[k]}</svg>`;
function picture(k,cls=''){
 const rope=k==='fluffy'?'<svg class="cord" viewBox="0 0 512 512" aria-hidden="true"><path d="M190 312 Q265 356 374 333" stroke="#68212a" stroke-width="15" fill="none"/><path d="M190 312 Q265 356 374 333" stroke="#e54c49" stroke-width="10" fill="none"/><path d="M190 310 Q265 354 374 331" stroke="#ff9280" stroke-width="3" fill="none"/></svg>':'';
 const glasses=k.startsWith('fat_daddy')?`<svg class="specs" viewBox="0 0 512 512" aria-hidden="true"><g stroke="#343046" stroke-width="5" fill="#d5f3ff" fill-opacity=".2" transform="rotate(4 256 136)"><ellipse cx="232" cy="138" rx="20" ry="18"/><ellipse cx="284" cy="138" rx="21" ry="18"/><path fill="none" d="M252 137q5-5 11 0M304 135l39 6M212 136l-6 3"/></g></svg>`:'';
 return `<span class="sprite ${cls}"><img draggable="false" alt="" src="assets/${k}.webp">${rope+glasses}</span>`;
}
function dialog(html){
 popup.innerHTML=`<button class="round dismiss" data-act="dismiss" aria-label="Close">${icon('close')}</button>${html}`;
 if(!popup.open)popup.showModal()
}
function nav(title,back='index.html',pause=false){
 return `<header class="top"><button class="round" data-act="leave" data-to="${back}" aria-label="Back">${icon('back')}</button><strong>${title}</strong>${pause?`<button class="round" aria-label="Pause" data-act="pause">${icon('pause')}</button>`:''}<button class="round" data-act="leave" data-to="index.html" aria-label="Home">${icon('home')}</button></header>`
}
const act=(label,action,style='primary',extra='')=>`<button class="btn ${style}" data-act="${action}" ${extra}>${label}</button>`;
const link=(label,href,style='primary')=>`<a class="btn ${style}" href="${href}">${label}</a>`;
const say=(k,copy)=>`<div class="speech">${picture(k)}<p>${copy}</p></div>`;
let audioCtx;
function chime(good=true){
 if(!data.sound)return;
 try{
  audioCtx??=new (window.AudioContext||window.webkitAudioContext)();
  audioCtx.resume();
  (good?[523,660,784]:[392,330]).forEach((hz,i)=>{
   const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime+i*.09;
   o.frequency.value=hz;g.gain.setValueAtTime(.06,t);g.gain.exponentialRampToValueAtTime(.0001,t+.25);
   o.connect(g).connect(audioCtx.destination);o.start(t);o.stop(t+.27)
  })
 }catch{}
}
function leave(to){
 if(!active)return go(to);
 dialog('<h2>Leave this activity?</h2><p>'+ (durable?'You can come back to this step.':'Your place may be lost.')+'</p>'+act('Keep playing','dismiss')+link('Leave',to,'plain'))
}
function navAction(a,b){
 if(a==='leave')leave(b.dataset.to);
 if(a==='dismiss')popup.close();
 if(a==='pause')dialog('<h2>Take a break</h2>'+act('Keep playing','dismiss')+act('Choose stage','leave','plain','data-to="stages/index.html"')+act('Home','leave','plain','data-to="index.html"'));
 if(a==='audio'){data.sound=!data.sound;save();chime();home()}
}

