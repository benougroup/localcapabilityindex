'use strict';
// Objective: Populate the maze with a complete weak-to-strong roster on reachable floor tiles.
// Expected output: one early crawler plus the original hall encounters and four wizard creations; enemies retain fixed HP and old identities.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-SHADOW-CREATIONS — eight-species spawn and actual sheet dimensions.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SHADOW-COMFORT — cap solo kitty enemy health.
function createMazeMonsters(maze){
  const profiles=WORLD_CONFIG.maze.monsterProfiles,size=WORLD_CONFIG.maze.tileSize,result=[];
  const add=(species,x,y,hall=null)=>{
    const profile=profiles[species];result.push({id:'maze_'+species+'_'+result.length,species,name:profile.name,x,y,originX:x,originY:y,hp:profile.hp,maxHp:profile.hp,fixedHp:profile.hp,attackDamage:profile.damage,attackMode:profile.attack,effectKey:profile.effect,alive:true,hallId:hall?.id,patrolBounds:hall?{minX:(hall.minC+0.5)*size,maxX:(hall.maxC+0.5)*size,minY:(hall.minR+0.5)*size,maxY:(hall.maxR+0.5)*size}:null});
  };
  const q=[{c:1,r:1,d:0}],seen=new Set(['1,1']);
  for(let i=0;i<q.length;i++){
    const cell=q[i];if(cell.d===3){add('shadow_beast',cell.c*size+40,cell.r*size+40);break;}
    for(const [dx,dy] of [[1,0],[0,1],[-1,0],[0,-1]]){const c=cell.c+dx,r=cell.r+dy,key=c+','+r;if(maze.grid[r]?.[c]===0&&!seen.has(key)){seen.add(key);q.push({c,r,d:cell.d+1});}}
  }
  for(const hall of maze.halls){
    const roster=hall.biome==='castle'?['shadow_beast','shadow_centipede']:hall.biome==='grotto'?['hollow','shadow_spider']:['nightmare_horse','shadow_bull'];
    roster.forEach((species,i)=>add(species,(hall.c+(i?2:-2))*size+40,hall.r*size+40,hall));
  }
  // Append new encounters after the old roster so existing XP identity keys stay stable.
  for(const hall of maze.halls){
    const species=hall.biome==='grotto'?'living_spellbook':hall.biome==='demon'?'shadow_marionette':null;
    if(species)add(species,hall.c*size+40,(hall.r+1)*size+40,hall);
  }
  const mirrors=['shadow_furry','shadow_fluffy','shadow_fuzzy','shadow_daddy'];
  mirrors.forEach((species,i)=>{const hall=maze.halls[i%maze.halls.length];if(hall)add(species,(hall.c+(i%2?1:-1))*size+40,(hall.r-1)*size+40,hall);});
  result.forEach(applyShadowKittyBalance);return result;
}
// Objective: Patrol maze floors while respecting walls, room boundaries and chest interaction space.
// Expected output: small continuous steps toward reachable floor centres, never a straight line through a wall.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
function updateMazeMonsterAI(monster,dt){
  if(!monster.alive)return;
  if(!monster.patrolTarget||Math.hypot(monster.x-monster.patrolTarget.x,monster.y-monster.patrolTarget.y)<2){
    const c=Math.floor(monster.x/80),r=Math.floor(monster.y/80);
    let choices=[[1,0],[0,1],[-1,0],[0,-1]].map(([dx,dy])=>({x:(c+dx)*80+40,y:(r+dy)*80+40})).filter(p=>walkable(p.x,p.y)&&(!monster.patrolBounds||(p.x>=monster.patrolBounds.minX&&p.x<=monster.patrolBounds.maxX&&p.y>=monster.patrolBounds.minY&&p.y<=monster.patrolBounds.maxY))&&!state.maze.chests.some(chest=>Math.hypot(chest.x-p.x,chest.y-p.y)<45));
    const forward=choices.filter(p=>!monster.previousTile||p.x!==monster.previousTile.x||p.y!==monster.previousTile.y);if(forward.length)choices=forward;
    monster.previousTile={x:c*80+40,y:r*80+40};monster.patrolTarget=shuffle(choices)[0];if(!monster.patrolTarget)return;
  }
  const dx=monster.patrolTarget.x-monster.x,dy=monster.patrolTarget.y-monster.y,length=Math.hypot(dx,dy),step=Math.min(length,55*dt);
  if(length){const x=monster.x+dx/length*step,y=monster.y+dy/length*step;if(walkable(x,y)){monster.x=x;monster.y=y;}}
}
// Objective: Draw the actual enabled monster designs and their idle/attack frames.
// Expected output: all eight species use authored idle/attack frames in the maze, battle and summons, with manifest-sized source rectangles.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — use actual summoned species attack frames.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-SHADOW-CREATIONS — eight-species spawn and actual sheet dimensions.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
function drawMazeMonster(monster,position,pose,options={}){
  const key=monster.species,mirror=WORLD_CONFIG.maze.monsterProfiles[key]?.mirrorHero;
  if(mirror){drawShadowMirror(monster,mirror,position,pose,options);return;}
  if(key==='shadow_centipede'){if(options.walking)actorSprite(key,position,pose.width,pose.height,{...options,walking:true});else drawBattleEnemy(key,position,pose,options);return;}
  const sheetKey=key+'_sheet',sheet=ASSET_MANIFEST.assets.find(a=>a.key===sheetKey)?.sprite_sheet;
  if(!ASSETS[sheetKey]||!sheet){actorSprite(key,position,pose.width,pose.height,{...options,walking:options.walking&&key==='shadow_beast'});return;}
  const acting=!options.walking&&motion.actor===(options.actor||'enemy'),idle=sheet.states.idle;
  const frame=acting&&sheet.states.attack?sheet.states.attack[['impact','recovery'].includes(motion.phase)?1:0]:idle[Math.floor(elapsed*sheet.fps)%idle.length];
  const facing=position.walkAnimation?.direction;
  actorSprite(sheetKey,position,pose.width,pose.height,{...options,walking:false,flipX:options.walking&&facing==='right',source:{x:frame*sheet.frame_width,y:0,width:sheet.frame_width,height:sheet.frame_height},footAnchor:0.9});
}

// Objective: Select one of a species' melee/ranged moves once for this turn.
// Expected output: an authored two-damage melee or one-damage ranged move, selected uniformly.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ATTACK-AUDIT
function chooseMonsterAttack(species){const attacks=WORLD_CONFIG.maze.monsterProfiles[species].attacks;return attacks[Math.floor(Math.random()*attacks.length)];}

// Objective: Reuse the existing hero/Daddy sprites as left-facing purple shadow enemies, including their walking frames.
// Expected output: baked dark purple kitty sprites preserve alpha and walking crops; original friendly art stays unchanged.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-SHADOW-MIRRORS
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SHADOW-COMFORT — baked shadow colours work without Canvas filter support.
function drawShadowMirror(monster,hero,position,pose,options){
 const acting=!options.walking&&motion.actor===(options.actor||'enemy'),move=monster.mirrorMove;
 let key=hero;
 if(hero==='fat_daddy')key=acting&&motion.enemyPose&&ASSETS[motion.enemyPose]?motion.enemyPose:'fat_daddy';
 else if(acting)key=move?.style==='melee'||move?.style==='lightning_rush'?hero+'_attack':hero+'_power';
 if(!ASSETS[key])key=hero;
 const look=shadowCharacterLook(key),tint=look.tint,baked=hero!=='fat_daddy'&&ASSETS['mirror_'+key];
 actorSprite(baked?'mirror_'+key:key,position,pose.width,pose.height,{...options,walking:!!options.walking,flipX:!options.walking&&look.flipX,tint:baked?null:tint});
 if(!options.walking&&monster.fireArmour>0)sprite('vfx_fire_armour',position.x,position.y-pose.height*.45,pose.height*1.8,pose.height*1.8,{tint,alpha:.85});
 if(!options.walking&&monster.charged)for(let i=0;i<3;i++)sprite('vfx_lightning',position.x+(i-1)*60,position.y-pose.height*.45,75,180,{tint,alpha:.7});
 if(!options.walking&&monster.shield>0)sprite(monster.shieldKind==='fire'?'vfx_magic_column':'vfx_ice',position.x-pose.width*.65,position.y-140,180,310,{tint,alpha:.8});

}
// Objective: Introduce one of each shadow version into existing solo Grotto encounters without respawning defeated enemies.
// Expected output: stable enemy identities, group sizes and topology; living kitty shadows gain the lower HP cap, and defeated enemies stay unchanged.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-SHADOW-MIRRORS
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SHADOW-COMFORT — saved living kitty shadows get the lower cap without healing or respawning.
function ensureShadowSolos(entry,map){
 entry.monsters.forEach(applyShadowKittyBalance);if(map?.id!=='maze_grotto')return;
 const busy=new Set(entry.encounter?.enemyIds||[]);
 ['shadow_furry','shadow_fluffy','shadow_fuzzy','shadow_daddy'].forEach((species,i)=>{const enemy=entry.monsters.find(e=>e.id===map.id+'_enc_'+i+'_0');if(!enemy?.alive||enemy.hp<=0||busy.has(enemy.id)||enemy.groupSize!==1)return;const profile=WORLD_CONFIG.maze.monsterProfiles[species];Object.assign(enemy,{species,name:profile.name,attackMode:profile.attack,attackDamage:profile.damage,effectKey:profile.effect});applyShadowKittyBalance(enemy);});
}
// Objective: Apply gentler kitty-shadow HP to new and saved encounters without healing or reviving anything.
// Expected output: kitty max/current/fixed HP never exceed12; other monsters and rewards are unchanged.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Created | NK-20261219-SHADOW-COMFORT
function applyShadowKittyBalance(enemy){
 if(!enemy||enemy.alive===false||enemy.hp<=0||!['furry','fluffy','fuzzy'].includes(WORLD_CONFIG.maze.monsterProfiles[enemy.species]?.mirrorHero))return;
 const cap=WORLD_CONFIG.maze.shadowKittyBalance.hp;enemy.maxHp=Math.min(enemy.maxHp??enemy.hp,cap);enemy.hp=Math.min(enemy.hp,enemy.maxHp);enemy.fixedHp=Math.min(enemy.fixedHp??enemy.maxHp,cap);enemy.fireArmour=Math.min(enemy.fireArmour||0,WORLD_CONFIG.maze.shadowKittyBalance.armour);enemy.shield=Math.min(enemy.shield||0,WORLD_CONFIG.maze.shadowKittyBalance.shieldHits);
}
// Objective: Let shadow kitties use recognisable moves at child-friendly enemy strength.
// Expected output: one action, at most2damage, +1heal once, one-hit defenses, one Cage and no consecutive support.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SHADOW-COMFORT
async function executeShadowKittyTurn(enemy,heroId){
 applyShadowKittyBalance(enemy);const balance=WORLD_CONFIG.maze.shadowKittyBalance;
 const scene=state.sceneToken,hero=state.party[state.activeKittyIdx],moves=Object.values(WORLD_CONFIG.combat.moves[heroId]).filter(m=>!(m.heal&&(enemy.hp>=enemy.maxHp||(enemy.mirrorHealsUsed||0)>=balance.healUses))&&!(m.charge&&enemy.charged)&&!(m.skipCounter&&(enemy.mirrorCagesUsed||0)>=balance.cageUses)&&!(enemy.mirrorLastSupport&&!m.damage));
 const move=moves[Math.floor(Math.random()*moves.length)];enemy.mirrorLastSupport=!move.damage;enemy.mirrorMove=move;enemy.attackMode=move.delivery==='melee'?'melee':'ranged';enemy.effectKey=move.effect;enemy.effectTint='shadow_magic';
 await showDaddySpeech(enemy.name+' uses '+move.label.split(' (')[0]+'!');if(scene!==state.sceneToken)return;
 const kind=move.delivery==='melee'?'rush':'cast:mirror',target=move.damage||move.skipCounter?battleTarget('active'):battleTarget('enemy');
 await animateAction('enemy',move.effect,target,kind,()=>{
  if(scene!==state.sceneToken)return;
  if(move.heal){enemy.mirrorHealsUsed=(enemy.mirrorHealsUsed||0)+1;const power=balance.heal,gain=Math.min(power,enemy.maxHp-enemy.hp);enemy.hp+=gain;enemy.charged=false;effects.push({text:'+'+gain+' HP',heal:true,...battleTarget('enemy'),life:1.2,max:1.2});if(move.wallChance&&Math.random()<move.wallChance){enemy.shield=1;enemy.shieldKind='fire';}}
  if(move.armour)enemy.fireArmour=balance.armour;
  if(move.shield){enemy.shield=balance.shieldHits;enemy.shieldKind=heroId==='fluffy'?'ice':'fire';}
  if(move.charge)enemy.charged=true;
  if(move.skipCounter){enemy.mirrorCagesUsed=(enemy.mirrorCagesUsed||0)+1;if(!hero.skipTurns&&!hero.webImmunity){hero.skipTurns=1;hero.skipTurnReason='Lightning Cage';}effects.push({text:'CAGED',...battleTarget('active'),life:1.2,max:1.2});}
  if(move.damage){const doubled=enemy.charged&&move.school!=='physical';wizardHit(hero,Math.min(balance.maxDamage,move.damage*(doubled?2:1)),move.school,move.delivery==='melee');if(doubled)enemy.charged=false;}
  updateHud();
 });
}

// Objective: Keep the attacking shadow's heavy lightning sphere above the charge dimming overlay.
// Expected output: one tinted sphere following the selected enemy; basic lightning never shows it.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-SHADOW-MIRRORS
function drawShadowRushSphere(){if(motion.actor!=='enemy'||state.activeMonster?.species!=='shadow_fuzzy'||state.activeMonster.mirrorMove?.style!=='thunder_rush'||!['charge','travel','impact'].includes(motion.phase))return;const pose=battlePose('enemy');sprite('vfx_lightning_orb',pose.x+actionOffset('enemy'),pose.y-pose.height*.45,pose.height*2.1,pose.height*2.1,{tint:'brightness(.42) sepia(1) saturate(3) hue-rotate(220deg)',alpha:.9});}

// Objective: Keep the same purple shadow styling across Daddy's boss stage and maze mirrors.
// Expected output: left-facing idle/carrot poses; already-left-facing booger art is preserved, with a purple hit flash.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-EVIL-DADDY-LOOK
function shadowCharacterLook(key,hit=false){return {flipX:!key.startsWith('fat_daddy'),tint:'brightness(0.42) sepia(1) saturate(3) hue-rotate(220deg)'+(hit?' brightness(1.8)':'')};}
