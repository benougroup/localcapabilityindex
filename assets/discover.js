'use strict';
// Sources are mapped by textbook unit or news item in docs/CAVE.md.
// Each row gives the prompt, key, two other terms from the materials and an explanation.
const fieldNotes=[
 ['living','What is alive?','New Science 2A · Chapter 1','frizzy',
  'Living things can grow, have young and respond to changes. Look at the leaves when you tap the plant.',
  [
   ['Which is a living thing?','Plant','Jacket','Park bench','A plant grows and responds to its surroundings.'],
   ['A child’s jacket no longer fits. What has the child done?','Grown','Flown','Reproduced','As we grow, we may need bigger clothes.'],
   ['A cat has kittens. What does this show?','Reproduction','Feeding','A response to light','Reproduction means having young.'],
   ['A Venus flytrap shuts when an insect enters. What does this show?','A response','Growth','Reproduction','The insect touches the plant and its leaves close.'],
   ['A mimosa folds its leaves when touched. What caused the change?','Touch','Food','A larger pot','Touch is a stimulus. Folding the leaves is the response.']
  ]],
 ['animals','Animal clues','New Science 2A · Chapter 2','fuzzy',
  'Animals get energy from food. They also have ways of staying safe. A snail can hide in its shell.',
  [
   ['What does a butterfly get from flowers?','Nectar','Meat','Grass','A butterfly drinks nectar from flowers.'],
   ['What does a cow mainly eat?','Grass','Meat','Nectar','A cow feeds on grass.'],
   ['How can a cuttlefish escape danger?','Spray ink','Hide in a hard shell','Drop its tail','The ink helps hide the cuttlefish.'],
   ['What do animals get from food to grow and move?','Energy','Sunlight','A shell','Food gives animals energy.'],
   ['Which animal can pull its body into a shell?','Snail','Cuttlefish','Gecko','A snail can hide inside its hard shell.']
  ]],
 ['plants','Follow the light','New Science 2A · Chapter 3','frizzy',
  'Try moving the light. Over time, a young shoot bends towards it. Which parts help a plant live?',
  [
   ['Which part takes in water from the soil?','Root','Leaf','Stem','Roots take in water and nutrients and hold the plant in place.'],
   ['Which part carries water up to the leaves?','Stem','Root','Leaf','The stem holds up the plant and carries water.'],
   ['Which part catches sunlight to make food?','Leaf','Stem','Root','Leaves use sunlight to make food.'],
   ['Where does a young shoot bend when light enters from one side?','Towards the light','Away from the light','Down into the soil','A shoot grows towards the light over time.'],
   ['What helps hold a plant in the soil on a windy day?','Roots','Leaves','Flowers','Roots anchor a plant in the soil.']
  ]],
 ['care','Caring for others','Humanities 2B · Unit 4','fluffy',
  'Greet elders, listen patiently and take things with both hands. Look for facilities that help people get around.',
  [
   ['How should we receive an item from an elder?','With two hands','By greeting elders','By listening patiently','Use both hands when receiving an item.'],
   ['Which facility makes a sound at a crossing?','Audible traffic lights','Tactile paving','Priority seats','Audible traffic lights give a sound signal.'],
   ['Which seats can help elderly passengers?','Priority seats','Ramps','Tactile paving','Priority seats are for passengers who need them.'],
   ['Which animal must we avoid distracting while it works?','Guide dog','Giant panda','Fish','Do not touch, feed or distract a working guide dog.'],
   ['What is the name of the virtue of respecting and caring for elders?','Filial piety','Papermaking','Printing','Greeting elders and listening patiently show filial piety.']
  ]],
 ['symbols','Hong Kong clues','Humanities 2B · Unit 5','furry',
  'Look for five yellow stars on the national flag. The Hong Kong regional flag has a white Bauhinia flower with five petals.',
  [
   ['What is on the regional flag of Hong Kong?','White Bauhinia','Five yellow stars','Cogwheel','The regional flag shows a white Bauhinia flower.'],
   ['Where was the Lei Cheng Uk Han Tomb found?','Sham Shui Po','Wan Chai','Aberdeen','The tomb was found in Sham Shui Po in 1955.'],
   ['When was the Hong Kong Special Administrative Region established?','1 July 1997','1 October 1949','26 August 2026','The Hong Kong SAR was established on 1 July 1997.'],
   ['Who designed the Five-star Red Flag?','Zeng Liansong','Nie Er','Tien Han','Zeng Liansong designed the national flag.'],
   ['Which symbol has a cogwheel and ears of grain?','National emblem','National flag','Regional flag','The national emblem has a cogwheel and ears of grain.']
  ]],
 ['ideas','Inventions','Humanities 2B · Unit 6','fuzzy',
  'Cai Lun improved papermaking. Bi Sheng used clay movable type for printing. Lu Ban saw the jagged edge of a grass leaf and had an idea.',
  [
   ['What did jagged grass leaves inspire Lu Ban to make?','Saw','Compass','Movable type','The teeth of a saw are like the jagged edge of a leaf.'],
   ['Who improved papermaking?','Cai Lun','Bi Sheng','Lu Ban','Cai Lun used materials such as tree bark and fishing nets.'],
   ['Which invention used clay movable type?','Printing','Papermaking','Compass','Bi Sheng made movable type from clay.'],
   ['Which invention developed from the Sinan?','Compass','Printing','Gunpowder','The spoon of the Sinan pointed south.'],
   ['Who invented clay movable type printing?','Bi Sheng','Cai Lun','Lu Ban','Bi Sheng invented it in the Song Dynasty.']
  ]],
 ['headlines','News detectives','General Studies · News 1–9','fluffy',
  'Two giant pandas went to Zoo Atlanta. Ping Ping has large dark eye patches. Fu Shuang has a tuft of white fur on her head.',
  [
   ['News 3 · Which panda has a tuft of white fur on her head?','Fu Shuang','Ping Ping','Harris Ho','The white tuft belongs to Fu Shuang.'],
   ['News 3 · Where did the two giant pandas arrive?','Zoo Atlanta','Victoria Park','Kai Tak Station Square','Ping Ping and Fu Shuang arrived at Zoo Atlanta for a ten-year stay.'],
   ['News 6 · Where were the Arts in the Park booths set up?','Victoria Park','Kai Tak Station Square','Zoo Atlanta','The carnival in Causeway Bay had booths in Victoria Park.'],
   ['News 7 · Where did Fish enJoy begin?','Aberdeen Wholesale Fish Market','Victoria Park','Kai Tak Station Square','Passengers could watch fish catches up close.'],
   ['News 2 · How many sports would the Hong Kong athletes compete in?','38','53','12','News 2 says 580 athletes would take part in 38 sports.'],
   ['News 1 · When did the mudslide happen?','26 August 2026','24 October 2026','30 November 2026','The news report gives 26 August 2026.'],
   ['News 5 · What was the pet exhibition about?','Be a Responsible Pet Owner','Fish enJoy','Arts in the Park','The exhibition taught people how to handle dogs in public.'],
   ['News 9 · What colour were the lights on the Sikh Temple?','Blue','White','Red','Blue lights made the temple look like an ice castle.'],
   ['News 8 · Which sport did Harris Ho win gold in?','Fencing','Swimming','Table tennis','He won an individual fencing gold in Dakar.'],
   ['News 4 · What was the half-price fare promotion called?','Thank You Day','Fish enJoy','Arts in the Park','News 4 calls the promotion Thank You Day.']
  ]]
];
// Both lesson and quiz adapters read the same answer key.
for(const [id,subject,iconName] of [['science','New Science','leaf'],['humanities','Humanities','book']]){
 const chapter={id,subject,icon:iconName,topic:id,title:id==='science'?'The hidden garden':'Crystal library',levels:[]};
 for(const [key,title,source,guide,intro,rows] of fieldNotes.filter(n=>n[2].startsWith('New Science')===(id==='science'))){
  const steps=rows.map(([prompt,answer,b,c,explanation],i)=>{
   const options=[answer,b,c];
   deck.cards.push({id:'cave-'+key+'-'+i,map:title,subject,format:'choice',deck:'mission',source,prompt,options,key:answer,explanation,figure:null,speedEligible:false});
   return {...ask(prompt,options,answer,explanation,i>=2),diagram:i===0&&['living','plants'].includes(key)?key:null}
  });
  chapter.levels.push({id:key,title,source,guide,intro,steps:key==='headlines'?[steps[0],steps[1],steps[4],steps[5],steps[8]]:steps});
 }
 chapters.push(chapter);
 levels.push(...chapter.levels.map((l,i)=>({...l,chapter,n:i+1})))
}
// A tiny interactive observation before the child chooses an answer.
// Objective: Demonstrate responding to touch or light.
// Expected output: An interactive illustration and its observation button.
// Date: 2026-12-26 (Asia/Hong_Kong) | By: Codex | Created | NK-20261226-CAVE
function scienceScene(type){
 const light=type==='plants';
 return `<div class="seedling ${type}"><svg viewBox="0 0 270 140" role="img" aria-label="${light?'A seedling bends towards the light':'A mimosa closes its leaves when touched'}">
 <g class="sunspot"><circle cx="40" cy="32" r="27" fill="#ffef97"/><circle cx="40" cy="32" r="19" fill="#ffc540"/></g>
 <g class="shoot"><path d="M135 103V35" stroke="#40785a" fill="none" stroke-width="6" stroke-linecap="round"/>
 ${[1,-1].map(sign=>`<g transform="translate(135 0) scale(${sign} 1)"><g class="leaflet"><path d="M0 59Q8 22 51 26Q51 61 0 59" fill="#59b354" stroke="#40894f" stroke-width="2"/><path d="M0 59L40 34" stroke="#277348" stroke-width="2"/></g></g>`).join('')}</g>
 <path d="M105 93h60l-9 41h-42Z" fill="#d56f49"/><rect x="101" y="87" width="68" height="12" fill="#f79858" rx="5"/></svg>
 ${act(light?'Move the light':'Touch the leaves','observe','plain')}</div>`
}
document.addEventListener('click',e=>{
 if(e.target.closest('.seedling')&&!lesson?.done){
  const changed=$('.seedling').classList.toggle('changed');
  if($('.seedling.living'))$('.seedling button').textContent=changed?'Open again':'Touch the leaves'
 }
})

