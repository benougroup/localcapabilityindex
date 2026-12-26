'use strict';
// Objective: Preserve assessed case and punctuation where required. Expected output: deterministic comparison without keyboard-entry heuristics.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function answerKey(question,value) {
  if(question.assessment.paper_task)return paperAnswerKey(question,value);
  return question.assessment.comparison==='EXACT'?String(value).normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim():normalize(value);
}
// Objective: Assess selected values and approved aliases. Expected output: true only for the question's target or explicit accepted variant.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function answerMatches(question,value) {return [question.assessment.target_answer,...(question.assessment.accepted_answers||[])].some(target=>answerKey(question,target)===answerKey(question,value));}
// Objective: Resolve complete choice data for bank and legacy review items. Expected output: exactly three distinct authored/deterministic wrong values, or a content error; never a typing fallback.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function wrongChoices(question) {
  const canonical=ALL_QUESTIONS.find(q=>q.identity.item_id===question.identity.item_id);
  let values=(canonical?.assessment.wrong_answers||question.assessment.wrong_answers||[]).map(w=>w.answer??w.choice_text);
  const target=question.assessment.target_answer;
  if(values.length<3&&/^\d+$/.test(target)){const n=Number(target);values=[String(n+1),String(n+2),String(Math.max(0,n-1)),String(n+3)];}
  if(values.length<3&&['a clock','a book','a chair'].includes(target))values=['a clock','a book','a chair','a table'].filter(v=>v!==target);
  const seen=new Set([answerKey(question,target)]),result=[];
  for(const value of values){if(typeof value!=='string'||!value.trim())continue;const key=answerKey(question,value);if(!seen.has(key)){seen.add(key);result.push(value);}}
  if(result.length<3)throw new Error('This question needs three distinct answer choices.');
  return result.slice(0,3);
}
// Objective: Keep canonical shell nodes alive when moving between split and single layouts. Expected output: reset layout without deleting IDs or a continuing story.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function resetQuestionLayout(keepStory=false) {
  const body=$('qaBody');body.appendChild($('qaPromptBanner'));body.appendChild($('qaCustomArea'));body.appendChild($('qaOptionsGrid'));
  if(!keepStory)$('qaCustomArea').replaceChildren();$('qaOptionsGrid').replaceChildren();$('qaCustomArea').className='';
}
// Objective: Find all story blanks in curriculum order. Expected output: one complete, stable paragraph source for the group.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function storyItems(question) {return ALL_QUESTIONS.filter(q=>q.identity.group_id===question.identity.group_id&&q.presentation.layout_template==='STORY_CLOZE_FLOW').sort((a,b)=>(a.engine_binding.sequence?.order_index||1)-(b.engine_binding.sequence?.order_index||1));}
// Objective: Present each story blank as its own ordered question instead of merging every blank into one task.
// Expected output: story title, progress, one context chunk/blank and four tap options. Correct answers fill the active slot before advancing.
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Rewritten | NK-20261031-TURNS
function renderCloze(question,showChoices=true){
  let view=state.storyView;
  if(!view||view.groupId!==question.identity.group_id){
    view={groupId:question.identity.group_id,items:storyItems(question),slots:new Map()};state.storyView=view;
    const area=$('qaCustomArea');element(area,'h3',question.presentation.context?.story_title||'Read the story');
    view.paragraph=element(area,'p','','story-paragraph question-text');
  }
  const index=view.items.findIndex(item=>item.identity.item_id===question.identity.item_id),parts=question.assessment.prompt_text.split(/_{2,}/);
  view.paragraph.replaceChildren();view.slots.clear();
  element(view.paragraph,'span',(parts[0]||'').trimEnd()+' ');
  const solved=state.storyAnswers[question.identity.item_id],slot=element(view.paragraph,'span',solved===undefined?'_____':solved==='X'?'—':solved,'story-blank');
  slot.setAttribute('aria-label','Story blank '+(index+1));slot.classList.toggle('is-solved',solved!==undefined);slot.classList.toggle('is-active',solved===undefined);view.slots.set(question.identity.item_id,slot);
  element(view.paragraph,'span',' '+(parts[1]||'').trimStart());
  $('qaPromptBanner').textContent='Question '+(index+1)+' of '+view.items.length+' · Tap the word for this blank.';
  if(showChoices)renderAnswerControls(question);
}
// Objective: Dispatch tactile templates and optional native entry for school letter/number keypads. Expected output: one active tap-only assessment window and metadata-owned timer.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-FOCUS — respect selected subject/term scope.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-CAPTION-DAMAGE — neutral picture instructions; no answer-derived starter or fallback.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ATTACK-AUDIT — tap-to-enlarge scene picture and close stale overlays.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261102-CAMPAIGN — shared powers, durable campaign and group encounters.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-CAVE
function loadQuestion(question) {
  if(state.party[state.activeKittyIdx]?.skipTurns&&state.inCombat&&!state.reviewQueue&&!state.activeChest){serveWebSkip(question);return;}
  closePictureZoom();
  if(!question){if(state.reviewQueue){finishReview();return;}state.answerLocked=true;state.phase='NO_CONTENT';updateStudyFocusControls();$('tierSelect').disabled=false;resetQuestionLayout();$('feedback').hidden=true;$('continueButton').hidden=true;$('speedBarTrack').hidden=true;state.timerRemaining=0;$('qaConsole').hidden=false;$('qaPromptBanner').textContent='No matching questions for this subject, term and encounter. Change the study choices above.';return;}
  const keepStory=question.presentation.layout_template==='STORY_CLOZE_FLOW'&&state.activeQuestion?.presentation.layout_template==='STORY_CLOZE_FLOW'&&state.storyView?.groupId===question.identity.group_id;
  if(question.presentation.layout_template==='STORY_CLOZE_FLOW'&&!keepStory)state.storyView=null;
  state.activeQuestion=question;state.answerLocked=false;state.phase='QUESTION';state.selectedSkill='base';
  if(state.readingView)state.readingView.scrollTop=state.readingView.passage.scrollTop||0;
  resetQuestionLayout(keepStory);$('exitReview').hidden=!state.reviewQueue;$('exitReview').disabled=false;$('qaConsole').hidden=false;
  $('feedback').hidden=true;$('continueButton').hidden=true;
  const behavior=questionBehavior(question),template=behavior.template,custom=$('qaCustomArea');
  const display=questionDisplayParts(question);renderQuestionHeading(display.instruction,display.question);
  try{
    if(template!=='SCHOOL_PAPER_TASK'&&!question.assessment.caption_part)wrongChoices(question);
    if(template==='SCHOOL_PAPER_TASK')renderPaperTask(question);
    else if(template==='STORY_CLOZE_FLOW')renderCloze(question);
    else if(template==='PASSAGE_SCROLL_READER')renderPassage(question);
    else if(behavior.format==='WORD_SEQUENCE'){
      const key=question.presentation.media?.asset_key;
      if(ASSETS[key]){const button=element(custom,'button','','picture-zoom-button',()=>openPictureZoom(ASSETS[key].src));button.setAttribute('aria-label','Enlarge the picture');const img=element(button,'img','','scene-art');img.src=ASSETS[key].src;img.alt='Picture for the sentence-building question';element(button,'span','Tap picture to enlarge','picture-zoom-hint');}
      else if(template==='SCENE_CAPTION_BUILDER')throw new Error('The picture could not load. Please try another question.');
      renderWordTray(question);
    }else if(template==='TOKEN_TAP_AND_FIX')renderProofreading(question);
    else renderAnswerControls(question);
  }catch(error){state.answerLocked=true;state.phase='NO_CONTENT';element(custom,'p',error.message+' Choose another practice bank.','feedback');}
  const config=timing(question);
  state.timerDuration=!state.activeChest&&!state.reviewQueue&&LEVELS[state.currentStage].timed&&config.timer_mode==='COUNTDOWN_BAR'?Math.max(1,config.duration_seconds||10):0;
  state.timerRemaining=state.timerDuration;$('speedBarTrack').hidden=!state.timerDuration;$('speedBarFill').style.width='100%';
  if(state.timerDuration)showAnswerTime();
  updateHud();if(state.campaignMode&&!state.activeChest)persistCampaign();$('qaConsole').scrollIntoView?.({block:'nearest',behavior:'smooth'});
}
// Objective: Present one target and three calibrated distractors. Expected output: four large selectable buttons and no keyboard input.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function renderAnswerControls(question) {
  const options=$('qaOptionsGrid');options.className='options-grid answer-grid';
  for(const value of shuffle([question.assessment.target_answer,...wrongChoices(question)]))element(options,'button',value==='X'?'No word':value,'option-btn',()=>submitPlayerAnswer(value));
}
// Objective: Keep passage, question and choices side by side. Expected output: numbered scrollable paragraphs with vocabulary marks and four answer buttons in a separate right pane.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function renderPassage(question) {
  const custom=$('qaCustomArea');custom.className='reading-layout';
  let view=state.readingView;
  if(!view||view.groupId!==question.identity.group_id){
    const passage=element(custom,'article','','passage');passage.tabIndex=0;view={groupId:question.identity.group_id,passage,scrollTop:0};state.readingView=view;
    element(passage,'h3',question.presentation.context?.story_title||'Read the passage');
    const text=question.presentation.context?.full_passage||'';
    const vocabulary=question.presentation.vocabulary||['business','friendly','thankful','workshop','carnival','vegetables','admission','owner'];
    text.split(/\n\s*\n/).filter(Boolean).forEach((paragraph,i)=>{
      const line=element(passage,'p','','passage-paragraph');element(line,'span',String(i+1)+'. ','paragraph-number');
      for(const token of paragraph.split(/(\s+)/)){const plain=token.toLowerCase().replace(/[^a-z]/g,'');element(line,vocabulary.includes(plain)?'mark':'span',token);}
    });
  }else custom.appendChild(view.passage);
  const right=element(custom,'section','','question-side');right.appendChild($('qaPromptBanner'));right.appendChild($('qaOptionsGrid'));renderAnswerControls(question);view.passage.scrollTop=view.scrollTop;
}
// Objective: Guide picture sentences through separate who/action/place word trays.
// Expected output: tap-only sections with local undo/clear, a sentence preview and explicit submission; all authored valid subject orders are accepted.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ENGLISH
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION — render one current part with its own submit.
function renderCaptionSections(question){
  const area=$('qaCustomArea'),sections=question.assessment.caption_sections,answers=sections.map(()=>[]);
  element(area,'p',question.assessment.caption_part?'Answer this part only. You do not need every tile.':'Build each part. Describing words such as happy or excited are optional. You do not need every tile.','builder-guide');
  const grid=element(area,'div','','caption-section-grid'),preview=element(area,'p','','caption-preview');
  const updatePreview=()=>{preview.textContent=answers.map(words=>words.join(' ')).filter(Boolean).join(' ')||'Your sentence will appear here.';};
  sections.forEach((section,sectionIndex)=>{
    const card=element(grid,'section','','caption-section');element(card,'h3',section.label);element(card,'p',section.prompt,'instruction-text');
    const strip=element(card,'div','','sentence-slots');strip.setAttribute('aria-label',section.label+' selected words');
    const tray=element(card,'div','','word-tray'),capacity=new Map(),buttons=[];
    for(const phrase of [...section.answers,...section.distractors]){
      const counts=new Map();for(const word of phrase.split(/\s+/))counts.set(word,(counts.get(word)||0)+1);
      for(const [word,count] of counts)capacity.set(word,Math.max(capacity.get(word)||0,count));
    }
    const words=[...capacity.keys()].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})||a.localeCompare(b,'en',{caseFirst:'upper'}));
    const redraw=()=>{
      strip.replaceChildren();
      if(!answers[sectionIndex].length)element(strip,'span','Tap words for this part.','tray-hint');
      answers[sectionIndex].forEach((word,index)=>element(strip,'button',word,'selected-word',()=>{if(state.answerLocked)return;answers[sectionIndex].splice(index,1);redraw();}));
      words.forEach((word,index)=>{const left=capacity.get(word)-answers[sectionIndex].filter(selected=>selected===word).length;buttons[index].hidden=left===0;buttons[index].disabled=left===0;buttons[index].textContent=word+(left>1?' ×'+left:'');});updatePreview();
    };
    words.forEach(word=>buttons.push(element(tray,'button',word,'word-tile'+(/^[A-Z]/.test(word)?' capital-word':''),()=>{if(state.answerLocked||answers[sectionIndex].length>=questionBehavior(question).selection.max_selections)return;answers[sectionIndex].push(word);redraw();})));
    const actions=element(card,'div','','caption-part-actions');element(actions,'button','Undo','secondary-action',()=>{if(state.answerLocked)return;answers[sectionIndex].pop();redraw();});element(actions,'button','Clear','secondary-action',()=>{if(state.answerLocked)return;answers[sectionIndex]=[];redraw();});redraw();
  });
  const hint=element(area,'p','','instruction-text'),actions=element(area,'div','','answer-actions');
  element(actions,'button',question.assessment.caption_part?'Check part':'Check sentence','primary-action',()=>{
    if(state.answerLocked)return;
    const missing=answers.findIndex(words=>words.length===0);if(missing>=0){hint.textContent='Fill in '+sections[missing].label+' first.';return;}
    const sentence=answers.map(words=>words.join(' ')).join(' ');submitPlayerAnswer(sentence);
  });
}
// Objective: Guide a sentence with an alphabetical counted bank, explicit capital letters and distinct action buttons. Expected output: removable selected tags, counted duplicate tiles, Undo/Clear and a prominent Submit answer; approved variants remain constructible.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
// Date: 2026-10-31 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261031-HUD
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-CAPTION-DAMAGE — neutral picture instructions; no answer-derived starter or fallback.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261101-ENGLISH — use sectioned trays for reviewed picture items.
// Date: 2026-11-08 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261108-HEAL-CAPTION / SHADOW-MIRRORS — preserve caption turns and shared shadow/healing behavior.
function renderWordTray(question){
  if(question.assessment.caption_sections)return renderCaptionSections(question);
  const area=$('qaCustomArea'),selected=[],correct=question.assessment.target_answer.split(/\s+/),capacity=new Map();
  for(const answer of [question.assessment.target_answer,...(question.assessment.accepted_answers||[])]){
    const counts=new Map();for(const word of answer.split(/\s+/))counts.set(word,(counts.get(word)||0)+1);
    for(const [word,count] of counts)capacity.set(word,Math.max(capacity.get(word)||0,count));
  }
  const extra=question.assessment.token_distractors||[...new Set(wrongChoices(question).flatMap(value=>value.split(/\s+/)).filter(word=>!correct.includes(word)))];
  for(const word of [...new Set(extra)].filter(word=>!capacity.has(word)).slice(0,6))capacity.set(word,1);
  const words=[...capacity.keys()].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})||a.localeCompare(b,'en',{caseFirst:'upper'})),buttons=[];
  if(question.presentation.layout_template==='SCENE_CAPTION_BUILDER')element(area,'p','Look at the picture. Choose who + is/are + doing what + where. You do not need every tile. More than one correct wording may be accepted.','builder-guide');
  element(area,'p','Your sentence','bank-label');
  const strip=element(area,'div','','sentence-slots');strip.setAttribute('aria-label','Your sentence');
  element(area,'p','Word bank · A–Z · capital letters matter','bank-label');
  const tray=element(area,'div','','word-tray');
  const redraw=()=>{
    strip.replaceChildren();
    if(!selected.length)element(strip,'span','Tap words below in sentence order.','tray-hint');
    selected.forEach((index,position)=>element(strip,'button',words[index],'selected-word',()=>{if(state.answerLocked)return;selected.splice(position,1);redraw();}));
    words.forEach((word,i)=>{const left=capacity.get(word)-selected.filter(index=>index===i).length;buttons[i].disabled=left===0;buttons[i].hidden=left===0;buttons[i].textContent=word+(left>1?' ×'+left:'');});
  };
  words.forEach((word,i)=>{const button=element(tray,'button',word,'word-tile'+(/^[A-Z]/.test(word)?' capital-word':''),()=>{if(state.answerLocked||selected.length>=questionBehavior(question).selection.max_selections)return;selected.push(i);redraw();});button.setAttribute('aria-label',word+(/^[A-Z]/.test(word)?', capital letter':''));buttons.push(button);});
 const actions=element(area,'div','','answer-actions');
  if(questionBehavior(question).selection.allow_backspace)element(actions,'button','Undo','secondary-action',()=>{if(state.answerLocked)return;selected.pop();redraw();});
  if(questionBehavior(question).selection.allow_clear)element(actions,'button','Clear','secondary-action',()=>{if(state.answerLocked)return;selected.length=0;redraw();});
  element(actions,'button','Submit answer','primary-action',()=>{if(selected.length)submitPlayerAnswer(selected.map(i=>words[i]).join(' '));});
  redraw();
}
// Objective: Assess error detection before revealing corrections. Expected output: a clean-word tap immediately misses the turn; an error tap reveals three selectable corrections.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function renderProofreading(question) {
  const sentence=question.assessment.prompt_text.match(/["“](.*)["”]/)?.[1]||question.assessment.prompt_text,phrase=question.assessment.error_phrase;
  const tokens=(phrase&&phrase.includes(' ')?sentence.replace(phrase,phrase.replaceAll(' ','\u0000')):sentence).split(/\s+/).map(token=>token.replaceAll('\u0000',' '));
  const area=$('qaCustomArea'),line=element(area,'div','','word-tray'),popup=element(area,'div','','correction-popover');popup.hidden=true;
  const errorIndex=proofreadingIndex(question,tokens);
  if(errorIndex<0)throw new Error('The incorrect word has not been identified in this question.');
  tokens.forEach((word,i)=>element(line,'button',word,'word-tile',()=>{
    if(state.answerLocked)return;
    if(i!==errorIndex){submitPlayerAnswer(`Tapped clean word: ${word}`,false,'wrong_token');return;}
    popup.hidden=false;popup.replaceChildren();element(popup,'p','Choose the correction:');
    for(const choice of shuffle([question.assessment.target_answer,...wrongChoices(question).slice(0,2)]))element(popup,'button',choice,'option-btn',()=>submitPlayerAnswer(`${word} → ${choice}`,answerMatches(question,choice),'wrong_replacement'));
  }));
}

// Objective: Show the correct selected answer without teaching doubled punctuation. Expected output: readable answer and explanation with a single terminal mark.
// Date: 2026-10-30 (Asia/Hong_Kong) | By: Codex | Created | NK-20261030-TAP
function answerFeedback(question) {
  const answer=question.assessment.target_answer==='X'?'No word':question.assessment.target_answer;
  return `Answer: ${answer}${/[.!?]$/.test(answer)?'':'.'} ${question.assessment.why_it_is_right||''}`;
}

// Objective: Enlarge the question artwork without exposing answer text or advancing gameplay.
// Expected output: paused game with a full-size image dialog and focus on its cross close button.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ATTACK-AUDIT
function openPictureZoom(src){
  const modal=$('pictureModal');if(!src||!modal.hidden)return;
  state.pictureWasPaused=state.paused;state.pictureReturnFocus=document.activeElement;state.paused=true;heldArrows.clear();
  $('enlargedPicture').src=src;modal.hidden=false;$('closePicture').focus?.();
}
// Objective: Close enlarged art and restore the pre-dialog pause/focus state.
// Expected output: hidden image dialog, released image reference and safe return to the same question.
// Date: 2026-11-01 (Asia/Hong_Kong) | By: Codex | Created | NK-20261101-ATTACK-AUDIT
function closePictureZoom(){
  const modal=$('pictureModal');if(modal.hidden)return;
  modal.hidden=true;$('enlargedPicture').src='';state.paused=state.pictureWasPaused??false;state.pictureReturnFocus?.focus?.();state.pictureReturnFocus=null;
}

// Objective: Compare paper response sets independently of selection order while preserving ordered/numeric/word tasks.
// Expected output: canonical keys; duplicate/missing selections remain wrong and numeric units are not guessed.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function paperAnswerKey(question,value){const task=question.assessment.paper_task;if(['number','abacus'].includes(task.kind)){const n=String(value).trim().replace('−','-');return /^-?\d+(?:\.\d+)?$/.test(n)?String(Number(n)):'invalid:'+n;}if(task.kind==='set'||task.kind==='vertices')return String(value).split(' | ').map(normalize).sort().join('|');return question.assessment.comparison==='EXACT'?String(value).normalize('NFKC').replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim():normalize(value);}
// Objective: Render only reviewed source media, with a full-size accessible zoom action.
// Expected output: one cropped source diagram; missing media blocks grading rather than hiding necessary evidence.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function paperMedia(question,area){const key=question.presentation.media?.asset_key;if(!key)return;if(!ASSETS[key])throw Error('The source diagram is unavailable. Reload the game before answering.');const button=element(area,'button','','picture-zoom-button',()=>openPictureZoom(ASSETS[key].src));button.setAttribute('aria-label','Enlarge source diagram');const img=element(button,'img','','paper-source');img.src=ASSETS[key].src;img.alt='Source diagram for '+question.presentation.context.story_title;element(button,'span','Tap to enlarge','picture-zoom-hint');}
// Objective: Give school tasks their reviewed controls, including optional physical typing for letter/number keypads.
// Expected output: explicit submit/undo, original source choices, untimed entry and no answer text in the question.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
// Date: 2026-11-03 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261103-KEYBOARD — native typing shares the keypad response and submit validation.
function renderPaperTask(question){
 const area=$('qaCustomArea'),task=question.assessment.paper_task;area.className='paper-task';
 const context=question.presentation.context?.full_passage;if(context){const passage=element(area,context.length>300?'details':'article','','paper-context');if(context.length>300)element(passage,'summary','Read the passage / context');element(passage,'p',context);}
 paperMedia(question,area);
 if(task.diagram==='north-down-left-face'){element(area,'pre','    │\n← Mary faces this way\n    ↓ N','paper-diagram');}
 if(task.kind==='line')return renderPaperLine(question,area);
 if(task.kind==='vertices')return renderPaperVertices(question,area);
 if(task.kind==='drawing')return renderPaperDrawing(question,area);
 if(task.kind==='abacus')return renderPaperAbacus(question,area);
 const selected=[],buttons=[],strip=element(area,'p','','paper-answer');strip.setAttribute('aria-live','polite');
 let paperUppercase=false;let mistake=-1;const error=task.error_phrase;if(error){element(area,'p','Tap the word that is wrong, then build its correction.','instruction-text');const tokens=element(area,'div','','paper-options');question.assessment.prompt_text.split(/\s+/).forEach((word,index)=>{const b=element(tokens,'button',word,'word-tile',()=>{if(state.answerLocked)return;mistake=index;tokens.querySelectorAll('button').forEach(n=>n.classList.toggle('selected',n===b));});});}
 let keyboardInput=null;
 const redraw=()=>{if(keyboardInput){keyboardInput.value=selected.join('');keyboardInput.disabled=state.answerLocked;}strip.textContent=selected.join(['number','spell'].includes(task.kind)?'':task.kind==='words'?' ':' | ')||'Your answer';buttons.forEach(({button,value})=>{button.disabled=state.answerLocked||(task.kind==='words'?selected.filter(w=>w===value).length>=button.capacity:task.kind==='order'&&selected.includes(value));button.setAttribute('aria-pressed',String(selected.includes(value)));});};
 const choices=element(area,'div','','paper-options');let values=task.options||[];
 if(task.kind==='spell')values=[...'abcdefghijklmnopqrstuvwxyz','Space',"'",'.','?','!'];
 if(task.kind==='number')values=['1','2','3','4','5','6','7','8','9','0','.','−'];
 if(task.kind==='words'){
  const capacity=new Map();for(const answer of [question.assessment.target_answer,...(question.assessment.accepted_answers||[])]){const counts=new Map();answer.split(/\s+/).forEach(w=>counts.set(w,(counts.get(w)||0)+1));for(const[w,n]of counts)capacity.set(w,Math.max(capacity.get(w)||0,n));}
  for(const w of task.distractor_tokens||[])if(!capacity.has(w))capacity.set(w,1);
  values=[...capacity.keys()].sort((a,b)=>a.localeCompare(b,'en',{sensitivity:'base'})||a.localeCompare(b));
  for(const value of values){const button=element(choices,'button',value,'word-tile',()=>{if(state.answerLocked)return;selected.push(value);redraw();});button.capacity=capacity.get(value);buttons.push({button,value});}
 }else for(const value of values){const button=element(choices,'button',value==='X'?'No word (X)':value,'option-btn',()=>{if(state.answerLocked)return;if(['choice','bank'].includes(task.kind))selected.splice(0,selected.length,value);else if(task.kind==='set'&&selected.includes(value))selected.splice(selected.indexOf(value),1);else if(!task.max_tokens||selected.length<task.max_tokens)selected.push(task.kind==='spell'?(value==='Space'?' ':paperUppercase?value.toUpperCase():value):value);redraw();});buttons.push({button,value});}
 if(task.kind==='spell')element(area,'button','Uppercase / lowercase','secondary-action',()=>{if(state.answerLocked)return;paperUppercase=!paperUppercase;buttons.forEach(({button,value})=>button.textContent=paperUppercase?value.toUpperCase():value);});
 const actions=element(area,'div','','answer-actions');element(actions,'button','Undo','secondary-action',()=>{if(state.answerLocked)return;selected.pop();redraw();});element(actions,'button','Clear','secondary-action',()=>{if(state.answerLocked)return;selected.length=0;redraw();});
 const hint=element(area,'p','','instruction-text');const checkAnswer=()=>{if(state.answerLocked)return;if(!selected.length){hint.textContent='Choose or build your answer first.';return;}if(error&&mistake<0){hint.textContent='Tap the mistaken word first.';return;}if(error&&normalize(question.assessment.prompt_text.split(/\s+/)[mistake])!==normalize(error)){submitPlayerAnswer('__wrong_error_word__');return;}submitPlayerAnswer(selected.join(['number','spell'].includes(task.kind)?'':task.kind==='words'?' ':' | '));};element(actions,'button','Check answer','primary-action',checkAnswer);
 if(['spell','number'].includes(task.kind)){
  strip.hidden=true;
  const label=element(area,'label','Type your answer, or use the on-screen keys.','paper-keyboard-label');keyboardInput=element(label,'input','','paper-keyboard-input');keyboardInput.type='text';keyboardInput.inputMode=task.kind==='number'?'decimal':'text';keyboardInput.autocomplete='off';keyboardInput.spellcheck=false;keyboardInput.setAttribute('autocapitalize','off');keyboardInput.setAttribute('aria-label','Type your answer');
  keyboardInput.oninput=()=>{if(state.answerLocked){redraw();return;}selected.splice(0,selected.length,...keyboardInput.value);strip.textContent=keyboardInput.value||'Your answer';};
  keyboardInput.onkeydown=event=>{if(event.key==='Enter'&&!event.isComposing&&event.keyCode!==229){event.preventDefault();checkAnswer();}};
  area.insertBefore(label,strip);
 }redraw();
}
// Objective: Represent source bead drawing with directly adjustable hundreds/tens/units rods.
// Expected output: bounded0–9 beads per rod, with actual bead counts submitted rather than a suggested number.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function renderPaperAbacus(question,area){const counts=[0,0,0],rods=element(area,'div','','abacus-rods');['Hundreds','Tens','Units'].forEach((label,i)=>{const col=element(rods,'section'),beads=element(col,'p','','abacus-beads');element(col,'h4',label);const redraw=()=>{beads.textContent='●\n'.repeat(counts[i])||'│';};element(col,'button','+ bead','option-btn',()=>{if(state.answerLocked)return;counts[i]=Math.min(9,counts[i]+1);redraw();});element(col,'button','− bead','secondary-action',()=>{if(state.answerLocked)return;counts[i]=Math.max(0,counts[i]-1);redraw();});redraw();});element(area,'button','Check abacus','primary-action',()=>{if(!state.answerLocked)submitPlayerAnswer(String(counts[0]*100+counts[1]*10+counts[2]));});}
// Objective: Evaluate a drawn source line using its angle and incidence, with explicit angle marking.
// Expected output: perpendicular crossing or acute/obtuse ray within tolerance; short/disconnected strokes never pass.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function paperLineValid(g,start,end,marked){if(!start||!end||!marked)return false;const u={x:g.b[0]-g.a[0],y:g.b[1]-g.a[1]},v={x:end.x-start.x,y:end.y-start.y},lu=Math.hypot(u.x,u.y),lv=Math.hypot(v.x,v.y);if(lv<50)return false;const cos=(u.x*v.x+u.y*v.y)/(lu*lv);if(g.mode==='perpendicular'){const cross=(start.x-g.a[0])*u.y-(start.y-g.a[1])*u.x,cross2=(end.x-g.a[0])*u.y-(end.y-g.a[1])*u.x;const denom=u.x*v.y-u.y*v.x,t=((start.x-g.a[0])*v.y-(start.y-g.a[1])*v.x)/denom;return Math.abs(cos)<.17&&cross*cross2<=0&&t>=0&&t<=1;}if(Math.hypot(start.x-g.a[0],start.y-g.a[1])>25)return false;return g.mode==='acute'?cos>.17&&cos<.98:cos<-.17&&cos>-.98;}
// Objective: Let children draw a geometric line and mark its angle with pointer/touch input.
// Expected output: original direction recreated on a grid; checking uses geometry, never a preselected answer button.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function renderPaperLine(question,area){const g=question.assessment.paper_task.geometry,canvas=element(area,'canvas','','paper-drawing');canvas.width=360;canvas.height=320;const c=canvas.getContext('2d');let start=null,end=null,marked=false;const draw=()=>{c.clearRect(0,0,360,320);c.strokeStyle='#d1d9de';c.lineWidth=1;for(let i=20;i<360;i+=20){c.beginPath();c.moveTo(i,0);c.lineTo(i,320);c.stroke();}for(let i=20;i<320;i+=20){c.beginPath();c.moveTo(0,i);c.lineTo(360,i);c.stroke();}c.strokeStyle='#29242d';c.lineWidth=4;c.beginPath();c.moveTo(...g.a);c.lineTo(...g.b);c.stroke();if(start&&end){c.strokeStyle='#167693';c.beginPath();c.moveTo(start.x,start.y);c.lineTo(end.x,end.y);c.stroke();}if(marked&&start&&end)drawPaperAngleMark(c,g,start,end);};const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*360/r.width,y:(e.clientY-r.top)*320/r.height};};canvas.onpointerdown=e=>{if(state.answerLocked)return;start=point(e);end=start;marked=false;canvas.setPointerCapture?.(e.pointerId);draw();};canvas.onpointermove=e=>{if(state.answerLocked||!start||!e.buttons)return;end=point(e);draw();};canvas.onpointerup=e=>{if(state.answerLocked||!start)return;end=point(e);draw();};element(area,'button','Mark the angle','secondary-action',()=>{if(state.answerLocked)return;marked=true;draw();});element(area,'button','Clear','secondary-action',()=>{if(state.answerLocked)return;start=end=null;marked=false;draw();});element(area,'button','Check line','primary-action',()=>{if(!state.answerLocked)submitPlayerAnswer(paperLineValid(g,start,end,marked)?'valid':'not valid');});draw();}
// Objective: Recreate source polygon classification as vertex tapping instead of a factual MC shortcut.
// Expected output: all and only the requested acute/obtuse corners selected on the source-equivalent outline.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function renderPaperVertices(question,area){const t=question.assessment.paper_task,wrap=element(area,'div','','vertex-diagram'),canvas=element(wrap,'canvas');canvas.width=320;canvas.height=300;const c=canvas.getContext('2d');c.strokeStyle='#25202b';c.lineWidth=3;c.beginPath();t.points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.stroke();const selected=new Set();t.points.forEach(([x,y],i)=>{const b=element(wrap,'button',String(i+1),'vertex-button',()=>{if(state.answerLocked)return;const v=String(i+1);selected.has(v)?selected.delete(v):selected.add(v);b.setAttribute('aria-pressed',String(selected.has(v)));});b.style.left=(x/320*100)+'%';b.style.top=(y/300*100)+'%';});element(area,'button','Check angles','primary-action',()=>{if(!state.answerLocked)submitPlayerAnswer([...selected].join(' | '));});}
// Objective: Preserve worked calculations/free drawing without pretending the game recognises drawing semantics.
// Expected output: ink scratchpad and clearly labelled grown-up review; approval is required before a battle reward.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function renderPaperDrawing(question,area){element(area,'p','This task needs a grown-up to check the drawing/working.','builder-guide');const canvas=element(area,'canvas','','paper-drawing');canvas.width=600;canvas.height=320;const c=canvas.getContext('2d');c.strokeStyle='#16536a';c.lineWidth=3;let down=false,ink=false;const point=e=>{const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*600/r.width,y:(e.clientY-r.top)*320/r.height};};canvas.onpointerdown=e=>{if(state.answerLocked)return;down=true;const p=point(e);c.beginPath();c.moveTo(p.x,p.y);canvas.setPointerCapture?.(e.pointerId);};canvas.onpointermove=e=>{if(state.answerLocked||!down)return;const p=point(e);c.lineTo(p.x,p.y);c.stroke();ink=true;};canvas.onpointerup=()=>{down=false;};const review=element(area,'section','','drawing-review');review.hidden=true;const hint=element(area,'p','','instruction-text');element(area,'button','Clear drawing','secondary-action',()=>{if(state.answerLocked)return;c.clearRect(0,0,600,320);ink=false;review.hidden=true;});element(area,'button','Ask a grown-up to check','primary-action',()=>{if(state.answerLocked)return;if(!ink){hint.textContent='Draw or show your working first.';return;}review.hidden=false;review.replaceChildren();element(review,'p',question.assessment.paper_task.rubric||'Check that the drawing matches the named snack.');if(question.assessment.target_answer!=='parent checked')element(review,'p','Expected calculation result: '+question.assessment.target_answer);element(review,'button','Grown-up: this is correct','primary-action',()=>{if(!state.answerLocked)submitPlayerAnswer(question.assessment.target_answer);});element(review,'button','Needs another try','secondary-action',()=>{review.hidden=true;hint.textContent='Keep working, then ask for another check.';});});}

// Objective: Mark the actual drawn angle rather than place a generic symbol at the end of the source line.
// Expected output: a right-angle square at the intersection, or the minor acute/obtuse arc at the shared vertex.
// Date: 2026-11-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20261102-TIER1-PAPERS
function drawPaperAngleMark(c,g,start,end){
 const u={x:g.b[0]-g.a[0],y:g.b[1]-g.a[1]},v={x:end.x-start.x,y:end.y-start.y},lu=Math.hypot(u.x,u.y),lv=Math.hypot(v.x,v.y);if(!lu||!lv)return;
 c.strokeStyle='#8043aa';c.lineWidth=3;c.beginPath();
 if(g.mode==='perpendicular'){const den=u.x*v.y-u.y*v.x;if(Math.abs(den)<1)return;const t=((start.x-g.a[0])*v.y-(start.y-g.a[1])*v.x)/den,x=g.a[0]+t*u.x,y=g.a[1]+t*u.y,ux=u.x/lu*14,uy=u.y/lu*14,vx=v.x/lv*14,vy=v.y/lv*14;c.moveTo(x+ux,y+uy);c.lineTo(x+ux+vx,y+uy+vy);c.lineTo(x+vx,y+vy);}
 else{const a=Math.atan2(u.y,u.x),b=Math.atan2(v.y,v.x);let delta=b-a;while(delta>Math.PI)delta-=Math.PI*2;while(delta<-Math.PI)delta+=Math.PI*2;c.arc(g.a[0],g.a[1],20,a,a+delta,delta<0);}
 c.stroke();
}
