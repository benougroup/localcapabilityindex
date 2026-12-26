'use strict';
// The paths are open on a fresh browser. Stars only record completed encounters.
const trail=[
 {id:'time',name:'Clock Gate',kind:'Maths',art:'clock',x:62,y:15,
  lines:['The three sisters heard a tiny sneeze under the school fair. “That was no mouse,” whispered Furry.','A stone clock sneezed again. “The Dark Wizard stole my morning! Set me right and I’ll show you the stairs.”'],
  ending:'The clock sneezed out a key. A green tail snatched it and slid down the steps!'},
 {id:'snake',name:'Word Snake',kind:'English game',art:'leaf',x:26,y:27,
  lines:['“Wait!” called Fluffy. The snake turned round. “Sorry! I thought it was a biscuit.”','“Feed me five good words and I’ll carry your key across the stream.”'],
  ending:'The snake dropped the key into Fuzzy’s paw. Across the stream, a wooden bridge tipped sideways.'},
 {id:'equations',name:'Tipping Bridge',kind:'Maths',art:'maths',x:68,y:35,
  lines:['A shadow centipede was playing on the bridge. Every time it took a step, the bridge tipped.','“I have too many feet!” it cried. Fuzzy had an idea. “Let’s make both sides balance.”'],
  ending:'The centipede bowed. A shower of purple sparks fell from the cave roof. “Look out!”'},
 {id:'bolts',name:'Star Patrol',kind:'Times tables',art:'bolt',x:30,y:44,
  lines:['A Hollow had swallowed the stars that lit the tunnel. It hiccupped and spat them out in little groups.','“Aim at the total!” called Fuzzy. “We can send the stars back up with a spark.”'],
  ending:'In the starlight the kitties saw a familiar shape. Daddy was trying to read a map upside down.'},
 {id:'english',name:'Secret Message',kind:'English',art:'book',x:62,y:55,
  lines:['“My glasses fell off at the fair!” said Daddy. “I followed the smell of chips and now I’m lost.”','Fluffy opened her notebook. “Let’s read what happened. The map has a secret message too.”'],
  ending:'The message said, “Find the leaf that moves.” A little brown paw waved from behind a rock.'},
 {id:'science',name:'Hidden Garden',kind:'New Science',art:'leaf',x:29,y:65,
  lines:['“I’m Frizzy,” said the little brown kitty. “I know a way down, past the sleeping spider.”','A leaf folded up when she touched it. “There! The garden is awake. Can you spot what else is alive?”'],
  ending:'The spider rolled over in its sleep. Behind its web, Frizzy found a library full of glowing books.'},
 {id:'humanities',name:'Crystal Library',kind:'Humanities',art:'book',x:64,y:73,
  lines:['“The wizard has mixed up the books and news,” said Fluffy. A blank page fluttered into her paws.','“Let’s put the facts back where they belong.” One by one, little letters began to glow.'],
  ending:'The letters made a door. Four paws pushed it open. Inside, someone was crying.'},
 {id:'wizard',name:'Dark Wizard',kind:'Final battle',art:'battle',x:53,y:91,
  lines:['“I stole the morning so I could sleep longer,” sniffed the wizard. “Now the night won’t end!”','The sisters saw a purple spell wrapped round his staff. “We can break it,” said Furry. “Together!”'],
  ending:'The staff cracked. Morning light flooded the cave! “Five more minutes?” yawned Daddy. The four friends laughed and led him home.'}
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
// Objective: Link both clock demonstrations.
// Expected output: Teacher navigation markup.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function teachingMenu(){
 return '<h2>Teach time</h2>'+row('My day','Turn the hands and explore a day',badge('clock'),'teach/clock/index.html')+row('Time jumps','Start, finish and duration',badge('clock'),'teach/duration/index.html')
}
// Objective: Expose all standalone games from the stage list.
// Expected output: A link to the game picker.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function gameMenu(){
 return '<h2 id="games">Mini Games</h2>'+row('Pick a game','Words, numbers and battles',badge('bolt'),'games/trail/index.html')
}
// Objective: Introduce a stop before play.
// Expected output: A story dialog with direct access to the activity.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function readScene(index){
 const t=trail[index],c=chapters.find(c=>c.id===t.id);
 const guide=['furry','fluffy','fuzzy','fuzzy','fat_daddy_sit','frizzy','fluffy','furry'][index];
 const sceneArt=['shadow_beast','frizzy','shadow_centipede','hollow','fluffy','shadow_spider','nightmare_horse','dark_wizard'][index];
 dialog(`<div class="storycard"><small>Stop ${index+1} · ${t.kind}</small><h2>${t.name}</h2>
 <div class="encounter ${t.id}">${picture(guide)+picture(sceneArt)}</div>
 ${t.lines.map(l=>'<p>'+l+'</p>').join('')}
 ${link(icon('play',21)+(c?'Go to lesson':'Play'),trailLink(t,true))}
 ${c?link('Choose a level','stages/index.html?subject='+c.subject+'&stage='+c.id,'text'):''}</div>`);
 popup.scrollTop=0
}
// Objective: Show progress along the cave journey.
// Expected output: An open map, story entry, teaching tools and practice links.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Moved | NK-20261226-CAVE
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
