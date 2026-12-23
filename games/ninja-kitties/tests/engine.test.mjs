/** Objective: Verify state transitions against documented gameplay regressions.
 * Expected output: assertion failures on broken invariants; concise pass counts otherwise.
 * Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-CODE
 */
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root=new URL('../',import.meta.url);
const bank=JSON.parse(fs.readFileSync(new URL('src/questions/runtime-bank.json',root),'utf8'));
const manifest=JSON.parse(fs.readFileSync(new URL('src/asset-manifest.json',root),'utf8'));
class Node {
  constructor(tag='div'){this.tagName=tag.toUpperCase();this.children=[];this.hidden=true;this.disabled=false;this.value='';this.textContent='';this.style={};this.classList={toggle(){}};}
  appendChild(node){if(node.parentNode)node.parentNode.children=node.parentNode.children.filter(child=>child!==node);this.children.push(node);node.parentNode=this;return node;}
  insertBefore(node,before){this.appendChild(node);this.children.pop();const i=this.children.indexOf(before);this.children.splice(i<0?this.children.length:i,0,node);return node;}
  replaceChildren(){this.children=[];}
  setAttribute(){}
  addEventListener(){}
  querySelectorAll(){return this.children.flatMap(node=>[node,...node.querySelectorAll()]);}
  getContext(){return new Proxy({},{get:(target,key)=>target[key]??(key==='createRadialGradient'?()=>({addColorStop(){}}):()=>{})});}
}
const nodes=new Map();const messages=[];
const world=JSON.parse(fs.readFileSync(new URL('src/world-config.json',root),'utf8'));
const sandbox={QUESTION_CONTENT_POLICY:JSON.parse(fs.readFileSync(new URL('src/questions/content-policy.json',root),'utf8')),QUESTION_TYPES:JSON.parse(fs.readFileSync(new URL("src/questions/question_types_spec.json",root),"utf8")),WORLD_CONFIG:world,console,Image:class{},performance:{now:()=>0},document:{getElementById:id=>{if(!nodes.has(id))nodes.set(id,new Node());return nodes.get(id);},createElement:tag=>new Node(tag)},window:{addEventListener(){}},localStorage:{setItem(){},getItem(){return null;}},requestAnimationFrame(){},setTimeout:cb=>{cb();return 1;},clearTimeout(){},sfx:{init(){},play(){}},MASTER_QUESTION_BANK:bank,ASSET_MANIFEST:manifest,EMBEDDED_ASSETS:{},messages};
const context=vm.createContext(sandbox);
let code=fs.readFileSync(new URL('src/game.js',root),'utf8');code=code.replace(/startGame\(\);\s*$/,'');
vm.runInContext(fs.readFileSync(new URL('src/world.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/question-contract.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/question-ui.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/spirit-system.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/progression.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/battle-rules.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/campaign.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/maze-encounters.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/elemental-magic.js',root),'utf8')+'\n'+fs.readFileSync(new URL('src/combat-system.js',root),'utf8')+'\n'+code,context);
vm.runInContext('feedback = async message => { messages.push(message); };globalThis.actualPowerTarget=choosePowerTarget;choosePowerTarget=async()=>state.party[0];globalThis.actualChooseHeroMove=chooseHeroMove;chooseHeroMove=async()=>true;',context);
const run=code=>vm.runInContext(code,context);
// Model loaded caption artwork in the DOM adapter; missing-art behavior is checked separately.
run("ALL_QUESTIONS.filter(q=>q.presentation.layout_template==='SCENE_CAPTION_BUILDER').forEach(q=>ASSETS[q.presentation.media.asset_key]={src:'adapter-test-image'})");
let count=0;
const check=(value,label)=>{assert.ok(value,label);count++;};
check(Object.values(bank).flat().length===1491,'reviewed school expansion and retired unsupported Humanities enrichment');
check(manifest.assets.length===158,'canonical art inventory including Black Hole');
check(run(`ALL_QUESTIONS.filter(q=>q.presentation.layout_template==='PASSAGE_SCROLL_READER'&&!usable(q)).length`)===0,'all repaired reading passages are complete');
for(const q of Object.values(bank).flat().filter(q=>q.presentation.layout_template==='TOKEN_TAP_AND_FIX')){
  sandbox.question=q;
  check(run(String.raw`(()=>{const q=question,s=q.assessment.prompt_text.match(/["“](.*)["”]/)[1],p=q.assessment.error_phrase;const tokens=(p.includes(' ')?s.replace(p,p.replaceAll(' ','\u0000')):s).split(/\s+/).map(t=>t.replaceAll('\u0000',' '));return proofreadingIndex(q,tokens)>=0;})()`),'proofreading token resolves: '+q.identity.item_id);
}
for(let sample=0;sample<4;sample++){
  const maze=run('generateMaze(100,60)');const seen=new Set(['1,1']),queue=[[1,1]];
  for(let head=0;head<queue.length;head++){const[c,r]=queue[head];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dx,nr=r+dy,key=nc+','+nr;if(maze.grid[nr]?.[nc]===0&&!seen.has(key)){seen.add(key);queue.push([nc,nr]);}}}
  const floors=maze.grid.flat().filter(v=>v===0).length;
  check(seen.size===floors,'all maze floors connected');
  check(maze.chests.length===18&&maze.chests.every(c=>seen.has(Math.floor(c.x/80)+','+Math.floor(c.y/80))),'all eighteen chests reachable');
}
await run('enterStage(4)');
check(run('!walkable(40,40)&&walkable(120,120)&&!walkable(-1,120)'),'walls and boundaries block movement');
check(run('findPath(state.maze.chests[0].x,state.maze.chests[0].y).length>0'),'click route reaches chest');
await run('openTreasureChest(state.maze.chests[0]);submitPlayerAnswer("wrong")');
check(run('!state.maze.chests[0].opened&&!state.inCombat'),'incorrect chest answer grants no reward');
await run('openTreasureChest(state.maze.chests[0]);submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('state.maze.chests[0].opened&&state.score===50'),'correct chest answer opens and rewards once');
run('state.party.forEach(k=>{k.spirits=[];syncSpiritHealth(k);})');
await run(`enterStage(1);state.monsters[0].questionGroup=ALL_QUESTIONS.find(q=>q.identity.item_id==='t1_mod_1')?.identity.group_id;startCombatWithMonster(state.monsters[0]);state.activeMonster.hp=3;state.activeMonster.maxHp=3`);
check(run('state.timerDuration>0'),'question timing metadata applied in castle');
const first=run('state.activeQuestion.identity.item_id');
await run('submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('state.activeKittyIdx===1&&state.activeMonster.hp===state.activeMonster.maxHp-1'),'hero strike followed by counter and kitty rotation');
check(run('state.activeQuestion.identity.item_id')!==first,'next question progresses');
run("loadQuestion(ALL_QUESTIONS.find(q=>q.presentation.layout_template==='SINGLE_PROMPT_MC'))");
check(run('$("qaOptionsGrid").children.length===4&&$("qaOptionsGrid").children.every(node=>node.tagName==="BUTTON")'),'standalone questions use four option buttons');
await run('state.party[2].hp=0;state.party[2].isFainted=true;state.activeKittyIdx=1;rotateKitty()');
check(run('state.activeKittyIdx===0'),'rotation skips fainted kitty');
await run('state.activeMonster.hp=10;state.activeMonster.maxHp=10;state.activeMonster.hasFartClone=true;damageEnemy(5)');
check(run('state.activeMonster.hp===10&&!state.activeMonster.hasFartClone'),'clone absorbs one full hit');
await run('state.party[2].hp=5;state.party[2].isFainted=false;state.party[2].ready=true;state.selectedSkill="charge";performHeroAction(state.party[2])');
check(run('state.party[0].charged&&!state.party[2].charged&&state.activeMonster.hp===10'),'Fuzzy charge stores next-strike multiplier');
await run('state.selectedSkill="elemental";performHeroAction(state.party[0])');
check(run('!state.party[0].charged&&state.activeMonster.hp===8'),'Fuzzy charged lightning deals double');
await run('(async()=>{state.party[2].ready=true;state.selectedSkill="cage";await performHeroAction(state.party[2]);await executeEnemyTurn();})()');
check(run('!state.activeMonster.skipCounter'),'lightning cage consumed by enemy counter');
await run('state.party[0].hp=0;state.party[0].isFainted=true;healParty(2)');
check(run('state.party[0].hp===2&&!state.party[0].isFainted'),'healing revives resting kitty');
await run('Math.random=()=>0.1;state.activeMonster={id:"dark_wizard",name:"Malakor",hp:9,maxHp:20};executeEnemyTurn()');
check(run('state.activeMonster.hp===12'),'eligible wizard heals three on a successful thirty-percent roll');
await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===12'),'wizard cannot heal again at twelve HP');
await run('state.clozeEncounter=false;state.activeMonster=state.monsters[1];state.activeMonster.hp=100;state.activeMonster.maxHp=100;state.activeMonster.hasFartClone=false;state.streakCount=4;loadQuestion(nextQuestion());submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('state.activeMonster.hp===99&&state.streakCount===5&&state.synergyReady'),'fifth correct answer banks an optional squad attack without automatic damage');
await run('loadQuestion(nextQuestion());globalThis.firstSubmit=submitPlayerAnswer("wrong");globalThis.secondSubmit=submitPlayerAnswer("wrong");');
await sandbox.firstSubmit;await sandbox.secondSubmit;
check(run('state.mistakesRegistry.at(-1).chosenAnswer==="wrong"'),'mistake includes chosen answer');
check(run('state.mistakesRegistry.filter(m=>m.chosenAnswer==="wrong").length')===2,'duplicate answer lock records one new mistake (plus earlier chest mistake)');
await run('state.inCombat=false;startReview();');
check(run('state.reviewQueue!==null&&state.timerDuration===0'),'mistakes-only review is untimed');
const oldCount=run('state.mistakesRegistry.length');
await run('submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('state.mistakesRegistry.length')<oldCount,'correct review removes resolved mistake');
// Large-map acceptance cases: validate exploration space rather than merely map dimensions.
run('let seed=15112026;Math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}');
await run('enterStage(1)');
check(run('state.camera.zoom===1.5'),'castle uses close 1.5x exploration camera');
check(run('state.monsters.length===10&&state.monsters.filter(m=>m.isKeyholder).length===3'),'ten monsters and exactly three keyholders');
check(run('Math.max(...state.monsters.map(m=>m.y))-Math.min(...state.monsters.map(m=>m.y))>800'),'encounters span the height instead of a narrow strip');
check(run('Math.max(...state.monsters.map(m=>m.x))-Math.min(...state.monsters.map(m=>m.x))>1500'),'encounters span castle width');
check(run('new Set(state.monsters.filter(m=>m.isKeyholder).map(m=>Math.floor(m.y/450))).size===3'),'keyholders occupy three different map bands');
const movement=run(`(()=>{
 const monsters=createCastleMonsters(),stats=monsters.map(m=>({minX:m.x,maxX:m.x,minY:m.y,maxY:m.y,maxDistance:0,phases:new Set()}));
 for(let tick=0;tick<7200;tick++)monsters.forEach((m,i)=>{updateMonsterAI(m,1/60);const t=stats[i];t.minX=Math.min(t.minX,m.x);t.maxX=Math.max(t.maxX,m.x);t.minY=Math.min(t.minY,m.y);t.maxY=Math.max(t.maxY,m.y);t.maxDistance=Math.max(t.maxDistance,Math.hypot(m.x-m.originX,m.y-m.originY));t.phases.add(m.aiPhase);if(m.x<m.territory.minX||m.x>m.territory.maxX||m.y<m.territory.minY||m.y>m.territory.maxY)throw Error('Patrol escaped territory');});
 return stats.map(t=>({width:t.maxX-t.minX,height:t.maxY-t.minY,maxDistance:t.maxDistance,phases:t.phases.size}));
})()`);
check(movement.every(m=>m.width>160&&m.height>120&&m.maxDistance>100),'all ten monsters explore substantial 2D territories over two simulated minutes');
check(movement.every(m=>m.phases===4),'every monster cycles through wander/decelerate/rest/pause');
check(run(`(()=>{const m=createCastleMonsters()[0];m.x=m.territory.maxX;m.vx=72;m.vy=0;m.aiPhase=0;m.aiTime=0;m.phaseDuration=2;updateMonsterAI(m,1/60);const edge=m.x;updateMonsterAI(m,1/60);return m.vx<0&&m.x<edge;})()`),'boundary reflects once and moves inward without repeated flip jitter');
check(run(`(()=>{const m=createCastleMonsters()[0];m.aiPhase=2;m.aiTime=0;m.phaseDuration=2;m.vx=0;m.vy=0;const x=m.x,y=m.y;updateMonsterAI(m,0.2);return m.x===x&&m.y===y;})()`),'rest phase is actually stationary');
run('state.player.x=2540;state.player.y=1340;for(let i=0;i<300;i++)updateCamera(1/60)');
check(run('state.camera.x<=2560-1280/1.5+0.01&&state.camera.y<=1360-680/1.5+0.01'),'camera remains inside far world edges at zoom');
run('state.monsters=[];state.keys=3;state.player={x:2460,y:1200,targetX:2460,targetY:1200};state.trail=null;updatePhysics(1/60)');
check(run('state.currentStage===1&&!state.inCombat'),'being on the right edge far from the door does not exit');
run('state.player={x:2440,y:300,targetX:2440,targetY:300};state.trail=null;updatePhysics(1/60)');
check(run('state.currentStage===2'),'walking near the actual door with three keys enters the boss stage');
await run('enterStage(4)');
check(run('state.camera.zoom===1.5&&state.monsters.length===21'),'maze is zoomed exploration with all original and shadow mirror species');
for(let sample=0;sample<6;sample++){
 const maze=run('generateMaze(100,60)');
 for(const biome of world.maze.biomes){
  const chests=maze.chests.filter(c=>c.biome===biome.key);
  check(chests.length===6&&chests.every(chest=>{const c=Math.floor(chest.x/80),r=Math.floor(chest.y/80);return !!chest.hallId||[[0,0],[1,0],[0,1],[1,1]].every(([dx,dy])=>maze.grid[r+dy]?.[c+dx]===0);}),'six reachable hall/two-lane chests in '+biome.key);
 }
}
run('state.player.x=state.maze.chests[0].x;state.player.y=state.maze.chests[0].y;state.player.targetX=state.player.x;state.player.targetY=state.player.y;updateChestPrompt(0)');
check(run('!state.inCombat&&state.nearbyChest===state.maze.chests[0]&&!$("interactChest").hidden'),'approaching a chest offers an action instead of opening automatically');
run('activateNearbyChest()');
check(run('state.inCombat&&state.activeChest===state.maze.chests[0]'),'explicit chest action opens its puzzle');
await run('state.party.forEach(k=>{k.hp=1;});submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('state.activeChest===null&&state.maze.chests[0].rewardGranted'),'chest grants one rolled reward instead of a guaranteed full heal/spirit');
run('state.party.forEach(k=>{k.spirits=[];syncSpiritHealth(k);})');
check(run('state.maze.chests.some(c=>c.puzzleType==="CURRICULUM_QUESTION")&&state.maze.chests.some(c=>c.puzzleType==="RIDDLE")&&state.maze.chests.some(c=>c.puzzleType==="P2_MATH_PROBLEM")'),'chest pool mixes curriculum, English riddles and Primary 2 math');
run('state.maze=generateMaze(100,60);state.player.x=1640;state.player.y=1640;revealPlayerVision()');
check(run('!state.maze.fog[20][24]&&state.maze.fog[24][24]'),'Euclidean vision radius excludes square corners');
check(run('state.maze.fog.flat().filter(v=>!v).length===49'),'radius-four circle reveals exactly 49 cells away from edges');
run('state.player.x=2040;state.player.y=2040;revealPlayerVision()');
check(run('!state.maze.fog[20][16]&&!state.maze.visible[20][16]'),'explored terrain remains mapped after leaving current sight');
// Follow an actual routed polyline around corners without allowing follower teleports.
await run('enterStage(4);state.player.path=findPath(state.maze.chests[0].x,state.maze.chests[0].y);state.maze.chests.forEach(c=>c.opened=true)');
const followers=run(`(()=>{let maxStep=0;for(let tick=0;tick<3000;tick++){const previous=state.followers.map(f=>({...f}));updatePhysics(1/60);state.followers.forEach((f,i)=>{if(!walkable(f.x,f.y))throw Error('Follower crossed wall');maxStep=Math.max(maxStep,Math.hypot(f.x-previous[i].x,f.y-previous[i].y));});}return maxStep;})()`);
check(followers<=250/60+0.1,'followers stay on walkable trail with continuous per-tick steps');
await run('enterStage(1);state.player={x:20,y:20,targetX:20,targetY:20};state.trail=null;simulationLast=null;simulationAccumulator=0;globalThis.beforeAI=state.monsters[0].x;for(let i=0;i<60;i++)simulationTick(i*1000/60)');
check(run('state.monsters[0].x!==beforeAI'),'simulation moves monsters without rendering a frame');
run('state.player={x:200,y:340,targetX:200,targetY:340};state.trail=null;heldArrows.add("ArrowDown");for(let i=0;i<60;i++)updatePhysics(1/60);heldArrows.clear()');
check(run('state.player.y>580'),'holding an arrow moves continuously without repeated keydown events');
const mistakeCount=run('state.mistakesRegistry.length');
run('showHome()');
check(run('state.phase==="HOME"&&state.paused&&!$("homePage").hidden&&$("gameApp").hidden'),'Home returns to the level index and pauses exploration');
for(const level of [1,4,2,3]){
 run(`launchLevel(${level})`);
 check(run('state.currentStage')===level,'home index jumps directly to level '+level);
 check(run('state.party.every(k=>k.hp===k.maxHp)'),'level jump starts a healthy party');
 run('showHome()');
}
check(run('state.mistakesRegistry.length')===mistakeCount,'level jumps preserve mistakes');
// Leave during an awaiting attack: its late completion must not affect the newly selected level.
run('launchLevel(1);globalThis.savedDelay=delay;globalThis.pendingDelays=[];delay=()=>new Promise(resolve=>pendingDelays.push(resolve));startCombatWithMonster(state.monsters[0]);globalThis.departedAnswer=submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
await Promise.resolve();
run('showHome();launchLevel(4);pendingDelays.shift()()');
await sandbox.departedAnswer;
check(run('state.currentStage===4&&!state.inCombat&&state.score===0&&state.party.every(k=>k.hp===k.maxHp)'),'leaving during an attack cannot damage or reward the new level');
run('delay=savedDelay');
run('renderScene(0)');check(true,'maze rendering accepts empty asset cache without changing physics');
await run('enterStage(1)');run('globalThis.beforeRender=JSON.stringify(state.monsters);renderScene(0);renderScene(0)');check(run('JSON.stringify(state.monsters)===beforeRender'),'rendering never advances monster physics');
await run('enterStage(1);state.monsters=[];state.player.targetX=800;state.player.targetY=340;for(let i=0;i<180;i++)updatePhysics(1/60)');
check(run('state.daddyFollower.x>500&&Math.abs(state.player.x-state.daddyFollower.x-(WORLD_CONFIG.player.followerSpacing*2+WORLD_CONFIG.player.daddyGap))<1'),'Fat Daddy follows behind all three kitties in the castle');
await run('enterStage(4);state.player.path=findPath(state.maze.chests[0].x,state.maze.chests[0].y);state.maze.chests.forEach(c=>c.opened=true)');
const daddyStep=run(`(()=>{let maxStep=0;for(let i=0;i<3000;i++){const before={...state.daddyFollower};updatePhysics(1/60);if(!walkable(state.daddyFollower.x,state.daddyFollower.y))throw Error('Daddy crossed a maze wall');maxStep=Math.max(maxStep,Math.hypot(state.daddyFollower.x-before.x,state.daddyFollower.y-before.y));}return maxStep;})()`);
check(daddyStep<=250/60+0.1,'Fat Daddy follows maze corners continuously without crossing walls');
run('globalThis.actualSprite=sprite;globalThis.storyDraws=[];sprite=(key,x,y,w,h,options={})=>storyDraws.push({key,actor:options.actor});state.currentStage=2;state.inCombat=true;state.activeMonster={id:"evil_daddy",hasFartClone:false};renderScene(0)');
check(run('storyDraws.filter(d=>d.key==="fat_daddy").length===1&&storyDraws.some(d=>d.key==="fat_daddy"&&d.actor==="enemy")&&!storyDraws.some(d=>d.actor==="daddy")'),'Stage 2 renders only cursed Daddy as boss, without a friendly duplicate');
run('storyDraws.length=0;state.currentStage=3;state.activeMonster={id:"dark_wizard",hasFartClone:false};renderScene(0)');
check(run('storyDraws.some(d=>d.key==="fat_daddy_sit"&&d.actor==="daddy")&&storyDraws.some(d=>d.key==="dark_wizard"&&d.actor==="enemy")'),'rescued Daddy returns as support against Malakor');
run('sprite=actualSprite');
run('globalThis.walker={x:0,y:0};for(let i=0;i<20;i++){const before={...walker};walker.x+=1;updateWalkAnimation(walker,before,1/60)}');
check(run('walker.walkAnimation.direction==="right"&&walker.walkAnimation.frame===2'),'walking advances frames from displacement');
run('updateWalkAnimation(walker,{x:walker.x,y:walker.y},1/60)');
check(run('!walker.walkAnimation.moving&&walker.walkAnimation.frame===0&&walker.walkAnimation.direction==="right"'),'stopping returns to idle while retaining facing');
run('walker.y-=1;updateWalkAnimation(walker,{x:walker.x,y:walker.y+1},1/60)');
check(run('walker.walkAnimation.direction==="up"'),'walking detects back-facing direction');
run('globalThis.walkSprite=sprite;globalThis.walkDraws=[];sprite=(key,x,y,w,h,options)=>walkDraws.push({key,options});ASSETS.furry_walk={};walkingSprite("furry",{x:1,y:2,walkAnimation:{direction:"left",frame:3,moving:true}},80,80)');
check(run('walkDraws[0].key==="furry_walk"&&walkDraws[0].options.flipX&&walkDraws[0].options.source.x===768&&walkDraws[0].options.source.y===256'),'left walk mirrors right row and crops the requested frame');
run('walkDraws.length=0;delete ASSETS.furry_walk;walkingSprite("furry",{x:1,y:2},80,80)');
check(run('walkDraws[0].key==="furry"'),'missing walk sheet falls back to existing idle artwork');
run('sprite=walkSprite');
// Every authored question must have complete tactile controls, even when invoked directly in review.
for(const question of Object.values(bank).flat()){
 sandbox.currentQuestion=question;
 if(question.presentation.layout_template!=='SCHOOL_PAPER_TASK')check(run('wrongChoices(currentQuestion).length===3'),'three distinct distractors: '+question.identity.item_id);
 else if(question.presentation.media.asset_key)run('ASSETS[currentQuestion.presentation.media.asset_key]={src:"source-fixture"}')
 run('state.storyView=null;state.readingView=null;state.storyAnswers={};loadQuestion(currentQuestion)');
 check(run('state.phase==="QUESTION"&&($("qaBody").querySelectorAll().every(node=>!["INPUT","TEXTAREA"].includes(node.tagName))||["spell","number"].includes(state.activeQuestion.assessment.paper_task?.kind))'),'tap-only template renders: '+question.identity.item_id);
 if(question.interaction.answer_format==='SINGLE_CHOICE')check(run('$("qaOptionsGrid").children.length===4'),'exactly four option buttons: '+question.identity.item_id);
}
check(run('!answerMatches(ALL_QUESTIONS.find(q=>q.identity.item_id==="t1_sr_5"),"can you help me with this box please")'),'punctuation comparison rejects missing capitalization/comma/question mark');
check(run('answerMatches(ALL_QUESTIONS.find(q=>q.identity.item_id==="t1_sr_5"),"Can you help me with this box, please?")'),'punctuation comparison accepts exact correct form');
// Exercise real event handlers without resolving a battle for these UI-only assertions.
run('globalThis.savedSubmit=submitPlayerAnswer;globalThis.tapSubmissions=[];submitPlayerAnswer=(...args)=>tapSubmissions.push(args);state.storyView=null;loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t1_pf_1"));$("qaCustomArea").children[0].children[0].onclick()');
check(run('tapSubmissions.length===1&&tapSubmissions[0][1]===false'),'tapping a clean proofreading word immediately fails that turn');
run('tapSubmissions.length=0;loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t1_pf_1"));$("qaCustomArea").children[0].children[1].onclick()');
check(run('!$("qaCustomArea").children[1].hidden&&$("qaCustomArea").children[1].children.filter(node=>node.tagName==="BUTTON").length===3'),'tapping the error reveals exactly three correction buttons');
run('$("qaCustomArea").children[1].children.find(node=>node.tagName==="BUTTON"&&node.textContent==="is").onclick()');
check(run('tapSubmissions.length===1&&tapSubmissions[0][1]===true'),'correct replacement tap submits without text entry');
run('tapSubmissions.length=0;loadQuestion(ALL_QUESTIONS.find(q=>q.presentation.layout_template==="SCENE_CAPTION_BUILDER"));globalThis.tileArea=$("qaCustomArea");globalThis.wordTray=tileArea.querySelectorAll().find(node=>node.className==="word-tray");globalThis.strip=tileArea.querySelectorAll().find(node=>node.className==="sentence-slots");wordTray.children[0].onclick()');
check(run('wordTray.children[0].disabled&&strip.children[0].tagName==="BUTTON"'),'word tile moves into a removable selected tag');
run('strip.children[0].onclick()');
check(run('!wordTray.children[0].disabled&&strip.children[0].tagName==="SPAN"'),'selected word returns to bank when tapped');
run('wordTray.children[0].onclick();wordTray.children[1].onclick();tileArea.querySelectorAll().find(node=>node.textContent==="Undo").onclick()');
check(run('!wordTray.children[1].disabled&&wordTray.children[0].disabled'),'Undo returns only the latest word');
run('tileArea.querySelectorAll().find(node=>node.textContent==="Clear").onclick()');
check(run('wordTray.children.every(node=>!node.disabled)'),'Clear returns all selected words');
run('submitPlayerAnswer=savedSubmit');
// A seven-blank story remains one encounter until all seven blanks have been solved.
await run('enterStage(1);state.tiers=[2];state.inCombat=true;state.clozeEncounter=true;state.encounterMode="GROUP";state.activeMonster={id:"story_enemy",name:"Story Beast",hp:7,maxHp:7,alive:true};state.activeKittyIdx=0;state.questionQueue=ALL_QUESTIONS.filter(q=>q.identity.group_id==="grp_t2_art_garden").slice(1);state.storyView=null;state.storyAnswers={};loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t2_art_garden_b1"));globalThis.storyParagraph=state.storyView.paragraph');
await run('submitPlayerAnswer("wrong")');
check(run('state.activeQuestion.identity.item_id==="t2_art_garden_b2"&&state.activeMonster.hp===7'),'wrong cloze choice advances in order without removing enemy HP');
await run('submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('state.storyView.paragraph===storyParagraph&&state.storyAnswers.t2_art_garden_b2==="a"&&state.activeQuestion.identity.item_id==="t2_art_garden_b3"&&state.activeMonster.hp===6'),'story container persists while next separate blank activates');
await run('(async()=>{for(let i=0;i<5;i++)await submitPlayerAnswer(state.activeQuestion.assessment.target_answer);})()');
check(run('state.inCombat&&state.activeMonster.hp===1&&Object.keys(state.storyAnswers).length===6'),'missed story blank leaves one HP after the ordered group');
check(run('state.activeQuestion.presentation.layout_template==="SINGLE_PROMPT_MC"'),'remaining story HP uses a single makeup question');
await run('submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('!state.inCombat&&state.activeMonster.hp===0'),'correct makeup answer clears the remaining one HP');
run('state.inCombat=true;state.clozeEncounter=false;state.readingView=null;loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t2_story_emma_barnaby_q1"));globalThis.keptPassage=state.readingView.passage;keptPassage.scrollTop=123;loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t2_story_emma_barnaby_q2"))');
check(run('state.readingView.passage===keptPassage&&keptPassage.scrollTop===123'),'reading passage DOM and scroll position persist across questions');
check(run('$("qaCustomArea").className==="reading-layout"&&$("qaPromptBanner").parentNode.className==="question-side"&&$("qaOptionsGrid").children.length===4'),'reading question and four choices occupy the right pane');
run('state.inCombat=false;state.currentStage=1;state.monsters=createCastleMonsters();globalThis.hiddenKeyDraws=[];globalThis.savedHiddenSprite=sprite;sprite=(key,...rest)=>hiddenKeyDraws.push(key);renderScene(0);sprite=savedHiddenSprite');
check(run('!hiddenKeyDraws.includes("golden_key")'),'keyholders reveal no floating key icon before defeat');

run('loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t2_art_garden_b1"));loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t1_mod_1"));loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t2_art_garden_b2"))');
check(run('state.storyView.paragraph.parentNode===$("qaCustomArea")'),'returning to cloze after another template remounts the full paragraph');
run('state.inCombat=true;loadQuestion(null)');
check(run('!$("tierSelect").disabled'),'unavailable-content screen keeps the bank selector usable');
run('state.currentStage=1;state.inCombat=true;state.activeMonster={name:"Beast",hp:5,maxHp:5};globalThis.poseSprite=sprite;globalThis.poseDraws=[];sprite=(key,...rest)=>poseDraws.push(key);ASSETS.furry_attack={};motion.actor="furry";motion.progress=0.1;motion.kind="base";renderScene(0)');
check(run('poseDraws.includes("furry_attack")'),'kitty switches to action pose during charge before dash begins');
run('poseDraws.length=0;ASSETS.fluffy_attack={};motion.actor="fluffy";motion.kind="heal";renderScene(0)');
check(run('poseDraws.includes("fluffy_attack")'),'Fluffy uses casting pose during a stationary heal');
run('poseDraws.length=0;state.currentStage=3;ASSETS.dark_wizard_cast={};motion.actor="enemy";renderScene(0)');
check(run('poseDraws.includes("dark_wizard_cast")'),'wizard uses dedicated casting pose');
run('sprite=poseSprite;motion.actor=null;delete ASSETS.furry_attack;delete ASSETS.fluffy_attack;delete ASSETS.dark_wizard_cast');
console.log('Monster patrol coverage (two simulated minutes):',JSON.stringify(movement.map(m=>({width:Math.round(m.width),height:Math.round(m.height)}))));


for(const question of Object.values(bank).flat()){
 sandbox.question=question;
 check(run("questionBehavior(question).input!=='TEXT_KEYBOARD'"),'tap-only declared contract: '+question.identity.item_id);
}
check(fs.readFileSync(new URL('src/shell.html',root),'utf8').includes('max-width:1122px'),'layout is 85 percent of previous 1320px maximum');
check(run("WORLD_CONFIG.rendering.battle.party.every(p=>p.y>=450)&&WORLD_CONFIG.rendering.battle.enemies.shadow_beast.y>=500"),'battle actors use ground-level foot anchors');


// Objective: Verify the requested readable choreography, actor spotlight, new sprites and summon mechanics.
// Expected output: phases, render order, frames and single-hit damage match the motion contract.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-MOTION
check(run('battlePose("active",2).y>battlePose("active",1).y&&battlePose("active",2).x<battlePose("active",0).x'),'Fuzzy is below Fluffy and behind Furry');
check(run('WORLD_CONFIG.player.followerSpacing===80&&WORLD_CONFIG.rendering.exploration.kitty.width>88'),'map party is larger and spread farther apart');
check(run('createCastleMonsters().filter(m=>m.species==="shadow_centipede").length===3'),'three centipedes join the map monster mix without changing encounter count');
run('state.inCombat=true;state.activeChest=null;state.reviewQueue=null;state.currentStage=1;globalThis.timingDelay=delay;globalThis.phases=[];delay=async ms=>phases.push({ms,phase:motion.phase,dark:chargeSpotlightActive()})');
await run('animateAction("furry","vfx_slash",battleTarget("enemy"))');
check(run('phases.map(p=>p.ms).join(",")==="300,800,350,400,350,300"'),'small anticipation delay, visible charge and slower impact/recovery');
check(run('phases.filter(p=>p.dark).length===1&&phases.find(p=>p.dark).phase==="charge"'),'darkness is exclusive to charge-up');
run('delay=timingDelay;globalThis.drawLog=[];globalThis.keepSprite=sprite;globalThis.keepFill=ctx.fillRect;sprite=(key,x,y,w,h,options={})=>drawLog.push({actor:options.actor,key});ctx.fillRect=(x,y,w,h)=>{if(w===1280&&h===680)drawLog.push({overlay:true})};motion.actor="fluffy";motion.phase="charge";motion.progress=0.3;renderScene(0)');
check(run('(()=>{const dark=drawLog.findIndex(d=>d.overlay),hero=drawLog.findIndex(d=>d.actor==="fluffy");return dark>=0&&hero>dark&&drawLog.filter(d=>d.actor==="fluffy").length===1&&drawLog.findIndex(d=>d.actor==="enemy")<dark})()'),'only the acting kitty is painted over the dark layer');
run('drawLog.length=0;motion.actor="daddy";renderScene(0)');
check(run('drawLog.findIndex(d=>d.actor==="daddy")>drawLog.findIndex(d=>d.overlay)'),'Daddy also appears above his charge-up spotlight');
run('drawLog.length=0;motion.actor="enemy";motion.phase="travel";renderScene(0)');
check(run('!drawLog.some(d=>d.overlay)'),'overlay is removed as attack travel begins');
run('sprite=keepSprite;ctx.fillRect=keepFill;motion.actor=null;motion.phase=null;globalThis.enemyDrawing=sprite;globalThis.centipedeFrames=[];sprite=(key,x,y,w,h,options)=>centipedeFrames.push({key,source:options.source,flipX:options.flipX});ASSETS.shadow_centipede_walk={};ASSETS.shadow_centipede_attack={};motion.actor="enemy";motion.phase="charge";drawBattleEnemy("shadow_centipede",{x:1000,y:590},battlePose("enemy"),{actor:"enemy",aboveSpotlight:true});motion.phase="impact";drawBattleEnemy("shadow_centipede",{x:500,y:590},battlePose("enemy"),{actor:"enemy",aboveSpotlight:true});motion.phase="travel";drawBattleEnemy("shadow_centipede",{x:700,y:590},battlePose("enemy"),{actor:"enemy",aboveSpotlight:true})');
check(run('centipedeFrames[0].key==="shadow_centipede_attack"&&centipedeFrames[0].source.x===384&&centipedeFrames[1].source.x===768&&centipedeFrames[2].key==="shadow_centipede_walk"'),'centipede uses actual charge, strike and walking frames');
run('sprite=enemyDrawing;motion.actor=null;motion.phase=null;globalThis.keepAnimate=animateAction;globalThis.summonActions=[];animateAction=async (...args)=>summonActions.push(args);state.activeMonster={id:"dark_wizard",hp:20,maxHp:20};state.battleTurn=1;state.party.forEach(k=>{k.hp=7;k.shield=0});state.activeKittyIdx=0;Math.random=()=>0.5');
await run('executeEnemyTurn()');
check(run('summonActions.map(a=>a[0]).join(",")==="enemy,summon"&&summonActions[0][3]==="cast:summon"'),'wizard casts then a separate centipede attacks');
check(run('state.party[0].hp===6&&!motion.summon'),'random one-damage summon attacks once and then disappears');
run('animateAction=keepAnimate;motion.summon=true;motion.phase="charge";motion.actor="summon";showHome()');
check(run('!motion.summon&&!motion.phase&&!motion.actor'),'navigation clears summon and darkness');


check(run('centipedeFrames.every(frame=>frame.flipX===true)'),'centipede charge/strike/travel face left toward the party');
run('globalThis.shadowOriginal=contactShadow;globalThis.shadowCalls=[];contactShadow=(...args)=>shadowCalls.push(args);motion.actor=null;motion.phase=null;for(const key of ["furry","fluffy","fuzzy","fat_daddy_sit","shadow_beast","shadow_centipede","dark_wizard"])actorSprite(key,{x:300,y:550},200,200)');
check(run('shadowCalls.length===7&&shadowCalls.every(call=>call[1]===550&&call[2]===170)'),'all actor types draw a broader ground shadow at their feet');
run('contactShadow=shadowOriginal;globalThis.facingOriginal=sprite;globalThis.fallbackFacing=null;sprite=(key,x,y,w,h,options)=>{fallbackFacing=options.flipX};delete ASSETS.shadow_centipede_walk;drawBattleEnemy("shadow_centipede",{x:1000,y:590},battlePose("enemy"),{actor:"enemy"})');
check(run('fallbackFacing===true'),'centipede idle fallback also faces left');
run('sprite=facingOriginal');


// Ordered groups bind HP at encounter start; standalone fights never pull in a cloze midway.
await run('enterStage(1);state.tiers=[2];state.monsters[0].questionGroup="grp_t2_prep_park";startCombatWithMonster(state.monsters[0])');
check(run('state.activeMonster.maxHp===8&&state.activeQuestion.identity.item_id==="t2_prep_park_b1"&&state.encounterMode==="GROUP"'),'beach starts at eight HP and blank one');
check(run('state.storyView.slots.size===1&&$("qaPromptBanner").textContent.includes("1 of 8")'),'only one ranked blank is presented at a time');
await run('enterStage(1);state.tiers=[1];state.monsters[0].questionGroup="grp_t1_mod_1";startCombatWithMonster(state.monsters[0])');
check(run('state.activeMonster.hp===10&&state.encounterMode==="SINGLE"'),'standalone question monster starts with ten HP');
check(run('Array.from({length:100},()=>nextQuestion()).every(q=>questionBehavior(q).sequence.mode==="STANDALONE")'),'a standalone fight cannot switch into an ordered story');
run('globalThis.fartDelay=delay;globalThis.fartClock=[];delay=async ms=>fartClock.push({ms,phase:motion.phase,gasTint:effects.find(e=>e.tint==="gas")?.tint,gasWidth:effects.find(e=>e.tint==="gas")?.width});motion.phase=null;effects.length=0');
await run('animateDaddyFart()');
check(run('fartClock[0].ms===1000&&fartClock[0].phase===null&&fartClock[1].ms===450&&fartClock[1].phase==="charge"'),'wrong-answer cue waits one second then shakes Daddy');
check(run('fartClock.at(-1).gasTint==="gas"&&fartClock.at(-1).gasWidth===600&&effects.length===0&&!motion.actor'),'shake is followed by double-size green gas and complete effect cleanup');
run('delay=fartDelay');
check(Object.values(bank).flat().every(q=>q.engine_binding.penalty_hook.events.wrong_answer.daddy_fart_vfx),'all wrong combat answers request the visible Daddy cue');


check(Object.values(bank).flat().filter(q=>q.engine_binding.pacing.timer_mode==='COUNTDOWN_BAR').every(q=>q.engine_binding.pacing.duration_seconds>=16),'remaining countdowns doubled, including eight to sixteen seconds');
check(Object.values(bank).flat().filter(q=>q.interaction.answer_format==='WORD_SEQUENCE').every(q=>q.engine_binding.pacing.timer_mode==='UNTIMED'),'all word-tile builders are untimed');
run('enterStage(1);state.inCombat=true;state.activeMonster={hp:10,maxHp:10};state.activeKittyIdx=0;state.party[0].ready=true;state.answerLocked=true;state.clozeEncounter=false;state.phase="QUESTION";updateHud()');
check(run('$("skills").children.length===0'),'moves are hidden while answering the question');
run('globalThis.movePromise=actualChooseHeroMove(state.party[0])');
check(run('state.phase==="CHOOSE_MOVE"&&state.timerDuration===0&&$("skills").children.filter(b=>!b.textContent.startsWith("Potion")).length===5&&!$("skills").children[2].disabled'),'correct answer unlocks an untimed move choice');
run('$("skills").children.find(b=>b.textContent.startsWith("Raining Fire")).onclick()');
check(await sandbox.movePromise,'selecting an unlocked move completes the chooser');
check(run('state.selectedSkill==="special"&&state.phase==="RESOLVING"&&!state.moveResolve'),'the selected move is committed exactly once');
run('globalThis.cancelledMove=actualChooseHeroMove(state.party[0]);showHome()');
check(await sandbox.cancelledMove===false,'leaving during move choice cancels without an attack');
check(run('WORLD_CONFIG.rendering.effects.vfx_ice>WORLD_CONFIG.rendering.battle.party[1].height*2&&Object.entries(WORLD_CONFIG.rendering.effects).every(([key,size])=>["vfx_fireball","vfx_web"].includes(key)||size>=300)'),'Ice Spikes exceed twice Fluffy height and all combat effects are larger');


run('enterStage(1);state.phase="EXPLORE";state.inCombat=false;state.paused=false;state.keys=2;state.essence=7;state.trophy=false;$("inventoryModal").hidden=true;toggleInventory()');
check(run('!$("inventoryModal").hidden&&state.paused&&$("inventoryContents").children[0].children.at(-1).textContent==="Golden Keys: 2"&&$("inventoryContents").children[1].children.at(-1).textContent==="Shadow Essence: 7"'),'inventory shows actual collected items and pauses exploration');
run('toggleInventory()');
check(run('$("inventoryModal").hidden&&!state.paused'),'closing inventory resumes the adventure');


run('enterStage(1);state.tiers=[1];state.monsters[0].questionGroup="grp_t1_mod_1";state.party.forEach(k=>{k.hp=7;k.isFainted=false;k.charged=false});state.streakCount=0;startCombatWithMonster(state.monsters[0]);globalThis.autoChoose=chooseHeroMove;chooseHeroMove=actualChooseHeroMove;globalThis.attackAnimation=animateAction;globalThis.attacksSeen=[];animateAction=async actor=>attacksSeen.push(actor);globalThis.correctPending=submitPlayerAnswer(state.activeQuestion.assessment.target_answer)');
check(run('state.phase==="CHOOSE_MOVE"&&state.activeMonster.hp===10&&attacksSeen.length===0'),'correct submission waits for move selection before any animation or damage');
run('$("skills").children[0].onclick()');
await sandbox.correctPending;
check(run('state.activeMonster.hp===9&&attacksSeen[0]==="furry"'),'clicking the chosen move then animates and damages the monster');
run('chooseHeroMove=autoChoose;animateAction=attackAnimation');


check(run('healthRatio({hp:7,maxHp:8})===0.875&&healthRatio({hp:3,maxHp:7})===3/7&&healthRatio({hp:0,maxHp:0})===0'),'health ratios use exact current/max HP and handle zero');
run('globalThis.hpFill=ctx.fillRect;globalThis.healthWidths=[];ctx.fillRect=(x,y,w,h)=>{if(ctx.fillStyle==="#3f965e")healthWidths.push(w)};state.activeMonster={name:"Centipede",hp:7,maxHp:8};drawActorHealth(state.activeMonster,battlePose("enemy"));ctx.fillRect=hpFill');
check(run('healthWidths[0]===190*7/8'),'7/8 HP fills exactly 87.5 percent of the monster bar');
run('globalThis.healthDraw=drawActorHealth;globalThis.healthNames=[];drawActorHealth=entity=>healthNames.push(entity.name);state.inCombat=true;state.activeChest=null;state.reviewQueue=null;renderActorHealth();drawActorHealth=healthDraw');
check(run('healthNames.length===4'),'all three kitty bars and monster bar are visible in battle');
run('globalThis.displayQuestion=ALL_QUESTIONS.find(q=>q.identity.item_id.includes("_sr_"));globalThis.splitText=questionDisplayParts(displayQuestion);renderQuestionHeading(splitText.instruction,splitText.question)');
check(run('$("qaPromptBanner").children[0].className==="instruction-text"&&$("qaPromptBanner").children[1].className==="question-text"'),'instructions and question use distinct rows/styles');
run('state.storyView=null;loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t2_prep_park_b1"))');
check(run('state.storyView.paragraph.children[0].textContent==="I go to the park "&&state.storyView.slots.size===1'),'story screen shows only the current question sentence');
run('globalThis.starSprite=sprite;globalThis.starDraws=[];sprite=(key,x,y)=>starDraws.push({key,x,y});drawDizzyStars(state.party[0],battlePose("active",0));sprite=starSprite');
check(run('starDraws.length===4&&new Set(starDraws.map(s=>Math.round(s.x)+","+Math.round(s.y))).size===4'),'four illustrated stars occupy distinct orbit positions');
run('state.speechReading=false;state.inCombat=true;state.activeMonster={id:"shadow_beast",hp:10,maxHp:10};state.party[0].hp=7;state.party[0].shield=0;state.activeKittyIdx=0;globalThis.missAnimation=animateAction;animateAction=async()=>{};Math.random=()=>0.08;effects.length=0');
await run('executeEnemyTurn()');
check(run('state.party[0].hp===7&&effects.some(e=>e.text==="MISS!")'),'an eight-percent roll misses under the new ten-percent threshold and shows MISS');
run('Math.random=()=>0.11');
await run('executeEnemyTurn()');
check(run('state.party[0].hp===6'),'an eleven-percent roll hits and removes one HP');
run('animateAction=missAnimation;globalThis.speechDelay=delay;globalThis.speechResolver=null;delay=()=>new Promise(resolve=>speechResolver=resolve);state.currentStage=1;state.inCombat=true;$("speechBubble").hidden=true;globalThis.spoken=showDaddySpeech("Daddy says well done Chloe!");state.timerRemaining=20;state.phase="QUESTION";state.answerLocked=false;updateSimulation(0.5)');
check(run('state.speechReading&&state.timerRemaining===20&&parseFloat($("speechBubble").style.left)<25'),'Daddy speech anchors above him and freezes the question countdown');
run('speechResolver()');await sandbox.spoken;
check(run('!state.speechReading'),'reading hold ends without leaving gameplay frozen');
run('delay=speechDelay;state.clozeEncounter=true;state.inCombat=true;state.activeKittyIdx=1;state.activeMonster={hp:8,maxHp:8};state.party[1].hp=4;state.party[1].ready=true;state.selectedSkill="heal";globalThis.storyAnimation=animateAction;animateAction=async()=>{}');
await run('performHeroAction(state.party[1])');
check(run('state.activeMonster.hp===8&&state.party[1].hp===6'),'base healing restores two party HP without damaging a story enemy');
run('state.phase="CHOOSE_MOVE";state.moveResolve=()=>{};state.party[1].ready=true;updateHud()');
check(run('$("skills").children.filter(b=>!b.textContent.startsWith("Potion")).length===5&&!$("skills").children[2].disabled'),'story encounters retain all three move choices');
run('animateAction=storyAnimation;state.moveResolve=null');


run('globalThis.faintSprite=sprite;globalThis.faintDraws=[];sprite=(key,x,y,w,h,options={})=>faintDraws.push({key,rotate:options.rotate});state.inCombat=true;state.activeChest=null;state.reviewQueue=null;state.currentStage=1;state.party[0].hp=0;state.party[0].isFainted=true;ASSETS.furry_faint={};motion.actor=null;renderScene(0)');
check(run('faintDraws.some(d=>d.key==="furry_faint"&&d.rotate===0)&&faintDraws.filter(d=>d.key==="vfx_star").length===4'),'fainted kitty uses the prone artwork without rotation and has four orbiting stars');
run('healParty(2);faintDraws.length=0;renderScene(0)');
check(run('!state.party[0].isFainted&&!faintDraws.some(d=>d.key==="furry_faint")'),'healing restores the standing pose and removes faint status');
run('sprite=faintSprite');


run('state.storyView=null;loadQuestion(ALL_QUESTIONS.find(q=>q.identity.item_id==="t1_s2_cap_3"));globalThis.captionBanks=$("qaCustomArea").querySelectorAll().filter(n=>n.className==="word-tray")');
check(run('captionBanks.length===3&&captionBanks[0].children.some(n=>n.textContent==="The"&&n.className.includes("capital-word"))'),'three section trays keep the capitalized subject starter clear');
check(run('$("qaCustomArea").querySelectorAll().some(n=>n.textContent==="Check sentence"&&n.className==="primary-action")'),'sentence builder has an unmistakable Submit answer button');
check(run('answerMatches(ALL_QUESTIONS.find(q=>q.identity.item_id==="t1_s2_cap_3"),"The happy children are playing on the slides at a park.")'),'grammatical park-caption alternative is accepted');


// The draw order is back-to-front; follower position assignment stays in logical party order.
run('let layerSeed=118;Math.random=()=>{layerSeed=(1664525*layerSeed+1013904223)>>>0;return layerSeed/4294967296}');
await run('enterStage(4)');
run('state.party.forEach(k=>k.isFainted=false);globalThis.layerActor=actorSprite;globalThis.layerKeys=[];actorSprite=(key)=>layerKeys.push(key);renderScene(0)');
check(run('layerKeys.filter(key=>["fat_daddy","furry","fluffy","fuzzy"].includes(key)).join(",")==="fat_daddy,fuzzy,fluffy,furry"'),'map paints Daddy behind Fuzzy, Fluffy and frontmost Furry');
run('layerKeys.length=0;state.currentStage=1;state.inCombat=true;state.activeMonster={hp:10,maxHp:10};motion.actor=null;motion.phase=null;renderScene(0)');
check(run('layerKeys.filter(key=>key.startsWith("fat_daddy_")||["furry","fluffy","fuzzy"].includes(key)).map(key=>key.startsWith("fat_daddy_")?"daddy":key).join(",")==="daddy,fuzzy,fluffy,furry"'),'battle uses the same party overlap priority');
run('actorSprite=layerActor');


run('globalThis.damageAnimation=animateAction;animateAction=async()=>{};state.inCombat=true;state.clozeEncounter=true;state.activeMonster={hp:8,maxHp:8};state.activeKittyIdx=0;state.party[0].ready=true;state.party[0].charged=false;state.selectedSkill="special"');
await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===6'),'advertised two-HP special deals two damage in a story encounter');
run('state.activeMonster.hp=8;state.activeKittyIdx=2;state.party[2].ready=true;state.party[2].charged=true;state.selectedSkill="elemental"');
await run('performHeroAction(state.party[2])');
check(run('state.activeMonster.hp===6&&!state.party[2].charged'),'charged lightning also doubles story damage and consumes its charge');
run('animateAction=damageAnimation');

// Combat specification acceptance: earned specials, explicit squad choice and exact damage.
run('globalThis.acceptanceAnimation=animateAction;animateAction=async()=>{};state.currentStage=1;state.inCombat=true;state.clozeEncounter=true;state.party.forEach(k=>{k.hp=7;k.isFainted=false;k.ready=false;k.charged=false;k.shield=0});state.activeKittyIdx=0;state.activeMonster={id:"shadow_beast",hp:20,maxHp:20};state.selectedSkill="base"');
await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===19&&state.party[0].ready'),'one normal correct attack earns a stored special');
run('state.selectedSkill="special"');await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===17&&!state.party[0].ready'),'special removes exactly two HP and consumes readiness');
await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===16&&state.party[0].ready'),'unearned special selection falls back to one-HP normal and re-earns readiness');
run('state.synergyReady=true;state.streakCount=5;state.selectedSkill="synergy"');
await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===11&&state.party[0].ready&&!state.synergyReady&&state.streakCount===0'),'optional squad attack deals five and preserves the stored individual special');
run('state.activeKittyIdx=1;state.party[1].hp=2;state.party[1].ready=true;state.selectedSkill="heal"');
await run('performHeroAction(state.party[1])');
check(run('state.activeMonster.hp===11&&state.party[1].hp===4&&!state.party[1].ready'),'Fluffy heal adds two HP without enemy damage or immediate rearm');
run('state.party[1].ready=true;state.selectedSkill="shield"');await run('performHeroAction(state.party[1])');
check(run('state.party[1].shield===2&&state.party[1].shieldKind==="ice"&&state.activeMonster.hp===11'),'ice shield is a defense, not mislabeled damage');
run('state.activeKittyIdx=2;state.party[2].ready=true;state.selectedSkill="charge"');await run('performHeroAction(state.party[2])');
check(run('state.party[0].charged&&!state.party[2].charged&&!state.party[2].ready&&state.activeMonster.hp===11'),'Fuzzy charge stores multiplier without damaging enemy');
run('state.selectedSkill="base"');await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===10&&state.party[0].charged&&state.party[0].ready'),'Scratch stays one and preserves the pending elemental multiplier');

// Verify a real animation invokes impact once and owns/cleans up its effects.
run('animateAction=acceptanceAnimation;globalThis.impactDelay=delay;globalThis.impactChecks=[];globalThis.impactCalls=0;delay=async()=>impactChecks.push({phase:motion.phase,calls:impactCalls});effects.length=0');
await run('animateAction("furry","vfx_magic_column",battleTarget("enemy"),"cast:base",()=>impactCalls++)');
check(run('impactCalls===1&&impactChecks.find(p=>p.phase==="charge").calls===0&&impactChecks.find(p=>p.phase==="impact").calls===1&&effects.length===0'),'damage callback occurs exactly once at impact and transient art is removed');
run('delay=impactDelay;effects.push({key:"vfx_ice",life:0.05,max:0.05});state.speechReading=true;updateSimulation(0.1)');
check(run('effects.length===0'),'reading pauses cannot freeze an expired spell on screen');
run('state.speechReading=false;motion.actor="fluffy";motion.kind="cast:base";motion.progress=0.6');
check(run('battlePose("active",1).x+actionOffset("fluffy")===550'),'ranged kitty advances just ahead of the group, not to the enemy');
run('motion.actor="enemy";motion.kind="cast:spell"');
check(run('actionOffset("enemy")===0'),'wizard ranged spell stays at its casting position');
run('motion.actor=null;motion.kind=null;globalThis.statusSprite=sprite;globalThis.statusCalls=[];sprite=(key,x,y,w,h)=>statusCalls.push({key,x,y,w,h});state.party[0].charged=false;state.party[0].shield=2;state.party[0].shieldKind="fire";drawHeroStatuses(state.party[0],battlePose("active",0))');
check(run('statusCalls.length===3&&statusCalls.every(s=>s.x>600&&s.h===390)'),'Fire Wall remains large and on the enemy side');
run('statusCalls.length=0;drawHeroStatuses(state.party[0],battlePose("active",0))');
check(run('statusCalls.length===3'),'unconsumed Fire Wall persists across frames');
run('statusCalls.length=0;state.party[0].shield=0;drawHeroStatuses(state.party[0],battlePose("active",0))');
check(run('statusCalls.length===0'),'consumed Fire Wall disappears');
run('state.party[2].charged=true;statusCalls.length=0;drawHeroStatuses(state.party[2],battlePose("active",2))');
check(run('statusCalls.length===3&&statusCalls.every(s=>s.key==="vfx_lightning")'),'charged Fuzzy is surrounded by lightning');
run('sprite=statusSprite;state.party[2].charged=false;globalThis.rushAnimation=animateAction;animateAction=async(...args)=>{if(args[4])args[4]()};state.party.forEach(k=>{k.shield=0;k.hp=7;k.isFainted=false});state.party[0].shield=2;state.party[0].shieldKind="fire";state.activeKittyIdx=1;state.activeMonster={id:"dark_wizard",hp:20,maxHp:20};state.battleTurn=0;Math.random=()=>0.5');
await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===19&&state.party[1].hp===7&&state.party[0].shield===1'),'wizard rush hits Fire Wall for one reflected damage and uses one block');
run('state.battleTurn=0');await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===18&&state.party[1].hp===7&&state.party[0].shield===0'),'second rush uses the remaining wall block');
run('state.currentStage=2;state.party.forEach(k=>{k.shield=0;k.hp=7});state.activeKittyIdx=0;state.activeMonster={id:"evil_daddy",hp:10,maxHp:20};state.battleTurn=0;Math.random=()=>0.5');
await run('executeEnemyTurn()');
check(run('state.party[0].hp===5&&state.activeMonster.hp===10'),'booger rush deals exactly two HP');
run('state.party[0].hp=7;state.activeMonster.hp=10;state.battleTurn=0;Math.random=()=>0.05;globalThis.tripSpeech=showDaddySpeech;globalThis.tripMessages=[];showDaddySpeech=async text=>tripMessages.push(text)');
await run('executeEnemyTurn()');
check(run('state.party[0].hp===7&&state.activeMonster.hp===11&&tripMessages.some(m=>m.startsWith("Hooray!"))'),'ten-percent booger trip heals Daddy one, spares kitty and celebrates');
run('showDaddySpeech=tripSpeech;animateAction=rushAnimation;state.currentStage=1;state.party.forEach(k=>k.hp=6);state.party[0].hp=2;state.activeKittyIdx=0;Math.random=()=>0.05;effects.length=0');
check(await run('maybeDaddyCarrot(state.party[0])'),'under-three-HP kitty can win the same-turn carrot roll');
check(run('state.party[0].hp===3&&state.party[1].hp===6&&effects.length===0&&!motion.daddyAction'),'carrot heals only its target and clears props/beam effects');
run('state.party[0].hp=2;Math.random=()=>0.11');
check(await run('maybeDaddyCarrot(state.party[0])')===false&&run('state.party[0].hp===2'),'failed carrot roll leaves no queued future heal');
run('state.party[0].hp=0;state.party[0].isFainted=true;Math.random=()=>0.05');
await run('maybeDaddyCarrot(state.party[0])');
check(run('state.party[0].hp===1&&!state.party[0].isFainted'),'carrot can restore a zero-HP kitty before the following question');
run('state.currentStage=2;state.party[0].hp=2');
check(await run('maybeDaddyCarrot(state.party[0])')===false,'cursed Daddy is not duplicated as a friendly carrot helper');
run('paintFeedback("Wrong","incorrect")');check(run('$("feedback").className==="feedback feedback-incorrect"'),'wrong-answer explanation has red role');
run('paintFeedback("Right","correct")');check(run('$("feedback").className==="feedback feedback-correct"'),'correct answer has green role');
run('paintFeedback("Turn missed","miss")');check(run('$("feedback").className==="feedback feedback-miss"'),'turn miss has yellow role');
run('let hallSeed=294;Math.random=()=>{hallSeed=(1664525*hallSeed+1013904223)>>>0;return hallSeed/4294967296}');await run('enterStage(4)');
check(run('state.maze.halls.length===6&&state.maze.chests.filter(c=>c.hallId).length===6'),'six broad halls contain half of the existing chests');
check(run('state.maze.halls.every(h=>{for(let r=h.minR;r<=h.maxR;r++)for(let c=h.minC;c<=h.maxC;c++)if(state.maze.grid[r][c]!==0)return false;return true})'),'every hall has an open seven-by-five floor');
check(run('state.maze.futureSlots.length===30&&state.maze.futureSlots.filter(s=>s.enabled).length===3&&state.maze.futureSlots.every(s=>(!s.enabled||s.kind==="healing_fountain")&&walkable(s.x,s.y))&&state.monsters.length===21'),'fountains are active while trap and switch slots remain reserved');


run('state.currentStage=1;state.inCombat=true;state.activeMonster={hp:20,maxHp:20};state.activeKittyIdx=0;state.party[0].ready=false;state.selectedSkill="elemental";globalThis.rangeAnimation=animateAction;globalThis.rangeKinds=[];animateAction=async(...args)=>{rangeKinds.push(args[3]);if(args[4])args[4]()};effects.length=0');
await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===19&&state.party[0].ready&&rangeKinds[0]==="cast:elemental"'),'unearned normal Fire Ball casts at range for one HP and earns a special');
run('state.selectedSkill="base"');await run('performHeroAction(state.party[0])');
check(run('rangeKinds[1]==="scratch"&&state.activeMonster.hp===18'),'Scratch uses the close-range animation for one HP');
run('state.selectedSkill="special"');await run('performHeroAction(state.party[0])');
check(run('rangeKinds[2]==="cast:special"&&state.activeMonster.hp===16&&!state.party[0].ready'),'Raining Fire remains ranged and consumes its earned two-HP attack');
check(run('effects.filter(e=>e.damage).map(e=>e.text).join(",")==="−1 HP,−1 HP,−2 HP"'),'floating damage numbers match exact actual HP loss');
run('animateAction=rangeAnimation');


run('globalThis.powerSprite=sprite;globalThis.powerDraws=[];sprite=(key)=>powerDraws.push(key);ASSETS.furry_power={};ASSETS.furry_attack={};state.inCombat=true;state.currentStage=1;state.activeChest=null;state.reviewQueue=null;state.activeMonster={hp:10,maxHp:10};state.party[0].isFainted=false;motion.actor="furry";motion.phase="charge";motion.kind="cast:elemental";motion.progress=0.3;renderScene(0)');
check(run('powerDraws.includes("furry_power")'),'ranged magic uses the new all-fours power pose');
run('powerDraws.length=0;motion.kind="scratch";renderScene(0)');
check(run('powerDraws.includes("furry_attack")&&!powerDraws.includes("furry_power")'),'Scratch keeps the existing close-range attack pose');
run('sprite=powerSprite;delete ASSETS.furry_power;delete ASSETS.furry_attack;motion.actor=null;motion.phase=null');
const mazeDesigns=JSON.parse(fs.readFileSync(new URL('src/maze-monsters.json',root),'utf8'));
check(mazeDesigns.enabled&&mazeDesigns.monsters.length===10&&mazeDesigns.monsters.every(monster=>monster.enabled),'all eight maze monster species are enabled');

// Maze activation and actual encounter HP are independent of the selected question metadata.
run('state.tiers=[1,2,3];let rosterSeed=317;Math.random=()=>{rosterSeed=(1664525*rosterSeed+1013904223)>>>0;return rosterSeed/4294967296}');await run('enterStage(4)');
check(run('state.monsters.length===21&&new Set(state.monsters.map(m=>m.species)).size===12'),'maze spawns twenty-one enemies including solo shadow mirrors');
check(run('state.monsters.every(m=>walkable(m.x,m.y)&&(["shadow_furry","shadow_fluffy","shadow_fuzzy"].includes(m.species)?m.hp===12:m.hp>=13&&m.hp<=18))'),'monsters start on floor: kitty shadows have twelve HP, other profiles retain thirteen to eighteen');
check(run('!state.maze.fog[Math.floor(state.monsters[0].y/80)][Math.floor(state.monsters[0].x/80)]'),'an early monster is already visible within initial explored terrain');
check(run('state.maze.chests.length===18&&new Set(questionPool().map(q=>q.identity.tier)).size===3'),'eighteen chests and all three practice tiers are active');
run('globalThis.strongMonster=state.monsters.find(m=>m.species==="shadow_bull");startCombatWithMonster(strongMonster)');
check(run('state.activeMonster.hp===18&&state.activeMonster.maxHp===18'),'strong maze enemy retains eighteen HP instead of a question-owned one/ten-HP value');
await run('enterStage(4)');
check(run('(()=>{for(let tick=0;tick<1000;tick++)for(const m of state.monsters){updateMazeMonsterAI(m,1/60);if(!walkable(m.x,m.y))return false;}return true})()'),'maze patrols never cross walls over a thousand steps');

// Both elemental walls share the same physical hit; ranged attacks bypass them.
run('globalThis.wallsAnimation=animateAction;animateAction=async(...args)=>{if(args[4])args[4]()};state.currentStage=1;state.inCombat=true;state.party.forEach(k=>{k.hp=7;k.shield=0;k.charged=false;k.spirits=[]});state.party[0].shield=1;state.party[0].shieldKind="fire";state.party[1].shield=2;state.party[1].shieldKind="ice";state.activeKittyIdx=2;state.activeMonster={id:"shadow_beast",hp:20,maxHp:20};state.battleTurn=0;Math.random=()=>0.5');
await run('executeEnemyTurn()');
check(run('state.party[0].shield===0&&state.party[1].shield===1&&state.party[2].hp===7&&state.activeMonster.hp===19'),'one shared melee hit consumes both walls and reflects one HP');
await run('executeEnemyTurn()');
check(run('state.party[1].shield===0&&state.party[2].hp===7&&state.activeMonster.hp===19'),'remaining ice block stops the next melee hit without extra reflection');
run('state.currentStage=4;state.party[0].shield=1;state.party[1].shield=2;state.activeMonster={id:"maze_spider",species:"shadow_spider",hp:16,maxHp:16,attackMode:"ranged",attackDamage:1,effectKey:"vfx_web"}');
await run('executeEnemyTurn()');
check(run('state.party[0].shield===1&&state.party[1].shield===2&&state.party[2].hp===5'),'spider web bypasses both physical walls without consuming their charges');

// Cage suppresses an entire action, including a wizard heal.
run('state.currentStage=3;state.activeMonster={id:"dark_wizard",hp:9,maxHp:20,skipCounter:true};state.battleTurn=0');
await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===9&&!state.activeMonster.barrierUsed&&!state.activeMonster.skipCounter'),'lightning cage suppresses healing and the enemy attack together');
run('globalThis.cageSprite=sprite;globalThis.cageDraws=[];sprite=(key)=>cageDraws.push(key);state.activeMonster.skipCounter=true;drawLightningCage(state.activeMonster,battlePose("enemy"));sprite=cageSprite');
check(run('cageDraws.length===4&&cageDraws.every(key=>key==="vfx_lightning")'),'cage has exactly four lightning columns');

// Targeted support never charges Fuzzy himself.
run('globalThis.autoPower=choosePowerTarget;choosePowerTarget=async()=>state.party[1];state.currentStage=1;state.activeKittyIdx=2;state.party.forEach(k=>{k.spirits=[];k.charged=false;k.hp=1;k.isFainted=false});state.party[2].ready=true;state.selectedSkill="charge";state.activeMonster={hp:20,maxHp:20}');
await run('performHeroAction(state.party[2])');
check(run('state.party[1].charged&&!state.party[2].charged&&!state.party[2].ready'),'Fuzzy grants the selected ally the multiplier and spends its special');
run('state.activeKittyIdx=1;state.party[1].ready=true;state.selectedSkill="heal"');
await run('performHeroAction(state.party[1])');
check(run('state.party.every(k=>k.hp===5)&&!state.party[1].charged'),'charged Fluffy heals four HP and consumes the buff');
run('choosePowerTarget=autoPower;animateAction=wallsAnimation;state.party.forEach(k=>{k.charged=false;k.isFainted=false});globalThis.targetChoice=actualPowerTarget()');
check(run('state.phase==="CHOOSE_TARGET"&&$("skills").children.length===2'),'target chooser offers exactly Furry and Fluffy');
run('$("skills").children[0].onclick()');
check((await sandbox.targetChoice).id==='furry','ally selection resolves to the chosen kitty');

// Real generated projectiles and double-heal portals are used in live animation phases.
run('globalThis.elementDelay=delay;globalThis.elementFrames=[];delay=async()=>elementFrames.push(effects.map(e=>({...e})));effects.length=0;state.activeKittyIdx=0;state.party.forEach(k=>{k.spirits=[];syncSpiritHealth(k);})');
await run('animateAction("furry","vfx_fireball",battleTarget("enemy"),"cast:elemental")');
check(run('elementFrames.some(f=>f.filter(e=>e.key==="vfx_fireball"&&e.from).length===1)&&!elementFrames.some(f=>f.some(e=>e.key==="vfx_magic_column"))'),'Fire Ball uses the generated ball rather than a firewall column');
run('elementFrames.length=0');await run('animateAction("furry","vfx_fireball",battleTarget("enemy"),"cast:special")');
check(run('elementFrames.some(f=>f.filter(e=>e.key==="vfx_fireball"&&e.from?.y<0&&e.rotation===Math.PI/2).length===5)'),'Raining Fire launches five smaller fireballs from above');
run('elementFrames.length=0;motion.doubleHeal=true');
await run('animateAction("fluffy","vfx_heal",battleTarget("active"),"cast:heal")');
check(run('elementFrames.some(f=>f.filter(e=>e.key==="vfx_heal"&&e.spin&&e.width===480).length===2)'),'doubled heal has two large spinning portals');
run('delay=elementDelay;motion.actor="fuzzy";motion.kind="thunder_rush";motion.progress=0.7;state.activeKittyIdx=2;state.activeMonster={hp:18,maxHp:18}');
check(run('battlePose("active",2).x+actionOffset("fuzzy")>800'),'Lightning Strike rushes all the way toward the enemy');
run('motion.actor=null;motion.kind=null');

// Chest spirits: three per kitty, real bonuses, duplicate-safe rewards and bounded reload state.
run('state.party.forEach(k=>{k.spirits=[];k.charged=false});state.essence=0;globalThis.spiritChests=[0,3,6,9].map(i=>({id:"reward_"+i}));spiritChests.forEach(grantChestSpirit)');
check(run('spiritCount(state.party[0])===3&&state.essence===15'),'fourth matching spirit converts to essence instead of exceeding three slots');
run('grantChestSpirit(spiritChests[3])');
check(run('spiritCount(state.party[0])===3&&state.essence===15'),'same chest cannot grant its reward twice');
run('globalThis.bonusAnimation=animateAction;animateAction=async(...args)=>{if(args[4])args[4]()};state.activeMonster={hp:18,maxHp:18};state.activeKittyIdx=0;state.selectedSkill="elemental"');
await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===14'),'three spirits raise a normal one-HP attack to four HP');
run('globalThis.oldFireHealTarget=chooseAllyTarget;chooseAllyTarget=async(title,predicate)=>state.party.find(predicate);Math.random=()=>0;state.party[0].ready=true;state.selectedSkill="shield"');await run('performHeroAction(state.party[0])');run('chooseAllyTarget=oldFireHealTarget');
check(run('state.party[0].shield===1&&fireWallDamage(state.party[0])===4'),'Fire Heal bonus wall keeps one block and spirit contact damage');
run('animateAction=bonusAnimation;globalThis.orbitSprite=sprite;globalThis.orbitKeys=[];sprite=key=>orbitKeys.push(key);drawSpiritOrbit(state.party[0],battlePose("active",0),false);drawSpiritOrbit(state.party[0],battlePose("active",0),true);sprite=orbitSprite');
check(run('orbitKeys.length===3&&orbitKeys.every(k=>k==="flame_red")'),'exactly three fire spirits orbit the matching kitty');
run('globalThis.oldSpiritGet=localStorage.getItem;localStorage.getItem=()=>JSON.stringify({furry:99,fluffy:-2,fuzzy:"3"});restoreSpiritLoadout();localStorage.getItem=oldSpiritGet');
check(run('spiritCount(state.party[0])===3&&spiritCount(state.party[1])===0&&spiritCount(state.party[2])===0'),'stored spirit counts are bounded and validated');


run('let visibleSeed=509;Math.random=()=>{visibleSeed=(1664525*visibleSeed+1013904223)>>>0;return visibleSeed/4294967296}');await run('enterStage(4)');
run('state.maze.fog.forEach(row=>row.fill(false));globalThis.monsterActor=actorSprite;globalThis.mapMonsterDraws=[];actorSprite=(key,p,w,h,options={})=>mapMonsterDraws.push({key,options});for(const key of ["hollow","shadow_spider","nightmare_horse","shadow_bull"])ASSETS[key+"_sheet"]={};renderScene(0)');
check(run('["shadow_beast","shadow_centipede","hollow_sheet","shadow_spider_sheet","nightmare_horse_sheet","shadow_bull_sheet"].every(key=>mapMonsterDraws.some(d=>d.key===key))'),'map renderer actually draws every enabled monster design');
run('state.inCombat=true;state.activeMonster=state.monsters.find(m=>m.species==="shadow_bull");mapMonsterDraws.length=0;renderScene(0)');
check(run('mapMonsterDraws.some(d=>d.key==="shadow_bull_sheet"&&d.options.actor==="enemy")'),'bull encounter uses its own artwork rather than the generic shadow beast');
run('state.activeMonster=state.monsters.find(m=>m.species==="shadow_spider");motion.actor="enemy";motion.phase="impact";motion.kind="cast:spell";mapMonsterDraws.length=0;renderScene(0)');
check(run('mapMonsterDraws.some(d=>d.key==="shadow_spider_sheet"&&d.options.source.x===1536)'),'ranged spider attack uses its mouth-web frame');
run('actorSprite=monsterActor;motion.actor=null;motion.phase=null');

// Objective: Verify exact subject/term isolation across bank, UI and generated chest consumers.
// Expected output: scoped pools, cache invalidation and no cross-term fallback, including empty selections.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-FOCUS
run("state.inCombat=false;state.currentStage=1;state.tiers=[1,2,3];state.subjects=null;state.term='term-1';setupStudyFocus()");
check(run("questionPool().length>0"),'Term 1 retains English questions');
check(run("matchesStudyFocus({identity:{subject:'science',term:'term-1'}})"),'all subjects includes future subjects');
run("state.subjects=['english']");
check(!run("matchesStudyFocus({identity:{subject:'maths',term:'term-1'}})"),'individual subject excludes maths');
run("state.subjects=['english','maths']");
check(run("matchesStudyFocus({identity:{subject:'maths',term:'term-1'}})"),'multiple subject selection includes maths');
run("state.term='term-2'");
check(run('questionPool().length===0'),'Term 2 never falls back to Term 1');
check(!run("matchesStudyFocus({identity:{subject:'english',term:null}})"),'unassigned does not overlap Term 2');
check(run("chestQuestion({id:'scope-math',biomeIndex:0,puzzleType:'P2_MATH_PROBLEM',mathQuestion:'2 + 2?',mathAnswer:'4'})===null"),'Term 2 excludes generated Term 1 maths');
run("state.term='term-1';state.subjects=['maths']");
check(run('questionPool().length>0&&questionPool().every(q=>q.identity.subject==="maths")'),'maths-only bank now includes verified past-paper tasks');
check(run("chestQuestion({id:'scope-math',biomeIndex:0,puzzleType:'P2_MATH_PROBLEM',mathQuestion:'2 + 2?',mathAnswer:'4'}).identity.subject==='maths'"),'generated maths classified separately');
run("state.subjects=['english']");
check(run("chestQuestion({id:'scope-filtered',biomeIndex:0,puzzleType:'P2_MATH_PROBLEM',mathQuestion:'2 + 2?',mathAnswer:'4'}).identity.subject==='english'"),'excluded chest subject uses matching curriculum, never maths');
run("state.subjects=[]");
check(run('questionPool().length===0'),'empty subject selection produces empty bank');
check(run("chestQuestion({id:'scope-empty',biomeIndex:0,puzzleType:'CURRICULUM_QUESTION'})===null"),'empty chest scope has no unrelated fallback');
run("state.subjects=null;state.term='term-1';state.questionQueue=[ALL_QUESTIONS[0]];state.maze={chests:[{question:ALL_QUESTIONS[0]}]};studyFocusChanged()");
check(run('state.questionQueue.length===0&&!state.maze.chests[0].question'),'focus clears queued questions and cached chest content');
run("state.inCombat=true;state.phase='QUESTION'");
check(!run('studyFocusEditable()'),'active encounters lock focus');
run("state.phase='NO_CONTENT';updateStudyFocusControls()");
check(run('studyFocusEditable()')&&!nodes.get('termSelect').disabled,'empty encounter permits changing focus');
run("state.inCombat=false;state.phase='EXPLORE';state.subjects=null;state.term='term-1'");

// Objective: Verify shared Home tier state and durable all-scope mistakes clearing.
// Expected output: maze keeps chosen tier and clear persists an empty history without affecting questions.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HOME
run("state.inCombat=false;bindControls();$('tierSelect').value='2';$('tierSelect').onchange()");
check(run('state.tiers.length===1&&state.tiers[0]===2'),'home tier selector updates the shared bank');
await run('enterStage(4)');
check(run('state.tiers.length===1&&state.tiers[0]===2'),'maze preserves chosen tier');
check(run('questionPool().every(q=>q.identity.tier===2)'),'maze tier pool respects home choice');
run("state.inCombat=false;$('tierSelect').value='all';$('tierSelect').onchange()");
check(run('state.tiers.length===3'),'all tiers remains selectable');
run("globalThis.savedMistakesValue=null;localStorage.setItem=(key,value)=>{if(key==='ninja-kitties-mistakes-v2')savedMistakesValue=value;};state.mistakesRegistry=[{question:ALL_QUESTIONS[0]},{question:{identity:{item_id:'hidden',subject:'maths',term:'term-2'}}}];state.reviewQueue=null;state.subjects=['english'];state.term='term-1';clearAllMistakes()");
check(run("state.mistakesRegistry.length===0&&savedMistakesValue==='[]'"),'clear deletes visible and hidden mistakes from saved history');
check(nodes.get('startReview').disabled&&nodes.get('clearMistakes').disabled,'empty history disables review and clear');
run("state.mistakesRegistry=[{question:ALL_QUESTIONS[0]}];state.reviewQueue=[ALL_QUESTIONS[0]];clearAllMistakes()");
check(run('state.mistakesRegistry.length===1'),'active review cannot reintroduce cleared mistakes');
run("state.reviewQueue=null;clearAllMistakes();localStorage.getItem=key=>key==='ninja-kitties-mistakes-v2'?savedMistakesValue:null;restoreMistakes()");
check(run('state.mistakesRegistry.length===0'),'empty history stays empty after restore');

// Objective: Verify elemental squad artwork, choreography, single impact and cleanup.
// Expected output: fire/ice/lightning together, unchanged five damage, no slash and no lingering effects.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-SQUAD
run("state.currentStage=1;state.inCombat=true;state.activeKittyIdx=0;state.activeMonster={id:'shadow_beast',hp:20,maxHp:20};state.party.forEach(k=>{k.hp=7;k.spirits=[];k.isFainted=false;k.ready=true;});state.selectedSkill='synergy';state.synergyReady=true;state.streakCount=5;effects.length=0;globalThis.squadOldDelay=delay;globalThis.squadFrames=[];delay=async()=>{squadFrames.push({phase:motion.phase,keys:effects.map(e=>e.key),hp:state.activeMonster.hp});}");
await run('performHeroAction(state.party[0])');
check(run("squadFrames.some(f=>f.phase==='travel'&&['vfx_fireball','vfx_ice','vfx_lightning'].every(key=>f.keys.includes(key)))"),'squad travel combines all three elements');
check(run("squadFrames.some(f=>f.phase==='impact'&&['vfx_fireball','vfx_ice','vfx_lightning'].every(key=>f.keys.includes(key)))"),'squad impact shows fire ice and lightning together');
check(run("!squadFrames.some(f=>f.keys.includes('vfx_slash'))"),'squad does not use scratch artwork');
check(run("squadFrames.filter(f=>f.phase==='travel').every(f=>f.hp===20)&&state.activeMonster.hp===15"),'squad applies exactly five damage at impact');
check(run("!effects.some(e=>['vfx_fireball','vfx_ice','vfx_lightning'].includes(e.key))&&motion.actor===null"),'elemental squad effects and actor clean up');
check(run('!state.synergyReady&&state.streakCount===0&&state.party[0].ready'),'unlock consumed and individual special preserved');
run("delay=squadOldDelay;motion.actor='squad';motion.kind='cast:synergy';motion.timeline={...WORLD_CONFIG.animation};motion.progress=(motion.timeline.anticipationMs+motion.timeline.chargeMs+motion.timeline.travelMs)/actionDuration();motion.phase='impact'");
check(run("battlePose('active',0).x+actionOffset('furry')===550&&battlePose('active',1).x+actionOffset('fluffy')===550"),'fire and ice cast ahead of party');
check(run("battlePose('active',2).x+actionOffset('fuzzy')>800"),'Fuzzy rushes to enemy for elemental squad strike');
run('motion.actor=null;motion.phase=null;motion.kind=null;motion.timeline=null');

// Objective: Verify spirit HP lifecycle, fixed Scratch and foreground four-bolt cage.
// Expected output: additive equipment HP without stacking, accurate elemental damage, exactly four foreground bolts.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-STATS
run("state.party.forEach(k=>{k.spirits=[];k.baseMaxHp=7;k.maxHp=7;k.hp=4;k.charged=false});globalThis.hpChest={id:'health_0'};grantChestSpirit(hpChest)");
check(run('state.party[0].maxHp===8&&state.party[0].hp===5'),'one new spirit adds one current and maximum HP');
run('grantChestSpirit(hpChest);syncSpiritHealth(state.party[0]);syncSpiritHealth(state.party[0])');
check(run('state.party[0].maxHp===8&&state.party[0].hp===5'),'duplicate grant and recalculation never stack HP');
run("grantChestSpirit({id:'health_3'});grantChestSpirit({id:'health_6'});grantChestSpirit({id:'health_9'})");
check(run('state.party[0].maxHp===10&&state.party[0].hp===7'),'three spirit cap also caps health bonus');
check(run("heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.base)===1"),'three spirits never increase Scratch');
check(run("heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.elemental)===4"),'three spirits add three elemental damage');
run("state.party[0].charged=true");
check(run("heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.base)===1&&heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.elemental)===8"),'magic multiplier applies only to elemental attacks');
check(run("skillOptions(state.party[0]).find(o=>o[0]==='base')[1].includes('1 HP')&&skillOptions(state.party[0]).find(o=>o[0]==='elemental')[1].includes('8 HP')"),'move labels match applied damage');
run("localStorage.getItem=key=>key==='ninja-kitties-spirits-v1'?JSON.stringify({furry:3,fluffy:2,fuzzy:1}):null;state.party.forEach(k=>{k.spirits=[];k.baseMaxHp=7;k.maxHp=7;k.hp=7});restoreSpiritLoadout();restoreSpiritLoadout()");
check(run("state.party.map(k=>k.maxHp).join(',')==='10,9,8'&&state.party.every(k=>k.hp===k.maxHp)"),'legacy spirit save restores HP once across repeat restores');
run("globalThis.cageSprite=sprite;globalThis.cageDraws=[];sprite=(key,x,y,w,h)=>cageDraws.push({key,x,y,w,h});drawLightningCage({skipCounter:true},battlePose('enemy'))");
check(run("cageDraws.length===4&&new Set(cageDraws.map(d=>d.x)).size===4&&cageDraws.every(d=>d.key==='vfx_lightning'&&d.x<battlePose('enemy').x)"),'cage has four separate strikes on player-facing side');
check(run('new Set(cageDraws.map(d=>d.y)).size===1'),'four cage strikes form one foreground row');
run("effects.length=0;impactSpellArt('fuzzy','vfx_lightning',battleTarget('enemy'),'cast:cage',1)");
check(run('effects.length===0'),'persistent cage owns all four bolts without a fifth impact strike');
run('cageDraws.length=0;drawLightningCage({skipCounter:false},battlePose("enemy"));sprite=cageSprite');
check(run('cageDraws.length===0'),'consumed cage has no lingering bolts');

// Objective: Verify picture questions hide source captions and real ×2 support yields four Raining Fire damage.
// Expected output: neutral prompt/guide, explicit missing-art error and separate +1 Daddy counter-healing.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-CAPTION-DAMAGE
for(const q of Object.values(bank).flat().filter(q=>q.presentation.layout_template==='SCENE_CAPTION_BUILDER')){
  sandbox.captionFixture=q;
  check(run("questionDisplayParts(captionFixture).question==='What is happening in the picture?'"),'picture prompt never repeats authored caption: '+q.identity.item_id);
}
run("state.currentStage=2;state.inCombat=true;state.reviewQueue=null;state.activeChest=null;state.activeMonster={id:'evil_daddy',hp:20,maxHp:20};state.speechReading=false;loadQuestion(ALL_QUESTIONS.find(q=>q.presentation.layout_template==='SCENE_CAPTION_BUILDER'))");
check(run("$('qaPromptBanner').children.map(n=>n.textContent).join(' ').includes('What is happening in the picture?')"),'rendered picture heading uses neutral question');
check(run("!$('qaCustomArea').children.some(n=>n.className==='builder-guide'&&n.textContent.includes('Start with'))"),'picture guide does not give answer starter');
run("globalThis.missingCaption=ALL_QUESTIONS.find(q=>q.presentation.layout_template==='SCENE_CAPTION_BUILDER');globalThis.captionImage=ASSETS[missingCaption.presentation.media.asset_key];delete ASSETS[missingCaption.presentation.media.asset_key];loadQuestion(missingCaption)");
check(run("state.phase==='NO_CONTENT'&&!$('qaCustomArea').children.some(n=>n.className==='scene-description')"),'missing picture reports error rather than exposing sentence');
run("ASSETS[missingCaption.presentation.media.asset_key]=captionImage;state.party.forEach(k=>{k.spirits=[];k.hp=7;k.maxHp=7;k.ready=true;k.charged=false;k.shield=0;k.isFainted=false});state.activeKittyIdx=2;state.selectedSkill='charge';state.sceneToken++;choosePowerTarget=actualPowerTarget;globalThis.targetedCharge=performHeroAction(state.party[2])");
run("$('skills').children.find(n=>n.textContent.startsWith('Furry')).onclick()");
await run('targetedCharge');
check(run('state.party[0].charged&&!state.party[1].charged'),'actual target picker charges Furry only');
run("state.activeKittyIdx=0;state.selectedSkill='special';state.activeMonster={id:'evil_daddy',hp:20,maxHp:20};state.battleTurn=0;effects.length=0");
check(run("skillOptions(state.party[0]).find(o=>o[0]==='special')[1].includes('4 HP')"),'Raining Fire label says four with ×2 and no spirits');
await run('performHeroAction(state.party[0])');
check(run("state.activeMonster.hp===16&&!state.party[0].charged&&state.heroActionNote==='Raining Fire ×2: 4 damage.'"),'real supported Raining Fire removes four and reports it');
run("globalThis.healTripSpeech=showDaddySpeech;globalThis.healTripWords=[];showDaddySpeech=async text=>healTripWords.push(text);Math.random=()=>0");
await run('executeEnemyTurn()');
check(run("state.activeMonster.hp===17&&healTripWords.some(text=>text.includes('healed +1 HP'))"),'Daddy healing one explains net three without losing ×2 damage');
run('showDaddySpeech=healTripSpeech');

// Objective: Verify child-level revised data, complete reading passages and guided caption acceptance.
// Expected output: plural-subject grammar stays correct; optional adjectives/order variants accepted; section taps submit one natural sentence.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ENGLISH
for(const q of Object.values(bank).flat().filter(q=>q.identity.subject==='english'&&[2,3].includes(q.identity.tier))){
  sandbox.reviewedEnglish=q;
  check(!/\b(technician|profession|laparoscopic|hieroglyphic|titration|ornithologist|catamaran|credentials|rehabilitation|gourmet|manuscript|enthusiastic)\b/i.test(JSON.stringify([q.assessment,q.presentation.context])),'adult-context vocabulary removed: '+q.identity.item_id);
  check(run('answerMatches(reviewedEnglish,reviewedEnglish.assessment.target_answer)'),'reviewed target accepted: '+q.identity.item_id);
}
check(run("answerMatches(ALL_QUESTIONS.find(q=>q.identity.item_id==='t2_s2_cap_3'),'The students are playing on the swings in the playground.')"),'picture answer does not require excited');
check(run("answerMatches(ALL_QUESTIONS.find(q=>q.identity.item_id==='t2_s2_cap_3'),'The excited students are playing on the swings in the playground.')"),'optional excited adjective is still accepted');
check(run("answerMatches(ALL_QUESTIONS.find(q=>q.identity.item_id==='t2_s2_cap_1'),'Dad and Sally are making a fruit salad in the dining room.')"),'reversed paired names are accepted');
check(run("!answerMatches(ALL_QUESTIONS.find(q=>q.identity.item_id==='t2_s2_cap_3'),'The students is playing on the swings in the playground.')"),'wrong verb agreement is still rejected');
check(run("ALL_QUESTIONS.find(q=>q.identity.item_id==='t2_sp_1').assessment.target_answer==='play'&&ALL_QUESTIONS.find(q=>q.identity.item_id==='t3_sp_1').assessment.target_answer==='play'"),'paired subjects use plural verb across tiers');
run("state.currentStage=2;state.inCombat=true;state.reviewQueue=null;state.activeChest=null;state.speechReading=false;state.activeMonster={id:'evil_daddy',hp:20,maxHp:20};globalThis.sectionQuestion=ALL_QUESTIONS.find(q=>q.identity.item_id==='t2_s2_cap_3');loadQuestion(sectionQuestion);globalThis.sectionSubmit=submitPlayerAnswer;globalThis.sectionSubmissions=[];submitPlayerAnswer=value=>sectionSubmissions.push(value);globalThis.sectionCards=$('qaCustomArea').children.find(n=>n.className==='caption-section-grid').children;globalThis.checkSections=$('qaCustomArea').children.find(n=>n.className==='answer-actions').children[0];checkSections.onclick()");
check(run('sectionSubmissions.length===0'),'empty caption parts cannot submit');
for(const [index,phrase] of ['The students','are playing on the swings','in the playground.'].entries()){
  sandbox.sectionIndex=index;sandbox.sectionPhrase=phrase;
  run("sectionPhrase.split(' ').forEach(word=>sectionCards[sectionIndex].children.find(n=>n.className==='word-tray').children.find(n=>n.textContent.split(' ×')[0]===word&&!n.disabled).onclick())");
}
run('checkSections.onclick()');
check(run("sectionSubmissions.length===1&&answerMatches(sectionQuestion,sectionSubmissions[0])"),'tap-only section assembly submits adjective-free correct sentence');
run('submitPlayerAnswer=sectionSubmit');

// Objective: Verify restored Black Hole, all six random summons and turn-consuming 30% low-HP self-healing.
// Expected output: two-damage magic bypasses walls, species attacks respect walls, heal rolls have exact bounds and scene cancellation.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-WIZARD
run("state.currentStage=3;state.inCombat=true;state.activeKittyIdx=0;state.party.forEach(k=>{k.hp=7;k.maxHp=7;k.isFainted=false;k.shield=0;});state.party[0].shield=1;state.party[0].shieldKind='fire';state.party[1].shield=2;state.party[1].shieldKind='ice';state.activeMonster={id:'dark_wizard',hp:20,maxHp:20};state.battleTurn=2;Math.random=()=>0.9;effects.length=0;globalThis.wizardDelay=delay;globalThis.wizardSpellFrames=[];delay=async()=>wizardSpellFrames.push({phase:motion.phase,keys:effects.map(e=>e.key)})");
await run('executeEnemyTurn()');
check(run('state.party[0].hp===5&&state.party[0].shield===1&&state.party[1].shield===2'),'Black Hole deals two and bypasses physical walls');
check(run("wizardSpellFrames.some(f=>f.phase==='impact'&&f.keys.includes('vfx_black_hole'))"),'Black Hole uses its own illustrated vortex');
check(run("!effects.some(e=>e.key==='vfx_black_hole')"),'Black Hole art is removed after its impact');
run("delay=wizardDelay;globalThis.wizardAnimate=animateAction;globalThis.wizardAnimations=[];animateAction=async(...args)=>{wizardAnimations.push({actor:args[0],kind:args[3],species:motion.summonedSpecies});if(args[4])args[4]();};globalThis.summonedKinds=[]");
for(let i=0;i<10;i++){
  sandbox.summonFraction=(i+0.5)/10;
  run("state.party.forEach(k=>{k.hp=7;k.isFainted=false;k.shield=0;});state.party[0].shield=1;state.party[0].shieldKind='fire';state.party[1].shield=2;state.party[1].shieldKind='ice';state.activeMonster={id:'dark_wizard',hp:20,maxHp:20};state.battleTurn=1;globalThis.summonRng=0;Math.random=()=>summonRng++===0?summonFraction:0.9;wizardAnimations.length=0");
  await run('executeEnemyTurn()');
  const species=run("wizardAnimations.find(a=>a.actor==='summon').species");const profile=world.maze.monsterProfiles[species];
  check(species===Object.keys(world.maze.monsterProfiles)[i],'random summon selects roster member '+i);
  if(run("wizardAnimations.find(a=>a.actor==='summon').kind==='rush'"))check(run('state.party[0].hp===7&&state.party[0].shield===0&&state.party[1].shield===1&&state.activeMonster.hp===20'),'melee summon hits both walls without reflecting onto wizard: '+species);
  else check(run('state.party[0].hp')===7-profile.attacks.find(a=>a.attack==='ranged').damage&&run('state.party[0].shield===1&&state.party[1].shield===2'),'ranged summon bypasses walls with its profile damage: '+species);
  check(run('!motion.summon&&motion.summonedSpecies===null'),'temporary summoned species cleared: '+species);
}
run("animateAction=wizardAnimate;state.party.forEach(k=>{k.hp=6;k.shield=0});state.activeMonster={id:'dark_wizard',hp:9,maxHp:20};state.battleTurn=0;Math.random=()=>0.299999");
await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===12&&state.party.every(k=>k.hp===6)'),'29.9999% roll heals boss by three instead of attacking or healing allies');
run("state.activeMonster.hp=9;state.battleTurn=0;Math.random=()=>0.3");await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===9&&state.party[0].hp===5'),'exact 30% boundary fails healing roll and continues the attack');
run("state.activeMonster.hp=10;state.battleTurn=0;globalThis.healBoundaryRngCalls=0;Math.random=()=>{healBoundaryRngCalls++;return 0.2;}");await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===10&&healBoundaryRngCalls===1'),'ten HP never rolls healing; only normal miss roll occurs');
run("state.activeMonster.hp=3;state.battleTurn=0;Math.random=()=>0.1");await run('executeEnemyTurn()');await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===9'),'eligible healing can repeat on later turns without a one-time barrier flag');
run("state.activeMonster.hp=9;state.activeMonster.skipCounter=true;globalThis.cageRngCalls=0;Math.random=()=>{cageRngCalls++;return 0;}");await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===9&&cageRngCalls===0'),'Lightning Cage suppresses healing before any random roll');
run("state.activeMonster.hp=9;state.battleTurn=0;Math.random=()=>0;globalThis.healCancelDelay=delay;delay=async()=>{state.sceneToken++;}");await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===9'),'scene cancellation before heal impact prevents late restoration');
run("delay=healCancelDelay;state.inCombat=false;motion.actor=null;motion.phase=null;motion.kind='cast:summoned';motion.actor='summon'");
check(run("actionOffset('summon')===0"),'ranged summons cast from their own position');
run('motion.actor=null;motion.phase=null;motion.kind=null');

// Objective: Verify two-cell geometry, preserved walls and real movement past a monster in the other lane.
// Expected output: no one-cell pinch points, both corridor orientations, closed boundary and a successful sidestep without combat.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-MAZE-LANES
for(let sample=0;sample<12;sample++){
  run('state.maze=generateMaze(100,60)');const maze=run('state.maze'),g=maze.grid;
  let pinches=0,horizontal=0,vertical=0;
  for(let r=1;r<maze.rows-1;r++)for(let c=1;c<maze.cols-1;c++)if(g[r][c]===0){
    const inSquare=[[-1,-1],[-1,0],[0,-1],[0,0]].some(([dx,dy])=>[[0,0],[1,0],[0,1],[1,1]].every(([x,y])=>g[r+dy+y]?.[c+dx+x]===0));if(!inSquare)pinches++;
    if(g[r-1][c]===1&&g[r+1][c]===0&&g[r+2]?.[c]===1)horizontal++;
    if(g[r][c-1]===1&&g[r][c+1]===0&&g[r][c+2]===1)vertical++;
  }
  check(pinches===0,'every floor cell has an adjacent complete two-by-two floor block');
  check(horizontal>0&&vertical>0,'two-lane corridors exist horizontally and vertically');
  check(g[0].every(v=>v===1)&&g[maze.rows-1].every(v=>v===1)&&g.every(row=>row[0]===1&&row[maze.cols-1]===1),'maze boundary remains closed');
  check(g.flat().filter(v=>v===1).length>maze.cols*maze.rows/4,'widening preserves walls instead of merging the whole maze');
}
run("state.currentStage=4;state.inCombat=false;state.paused=false;state.speechReading=false;state.phase='EXPLORE';heldArrows.clear();globalThis.dodgeLane=null;for(let r=2;r<state.maze.rows-3&&!dodgeLane;r++)for(let c=2;c<state.maze.cols-6&&!dodgeLane;c++){if([0,1].every(dy=>[0,1,2,3,4].every(dx=>state.maze.grid[r+dy][c+dx]===0))&&state.maze.grid[r-1][c+2]===1&&state.maze.grid[r+2][c+2]===1)dodgeLane={c,r};}");
check(run('!!dodgeLane'),'find a straight two-lane corridor for movement regression');
run("globalThis.dodgeAI=updateMazeMonsterAI;updateMazeMonsterAI=()=>{};state.monsters=[{id:'lane_monster',species:'shadow_beast',alive:true,x:(dodgeLane.c+2.5)*80,y:(dodgeLane.r+0.5)*80}];state.player={x:(dodgeLane.c+0.5)*80,y:(dodgeLane.r+1.5)*80,targetX:(dodgeLane.c+4.5)*80,targetY:(dodgeLane.r+1.5)*80};state.trail=null;for(let frame=0;frame<180;frame++)updatePhysics(1/60)");
check(run('!state.inCombat&&Math.abs(state.player.x-state.player.targetX)<1'),'player passes monster in neighboring lane without entering encounter radius');
run('updateMazeMonsterAI=dodgeAI');

// Objective: Audit move labels and actual damage/heal/defense across all spirit and ×2 combinations, plus both monster attack types and picture zoom.
// Expected output: exact arithmetic, fixed wall counts, two/one monster damage, longer Ice Spikes and a safely paused image dialog.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ATTACK-AUDIT
run("globalThis.auditAnimation=animateAction;animateAction=async(...args)=>{if(args[4])args[4]();};state.currentStage=1;state.inCombat=true;state.activeKittyIdx=0;state.sceneToken++;state.reviewQueue=null;state.activeChest=null;state.party.forEach(k=>{k.hp=7;k.maxHp=7;k.spirits=[];k.charged=false;k.shield=0;k.ready=true;k.isFainted=false});");
for(let heroIndex=0;heroIndex<3;heroIndex++)for(let spirits=0;spirits<=3;spirits++)for(const charged of [false,true]){
 const id=['furry','fluffy','fuzzy'][heroIndex],moves=world.combat.moves[id];
 for(const [skill,move] of Object.entries(moves).filter(([,move])=>move.damage>0)){
  sandbox.auditCase={heroIndex,spirits,charged,skill};
  run("state.activeKittyIdx=auditCase.heroIndex;state.party.forEach(k=>{k.spirits=[];k.charged=false;k.shield=0;});globalThis.auditHero=state.party[auditCase.heroIndex];auditHero.spirits=Array(auditCase.spirits).fill('matching');auditHero.charged=auditCase.charged;auditHero.ready=true;state.selectedSkill=auditCase.skill;state.activeMonster={id:'shadow_beast',hp:100,maxHp:100};");
  const expected=skill==='base'?1:(move.damage+spirits)*(charged?2:1);
  check(run('skillOptions(auditHero).find(option=>option[0]===auditCase.skill)[1]').includes(expected+' HP'),'move label matches damage: '+id+'/'+skill+'/'+spirits+'/'+charged);
  await run('performHeroAction(auditHero)');
  check(run('state.activeMonster.hp')===100-expected,'actual move damage: '+id+'/'+skill+'/'+spirits+'/'+charged);
  check(run('auditHero.charged')===(charged&&skill==='base'),'charge consumed only by elemental attack: '+id+'/'+skill);
 }
}
for(let spirits=0;spirits<=3;spirits++)for(const charged of [false,true]){
 sandbox.healAudit={spirits,charged};run("state.activeKittyIdx=1;state.party.forEach(k=>{k.hp=1;k.maxHp=20;k.isFainted=false;k.spirits=[];k.charged=false;});state.party[1].spirits=Array(healAudit.spirits).fill('ice');state.party[1].charged=healAudit.charged;state.party[1].ready=true;state.selectedSkill='heal';state.activeMonster={hp:100,maxHp:100};");
 await run('performHeroAction(state.party[1])');
 const heal=(2+Math.floor(spirits/2))*(charged?2:1);
 check(run('state.party.every(k=>k.hp==='+JSON.stringify(1+heal)+')&&state.activeMonster.hp===100&&!state.party[1].charged'),'healing per kitty follows slower spirit scaling then ×2');
}
run('globalThis.oldWallAuditTarget=chooseAllyTarget;chooseAllyTarget=async(title,predicate)=>state.party.find(predicate)');
for(const heroIndex of [0,1])for(let spirits=0;spirits<=3;spirits++){
 sandbox.wallAudit={heroIndex,spirits};run("state.currentStage=4;state.activeKittyIdx=wallAudit.heroIndex;state.party.forEach(k=>{k.hp=7;k.maxHp=7;k.spirits=[];k.shield=0;k.charged=false;k.ready=true});state.party[wallAudit.heroIndex].spirits=Array(wallAudit.spirits).fill('matching');state.selectedSkill='shield';state.activeMonster={id:'audit_roach',species:'shadow_beast',hp:100,maxHp:100};state.battleTurn=0;");
 run('Math.random=()=>0');await run('performHeroAction(state.party[wallAudit.heroIndex])');
 check(run('state.party[wallAudit.heroIndex].shield')===(heroIndex===0?1:2),'spirits never increase wall block counts');
 const contact=heroIndex===0?1+spirits:spirits;
 for(let block=0;block<(heroIndex===0?1:2);block++){
  run("globalThis.contactRng=0;Math.random=()=>contactRng++===0?0.25:0.9");await run('executeEnemyTurn()');
  check(run('state.activeMonster.hp')===100-contact*(block+1)&&run('state.party[wallAudit.heroIndex].hp===7'),'wall contact damage and block reduction match equipped spirits');
 }
 check(run('state.party[wallAudit.heroIndex].shield===0'),'wall expires after fixed block count');
}
run('chooseAllyTarget=oldWallAuditTarget');
for(const [species,profile] of Object.entries(world.maze.monsterProfiles).filter(([,profile])=>!profile.mirrorHero))for(const mode of [...new Set(profile.attacks.map(a=>a.attack))]){
 sandbox.monsterAudit={species,mode};run("state.currentStage=4;state.activeKittyIdx=0;state.party.forEach(k=>{k.hp=7;k.shield=0;k.spirits=[];k.isFainted=false});state.activeMonster={id:'audit_monster',species:monsterAudit.species,hp:20,maxHp:20};state.battleTurn=0;globalThis.modeRng=0;Math.random=()=>modeRng++===0?(monsterAudit.mode==='melee'?0.25:0.75):0.9;");
 await run('executeEnemyTurn()');
 check(run('state.activeMonster.attackMode')===mode&&run('state.party[0].hp')===7-profile.attacks.find(a=>a.attack===mode).damage,'each species does two melee or one ranged: '+species+'/'+mode);
}
run("animateAction=auditAnimation;globalThis.spikeDelay=delay;globalThis.spikeTimes=[];delay=async ms=>spikeTimes.push({phase:motion.phase,ms});");
await run("animateAction('fluffy','vfx_ice',battleTarget('enemy'),'cast:elemental')");
check(run('spikeTimes.find(t=>t.phase==="impact").ms===WORLD_CONFIG.animation.impactMs+1000'),'Ice Spikes impact lasts exactly one extra second');
run("delay=spikeDelay;state.currentStage=2;state.inCombat=true;state.activeMonster={id:'evil_daddy',hp:20,maxHp:20};state.reviewQueue=null;state.activeChest=null;state.speechReading=false;state.paused=false;loadQuestion(ALL_QUESTIONS.find(q=>q.presentation.layout_template==='SCENE_CAPTION_BUILDER'));globalThis.zoomQuestionId=state.activeQuestion.identity.item_id;globalThis.zoomButton=$('qaCustomArea').children.find(n=>n.className==='picture-zoom-button');zoomButton.onclick()");
check(run("!$('pictureModal').hidden&&state.paused&&$('enlargedPicture').src.length>0"),'picture tap opens larger art and pauses gameplay');
run("$('closePicture').onclick()");
check(run("$('pictureModal').hidden&&!state.paused&&state.activeQuestion.identity.item_id===zoomQuestionId"),'cross-close restores the same question and pause state');
run("state.paused=true;openPictureZoom('adapter-image');closePictureZoom()");
check(run('state.paused'),'closing picture preserves a pre-existing pause');
run("state.paused=false;openPictureZoom('adapter-image');showHome()");
check(run("$('pictureModal').hidden&&state.phase==='HOME'"),'returning home clears image overlay');

// Shared-hit audit: each wall consumes one block; their equipped contact damage adds on that same hit.
run("state.currentStage=4;state.inCombat=true;state.activeKittyIdx=0;state.party.forEach(k=>{k.hp=7;k.maxHp=7;k.spirits=[];k.shield=0;k.isFainted=false});state.party[0].spirits=['fire','fire','fire'];state.party[0].shield=1;state.party[0].shieldKind='fire';state.party[1].spirits=['ice','ice','ice'];state.party[1].shield=2;state.party[1].shieldKind='ice';state.activeMonster={id:'audit_bull',species:'shadow_bull',hp:30,maxHp:30};state.battleTurn=0;globalThis.sharedHitRng=0;Math.random=()=>sharedHitRng++===0?0.25:0.9;globalThis.sharedHitAnimation=animateAction;animateAction=async(...args)=>{if(args[4])args[4]()};");
await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===23&&state.party[0].shield===0&&state.party[1].shield===1&&state.party[0].hp===7'),'both walls block the same melee hit for four fire plus three ice damage');
run('sharedHitRng=0');await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===20&&state.party[1].shield===0&&state.party[0].hp===7'),'remaining Ice Wall block deals three then expires');
run('animateAction=sharedHitAnimation');

// Objective: Validate the expanded bank's lineage and source-scoped GS naming while preserving tap-only grading.
// Expected output: real Tier 1 parents, subject/term isolation, accepted targets and no invented-parent guide extensions.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-REVAMP
const parallels=Object.values(bank).flat().filter(q=>q.identity.item_id.startsWith('t2p_'));
check(parallels.length===135,'135 permitted Tier 2 parallels after school-fact exclusion');
check(parallels.filter(q=>q.identity.subject==='english').length===76&&parallels.filter(q=>q.identity.subject==='humanities').length===36&&parallels.filter(q=>q.identity.subject==='science').length===23,'new questions cover all three currently seeded subjects');
for(const q of parallels){
 const parent=Object.values(bank).flat().find(p=>p.identity.item_id===q.identity.parent_tier1_ref);
 check(parent?.identity.tier===1&&parent.identity.subject===q.identity.subject&&parent.identity.term===q.identity.term,'actual same-subject/term Tier 1 parent: '+q.identity.item_id);
 sandbox.parallelFixture=q;
 check(run('answerMatches(parallelFixture,parallelFixture.assessment.target_answer)&&wrongChoices(parallelFixture).length===3'),'new target and distractor grading: '+q.identity.item_id);
 check(!['TEXT_INPUT','KEYBOARD'].includes(q.interaction.input_mechanism),'new item remains tap-only: '+q.identity.item_id);
}
check(bank.tier2.filter(q=>q.identity.provenance.source_basis==='STUDY_GUIDE_EXTENSION').length===10&&bank.tier2.filter(q=>q.identity.provenance.source_basis==='STUDY_GUIDE_EXTENSION').every(q=>q.identity.parent_tier1_ref===null&&q.identity.provenance.review_reference),'ten Science guide extensions retain their existing lineage; Humanities extensions are source-rebound or held');
check(bank.tier2.find(q=>q.identity.item_id==='t2_hum_national_anthem_composers_1').assessment.target_answer.includes('Tien Han'),'source-specific Tien Han spelling retained');
check(bank.tier1.find(q=>q.identity.item_id==='t1_gs_a4_tiananmen_emblem').assessment.target_answer==='Tiananmen','national-emblem building name corrected');

// Objective: Verify shared progression, durable identity credit, migration and allocation-driven combat.
// Expected output: exact thresholds, bounded points, idempotent HP and matching displayed/applied powers.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-PROGRESSION
run("state.practice=false;globalThis.progressSaved=null;localStorage.getItem=key=>key==='ninja-kitties-progression-v1'?progressSaved:null;localStorage.setItem=(key,value)=>{if(key==='ninja-kitties-progression-v1')progressSaved=value};state.reviewQueue=null;state.activeChest=null;state.currentStage=1;state.inCombat=false;state.party.forEach(h=>{h.spirits=[];h.baseMaxHp=7;h.maxHp=7;h.hp=7;});restoreProgression()");
check(run('partyLevel()===1&&state.party.every(h=>h.maxHp===7)&&heroStat(state.party[0],"magic")===0'),'legacy save begins at level one without losing spirit ownership');
for(let n=1;n<=70;n++){
 run(`awardMonsterProgress({id:'progress_${n}'})`);
 const expected=1+[10,25,45,70].filter(v=>n>=v).length;
 check(run(`partyLevel()===${expected}&&state.party.every(h=>h.maxHp===${6+expected})`),'shared threshold and max HP at '+n);
}
check(run('state.progression.defeats.length===70&&partyLevel()===5'),'campaign reaches level five exactly at seventy');
run("awardMonsterProgress({id:'extra'});awardMonsterProgress({id:'progress_1'});state.progression.defeats.pop();awardMonsterProgress({id:'temp',temporary:true});state.reviewQueue=[];awardMonsterProgress({id:'review'});state.reviewQueue=null");
check(run('state.progression.defeats.length===69'),'cap, repeats, summons and review do not award XP');
run("awardMonsterProgress({id:'progress_70'});allocateStat(state.party[0],'magic');allocateStat(state.party[0],'magic');allocateStat(state.party[0],'strength');allocateStat(state.party[0],'strength');allocateStat(state.party[0],'speed')");
check(run('heroStat(state.party[0],"magic")===2&&heroStat(state.party[0],"strength")===2&&heroStat(state.party[0],"speed")===0'),'exactly four spendable points per level-five kitty');
check(run('heroStat(state.party[1],"magic")===0'),'each kitty owns a separate stat allocation');
run("state.inCombat=true;allocateStat(state.party[1],'magic');state.inCombat=false");
check(run('heroStat(state.party[1],"magic")===0'),'allocation locked during combat');
run("state.party[0].spirits=['fire','fire'];syncSpiritHealth(state.party[0]);state.party[0].hp=5;saveProgression();restoreProgression();restoreProgression()");
check(run('state.party[0].maxHp===13&&state.party[0].hp===5&&heroStat(state.party[0],"magic")===2'),'reload preserves allocated stats and does not stack HP or heal wounded cats');
check(run('heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.base)===3&&heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.special)===6'),'balanced Scratch and heavy use independent stat schools');
run('state.party[0].charged=true');
check(run('heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.special)===12&&heroAttackDamage(state.party[0],WORLD_CONFIG.combat.moves.furry.base)===3'),'charge doubles entire elemental power but excludes Scratch');
run("state.progression.stats.fluffy={strength:0,magic:4,speed:0};state.party[1].spirits=['ice','ice','ice'];state.party[1].charged=true;state.progression.stats.fuzzy={strength:0,magic:0,speed:4}");
check(run('heroHealPower(state.party[1])===8&&heroDodgeChance(state.party[2])===.18'),'capped heal ×2 and speed dodge match proposed limits');
run("state.party.forEach(h=>{state.progression.stats[h.id]={strength:0,magic:4,speed:0};h.spirits=Array(3).fill('matching');h.charged=true;});renderCharacters()");
check(run('groupAttackDamage()===12&&state.party.every(h=>h.charged)'),'maximum group total twelve preserves individual ×2');
check(run('fireWallDamage(state.party[0])===4&&iceWallDamage(state.party[1])===3'),'Magic does not inflate wall contact damage');
check(nodes.get('characterContents').querySelectorAll().some(node=>node.textContent.includes('Maximum level')),'character sheet renders actual capped progression');
run("state.progression.stats.fluffy={strength:0,magic:0,speed:0};state.characterDraft={fluffy:{strength:0,magic:0,speed:0}};previewCharacterStat(state.party[1],'magic')");
check(run('heroStat(state.party[1],"magic")===0&&state.characterDraft.fluffy.magic===1'),'preview does not spend a point');
run('applyCharacterStats(state.party[1])');
check(run('heroStat(state.party[1],"magic")===1'),'explicit Apply commits the preview');
run("state.inCombat=true;state.activeKittyIdx=0;state.activeMonster={hp:100,maxHp:100};state.selectedSkill='special';state.party[0].ready=true;state.party[0].charged=true;state.party[0].spirits=Array(3).fill('fire')");
await run('performHeroAction(state.party[0])');
check(run('state.activeMonster.hp===82&&!state.party[0].charged'),'maximum charged Raining Fire applies eighteen once, not additive or duplicated');
check(run('skillOptions(state.party[0]).some(([key,label])=>key==="special"&&label.includes("9 HP"))'),'post-charge label returns to nine attack power');
run('state.inCombat=false');
run("progressSaved=JSON.stringify({defeats:Array(100).fill('1:duplicate'),stats:{furry:{strength:999,magic:999,speed:-5}}});restoreProgression()");
check(run('state.progression.defeats.length===1&&partyLevel()===1&&heroStat(state.party[0],"strength")===0'),'malformed excessive allocations and duplicate IDs cannot manufacture levels');
run("progressSaved='{broken';restoreProgression()");
check(run('partyLevel()===1&&state.party.every(h=>heroStat(h,"magic")===0)'),'corrupt storage safely restores defaults');

// Objective: Verify new generated sheets use real source dimensions, idle/attack frames and preserved old XP IDs.
// Expected output: no whole-sheet rendering or hard-coded 512 crop for the new 543×724 frames.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-SHADOW-CREATIONS
run("globalThis.creationActor=actorSprite;globalThis.creationDraws=[];actorSprite=(key,p,w,h,options)=>creationDraws.push({key,options});state.currentStage=4;motion.actor='enemy';");
for(const species of ['living_spellbook','shadow_marionette']){
 sandbox.creationSpecies=species;
 const asset=manifest.assets.find(a=>a.key===species+'_sheet');
 check(asset.sprite_sheet.frame_width*4===asset.width&&asset.sprite_sheet.frame_height===asset.height,'new sprite source matches actual PNG grid: '+species);
 run("ASSETS[creationSpecies+'_sheet']={};motion.phase='charge';drawMazeMonster({species:creationSpecies},{x:900,y:500},{width:300,height:300},{actor:'enemy'});motion.phase='impact';drawMazeMonster({species:creationSpecies},{x:900,y:500},{width:300,height:300},{actor:'enemy'});");
 check(run("creationDraws.slice(-2).every((d,i)=>d.key===creationSpecies+'_sheet'&&d.options.source.x===(i+2)*543&&d.options.source.width===543&&d.options.source.height===724)"),'windup and strike use real frame rectangles: '+species);
 run("elapsed=0;drawMazeMonster({species:creationSpecies},{x:800,y:400,walkAnimation:{direction:'right'}},{width:125,height:150},{walking:true});");
 check(run('creationDraws.at(-1).options.source.x===0&&creationDraws.at(-1).options.flipX'),'map idle frame mirrors toward rightward travel: '+species);
 run("elapsed=.4;drawMazeMonster({species:creationSpecies},{x:800,y:400,walkAnimation:{direction:'left'}},{width:125,height:150},{walking:true});");
 check(run('creationDraws.at(-1).options.source.x===543&&!creationDraws.at(-1).options.flipX'),'second idle frame faces left on map: '+species);
}
run("actorSprite=creationActor;state.inCombat=false;motion.actor=null;state.maze=generateMaze(100,60);state.monsters=createMazeMonsters(state.maze)");
check(run("state.monsters.length===21&&state.monsters.filter(m=>m.species==='living_spellbook').length===2&&state.monsters.filter(m=>m.species==='shadow_marionette').length===2"),'two of each new monster join halls without removing existing encounters');
check(run("state.monsters.slice(0,13).every((m,i)=>m.id==='maze_'+m.species+'_'+i)&&state.monsters.slice(13,17).every(m=>['living_spellbook','shadow_marionette'].includes(m.species))"),'original thirteen encounter IDs retain their order for saved XP deduplication');
run("state.activeMonster={effectTint:'shadow_magic'};effects.length=0;motion.summonedAttack={effect:'vfx_slash',tint:'shadow_magic'};globalThis.creationTravel=travelSpellArt('summon','cast:summoned',{x:200,y:400},.4);globalThis.creationImpact=impactSpellArt('enemy','vfx_puff',{x:200,y:400},'cast:spell',.4)");
check(run("creationTravel.every(e=>e.tint==='shadow_magic')&&creationImpact.every(e=>e.tint==='shadow_magic')"),'new ranged magic/string effects preserve purple styling in travel and impact');

// Objective: Exercise new combat rules, grouped campaign topology and durable loot end to end in the adapter.
// Expected output: deterministic budgets, safe reload, no duplicate grants and independent damage delivery/schools.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
run("globalThis.campaignStorage=new Map();localStorage.getItem=key=>campaignStorage.get(key)||null;localStorage.setItem=(key,value)=>campaignStorage.set(key,value);state.practice=false;state.campaignMode=false;state.campaignMapId=null;state.encounterEnemies=null;state.inCombat=false;state.party.forEach(h=>{h.hp=7;h.maxHp=7;h.baseMaxHp=7;h.spirits=[];h.ready=false;h.charged=false;h.fireArmour=0;h.skipTurns=0;h.magicSeal=0;h.webImmunity=0;h.sealImmunity=0;h.isFainted=false;});restoreProgression();restoreCampaign();");
for(let index=0;index<3;index++){
 sandbox.mapCase=index;
 for(let seed=1;seed<=5;seed++){
  sandbox.mapSeed=seed;run("globalThis.fullMapSeed=mapSeed;Math.random=()=>{fullMapSeed=(1664525*fullMapSeed+1013904223)>>>0;return fullMapSeed/4294967296;};configureCampaignMap(CAMPAIGN_MAPS[mapCase]);state.maze=generateMaze(CAMPAIGN_MAPS[mapCase].cols,CAMPAIGN_MAPS[mapCase].rows);state.monsters=createCampaignMonsters(state.maze,CAMPAIGN_MAPS[mapCase]);");
  const maze=run('state.maze'),monsters=run('state.monsters'),seen=new Set(['1,1']),q=[[1,1]];
  for(let at=0;at<q.length;at++){const[c,r]=q[at];for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dx,nr=r+dy,key=nc+','+nr;if(maze.grid[nr]?.[nc]===0&&!seen.has(key)){seen.add(key);q.push([nc,nr]);}}}
  check(seen.size===maze.grid.flat().filter(v=>v===0).length,'all campaign floor cells connected: map '+index+' seed '+seed);
  check(monsters.length===[12,24,36][index]&&monsters.every(m=>seen.has(Math.floor(m.x/80)+','+Math.floor(m.y/80))),'reachable permanent monsters match level budget: '+index+'/'+seed);
  const groups=Object.groupBy(monsters,m=>m.groupId);
  check(Object.values(groups).every(group=>group.reduce((sum,m)=>sum+m.hp,0)===(group[0].species.startsWith('shadow_')&&['shadow_furry','shadow_fluffy','shadow_fuzzy'].includes(group[0].species)?12:[10,25,40][index])),'group HP conserved: '+index+'/'+seed);
  check(maze.chests.length===12&&maze.chests.every(c=>seen.has(Math.floor(c.x/80)+','+Math.floor(c.y/80))),'twelve reachable larger chests per campaign map');
 }
}
run("state.encounterEnemies=null;state.activeMonster={hp:20,maxHp:20};globalThis.resistFixture={hp:20,resistances:{fire:.5},fireArmour:2};globalThis.resistResult=resolveDamage(resistFixture,9,'fire');");
check(run('resistFixture.hp===18&&resistFixture.fireArmour===0&&resistResult.absorbed===2'),'resistance then HP armour: nine -> four -> two');
run("globalThis.immuneFixture={hp:10,resistances:{ice:0}};globalThis.immuneResult=resolveDamage(immuneFixture,99,'ice');");
check(run('immuneFixture.hp===10&&immuneResult.immune'),'explicit immunity causes zero rather than minimum one');
run("state.party[0].magicSeal=0;state.party[0].sealImmunity=0;sealMagic(state.party[0]);");
check(run('!magicMoveAllowed(state.party[0],WORLD_CONFIG.combat.moves.furry.elemental)&&magicMoveAllowed(state.party[0],WORLD_CONFIG.combat.moves.furry.base)'),'seal blocks spells but permits Scratch');
run('finishKittyOpportunity(state.party[0])');
check(run('state.party[0].magicSeal===0&&!sealMagic(state.party[0])'),'seal served only on owner opportunity and immunity prevents instant relock');
run('finishKittyOpportunity(state.party[0])');check(run('sealMagic(state.party[0])'),'seal may apply after immunity opportunity');
run('state.party[0].magicSeal=0');
run("Math.random=()=>0.05;globalThis.hogFixture={species:'hog_warrior',hp:10};globalThis.hogResult=resolveDamage(hogFixture,1,'physical');");
check(run('hogFixture.hp===10&&hogResult.blocked===1'),'hog block reduces damage to zero without healing');
run("Math.random=()=>0.5;globalThis.hogFixture={species:'hog_warrior',hp:10};resolveDamage(hogFixture,4,'physical');");check(run('hogFixture.hp===6'),'hog armour does not always block');
// Test reward thresholds, exact-once receipt and authoritative restart ownership.
for(const [fraction,type]of [[.199999,'spirit'],[.2,'potion'],[.699999,'potion'],[.7,'essence']]){
 sandbox.lootFraction=fraction;run("Math.random=()=>lootFraction;globalThis.lootChest={id:'loot_0'};globalThis.lootText=grantChestReward(lootChest);globalThis.lootCount=state.inventory.potions;globalThis.lootEssence=state.essence;globalThis.lootSpirits=spiritCount(state.party[0]);grantChestReward(lootChest)");
 check(run('lootChest.reward')===type,'loot threshold '+fraction+' yields '+type);
 check(run('state.inventory.potions===lootCount&&state.essence===lootEssence&&spiritCount(state.party[0])===lootSpirits'),'reopening does not duplicate '+type);
}
run("state.campaignMode=false;state.phase='EXPLORE';persistCampaign();globalThis.savedPotions=state.inventory.potions;state.inventory.potions=0;restoreCampaign();");
check(run('state.inventory.potions===savedPotions'),'potion inventory survives authoritative campaign reload');
run("globalThis.fullOldAnimate=animateAction;globalThis.fullOldSpeech=showDaddySpeech;globalThis.fullOldAlly=chooseAllyTarget;globalThis.fullOldEnemy=chooseEnemyTarget;animateAction=async(...args)=>{if(args[4])args[4]();};showDaddySpeech=async()=>{};chooseAllyTarget=async()=>state.party[1];chooseEnemyTarget=async()=>true;state.currentStage=1;state.inCombat=true;state.encounterEnemies=null;state.activeKittyIdx=0;state.activeMonster={hp:100,maxHp:100};state.party.forEach(h=>{h.hp=7;h.maxHp=14;h.spirits=[];h.isFainted=false;h.shield=0;h.fireArmour=0;h.magicSeal=0;h.charged=false;h.ready=true;});state.progression.stats.furry={strength:0,magic:2,speed:0};state.party[0].spirits=['fire','fire'];state.party[0].charged=true;state.selectedSkill='armour';");
await run('performHeroAction(state.party[0])');
check(run('state.party[1].fireArmour===6&&state.party[0].charged&&!state.party[0].ready'),'Fire Armour six-point pool, no ×2 consumption and special spent');
run("damageHero(state.party[1],2,'physical');damageHero(state.party[1],3,'shadow');");check(run('state.party[1].hp===4&&state.party[1].fireArmour===0'),'armour absorbs only the first hit; a second attack deals damage');
run("Math.random=()=>.9;state.activeMonster={species:'shadow_beast',hp:100,maxHp:100};state.activeKittyIdx=0;state.party[1].fireArmour=6;");await run('executeEnemyTurn()');
check(run('state.party[1].fireArmour===6'),'armour survives a counter aimed at another kitty');
for(const heroIndex of [1,2]){
 sandbox.powerHero=heroIndex;run("state.activeKittyIdx=powerHero;state.activeMonster={hp:100,maxHp:100};state.party[powerHero].ready=true;state.party[powerHero].spirits=Array(3).fill('matching');state.party[powerHero].charged=false;state.progression.stats[state.party[powerHero].id]={strength:0,magic:4,speed:0};state.selectedSkill='special'");await run('performHeroAction(state.party[powerHero])');
 check(run('state.activeMonster.hp===91'),'new base-two heavy hits for nine at maximum build: '+heroIndex);
}
run("state.party[0].hp=7;state.party[0].skipTurns=0;state.party[0].webImmunity=0;Math.random=()=>.099;damageHero(state.party[0],2,'shadow',true)");
check(run('state.party[0].hp===5&&state.party[0].skipTurns===1'),'positive-damage spider web has ten-percent skip chance');
run("state.party[0].skipTurns=0;state.party[0].fireArmour=3;damageHero(state.party[0],2,'shadow',true)");check(run('state.party[0].hp===5&&!state.party[0].skipTurns'),'fully absorbed web cannot trap');
// Different living enemies get separate actions, while a dead selected target cannot end the encounter.
run("Math.random=()=>.9;state.party.forEach(h=>{h.hp=14;h.maxHp=14;h.isFainted=false;h.shield=0;h.fireArmour=0;});state.encounterEnemies=[{id:'a',species:'shadow_beast',hp:0,maxHp:10},{id:'b',species:'shadow_beast',hp:10,maxHp:10},{id:'c',species:'shadow_beast',hp:10,maxHp:10}];state.activeMonster=state.encounterEnemies[0];state.activeKittyIdx=0;");
check(!run('encounterDefeated()'),'killing one target does not finish a group encounter');await run('executeEnemyTurn()');
check(run('state.party[0].hp===13&&state.party[1].hp===13&&state.party[2].hp===14'),'two living ranged enemies distribute targets and each act once');
// Wizard AOE, cage cancellation and real summons use the same once-only damage pipeline.
for(const [form,damage]of [['shadow',1],['real',3]]){
 sandbox.wizardCase={form,damage};run("state.encounterEnemies=null;state.activeMonster={id:'wizard',wizardForm:wizardCase.form,hp:45,maxHp:45};state.battleTurn=2;state.activeKittyIdx=0;Math.random=()=>.9;state.party.forEach(h=>{h.hp=14;h.maxHp=14;h.isFainted=false;h.shield=0;h.fireArmour=0;});");await run('executeEnemyTurn()');
 check(run('state.party.every(h=>h.hp===14-wizardCase.damage)'),'Black Hole party AOE '+form+' applies once to each kitty');
}
run("state.activeMonster={id:'wizard',wizardForm:'real',hp:45,maxHp:45};state.battleTurn=1;state.party.forEach(h=>h.hp=14);Math.random=()=>.9;");await run('executeEnemyTurn()');
check(run('state.party.every(h=>h.hp===12)'),'three real wizard hog summons target different cats for two damage each');
run("state.activeMonster.skipCounter=true;state.activeMonster.hp=5;state.battleTurn=2;globalThis.cageRolls=0;Math.random=()=>{cageRolls++;return 0;};");await run('executeEnemyTurn()');
check(run('cageRolls===0&&state.activeMonster.hp===5'),'cage cancels whole wizard action before summon/heal/dodge rolls');
run("state.activeMonster.skipCounter=false;state.battleTurn=0;Math.random=()=>.2999;state.party.forEach(h=>h.hp=10);");await run('executeEnemyTurn()');
check(run('state.activeMonster.hp===8&&state.party.every(h=>h.hp===10)'),'real wizard low-HP healing consumes its entire phase');
run('animateAction=fullOldAnimate;showDaddySpeech=fullOldSpeech;chooseAllyTarget=fullOldAlly;chooseEnemyTarget=fullOldEnemy;state.campaignMode=false;state.campaignMapId=null;state.encounterEnemies=null;Object.assign(WORLD_CONFIG.maze,JSON.parse(JSON.stringify(ORIGINAL_MAZE_RULES)))');

// Objective: Verify actual campaign routing, independent saved maps and ordered-question battle resume.
// Expected output: shadow gate, three durable maps, fixed damaged enemy HP and no phase replay.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
run("globalThis.flowSpeech=showDaddySpeech;showDaddySpeech=async()=>{};state.subjects=null;state.term='term-1';state.tiers=[1,2,3];state.practice=false;state.campaignMode=false;state.inCombat=false;state.encounterEnemies=null;state.campaign.maps={};state.campaign.completed=[];state.campaign.shadowDefeated=false;state.campaign.realDefeated=false;state.party.forEach(h=>{h.hp=7;h.maxHp=7;h.baseMaxHp=7;h.spirits=[];h.isFainted=false;});globalThis.flowSeed=190;Math.random=()=>{flowSeed=(1664525*flowSeed+1013904223)>>>0;return flowSeed/4294967296;};");
check(!run('mapUnlocked(0)'),'first maze requires shadow wizard clear in campaign');
run('state.campaign.shadowDefeated=true');await run('launchCampaignMap(0)');
check(run('state.maze.cols===40&&state.maze.rows===28&&state.monsters.length===12&&state.campaignMapId==="maze_castle"'),'actual Castle Maze route uses separate small map and twelve solos');
run("globalThis.seedRepeat=generateCampaignWorld(CAMPAIGN_MAPS[0],12345);globalThis.seedAgain=generateCampaignWorld(CAMPAIGN_MAPS[0],12345)");
check(run('JSON.stringify(seedRepeat)===JSON.stringify(seedAgain)'),'map seed deterministically reproduces layout and roster');
run("state.maze.fog[1][1]=false;startCombatWithMonster(state.monsters[0]);state.activeMonster.hp=7;state.party[0].hp=4;globalThis.savedFlowQ=state.activeQuestion.identity.item_id;globalThis.savedFlowQueue=state.questionQueue.map(q=>q.identity.item_id);persistCampaign();globalThis.castleStored=JSON.stringify(state.campaign.maps.maze_castle);state.campaign.completed.push('maze_castle');");
await run('launchCampaignMap(1)');
check(run('state.maze.cols===44&&state.maze.rows===32&&state.monsters.length===24'),'Grotto Maze has its own dimensions and twenty-four permanent monsters');
check(run('JSON.stringify(state.campaign.maps.maze_castle)===castleStored'),'entering another map does not mutate saved Castle topology/encounter');
await run('launchCampaignMap(0)');
check(run('state.inCombat&&state.activeMonster.hp===7&&state.activeMonster.maxHp===10&&state.party[0].hp===4'),'returning resumes the damaged encounter and party without refilling HP');
check(run('state.activeQuestion.identity.item_id===savedFlowQ&&JSON.stringify(state.questionQueue.map(q=>q.identity.item_id))===JSON.stringify(savedFlowQueue)'),'unsolved question and remaining ordered queue survive map resume');
run("state.inCombat=false;state.phase='EXPLORE';state.campaign.completed.push('maze_grotto');");await run('launchCampaignMap(2)');
check(run('state.maze.cols===48&&state.maze.rows===36&&state.monsters.length===36'),'Demon Maze has thirty-six monsters across pairs/triples');
check(run('new Set(state.monsters.map(m=>m.groupSize)).size===2&&state.monsters.some(m=>m.groupSize===3)'),'final map includes same-species pairs and triples');
run("state.inCombat=false;state.phase='EXPLORE';state.campaign.completed.push('maze_demon');persistCampaign();");await run('launchRealWizard(false)');
check(run('state.currentStage===5&&state.activeMonster.wizardForm==="real"&&state.activeMonster.hp===45&&state.activeMonster.maxHp===45'),'earned final route creates a separate fixed forty-five HP real wizard');
// Atomic loot snapshot is restored independently of mutable legacy spirit saves.
run("state.currentStage=4;state.campaignMapId='maze_demon';state.inCombat=false;state.phase='EXPLORE';state.party[0].hp=3;state.inventory.potions=2;persistCampaign();globalThis.flowHP=state.party[0].hp;state.inventory.potions=99;state.party[0].hp=14;restoreCampaign();");
check(run('state.inventory.potions===2&&state.party[0].hp===flowHP'),'restart restores authoritative potion quantity and wounded HP');
// A pre-action potion consumes an item once and leaves the earned attack available.
run("globalThis.potionAlly=chooseAllyTarget;chooseAllyTarget=async()=>state.party[0];state.inCombat=true;state.phase='CHOOSE_MOVE';state.itemUsed=false;state.party[0].hp=1;state.party[0].maxHp=7;state.inventory.potions=2;");await run('usePreAttackPotion()');
check(run('state.party[0].hp===4&&state.inventory.potions===1&&state.itemUsed&&state.phase==="CHOOSE_MOVE"'),'potion heals three without spending the earned attack');await run('usePreAttackPotion()');
check(run('state.inventory.potions===1&&state.party[0].hp===4'),'only one potion is allowed per earned action window');
run('chooseAllyTarget=potionAlly');
// Group finisher conserves raw power and keeps personal support buffs.
run("globalThis.flowAnimation=animateAction;animateAction=async(...a)=>{if(a[4])a[4]();};state.encounterEnemies=[{id:'group_a',hp:30,maxHp:30},{id:'group_b',hp:30,maxHp:30},{id:'group_c',hp:30,maxHp:30}];state.activeMonster=state.encounterEnemies[0];state.party.forEach(h=>{h.hp=7;h.isFainted=false;h.magicSeal=0;h.charged=true;h.spirits=[];state.progression.stats[h.id]={strength:0,magic:0,speed:0};});state.synergyReady=true;globalThis.spreadPromise=performGroupAttack();");
run("$('skills').children.find(b=>b.textContent==='Spread').onclick()");await sandbox.spreadPromise;
check(run('state.encounterEnemies.map(e=>e.hp).join(",")==="28,28,29"&&state.party.every(h=>h.charged)&&!state.synergyReady'),'base-five spread is two/two/one total, without ×2 consumption');
run('animateAction=flowAnimation;state.encounterEnemies=null;state.inCombat=false;state.campaignMode=false;state.practice=false;state.campaignMapId=null;showDaddySpeech=flowSpeech;Object.assign(WORLD_CONFIG.maze,JSON.parse(JSON.stringify(ORIGINAL_MAZE_RULES)))');

// Objective: Verify Home cannot erase suspended combat, scope reload is exact and startup binds new controls.
// Expected output: stable checkpoint ownership and a functioning source-level Home journey in the DOM adapter.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-CAMPAIGN
run("state.practice=false;state.campaignMode=false;state.inCombat=false;state.campaign.shadowDefeated=true;state.subjects=null;state.term='term-1';state.tiers=[1,2,3];globalThis.homeSeed=7;Math.random=()=>{homeSeed=(1664525*homeSeed+1013904223)>>>0;return homeSeed/4294967296;};");await run('launchCampaignMap(0)');
if(!run('state.inCombat'))run('startCombatWithMonster(state.monsters.find(m=>m.alive))');
run("state.phase='QUESTION';state.activeMonster.hp=6;persistCampaign();globalThis.homeEnemyId=state.activeMonster.id;showHome();persistCampaign();");
check(run('!state.campaignMode&&state.campaign.maps.maze_castle.encounter.enemies.some(e=>e.id===homeEnemyId&&e.hp===6)'),'Home changes preserve the suspended six-HP target instead of overwriting the encounter');
run("state.subjects=['english'];state.term='term-2';state.tiers=[2];persistCampaign();state.subjects=null;state.term='term-1';state.tiers=[1];restoreCampaign();");
check(run('state.subjects.join(",")==="english"&&state.term==="term-2"&&state.tiers.join(",")==="2"'),'exact subject/term/tier focus survives reload');
check(run('$("termSelect").value==="term-2"&&$("tierSelect").value==="2"'),'visible selectors match the restored term/tier rather than stale defaults');
check(run('questionPool().every(q=>q.identity.subject==="english"&&q.identity.term==="term-2"&&q.identity.tier===2)'),'empty second-term pool never falls back to first term');
sandbox.setInterval=()=>1;sandbox.clearInterval=()=>{};
run('state.subjects=null;state.term="term-1";state.tiers=[1,2,3];persistCampaign();startGame()');
check(run('state.phase==="HOME"&&$("gameApp").hidden&&!$("homePage").hidden'),'full source startup restores Home without missing new helpers');
check(['continueCampaign','campaignMap0','campaignMap1','campaignMap2','realWizardButton','nextMapButton','homeBag'].every(id=>typeof nodes.get(id).onclick==='function'),'startup binds every new campaign/bag navigation control');

// Objective: Keep exactly seven parent-supplied facts in Tier 1 and prevent retired variants from bank or saved review.
// Expected output: exact school prompts/answers, no advanced descendants, old octopus review rebinds to the new answer.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-DYK
const dyk=bank.tier1.filter(q=>q.identity.provenance.content_topic==='do-you-know');
check(dyk.length===7&&dyk.map(q=>q.assessment.target_answer).sort().join('|')==='206 bones|4|Alexander Graham Bell|Gills|Mammals|Octopus|Tuen Ma Line','exactly the seven school facts remain with their requested answers');
sandbox.dykOriginal=dyk[0];
check(!run('questionAllowedByPolicy({...dykOriginal,identity:{...dykOriginal.identity,item_id:"unapproved_extra_fact",tier:1,provenance:{content_topic:"do-you-know"}}})'),'an unapproved extra Do You Know question is blocked even in Tier 1');
check(![...bank.tier2,...bank.tier3].some(q=>!run(`questionAllowedByPolicy(${JSON.stringify(q)})`)),'no disallowed Tier 2/3 facts remain');
for(const q of dyk){
 sandbox.dykOriginal=q;
 check(run('questionAllowedByPolicy(dykOriginal)&&usable(dykOriginal)&&answerMatches(dykOriginal,dykOriginal.assessment.target_answer)'),'Tier 1 fact is playable and grades its exact answer: '+q.identity.item_id);
 for(const tier of [2,3]){sandbox.dykTier=tier;check(!run('questionAllowedByPolicy({...dykOriginal,identity:{...dykOriginal.identity,item_id:"future_variant",tier:dykTier,parent_tier1_ref:dykOriginal.identity.item_id}})'),'future fact descendants blocked in tier '+tier);}
}
check(bank.tier1.some(q=>q.identity.item_id==='t1_gs_h1_bell_telephone')&&bank.tier1.some(q=>q.identity.item_id==='t1_gs_h3_fish_gills'),'unrelated inventions/respiration curriculum is not accidentally removed');
const retired=[...JSON.parse(fs.readFileSync(new URL('docs/evidence/NK-20261102-DYK-removed.json',root),'utf8')),...JSON.parse(fs.readFileSync(new URL('docs/evidence/NK-20261102-DYK-EXPAND-removed.json',root),'utf8'))];
sandbox.dykOldRecords=retired.map(question=>({question,chosenAnswer:'old',correctAnswer:question.assessment.target_answer}));
sandbox.dykOldRecords.push({question:{...dyk.find(q=>q.identity.item_id==='t1_gs_h9_octopus_brains'),assessment:{prompt_text:'Octopuses have _____ brains in total.',target_answer:'Nine'}},chosenAnswer:'Eight',correctAnswer:'Nine',explanation:'Old explanation'});
run("localStorage.getItem=key=>key==='ninja-kitties-mistakes-v2'?JSON.stringify(dykOldRecords):null;restoreMistakes()");
check(run('state.mistakesRegistry.length===1'),'all five retired Tier 2 copies are excluded from old saved mistakes');
check(run('state.mistakesRegistry[0].question.assessment.target_answer==="Octopus"&&state.mistakesRegistry[0].correctAnswer==="Octopus"&&state.mistakesRegistry[0].explanation.includes("octopus")'),'retained original review uses current prompt, answer and explanation');
run("state.currentStage=1;state.campaignMode=true;state.subjects=null;state.term='term-1';state.tiers=[1,2,3];state.campaign.carry=QUESTION_CONTENT_POLICY.blocked_item_ids.concat('t1_gs_dyk_parrot_toes');state.campaign.storyAnswers={};restoreCarriedQuestions()");
check(run('state.questionQueue.length===1&&state.questionQueue[0].identity.item_id==="t1_gs_dyk_parrot_toes"'),'saved carried queues discard deleted variants while retaining the new school original');

console.log(`${count} engine assertions passed. No browser rendering assertions are claimed.`);
export const result={passed:count};

// Objective: Verify confirmed restart scope, cancellation, failure and unload safety.
// Expected output: one fresh authoritative record; unrelated storage retained and no stale checkpoint overwrite.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-RESTART
sandbox.window.confirm=()=>false;let resetWrites=[];let reloads=0;
sandbox.window.location={reload(){reloads++;}};
sandbox.localStorage.setItem=(key,value)=>resetWrites.push([key,value]);
run('restartCampaign()');assert.equal(resetWrites.length,0);assert.equal(reloads,0);
sandbox.window.confirm=()=>true;
sandbox.localStorage.setItem=()=>{throw Error('unavailable');};
run('state.campaign={lastStage:4};restartCampaign()');assert.equal(run('state.campaign.lastStage'),4);assert.equal(reloads,0);
sandbox.localStorage.setItem=(key,value)=>resetWrites.push([key,value]);
run('restartCampaign();persistCampaign()');assert.equal(resetWrites.length,1);assert.equal(reloads,1);assert.equal(run('state.campaign'),null);
const freshReset=JSON.parse(resetWrites[0][1]);assert.equal(resetWrites[0][0],'ninja-kitties-campaign-v2');assert.deepEqual(freshReset.progression,{defeats:[],stats:{}});assert.deepEqual(freshReset.spirits,{furry:0,fluffy:0,fuzzy:0});
sandbox.localStorage.getItem=key=>key==='ninja-kitties-campaign-v2'?JSON.stringify(freshReset):null;
run('restoreCampaign()');assert.equal(run('partyLevel()'),1);assert.equal(run('state.party.every(h=>h.hp===7&&h.maxHp===7&&spiritCount(h)===0)'),true);assert.equal(run('state.campaign.lastStage'),1);assert.equal(run('state.inventory.potions'),0);
console.log('Restart cancellation, failure, atomic reset, reload hydration and unload protection passed.');

// Objective: Exercise the new school task controls at their actual submission boundary.
// Expected output: no answer leaks/autosubmit, constructible answers, reversible sets and required working checks.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
Node.prototype.getBoundingClientRect=function(){return {left:0,top:0,width:this.width||360,height:this.height||320};};
run("globalThis.paperOriginalSubmit=submitPlayerAnswer;globalThis.paperSubmissions=[];submitPlayerAnswer=a=>paperSubmissions.push(a);state.speechReading=false;state.answerLocked=false;state.phase='QUESTION';state.inCombat=true;");
const papers=bank.tier1.filter(q=>q.presentation.layout_template==='SCHOOL_PAPER_TASK');
for(const q of papers){
 sandbox.paperFixture=q;
 check(run('answerMatches(paperFixture,paperFixture.assessment.target_answer)'),'source answer is gradeable: '+q.identity.item_id);
 for(const answer of q.assessment.accepted_answers||[]){sandbox.paperAccepted=answer;check(run('answerMatches(paperFixture,paperAccepted)'),'accepted school alternative grades: '+q.identity.item_id);}
 if(q.assessment.paper_task.kind==='spell'){
  const possible=/^[a-zA-Z .'?!]+$/;
  check([q.assessment.target_answer,...q.assessment.accepted_answers||[]].some(a=>possible.test(a)),'letter keypad can construct a reviewed answer: '+q.identity.item_id);
 }
 if(q.presentation.media.asset_key)run('ASSETS[paperFixture.presentation.media.asset_key]={src:"source-crop-test"}');
 run('$("qaCustomArea").replaceChildren();renderPaperTask(paperFixture)');
 check(run('paperSubmissions.length===0'),'rendering never answers a paper task: '+q.identity.item_id);
}
// Objective: Click only enabled visible task controls in the test DOM.
// Expected output: button callback runs with no dependency on browser layout.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
const tapPaper=label=>{const b=nodes.get('qaCustomArea').querySelectorAll().find(n=>n.tagName==='BUTTON'&&n.textContent===label&&!n.disabled);assert.ok(b,'paper control '+label);b.onclick();};
const loadPaper=q=>{sandbox.paperFixture=q;run('paperSubmissions=[];state.answerLocked=false;$("qaCustomArea").replaceChildren();renderPaperTask(paperFixture)');};
loadPaper(papers.find(q=>q.assessment.paper_task.kind==='set'));
tapPaper('Check answer');check(run('paperSubmissions.length===0'),'empty response does not spend a turn');
const setValues=sandbox.paperFixture.assessment.paper_task.options;tapPaper(setValues[0]);tapPaper(setValues[0]);tapPaper('Check answer');check(run('paperSubmissions.length===0'),'multi-select can be deselected before checking');
for(const v of sandbox.paperFixture.assessment.target_answer.split(' | '))tapPaper(v);
tapPaper('Check answer');check(run('answerMatches(paperFixture,paperSubmissions.at(-1))'),'source multi-select submits all correct options');
loadPaper(papers.find(q=>q.assessment.paper_task.kind==='number'&&q.assessment.target_answer==='125'));tapPaper('1');tapPaper('2');tapPaper('5');tapPaper('Check answer');check(run('answerMatches(paperFixture,paperSubmissions.at(-1))&&!answerMatches(paperFixture,"12.5")&&!answerMatches(paperFixture,"125garbage")'),'numeric grading preserves place value and rejects malformed strings');
loadPaper(papers.find(q=>q.assessment.paper_task.kind==='spell'&&q.assessment.target_answer==='My'));tapPaper('Uppercase / lowercase');tapPaper('M');tapPaper('Uppercase / lowercase');tapPaper('y');tapPaper('Check answer');check(run('paperSubmissions.at(-1)==="My"&&answerMatches(paperFixture,"My")&&!answerMatches(paperFixture,"my")'),'letter keypad supports and grades a required sentence capital');
loadPaper(papers.find(q=>q.assessment.paper_task.error_phrase==='are'));for(const ch of sandbox.paperFixture.assessment.target_answer)tapPaper(ch);tapPaper('Check answer');check(run('paperSubmissions.length===0'),'proofreading requires choosing the mistaken word first');tapPaper('are');tapPaper('Check answer');check(run('answerMatches(paperFixture,paperSubmissions.at(-1))'),'proofreading correction is submitted after the source error word is selected');
loadPaper(papers.find(q=>q.assessment.paper_task.kind==='abacus'));const rods=nodes.get('qaCustomArea').querySelectorAll().filter(n=>n.tagName==='SECTION');const digits=sandbox.paperFixture.assessment.target_answer.padStart(3,'0').split('').map(Number);for(let i=0;i<3;i++)for(let n=0;n<digits[i];n++)rods[i].querySelectorAll().find(b=>b.textContent==='+ bead').onclick();tapPaper('Check abacus');check(run('answerMatches(paperFixture,paperSubmissions.at(-1))'),'bead controls submit actual hundreds/tens/units counts');
check(run('paperLineValid({a:[80,160],b:[280,160],mode:"perpendicular"},{x:180,y:60},{x:180,y:260},true)&&!paperLineValid({a:[80,160],b:[280,160],mode:"perpendicular"},{x:320,y:60},{x:320,y:260},true)&&!paperLineValid({a:[80,160],b:[280,160],mode:"perpendicular"},{x:180,y:60},{x:180,y:260},false)'),'perpendicular marking requires crossing the real segment and marking the angle');
check(run('paperLineValid({a:[100,160],b:[300,160],mode:"acute"},{x:100,y:160},{x:240,y:80},true)&&!paperLineValid({a:[100,160],b:[300,160],mode:"acute"},{x:100,y:160},{x:30,y:80},true)'),'angle drawing checks acute versus obtuse, not just any stroke');
loadPaper(papers.find(q=>q.assessment.paper_task.kind==='drawing'));tapPaper('Ask a grown-up to check');check(!nodes.get('qaCustomArea').querySelectorAll().some(n=>n.textContent==='Grown-up: this is correct'),'a blank drawing cannot reveal a passing approval control');const pad=nodes.get('qaCustomArea').querySelectorAll().find(n=>n.tagName==='CANVAS');pad.onpointerdown({clientX:30,clientY:30});pad.onpointermove({clientX:100,clientY:100});pad.onpointerup();tapPaper('Ask a grown-up to check');tapPaper('Needs another try');check(run('paperSubmissions.length===0'),'drawing retry gives no penalty or reward');tapPaper('Ask a grown-up to check');tapPaper('Grown-up: this is correct');check(run('answerMatches(paperFixture,paperSubmissions.at(-1))'),'only a grown-up check submits completed working');
// Objective: Verify native typing, shared keypad state, IME safety, food choices and separate lightning art.
// Expected output: physical input follows existing submit/lock/grading rules; only the stronger rush has a sphere.
// Date: 2026-11-03 (Asia/Hong_Kong) | By: Codex | Created | NK-20261103-KEYBOARD
const keyboardField=()=>nodes.get('qaCustomArea').querySelectorAll().find(n=>n.tagName==='INPUT');
loadPaper(papers.find(q=>q.assessment.paper_task.kind==='spell'&&q.assessment.target_answer==='My'));
let field=keyboardField();field.value='My';field.oninput();check(run('paperSubmissions.length===0'),'typing does not automatically submit');
let prevented=0;field.onkeydown({key:'Enter',isComposing:true,preventDefault(){prevented++;}});field.onkeydown({key:'Enter',keyCode:229,preventDefault(){prevented++;}});check(run('paperSubmissions.length===0')&&prevented===0,'IME Enter does not submit unfinished text');
field.onkeydown({key:'Enter',preventDefault(){prevented++;}});check(run('paperSubmissions.at(-1)==="My"&&answerMatches(paperFixture,paperSubmissions.at(-1))')&&prevented===1,'physical Enter submits with assessed capitalization');
loadPaper(papers.find(q=>q.assessment.paper_task.kind==='number'&&q.assessment.target_answer==='125'));field=keyboardField();field.value='12';field.oninput();tapPaper('5');check(field.value==='125','tap appends to typed number');field.value='12.5';field.oninput();tapPaper('Check answer');check(run('paperSubmissions.at(-1)==="12.5"&&!answerMatches(paperFixture,paperSubmissions.at(-1))'),'typed decimals preserve place value');
field.value='125';field.oninput();tapPaper('Undo');check(field.value==='12','undo updates typed field');tapPaper('Clear');check(field.value==='','clear updates typed field');field.onkeydown({key:'Enter',preventDefault(){}});check(run('paperSubmissions.length===1'),'empty typing does not spend turn');
run('state.answerLocked=true');field.value='999';field.oninput();field.onkeydown({key:'Enter',preventDefault(){}});check(field.value===''&&field.disabled&&run('paperSubmissions.length===1'),'locked typing rejects edits and submission');
loadPaper(papers.find(q=>q.assessment.paper_task.error_phrase==='are'));field=keyboardField();field.value=sandbox.paperFixture.assessment.target_answer;field.oninput();field.onkeydown({key:'Enter',preventDefault(){}});check(run('paperSubmissions.length===0'),'typed proofreading still needs mistaken word');tapPaper('are');tapPaper('Check answer');check(run('answerMatches(paperFixture,paperSubmissions.at(-1))'),'typed correction follows grading');
for(const id of ['t1_gs_k1_food_pyramid_snacks','p1_gs_2024_k_name']){loadPaper(papers.find(q=>q.identity.item_id===id));check(!keyboardField()&&sandbox.paperFixture.assessment.paper_task.options.length===4,'snack question uses explicit choices');tapPaper('Potato chips');tapPaper('Check answer');check(run('answerMatches(paperFixture,paperSubmissions.at(-1))&&answerMatches(paperFixture,"chips")'),'snack and old chips response accepted');}
check(world.combat.moves.fuzzy.elemental.style==='lightning_rush'&&world.combat.moves.fuzzy.special.style==='thunder_rush','basic and strong lightning styles differ');
run('globalThis.savedKeyboardSprite=sprite;globalThis.orbCalls=[];sprite=(...args)=>orbCalls.push(args);motion.actor="fuzzy";motion.phase="charge";motion.kind="lightning_rush";drawLightningRushSphere()');check(run('orbCalls.length===0'),'basic lightning has no sphere');run('motion.kind="thunder_rush";drawLightningRushSphere()');check(run('orbCalls.length===1&&orbCalls[0][0]==="vfx_lightning_orb"'),'stronger attack retains sphere');run('sprite=savedKeyboardSprite;motion.kind="lightning_rush";motion.progress=.7;state.activeKittyIdx=2;motion.timeline=null');check(run('battlePose("active",2).x+actionOffset("fuzzy")>800'),'basic lightning retains rush');run('motion.actor=null;motion.phase=null;motion.kind=null');
run('submitPlayerAnswer=paperOriginalSubmit;state.inCombat=false');

// Objective: Verify single-use fountain recovery, migration and saved use flags without resetting the maze.
// Expected output: three reachable fountains; no consumption at full health, no repeated heal after reload.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-COMFORT
run("state.practice=false;state.campaignMode=true;state.campaign.shadowDefeated=true;state.subjects=null;state.term='term-1';state.tiers=[1];globalThis.fountainStorage={};localStorage.setItem=(k,v)=>fountainStorage[k]=v;localStorage.getItem=k=>fountainStorage[k]||null;globalThis.fountainSpeech=showDaddySpeech;showDaddySpeech=async()=>{};");await run('launchCampaignMap(0)');run("state.inCombat=false;state.phase='EXPLORE';ensureMazeFountains(state.maze);state.nearbyFountain=state.maze.fountains[0];state.player.x=state.nearbyFountain.x;state.player.y=state.nearbyFountain.y;healParty(100);");
check(run('state.maze.fountains.length===3&&state.maze.fountains.every(f=>state.maze.grid[Math.floor(f.y/80)][Math.floor(f.x/80)]===0)'),'each maze has three fountains on walkable hall tiles');
run('activateNearbyFountain()');check(run('!state.maze.fountains[0].used'),'healthy party does not consume a fountain');
run('state.party[0].hp=0;state.party[0].isFainted=true;state.party[1].hp=1;activateNearbyFountain()');check(run('state.party.every(h=>h.hp===h.maxHp&&!h.isFainted)&&state.maze.fountains[0].used'),'fountain fully restores and revives every kitty');
run('state.party[0].hp=1;state.nearbyFountain=state.maze.fountains[0];activateNearbyFountain()');check(run('state.party[0].hp===1'),'used fountain cannot be farmed');
run('persistCampaign();globalThis.fountainSaved=JSON.parse(fountainStorage["ninja-kitties-campaign-v2"]);restoreCampaign()');check(run('state.campaign.maps.maze_castle.maze.fountains[0].used'),'fountain use survives authoritative save hydration');
run('globalThis.oldMaze=JSON.parse(JSON.stringify(state.campaign.maps.maze_castle.maze));delete oldMaze.fountains;globalThis.oldGrid=JSON.stringify(oldMaze.grid);ensureMazeFountains(oldMaze)');check(run('oldMaze.fountains.length===3&&JSON.stringify(oldMaze.grid)===oldGrid'),'legacy maze gains fountains without rerolling layout');
run('showDaddySpeech=fountainSpeech;state.inCombat=false;state.campaignMode=false');
// Objective: Reproduce six practice victories and verify shared XP survives Home/reload without exporting practice loot.
// Expected output: six credits once, level two at ten, fresh replay credit and untouched saved adventure fields.
// Date: 2026-11-06 (Asia/Hong_Kong) | By: Codex | Created | NK-20261106-PRACTICE-XP
run("globalThis.practiceXpStore=new Map();localStorage.getItem=k=>practiceXpStore.get(k)||null;localStorage.setItem=(k,v)=>practiceXpStore.set(k,v);state.practice=false;state.campaignMode=false;state.inCombat=false;state.activeChest=null;state.reviewQueue=null;state.currentStage=1;state.party.forEach(h=>{h.spirits=[];h.hp=7;h.maxHp=7;h.baseMaxHp=7;h.isFainted=false;});restoreProgression({});restoreCampaign();state.campaign.shadowDefeated=true;state.inventory.potions=3;state.score=123;state.essence=8;persistCampaign();globalThis.practiceXpBaseline=JSON.parse(practiceXpStore.get('ninja-kitties-campaign-v2'));globalThis.oldPracticeXpSpeech=showDaddySpeech;showDaddySpeech=async()=>{};");
await run('launchCampaignMap(0,true)');
for(let i=0;i<6;i++){run(`state.activeMonster=state.monsters[${i}];state.encounterEnemies=[state.activeMonster];state.activeMonster.hp=1;state.inCombat=true;state.phase='RESOLVING';damageEnemy(1);awardMonsterProgress(state.activeMonster);`);await run('endCombatVictory()');}
check(run('state.progression.defeats.length===6&&partyLevel()===1'),'six practice victories count six, without double damage/victory credits');
run('globalThis.practiceXpSaved=JSON.parse(practiceXpStore.get("ninja-kitties-campaign-v2"));globalThis.practiceXpWithoutProgress={...practiceXpSaved,progression:practiceXpBaseline.progression}');check(run('JSON.stringify(practiceXpWithoutProgress)===JSON.stringify(practiceXpBaseline)'),'practice XP leaves saved campaign health, maps, loot and unlocks unchanged');
run('showHome()');check(run('state.progression.defeats.length===6&&state.inventory.potions===3&&state.score===123'),'Home retains practice XP and restores campaign inventory');
run('state.progression.defeats=[];restoreCampaign()');check(run('state.progression.defeats.length===6'),'authoritative reload retains practice defeat credits');
await run('launchCampaignMap(0,true)');for(let i=0;i<4;i++)run(`awardMonsterProgress(state.monsters[${i}])`);
check(run('state.progression.defeats.length===10&&partyLevel()===2&&state.party.every(h=>h.maxHp===8)'),'fresh practice replay reaches level two at ten and grants HP');
run("state.inCombat=false;allocateStat(state.party[0],'magic');showHome();restoreCampaign()");check(run('heroStat(state.party[0],"magic")===1&&partyLevel()===2'),'practice-earned stat point persists through Home and hydration');
run("state.practice=true;state.activeChest=null;state.reviewQueue=null;globalThis.xpBeforeExclusions=state.progression.defeats.length;awardMonsterProgress({id:'summon',temporary:true});state.reviewQueue=[];awardMonsterProgress({id:'review'});state.reviewQueue=null;state.activeChest={};awardMonsterProgress({id:'chest'});state.activeChest=null");check(run('state.progression.defeats.length===xpBeforeExclusions'),'summons, review and chest tasks still grant no XP');
run("state.practice=false;state.campaignMode=false;state.inCombat=false;showDaddySpeech=oldPracticeXpSpeech");
// Objective: Cover the numbered practice button on a fresh save, including its pre-practice checkpoint.
// Expected output: one real damage kill persists while pre-practice inventory survives Home.
// Date: 2026-11-06 (Asia/Hong_Kong) | By: Codex | Created | NK-20261106-PRACTICE-XP
run("practiceXpStore.clear();state.practice=false;state.campaignMode=false;state.inCombat=false;state.party.forEach(h=>{h.spirits=[];h.hp=7;h.maxHp=7;h.baseMaxHp=7;h.isFainted=false;});restoreProgression({});restoreCampaign();state.inventory.potions=2;launchLevel(1)");
check(run('state.practice&&practiceXpStore.has("ninja-kitties-campaign-v2")'),'numbered practice entry checkpoints a fresh campaign');
run("state.activeMonster=state.monsters[0];state.activeMonster.hp=1;state.encounterEnemies=[state.activeMonster];damageEnemy(1);awardMonsterProgress(state.activeMonster);showHome();restoreCampaign()");check(run('state.progression.defeats.length===1&&state.inventory.potions===2'),'numbered practice damage victory persists once and preserves saved inventory');
// Objective: Verify one-hit armour, targeted Fire Heal and independent same-picture turns at real boundaries.
// Expected output: misses/other targets preserve armour; two-recipient healing, chance and cancellation are exact; captions stay ordered.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-HEAL-CAPTION
run("state.activeKittyIdx=0;state.activeMonster={hp:100,maxHp:100};state.party.forEach(h=>{h.hp=7;h.maxHp=14;h.fireArmour=0;h.shield=0;h.isFainted=false;});state.party[1].fireArmour=6;globalThis.armourImmune={hp:10,fireArmour:6,resistances:{fire:0}};resolveDamage(armourImmune,3,'fire');damageHero(state.party[0],2); ");
check(run('state.party[1].fireArmour===6&&armourImmune.fireArmour===6'),'other recipient and immunity preserve waiting armour');
run("damageHero(state.party[1],2,'physical')");check(run('state.party[1].hp===7&&state.party[1].fireArmour===0'),'first damaging hit consumes unused armour absorption');
run("damageHero(state.party[1],3,'shadow')");check(run('state.party[1].hp===4'),'later hit is no longer armoured');
run("globalThis.healTestOriginal={animateAction,chooseAllyTarget,chooseHeroMove};animateAction=async(...a)=>{a[4]?.();};chooseAllyTarget=async(title,predicate)=>state.party.find(h=>h.id!=='furry'&&predicate(h));state.currentStage=1;state.inCombat=true;state.activeKittyIdx=0;state.encounterEnemies=null;state.party.forEach(h=>{h.hp=1;h.maxHp=14;h.isFainted=false;h.spirits=[];h.charged=false;h.ready=true;h.shield=0;h.magicSeal=0;});state.progression.stats.furry={strength:0,magic:0,speed:0};state.selectedSkill='shield';Math.random=()=>.2;");await run('performHeroAction(state.party[0])');
check(run('state.party[0].hp===1&&state.party[1].hp===4&&state.party[2].hp===4&&!state.party[0].shield&&!state.party[0].ready'),'base Fire Heal affects only two selected kitties and 20% boundary does not proc');
run("state.party[0].ready=true;state.party[0].charged=true;state.party[1].hp=13;state.party[2].hp=0;state.party[2].isFainted=true;Math.random=()=>.19999;");await run('performHeroAction(state.party[0])');
check(run('state.party[1].hp===14&&state.party[2].hp===6&&!state.party[2].isFainted&&!state.party[0].charged&&state.party[0].shield===1'),'doubled Fire Heal clamps, revives, consumes charge and may raise one wall');
run("state.party[0].ready=true;state.party[0].charged=true;globalThis.healCancelHp=state.party.map(h=>h.hp).join(',');globalThis.healPick=0;chooseAllyTarget=async()=>healPick++?null:state.party[1];chooseHeroMove=async()=>false;");await run('performHeroAction(state.party[0])');
check(run('state.party[0].ready&&state.party[0].charged&&state.party.map(h=>h.hp).join(",")===healCancelHp'),'cancelling second recipient spends no heal, readiness or charge');
run('animateAction=healTestOriginal.animateAction;chooseAllyTarget=healTestOriginal.chooseAllyTarget;chooseHeroMove=healTestOriginal.chooseHeroMove;state.activeChest=null;state.reviewQueue=null;state.campaignMode=false;state.practice=false;state.currentStage=2;state.inCombat=true;state.encounterMode="BOSS_SEQUENCE";state.questionQueue=[];state.masteredIds=new Set();state.subjects=["english"];state.term="term-1";state.tiers=[1];state.lastGroup=null;');
check(run('questionPool().every(q=>q.assessment.caption_part)&&new Set(questionPool().map(q=>q.identity.group_id)).size===7'),'Daddy Tier 1 has seven separate picture groups and no whole-sentence turns');
run("globalThis.partOne=nextQuestion();globalThis.partTwo=nextQuestion();globalThis.partThree=nextQuestion();globalThis.afterPicture=nextQuestion();");
check(run('partOne.assessment.caption_part===1&&partTwo.assessment.caption_part===2&&partThree.assessment.caption_part===3&&partOne.identity.group_id===partTwo.identity.group_id&&partOne.identity.group_id===partThree.identity.group_id&&partOne.presentation.media.asset_key===partThree.presentation.media.asset_key&&afterPicture.identity.group_id!==partOne.identity.group_id'),'Who/action/place stay in order on one picture before a different picture');
for(const part of run('ALL_QUESTIONS.filter(q=>q.assessment.caption_part)')){sandbox.partFixture=part;check(run('answerMatches(partFixture,partFixture.assessment.target_answer)&&partFixture.assessment.accepted_answers.every(a=>answerMatches(partFixture,a))'),'caption part alternatives grade independently: '+part.identity.item_id);}
run("loadQuestion(partTwo);globalThis.partTrayCount=$('qaCustomArea').querySelectorAll().filter(n=>n.className==='word-tray').length");check(run('partTrayCount===1&&$("qaCustomArea").querySelectorAll().some(n=>n.textContent==="Check part")'),'one answer box and submit shown for current picture part');
run('globalThis.oldCaptionId=partOne.assessment.caption_parent_id;globalThis.restoredCaption=savedQuestionParts(oldCaptionId);globalThis.restoredPart=savedQuestionParts(partTwo.identity.item_id)');check(run('restoredCaption.length===3&&restoredPart.length===1&&restoredPart[0].identity.item_id===partTwo.identity.item_id'),'legacy full caption and saved individual part IDs restore to the correct picture');
// Verify displayed word banks, rather than just added metadata, contain the extra tokens.
for(const q of Object.values(bank).flat().filter(q=>q.assessment.paper_task?.kind==='words'||q.interaction.answer_format==='WORD_SEQUENCE'&&!q.assessment.caption_sections)){
 sandbox.extraWordFixture=q;run('state.answerLocked=false;$("qaCustomArea").replaceChildren();if(extraWordFixture.assessment.paper_task)renderPaperTask(extraWordFixture);else renderWordTray(extraWordFixture)');
 const accepted=new Set([q.assessment.target_answer,...q.assessment.accepted_answers||[]].flatMap(a=>a.split(/\s+/)).map(a=>a.toLowerCase()));const tokens=nodes.get('qaCustomArea').querySelectorAll().filter(n=>n.tagName==='BUTTON'&&(n.className||'').startsWith('word-tile')).map(n=>n.textContent.toLowerCase());check(new Set(tokens.filter(w=>!accepted.has(w))).size>=3,'three displayed distractors in '+q.identity.item_id);
}
// Objective: Exercise actual per-part submission and saved caption migration, including a wrong middle answer.
// Expected output: two earned moves for two correct parts; same picture stays through all three, and older completed parts survive.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-HEAL-CAPTION
run("globalThis.partFlowOld={performHeroAction,executeEnemyTurn,feedback,animateDaddyFart,showDaddySpeech,maybeDaddyCarrot,chooseHeroMove};globalThis.partMoves=0;performHeroAction=async()=>{partMoves++;};executeEnemyTurn=async()=>{};feedback=async()=>{};animateDaddyFart=async()=>{};showDaddySpeech=async()=>{};maybeDaddyCarrot=async()=>false;chooseHeroMove=async()=>true;state.currentStage=2;state.practice=true;state.inCombat=true;state.activeChest=null;state.reviewQueue=null;state.encounterMode='BOSS_SEQUENCE';state.questionQueue=[];state.masteredIds=new Set();state.activeKittyIdx=0;state.party.forEach(h=>{h.hp=14;h.maxHp=14;h.skipTurns=0;h.magicSeal=0;h.isFainted=false;});state.activeMonster={id:'evil_daddy',hp:100,maxHp:100};state.encounterEnemies=[state.activeMonster];globalThis.flowCaption=savedQuestionParts('t1_s2_cap_1');state.questionQueue=flowCaption.slice(1);loadQuestion(flowCaption[0]);");
await run('submitPlayerAnswer(flowCaption[0].assessment.target_answer)');
check(run('partMoves===1&&state.activeQuestion.identity.item_id===flowCaption[1].identity.item_id'),'Who answer earns one move then advances to action on same picture');
await run('submitPlayerAnswer("is sleeping")');check(run('partMoves===1&&state.activeQuestion.identity.item_id===flowCaption[2].identity.item_id&&state.masteredIds.has(flowCaption[0].identity.item_id)'),'wrong action loses only that turn and retains completed Who');
await run('submitPlayerAnswer(flowCaption[2].assessment.target_answer)');check(run('partMoves===2&&state.activeQuestion.assessment.caption_part===1&&state.activeQuestion.identity.group_id!==flowCaption[0].identity.group_id'),'Where answer earns a separate move before choosing a different picture');
run("globalThis.oldCaptionSnapshot={enemies:[state.activeMonster],enemyIds:[state.activeMonster.id],questionId:'t1_s2_cap_1',queue:[],kitty:0};state.monsters=[state.activeMonster];resumeEncounter(oldCaptionSnapshot)");check(run('state.activeQuestion.identity.item_id===flowCaption[0].identity.item_id&&state.questionQueue.map(q=>q.identity.item_id).join()===flowCaption.slice(1).map(q=>q.identity.item_id).join()'),'old full-caption save resumes the same picture with its remaining parts');
run('performHeroAction=partFlowOld.performHeroAction;executeEnemyTurn=partFlowOld.executeEnemyTurn;feedback=partFlowOld.feedback;animateDaddyFart=partFlowOld.animateDaddyFart;showDaddySpeech=partFlowOld.showDaddySpeech;maybeDaddyCarrot=partFlowOld.maybeDaddyCarrot;chooseHeroMove=partFlowOld.chooseHeroMove;state.practice=false;state.campaignMode=false;state.inCombat=false;');
// Objective: Verify shadow mirrors are solo, reuse tinted/mirrored sprites, migrate safely and share their source move definitions.
// Expected output: four separate enemies; base attacks/support retain correct damage, healing, wall and one-hit armour behavior.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-SHADOW-MIRRORS
run("configureCampaignMap(CAMPAIGN_MAPS[1]);globalThis.shadowMaze=generateCampaignWorld(CAMPAIGN_MAPS[1],731);globalThis.shadowEnemies=shadowMaze.monsters.filter(e=>WORLD_CONFIG.maze.monsterProfiles[e.species].mirrorHero)");check(run('shadowEnemies.length===4&&new Set(shadowEnemies.map(e=>e.species)).size===4&&shadowEnemies.every(e=>shadowMaze.monsters.filter(m=>m.groupId===e.groupId).length===1)'),'campaign shadow versions each roam in their own solo encounter');
run("globalThis.migrateShadow={monsters:JSON.parse(JSON.stringify(shadowMaze.monsters))};migrateShadow.monsters[0].alive=false;migrateShadow.monsters[0].hp=0;globalThis.deadShadow=JSON.stringify(migrateShadow.monsters[0]);migrateShadow.monsters[1].species='hollow';ensureShadowSolos(migrateShadow,CAMPAIGN_MAPS[1]);");check(run('JSON.stringify(migrateShadow.monsters[0])===deadShadow&&migrateShadow.monsters[1].species==="shadow_fluffy"'),'saved maze migration introduces alive solo shadows without respawning defeated foes');
run("ASSETS.mirror_furry={};ASSETS.mirror_fluffy={};globalThis.shadowActor=actorSprite;globalThis.shadowDraws=[];actorSprite=(key,pos,w,h,opt)=>shadowDraws.push({key,opt});motion.actor=null;drawMazeMonster({species:'shadow_furry'},{x:1000,y:590},{width:230,height:250},{actor:'enemy'});drawMazeMonster({species:'shadow_fluffy'},{x:300,y:300},{width:110,height:125},{walking:true});actorSprite=shadowActor;");check(run('shadowDraws[0].key==="mirror_furry"&&shadowDraws[0].opt.flipX&&shadowDraws.every(d=>d.opt.tint===null)&&shadowDraws[1].key==="mirror_fluffy"&&shadowDraws[1].opt.walking'),'mirror artwork uses baked purple sprites without browser filters, left-facing battle and walking');
run("globalThis.mirrorTestOld={animateAction,showDaddySpeech};animateAction=async(...a)=>a[4]?.();showDaddySpeech=async()=>{};state.currentStage=4;state.inCombat=true;state.encounterEnemies=null;state.activeKittyIdx=0;state.party.forEach(h=>{h.hp=14;h.maxHp=14;h.fireArmour=0;h.shield=0;h.isFainted=false;h.skipTurns=0;h.webImmunity=0;});globalThis.mirrorTestMove=(species,skill)=>{const enemy={id:'mirror_test',species,hp:5,maxHp:16};state.activeMonster=enemy;const heroId=WORLD_CONFIG.maze.monsterProfiles[species].mirrorHero,all=Object.values(WORLD_CONFIG.combat.moves[heroId]),index=all.indexOf(WORLD_CONFIG.combat.moves[heroId][skill]);let calls=0;Math.random=()=>calls++===0?(index+.01)/all.length:.9;return executeShadowKittyTurn(enemy,heroId);};");
await run("mirrorTestMove('shadow_furry','shield')");check(run('state.activeMonster.hp===6&&state.party.every(h=>h.hp===14)'),'solo Shadow Furry heals only one HP');
await run("mirrorTestMove('shadow_furry','armour')");run("damageEnemy(1,'physical',true,false,'melee')");check(run('state.activeMonster.hp===5&&state.activeMonster.fireArmour===0'),'shadow Fire Armour absorbs one attack then is consumed');
await run("mirrorTestMove('shadow_fluffy','shield')");run("damageEnemy(1,'physical',true,false,'melee');damageEnemy(1,'physical',true,false,'melee');damageEnemy(1,'physical',true,false,'melee')");check(run('state.activeMonster.hp===3&&state.activeMonster.shield===0'),'shadow Ice Wall blocks one melee hit');
await run("mirrorTestMove('shadow_fuzzy','charge')");check(run('state.activeMonster.charged'),'solo Shadow Fuzzy charges himself');
run("globalThis.fuzzyMirror=state.activeMonster;globalThis.mirrorChargeRoll=0;Math.random=()=>mirrorChargeRoll++===0?.5:.9;");await run("executeShadowKittyTurn(fuzzyMirror,'fuzzy')");check(run('!fuzzyMirror.charged&&state.party[0].hp===12'),'Shadow Fuzzy next elemental hit uses and consumes x2');
await run("mirrorTestMove('shadow_fuzzy','cage')");check(run('state.party[0].skipTurns===1&&state.party[0].skipTurnReason==="Lightning Cage"'),'shadow cage skips one targeted kitty opportunity');
run("animateAction=mirrorTestOld.animateAction;showDaddySpeech=mirrorTestOld.showDaddySpeech;state.inCombat=false;state.encounterEnemies=null;motion.actor=null;motion.phase=null;");
// Objective: Prevent a weak picture part from repeatedly selecting the same small set of images.
// Expected output: one full cycle of seven Tier 1 pictures before any picture repeats.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-HEAL-CAPTION
run('state.currentStage=2;state.inCombat=true;state.activeChest=null;state.reviewQueue=null;state.encounterMode="BOSS_SEQUENCE";state.subjects=["english"];state.term="term-1";state.tiers=[1];state.questionQueue=[];state.captionCycleSeen=new Set();state.masteredIds=new Set();globalThis.pictureCycle=[];for(let i=0;i<7;i++){const first=nextQuestion();pictureCycle.push(first.identity.group_id);state.masteredIds.add(first.identity.item_id);nextQuestion();nextQuestion();}');check(run('new Set(pictureCycle).size===7'),'seven distinct Tier 1 pictures appear before repeats even when later parts are unmastered');
// Objective: Verify Stage 2 uses the purple shadow skin for every Daddy pose without reversing already-left-facing attacks.
// Expected output: consistent tint, correct idle/carrot/booger orientation, and unchanged friendly Daddy rendering.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-EVIL-DADDY-LOOK
run("globalThis.daddyLookActor=actorSprite;globalThis.daddyLookDraws=[];actorSprite=(key,pos,w,h,options)=>daddyLookDraws.push({key,options});state.currentStage=2;state.inCombat=true;state.activeChest=null;state.reviewQueue=null;state.activeMonster={id:'evil_daddy',hp:20,maxHp:20};state.encounterEnemies=null;state.party.forEach(h=>{h.hp=7;h.maxHp=7;h.isFainted=false;h.skipTurns=0;});motion.actor='enemy';motion.phase='charge';motion.kind='rush';motion.hitsEnemy=false;");
for(const pose of ['fat_daddy','fat_daddy_carrot_find','fat_daddy_carrot_disgust','fat_daddy_carrot_throw','fat_daddy_booger_rush','fat_daddy_booger_trip','fat_daddy_booger_hooray']){
 sandbox.daddyLookPose=pose;run('ASSETS[daddyLookPose]={};ASSETS["evil_"+daddyLookPose]={};motion.enemyPose=daddyLookPose;daddyLookDraws.length=0;renderScene(0)');
 check(run('daddyLookDraws.some(d=>d.key==="evil_"+daddyLookPose&&d.options.actor==="enemy"&&d.options.tint===null&&d.options.flipX===false)'),'purple boss pose faces correctly: '+pose);
}
check(run('daddyLookDraws.filter(d=>d.options.actor==="daddy").every(d=>!d.options.tint)'),'friendly seated Daddy is not shadow-tinted');
run("state.currentStage=4;state.activeMonster={species:'shadow_daddy',hp:18,maxHp:18};motion.enemyPose='fat_daddy_booger_rush';daddyLookDraws.length=0;drawMazeMonster(state.activeMonster,{x:1000,y:590},{width:280,height:310},{actor:'enemy'});");check(run('daddyLookDraws[0].key==="fat_daddy_booger_rush"&&!daddyLookDraws[0].options.flipX'),'maze Shadow Daddy also keeps left-facing booger art');
check(run('shadowCharacterLook("fat_daddy",true).tint.endsWith("brightness(1.8)")'),'boss hit flash retains the purple shadow tint');
run('actorSprite=daddyLookActor;motion.enemyPose=null;motion.actor=null;motion.phase=null;state.inCombat=false');
// Objective: Exercise the new school response contracts through runtime grading and controls.
// Expected output: complete multi-selection only, exact grammar punctuation, stable matching, submit actions and number input.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Created | NK-20261219-SCHOOL-BANK
const schoolAdded=bank.tier1.filter(q=>q.identity.item_id.startsWith('school_20261219_'));
check(schoolAdded.length===156,'156 reviewed source-bound additions');
for(const q of schoolAdded){sandbox.schoolFixture=q;check(run('answerMatches(schoolFixture,schoolFixture.assessment.target_answer)'),'new school target grades correctly: '+q.identity.item_id);if(q.assessment.paper_task.kind==='set'){sandbox.schoolPartial=q.assessment.target_answer.split(' | ')[0];sandbox.schoolExtra=q.assessment.target_answer+' | '+q.assessment.wrong_answers[0];check(!run('answerMatches(schoolFixture,schoolPartial)')&&!run('answerMatches(schoolFixture,schoolExtra)'),'missing or extra selections do not pass: '+q.identity.item_id);}}
run("globalThis.schoolGrammar=ALL_QUESTIONS.find(q=>q.identity.item_id==='school_20261219_english_poss_chloe_its')");check(run('answerMatches(schoolGrammar,"its")&&!answerMatches(schoolGrammar,"it’s")'),'possessive its and contraction it’s are graded differently');
run("globalThis.schoolMulti=ALL_QUESTIONS.find(q=>q.identity.item_id==='school_20261219_humanities_four_inventions');state.answerLocked=false;state.activeQuestion=schoolMulti;renderPaperTask(schoolMulti)");check(run("$('qaCustomArea').querySelectorAll('button').some(b=>b.textContent==='Check answer')"),'multi-select offers an explicit submit button');
check(run('answerMatches(schoolMulti,schoolMulti.assessment.target_answer.split(" | ").reverse().join(" | "))'),'multi-select accepts answers in either click order');
check(!bank.tier2.some(q=>['t2_hum_filial_piety_virtue_1','t2_hum_guide_dog_rule_1','t2_hum_tactile_paths_1','t2_hum_concessionary_fare_scheme_1'].includes(q.identity.item_id)),'unsupported Humanities extras are not playable');
check(!bank.tier2.filter(q=>q.identity.subject==='humanities').some(q=>/\b(May|Tom|Jason)\b/.test(q.assessment.prompt_text)),'Humanities prompts do not invent May, Tom or Jason');

// Objective: Protect child-friendly shadow balance in saved worlds and long support-heavy fights.
// Expected output: no healing/respawn during migration; finite healing/cage; at most two damage even with charge.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Created | NK-20261219-SHADOW-COMFORT
run("globalThis.shadowOld={id:'keep-id',species:'shadow_fluffy',hp:7,maxHp:25,fixedHp:25,alive:true};applyShadowKittyBalance(shadowOld);globalThis.shadowDead={id:'dead-id',species:'shadow_furry',hp:0,maxHp:25,alive:false};globalThis.shadowDeadBefore=JSON.stringify(shadowDead);applyShadowKittyBalance(shadowDead);");check(run('shadowOld.hp===7&&shadowOld.maxHp===12&&shadowOld.fixedHp===12&&shadowOld.id==="keep-id"&&JSON.stringify(shadowDead)===shadowDeadBefore'),'saved kitty cap preserves injured HP, identities and dead enemies');
run("globalThis.shadowNonKitty={species:'shadow_bull',hp:18,maxHp:18};applyShadowKittyBalance(shadowNonKitty)");check(run('shadowNonKitty.hp===18&&shadowNonKitty.maxHp===18'),'non-kitty monster health is unchanged');
run("globalThis.comfortOld={animateAction,showDaddySpeech};animateAction=async(...a)=>a[4]?.();showDaddySpeech=async()=>{};state.currentStage=4;state.activeKittyIdx=0;state.party.forEach(h=>{h.hp=100;h.maxHp=100;h.fireArmour=0;h.shield=0;h.isFainted=false;h.skipTurns=0;h.webImmunity=0;});state.activeMonster={id:'finite-heal',species:'shadow_fluffy',hp:3,maxHp:12};Math.random=()=>.65;");
for(let i=0;i<16;i++){run('state.party[0].skipTurns=0');const before=run('state.party[0].hp'),support=run('!!state.activeMonster.mirrorLastSupport');await run("executeShadowKittyTurn(state.activeMonster,'fluffy')");check(before-run('state.party[0].hp')<=2,'shadow damage remains bounded during long fight '+i);check(!support||run('state.activeMonster.mirrorMove.damage>0'),'every support move is followed by an attack '+i);}
check(run('state.activeMonster.hp===4&&state.activeMonster.mirrorHealsUsed===1'),'Shadow Fluffy heals only +1 once across sixteen turns');
run("state.activeMonster={id:'finite-cage',species:'shadow_fuzzy',hp:12,maxHp:12};state.party[0].skipTurns=0;Math.random=()=>.65;globalThis.comfortCages=0;");
for(let i=0;i<14;i++){run('state.party[0].skipTurns=0');const before=run('state.party[0].hp');await run("executeShadowKittyTurn(state.activeMonster,'fuzzy')");run('if(state.party[0].skipTurns)comfortCages++');check(before-run('state.party[0].hp')<=2,'charged heavy shadow attack cannot exceed two damage '+i);}
check(run('comfortCages===1&&state.activeMonster.mirrorCagesUsed===1'),'Shadow Fuzzy cannot repeatedly cage the party');
run('animateAction=comfortOld.animateAction;showDaddySpeech=comfortOld.showDaddySpeech;state.inCombat=false;motion.actor=null;motion.phase=null');

result.passed=count;console.log(`${count} assertions including school controls and fountains passed.`);
