'use strict';
// Objective: Support a single direct gesture on a stable part of the teaching page.
// Expected output: A preview followed by one drop, or cleanup on a miss, Escape, cancellation or loss of focus.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
function lessonDrag(root,selector,{target,drop,preview,reset,ghost=true}){
 let active=false,block=false;
 root.addEventListener('click',e=>{
  if(block&&e.detail!==0){e.preventDefault();e.stopImmediatePropagation()}
 },true);
 root.addEventListener('pointerdown',down=>{
  if(active||!down.isPrimary||down.button!==0)return;
  block=false;
  const tile=down.target.closest(selector);
  if(!tile||tile.disabled)return;
  const id=down.pointerId;
  let dragging=false,copy,over,frame=0,x=down.clientX,y=down.clientY;
  active=true;
  // Objective: Track the pointer independently of capture, including during edge scrolling.
  // Expected output: One highlighted destination and a live preview.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const track=()=>{
   if(copy)copy.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-56%) rotate(-2deg)`;
   const hit=document.elementFromPoint(x,y);
   const inBounds=hit&&(root.contains(hit)||root.classList.contains('hands-on'));
   const zone=inBounds?target(hit,tile)||null:null;
   if(zone!==over){
    over?.classList.remove('over-piece');over=zone;
    over?.classList.add('over-piece')
   }
   preview?.(tile,over,x,y)
  };
  // Objective: Allow a card to reach an offscreen slot on a small tablet.
  // Expected output: Vertical scrolling while held near the window edge.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const scroll=()=>{
   if(!root.isConnected)return cancel();
   const delta=y<40?-9:y>innerHeight-40?9:0;
   if(delta){window.scrollBy(0,delta);track()}
   frame=requestAnimationFrame(scroll)
  };
  // Objective: Keep ordinary taps intact until there is intentional movement.
  // Expected output: A lifted card or an in-place model adjustment.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const move=e=>{
   if(e.pointerId!==id)return;
   x=e.clientX;y=e.clientY;
   if(!dragging){
    if(Math.hypot(x-down.clientX,y-down.clientY)<6)return;
    dragging=true;block=true;
    if(root.isConnected&&!root.hasPointerCapture(id)&&e.isTrusted)root.setPointerCapture(id);
    if(ghost){
     copy=document.createElement('div');copy.className='lesson-ghost';
     copy.setAttribute('aria-hidden','true');
     const coin=tile.querySelector('.loose-coin');
     if(coin){copy.append(coin.cloneNode(true));copy.classList.add('flying-coin')}
     else copy.textContent=tile.dataset.label||tile.textContent;
     document.body.append(copy);tile.classList.add('lifted');
     frame=requestAnimationFrame(scroll)
    }
   }
   if(e.cancelable)e.preventDefault();
   track()
  };
  // Objective: Dispose of the transient gesture even if the page or model changed.
  // Expected output: No duplicate click or leftover preview.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const finish=commit=>{
   if(!active)return;
   active=false;
   window.removeEventListener('pointermove',move);
   window.removeEventListener('pointerup',up);
   window.removeEventListener('pointercancel',cancel);
   window.removeEventListener('blur',cancel);
   window.removeEventListener('keydown',escape);
   root.removeEventListener('lostpointercapture',lost);
   cancelAnimationFrame(frame);
   if(root.hasPointerCapture?.(id))root.releasePointerCapture(id);
   if(!dragging)return;
   over?.classList.remove('over-piece');tile.classList.remove('lifted');copy?.remove();
   if(commit&&over&&root.isConnected)drop(tile,over,x,y);else reset?.()
  };
  // Objective: Commit at the release point.
  // Expected output: Releasing outside the board discards the move.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const up=e=>{
   if(e.pointerId!==id)return;
   if(dragging){x=e.clientX;y=e.clientY;track()}
   finish(true)
  };
  // Objective: Ignore unrelated pointer cancellations.
  // Expected output: Only the active gesture is discarded.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const cancel=e=>{if(e?.pointerId===undefined||e.pointerId===id)finish(false)};
  // Objective: Ignore the implicit touch capture moving from a child to this board.
  // Expected output: Cancellation only when the board itself loses capture.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const lost=e=>{if(e.target===root)cancel(e)};
  // Objective: Allow keyboard cancellation during a drag.
  // Expected output: The start state is restored.
  // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
  const escape=e=>{if(e.key==='Escape')cancel()};
  window.addEventListener('pointermove',move,{passive:false});
  window.addEventListener('pointerup',up);
  window.addEventListener('pointercancel',cancel);
  window.addEventListener('blur',cancel);
  window.addEventListener('keydown',escape);
  root.addEventListener('lostpointercapture',lost)
 })
}

// Objective: Move a card from the bank or another slot without duplicating it.
// Expected output: A new arrangement, swapping two occupied places when appropriate.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
function placeLessonCard(slots,card,to){
 const next=slots.slice(),from=next.indexOf(card);
 if(from!==-1)next[from]=to<0?null:next[to];
 if(to>=0)next[to]=card;
 return next
}

// Objective: Keep clues visible and let a child solve them in any order, or build and repair a sequence.
// Expected output: A live answer board using original keys, feedback and a keyboard path.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
function lessonBoard(area,unit,zh,message,finish){
 const a=unit.activity,match=a.kind==='match',sort=a.kind==='order';
 const keys=match?a.pairs.map(p=>p[1]):sort?a.steps:a.keys;
 const cards=shuffle(a.kind==='pick'?keys.concat(a.others):keys);
 if(sort&&cards.every((v,i)=>v===keys[i]))cards.push(cards.shift());
 let slots=Array(keys.length).fill(null),focus=0,complete=false,attempt=0;
 const help=match?(zh?'把答案拖到相配的提示，或按一下答案。':'Drag each card to its clue, or tap a card for the ★.'):
  sort?(zh?'把卡片拖到格子裏。交換兩張卡片就可改次序。':'Drag cards into order. Swap two to change your mind.'):
  (zh?'把答案拖進框裏，也可以輕按答案。':'Drag your answer into the box, or tap it.');
 const board=document.createElement('div');
 board.className='lesson-board '+a.kind;
 area.replaceChildren(board);
 board.innerHTML=`<p id="ask-review">${esc(match?help:a.prompt)}${!sort&&!match&&keys.length>1?(zh?'（選出 '+keys.length+' 項）':' Choose '+keys.length+'.'):''}</p>
  ${match?'':`<small>${help}</small>`}
  <div class="workbench"><div class="answer-slots"></div>
  <div class="answers">${cards.map((v,i)=>`<button data-option="${i}" class="piece">${esc(v)}</button>`).join('')}</div></div>
`;
 const targets=board.querySelector('.answer-slots'),bank=board.querySelector('.answers');
 const buttons=Array.from(bank.children);
 // Objective: Draw persistent answer positions with an obvious current target.
 // Expected output: Occupied slots, selected prompt and available tiles agree.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
 const paint=()=>{
  const free=slots.indexOf(null);
  if(focus<0||slots[focus]!=null)focus=free;
  buttons.forEach((b,i)=>{
   const used=slots.includes(cards[i]);
   b.disabled=complete||used;b.classList.toggle('taken',used);b.classList.remove('miss')
  });
  if(!sort&&!match){
   targets.innerHTML=`<div class="answer-bin" data-slot="0">${slots.filter(Boolean).map(v=>`<span>${icon('check',17)} ${esc(v)}</span>`).join('')}
    ${free>=0?`<small>${zh?'放在這裏':'Drop here'} · ${slots.filter(Boolean).length} / ${keys.length}</small>`:''}</div>`;
   return
  }
  const old=targets.contains(document.activeElement)?document.activeElement.dataset.slot:null;
  targets.innerHTML=slots.map((word,i)=>{
   const clue=match?a.pairs[i][0]:String(i+1);
   const label=word||(zh?'放在這裏':'Drop here');
   const selected=i===focus&&!word;
   return `<button class="answer-slot ${word?'filled':''} ${selected?'aim':''} ${word&&sort&&!complete?'piece':''}" data-slot="${i}" data-label="${esc(word)}"
    ${complete||match&&word?'disabled':''} aria-label="${esc(clue+' · '+label)}">
    <span>${selected?'★ ':''}${esc(clue)}</span><b>${esc(label)}</b></button>`
  }).join('');
  if(old!==undefined&&old!==null)targets.children[+old]?.focus({preventScroll:true})
 };
 // Objective: Explain the first unresolved decision and invite another attempt.
 // Expected output: A completion only for the original correct set or order.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
 const check=()=>{
  const full=!slots.includes(null);
  const mismatch=slots.findIndex((v,i)=>v!==keys[i]);
  complete=full&&(!sort||mismatch===-1);
  paint();
  if(complete){finish();return}
  if(sort&&full){
   targets.children[mismatch].classList.add('fix-piece');
   message(zh?`從第 ${mismatch+1} 格再想一想。拖動卡片交換位置。`:`Look again at step ${mismatch+1}. Drag two cards to swap their places.`);
  }else message('')
 };
 // Objective: Apply a drag or a single tap using the same original lesson answers.
 // Expected output: A match, a deliberate placement, or a clue for a rejected choice.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
 const place=(word,index,drag)=>{
  if(complete)return;
  const btn=buttons[cards.indexOf(word)];
  if(index<0){
   if(!sort||!slots.includes(word))return;
   focus=slots.indexOf(word);slots=placeLessonCard(slots,word,-1);check();return
  }
  if(match&&slots[index])return;
  if(match)focus=index;
  const right=match||sort?keys[index]===word:keys.includes(word);
  if(!right&&!(sort&&drag)){
   if(match)paint();
   btn.classList.add('miss');
   const clue=sort||match?keys[index]:keys.find(k=>!slots.includes(k));
   const reason=choiceHint(unit,word,index,zh);
   message(reason+(++attempt>1?(zh?' 試試看「'+clue+'」。':' Try “'+clue+'”.'):''));
   return
  }
  attempt=0;slots=placeLessonCard(slots,word,index);focus=slots.indexOf(null);check()
 };
 buttons.forEach((btn,i)=>btn.onclick=()=>place(cards[i],focus,false));
 targets.onclick=e=>{
  const hit=e.target.closest('button[data-slot]');
  if(!hit||hit.disabled)return;
  const index=+hit.dataset.slot;
  if(slots[index])place(slots[index],-1,false);
  else{focus=index;paint();targets.children[index].focus({preventScroll:true})}
 };
 lessonDrag(board,'.piece',{
  target:(el,tile)=>el.closest('[data-slot]:not(:disabled)')||(tile.hasAttribute('data-slot')&&el.closest('.answers')),
  drop:(tile,zone)=>{
   const value=tile.dataset.option===undefined?tile.dataset.label:cards[+tile.dataset.option];
   place(value,zone===bank?-1:(sort||match?+zone.dataset.slot:focus),true)
  }
 });
 paint()
}

// Objective: Translate touches in a scaled SVG to controls, keeping the chosen handle throughout the drag.
// Expected output: One input and a clamped new value in its native units.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
function diagramInput(kind,x,y,values,handle){
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,Math.round(n)));
 if(kind==='groups'){
  // Use the main direction of a drag to change just one factor.
  const axis=handle??(Math.abs(x)>Math.abs(y)?0:1);
  return [axis,clamp(values[axis]+Math.round(axis?y/13:x/21),axis?0:1,10)]
 }
 if(kind==='compass')return [0,(Math.round(Math.atan2(x-150,68-y)*2/Math.PI)+4)%4];
 if(kind==='ruler'){
  const mark=clamp((x-20)/26,0,10);
  const which=handle??(Math.abs(values[0]-mark)<Math.abs(values[1]-mark)?0:1);
  return [which,mark]
 }
 if(kind==='angle'){
  const angle=Math.atan2(Math.max(0,116-y),x-139);
  return [0,clamp(angle*18/Math.PI,1,17)]
 }
 if(kind==='rain')return [handle??(x<150?0:1),clamp((105-y)/9,0,10)];
 if(kind==='abacus'){
  const place=handle??clamp((x-64)/86,0,2);
  return [place,clamp((104-y)/10,place===0?1:0,9)]
 }
 throw new Error('Unknown diagram')
}

// Objective: Connect drag gestures to the existing numerical controls without taking away keyboard input.
// Expected output: Live redraws, with restoration of all starting values on cancellation.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
function dragDiagram(model,kind,compass){
 const help={
  ruler:'Drag either end of the line.',
  angle:'Drag the sloping arm to turn it.',
  rain:'Drag up or down inside a cup.',
  abacus:'Drag up a rod to add beads.',
  groups:'Drag up or down for rows. Drag sideways for dots in each row.',
  compass:'Drag the arrow to face a new direction.'
 }[kind];
 if(!help)return;
 const surface=model.querySelector('.surface'),inputs=Array.from(model.querySelectorAll('input'));
 const hint=document.createElement('small');hint.className='drag-help';hint.textContent=help;
 surface.classList.add('hands-on');surface.before(hint);
 let values,handle,originX,originY;
 // Objective: Map the pointer to the diagram, including its actual on-screen scale.
 // Expected output: A position within the original 300 by 136 drawing.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
 const point=(x,y)=>{
  const rect=surface.querySelector('svg').getBoundingClientRect();
  return [(x-rect.left)*300/rect.width,(y-rect.top)*136/rect.height]
 };
 surface.addEventListener('pointerdown',e=>{
  if(!e.isPrimary)return;
  values=compass?[compass.read()]:inputs.map(el=>+el.value);
  const [x,y]=point(e.clientX,e.clientY);
  handle=kind==='groups'?null:diagramInput(kind,x,y,values)[0];originX=x;originY=y
 });
 // Objective: Set a native slider value and refresh the matching example.
 // Expected output: The picture and arithmetic stay together.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-DRAG
 const change=(index,val)=>{
  if(compass){if(compass.read()!==val)compass.turn(val-compass.read());return}
  if(+inputs[index].value===val)return;
  inputs[index].value=val;
  inputs[index].dispatchEvent(new Event('input',{bubbles:true}))
 };
 lessonDrag(surface,'.diagram',{
  ghost:false,
  target:()=>surface,
  preview:(_,hit,x,y)=>{
   const [px,py]=point(x,y);
   const [index,value]=kind==='groups'?diagramInput(kind,px-originX,py-originY,values,handle):diagramInput(kind,px,py,values,handle);
   handle=index;change(index,value)
  },
  drop:()=>{},
  reset:()=>{if(handle!=null)change(handle,values[handle])}
 })
}
