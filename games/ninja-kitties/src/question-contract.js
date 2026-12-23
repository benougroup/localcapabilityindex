'use strict';
// Objective: Resolve declarative item behavior against the active registry. Expected output: one validated, tap-only contract; invalid combinations fail visibly rather than being guessed.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-CONTRACT
function questionBehavior(question) {
  const template=question.presentation.layout_template,spec=QUESTION_TYPES.templates[template];
  if(!spec)throw new Error('Unsupported question template: '+template);
  const interaction=question.interaction||{},format=interaction.answer_format||spec.default_format,input=interaction.input_mechanism||spec.formats[format];
  if(spec.formats[format]!==input)throw new Error('Question answer format does not match its input controls.');
  const engine=question.engine_binding||{};
  return {template,format,input,optionCount:interaction.option_count??spec.option_count??0,correctionCount:interaction.correction_option_count??spec.correction_option_count??0,
    selection:interaction.selection_constraints||{max_selections:1,allow_backspace:false,allow_clear:false},pacing:engine.pacing||{timer_mode:spec.timer_seconds?'COUNTDOWN_BAR':'UNTIMED',duration_seconds:spec.timer_seconds},
    sequence:engine.sequence||{mode:'STANDALONE',order_index:1,total_items:1},hp:engine.monster_hp_coupling||{mode:'STATIC_ENCOUNTER_HP',hp_value:3},penalty:engine.penalty_hook||{action:'ENEMY_COUNTER_ATTACK',damage_to_hero:1,hero_turn_skip:false,daddy_fart_vfx:false}};
}
// Objective: Resolve the exact failed interaction event. Expected output: item-owned action, damage and visual flags, with no unconditional fart override.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-CONTRACT
function questionPenalty(question,event='wrong_answer') {
  const hook=questionBehavior(question).penalty;return hook.events?.[event]||hook;
}
// Objective: Resolve battle feet anchors from maintained layout data. Expected output: hero/enemy/clone/support geometry in logical viewport coordinates.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-CONTRACT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
function battlePose(role,index=state.activeKittyIdx) {
  const layout=WORLD_CONFIG.rendering.battle;
  if(role==='enemy'&&encounterEnemies().length>1)return groupEnemyPose(state.activeMonster);
  if(role==='enemy')return layout.enemies[state.activeMonster?.species||state.activeMonster?.id]||layout.enemies.shadow_beast;
  if(role==='summon')return layout.summon;
  if(role==='clone')return layout.clone;if(role==='daddy')return layout.daddy;return layout.party[index];
}
// Objective: Place effects on a body's center above its feet. Expected output: effects track the currently sized actor instead of stale high-screen constants.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-CONTRACT
function battleTarget(role,index=state.activeKittyIdx) {const pose=battlePose(role,index);return {x:pose.x,y:pose.y-pose.height*0.52};}
// Objective: Add a soft grounding cue without replacing illustrated entities. Expected output: a subtle, fading contact shadow under the feet.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-CONTRACT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-GROUNDING
function contactShadow(x,y,width) {
  ctx.save();ctx.translate(x,y+2);ctx.scale(1,0.28);const radius=width/2,gradient=ctx.createRadialGradient(0,0,0,0,0,radius);
  gradient.addColorStop(0,'rgba(25,20,18,0.42)');gradient.addColorStop(0.6,'rgba(25,20,18,0.20)');gradient.addColorStop(1,'rgba(25,20,18,0)');ctx.fillStyle=gradient;ctx.fillRect(-radius,-radius,width,width);ctx.restore();
}
// Objective: Render an actor at a foot anchor, with natural proportions and shadow. Expected output: a grounded static pose or walk frame at the configured size.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-CONTRACT
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-GROUNDING
function actorSprite(key,position,width,height,options={}) {
  if(chargeSpotlightActive()&&focusedActor(options.actor)&&!options.aboveSpotlight){spotlightActors.push({key,position,width,height,options});return;}
  contactShadow(position.x,position.y,width*0.85);
  const anchor=ASSET_MANIFEST.assets.find(asset=>asset.key===key)?.anchor_y||0.95;
  const settings={...options,grounded:true,footAnchor:options.footAnchor??anchor};
  if(options.walking)walkingSprite(key,position,width,height,settings);else sprite(key,position.x,position.y,width,height,settings);
}

// Objective: Share one attack clock across choreography and dash geometry. Expected output: total milliseconds excluding the inter-action pause.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-SPIRITS
function actionDuration(){const t=motion.timeline||WORLD_CONFIG.animation;return t.anticipationMs+t.chargeMs+t.travelMs+t.impactMs+t.recoveryMs;}
// Objective: Limit darkness to the charge-up phase of a real battle. Expected output: a boolean; travel and impact immediately restore the scene.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-MOTION
function chargeSpotlightActive(){return state.inCombat&&!state.activeChest&&!state.reviewQueue&&!!motion.actor&&motion.phase==='charge';}
// Objective: Identify actors painted above the charge overlay. Expected output: only the current actor, or all three heroes for a squad strike.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-MOTION
function focusedActor(actor){return !!actor&&(actor===motion.actor||(motion.actor==='squad'&&['furry','fluffy','fuzzy'].includes(actor)));}
// Objective: Select real centipede animation frames for battle travel and attacks. Expected output: grounded sprites with idle fallback when an optional sheet is unavailable.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-MOTION
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-GROUNDING
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-DADDY-BAKED — use browser-independent, left-facing purple boss art.
function drawBattleEnemy(key,position,pose,options){
  // Boss art has baked purple colour and facing, including on browsers without Canvas filters.
  if(state.currentStage===2&&ASSETS['evil_'+key]){actorSprite('evil_'+key,position,pose.width,pose.height,{...options,flipX:false,tint:null});return;}
  if(key!=='shadow_centipede'){actorSprite(key,position,pose.width,pose.height,options);return;}
  const acting=motion.actor===options.actor,travel=acting&&['travel','recovery'].includes(motion.phase),attack=acting&&!travel;
  const sheetKey=attack?'shadow_centipede_attack':'shadow_centipede_walk',sheet=ASSET_MANIFEST.assets.find(a=>a.key===sheetKey)?.sprite_sheet;
  if(!ASSETS[sheetKey]||!sheet){actorSprite(key,position,pose.width,pose.height,{...options,flipX:true});return;}
  const frame=attack?Math.min(sheet.columns-1,motion.phase==='impact'?2:motion.phase==='charge'?1:0):travel?Math.floor(elapsed*sheet.fps)%sheet.columns:0;
  const row=attack?0:sheet.directions.right;
  actorSprite(sheetKey,position,pose.width,pose.height,{...options,flipX:true,source:{x:frame*sheet.frame_width,y:row*sheet.frame_height,width:sheet.frame_width,height:sheet.frame_height},footAnchor:0.9});
}

// Objective: Keep instruction language separate from the actual assessed sentence.
// Expected output: two display strings; authored answers and grading text remain untouched.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HUD
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-CAPTION-DAMAGE — picture questions never expose the authored sentence clue.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — show the current caption part without the full answer.
function questionDisplayParts(question){
  if(question.assessment.caption_part){const section=question.assessment.caption_sections[0];return {instruction:'Picture part '+question.assessment.caption_part+' of 3 · '+section.label,question:section.prompt};}
  if(question.presentation.layout_template==='SCENE_CAPTION_BUILDER')return {instruction:'Build a sentence using the word tiles.',question:'What is happening in the picture?'};
  const raw=question.assessment.prompt_text,p=question.presentation;
  if(p.instruction)return {instruction:p.instruction,question:raw};
  const quoted=raw.match(/^(.+?:)\s*["“](.*)["”]\s*$/s);
  if(quoted)return {instruction:quoted[1].replace(/:$/,''),question:quoted[2]};
  const sentenceInstruction=raw.match(/^((?:Choose|Rewrite|Tap|Find|Correct|Complete|Rearrange|Fill|Write).*?[.!?])\s+(.+_{2,}.*)$/s);
  if(sentenceInstruction)return {instruction:sentenceInstruction[1],question:sentenceInstruction[2]};
  const prefix=raw.match(/^((?:Choose|Rewrite|Tap|Find|Correct|Complete|Rearrange|Fill|Write)[^:.!?]*[.:])\s*(.+)$/s);
  if(prefix)return {instruction:prefix[1],question:prefix[2]};
  return {instruction:question.presentation.layout_template==='PASSAGE_SCROLL_READER'?'Read the passage, then tap your answer.':'Tap your answer.',question:raw};
}
// Objective: Paint distinct instruction and question rows with safe text nodes.
// Expected output: brown instruction above blue question; no mixed black paragraph.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HUD
function renderQuestionHeading(instruction,question){
  const area=$('qaPromptBanner');area.replaceChildren();
  element(area,'p',instruction,'instruction-text');element(area,'p',question,'question-text');
}
// Objective: Calculate health from health only, never from the countdown clock.
// Expected output: a finite ratio clamped to zero through one; 7/8 yields 0.875.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HUD
function healthRatio(entity){return entity.maxHp>0?Math.max(0,Math.min(1,entity.hp/entity.maxHp)):0;}
// Objective: Put a classic green health bar and numeric value above an actor.
// Expected output: a labeled screen-space bar whose fill exactly reflects current/max health.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HUD
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-LAYERS
function drawActorHealth(entity,pose){
  const width=entity===state.activeMonster?190:120,x=Math.max(8,Math.min(1280-width,pose.x-width/2)),y=Math.max(30,pose.y-pose.height*(entity.isFainted?0.45:0.9)-32);
  ctx.save();
  ctx.font='bold 17px Trebuchet MS, sans-serif';ctx.textAlign='center';ctx.fillStyle='#253b30';const label=(entity.name||'Kitty')+' '+entity.hp+'/'+entity.maxHp;ctx.strokeStyle='rgba(255,253,239,0.92)';ctx.lineWidth=3;ctx.strokeText(label,x+width/2,y-7,width);ctx.fillText(label,x+width/2,y-7,width);
  ctx.fillStyle='#d8ddd3';ctx.fillRect(x,y,width,12);ctx.fillStyle='#3f965e';ctx.fillRect(x,y,width*healthRatio(entity),12);ctx.restore();
}
// Objective: Keep all combat health visible alongside the actors, and show party health while exploring.
// Expected output: bars for three kitties plus the active monster, with world-to-screen coordinates when walking.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HUD
function renderActorHealth(){
  if(state.inCombat&&!state.activeChest&&!state.reviewQueue){
    state.party.forEach((hero,i)=>drawActorHealth(hero,battlePose('active',i)));
    if(state.activeMonster)drawActorHealth(state.activeMonster,battlePose('enemy'));
  }else{
    let living=0;state.party.forEach(hero=>{
      const point=hero.isFainted?(hero.restingPosition||state.player):(living++===0?state.player:state.followers[living-2]),size=WORLD_CONFIG.rendering.exploration.kitty,z=state.camera.zoom;
      drawActorHealth(hero,{x:(point.x-state.camera.x)*z,y:(point.y-state.camera.y)*z,width:size.width*z,height:size.height*z});
    });
  }
}
// Objective: Anchor dialogue to Daddy's actual location instead of the top-left scenery.
// Expected output: a bubble immediately above seated/cursed/walking Daddy with a visible tail.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HUD
function positionDaddySpeech(){
  const bubble=$('speechBubble');if(bubble.hidden)return;
  let pose;
  if(state.inCombat&&!state.activeChest&&!state.reviewQueue)pose=battlePose(state.currentStage===2?'enemy':'daddy');
  else{const p=state.daddyFollower,z=state.camera.zoom;pose={x:(p.x-state.camera.x)*z,y:(p.y-state.camera.y)*z,height:WORLD_CONFIG.rendering.exploration.daddy.height*z};}
  bubble.style.left=Math.max(2,Math.min(76,pose.x/1280*100))+'%';
  bubble.style.top=Math.max(25,Math.min(90,(pose.y-pose.height*0.9-18)/680*100))+'%';
}
// Objective: Make a fainted kitty visibly dizzy with several orbiting illustrated stars.
// Expected output: four distinct stars on a moving ellipse above the prone head; healing removes them.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Created | NK-20261031-HUD
function drawDizzyStars(hero,pose){
  for(let i=0;i<4;i++){const angle=elapsed*3+i*Math.PI/2;sprite('vfx_star',pose.x+pose.width*0.25+Math.cos(angle)*30,pose.y-pose.height*0.42+Math.sin(angle)*9,20,20);}
}

// Objective: Enforce explicit curriculum exclusions on bank, saved review and future authored variants.
// Expected output: only Tier 1 for declared Do You Know topics; retired IDs remain unavailable even in old save records.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-DYK
function questionAllowedByPolicy(question){
  const id=question?.identity||{};
  if(QUESTION_CONTENT_POLICY.blocked_item_ids.includes(id.item_id))return false;
  if(QUESTION_CONTENT_POLICY.tier1_only_topics.some(topic=>id.provenance?.content_topic===topic.id&&!topic.original_item_ids.includes(id.item_id)))return false;
  if(![2,3].includes(id.tier))return true;
  return !QUESTION_CONTENT_POLICY.tier1_only_topics.some(topic=>id.provenance?.content_topic===topic.id||topic.original_item_ids.includes(id.parent_tier1_ref));
}

// Objective: Turn one picture's authored Who/action/place sections into three independently graded turns.
// Expected output: stable part IDs, one picture per ordered group, accepted phrase variants and unchanged source bank.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-HEAL-CAPTION
function expandCaptionQuestions(questions){
 return questions.flatMap(question=>{
  const schoolPicture=question.presentation.media?.asset_key?.startsWith('worksheet_caption_')&&/complete caption/i.test(question.assessment.prompt_text);
  const sections=question.assessment.caption_sections||(schoolPicture?schoolPictureSections(question):null);
  if(!schoolPicture&&question.presentation.layout_template!=='SCENE_CAPTION_BUILDER'||!sections||sections.length!==3)return [question];
  return [question,...sections.map((section,index)=>{
   const q=JSON.parse(JSON.stringify(question));q.presentation.layout_template='SCENE_CAPTION_BUILDER';q.interaction={answer_format:'WORD_SEQUENCE',input_mechanism:'WORD_TRAY_TILES',option_count:0,correction_option_count:0,selection_constraints:{max_selections:20,allow_backspace:true,allow_clear:true,require_submit_button:true}};delete q.assessment.paper_task;q.identity.item_id=question.identity.item_id+'__'+section.key;q.identity.group_id=question.identity.item_id+'__picture';
   q.assessment.caption_parent_id=question.identity.item_id;q.assessment.caption_part=index+1;q.assessment.caption_sections=[section];q.assessment.target_answer=section.answers[0];q.assessment.accepted_answers=section.answers.slice(1);q.assessment.prompt_text=section.prompt;q.assessment.why_it_is_right=section.label+' '+section.answers.join(' / ');
   q.engine_binding.monster_hp_coupling={mode:'BOSS_FIXED_HP',hp_value:20};q.engine_binding.sequence={mode:'IN_ORDER',is_sequential:true,order_index:index+1,total_items:3};q.engine_binding.pacing={timer_mode:'UNTIMED',duration_seconds:0};
   return q;
  })];
 });
}
// Objective: Resolve current part IDs and pre-update full-picture IDs in saved queues.
// Expected output: an existing question or all three parts of the same legacy picture, never an unrelated picture.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-HEAL-CAPTION
function savedQuestionParts(id,pool=ALL_QUESTIONS){const parts=pool.filter(q=>q.assessment.caption_parent_id===id).sort((a,b)=>a.assessment.caption_part-b.assessment.caption_part);if(parts.length)return parts;const exact=pool.find(q=>q.identity.item_id===id);return exact?[exact]:[];}

// Objective: Reuse the three reviewed school caption pictures as additional picture-turn groups.
// Expected output: independently accepted who/action/place phrases from the source's existing complete answers.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Created | NK-20261108-HEAL-CAPTION
function schoolPictureSections(question){
 const phrases=[question.assessment.target_answer,...(question.assessment.accepted_answers||[])].map(answer=>answer.match(/^(.+?)\s+((?:is|are)\s+.+?)\s+((?:in|at|on)\s+(?:the|a)\s+.+)$/));if(phrases.some(p=>!p))return null;
 return [['who','Who?','Who can you see?',['The dog','The baby']],['action','Doing what?','What are they doing?',['is sleeping','are running']],['where','Where?','Where is it happening?',['under the bed.','on the bus.']]].map(([key,label,prompt,distractors],i)=>({key,label,prompt,answers:[...new Set(phrases.map(p=>p[i+1]))],distractors}));
}
