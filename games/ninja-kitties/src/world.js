'use strict';
// Objective: Return the active exploration dimensions and camera settings. Expected output: one shared world contract for input, physics and rendering.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function worldDefinition(stage=state.currentStage) {return stage===4?WORLD_CONFIG.maze:WORLD_CONFIG.castle;}
// Objective: Resolve physical biome boundaries consistently. Expected output: one biome descriptor for a world X position.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function biomeForX(x) {return WORLD_CONFIG.maze.biomes.find(b=>x>=b.startX&&x<b.endX)||WORLD_CONFIG.maze.biomes.at(-1);}
// Objective: Spread ten encounter territories across the complete castle. Expected output: three keyholders and independent two-dimensional patrol state.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
function createCastleMonsters() {
  const world=WORLD_CONFIG.castle;
  return world.monsterSpawns.map(([x,y],i)=>{
    const monster={id:`m_${i}`,species:i%3===1?'shadow_centipede':'shadow_beast',name:i%3===1?'Giant Shadow Centipede':'Shadow Beast',hp:3,maxHp:3,x,y,originX:x,originY:y,isKeyholder:world.keyholderIndices.includes(i),alive:true,
      territory:{minX:Math.max(80,x-world.territoryHalfWidth),maxX:Math.min(world.width-80,x+world.territoryHalfWidth),minY:Math.max(80,y-world.territoryHalfHeight),maxY:Math.min(world.height-80,y+world.territoryHalfHeight)},
      aiPhase:0,aiTime:0,phaseDuration:1.5+Math.random(),vx:0,vy:0};
    chooseWanderDirection(monster);return monster;
  });
}
// Objective: Choose a meaningful destination inside an entity's territory. Expected output: a heading with full speed, preferring travel beyond the old 75 px confinement.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function chooseWanderDirection(monster) {
  const bounds=monster.territory;let tx=monster.x,ty=monster.y;
  for(let attempt=0;attempt<8;attempt++){
    tx=bounds.minX+Math.random()*(bounds.maxX-bounds.minX);ty=bounds.minY+Math.random()*(bounds.maxY-bounds.minY);
    if(Math.hypot(tx-monster.x,ty-monster.y)>120)break;
  }
  const angle=Math.atan2(ty-monster.y,tx-monster.x);monster.vx=Math.cos(angle)*WORLD_CONFIG.castle.monsterSpeed;monster.vy=Math.sin(angle)*WORLD_CONFIG.castle.monsterSpeed;
}
// Objective: Run WANDER/DECELERATE/REST/PAUSE without outside-radius flip jitter. Expected output: smooth bounded motion with exact rest periods, independent of asset loading.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function updateMonsterAI(monster,dt) {
  if(!monster.alive)return;
  monster.aiTime+=dt;
  if(monster.aiTime>=monster.phaseDuration){
    monster.aiTime=0;monster.aiPhase=(monster.aiPhase+1)%4;
    monster.phaseDuration=monster.aiPhase===0?1.5+Math.random():monster.aiPhase===2?1+Math.random():0.5;
    if(monster.aiPhase===0)chooseWanderDirection(monster);
    if(monster.aiPhase>=2){monster.vx=0;monster.vy=0;}
  }
  if(monster.aiPhase>=2)return;
  if(monster.aiPhase===1){const damping=Math.pow(0.92,dt*60);monster.vx*=damping;monster.vy*=damping;}
  const bounds=monster.territory;
  monster.x+=monster.vx*dt;monster.y+=monster.vy*dt;
  if(monster.x<bounds.minX){monster.x=bounds.minX;monster.vx=Math.abs(monster.vx);}
  if(monster.x>bounds.maxX){monster.x=bounds.maxX;monster.vx=-Math.abs(monster.vx);}
  if(monster.y<bounds.minY){monster.y=bounds.minY;monster.vy=Math.abs(monster.vy);}
  if(monster.y>bounds.maxY){monster.y=bounds.maxY;monster.vy=-Math.abs(monster.vy);}
}
// Objective: Track a zoom-correct camera within the current world. Expected output: no outside-world black strip at any edge.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function updateCamera(dt) {
  const world=worldDefinition(),view=WORLD_CONFIG.viewport,cam=state.camera,rate=1-Math.exp(-6*dt);
  const tx=Math.max(0,Math.min(world.width-view.width/cam.zoom,state.player.x-view.width/(2*cam.zoom)));
  const ty=Math.max(0,Math.min(world.height-view.height/cam.zoom,state.player.y-view.height/(2*cam.zoom)));
  cam.x+=(tx-cam.x)*rate;cam.y+=(ty-cam.y)*rate;
}
// Objective: Follow the leader's actual traversed polyline, including maze corners. Expected output: kitties spaced by configuration along the trail and Fat Daddy following the configured gap behind the last conscious kitty, without shortcuts or teleports.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
function updateFollowerTrail() {
  const player=state.player;state.trail??=[{x:player.x,y:player.y,distance:0}];const trail=state.trail,last=trail.at(-1);
  const moved=Math.hypot(player.x-last.x,player.y-last.y);
  if(moved>0.01)trail.push({x:player.x,y:player.y,distance:last.distance+moved});
  const end=trail.at(-1),spacing=WORLD_CONFIG.player.followerSpacing;
  while(trail.length>2&&trail[1].distance<end.distance-spacing*5)trail.shift();
  const living=state.party.filter(hero=>!hero.isFainted);
  const followers=[...state.followers.slice(0,Math.max(0,living.length-1)),state.daddyFollower];
  followers.forEach((follower,i)=>{
    const gap=i===followers.length-1?spacing*Math.max(0,living.length-1)+WORLD_CONFIG.player.daddyGap:spacing*(i+1);
    const targetDistance=Math.max(trail[0].distance,end.distance-gap);
    let index=0;while(index<trail.length-2&&trail[index+1].distance<targetDistance)index++;
    const a=trail[index],b=trail[Math.min(index+1,trail.length-1)],ratio=b.distance===a.distance?0:(targetDistance-a.distance)/(b.distance-a.distance);
    follower.x=a.x+(b.x-a.x)*ratio;follower.y=a.y+(b.y-a.y)*ratio;
  });
}
// Objective: Persist circular exploration while distinguishing current visibility. Expected output: discovered cells stay on radar; only radius-four cells are currently lit.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function revealPlayerVision() {
  const maze=state.maze,size=WORLD_CONFIG.maze.tileSize,radius=WORLD_CONFIG.maze.visionRadius;
  const pc=Math.floor(state.player.x/size),pr=Math.floor(state.player.y/size);
  maze.visible=Array.from({length:maze.rows},()=>Array(maze.cols).fill(false));
  for(let r=Math.max(0,pr-radius);r<=Math.min(maze.rows-1,pr+radius);r++)for(let c=Math.max(0,pc-radius);c<=Math.min(maze.cols-1,pc+radius);c++){
    if((c-pc)**2+(r-pr)**2<=radius**2){maze.fog[r][c]=false;maze.visible[r][c]=true;}
  }
}
// Objective: Reveal the neighboring biome as a chest compass reward. Expected output: persistent map knowledge without extending current sight.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function revealAdjacentBiome(chest) {
  const biomes=WORLD_CONFIG.maze.biomes,index=biomes.findIndex(b=>b.key===chest.biome),next=biomes[index<biomes.length-1?index+1:index-1];
  for(let r=0;r<state.maze.rows;r++)for(let c=0;c<state.maze.cols;c++)if(biomeForX(c*80+40).key===next.key)state.maze.fog[r][c]=false;
}
// Objective: Offer an explicit action for the nearest unopened chest. Expected output: proximity alone never opens a puzzle.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
function updateChestPrompt(dt) {
  const maze=state.maze;
  maze.chests.forEach(chest=>chest.cooldown=Math.max(0,chest.cooldown-dt));
  state.nearbyChest=maze.chests.find(chest=>!chest.opened&&!chest.cooldown&&Math.hypot(chest.x-state.player.x,chest.y-state.player.y)<=WORLD_CONFIG.maze.interactionRadius)||null;
  $('interactChest').hidden=!state.nearbyChest;
  ensureMazeFountains(maze);state.nearbyFountain=maze.fountains.find(f=>!f.used&&Math.hypot(f.x-state.player.x,f.y-state.player.y)<=WORLD_CONFIG.maze.interactionRadius)||null;
  $('interactFountain').hidden=!state.nearbyFountain;$('interactFountain').disabled=state.party.every(h=>h.hp===h.maxHp);$ ('interactFountain').textContent=state.party.every(h=>h.hp===h.maxHp)?'Everyone has full HP':'Drink · heal all kitties';
}
// Objective: Activate only a genuinely nearby chest on tap or Space. Expected output: one puzzle opened, with movement stopped and prompt hidden.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function activateNearbyChest() {
  if(state.inCombat||state.paused||!state.nearbyChest||state.nearbyChest.cooldown>0)return;
  const chest=state.nearbyChest;
  if(Math.hypot(chest.x-state.player.x,chest.y-state.player.y)>WORLD_CONFIG.maze.interactionRadius)return;
  state.player.path=[];state.player.targetX=state.player.x;state.player.targetY=state.player.y;heldArrows.clear();$('interactChest').hidden=true;openTreasureChest(chest);
}
// Objective: Mix curriculum, English riddles and Primary 2 math. Expected output: a stable untimed puzzle per chest with explicit accepted variants.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-FOCUS — respect selected subject/term scope.
function chestQuestion(chest) {
  if(chest.question&&matchesStudyFocus(chest.question))return chest.question;
  delete chest.question;
  if(chest.puzzleType==='CURRICULUM_QUESTION'||!matchesStudyFocus({identity:{subject:chest.puzzleType==='RIDDLE'?'english':'maths',term:'term-1'}})){
    const available=ALL_QUESTIONS.filter(q=>matchesStudyFocus(q)&&state.tiers.includes(q.identity.tier)&&q.presentation.layout_template==='SINGLE_PROMPT_MC');
    const unseen=available.filter(q=>!state.masteredIds.has(q.identity.item_id)),pool=unseen.length?unseen:available;
    if(pool.length){chest.question=shuffle(pool)[0];return chest.question;}
    return null;
  }
  const riddles=[['I have a face and two hands, but no arms or legs. What am I?','a clock',['clock']],['I have pages and a cover. You read me. What am I?','a book',['book']],['I have four legs and a back, but I cannot walk. You sit on me. What am I?','a chair',['chair']]];
  const riddle=riddles[chest.biomeIndex%3],isRiddle=chest.puzzleType==='RIDDLE';
  const prompt=isRiddle?riddle[0]:chest.mathQuestion,answer=isRiddle?riddle[1]:chest.mathAnswer;
  chest.question={identity:{subject:isRiddle?'english':'maths',term:'term-1',item_id:chest.id,tier:0,group_id:chest.id,provenance:{source_doc:'Game-authored practice',curriculum_topic:isRiddle?'English riddle':'Primary 2 mental math'}},engine_binding:{},presentation:{layout_template:'SINGLE_PROMPT_MC'},assessment:{prompt_text:prompt,target_answer:answer,accepted_answers:isRiddle?riddle[2]:[],wrong_answers:[],why_it_is_right:isRiddle?`The answer is ${answer}.`:`The answer is ${answer}.`}};
  return chest.question;
}
// Objective: Configure a Retina canvas without changing world units. Expected output: up to a 2x backing buffer and 1280×680 logical viewport.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function configureCanvas() {
  state.pixelRatio=Math.max(1,Math.min(WORLD_CONFIG.viewport.maxPixelRatio,globalThis.devicePixelRatio||1));
  canvas.width=WORLD_CONFIG.viewport.width*state.pixelRatio;canvas.height=WORLD_CONFIG.viewport.height*state.pixelRatio;
}

// Objective: Track a small walk cycle from actual displacement, not input intent. Expected output: six-FPS frame progression while moving, frame zero on rest, and retained cardinal facing.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-WALK
function updateWalkAnimation(entity,previous,dt) {
  const dx=entity.x-previous.x,dy=entity.y-previous.y,moved=Math.hypot(dx,dy)>0.01;
  const walk=entity.walkAnimation??={direction:'down',time:0,frame:0,moving:false};
  walk.moving=moved;
  if(!moved){walk.time=0;walk.frame=0;return;}
  walk.direction=Math.abs(dx)>Math.abs(dy)?(dx<0?'left':'right'):(dy<0?'up':'down');
  walk.time+=dt;walk.frame=Math.floor(walk.time*6)%4;
}

// Objective: Start the party with visible spacing instead of stacking every sprite at the spawn.
// Expected output: a sampled, walkable starting trail; maze formation follows corridor turns and the camera starts on the party.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-MOTION
function initializeFollowerFormation(){
  const player=state.player,gap=WORLD_CONFIG.player.followerSpacing*2+WORLD_CONFIG.player.daddyGap;
  let points;
  if(state.currentStage===4){
    const size=WORLD_CONFIG.maze.tileSize,start={c:Math.floor(player.x/size),r:Math.floor(player.y/size)},queue=[{...start,path:[{x:player.x,y:player.y}]}],seen=new Set([start.c+','+start.r]);let best=queue[0];
    for(let i=0;i<queue.length;i++){
      const node=queue[i];if(node.path.length>best.path.length)best=node;
      if((node.path.length-1)*size>=gap){best=node;break;}
      for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){
        const c=node.c+dx,r=node.r+dy,key=c+','+r;
        if(seen.has(key)||state.maze.grid[r]?.[c]!==0)continue;
        seen.add(key);queue.push({c,r,path:[...node.path,{x:c*size+size/2,y:r*size+size/2}]});
      }
    }
    points=best.path.slice().reverse();
  }else points=[{x:player.x+gap*0.8,y:player.y+gap*0.6},{x:player.x,y:player.y}];
  let distance=0;
  state.trail=points.map((point,i)=>{if(i)distance+=Math.hypot(point.x-points[i-1].x,point.y-points[i-1].y);return {...point,distance};});
  updateFollowerTrail();updateCamera(100);
}

// Objective: Add broad connected halls without activating future maths/monster/hazard systems.
// Expected output: authored 7×5 halls per biome, existing chests moved into halls, and disabled feature reservations on walkable tiles.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
function addMazeHalls(maze){
  const size=WORLD_CONFIG.maze.tileSize,halfW=Math.floor(WORLD_CONFIG.maze.hallWidth/2),halfH=Math.floor(WORLD_CONFIG.maze.hallHeight/2);
  maze.halls=[];maze.futureSlots=[];
  for(const biome of WORLD_CONFIG.maze.biomes){
    const candidates=[];
    for(let r=halfH+3;r<maze.rows-halfH-3;r++)for(let c=halfW+3;c<maze.cols-halfW-3;c++){
      if(maze.grid[r][c]!==0||biomeForX((c-halfW)*size).key!==biome.key||biomeForX((c+halfW+1)*size).key!==biome.key)continue;
      if(maze.cols>48&&maze.chests.some(chest=>Math.abs(chest.x/size-0.5-c)<=halfW+2&&Math.abs(chest.y/size-0.5-r)<=halfH+2))continue;
      candidates.push({c,r});
    }
    const rooms=[];
    for(const center of shuffle(candidates)){
      if(rooms.some(room=>Math.abs(room.c-center.c)<halfW*2+5&&Math.abs(room.r-center.r)<halfH*2+5))continue;
      rooms.push(center);if(rooms.length===WORLD_CONFIG.maze.hallsPerBiome)break;
    }
    if(rooms.length!==WORLD_CONFIG.maze.hallsPerBiome)throw new Error('No connected hall locations in '+biome.key);
    rooms.forEach(({c,r},i)=>{
      const hall={id:biome.key+'_hall_'+i,biome:biome.key,c,r,minC:c-halfW,maxC:c+halfW,minR:r-halfH,maxR:r+halfH};
      for(let y=hall.minR;y<=hall.maxR;y++)for(let x=hall.minC;x<=hall.maxC;x++)maze.grid[y][x]=0;
      maze.halls.push(hall);
      const chest=maze.chests.filter(item=>item.biome===biome.key)[i];chest.x=c*size+size/2;chest.y=r*size+size/2;chest.hallId=hall.id;
      const types=['monster','healing_potion','healing_fountain','spikes','trap_switch'];
      types.forEach((kind,index)=>maze.futureSlots.push({id:hall.id+'_'+kind,hallId:hall.id,kind,x:(c-halfW+1+index)*size+size/2,y:(r+1)*size+size/2,enabled:false,...(kind==='monster'?{hp:WORLD_CONFIG.maze.monsterProfiles?.shadow_beast?.hp||13}:{})}));
    });
  }
  ensureMazeFountains(maze);return maze;
}

// Objective: Populate three deterministic hall fountains in both new and existing saved mazes.
// Expected output: one single-use fountain per biome hall, retaining each used flag across reloads.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-COMFORT
function ensureMazeFountains(maze){
  if(Array.isArray(maze.fountains))return;
  const seen=new Set(),slots=(maze.futureSlots||[]).filter(s=>{if(s.kind!=='healing_fountain')return false;const biome=maze.halls?.find(h=>h.id===s.hallId)?.biome||s.hallId;if(seen.has(biome))return false;seen.add(biome);return true;}).slice(0,3);slots.forEach(s=>s.enabled=true);maze.fountains=slots.map(s=>({id:s.id,x:s.x,y:s.y,used:false}));
}
// Objective: Give a child a safe, explicit healing stop without consuming it when the party is already healthy.
// Expected output: full HP and revival for all cats, one durable use per fountain, stopped movement and a visible result.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-COMFORT
function activateNearbyFountain(){
  const f=state.nearbyFountain;
  if(state.currentStage!==4||state.inCombat||state.paused||!f||f.used||!state.maze?.fountains?.includes(f)||Math.hypot(f.x-state.player.x,f.y-state.player.y)>WORLD_CONFIG.maze.interactionRadius||state.party.every(h=>h.hp===h.maxHp))return;
  state.player.path=[];state.player.targetX=state.player.x;state.player.targetY=state.player.y;heldArrows.clear();
  f.used=true;healParty(Math.max(...state.party.map(h=>h.maxHp)));state.nearbyFountain=null;$('interactFountain').hidden=true;persistCampaign();updateHud();showDaddySpeech('Healing fountain! Everyone is back to full HP.');
}
