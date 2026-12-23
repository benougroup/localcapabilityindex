'use strict';
const CAMPAIGN_MAPS=[{id:'maze_castle',name:'Castle Maze',cols:40,rows:28,budget:10,sizes:Array(12).fill(1),roster:['shadow_beast','shadow_centipede','shadow_bat']},{id:'maze_grotto',name:'Grotto Maze',cols:44,rows:32,budget:25,sizes:[...Array(8).fill(1),...Array(8).fill(2)],roster:['hollow','shadow_spider','hog_warrior','living_spellbook']},{id:'maze_demon',name:'Demon Maze',cols:48,rows:36,budget:40,sizes:[...Array(6).fill(2),...Array(8).fill(3)],roster:['nightmare_horse','shadow_bull','shadow_marionette','living_spellbook']}];
const ORIGINAL_MAZE_RULES=JSON.parse(JSON.stringify(WORLD_CONFIG.maze));
// Objective: Hydrate one bounded offline campaign record, importing legacy loadouts only when no campaign exists.
// Expected output: three-map storage, inventory and valid progress; corrupt records fail to a playable fresh campaign.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
function restoreCampaign(){
  let raw={};try{raw=JSON.parse(localStorage.getItem('ninja-kitties-campaign-v2')||'{}')||{};}catch{}
  state.campaign={maps:{},completed:Array.isArray(raw.completed)?raw.completed.filter(id=>CAMPAIGN_MAPS.some(m=>m.id===id)):[],shadowDefeated:raw.shadowDefeated===true,realDefeated:raw.realDefeated===true,lastStage:[1,2,3,4,5].includes(raw.lastStage)?raw.lastStage:1,lastMap:CAMPAIGN_MAPS.some(m=>m.id===raw.lastMap)?raw.lastMap:null,carry:Array.isArray(raw.carry)?raw.carry.filter(id=>ALL_QUESTIONS.some(q=>q.identity.item_id===id)):[],storyAnswers:raw.storyAnswers&&typeof raw.storyAnswers==='object'?raw.storyAnswers:{},boss:raw.boss||null};
  for(const id of ['castle_world',...CAMPAIGN_MAPS.map(m=>m.id)]){const entry=raw.maps?.[id];if(entry&&Array.isArray(entry.monsters)&&entry.monsters.length<=40&&entry.monsters.every(e=>e&&typeof e.id==='string'&&WORLD_CONFIG.maze.monsterProfiles[e.species]&&Number.isFinite(e.x)&&Number.isFinite(e.y)&&Number.isFinite(e.hp)&&Number.isFinite(e.maxHp)&&e.hp>=0&&e.hp<=e.maxHp)&&(id==='castle_world'||validSavedMaze(entry.maze,CAMPAIGN_MAPS.find(m=>m.id===id)))){if(id!=='castle_world')ensureShadowSolos(entry,CAMPAIGN_MAPS.find(m=>m.id===id));state.campaign.maps[id]=entry;}}
  state.essence=Number.isFinite(raw.essence)?Math.max(0,raw.essence):state.essence;state.score=Number.isFinite(raw.score)?Math.max(0,raw.score):state.score;
  const focus=raw.studyFocus;if(focus&&typeof focus==='object'){const subjects=new Set([...ALL_QUESTIONS.map(q=>q.identity.subject),'maths']);if(focus.subjects===null)state.subjects=null;else if(Array.isArray(focus.subjects))state.subjects=[...new Set(focus.subjects.filter(s=>subjects.has(s)))];if(focus.term===null||['term-1','term-2',...ALL_QUESTIONS.map(q=>q.identity.term)].includes(focus.term))state.term=focus.term;if(Array.isArray(focus.tiers)){const tiers=[...new Set(focus.tiers.filter(t=>[1,2,3].includes(t)))];if(tiers.length)state.tiers=tiers;}}
  state.trophy=state.campaign.realDefeated;state.masteredIds=new Set(Array.isArray(raw.masteredIds)?raw.masteredIds.filter(id=>ALL_QUESTIONS.some(q=>q.identity.item_id===id)).slice(0,ALL_QUESTIONS.length):[]);
  state.inventory={potions:Number.isInteger(raw.potions)?Math.max(0,Math.min(999,raw.potions)):0};
  if(raw.progression){restoreProgression(raw.progression);for(const hero of state.party){const count=raw.spirits?.[hero.id];if(Number.isInteger(count)&&count>=0&&count<=3){hero.spirits=Array(count).fill(hero.id==='furry'?'fire':hero.id==='fluffy'?'ice':'lightning');syncSpiritHealth(hero);}}}
  for(const h of state.party){const hp=raw.partyHealth?.[h.id];if(Number.isInteger(hp)){h.hp=Math.max(0,Math.min(h.maxHp,hp));h.isFainted=h.hp===0;}}
  updateStudyFocusControls();
}
// Objective: Reject malformed spatial saves before camera/physics/render code consumes them.
// Expected output: only rectangular bounded grids with boolean fog and valid chest coordinates are restored.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
function validSavedMaze(maze,map){return !!map&&maze?.cols===map.cols&&maze.rows===map.rows&&Array.isArray(maze.grid)&&maze.grid.length===map.rows&&maze.grid.every(row=>Array.isArray(row)&&row.length===map.cols&&row.every(v=>v===0||v===1))&&Array.isArray(maze.fog)&&maze.fog.length===map.rows&&maze.fog.every(row=>Array.isArray(row)&&row.length===map.cols&&row.every(v=>typeof v==='boolean'))&&Array.isArray(maze.chests)&&maze.chests.length<=24&&maze.chests.every(c=>Number.isFinite(c.x)&&Number.isFinite(c.y)&&c.x>=0&&c.y>=0&&c.x<map.cols*80&&c.y<map.rows*80)&&(!maze.fountains||(Array.isArray(maze.fountains)&&maze.fountains.length<=3&&maze.fountains.every(f=>f&&typeof f.id==='string'&&typeof f.used==='boolean'&&Number.isFinite(f.x)&&Number.isFinite(f.y)&&f.x>=0&&f.y>=0&&f.x<map.cols*80&&f.y<map.rows*80)));}
// Objective: Persist campaign worlds and rewards atomically in one authoritative versioned record.
// Expected output: no chest reroll/duplicate grant after reload; failed storage remains usable with a visible session-only notice.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function persistCampaign(forceReward=false){
  if(!state.campaign||state.practice||(!forceReward&&state.inCombat&&!['QUESTION','CHOOSE_MOVE','CHOOSE_TARGET','VICTORY','NO_CONTENT'].includes(state.phase)))return;
  if(state.campaignMode&&state.currentStage===4&&state.campaignMapId&&state.maze)state.campaign.maps[state.campaignMapId]=campaignLocation();
  if(state.campaignMode&&state.currentStage===1)state.campaign.maps.castle_world=campaignLocation();
  if(state.campaignMode){state.campaign.lastStage=state.currentStage;state.campaign.lastMap=state.campaignMapId||null;if([2,3,5].includes(state.currentStage)&&state.inCombat)state.campaign.boss=encounterSnapshot();}
  const raw={version:2,...state.campaign,studyFocus:{subjects:state.subjects,term:state.term,tiers:state.tiers},masteredIds:[...state.masteredIds],potions:state.inventory?.potions||0,essence:state.essence,score:state.score,partyHealth:Object.fromEntries(state.party.map(h=>[h.id,h.hp])),progression:state.progression,spirits:Object.fromEntries(state.party.map(h=>[h.id,spiritCount(h)]))};
  try{localStorage.setItem('ninja-kitties-campaign-v2',JSON.stringify(raw));}catch{$('storageStatus').textContent='Adventure progress kept for this session. Browser storage is unavailable.';}
}
// Objective: Capture only serializable world and current encounter state, with bounded question identities.
// Expected output: independent per-map topology/fog/chests/monsters and enough battle data to resume safely.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function campaignLocation(){return JSON.parse(JSON.stringify({maze:state.currentStage===4?state.maze:null,monsters:state.monsters,player:state.player,keys:state.keys,encounter:state.inCombat&&!state.activeChest?encounterSnapshot():null}));}
// Objective: Checkpoint a question or earned action without replaying a partially animated damage callback.
// Expected output: IDs, HP/status values and queue state; resolving animations are rolled back to their last safe checkpoint.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function encounterSnapshot(){return {enemyIds:encounterEnemies().map(e=>e.id),enemies:encounterEnemies(),kitty:state.activeKittyIdx,party:state.party.map(h=>({...h})),questionId:state.activeQuestion?.identity.item_id,queue:state.questionQueue.map(q=>q.identity.item_id),storyAnswers:state.storyAnswers,streak:state.streakCount,synergy:state.synergyReady,turn:state.battleTurn,earnedMove:['CHOOSE_MOVE','CHOOSE_TARGET'].includes(state.phase),itemUsed:!!state.itemUsed};}
// Objective: Restore an encounter's HP, statuses, ordered questions and current unsolved/earned action.
// Expected output: no refilled monsters, repeated correct-answer reward or lost remaining story blanks.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — migrate old caption IDs to the same picture sequence.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SHADOW-COMFORT — migrate resumed shadow battles without refilling HP.
function resumeEncounter(snapshot){
  if(!snapshot?.enemies?.length)return;
  const enemies=snapshot.enemyIds.map((id,i)=>state.monsters.find(e=>e.id===id)||snapshot.enemies[i]);if(enemies.some(e=>!e||!Number.isFinite(e.hp)||e.hp<0||!Number.isFinite(e.maxHp)||e.maxHp<1))return;
  enemies.forEach(applyShadowKittyBalance);state.encounterEnemies=enemies;state.activeMonster=enemies.find(e=>e.hp>0);if(!state.activeMonster)return;state.inCombat=true;
  state.party.forEach((h,i)=>{const saved=snapshot.party?.[i];if(saved&&saved.id===h.id){for(const key of ['hp','ready','charged','shield','shieldKind','fireArmour','skipTurnReason','skipTurns','webImmunity','magicSeal','sealImmunity'])if(saved[key]!==undefined)h[key]=saved[key];h.hp=Math.max(0,Math.min(h.maxHp,Number(h.hp)||0));h.isFainted=h.hp===0;}});
  state.activeKittyIdx=Number.isInteger(snapshot.kitty)&&state.party[snapshot.kitty]?.hp>0?snapshot.kitty:state.party.findIndex(h=>h.hp>0);if(state.activeKittyIdx<0)state.activeKittyIdx=0;
  state.battleTurn=snapshot.turn||0;state.streakCount=Math.min(5,snapshot.streak||0);state.synergyReady=!!snapshot.synergy;state.storyAnswers=snapshot.storyAnswers||{};
  const pool=questionPool();state.questionQueue=(snapshot.queue||[]).flatMap(id=>savedQuestionParts(id,pool));const currentParts=savedQuestionParts(snapshot.questionId,pool);if(currentParts.length>1)state.questionQueue=[...currentParts.slice(1),...state.questionQueue];const q=currentParts[0]||nextQuestion();
  loadQuestion(q);if(snapshot.earnedMove){state.itemUsed=!!snapshot.itemUsed;resumeEarnedMove();}
}
// Objective: Resume a previously correct question at its move window rather than granting the streak twice.
// Expected output: one chosen action, one enemy phase and the next question, with no repeated grading/rewards.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
async function resumeEarnedMove(){const scene=state.sceneToken,hero=state.party[state.activeKittyIdx];state.answerLocked=true;if(!await chooseHeroMove(hero,true)||scene!==state.sceneToken)return;await performHeroAction(hero);if(scene!==state.sceneToken)return;if(encounterDefeated()){await endCombatVictory();return;}await executeEnemyTurn();if(scene!==state.sceneToken)return;finishKittyOpportunity(hero);if(encounterDefeated()){await endCombatVictory();return;}if(state.party.every(h=>h.hp<=0)){await restAndRetry();return;}rotateKitty();loadQuestion(nextQuestion());}
// Objective: Choose authored per-map dimensions without altering source files or another saved map's seed/layout.
// Expected output: correct world/camera bounds and three reachable biome room bands for the selected map.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function configureCampaignMap(map){
  Object.assign(WORLD_CONFIG.maze,JSON.parse(JSON.stringify(ORIGINAL_MAZE_RULES)),{cols:map.cols,rows:map.rows,width:map.cols*80,height:map.rows*80});
  const thirds=[0,Math.floor(map.cols/3),Math.floor(map.cols*2/3),map.cols];WORLD_CONFIG.maze.biomes.forEach((b,i)=>{b.startX=thirds[i]*80;b.endX=thirds[i+1]*80;});
  WORLD_CONFIG.maze.hallsPerBiome=1;WORLD_CONFIG.maze.chestsPerBiome=4;WORLD_CONFIG.maze.spawn={x:120,y:120};
}
// Objective: Author one encounter budget per group, preserving weak-to-strong species and enough unique XP for level five.
// Expected output: 12/24/36 permanent monsters, groups of 1/2/3, no copied full solo HP per member.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SHADOW-COMFORT — shadows use a gentler solo HP cap instead of the full map budget.
function createCampaignMonsters(maze,map){
  const floors=[];for(let r=1;r<maze.rows-1;r++)for(let c=1;c<maze.cols-1;c++)if(maze.grid[r][c]===0&&Math.hypot(c-1,r-1)>5&&!maze.chests.some(ch=>Math.hypot(ch.x-(c*80+40),ch.y-(r*80+40))<100))floors.push({c,r});
  const result=[],centres=[];for(let i=0;i<map.sizes.length;i++){
    const options=shuffle(floors.filter(p=>centres.every(q=>Math.hypot(p.c-q.c,p.r-q.r)>2)));const center=options[0];if(!center)throw new Error('No safe campaign encounter cell');centres.push(center);
    const count=map.sizes[i],species=map.id==='maze_grotto'&&i<4?['shadow_furry','shadow_fluffy','shadow_fuzzy','shadow_daddy'][i]:map.id==='maze_grotto'&&i<8?map.roster[i-4]:map.roster[i<map.roster.length?i:Math.floor(Math.random()*map.roster.length)];
    for(let j=0;j<count;j++){const hp=Math.floor(map.budget/count)+(j<map.budget%count?1:0),profile=WORLD_CONFIG.maze.monsterProfiles[species];result.push({id:map.id+'_enc_'+i+'_'+j,groupId:map.id+'_enc_'+i,species,name:profile.name,x:center.c*80+40+j*12,y:center.r*80+40+j*12,originX:center.c*80+40,originY:center.r*80+40,patrolBounds:{minX:center.c*80-40,maxX:center.c*80+120,minY:center.r*80-40,maxY:center.r*80+120},hp,maxHp:hp,fixedHp:hp,alive:true,attackMode:profile.attack,attackDamage:profile.damage,effectKey:profile.effect,groupSize:count});}
  }result.forEach(applyShadowKittyBalance);return result;
}
// Objective: Enter one independent saved maze with gated campaign progression or explicit parent practice.
// Expected output: restored fog/chests/enemies/battle or a new connected map, never silently replacing a different map.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-06 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261106-PRACTICE-XP — preserve campaign baseline before parent practice.
async function launchCampaignMap(index,practice=false){
  const map=CAMPAIGN_MAPS[index];if(!map)return;if(state.practice&&!practice)restoreCampaign();if(!practice&&!mapUnlocked(index))return;
  if(practice&&!state.practice)persistCampaign();
  if(practice)healParty(Math.max(...state.party.map(h=>h.maxHp)));state.campaignMode=!practice;state.practice=practice;state.campaignMapId=map.id;configureCampaignMap(map);state.paused=false;$('homePage').hidden=true;$('gameApp').hidden=false;
  await enterStage(4);updateCampaignControls();
}
// Objective: Route Continue through a new campaign or its last saved stage, with practice isolated from rewards.
// Expected output: normal castle/boss/map progression and one authoritative campaign save.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
async function continueCampaign(){
  restoreCampaign();if(state.campaign.realDefeated){showHome();return;}
  state.practice=false;state.campaignMode=true;const stage=state.campaign.lastStage||1;
  if(stage===4){const i=Math.max(0,CAMPAIGN_MAPS.findIndex(m=>m.id===state.campaign.lastMap));await launchCampaignMap(i);return;}
  state.campaignMapId=null;Object.assign(WORLD_CONFIG.maze,JSON.parse(JSON.stringify(ORIGINAL_MAZE_RULES)));state.paused=false;$('homePage').hidden=true;$('gameApp').hidden=false;await enterStage(stage);
}
// Objective: Expose only earned map/boss destinations in campaign while keeping explicit parent practice available.
// Expected output: readable locked choices and a Continue action; practice grants no XP/loot.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function mapUnlocked(index){return !!state.campaign&&(index===0?state.campaign.shadowDefeated:state.campaign.completed.includes(CAMPAIGN_MAPS[index-1].id));}
// Objective: Refresh destination controls from durable unlock state, not character level guesses.
// Expected output: three separate map buttons and the real wizard clearly gated; parent practice overrides locks only.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function updateCampaignControls(){$('continueCampaign').disabled=!!state.campaign?.realDefeated;$('continueCampaign').textContent=state.campaign?.realDefeated?'Campaign complete!':'Continue campaign';const practice=$('parentPractice').checked;for(let i=0;i<3;i++){const b=$('campaignMap'+i);b.disabled=!practice&&!mapUnlocked(i);b.textContent=CAMPAIGN_MAPS[i].name+(state.campaign?.completed.includes(CAMPAIGN_MAPS[i].id)?' · Cleared':'');} $('realWizardButton').disabled=!practice&&!state.campaign?.completed.includes('maze_demon');$('nextMapButton').hidden=!(state.currentStage===4&&state.campaignMapId&&state.monsters.every(m=>!m.alive));}
// Objective: Persist one successful chest loot roll and grant it exactly once across reload/reopening.
// Expected output: 20% spirit / 50% potion / 30% essence, with capped spirits converted to essence and no practice farming.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function grantChestReward(chest){
  if(chest.rewardGranted)return 'Reward already collected.';if(state.practice){chest.rewardGranted=true;return 'Practice chest: no campaign loot awarded.';}
  if(!chest.reward){const roll=Math.random();chest.reward=roll<.2?'spirit':roll<.7?'potion':'essence';}
  chest.rewardGranted=true;state.inventory??={potions:0};let message;
  if(chest.reward==='spirit')message=grantChestSpirit(chest);else if(chest.reward==='potion'){state.inventory.potions=Math.min(999,state.inventory.potions+1);message='Found a small healing potion (+3 HP for one kitty).';}else{state.essence+=30;message='Found 30 Shadow Essence.';}
  persistCampaign(true);return message;
}
// Objective: Preserve unfinished ordered learning sequences when combat ends before the final blank.
// Expected output: remaining IDs and previous story answers continue in the next suitable encounter without replaying solved blanks.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function carryRemainingQuestions(){if(!state.campaign)return;state.campaign.carry=state.questionQueue.map(q=>q.identity.item_id);state.campaign.storyAnswers={...state.storyAnswers};}
// Objective: Restore only carried questions that still match the user's exact subject/term/tier focus.
// Expected output: valid ordered queue or empty; an unavailable focus never falls back to another subject or term.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — resolve derived and old caption IDs.
function restoreCarriedQuestions(){if(!state.campaignMode||!state.campaign?.carry.length)return;const pool=questionPool();state.questionQueue=state.campaign.carry.flatMap(id=>savedQuestionParts(id,pool));state.storyAnswers={...state.campaign.storyAnswers};state.campaign.carry=[];}
// Objective: Offer a clear route onward after clearing each maze, without forcing a transition during reading.
// Expected output: next map or real wizard unlocked only after all permanent encounters are defeated.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
async function advanceCampaignMap(){if(state.inCombat||!state.campaignMapId||state.monsters.some(m=>m.alive))return;const i=CAMPAIGN_MAPS.findIndex(m=>m.id===state.campaignMapId);if(i<2)await launchCampaignMap(i+1,state.practice);else await launchRealWizard(state.practice);}
// Objective: Start the final 45-HP wizard only through the earned campaign gate or explicit practice.
// Expected output: separate real-wizard encounter with stronger AOE/summons; no confused shadow-wizard replacement.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
// Date: 2026-11-06 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261106-PRACTICE-XP — checkpoint before boss practice.
async function launchRealWizard(practice=false){if(state.practice&&!practice)restoreCampaign();if(practice&&!state.practice)persistCampaign();if(practice)healParty(Math.max(...state.party.map(h=>h.maxHp)));if(!practice&&!state.campaign?.completed.includes('maze_demon'))return;state.practice=practice;state.campaignMode=!practice;state.campaignMapId=null;state.paused=false;$('homePage').hidden=true;$('gameApp').hidden=false;await enterStage(5);}

// Objective: Generate a reproducible map and roster from its own persisted random seed.
// Expected output: identical topology/placements for the same map and seed; the caller's RNG is always restored.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
function generateCampaignWorld(map,seed=Math.floor(Math.random()*4294967296)){
  const previous=Math.random;let cursor=seed>>>0;
  try{Math.random=()=>{cursor=(1664525*cursor+1013904223)>>>0;return cursor/4294967296;};const maze=generateMaze(map.cols,map.rows);maze.seed=seed>>>0;return {maze,monsters:createCampaignMonsters(maze,map)};}finally{Math.random=previous;}
}

// Objective: Offer a confirmed fresh campaign without deleting question data or Mistakes Review.
// Expected output: one atomic level-one save, then reload; cancel/failure keeps the current session intact.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-RESTART
function restartCampaign(){
  if(!window.confirm('Start fresh? This resets all kitty levels, stats, spirits, potions, score and campaign progress. Mistakes Review is kept. This cannot be undone.'))return;
  const fresh={version:2,progression:{defeats:[],stats:{}},spirits:{furry:0,fluffy:0,fuzzy:0},partyHealth:{furry:7,fluffy:7,fuzzy:7},potions:0,essence:0,score:0,studyFocus:{subjects:state.subjects,term:state.term,tiers:state.tiers}};
  try{localStorage.setItem('ninja-kitties-campaign-v2',JSON.stringify(fresh));}catch{$('storageStatus').textContent='Could not restart: browser storage is unavailable. Your current game is unchanged.';return;}
  // Prevent the unload checkpoint from writing the old adventure over the fresh save.
  state.campaign=null;window.location.reload();
}
