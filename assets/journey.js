'use strict';
// The paths are open on a fresh browser. Stars only record completed encounters.
const trail=[
 {id:'time',name:'Clock Gate',kind:'Maths',art:'clock',x:62,y:15,
  goal:'Set the clock to open the gate.',lines:['It was time to wake up. Why was the sky still dark?','“The wizard took the sun!” cried the clock. “Quick! Fix my hands!”'],
  ending:'The clock went DING! Out fell a key. A green snake grabbed it and slid down the steps.'},
 {id:'snake',name:'Word Snake',kind:'English game',art:'leaf',x:26,y:27,
  goal:'Find five words that fit.',lines:['“Please give us the key!” called Furry.','“I’m hungry!” said the snake. “Feed me five words and I’ll give it back.”'],
  ending:'The snake gave Furry the key. Furry ran onto the bridge. WHOA!'},
 {id:'equations',name:'Tipping Bridge',kind:'Maths',art:'maths',x:68,y:35,
  goal:'Balance the bridge.',lines:['The bridge tipped left. Then it tipped right.','“Too many feet!” cried a little centipede. “Can you help me get across?”'],
  ending:'The bridge held still. All those little feet ran across. Then sparks fell from the sky!'},
 {id:'bolts',name:'Star Patrol',kind:'Times tables',art:'bolt',x:30,y:44,
  goal:'Shoot the star with the right answer.',lines:['“Hic!” A little ghost spat out four stars.','“I ate the whole sky!” it cried. “Hic! Here come more!”'],
  ending:'The stars lit up the cave. There was Daddy! He was reading a map upside down.'},
 {id:'english',name:'Secret Message',kind:'English',art:'book',x:62,y:55,
  goal:'Help Daddy read the map.',lines:['“I lost my glasses at the fair,” said Daddy. “Is that a map or a menu?”','Fluffy opened her bag. “Look what I found at the fair!”'],
  ending:'Daddy read the map. “The map says to find a leaf that moves. Wait! Did that one wave?”'},
 {id:'science',name:'Hidden Garden',kind:'New Science',art:'leaf',x:29,y:65,
  goal:'Look for clues in the garden.',lines:['“That was my paw!” said a brown kitty. “I’m Frizzy. Follow me!”','A big spider lay asleep by the gate. Frizzy touched a leaf. It folded up!'],
  ending:'The spider rolled over. A path led to a room full of books. One book sneezed!'},
 {id:'humanities',name:'Crystal Library',kind:'Humanities',art:'book',x:64,y:73,
  goal:'Help Fluffy sort the facts and news.',lines:['“Achoo!” Pages flew out of a book.','“I can help!” said Daddy. He put a page in his mouth. “Oops. I thought it was a chip.”'],
  ending:'The last page showed a tiny keyhole. Furry put the key in. Click! Who was crying behind the door?'},
 {id:'wizard',name:'Dark Wizard',kind:'Final battle',art:'battle',x:53,y:91,
  goal:'Cast six spells to bring back the sun.',lines:['“I wanted five more minutes in bed,” said the wizard. “I hid the sun. Now it’s stuck!”','“We can help,” said Furry. “Let’s break the spell!”'],
  ending:'Up came the sun! “Five more minutes?” yawned Daddy. “NO!” cried all four kitties.'}
];
// Resolve both old lesson bookmarks and the three game stops.
// Objective: Resolve a lesson bookmark or game ID.
// Expected output: The matching trail stop or the entrance.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function stopFor(id){
 return trail.find(t=>t.id===(levels.find(l=>l.id===id)?.chapter.id||id))||trail[0]
}
// Objective: Follow the cave route.
// Expected output: Next stop ID or null after the wizard.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function nextStop(id){
 const stop=trail[trail.indexOf(stopFor(id))+1];
 return stop?.id||null
}
// Objective: Return to a story transition.
// Expected output: Home URL with an optional stop.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function mapPath(id){
 return 'index.html'+(id?'?scene='+id:'')
}
// Objective: Check the full chapter or game.
// Expected output: True only when the required completion stars exist.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function stageFinished(t){
 const chapter=chapters.find(c=>c.id===t.id);
 return chapter?chapter.levels.every(l=>data.stars.includes(l.id)):data.stars.includes(t.id)
}
// Objective: Choose a reachable lesson or game.
// Expected output: A link to the saved level, first unfinished level or replay.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function trailLink(t,resume=false){
 const chapter=chapters.find(c=>c.id===t.id);
 if(!chapter)return 'games/trail/index.html?game='+t.id;
 const last=chapter.levels.find(l=>l.id===data.story);
 const l=(resume&&last)||chapter.levels.find(l=>!data.stars.includes(l.id))||chapter.levels[0];
 return storyPath(l.id)
}
// Objective: Link the three clock demonstrations.
// Expected output: Teacher navigation markup.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-27 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261227-PAST
function teachingMenu(){
 return '<h2>Teach time</h2>'+row('My day','Turn the hands and explore a day',badge('clock'),'teach/clock/index.html')+row('Time jumps','Start, finish and duration',badge('clock'),'teach/duration/index.html')+row('Past &amp; to','Say the time in words',badge('clock'),'teach/words/index.html')
}
// Objective: Expose all standalone games from the stage list.
// Expected output: A link to the game picker.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function gameMenu(){
 return '<h2 id="games">Mini Games</h2>'+row('Pick a game','Words, numbers and battles',badge('bolt'),'games/trail/index.html')
}
// Objective: Illustrate the character or object named in each scene.
// Expected output: The snake, a story prop or an existing character sprite.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-ARCADE
function sceneFriend(name){
 if(name==='clock'||name==='book')return '<span class="story-prop">'+badge(name)+'</span>';
 if(name!=='snake')return picture(name);
 return `<svg class="story-prop" viewBox="0 0 120 120" aria-label="A green snake" role="img">
  <path d="M108 90Q99 101 79 99H48C26 98 35 79 58 78S69 53 47 50" fill="none" stroke="#285d3f" stroke-linecap="round" stroke-width="24"/>
  <path d="M108 90Q99 101 79 99H48C26 98 35 79 58 78S69 53 47 50" fill="none" stroke="#a3d744" stroke-linecap="round" stroke-width="19"/>
  <path d="M105 88Q99 96 79 95H46M53 75Q72 70 57 57" fill="none" stroke="#dbf578" stroke-linecap="round" stroke-width="5"/>
  <path d="M29 52L16 62L8 60M16 62L15 69" stroke="#ea5569" stroke-width="4" stroke-linecap="round" fill="none"/>
  <ellipse cx="39" cy="39" rx="29" ry="23" stroke="#285d3f" stroke-width="3" fill="#c2ef5a"/>
  <g fill="white" stroke="#497944" stroke-width="1.5"><ellipse cx="25" cy="32" rx="9" ry="12"/><ellipse cx="46" cy="32" rx="10" ry="12"/></g>
  <g fill="#273557"><circle cx="22" cy="34" r="5"/><circle cx="43" cy="34" r="5"/></g>
  <path d="M21 48Q32 58 44 47" stroke="#285d3f" stroke-linecap="round" fill="none" stroke-width="3"/>
 </svg>`
}
// Objective: Introduce a stop before play.
// Expected output: A story dialog with direct access to the activity.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Changed | NK-20261226-ARCADE
function readScene(index){
 const t=trail[index],c=chapters.find(c=>c.id===t.id);
 const path=trailLink(t,true);
 const guide=['furry','furry','fuzzy','fuzzy','fat_daddy_sit','frizzy','fat_daddy_eat','furry'][index];
 const sceneArt=['clock','snake','shadow_centipede','hollow','fluffy','shadow_spider','book','dark_wizard'][index];
 dialog(`<div class="storycard"><small>Stop ${index+1} · ${t.kind}</small><h2>${t.name}</h2>
 <div class="encounter ${t.id}">${picture(guide)+sceneFriend(sceneArt)}</div>
 ${t.lines.map(l=>'<p>'+l+'</p>').join('')}
 <strong class="mission">${t.goal}</strong>
 ${link(icon('play',21)+(c?'Start level '+(c.levels.findIndex(l=>storyPath(l.id)===path)+1):'Play'),path)}
 ${c?link('Choose a level','stages/index.html?subject='+c.subject+'&stage='+c.id,'text'):''}</div>`);
 popup.scrollTop=0
}
// Objective: Show progress along the cave journey.
// Expected output: An open map, story entry, teaching tools and practice links.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Moved | NK-20261226-CAVE
// Date: 2027-01-01 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270101-REVIEW
function home(){
 const stop=stopFor(data.story);
 const count=trail.filter(stageFinished).length;
 const cast=['fuzzy','furry','fluffy','frizzy'];
 const nodes=trail.map((t,i)=>`<button class="stop ${t.x<50?'east':'west'} ${t===stop?'here':''} ${stageFinished(t)?'cleared':''}" data-stop="${i}" style="left:${t.x}%;top:${t.y}%" aria-label="Stop ${i+1} · ${t.name} · ${t.kind}${stageFinished(t)?' · complete':''}">
 <span class="pin">${stageFinished(t)?icon('star',35):i+1}</span><span class="sign">${t.name}<small>${t.kind}</small></span></button>`).join('');
 app.innerHTML=`<header class="top mainnav"><a class="stars" href="progress/index.html" aria-label="My stars, ${data.stars.length} earned">${icon('star',27)} ${data.stars.length}</a>
 <span class="fill"></span><a class="watchlink" href="teach/clock/index.html">${badge('clock')} Teach time</a>
 <button class="round" data-act="audio" aria-label="Turn sound ${data.sound?'off':'on'}">${icon(data.sound?'sound':'mute')}</button>
 <a class="round" href="grown-ups/index.html" aria-label="Grown-ups">${icon('grown')}</a></header>
 <section class="descent"><div class="camp">
 <div class="logotype"><h1>Ninja <em>Kitties</em></h1><div class="ribbon"><span>${icon('paw',16)} The Wizard’s Cave ${icon('paw',16)}</span></div></div>
 <div class="lineup"> <img alt="" class="lawn" src="assets/meadow.webp">
 ${cast.map((k,i)=>`<button data-act="meet" data-n="${i}" aria-label="Meet ${cap(k)}" class="kitty cat${i}">${picture(k)}</button>`).join('')}</div>
 <div class="trail-actions"><button class="btn primary" data-stop="${trail.indexOf(stop)}">${icon('play',23)} ${data.story?'Continue Story':'Start Story'}</button>
 ${link('Choose Stage','stages/index.html','gold')}</div>
 <a class="study-link" href="teach/review/index.html">${badge('book')} Term 1 lessons <span>5 subjects</span>${icon('next',18)}</a>
 <div class="subtitle">Tap a stop to explore <span>${count} / ${trail.length} cleared</span></div></div>
 <div class="mapframe"><div class="cavemap"><img src="assets/cave.webp" alt="A winding path leads down to the wizard’s castle." class="caveback">
 ${picture('shadow_centipede','mapbeast centi')+picture('hollow','mapbeast ghost')+picture('shadow_spider','mapbeast spider')+picture('dark_wizard','mapbeast wizard')}${nodes}</div></div>
 <nav class="shortcuts">${[['book','Questions','questions/index.html'],['quiz','Quizzes','quizzes/index.html'],['bolt','Mini Games','games/trail/index.html'],['battle','Adventure','games/ninja-kitties/index.html']].map(([k,t,h])=>`<a href="${h}">${badge(k)}${t}</a>`).join('')}</nav>
 </section>`;
 app.querySelectorAll('[data-stop]').forEach(b=>b.onclick=()=>readScene(Number(b.dataset.stop)));
 const index=trail.findIndex(t=>t.id===params.get('scene'));
 if(index>=0){
  history.replaceState(null,'',location.pathname);
  $('.mapframe [data-stop="'+index+'"]').scrollIntoView({block:'center'});readScene(index)
 }
}
