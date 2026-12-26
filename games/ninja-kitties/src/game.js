'use strict';
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const $ = id => document.getElementById(id);
const ALL_QUESTIONS = expandCaptionQuestions(Object.values(MASTER_QUESTION_BANK).flat());
const LEVELS = [null,
  {title:'Castle Grounds',background:'bg_castle_battle',templates:['SCHOOL_PAPER_TASK','STORY_CLOZE_FLOW','SINGLE_PROMPT_MC','TOKEN_TAP_AND_FIX'],timed:true},
  {title:'Cursed Potato Chips Lair',background:'bg_dungeon',templates:['SCENE_CAPTION_BUILDER'],boss:'Evil Fat Daddy',timed:false},
  {title:'Cosmic Observatory',background:'bg_cosmic',templates:['SCHOOL_PAPER_TASK','PASSAGE_SCROLL_READER'],boss:'Shadow of Malakor',timed:false},
  {title:'Colossal Labyrinth',background:'bg_dungeon',templates:['SCHOOL_PAPER_TASK','STORY_CLOZE_FLOW','SINGLE_PROMPT_MC','TOKEN_TAP_AND_FIX','SCENE_CAPTION_BUILDER','PASSAGE_SCROLL_READER'],timed:true},
  {title:'Real Malakor',background:'bg_cosmic',templates:['SCHOOL_PAPER_TASK','STORY_CLOZE_FLOW','SINGLE_PROMPT_MC','TOKEN_TAP_AND_FIX','SCENE_CAPTION_BUILDER','PASSAGE_SCROLL_READER'],boss:'Malakor, the Real Dark Wizard',timed:false}
];
const state = {
  currentStage:1,inCombat:false,phase:'EXPLORE',activeKittyIdx:0,keys:0,essence:0,score:0,streakCount:0,synergyReady:false,
  party:['furry','fluffy','fuzzy'].map(id=>({id,name:id[0].toUpperCase()+id.slice(1),hp:7,maxHp:7,baseMaxHp:7,ready:false,charged:false,spirits:[],isFainted:false})),
  player:{x:200,y:340,targetX:200,targetY:340},followers:[{x:160,y:340},{x:120,y:340}],daddyFollower:{x:200,y:340},
  camera:{x:0,y:0,zoom:1},monsters:[],activeMonster:null,activeQuestion:null,questionQueue:[],
  subjects:null,term:'term-1',tiers:[1],mistakesRegistry:[],reviewQueue:null,activeChest:null,answerLocked:true,selectedSkill:'base',
  timerRemaining:0,timerDuration:0,maze:null,paused:false,battleTurn:0,action:null,feedbackContinue:null,moveResolve:null,targetResolve:null,speechReading:false,
  lastGroup:null,pendingDefeat:false,storyView:null,readingView:null,storyAnswers:{},clozeEncounter:false,encounterMode:null,trophy:false,loot:[],nearbyChest:null,trail:null,masteredIds:new Set(),pixelRatio:1,sceneToken:0
};
const ASSETS = {};
const assetStatus = {};
let lastFrame = 0;
let elapsed = 0;
const heldArrows = new Set();
const effects = [];
let simulationLast = null;
let simulationAccumulator = 0;
const motion = {actor:null,progress:0,kind:null,phase:null};
const spotlightActors=[];

// Objective: Load generated assets without geometry substitutes. Output: image/status maps and visible missing-art count.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function loadAssets() {
  for (const item of ASSET_MANIFEST.assets) {
    const img = new Image();
    assetStatus[item.key] = 'loading';
    img.onload = () => {ASSETS[item.key]=img;assetStatus[item.key]='ready';updateAssetStatus();};
    img.onerror = () => {assetStatus[item.key]='missing';updateAssetStatus();};
    img.src = EMBEDDED_ASSETS[item.key] || item.path;
  }
}
// Objective: Report art readiness. Output: truthful player-facing loading/missing status.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function updateAssetStatus() {
  const values=Object.values(assetStatus), missing=values.filter(v=>v==='missing').length;
  $('artStatus').textContent = missing ? `${missing} artwork files pending` : values.some(v=>v==='loading') ? 'Loading artwork…' : 'Artwork loaded';
}
// Objective: Randomize a copied list. Output: unbiased shuffled array without changing source data.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function shuffle(items) {
  const result=[...items];
  for(let i=result.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}
  return result;
}
// Objective: Compare child-entered answers consistently. Output: case/spacing/punctuation-normalized text.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function normalize(value) {return String(value??'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/[.,!?;:]/g,'').replace(/\s+/g,' ').trim();}
// Objective: Normalize legacy timing fields. Output: question-owned timing configuration.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function timing(question) {return questionBehavior(question).pacing;}
// Objective: Exclude unusable reading fragments. Output: whether a question has a complete available passage.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-DYK — exclude retired curriculum variants from play.
function usable(question) {
  if(!questionAllowedByPolicy(question))return false;
  if(question.presentation.layout_template==='SCENE_CAPTION_BUILDER'&&question.assessment.caption_sections?.length===3)return false;
  if(question.presentation.layout_template!=='PASSAGE_SCROLL_READER') return true;
  const passage=question.presentation.context?.full_passage||'';
  return passage.length>180 && !passage.includes('...') && !passage.includes('…');
}
// Objective: Match selected subjects and exactly one term across every question source.
// Expected output: true only for included subjects and the selected term; no cross-term fallback.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-FOCUS
function matchesStudyFocus(question){return (state.subjects===null||state.subjects.includes(question.identity.subject))&&question.identity.term===state.term;}
// Objective: Display all/individual/multiple subject choices and mutually exclusive terms.
// Expected output: tap-friendly controls populated from the bank plus existing maths chest content.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-FOCUS
function setupStudyFocus(){
  const subjects=[...new Set(['english','maths',...ALL_QUESTIONS.map(q=>q.identity.subject)])].sort(),terms=[...new Set(['term-1','term-2',...ALL_QUESTIONS.map(q=>q.identity.term).filter(Boolean)])].sort();
  const choices=$('subjectChoices');choices.replaceChildren();
  const allLabel=element(choices,'label','','subject-choice'),all=element(allLabel,'input');all.type='checkbox';all.checked=state.subjects===null;all.id='allSubjects';element(allLabel,'span','All subjects');
  const inputs=subjects.map(subject=>{const label=element(choices,'label','','subject-choice'),input=element(label,'input');input.type='checkbox';input.value=subject;input.checked=state.subjects===null||state.subjects.includes(subject);element(label,'span',subject==='maths'?'Maths':subject.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase()));return input;});
  all.onchange=()=>{if(!studyFocusEditable())return;inputs.forEach(input=>input.checked=all.checked);state.subjects=all.checked?null:[];studyFocusChanged();};
  inputs.forEach(input=>input.onchange=()=>{if(!studyFocusEditable())return;const selected=inputs.filter(node=>node.checked).map(node=>node.value);all.checked=selected.length===subjects.length;state.subjects=all.checked?null:selected;studyFocusChanged();});
  const select=$('termSelect');select.replaceChildren();terms.forEach(term=>{const option=element(select,'option',term.replaceAll('-',' ').replace(/^./,c=>c.toUpperCase()));option.value=term;});
  if(ALL_QUESTIONS.some(q=>q.identity.term===null)){const option=element(select,'option','Unassigned');option.value='unassigned';}
  select.value=state.term??'unassigned';select.onchange=()=>{if(!studyFocusEditable())return;state.term=select.value==='unassigned'?null:select.value;studyFocusChanged();};updateStudyFocusControls();
}
// Objective: Preserve active battle/review turns while allowing recovery from an empty selection.
// Expected output: focus changes only outside encounters or at an empty-content screen.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-FOCUS
function studyFocusEditable(){return !state.inCombat||state.phase==='NO_CONTENT';}
// Objective: Keep selection controls and available-content status consistent with active gameplay.
// Expected output: controls lock during encounters; empty subjects/terms are explained without fallback.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-FOCUS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HOME — home tier choice and explicit history clearing.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — synchronize restored focus with visible checkboxes/selects.
function updateStudyFocusControls(){
  $('subjectChoices').querySelectorAll('input').forEach(input=>input.checked=input.id==='allSubjects'?state.subjects===null:state.subjects===null||state.subjects.includes(input.value));$('termSelect').value=state.term??'unassigned';$('tierSelect').value=state.tiers.length===3?'all':String(state.tiers[0]||1);
  $('subjectChoices').querySelectorAll('input').forEach(input=>input.disabled=!studyFocusEditable());$('termSelect').disabled=!studyFocusEditable();$('tierSelect').disabled=!studyFocusEditable();
  const count=ALL_QUESTIONS.filter(q=>matchesStudyFocus(q)&&state.tiers.includes(q.identity.tier)&&usable(q)).length;
  const maths=matchesStudyFocus({identity:{subject:'maths',term:'term-1'}});
  $('studyFocusStatus').textContent=state.subjects?.length===0?'Pick at least one subject.':count+' complete bank questions'+(maths?' · Maths available in maze chests.':'.')+(count===0?' No matching bank questions; choose another subject or term.':'');
}
// Objective: Discard stale question sequences and chest caches after a study-focus change.
// Expected output: next question, chest and review selection respect the new exact scope.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-FOCUS
function studyFocusChanged(){
  state.questionQueue=[];state.lastGroup=null;state.clozeEncounter=false;state.storyView=null;state.readingView=null;state.storyAnswers={};state.maze?.chests.forEach(chest=>delete chest.question);
  if(state.inCombat&&state.phase==='NO_CONTENT')loadQuestion(state.activeChest?chestQuestion(state.activeChest):nextQuestion());
  updateStudyFocusControls();persistCampaign();
}
// Objective: Respect subject, term and tier, preferring existing timed questions for a quick castle fight.
// Expected output: Matching level questions or standalone items in quick mode, with an untimed fallback.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-FOCUS — respect selected subject/term scope.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function questionPool() {
  const templates=LEVELS[state.currentStage].templates,pool=ALL_QUESTIONS.filter(q=>matchesStudyFocus(q)&&state.tiers.includes(q.identity.tier)&&usable(q)),preferred=pool.filter(q=>templates.includes(q.presentation.layout_template));
  if(state.inCombat&&state.activeMonster?.quick){
    const single=pool.filter(q=>questionBehavior(q).sequence.mode==='STANDALONE'&&
      ['SINGLE_PROMPT_MC','TOKEN_TAP_AND_FIX','SCHOOL_PAPER_TASK'].includes(q.presentation.layout_template));
    const timed=single.filter(q=>questionBehavior(q).pacing.timer_mode==='COUNTDOWN_BAR');
    return timed.length?timed:single;
  }
  return preferred.length?preferred:pool;
}
// Objective: Preserve ordered story/passages and avoid immediate group repeats. Output: next question or null.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-TURNS
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — recipient healing/armour and ordered picture turns.
function nextQuestion() {
  if(state.reviewQueue) return state.reviewQueue.shift() || null;
  if(!state.questionQueue.length){
    let pool=questionPool();
    if(state.inCombat&&state.encounterMode==='SINGLE')pool=pool.filter(q=>questionBehavior(q).sequence.mode==='STANDALONE');
    if(state.inCombat&&state.encounterMode==='GROUP')pool=pool.filter(q=>q.presentation.layout_template==='SINGLE_PROMPT_MC'&&questionBehavior(q).sequence.mode==='STANDALONE');
    if(!pool.length)return null;
    if(pool.every(q=>q.assessment.caption_part)){state.captionCycleSeen??=new Set();const fresh=pool.filter(q=>!state.captionCycleSeen.has(q.identity.group_id));if(fresh.length)pool=fresh;else state.captionCycleSeen.clear();}
    const unseen=pool.filter(q=>!state.masteredIds.has(q.identity.item_id));if(unseen.length)pool=unseen;
    const groups=[...new Set(pool.map(q=>q.identity.group_id))];
    const alternatives=groups.filter(id=>id!==state.lastGroup);
    const group=shuffle(alternatives.length?alternatives:groups)[0];
    state.lastGroup=group;if(pool.find(q=>q.identity.group_id===group)?.assessment.caption_part){state.captionCycleSeen??=new Set();state.captionCycleSeen.add(group);}
    const selectedMembers=pool.filter(q=>q.identity.group_id===group);
    const members=selectedMembers[0]?.assessment.caption_part?questionPool().filter(q=>q.identity.group_id===group):selectedMembers;
    state.questionQueue=questionBehavior(members[0]).sequence.mode==='IN_ORDER'?members.sort((a,b)=>questionBehavior(a).sequence.order_index-questionBehavior(b).sequence.order_index):[shuffle(members)[0]];
    if(!state.questionQueue.length) return null;
  }
  return state.questionQueue.shift();
}
// Objective: Create accessible UI elements with safe text. Output: appended node with optional action.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function element(parent,tag,text,className='',action=null) {
  const node=document.createElement(tag);node.textContent=text;node.className=className;
  if(action)node.onclick=action;
  parent.appendChild(node);return node;
}
// Objective: Resolve the authored erroneous token using supplied metadata or grammar pairs. Output: unique token index, otherwise -1.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function proofreadingIndex(question,tokens) {
  const explicit=question.assessment.error_token_index;
  if(Number.isInteger(explicit)) return explicit;
  if(question.assessment.error_phrase){const matches=tokens.map((word,i)=>({word:normalize(word),i})).filter(({word})=>word===normalize(question.assessment.error_phrase));if(matches.length===1)return matches[0].i;}
  const pairs={is:['are','am'],are:['is','am'],am:['is','are'],was:['were'],were:['was'],has:['have'],have:['has'],does:['do'],do:['does']};
  const target=normalize(question.assessment.target_answer);
  const candidates=tokens.map((word,i)=>({word:normalize(word),i})).filter(({word})=>(pairs[target]||[]).includes(word));
  if(candidates.length===1)return candidates[0].i;
  // Missing token-location data must not silently certify a different token.
  return -1;
}
// Objective: Render HP, skills and progression. Output: state-derived HUD with no duplicated game rules.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HUD
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-FOCUS — respect selected subject/term scope.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function updateHud() {
  updateStudyFocusControls();
  $('tierSelect').disabled=state.inCombat&&state.phase!=='NO_CONTENT';
  $('stageIndicator').textContent=(state.campaignMapId?CAMPAIGN_MAPS.find(m=>m.id===state.campaignMapId).name:LEVELS[state.currentStage].title)+(state.practice?' · Practice':'');
  $('keysCount').textContent=state.inCombat&&state.activeMonster?.quick?'Quick battle':`Keys ${state.keys}/3 · Essence ${state.essence} · Score ${state.score}`;
  $('partyHud').replaceChildren();
  state.party.forEach((hero,i)=>{
    const chip=element($('partyHud'),'div','','kitty-chip'+(i===state.activeKittyIdx&&state.inCombat?' active-turn':''));
    element(chip,'strong',hero.name);element(chip,'span',`${hero.hp}/${hero.maxHp} HP${hero.isFainted?' · Resting':''}${hero.charged?' · Charged':''}`);
    const meter=element(chip,'progress','');meter.max=hero.maxHp;meter.value=hero.hp;meter.setAttribute('aria-label',hero.name+' health');
  });
  $('streak').textContent=`Synergy ${state.streakCount}/5`;
  $('skills').replaceChildren();
  if(state.inCombat&&!state.activeChest&&!state.reviewQueue&&state.phase==='CHOOSE_MOVE'){
    const hero=state.party[state.activeKittyIdx];
    for(const [key,label] of skillOptions(hero)){
      const button=element($('skills'),'button',label,'small-btn'+(state.selectedSkill===key?' chosen':''),()=>{if(button.disabled)return;if(state.phase!=='CHOOSE_MOVE'||!state.moveResolve||(key!=='synergy'&&!WORLD_CONFIG.combat.moves[hero.id][key]?.normal&&!hero.ready)||(key==='synergy'&&!state.synergyReady))return;state.selectedSkill=key;const resolve=state.moveResolve;state.moveResolve=null;state.phase='RESOLVING';updateHud();resolve(true);});
      button.disabled=key==='synergy'?!state.synergyReady:!WORLD_CONFIG.combat.moves[hero.id][key].normal&&!hero.ready;
      if(key==='charge'&&!state.party.some(kitty=>kitty.id!=='fuzzy'&&!kitty.isFainted&&!kitty.charged))button.disabled=true;
      if(!magicMoveAllowed(hero,WORLD_CONFIG.combat.moves[hero.id][key])||(key==='synergy'&&state.party.some(h=>h.isFainted||h.magicSeal)))button.disabled=true;
      button.title=hero.magicSeal?'Magic sealed this turn — Scratch and potions still work.':button.disabled?'Earn a special with a normal attack; ×2 also needs an unpowered, awake ally.':'';
    }
  }
  if(state.phase==='CHOOSE_MOVE'&&(state.inventory?.potions||0)>0){const bag=element($('skills'),'button','Potion +3 HP ('+state.inventory.potions+')','primary-action',usePreAttackPotion);bag.disabled=!!state.itemUsed||state.party.every(h=>h.hp===h.maxHp);}
  $('enemyStatus').textContent=state.inCombat&&state.activeMonster&&!state.activeChest&&!state.reviewQueue?`${state.activeMonster.name}: ${state.activeMonster.hp}/${state.activeMonster.maxHp} HP${state.activeMonster.hasFartClone?' · Clone shield':''}`:'';
  $('minimapWrapper').hidden=state.currentStage!==4;
}
// Objective: Declare curriculum skill choices. Output: per-character selectable actions.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — display the same damage calculation used at impact.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ATTACK-AUDIT — audited damage, dual-mode monsters and picture zoom lifecycle.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — integrate saved level/stat calculations.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — recipient healing/armour and ordered picture turns.
function skillOptions(hero) {
  const options=Object.entries(WORLD_CONFIG.combat.moves[hero.id]).map(([key,move])=>{
    let label=move.label;
    if(move.damage)label=label.replace(move.damage+' HP',heroAttackDamage(hero,move)+' HP'+(hero.charged&&move.style!=='melee'?' ×2':''));
    if(move.heal)label=label.replace('+'+move.heal+' HP','+'+heroHealPower(hero)+' HP')+(move.wallChance?' · 20% Fire Wall':'');
    if(move.armour)label='Fire Armour ('+fireArmourPower(hero)+' damage absorbed on next hit)';
    if(move.requiresMagic&&hero.magicSeal)label+=' · Magic sealed';
    if(move.shield)label=(hero.id==='furry'?'Fire Wall':'Ice Wall')+' ('+move.shield+' melee blocks, '+(hero.id==='furry'?fireWallDamage(hero):iceWallDamage(hero))+' contact damage'+')';
    return [key,label];
  });
  if(state.synergyReady)options.push(['synergy','Squad Attack ('+groupAttackDamage()+' HP)']);
  return options;
}

// Objective: Present readable feedback and await one explicit continuation. Output: resolved promise after Continue.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
function feedback(message,tone=null) {
  paintFeedback(message,tone||(/^(Correct!|Chest unlocked!)/.test(message)?'correct':/missed/i.test(message)?'miss':'incorrect'));$('continueButton').hidden=false;$('continueButton').disabled=false;
  return new Promise(resolve=>{state.feedbackContinue=resolve;});
}
// Objective: Clear continuation before invoking it. Output: at most one resolved pending feedback action.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function continueFeedback() {
  const resolve=state.feedbackContinue;if(!resolve)return;
  state.feedbackContinue=null;$('continueButton').hidden=true;resolve();
}
// Objective: Wait for animation timing. Output: a promise resolved after the supplied interval.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function delay(ms) {return new Promise(resolve=>setTimeout(resolve,ms));}
// Objective: Choreograph one readable action with actor-only focus. Output: charge/dash/impact/recovery and queued painted effect.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-SQUAD — elemental squad choreography; damage/unlock unchanged.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — Black Hole, random summons and turn-consuming low-HP heal.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — recipient healing/armour and ordered picture turns.
async function animateAction(actor,effect,target,kind='strike',onImpact=null) {
  const scene=state.sceneToken,t={...WORLD_CONFIG.animation};
  if(actor==='fuzzy'&&kind==='thunder_rush'||actor==='enemy'&&state.activeMonster?.species==='shadow_fuzzy'&&state.activeMonster.mirrorMove?.style==='thunder_rush'){t.chargeMs+=500;t.travelMs=650;}
  if(actor==='furry'&&kind==='cast:elemental')t.travelMs=500;
  if(actor==='furry'&&kind==='cast:special')t.travelMs=650;
  if(kind==='cast:heal'||kind==='cast:fireheal')t.impactMs=1000;
  if(actor==='fluffy'&&kind==='cast:elemental')t.impactMs+=1000;
  if(actor==='enemy'&&['cast:blackhole','cast:shadow_heal'].includes(kind))t.impactMs=1200;
  if(actor==='squad'&&kind==='cast:synergy'){t.travelMs=650;t.impactMs=1000;}
  motion.timeline=t;motion.actor=actor;motion.kind=kind;motion.phase='anticipation';
  motion.start=performance.now();motion.progress=0;
  await delay(t.anticipationMs);if(scene!==state.sceneToken)return;
  motion.phase='charge';const circle=actor==='enemy'&&kind==='cast:blackhole'?{key:'vfx_black_hole',x:target.x,y:target.y,width:620,height:220,stretch:true,life:t.chargeMs/1000,max:t.chargeMs/1000}:null;if(circle)effects.push(circle);await delay(t.chargeMs);if(circle){const i=effects.indexOf(circle);if(i>=0)effects.splice(i,1);}if(scene!==state.sceneToken)return;
  motion.phase='travel';const travelling=travelSpellArt(actor,kind,target,t.travelMs/1000);await delay(t.travelMs);for(const visual of travelling){const at=effects.indexOf(visual);if(at>=0)effects.splice(at,1);}if(scene!==state.sceneToken)return;
  motion.phase='impact';const visuals=impactSpellArt(actor,effect,target,kind,t.impactMs/1000);if(onImpact)onImpact();sfx.play(effect==='vfx_puff'?'fart':'slash');
  await delay(t.impactMs);for(const visual of visuals){const at=effects.indexOf(visual);if(at>=0)effects.splice(at,1);}if(scene!==state.sceneToken)return;
  motion.phase='recovery';await delay(t.recoveryMs);if(scene!==state.sceneToken)return;
  motion.actor=null;motion.kind=null;motion.phase=null;motion.progress=0;motion.timeline=null;motion.doubleHeal=false;
  await delay(t.betweenActionsMs);
}
// Objective: Make a missed turn visible with a one-second pause, Daddy shaking, then green gas.
// Expected output: one comic fart cue before feedback; no damage applied here; cancelled scenes receive no late effect.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
async function animateDaddyFart(){
  const scene=state.sceneToken,t=WORLD_CONFIG.animation;
  await delay(t.wrongAnswerDelayMs);if(scene!==state.sceneToken)return;
  motion.actor=state.currentStage===2?'enemy':'daddy';motion.hitsHero=false;motion.kind='gas';motion.phase='charge';motion.start=performance.now();motion.progress=0;
  await delay(t.daddyShakeMs);if(scene!==state.sceneToken)return;
  motion.phase='impact';paintFeedback('Turn missed! Daddy’s gas skips this kitty’s attack.','miss');
  const pose=battlePose(state.currentStage===2?'enemy':'daddy');
  const gas={key:'vfx_puff',x:365,y:500,width:600,height:600,life:t.gasHoldMs/1000,max:t.gasHoldMs/1000,tint:'gas'};effects.push(gas);sfx.play('fart');
  await delay(t.gasHoldMs);const gasIndex=effects.indexOf(gas);if(gasIndex>=0)effects.splice(gasIndex,1);if(scene!==state.sceneToken)return;
  motion.actor=null;motion.kind=null;motion.phase=null;motion.progress=0;
}
// Objective: Reject duplicate answers and resolve one complete turn. Output: assessment, feedback, mechanics, counter and next item.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY-STORY
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-TAP
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — preserve Scratch damage and spirit-adjusted health.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-CAPTION-DAMAGE — report actual attack damage separately from counter-turn healing.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
async function submitPlayerAnswer(answer,override=null,event='wrong_answer') {
  if(state.speechReading||state.answerLocked||state.phase!=='QUESTION')return;
  state.answerLocked=true;state.phase='RESOLVING';state.timerRemaining=0;
  const scene=state.sceneToken,question=state.activeQuestion, hero=state.party[state.activeKittyIdx];
  const correct=override??answerMatches(question,answer),penalty=questionPenalty(question,event);
  if(correct&&question.presentation.layout_template==='STORY_CLOZE_FLOW'){state.storyAnswers[question.identity.item_id]=question.assessment.target_answer;renderCloze(question,false);}
  if(correct)state.masteredIds.add(question.identity.item_id);
  $('qaConsole').querySelectorAll('button,input').forEach(node=>node.disabled=true);
  if(!correct){
    const record={question,chosenAnswer:answer,correctAnswer:question.assessment.target_answer,provenance:question.identity.provenance,explanation:question.assessment.why_it_is_right,time:new Date().toISOString()};
    if(!state.reviewQueue)state.mistakesRegistry.push(record);
    saveMistakes();state.streakCount=0;
  }
  if(state.activeChest){
    let reward='';
    if(correct){state.activeChest.opened=true;state.score+=50;revealAdjacentBiome(state.activeChest);reward=grantChestReward(state.activeChest);}
    else state.activeChest.cooldown=3;
    await feedback(`${correct?'Chest unlocked! +50 points and an adjacent biome revealed. '+reward:'Try this chest again when you are ready.'} ${question.assessment.why_it_is_right}`);
    if(scene!==state.sceneToken)return;
    state.activeChest=null;state.inCombat=false;state.phase='EXPLORE';$('qaConsole').hidden=true;updateHud();return;
  }
  if(state.reviewQueue){
    if(correct){state.mistakesRegistry=state.mistakesRegistry.filter(m=>m.question.identity.item_id!==question.identity.item_id);saveMistakes();}
    await feedback(`${correct?'Correct!':'Keep practising.'} ${answerFeedback(question)}`);
    if(scene!==state.sceneToken)return;
    if(!correct)state.reviewQueue.push(question);
    loadQuestion(nextQuestion());return;
  }
  if(correct){
    state.streakCount=Math.min(5,state.streakCount+1);if(state.streakCount>=5)state.synergyReady=true;
    if(!await chooseHeroMove(hero)||scene!==state.sceneToken)return;
    await performHeroAction(hero);if(scene!==state.sceneToken)return;
  }else{
    if(penalty.daddy_fart_vfx){
      await animateDaddyFart();
      if(scene!==state.sceneToken)return;
      await showDaddySpeech(state.currentStage===2?'The shadow potato chips make Evil Daddy toot!':'Oops! Daddy had too many chips… TOOT!');
    }
  }
  updateHud();
  await feedback(`${correct?'Correct! '+(state.heroActionNote||''):'Incorrect.'} ${answerFeedback(question)}`,correct?'correct':'incorrect');
  if(scene!==state.sceneToken)return;
  if(encounterDefeated()){await endCombatVictory();return;}
  if(correct)await executeEnemyTurn();
  else if(penalty.action!=='DADDY_FART_SICK_PENALTY')await executeEnemyTurn(penalty.damage_to_hero,penalty.action);
  if(scene!==state.sceneToken)return;
  if(encounterDefeated()){await endCombatVictory();return;}
  await maybeDaddyCarrot(hero);if(scene!==state.sceneToken)return;
  if(state.party.every(k=>k.hp<=0)){await restAndRetry();return;}
  finishKittyOpportunity(hero);rotateKitty();loadQuestion(nextQuestion());
}
// Objective: Let the child choose an unlocked move only after a correct answer.
// Expected output: untimed clickable move controls; resolves once on selection or false on navigation, with no attack before selection.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-TURNS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function chooseHeroMove(hero,preserveItem=false){
  if(!preserveItem)state.itemUsed=false;state.phase='CHOOSE_MOVE';state.timerRemaining=0;state.timerDuration=0;$('speedBarTrack').hidden=true;
  $('qaPromptBanner').textContent='Correct! Choose '+hero.name+"'s move."+(hero.magicSeal?' Magic sealed this turn — Scratch and potions still work.':'');
  return new Promise(resolve=>{state.moveResolve=resolve;updateHud();persistCampaign();});
}
// Objective: Apply the selected unlocked skill once. Output: damage, defense, charge, healing or skipped counter state.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-TAP
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HUD
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-DAMAGE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-SQUAD — elemental squad choreography; damage/unlock unchanged.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — preserve Scratch damage and spirit-adjusted health.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-CAPTION-DAMAGE — report actual attack damage separately from counter-turn healing.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — integrate saved level/stat calculations.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-03 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261103-KEYBOARD — keep basic lightning rush separate from Thunder Pounce sphere.

// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — recipient healing/armour and ordered picture turns.
async function performHeroAction(hero) {
  state.heroActionNote='';
  const scene=state.sceneToken;
  const requested=WORLD_CONFIG.combat.moves[hero.id][state.selectedSkill];
  const skill=state.selectedSkill==='synergy'&&state.synergyReady?'synergy':requested&&(requested.normal||hero.ready)?state.selectedSkill:'base';
  if(skill==='synergy'){await performGroupAttack();return;}
  const move=WORLD_CONFIG.combat.moves[hero.id][skill]||WORLD_CONFIG.combat.moves[hero.id].base;
  if(!magicMoveAllowed(hero,move))return;
  if((move.damage||move.skipCounter)&&!await chooseEnemyTarget())return;if(scene!==state.sceneToken)return;
  let recipient=hero,healRecipients=null;
  if(move.healTargets){healRecipients=[];for(let i=0;i<move.healTargets;i++){const kitty=await chooseAllyTarget('Fire Heal: choose kitty '+(i+1)+' of '+move.healTargets+'.',h=>!healRecipients.includes(h));if(scene!==state.sceneToken)return;if(!kitty){if(await chooseHeroMove(hero,true)&&scene===state.sceneToken)await performHeroAction(hero);return;}healRecipients.push(kitty);}}
  if(move.armour){recipient=await chooseAllyTarget('Choose a kitty for Fire Armour until their next hit.',h=>h.hp>0);if(scene!==state.sceneToken)return;if(!recipient){if(await chooseHeroMove(hero,true)&&scene===state.sceneToken)await performHeroAction(hero);return;}}
  if(move.charge){recipient=await choosePowerTarget();if(!recipient||scene!==state.sceneToken)return;}
  if(!move.normal)hero.ready=false;motion.hitsEnemy=move.damage>0;motion.doubleHeal=!!(move.heal&&hero.charged);
  let applied=false;
  const impact=()=>{
    if(applied||scene!==state.sceneToken)return;applied=true;
    if(move.heal){const amount=heroHealPower(hero),targets=healRecipients||state.party;healKitties(targets,amount);state.heroActionNote=(healRecipients?'Fire Heal: ':'Heal Squad: ')+targets.map(h=>h.name).join(', ')+' · up to +'+amount+' HP each.';if(hero.charged)hero.charged=false;if(move.wallChance&&Math.random()<move.wallChance){hero.shield=1;hero.shieldKind='fire';state.heroActionNote+=' Fire Wall appeared!';}}
    if(move.shield){state.heroActionNote=(hero.id==='furry'?'Fire Wall':'Ice Wall')+': '+move.shield+' melee block'+(move.shield===1?'':'s')+'.';hero.shield=move.shield;hero.shieldKind=hero.id==='fluffy'?'ice':'fire';}
    if(move.armour){recipient.fireArmour=fireArmourPower(hero);state.heroActionNote='Fire Armour protects '+recipient.name+' for '+recipient.fireArmour+' HP on their next hit.';}
    if(move.charge){recipient.charged=true;state.heroActionNote=recipient.name+' gets ×2 on the next elemental attack or heal.';}
    if(move.skipCounter){state.activeMonster.skipCounter=true;state.heroActionNote=state.activeMonster.name+' will miss its next action.';}
    if(move.damage){const doubled=hero.charged&&move.style!=='melee',amount=heroAttackDamage(hero,move);if(doubled){hero.charged=false;effects.push({key:'vfx_lightning',...battleTarget('enemy'),width:300,height:560,stretch:true,life:0.6,max:0.6});}const before=state.activeMonster.hp;damageEnemy(amount,move.school||'physical',true,false,move.delivery);const removed=before-state.activeMonster.hp;
      state.heroActionNote=move.label.split(' (')[0]+(doubled?' ×2':'')+': '+(removed===amount?amount+' damage.':removed+' HP removed ('+amount+' attack power).');
    }
    if(move.normal)hero.ready=true;
  };
  motion.fireHealTargets=healRecipients?.map(h=>battleTarget('active',state.party.indexOf(h)))||null;
  await animateAction(hero.id,move.effect,move.charge||move.armour?battleTarget('active',state.party.indexOf(recipient)):move.heal?battleTarget('active'):move.target==='self'?battleTarget('active'):battleTarget('enemy'),['thunder_rush','lightning_rush'].includes(move.style)?move.style:move.style==='melee'?'scratch':move.healTargets?'cast:fireheal':'cast:'+skill,impact);
  if(scene===state.sceneToken)motion.fireHealTargets=null;
  if(scene===state.sceneToken&&!applied)impact();
}
// Objective: Respect the one-hit clone barrier. Output: clone removal or bounded enemy HP reduction.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
function damageEnemy(amount,school='physical',direct=true,quiet=false,delivery=null) {
  const enemy=state.activeMonster;
  if(direct&&enemy.shield>0&&(delivery==='melee'||school==='physical')){enemy.shield--;if(enemy.shieldKind==='fire')damageHero(state.party[state.activeKittyIdx],1,'fire');effects.push({text:'BLOCK',...battleTarget('enemy'),life:1.2,max:1.2});return;}
  if(enemy.hasFartClone){enemy.hasFartClone=false;effects.push({key:'vfx_puff',...battleTarget('clone'),life:0.6,max:0.6});sfx.play('fart');return;}
  const before=enemy.hp,result=resolveDamage(enemy,amount,school,direct);
  if(result.blocked||result.immune)effects.push({text:result.immune?'IMMUNE':'BLOCK −'+result.blocked,...battleTarget('enemy'),life:1.2,max:1.2});
  if(before>0&&enemy.hp===0){enemy.alive=false;awardMonsterProgress(enemy);}
  if(!quiet&&before>enemy.hp)effects.push({text:'−'+(before-enemy.hp)+' HP',damage:true,...battleTarget('enemy'),life:0.9,max:0.9});
}
// Objective: Resolve boss gimmicks and one interleaved counter. Output: enemy state and hero HP without attacking resting kitties.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-CAPTION-DAMAGE — report actual attack damage separately from counter-turn healing.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — Black Hole, random summons and turn-consuming low-HP heal.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ATTACK-AUDIT — audited damage, dual-mode monsters and picture zoom lifecycle.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — integrate saved level/stat calculations.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-SHADOW-CREATIONS — carry authored projectile tint.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Renamed | NK-20261102-CAMPAIGN — executeEnemyTurn → executeSingleEnemyTurn; grouped/wizard orchestration now lives in battle-rules.js.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
async function executeSingleEnemyTurn(damage=1,penaltyAction=null) {
  const scene=state.sceneToken,enemy=state.activeMonster,hero=state.party[state.activeKittyIdx];state.battleTurn++;
  if(enemy.skipCounter){enemy.skipCounter=false;await showDaddySpeech('Lightning Cage! The enemy misses its whole turn.');updateHud();return;}
  const mirror=WORLD_CONFIG.maze.monsterProfiles[enemy.species]?.mirrorHero;if(['furry','fluffy','fuzzy'].includes(mirror)){await executeShadowKittyTurn(enemy,mirror);return;}
  if(enemy.id==='dark_wizard'&&enemy.hp>0&&enemy.hp<WORLD_CONFIG.combat.wizard.healThreshold&&Math.random()<WORLD_CONFIG.combat.wizard.healChance){
    motion.hitsHero=false;let healed=0;let applied=false;
    await animateAction('enemy','vfx_heal',battleTarget('enemy'),'cast:shadow_heal',()=>{if(applied||scene!==state.sceneToken)return;applied=true;const previous=enemy.hp;enemy.hp=Math.min(enemy.maxHp,enemy.hp+WORLD_CONFIG.combat.wizard.healAmount);healed=enemy.hp-previous;updateHud();});
    if(scene!==state.sceneToken)return;
    await showDaddySpeech('Malakor uses Shadow Heal: +'+healed+' HP!');return;
  }
  if((enemy.id==='evil_daddy'||enemy.species==='shadow_daddy')&&state.battleTurn%4===0){await evilDaddyCarrot();return;}
  if((enemy.id==='evil_daddy'||enemy.species==='shadow_daddy')&&state.battleTurn%3===2&&!enemy.hasFartClone){
    await animateAction('enemy','vfx_puff',battleTarget('clone'),'cast:summon');if(scene!==state.sceneToken)return;enemy.hasFartClone=true;await showDaddySpeech('Evil Daddy summons a one-hit Fart Clone!');updateHud();return;
  }
  const summon=enemy.id==='dark_wizard'&&state.battleTurn%WORLD_CONFIG.animation.summonEveryTurns===2;
  const summonSpecies=summon?WORLD_CONFIG.combat.wizard.summonSpecies[Math.floor(Math.random()*WORLD_CONFIG.combat.wizard.summonSpecies.length)]:null;
  const summonProfile=summon?WORLD_CONFIG.maze.monsterProfiles[summonSpecies]:null;
  const monsterMove=summon?chooseMonsterAttack(summonSpecies):WORLD_CONFIG.maze.monsterProfiles[enemy.species]?chooseMonsterAttack(enemy.species):null;
  if(monsterMove&&!summon){enemy.attackMode=monsterMove.attack;enemy.attackDamage=monsterMove.damage;enemy.effectKey=monsterMove.effect;enemy.effectTint=monsterMove.tint||null;}
  const blackHole=enemy.id==='dark_wizard'&&!summon&&state.battleTurn%3===0&&Math.floor(state.battleTurn/3)%2===1;
  const rushing=monsterMove?monsterMove.attack==='melee':state.currentStage===4?enemy.attackMode==='melee':enemy.id!=='dark_wizard'||state.battleTurn%3===1;
  const attackDamage=monsterMove?monsterMove.damage:blackHole?WORLD_CONFIG.combat.wizard.blackHoleDamage:damage;
  if(summon){motion.summonedSpecies=summonSpecies;motion.summonedAttack=monsterMove;}
  const trip=(enemy.id==='evil_daddy'||enemy.species==='shadow_daddy')&&Math.random()<WORLD_CONFIG.combat.evilDaddyTripChance,miss=!trip&&Math.random()<heroDodgeChance(hero);
  const firewall=rushing?state.party.find(kitty=>kitty.shieldKind==='fire'&&kitty.shield>0):null,icewall=rushing?state.party.find(kitty=>kitty.shieldKind==='ice'&&kitty.shield>0):null,wall=fireWallPose(),barrier=firewall||icewall;
  const target=barrier&&!trip?{x:wall.x,y:wall.y-wall.height*0.5}:battleTarget('active');
  let applied=false,outcome='',tripHealed=0,reflected=0;motion.hitsHero=!trip&&!miss&&!barrier;
  const impact=()=>{
    if(applied||scene!==state.sceneToken)return;applied=true;
    if(trip){const previous=enemy.hp;enemy.hp=Math.min(enemy.maxHp,enemy.hp+1);tripHealed=enemy.hp-previous;motion.enemyPose='fat_daddy_booger_trip';outcome='trip';return;}
    if(miss){paintFeedback('The enemy missed! No HP lost.','miss');effects.push({text:'MISS!',...battleTarget('active'),life:1.2,max:1.2});outcome='miss';return;}
    if(barrier){
      if(firewall)firewall.shield--;if(icewall)icewall.shield--;
      if(!summon){const previous=enemy.hp,burn=firewall?fireWallDamage(firewall):0,frost=icewall?iceWallDamage(icewall):0;if(burn>0)damageEnemy(burn,'fire',false);if(frost>0)damageEnemy(frost,'ice',false);reflected=previous-enemy.hp;}
      outcome=firewall?'firewall':'shield';updateHud();return;
    }
    damageHero(hero,(enemy.id==='evil_daddy'||enemy.species==='shadow_daddy')?WORLD_CONFIG.combat.evilDaddyDamage:monsterMove?monsterMove.damage:attackDamage,monsterMove?.school||(rushing?'physical':'shadow'),!!monsterMove?.web);
    if(hero.isFainted)hero.restingPosition={x:state.player.x,y:state.player.y};updateHud();
  };
  if((enemy.id==='evil_daddy'||enemy.species==='shadow_daddy'))motion.enemyPose='fat_daddy_booger_rush';
  motion.blockedAtX=barrier&&!trip?wall.x:null;
  if(summon){
    await showDaddySpeech('Malakor summons '+summonProfile.name+'!');if(scene!==state.sceneToken)return;
    await animateAction('enemy','vfx_puff',battleTarget('summon'),'cast:summon');if(scene!==state.sceneToken)return;
    motion.summon=true;await animateAction('summon',monsterMove.effect,target,rushing?'rush':'cast:summoned',impact);if(scene!==state.sceneToken)return;motion.summon=false;motion.summonedSpecies=null;motion.summonedAttack=null;
  }else{
    if(blackHole){await showDaddySpeech('Malakor casts Black Hole!');if(scene!==state.sceneToken)return;}
    const effect=monsterMove?monsterMove.effect:blackHole?'vfx_black_hole':(enemy.id==='evil_daddy'||enemy.species==='shadow_daddy')?'vfx_booger':enemy.id==='dark_wizard'&&!rushing?'vfx_magic_column':'vfx_slash';
    await animateAction('enemy',effect,trip?battleTarget('enemy'):target,trip?'booger-trip':blackHole?'cast:blackhole':rushing?'rush':'cast:spell',impact);
  }
  if(scene!==state.sceneToken)return;
  if(!applied)impact();motion.blockedAtX=null;
  if(outcome==='trip'){
    motion.enemyPose='fat_daddy_booger_hooray';effects.push({text:tripHealed?'+'+tripHealed+' HP':'Full HP',heal:true,...battleTarget('enemy'),life:1.1,max:1.1});await showDaddySpeech(tripHealed?'Hooray! Daddy healed +'+tripHealed+' HP!':'Hooray! Daddy is already at full HP!');
  }else if(outcome==='miss')await delay(WORLD_CONFIG.combat.missDisplayMs);
  else if(outcome==='firewall')await showDaddySpeech(rushing&&!summon?(icewall?'Fire Wall and Ice Wall block the rush: ':'Fire Wall blocks the rush: ')+reflected+' contact damage!':summon?'Fire Wall stops the summoned monster!':'Fire Wall blocks the spell!');
  else if(outcome==='shield')await showDaddySpeech('Ice Wall blocks the attack!'+(reflected?' '+reflected+' contact damage.':''));
  if(scene===state.sceneToken)motion.enemyPose=null;
}
// Objective: Select the next conscious party member. Output: active index skipping all fainted members.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function rotateKitty() {
  for(let i=1;i<=3;i++){const index=(state.activeKittyIdx+i)%3;if(state.party[index].hp>0){state.activeKittyIdx=index;return;}}
}
// Objective: Restore party health and revive fainted members. Output: bounded HP and updated faint flags.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — share bounded healing for all or selected recipients.
function healParty(amount) {healKitties(state.party,amount);}
// Objective: Heal only the selected distinct kitties and revive fainted recipients.
// Expected output: capped actual HP gains, healing labels and refreshed HUD; other kitties are untouched.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-HEAL-CAPTION
function healKitties(kitties,amount){for(const hero of new Set(kitties)){const before=hero.hp;hero.hp=Math.min(hero.maxHp,hero.hp+amount);hero.isFainted=hero.hp===0;if(!hero.isFainted)hero.restingPosition=null;if(hero.hp>before)effects.push({text:'+'+(hero.hp-before)+' HP',heal:true,...battleTarget('active',state.party.indexOf(hero)),life:1.2,max:1.2});}updateHud();}
// Objective: Start one encounter and bind level-compatible questions. Output: clean encounter state without overwriting source monster metadata.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-TAP
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-12-19 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261219-SHADOW-COMFORT — gently cap legacy and campaign kitty shadows on entry.
function startCombatWithMonster(monster) {
  $('interactFountain').hidden=true;state.nearbyFountain=null;
  if(state.inCombat)return;
  state.encounterEnemies=monster.groupId?state.monsters.filter(e=>e.groupId===monster.groupId&&e.hp>0):[monster];
  encounterEnemies().forEach(applyShadowKittyBalance);applyShadowKittyBalance(monster);state.inCombat=true;heldArrows.clear();$('interactChest').hidden=true;state.activeMonster=monster;state.activeMonster.maxHp??=monster.hp;state.activeMonster.name??='Shadow Beast';
  state.phase='QUESTION';state.battleTurn=0;state.selectedSkill='base';state.questionQueue=[];state.encounterMode=null;
  state.activeKittyIdx=state.party.findIndex(k=>k.hp>0);
  if(state.activeKittyIdx<0){restAndRetry();return;}
  state.storyView=null;state.readingView=null;state.storyAnswers={};
  restoreCarriedQuestions();
  if(!state.questionQueue.length&&monster.questionGroup)state.questionQueue=questionPool().filter(q=>q.identity.group_id===monster.questionGroup).sort((a,b)=>(a.engine_binding.sequence?.order_index||1)-(b.engine_binding.sequence?.order_index||1));
  const first=nextQuestion();if(first){monster.questionGroup=first.identity.group_id;state.lastGroup=first.identity.group_id;}
  state.clozeEncounter=!!first&&questionBehavior(first).hp.mode==='TOTAL_ITEMS_MATCH';
  state.encounterMode=state.clozeEncounter?'GROUP':first&&questionBehavior(first).sequence.mode==='STANDALONE'?'SINGLE':'BOSS_SEQUENCE';
  if(first){const hp=questionBehavior(first).hp;monster.hp=monster.fixedHp??(state.clozeEncounter?questionBehavior(first).sequence.total_items:hp.hp_value);monster.maxHp=monster.hp;}
  loadQuestion(first);
}
// Objective: End victory and route campaign progression. Output: despawn/reward or next stage after readable boss defeat.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY-STORY
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — integrate saved level/stat calculations.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
async function endCombatVictory() {
  const scene=state.sceneToken,enemy=state.activeMonster;carryRemainingQuestions();for(const member of encounterEnemies()){member.alive=false;awardMonsterProgress(member);} enemy.alive=false;state.party.forEach(hero=>{hero.shield=0;hero.charged=false;hero.fireArmour=0;hero.magicSeal=0;hero.skipTurns=0;});effects.length=0;state.answerLocked=true;state.phase='VICTORY';sfx.play('fanfare');
  if(enemy.quick){
    $('skills').replaceChildren();$('qaOptionsGrid').replaceChildren();$('qaCustomArea').replaceChildren();
    $('qaPromptBanner').textContent='Castle cleared!';
    $('continueButton').textContent='Back to Mini Games';
    await feedback('You beat the '+enemy.name+'!', 'correct');
    if(scene===state.sceneToken)location.assign('../trail/index.html');
    return;
  }
  if(enemy.isKeyholder)state.keys++;else state.essence++;
  if(state.currentStage===1)state.loot.push({key:enemy.isKeyholder?'golden_key':'shadow_essence',x:enemy.x,y:enemy.y,life:2});
  if(state.currentStage===5)state.trophy=true;
  effects.push({key:'vfx_puff',...battleTarget('enemy'),life:0.7,max:0.7,tint:'dark'});
  if(state.currentStage===2||state.currentStage===3||state.currentStage===5){
    await feedback(state.currentStage===2?'The shadow potato chip curse breaks! Daddy is himself again. “Chloe! Kitties! Malakor kidnapped me and fed me those shadow chips. Let’s stop him together!”':state.currentStage===5?'The real Malakor is defeated! The Golden Paw Trophy is yours!':'Only a shadow! The real Malakor waits beyond the three mazes.');
    if(scene!==state.sceneToken)return;
    state.inCombat=false;$('qaConsole').hidden=true;if(state.currentStage===5){if(!state.practice){state.campaign.realDefeated=true;state.campaign.lastStage=5;persistCampaign();}showHome();return;}if(state.currentStage===3&&state.campaignMode){state.campaign.shadowDefeated=true;await launchCampaignMap(0);}else await enterStage(state.currentStage+1);
  }else{state.inCombat=false;state.phase='EXPLORE';$('qaConsole').hidden=true;await showDaddySpeech(enemy.isKeyholder?'You found a Golden Key!':'Shadow Essence collected!');}
  if(state.currentStage===4&&state.campaignMapId&&state.monsters.every(m=>!m.alive)){if(!state.practice&&!state.campaign.completed.includes(state.campaignMapId))state.campaign.completed.push(state.campaignMapId);updateCampaignControls();await showDaddySpeech('Maze cleared! Tap Continue to the next area when you are ready.');}
  persistCampaign();
  if(state.levelUpNotice){const notice=state.levelUpNotice;state.levelUpNotice=null;await showDaddySpeech(notice);}
  updateHud();
}
// Objective: Provide a non-punitive retry when the whole squad rests. Output: revived party and reset encounter after acknowledgement.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY-STORY
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-STATS — full retry heal respects equipped maximum health.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
async function restAndRetry() {
  const scene=state.sceneToken;
  state.answerLocked=true;state.phase='REST';
  await feedback(state.currentStage===2?'The kitties need a rest. They share snacks from their adventure bag. Continue to retry with full health.':'The kitties need a rest. Daddy shares emergency snacks. Continue to retry this encounter with full health.');
  if(scene!==state.sceneToken)return;
  healParty(Math.max(...state.party.map(kitty=>kitty.maxHp)));const enemy=state.activeMonster;for(const member of encounterEnemies()){member.hp=member.maxHp;member.alive=true;}enemy.hp=enemy.maxHp;enemy.hasFartClone=false;enemy.barrierUsed=false;enemy.skipCounter=false;
  state.party.forEach(k=>{k.ready=false;k.charged=false;k.shield=0;k.fireArmour=0;k.magicSeal=0;k.skipTurns=0;});state.streakCount=0;state.synergyReady=false;state.inCombat=false;startCombatWithMonster(enemy);if(state.campaignMode&&state.campaign?.boss?.enemies?.some(e=>e.id===enemy.id&&e.hp>0))resumeEncounter(state.campaign.boss);persistCampaign();
}
// Objective: Set one stage and reset spatial/encounter state. Output: exploration or gated boss introduction.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY-STORY
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HOME — preserve the Home tier selection.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — Black Hole, random summons and turn-consuming low-HP heal.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ATTACK-AUDIT — audited damage, dual-mode monsters and picture zoom lifecycle.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
async function enterStage(number) {
  closePictureZoom();
  if(!LEVELS[number])return;
  const scene=++state.sceneToken;state.moveResolve?.(false);state.moveResolve=null;state.targetResolve?.(null);state.targetResolve=null;state.speechReading=false;$('speechBubble').hidden=true;motion.actor=null;motion.phase=null;motion.timeline=null;motion.doubleHeal=false;motion.groupTargets=null;motion.aoe=false;motion.summon=false;motion.summonedSpecies=null;motion.summonedAttack=null;motion.daddyAction=null;motion.enemyPose=null;motion.blockedAtX=null;
  state.party.forEach(h=>{h.fireArmour=0;h.shield=0;h.magicSeal=0;h.skipTurns=0;h.charged=false;});state.encounterEnemies=null;state.currentStage=number;state.synergyReady=false;state.streakCount=0;state.clozeEncounter=false;state.encounterMode=null;state.storyView=null;state.readingView=null;state.storyAnswers={};state.inCombat=false;state.activeChest=null;state.reviewQueue=null;state.questionQueue=[];state.phase='EXPLORE';
  const world=worldDefinition(number);
  state.player={...world.spawn,targetX:world.spawn.x,targetY:world.spawn.y};state.nearbyChest=null;state.nearbyFountain=null;$('interactFountain').hidden=true;state.trail=null;heldArrows.clear();$('interactChest').hidden=true;
  state.followers=[{x:state.player.x,y:state.player.y},{x:state.player.x,y:state.player.y}];state.daddyFollower={x:state.player.x,y:state.player.y};state.camera={x:0,y:0,zoom:world.zoom};
  $('qaConsole').hidden=true;updateHud();
  if(number===4&&state.campaignMapId){const map=CAMPAIGN_MAPS.find(m=>m.id===state.campaignMapId),savedRaw=!state.practice&&state.campaign.maps[map.id],saved=savedRaw?JSON.parse(JSON.stringify(savedRaw)):null;const generated=saved||generateCampaignWorld(map);state.maze=generated.maze;state.monsters=generated.monsters;if(saved?.player)state.player={...saved.player,path:[]};initializeFollowerFormation();revealPlayerVision();if(saved?.encounter)resumeEncounter(saved.encounter);persistCampaign();updateCampaignControls();return;}
  if(number===4){state.maze=generateMaze(WORLD_CONFIG.maze.cols,WORLD_CONFIG.maze.rows);state.monsters=createMazeMonsters(state.maze);initializeFollowerFormation();revealPlayerVision();showDaddySpeech('Explore the halls! Find '+state.maze.chests.length+' chests and watch for stronger shadow monsters.');return;}
  if(number===1){
    const raw=state.campaignMode&&state.campaign?.maps.castle_world,saved=raw?JSON.parse(JSON.stringify(raw)):null;state.monsters=saved?.monsters||createCastleMonsters();if(saved){state.keys=saved.keys||0;state.player={...saved.player,path:[]};}initializeFollowerFormation();if(saved?.encounter)resumeEncounter(saved.encounter);persistCampaign();return;
  }
  state.phase='INTRO';state.inCombat=true;state.answerLocked=true;$('qaConsole').hidden=false;
  const enemy={id:number===2?'evil_daddy':number===5?'real_dark_wizard':'dark_wizard',wizardForm:number===2?null:number===5?'real':'shadow',name:LEVELS[number].boss,hp:number===2?20:WORLD_CONFIG.combat.wizard.forms[number===5?'real':'shadow'].hp,maxHp:number===2?20:WORLD_CONFIG.combat.wizard.forms[number===5?'real':'shadow'].hp,fixedHp:number===2?20:WORLD_CONFIG.combat.wizard.forms[number===5?'real':'shadow'].hp,alive:true,hasFartClone:false,barrierUsed:false};
  state.activeMonster=enemy;
  $('qaPromptBanner').textContent=number===2?'Malakor has kidnapped Daddy and fed him shadow potato chips! The cursed chips turned him evil. Save Daddy by breaking the curse!':'Welcome to the Cosmic Observatory! Show Malakor your reading skills.';
  $('qaCustomArea').replaceChildren();$('qaOptionsGrid').replaceChildren();$('speedBarTrack').hidden=true;
  $('continueButton').hidden=true;await delay(2000);if(scene!==state.sceneToken)return;await feedback(number===2?'Save Daddy — break the shadow potato chip curse!':'Face Malakor!');
  if(scene!==state.sceneToken)return;
  state.inCombat=false;startCombatWithMonster(enemy);if(state.campaignMode&&state.campaign?.boss?.enemies?.some(e=>e.id===enemy.id&&e.hp>0))resumeEncounter(state.campaign.boss);persistCampaign();
}
// Objective: Carve a connected two-lane maze with broad halls. Expected output: two-cell-wide corridors separated by walls, fog masks, six halls, eighteen reachable chests and disabled future feature slots.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-MAZE-LANES — two-tile corridors on a three-tile stride preserve walls and dodging space.
function generateMaze(cols,rows) {
  const laneWidth=WORLD_CONFIG.maze.corridorWidth,stride=laneWidth+1;
  const cellCols=Math.floor((cols-1)/stride),cellRows=Math.floor((rows-1)/stride);
  const grid=Array.from({length:rows},()=>Array(cols).fill(1)),visited=new Set(['0,0']),stack=[[0,0]],degrees=new Map();
  const carve=(c,r)=>{for(let y=0;y<laneWidth;y++)for(let x=0;x<laneWidth;x++)grid[r+y][c+x]=0;};
  carve(1,1);
  while(stack.length){
    const [c,r]=stack[stack.length-1],directions=shuffle([[1,0],[-1,0],[0,1],[0,-1]]);
    const step=directions.find(([dx,dy])=>c+dx>=0&&c+dx<cellCols&&r+dy>=0&&r+dy<cellRows&&!visited.has((c+dx)+','+(r+dy)));
    if(!step){stack.pop();continue;}
    const nc=c+step[0],nr=r+step[1],from=c+','+r,to=nc+','+nr;
    const left=1+Math.min(c,nc)*stride,top=1+Math.min(r,nr)*stride;
    for(let y=top;y<=1+Math.max(r,nr)*stride+laneWidth-1;y++)for(let x=left;x<=1+Math.max(c,nc)*stride+laneWidth-1;x++)grid[y][x]=0;
    degrees.set(from,(degrees.get(from)||0)+1);degrees.set(to,(degrees.get(to)||0)+1);
    visited.add(to);stack.push([nc,nr]);
  }
  const size=WORLD_CONFIG.maze.tileSize,biomes=WORLD_CONFIG.maze.biomes,chests=[];
  for(let zone=0;zone<biomes.length;zone++){
    const biome=biomes[zone],cells=[];
    for(let r=0;r<cellRows;r++)for(let c=0;c<cellCols;c++){
      const x=1+c*stride,y=1+r*stride;
      if((x>5||y>5)&&biomeForX(x*size+size/2).key===biome.key)cells.push({c:x,r:y,leaf:degrees.get(c+','+r)===1});
    }
    const leaves=shuffle(cells.filter(cell=>cell.leaf)),others=shuffle(cells.filter(cell=>!cell.leaf));
    const candidates=[...leaves,...others].slice(0,WORLD_CONFIG.maze.chestsPerBiome).map(cell=>[cell.c,cell.r]);
    if(candidates.length<WORLD_CONFIG.maze.chestsPerBiome)throw new Error('Not enough connected chest locations in '+biome.key);
    shuffle(candidates).slice(0,WORLD_CONFIG.maze.chestsPerBiome).forEach(([c,r],i)=>{
      const index=chests.length,puzzleType=i<4?['RIDDLE','P2_MATH_PROBLEM','CURRICULUM_QUESTION','P2_MATH_PROBLEM'][i]:'CURRICULUM_QUESTION';
      const multiply=i===3,first=3+zone,second=2+i;
      chests.push({id:`chest_${index}`,x:c*size+size/2,y:r*size+size/2,biome:biome.key,biomeIndex:zone,puzzleType,opened:false,cooldown:0,
        mathQuestion:multiply?`Fluffy finds ${first} chests. Each has ${second} keys. How many keys in all?`:`Fuzzy has ${12+index} stars and finds ${5+zone} more. How many stars now?`,
        mathAnswer:String(multiply?first*second:17+index+zone)});
    });
  }
  return addMazeHalls({grid,fog:Array.from({length:rows},()=>Array(cols).fill(true)),visible:Array.from({length:rows},()=>Array(cols).fill(false)),chests,cols,rows});
}
// Objective: Check traversability with a character-radius margin. Output: whether a position is inside bounds and avoids maze walls.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
function walkable(x,y) {
  const {width,height}=worldDefinition();
  if(x<20||y<20||x>width-20||y>height-20)return false;
  if(state.currentStage!==4||!state.maze)return true;
  return [[-14,-14],[14,-14],[-14,14],[14,14]].every(([dx,dy])=>state.maze.grid[Math.floor((y+dy)/80)]?.[Math.floor((x+dx)/80)]===0);
}
// Objective: Find a maze route to a clicked corridor. Output: waypoint list or an empty unreachable path.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function findPath(x,y) {
  const maze=state.maze,start=[Math.floor(state.player.x/80),Math.floor(state.player.y/80)],goal=[Math.floor(x/80),Math.floor(y/80)];
  if(!maze||maze.grid[goal[1]]?.[goal[0]]!==0)return [];
  const encode=(c,r)=>r*maze.cols+c,queue=[start],parents=new Map([[encode(...start),null]]);let head=0;
  while(head<queue.length){
    const [c,r]=queue[head++];if(c===goal[0]&&r===goal[1])break;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const nc=c+dx,nr=r+dy,key=encode(nc,nr);if(maze.grid[nr]?.[nc]===0&&!parents.has(key)){parents.set(key,[c,r]);queue.push([nc,nr]);}}
  }
  if(!parents.has(encode(...goal)))return [];
  const route=[];let cursor=goal;
  while(cursor){route.push({x:cursor[0]*80+40,y:cursor[1]*80+40});cursor=parents.get(encode(...cursor));}
  return route.reverse();
}
// Objective: Advance bounded exploration, followers, fog and encounters. Output: delta-time-based world updates.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-WALK
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
function updatePhysics(dt) {
  if(state.inCombat||state.paused)return;
  const player=state.player,world=worldDefinition();
  const scene=state.sceneToken,walkers=[player,...state.followers,state.daddyFollower,...state.monsters.filter(m=>m.alive)];
  const previous=walkers.map(entity=>({x:entity.x,y:entity.y}));
  if(heldArrows.size){
    const dx=Number(heldArrows.has('ArrowRight'))-Number(heldArrows.has('ArrowLeft')),dy=Number(heldArrows.has('ArrowDown'))-Number(heldArrows.has('ArrowUp')),distance=Math.hypot(dx,dy)||1;
    player.path=[];player.targetX=player.x+dx/distance*WORLD_CONFIG.player.speed*dt;player.targetY=player.y+dy/distance*WORLD_CONFIG.player.speed*dt;
  }else if(player.path?.length){player.targetX=player.path[0].x;player.targetY=player.path[0].y;}
  const dx=player.targetX-player.x,dy=player.targetY-player.y,dist=Math.hypot(dx,dy),step=Math.min(WORLD_CONFIG.player.speed*dt,dist);
  if(dist>0.01){const nx=player.x+dx/dist*step,ny=player.y+dy/dist*step;if(walkable(nx,player.y))player.x=nx;if(walkable(player.x,ny))player.y=ny;}
  if(player.path?.length&&Math.hypot(player.x-player.targetX,player.y-player.targetY)<1)player.path.shift();
  updateFollowerTrail();updateCamera(dt);
  if(state.currentStage===1){
    for(const monster of state.monsters){
      updateMonsterAI(monster,dt);
      if(monster.alive&&Math.hypot(player.x-monster.x,player.y-monster.y)<45){startCombatWithMonster(monster);break;}
    }
    const gate=world.gate;
    if(!state.inCombat&&Math.hypot(player.x-gate.x,player.y-gate.y)<gate.radius){
      if(state.keys>=gate.keysRequired)enterStage(2);
      else{player.targetX=Math.min(player.x,gate.x-gate.radius-20);player.targetY=player.y;showDaddySpeech('The gate needs three Golden Keys. Explore the grounds for keyholders!');}
    }
  }
  if(state.currentStage===4){for(const monster of state.monsters){updateMazeMonsterAI(monster,dt);if(monster.alive&&Math.hypot(player.x-monster.x,player.y-monster.y)<45){startCombatWithMonster(monster);break;}}}
  if(scene===state.sceneToken)walkers.forEach((entity,i)=>updateWalkAnimation(entity,previous[i],dt));
  if(state.currentStage===4&&state.maze){revealPlayerVision();updateChestPrompt(dt);}
}
// Objective: Ask a chest riddle before granting rewards. Output: active chest question without opening prematurely.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
function openTreasureChest(chest) {
  if(state.inCombat||chest.opened)return;
  $('interactFountain').hidden=true;state.nearbyFountain=null;state.activeChest=chest;state.inCombat=true;heldArrows.clear();$('interactChest').hidden=true;
  loadQuestion(chestQuestion(chest));
}
// Objective: Attach the cord and glasses in local sprite coordinates, including mirrored frames.
// Expected output: Costume details follow pose, scale, orientation and ground anchor.
// Date: 2026-12-23 (Asia/Hong_Kong) | By: Codex | Created | NK-20261223-QUEST.
function drawCostume(key, source, w, h, top) {
  const kind=key.replace(/^(evil_|mirror_)/,'');
  if(!kind.startsWith('fat_daddy')&&!kind.startsWith('fluffy'))return;
  const row=source?Math.round(source.y/source.height):0, frame=source?Math.round(source.x/source.width):0;
  ctx.save();
  ctx.translate(-w/2,top);
  ctx.scale(w/200,h/200);
  ctx.lineCap='round';
  if(kind.startsWith('fat_daddy')){
    const poses={
      fat_daddy:[96,43,24,0.025],fat_daddy_sit:[101,54,20,0.07],fat_daddy_eat:[100,54,21,.08],
      fat_daddy_carrot_find:[100,55,20,.11],fat_daddy_carrot_disgust:[124,51,18,.1],fat_daddy_carrot_throw:[118,59,19,.15],
      fat_daddy_booger_rush:[81,66,18,.08],fat_daddy_booger_trip:[62,123,20,-.03],fat_daddy_booger_hooray:[100,74,19,.06]
    };
    const pose=kind==='fat_daddy_walk'?(row===2?null:row===1?[110+(frame%2?1:0),53,18,0]:[96,frame%2?54:55,26,0]):poses[kind];
    if(pose){
      const [cx,cy,gap,tilt]=pose;
      ctx.translate(cx,cy);ctx.rotate(tilt);ctx.scale(gap/20,gap/20);
      ctx.strokeStyle='#2b2841';ctx.lineWidth=2.35;ctx.fillStyle='rgba(205,244,255,.19)';
      const side=kind==='fat_daddy_walk'&&row===1;
      for(const x of (side?[0]:[-10,10])){
        ctx.beginPath();ctx.ellipse(x,0,side?7:8,7,0,0,2*Math.PI);ctx.fill();ctx.stroke();
      }
      ctx.beginPath();
      if(side){ctx.moveTo(-7,-1);ctx.lineTo(-28,1);ctx.moveTo(7,-1);ctx.lineTo(12,1)}
      else{ctx.moveTo(-2,-1);ctx.lineTo(2,-1);ctx.moveTo(18,-1);ctx.lineTo(32,1);ctx.moveTo(-18,-1);ctx.lineTo(-21,0)}
      ctx.stroke();
    }
  }else{
    const walking=kind==='fluffy_walk';
    let cord=walking?[[71,126,105,138,139,127],[79,128,99,136,125,131],[65,122,102,134,142,121]][row]:
     ({fluffy:[74,122,104,139,146,130],fluffy_attack:[72,121,100,138,142,129],
       fluffy_power:[78,108,68,121,75,145],fluffy_faint:[77,146,74,159,77,171]})[kind];
    if(cord){
      if(walking&&frame%2)ctx.translate(0,-1.5);
      const [ax,ay,bx,by,ex,ey]=cord;
      for(const [colour,width] of [['#67212b',5.8],['#df4640',4],['#ff937f',1]]){
        ctx.strokeStyle=key.startsWith('mirror_')?'#46234b':colour;ctx.lineWidth=width;
        ctx.beginPath();ctx.moveTo(ax,ay);ctx.quadraticCurveTo(bx,by,ex,ey);ctx.stroke();
      }
    }
  }
  ctx.restore();
}

// Objective: Render an image with script motion and no shape-based replacement art. Output: sprite or a plain missing-art text label.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-WALK
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-ASSET-REVIEW
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-12-23 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261223-QUEST — draw pose accessories.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function sprite(key,x,y,w,h,options={}) {
  ctx.save();const shake=motion.actor===options.actor&&motion.kind==='gas'&&chargeSpotlightActive()?Math.sin(motion.progress*100)*4:0;ctx.translate(x+shake,y);ctx.globalAlpha=options.alpha??1;
  if(options.flipX)ctx.scale(-1,1);if(options.scale)ctx.scale(options.scale,options.scale);if(options.rotate)ctx.rotate(options.rotate);if(options.tint)ctx.filter=options.tint;
  const img=ASSETS[key];if(img){const sw=options.source?.width||img.naturalWidth||w,sh=options.source?.height||img.naturalHeight||h,fit=Math.min(w/sw,h/sh),dw=options.stretch?w:sw*fit,dh=options.stretch?h:sh*fit,top=options.grounded?-dh*(options.footAnchor??0.95):-dh/2;
    // Isolate the crouch from adjoining artwork, including the mirrored enemy version.
    const pose=key.replace(/^mirror_/,'');
    const outline=pose==='fluffy_power'?[[0,0],[82,0],[82,52],[100,52],[100,100],[0,100],[0,71],[9,71],[9,61],[0,61]]:
                  pose==='fuzzy_power'?[[0,0],[100,0],[100,100],[18,100],[18,73],[12,73],[12,61],[0,61]]:null;
    if(outline){
      ctx.beginPath();
      for(const [px,py] of outline)ctx.lineTo((px/100-.5)*dw,top+py/100*dh);
      ctx.closePath();ctx.clip();
    }
    if(options.source){const r=options.source;ctx.drawImage(img,r.x,r.y,r.width,r.height,-dw/2,top,dw,dh);}else ctx.drawImage(img,-dw/2,top,dw,dh);drawCostume(key,options.source,dw,dh,top);}
  else if(!key.startsWith('vfx_')){ctx.fillStyle='#554330';ctx.font='16px sans-serif';ctx.textAlign='center';ctx.fillText(key.replaceAll('_',' '),0,0);}
  ctx.restore();
}
// Objective: Draw a direction-aware walk frame when its sheet exists. Expected output: cropped 4×3 animation frames; honest idle fallback while the walking asset is missing.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-WALK
function walkingSprite(key,position,w,h,options={}) {
  const sheetKey=key+'_walk',sheet=ASSET_MANIFEST.assets.find(asset=>asset.key===sheetKey)?.sprite_sheet;
  const walk=position.walkAnimation||{direction:'down',frame:0,moving:false};
  if(!ASSETS[sheetKey]||!sheet){sprite(key,position.x,position.y,w,h,options);return;}
  const direction=walk.direction==='left'?'right':walk.direction,row=sheet.directions[direction]??0;
  sprite(sheetKey,position.x,position.y,w,h,{...options,footAnchor:0.9,flipX:walk.direction==='left',source:{x:(walk.moving?walk.frame:0)*sheet.frame_width,y:row*sheet.frame_height,width:sheet.frame_width,height:sheet.frame_height}});
}
// Objective: Draw an opaque environment image. Output: painted scene when available; neutral background is supplied by CSS.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
function background(key,x,y,w,h) {
  if(!ASSETS[key])return;ctx.save();ctx.drawImage(ASSETS[key],x,y,w,h);ctx.restore();
}
// Objective: Derive dash/return offsets from an animation clock. Output: readable acting-character horizontal displacement.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-SQUAD — elemental squad choreography; damage/unlock unchanged.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — ranged summons cast without rushing.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — recipient healing/armour and ordered picture turns.
function actionOffset(actor) {
  if(motion.actor!==actor&&!(motion.actor==='squad'&&['furry','fluffy','fuzzy'].includes(actor)))return 0;
  if(motion.kind==='gas'||['heal','shield','charge','cage','summon'].includes(motion.kind))return 0;
  if(['enemy','summon'].includes(actor)&&motion.kind?.startsWith('cast:'))return 0;
  const index=state.party.findIndex(hero=>hero.id===actor),enemy=battlePose(actor==='summon'?'summon':'enemy'),hero=battlePose('active',index<0?state.activeKittyIdx:index);
  if(motion.kind?.startsWith('cast:')&&index>=0&&!(motion.actor==='squad'&&actor==='fuzzy')){
    if(['cast:shield','cast:heal','cast:fireheal','cast:charge','cast:armour'].includes(motion.kind))return 0;
    const shift=Math.max(...WORLD_CONFIG.rendering.battle.party.map(p=>p.x))+80-hero.x,t=motion.timeline||WORLD_CONFIG.animation,clock=motion.progress*actionDuration(),retreat=actionDuration()-t.recoveryMs;
    return clock<t.anticipationMs?shift*clock/t.anticipationMs:clock<retreat?shift:shift*Math.max(0,1-(clock-retreat)/t.recoveryMs);
  }
  let distance=['enemy','summon'].includes(actor)?hero.x-enemy.x+(hero.width+enemy.width)*0.25:enemy.x-hero.x-(hero.width+enemy.width)*0.25;
  if(['enemy','summon'].includes(actor)&&motion.blockedAtX)distance=motion.blockedAtX+enemy.width*0.25-enemy.x;
  if(motion.kind==='booger-trip')distance*=0.5;
  const t=motion.timeline||WORLD_CONFIG.animation,total=actionDuration(),clock=motion.progress*total,launch=t.anticipationMs+t.chargeMs,impact=launch+t.travelMs,retreat=impact+t.impactMs;
  return clock<launch?0:clock<impact?distance*(clock-launch)/t.travelMs:clock<retreat?distance:distance*Math.max(0,1-(clock-retreat)/t.recoveryMs);
}
// Objective: Render the current world or battle and painted effects. Output: one canvas frame.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-DADDY-STORY
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-WALK
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-TAP
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HUD
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-LAYERS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — Black Hole, random summons and turn-consuming low-HP heal.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
function renderScene(dt) {
  spotlightActors.length=0;ctx.setTransform(state.pixelRatio,0,0,state.pixelRatio,0,0);ctx.clearRect(0,0,1280,680);
  if(state.inCombat&&!state.activeChest&&!state.reviewQueue){
    background(LEVELS[state.currentStage].background,0,0,1280,680);
    if(state.currentStage!==2){
      const daddyBob=0,daddySway=0;
      const pose=battlePose('daddy');actorSprite(motion.daddyAction|| (Math.floor(elapsed*0.8)%2?'fat_daddy_eat':'fat_daddy_sit'),{x:pose.x+daddySway,y:pose.y+daddyBob},pose.width,pose.height,{actor:'daddy',flipX:true});
    }
    state.party.map((hero,i)=>({hero,i})).reverse().forEach(({hero,i})=>{
      const pose=battlePose('active',i),pos=[pose.x,pose.y];
      const attacking=!hero.isFainted&&(motion.actor===hero.id||motion.actor==='squad'),offset=hero.isFainted?0:actionOffset(hero.id);
      const spriteKey=hero.isFainted&&ASSETS[hero.id+'_faint']?hero.id+'_faint':attacking&&(motion.kind?.startsWith('cast:')||motion.kind==='thunder_rush')&&ASSETS[hero.id+'_power']?hero.id+'_power':attacking&&ASSETS[hero.id+'_attack']?hero.id+'_attack':hero.id;
      const idleSway=!hero.isFainted?Math.sin(elapsed*2+i)*2.5:0;
      const idleBob=!hero.isFainted?Math.sin(elapsed*4+i)*3:0;
      const isHit=['enemy','summon'].includes(motion.actor)&&motion.hitsHero!==false&&motion.phase==='impact'&&!hero.isFainted&&(motion.aoe||i===state.activeKittyIdx);
      const hitShake=isHit?Math.sin(motion.progress*80)*8:attacking&&motion.phase==='charge'?Math.sin(elapsed*70)*3:0;
      const hitTint=isHit?'brightness(2) contrast(1.4)':null;
      drawSpiritOrbit(hero,{...pose,x:pos[0]+offset},false);
      actorSprite(spriteKey,{x:pos[0]+offset+idleSway+hitShake,y:pos[1]+idleBob},pose.width,pose.height,{actor:hero.id,rotate:0,tint:hitTint});
      drawSpiritOrbit(hero,{...pose,x:pos[0]+offset},true);
      drawHeroStatuses(hero,{...pose,x:pos[0]+offset});if(hero.isFainted)drawDizzyStars(hero,pose);
    });
    const key=state.currentStage===2?'fat_daddy':[3,5].includes(state.currentStage)?'dark_wizard':state.activeMonster?.species||'shadow_beast';
    const isEnemyActing=motion.actor==='enemy';
    const enemyKey=motion.enemyPose&&ASSETS[motion.enemyPose]?motion.enemyPose:(isEnemyActing&&[3,5].includes(state.currentStage)&&motion.kind==='rush'&&ASSETS.dark_wizard_rush)?'dark_wizard_rush':(isEnemyActing&&[3,5].includes(state.currentStage)&&ASSETS.dark_wizard_cast)?'dark_wizard_cast':key;
    const isEnemyHit=motion.hitsEnemy&&motion.actor&&['furry','fluffy','fuzzy','squad'].includes(motion.actor)&&motion.phase==='impact';
    const enemyHitShake=isEnemyHit?Math.sin(motion.progress*80)*12:0;
    const enemyHitTint=isEnemyHit?'brightness(2) contrast(1.4)':state.currentStage===2?'brightness(0.65) sepia(0.6) saturate(2) hue-rotate(225deg)':null;
    const enemyIdleSway=state.currentStage===2?0:Math.sin(elapsed*2.2)*2.5,enemyIdleBob=state.currentStage===2?0:Math.cos(elapsed*3)*3;
    const enemyPose=battlePose('enemy');if(state.currentStage===2)drawCursedDaddyAura(enemyPose);if(state.currentStage===4)drawMazeMonster(state.activeMonster,{x:enemyPose.x+actionOffset('enemy')+enemyHitShake+enemyIdleSway,y:enemyPose.y+enemyIdleBob},enemyPose,{actor:'enemy',tint:enemyHitTint});else drawBattleEnemy(enemyKey,{x:enemyPose.x+actionOffset('enemy')+enemyHitShake+enemyIdleSway,y:enemyPose.y+enemyIdleBob},enemyPose,{actor:'enemy',tint:enemyHitTint,...(state.currentStage===2?shadowCharacterLook(enemyKey,isEnemyHit):{})});drawLightningCage(state.activeMonster,enemyPose);drawOtherEnemies();
    if(motion.summon){const pose=battlePose('summon');drawMazeMonster({species:motion.summonedSpecies||'shadow_centipede'},{x:pose.x+actionOffset('summon'),y:pose.y},pose,{actor:'summon'});}
    if(state.activeMonster?.hasFartClone){const pose=battlePose('clone');actorSprite('fat_daddy',{x:pose.x,y:pose.y+Math.sin(elapsed*3)*5},pose.width,pose.height,{alpha:0.65,tint:'sepia(1) hue-rotate(70deg)'});}
  }else{
    ctx.save();ctx.scale(state.camera.zoom,state.camera.zoom);ctx.translate(-state.camera.x,-state.camera.y);
    if(state.currentStage===4&&state.maze)renderMaze();
    else{
      const world=worldDefinition();background('bg_castle',0,0,world.width,world.height);sprite('gate_golden',world.gate.x,world.gate.y,160,190);
      state.monsters.filter(m=>m.alive).forEach(m=>{actorSprite(m.species||'shadow_beast',m,(m.species==='shadow_centipede'?WORLD_CONFIG.rendering.exploration.centipede:WORLD_CONFIG.rendering.exploration.monster).width,(m.species==='shadow_centipede'?WORLD_CONFIG.rendering.exploration.centipede:WORLD_CONFIG.rendering.exploration.monster).height,{walking:true,scale:m.aiPhase===2?1+Math.sin(elapsed*3+m.originX)*0.02:1});});
      state.loot.forEach(drop=>sprite(drop.key,drop.x,drop.y-30,36,36,{alpha:Math.min(1,drop.life)}));
    }
    actorSprite('fat_daddy',state.daddyFollower,WORLD_CONFIG.rendering.exploration.daddy.width,WORLD_CONFIG.rendering.exploration.daddy.height,{walking:true});
    let livingIndex=0;const partyDraws=state.party.map(hero=>({hero,position:hero.isFainted?(hero.restingPosition||state.player):(livingIndex++===0?state.player:state.followers[livingIndex-2])}));partyDraws.reverse().forEach(({hero,position})=>{const size=WORLD_CONFIG.rendering.exploration.kitty;drawSpiritOrbit(hero,{...position,...size},false);actorSprite(hero.isFainted&&ASSETS[hero.id+'_faint']?hero.id+'_faint':hero.id,position,size.width,size.height,{walking:!hero.isFainted});drawSpiritOrbit(hero,{...position,...size},true);if(hero.isFainted)drawDizzyStars(hero,{...position,width:size.width,height:size.height});});ctx.restore();
    if(state.currentStage===4){
      const x=(state.player.x-state.camera.x)*state.camera.zoom,y=(state.player.y-state.camera.y)*state.camera.zoom;
      const sight=ctx.createRadialGradient(x,y,180,x,y,480);sight.addColorStop(0,'rgba(10,8,15,0)');sight.addColorStop(0.47,'rgba(10,8,15,0.55)');sight.addColorStop(1,'rgba(10,8,15,0.92)');ctx.fillStyle=sight;ctx.fillRect(0,0,1280,680);
    }
    if(state.trophy)sprite('trophy',1200,60,70,70);
  }
  renderActorHealth();positionDaddySpeech();
  if(chargeSpotlightActive()){
    ctx.save();ctx.fillStyle='rgba(9,7,18,0.68)';ctx.fillRect(0,0,1280,680);ctx.restore();
    for(const draw of spotlightActors)actorSprite(draw.key,draw.position,draw.width,draw.height,{...draw.options,aboveSpotlight:true});
  }
  drawLightningRushSphere();drawShadowRushSphere();renderCombatEffects();
}
// Objective: Render visible maze cells with generated textures and fog. Output: clearly bounded maze with text labels for missing wall art.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
function renderMaze() {
  const maze=state.maze;
  const minC=Math.max(0,Math.floor(state.camera.x/80)),maxC=Math.min(maze.cols-1,Math.ceil((state.camera.x+1280/state.camera.zoom)/80));
  const minR=Math.max(0,Math.floor(state.camera.y/80)),maxR=Math.min(maze.rows-1,Math.ceil((state.camera.y+680/state.camera.zoom)/80));
  for(let r=minR;r<=maxR;r++)for(let c=minC;c<=maxC;c++){
    if(maze.fog[r][c]){ctx.fillStyle='#262330';ctx.fillRect(c*80,r*80,80,80);continue;}
    const biome=biomeForX(c*80+40).key;const wall=maze.grid[r][c];const image=ASSETS[(wall?'wall_':'tile_')+biome];
    if(image)ctx.drawImage(image,c*80,r*80,80,80);
    else if(wall)sprite('wall_'+biome,c*80+40,r*80+40,80,80); // No generated-art substitute.
    if(!maze.visible[r][c]){ctx.fillStyle='rgba(10,8,15,0.65)';ctx.fillRect(c*80,r*80,80,80);}
  }
  state.monsters.filter(m=>m.alive&&!maze.fog[Math.floor(m.y/80)]?.[Math.floor(m.x/80)]).forEach(m=>{const profile=WORLD_CONFIG.maze.monsterProfiles[m.species];drawMazeMonster(m,m,profile,{walking:true});});
  for(const fountain of maze.fountains||[])if(!maze.fog[Math.floor(fountain.y/80)]?.[Math.floor(fountain.x/80)])sprite('healing_fountain',fountain.x,fountain.y-20,150,150,{alpha:fountain.used?.55:1});
  maze.chests.forEach(chest=>{if(!maze.fog[Math.floor(chest.y/80)][Math.floor(chest.x/80)])sprite('treasure_chest',chest.x,chest.y,90,84,{alpha:chest.opened?0.25:1});});
  renderMinimap();
}

// Objective: Draw explored topology and party marker as functional UI. Output: persistent explored minimap.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
function renderMinimap() {
  const mc=$('minimapCanvas').getContext('2d'),maze=state.maze,sx=200/maze.cols,sy=120/maze.rows;mc.fillStyle='#17131e';mc.fillRect(0,0,200,120);
  for(let r=0;r<maze.rows;r++)for(let c=0;c<maze.cols;c++)if(!maze.fog[r][c]){mc.fillStyle=maze.grid[r][c]?'#655b70':biomeForX(c*80+40).color;mc.fillRect(c*sx,r*sy,sx,sy);}
  for(const f of maze.fountains||[])if(!f.used&&!maze.fog[Math.floor(f.y/80)]?.[Math.floor(f.x/80)]){mc.fillStyle='#74edbd';mc.fillRect(f.x/80*sx-2,f.y/80*sy-2,4,4);}
  maze.chests.filter(chest=>!chest.opened&&!maze.fog[Math.floor(chest.y/80)][Math.floor(chest.x/80)]).forEach(chest=>{mc.fillStyle='#e6a84a';mc.fillRect(chest.x/80*sx-1,chest.y/80*sy-1,3,3);});
  mc.fillStyle=elapsed%1<0.5?'#fff8df':'#e9ba55';mc.fillRect(state.player.x/80*sx-1,state.player.y/80*sy-1,3,3);
}
// Objective: Drive timing and rendering from elapsed time. Output: bounded physics steps and one timeout submission per question.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function frame(timestamp) {
  requestAnimationFrame(frame);
  if(state.phase==='HOME')return;
  const dt=lastFrame?Math.min(0.05,(timestamp-lastFrame)/1000):0;lastFrame=timestamp;elapsed+=dt;
  if(motion.actor)motion.progress=Math.min(1,(performance.now()-motion.start)/actionDuration());
  if(state.campaignMode&&!state.inCombat&&elapsed-(state.lastCampaignSave||0)>5){state.lastCampaignSave=elapsed;persistCampaign();}
  try{renderScene(dt);}catch(error){$('artStatus').textContent='Scene rendering error; simulation remains active. '+error.message;}
}
// Objective: Show the same remaining time as the classic question bar.
// Expected output: Seconds rounded up and a final five-second warning.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function showAnswerTime(){
  const seconds=Math.ceil(state.timerRemaining);
  $('answerTime').textContent='Answer time · '+seconds+'s';
  $('speedBarTrack').classList.toggle('urgent',seconds<=5);
}
// Objective: Advance timers, effects and exploration at a fixed rate independently of the renderer. Expected output: one bounded simulation step.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HUD
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-COMBAT
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function updateSimulation(dt) {
  if(!document.hidden&&!state.paused&&!state.speechReading&&state.phase==='QUESTION'&&!state.answerLocked&&state.timerRemaining>0){
    const previous=Math.ceil(state.timerRemaining);
    state.timerRemaining=Math.max(0,state.timerRemaining-dt);
    $('speedBarFill').style.width=`${state.timerRemaining/state.timerDuration*100}%`;
    if(Math.ceil(state.timerRemaining)!==previous)showAnswerTime();
    if(!state.timerRemaining)submitPlayerAnswer('(timeout)',false,'timeout');
  }
  for(let i=effects.length-1;i>=0;i--){effects[i].life-=dt;if(effects[i].life<=0)effects.splice(i,1);}
  if(state.speechReading)return;
  updatePhysics(dt);
  state.loot=state.loot.filter(drop=>(drop.life-=dt)>0);
}
// Objective: Accumulate elapsed wall time into 60 Hz logic steps. Expected output: bounded catch-up without tying AI to drawing or image load success.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
function simulationTick(timestamp) {
  simulationAccumulator+=simulationLast===null?1/60:Math.max(0,Math.min(0.25,(timestamp-simulationLast)/1000));simulationLast=timestamp;
  while(simulationAccumulator>=1/60){updateSimulation(1/60);simulationAccumulator-=1/60;}
}
// Objective: Anchor Daddy dialogue above him and pause long enough for a child to read. Expected output: 3–7 second reading hold, then five seconds of retained dialogue; stale scenes cannot resume or hide a newer bubble.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HUD
async function showDaddySpeech(text){
  const scene=state.sceneToken,bubble=$('speechBubble');
  if(!bubble.hidden&&bubble.textContent===text)return;
  clearTimeout(showDaddySpeech.timer);bubble.textContent=text;bubble.hidden=false;positionDaddySpeech();state.speechReading=true;
  await delay(Math.min(7000,Math.max(3000,text.split(/\s+/).length*350)));
  if(scene!==state.sceneToken)return;
  state.speechReading=false;
  showDaddySpeech.timer=setTimeout(()=>{if(scene===state.sceneToken)bubble.hidden=true;},5000);
}
// Objective: Persist review data when local-file storage permits. Output: durable mistakes or truthful session-only status.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function saveMistakes() {try{localStorage.setItem('ninja-kitties-mistakes-v2',JSON.stringify(state.mistakesRegistry));}catch{$('storageStatus').textContent='Mistakes stored for this session only.';}}
// Objective: Restore minimally valid review records. Output: safe mistake list without trusting arbitrary local storage values.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-TAP
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-DYK — retired variants cannot hydrate from saved question copies.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — old full captions become separate review parts.
function restoreMistakes() {try{const stored=JSON.parse(localStorage.getItem('ninja-kitties-mistakes-v2')||'[]');if(Array.isArray(stored))state.mistakesRegistry=stored.filter(m=>m?.question?.identity?.item_id&&m.question.assessment&&questionAllowedByPolicy(m.question)).flatMap(m=>{const resolved=savedQuestionParts(m.question.identity.item_id);return (resolved.length?resolved:expandCaptionQuestions([m.question])).map(question=>({...m,question,correctAnswer:question.assessment.target_answer,explanation:question.assessment.why_it_is_right,provenance:question.identity.provenance}));});}catch{state.mistakesRegistry=[];}}
// Objective: Restore a useful inventory entry point using actual collected campaign state.
// Expected output: a paused, tap-closeable inventory showing real keys, essence and trophy; no invented consumables.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function toggleInventory(){
  const modal=$('inventoryModal');
  if(!modal.hidden){modal.hidden=true;state.paused=state.inventoryWasPaused??false;return;}
  if(['RESOLVING','INTRO'].includes(state.phase))return;
  state.inventoryWasPaused=state.paused;state.paused=true;heldArrows.clear();
  const content=$('inventoryContents');content.replaceChildren();
  for(const [key,label,value] of [['golden_key','Golden Keys',state.keys],['shadow_essence','Shadow Essence',state.essence],['trophy','Golden Paw Trophy',state.trophy?1:0]]){
    const row=element(content,'div','','inventory-row');
    if(ASSETS[key]){const img=element(row,'img');img.src=ASSETS[key].src;img.alt='';img.style.width='48px';img.style.height='48px';img.style.objectFit='contain';}
    element(row,'span',label+': '+value);
  }
  element(content,'p','Small healing potions: '+(state.inventory?.potions||0)+' · +3 HP to one kitty before an attack.');
  for(const hero of state.party)element(content,'p',hero.name+' spirits: '+spiritCount(hero)+'/3');
  modal.hidden=false;
}
// Objective: Present provenance and exact chosen answers. Output: modal review list without HTML injection.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-FOCUS — respect selected subject/term scope.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HOME — home tier choice and explicit history clearing.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-DYK — exclude retired saved variants.
function toggleMistakesModal() {
  const modal=$('mistakesModal');modal.hidden=!modal.hidden;state.paused=!modal.hidden;
  if(modal.hidden)return;
  $('clearMistakes').disabled=!!state.reviewQueue||!state.mistakesRegistry.length;$('clearMistakesStatus').textContent='';
  const list=$('mistakesListContainer');list.replaceChildren();
  if(!state.mistakesRegistry.some(record=>matchesStudyFocus(record.question)&&questionAllowedByPolicy(record.question)))element(list,'p','No mistakes for the selected subjects and term.');
  state.mistakesRegistry.filter(record=>matchesStudyFocus(record.question)&&questionAllowedByPolicy(record.question)).forEach(record=>{const row=element(list,'article','','mistake-row');element(row,'strong',record.question.assessment.prompt_text);element(row,'p',`Your answer: ${record.chosenAnswer} · Correct: ${record.correctAnswer}`);element(row,'p',record.explanation||'');element(row,'small',`${record.provenance?.source_doc||'Practice'} · ${record.provenance?.section||''} · ${record.provenance?.curriculum_topic||''}`);});
  $('startReview').disabled=state.inCombat||!state.mistakesRegistry.some(record=>matchesStudyFocus(record.question)&&questionAllowedByPolicy(record.question));
}
// Objective: Clear the entire mistakes history, including subjects/terms hidden by current filters.
// Expected output: empty session and saved registry, refreshed empty list; active review is protected.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HOME
function clearAllMistakes(){
  if(state.reviewQueue)return;
  state.mistakesRegistry=[];saveMistakes();
  $('mistakesListContainer').replaceChildren();element($('mistakesListContainer'),'p','No mistakes recorded. Well done!');
  $('startReview').disabled=true;$('clearMistakes').disabled=true;$('clearMistakesStatus').textContent='All mistakes cleared.';
}
// Objective: Practise only recorded errors without disturbing an active encounter. Output: untimed review queue.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-FOCUS — respect selected subject/term scope.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-DYK — exclude retired saved variants.
function startReview() {
  if(state.inCombat||!state.mistakesRegistry.some(record=>matchesStudyFocus(record.question)&&questionAllowedByPolicy(record.question)))return;
  $('mistakesModal').hidden=true;state.paused=false;state.clozeEncounter=false;state.storyView=null;state.readingView=null;state.storyAnswers={};state.reviewQueue=[...new Map(state.mistakesRegistry.filter(m=>matchesStudyFocus(m.question)&&questionAllowedByPolicy(m.question)).map(m=>[m.question.identity.item_id,m.question])).values()];
  state.inCombat=true;loadQuestion(nextQuestion());
}
// Objective: Exit a completed or cancelled review. Output: restored exploration with no combat rewards.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
function finishReview() {state.reviewQueue=null;state.inCombat=false;state.phase='EXPLORE';$('qaConsole').hidden=true;showDaddySpeech('Review finished. Keep exploring!');updateHud();}
// Objective: Bind mouse, keyboard and shell controls. Output: scaled click navigation, arrow-only movement and explicit actions.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-TURNS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HOME — home tier choice and explicit history clearing.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ATTACK-AUDIT — audited damage, dual-mode monsters and picture zoom lifecycle.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — integrate saved level/stat calculations.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-COMFORT — generated attack shells and persistent fountain recovery.
function bindControls() {
  canvas.addEventListener('click',event=>{
    sfx.init();if(state.inCombat||state.paused)return;
    const rect=canvas.getBoundingClientRect(),view=WORLD_CONFIG.viewport,world=worldDefinition();
    const x=(event.clientX-rect.left)*view.width/rect.width/state.camera.zoom+state.camera.x,y=(event.clientY-rect.top)*view.height/rect.height/state.camera.zoom+state.camera.y;
    heldArrows.clear();
    if(state.currentStage===4){
      if(state.nearbyFountain&&Math.hypot(x-state.nearbyFountain.x,y-state.nearbyFountain.y)<65){activateNearbyFountain();return;}
      if(state.nearbyChest&&Math.hypot(x-state.nearbyChest.x,y-state.nearbyChest.y)<40){activateNearbyChest();return;}
      state.player.path=findPath(x,y);return;
    }
    state.player.targetX=Math.max(20,Math.min(world.width-20,x));state.player.targetY=Math.max(20,Math.min(world.height-20,y));
  });
  window.addEventListener('keydown',event=>{
    if(!$('characterModal').hidden){if(event.key==='Escape'){event.preventDefault();toggleCharacters();}else if(event.key==='Tab'){const buttons=[...$('characterModal').querySelectorAll('button')].filter(button=>!button.disabled),index=buttons.indexOf(document.activeElement);event.preventDefault();buttons[(index+(event.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus?.();}return;}
    if(!$('pictureModal').hidden){if(event.key==='Escape'){event.preventDefault();closePictureZoom();}else if(event.key==='Tab'){event.preventDefault();$('closePicture').focus?.();}return;}
    if(/INPUT|TEXTAREA|SELECT/.test(event.target.tagName)||state.inCombat||state.paused)return;
    if(event.code==='Space'&&state.nearbyFountain){event.preventDefault();activateNearbyFountain();return;}
    if(event.code==='Space'&&state.nearbyChest){event.preventDefault();activateNearbyChest();return;}
    if(!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(event.key))return;
    event.preventDefault();heldArrows.add(event.key);state.player.path=[];
  });
  window.addEventListener('keyup',event=>heldArrows.delete(event.key));
  window.addEventListener('blur',()=>{heldArrows.clear();state.player.targetX=state.player.x;state.player.targetY=state.player.y;});
  $('restartCampaign').onclick=restartCampaign;$('homeBag').onclick=toggleInventory;$('continueCampaign').onclick=continueCampaign;$('parentPractice').onchange=updateCampaignControls;for(let i=0;i<3;i++)$('campaignMap'+i).onclick=()=>launchCampaignMap(i,!!$('parentPractice').checked);$('realWizardButton').onclick=()=>launchRealWizard(!!$('parentPractice').checked);$('nextMapButton').onclick=advanceCampaignMap;
  window.addEventListener('beforeunload',persistCampaign);
  $('characterButton').onclick=toggleCharacters;$('homeCharacters').onclick=toggleCharacters;$('closeCharacters').onclick=toggleCharacters;
  $('characterModal').onclick=event=>{if(event.target===$('characterModal'))toggleCharacters();};
  $('interactFountain').onclick=activateNearbyFountain;$('interactChest').onclick=activateNearbyChest;$('homeButton').onclick=showHome;$('inventoryButton').onclick=toggleInventory;$('closeInventory').onclick=toggleInventory;
  for(let number=1;number<=4;number++)$('level'+number).onclick=()=>launchLevel(number);
  $('closePicture').onclick=closePictureZoom;$('pictureModal').onclick=event=>{if(event.target===$('pictureModal'))closePictureZoom();};
  $('continueButton').onclick=continueFeedback;$('mistakesButton').onclick=toggleMistakesModal;$('closeMistakes').onclick=toggleMistakesModal;$('startReview').onclick=startReview;$('clearMistakes').onclick=clearAllMistakes;
  $('exitReview').onclick=()=>{if(state.reviewQueue&&!state.answerLocked)finishReview();};
  $('tierSelect').onchange=()=>{if(!studyFocusEditable())return;state.tiers=$('tierSelect').value==='all'?[1,2,3]:[Number($('tierSelect').value)];studyFocusChanged();};
}
// Objective: Restore the requested level index and cancel the departed encounter. Expected output: four direct level choices; mistakes remain available in memory/storage.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HOME — home tier choice and explicit history clearing.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-WIZARD — Black Hole, random summons and turn-consuming low-HP heal.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ATTACK-AUDIT — audited damage, dual-mode monsters and picture zoom lifecycle.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function showHome() {
  persistCampaign();if(state.practice||state.campaignMode)restoreCampaign();state.practice=false;state.campaignMode=false;state.campaignMapId=null;closePictureZoom();
  state.sceneToken++;state.paused=true;state.phase='HOME';state.storyView=null;state.readingView=null;state.inCombat=false;state.answerLocked=true;
  state.activeChest=null;state.reviewQueue=null;state.moveResolve?.(false);state.moveResolve=null;state.targetResolve?.(null);state.targetResolve=null;state.speechReading=false;$('speechBubble').hidden=true;heldArrows.clear();motion.actor=null;motion.phase=null;motion.timeline=null;motion.doubleHeal=false;motion.groupTargets=null;motion.aoe=false;motion.summon=false;motion.summonedSpecies=null;motion.summonedAttack=null;motion.daddyAction=null;motion.enemyPose=null;motion.blockedAtX=null;effects.length=0;
  const pending=state.feedbackContinue;state.feedbackContinue=null;if(pending)pending();
  $('gameApp').hidden=true;$('homePage').hidden=false;$('qaConsole').hidden=true;$('mistakesModal').hidden=true;$('inventoryModal').hidden=true;$('interactChest').hidden=true;updateStudyFocusControls();updateCampaignControls();
}
// Objective: Jump directly into a selected level without replaying earlier stages. Expected output: fresh healthy party and selected stage, preserving the mistakes record.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-MAPS
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-11-06 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261106-PRACTICE-XP — checkpoint the campaign before practice changes health/maps.
function launchLevel(number) {
  if(!LEVELS[number])return;
  if(!state.practice)persistCampaign();
  state.practice=true;state.campaignMode=false;state.campaignMapId=null;Object.assign(WORLD_CONFIG.maze,JSON.parse(JSON.stringify(ORIGINAL_MAZE_RULES)));state.paused=false;state.keys=number===1?0:3;state.score=0;state.essence=0;state.streakCount=0;state.synergyReady=false;state.trophy=false;state.loot=[];
  state.party.forEach(hero=>{hero.hp=hero.maxHp;hero.isFainted=false;hero.ready=false;hero.charged=false;hero.shield=0;hero.restingPosition=null;});
  $('homePage').hidden=true;$('gameApp').hidden=false;enterStage(number);
}
// Objective: Offer one short battle using the original castle rules, study focus and practice rewards.
// Expected output: A three-HP encounter, with a return link to Mini Games, separate from campaign saves.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function quickCastleBattle(){
  launchLevel(1);
  const monster=shuffle(state.monsters)[0];
  monster.quick=true;
  monster.fixedHp=3;
  $('homeButton').textContent='Mini Games';
  $('homeButton').onclick=()=>location.assign('../trail/index.html');
  startCombatWithMonster(monster);
}

// Objective: Initialize the self-contained shell. Output: playable campaign with truthful art/data status.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Change: Created | ID: NK-20261030-CODE
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261030-MAPS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-FOCUS — respect selected subject/term scope.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-PROGRESSION — integrate saved level/stat calculations.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function startGame() {
  setupStudyFocus();restoreMistakes();restoreSpiritLoadout();restoreProgression();restoreCampaign();configureCanvas();bindControls();loadAssets();showHome();
  state.simulationHandle=setInterval(()=>simulationTick(performance.now()),1000/60);requestAnimationFrame(frame);
  if(typeof location!=='undefined'&&new URLSearchParams(location.search).get('quick')==='castle')quickCastleBattle();
}
startGame();
