'use strict';
// Each row offers a choice and two reasons. The first idea is the better fit.
// The display order is shuffled once, then stays still while the child compares.
const thinkCards={
 shoulders:['「伸手就能摘下星星」想說甚麼？','坐得很高','孩子在爸爸肩上，覺得離星星很近。','手臂很長','手臂再長也碰不到星星。詩裏說的是孩子的想像。'],
 faces:['猜哪個是貪吃鬼。哪個線索更有用？','手裏拿着雞腿','雞腿是食物，讓人想到他很愛吃。','臉塗得很黑','這能說出臉的顏色，卻看不出他愛不愛吃。'],
 pe:['怎樣分辨運動的益處和活動？哪一句說出益處？','身體更強壯','這是做運動後得到的好處。','同學在轉呼拉圈','這是同學做的動作。再問一句，做完有甚麼好處？'],
 bike:['「我」摔倒兩次，為甚麼最後還能學會騎車？','休息後再練習','「繼續」和「終於」讓我們看到努力的過程。','媽媽替「我」擦汗','媽媽的照顧讓「我」舒服一點，踏腳踏還要靠自己練習。'],
 rabbit:['一隻兔子撞上樹樁。明天一定會再有兔子撞上去嗎？','不能肯定','這是偶然發生的事。想想農夫每天都能做甚麼。','一定會','發生了一次，並不代表每天都會發生。後來農夫等到了嗎？'],
 sheep:['已經丟了羊，修好羊圈還有甚麼用？','保護剩下的羊','堵上洞，狼就不能再從這裏進來。','找回丟了的羊','補洞能阻止狼再來，卻不能把已經丟了的羊帶回來。'],
 expand:['「我看見一隻鳥兒在天空中飛。」刪去哪一部分，就不知道有多少隻了？','一隻','「一」告訴我們數量，「隻」是量詞。','在天空中','拿走這部分，只會不知道鳥兒在哪裏飛。'],
 rewrite:['「大雨不停地下着。」哪句的意思一樣？','大雨下個不停。','兩句都說雨一直在下。試指出兩句中相同的詞。','大雨停了。','留意「不」字。雨停了，意思剛好相反。'],
 rhetoric:['「埋怨還有甚麼用呢？」說話的人想表達甚麼？','埋怨沒有用','答案已在心裏，這樣反問能加強語氣。','想聽埋怨的好處','句末雖然有問號，說話的人卻沒有請你列出好處。'],
 wordchoice:['「雙手___起球。」哪個字的部首能給你提示？','捧','提手旁提示這是手的動作。','棒','木字旁的「棒」可組成「球棒」，是一件用具。'],
 storyparts:['問「何時參加嘉年華會」，哪個答案合適？','昨天早上','「何時」問時間。「昨天」還能加上「早上」說得更清楚。','大埔海濱公園','這是地點。把問題改成「在哪裏」，這個答案就合適了。'],
 giraffe:['哪件事最能說明長頸鹿公公樂於助人？','伸長頸讓花貓過溪','這是公公的行動，花貓因此過了溪。','公公的頸很長','這是外貌。還要知道他怎樣用長頸幫忙。'],
 clues:['要說明老婆婆可能跌倒，先找誰的動作？','老婆婆','她扶着拐杖，雙手又在顫抖。這些細節說明她站不穩。','讓座的小朋友','小朋友的動作說明他願意幫忙。再找老婆婆需要幫忙的原因。'],
 leaflet:['十七日至十九日都收舊報紙。為甚麼有三天？','十七日也收','十七、十八、十九，共有三個可以交報紙的日子。','十九減十七是三','十九減十七是二。從十七日走兩步到十九日，起點也要算一天。'],
 schoolday:['哪句讓人知道你為甚麼喜歡小息？','我喜歡小息，因為可以和朋友玩。','「因為」後面寫出原因。你還有別的原因嗎？','小息時我在操場。','這句說出時間和地點。試加上感受和原因。'],

 floors:['The directory says “Library · 2/F”. The library is ___ the second floor. Which word fits?','on','The library is on the second floor. We use on for a floor.','in','We read in the library. That tells us the room we are inside.'],
 nest:['The hairbands are in the nest. How do we know who owns them?','Daisy knows the hairbands','Daisy recognises Holly’s two pink hairbands. She can tell us who they belong to.','The bird has them','The nest tells us where they are now. Can something you own be in someone else’s hands?'],
 scene:['Kevin saw a watch in the music room. Is it Audrey’s?','We need another clue','Ask Audrey what her watch looks like. Then compare the two watches.','It must be hers','We know a watch is there. More than one person can own a watch.'],
 jobs:['A vet and a nurse both help the sick. Which clue points to the vet?','The patient is an animal','The vet cares for sick animals. What might a nurse do?','The patient is sick','This clue fits both jobs. Ask who the patient is.'],
 holder:['Why should we join the boxes before wrapping them together?','To make one holder','Once the boxes stay together, we can wrap paper around the whole holder.','To change their colour','Wrapping paper can change the colour. Which step keeps the boxes together?'],
 travel:['What makes a seaplane different from a hot-air balloon?','It can land on water','Both fly, but a seaplane can float on water too.','It can fly','A hot-air balloon can fly too. Look for something only one of them does.'],
 rules:['“We mustn’t litter.” What if we drop the word “not”?','The rule reverses','Mustn’t means must not. “We must litter” would tell us to do the opposite!','The rule stays the same','Read both versions aloud. The little word “not” changes what we are told to do.'],
 habits:['Which sounds right after “Does he …”?','have a watch?','“Does” already goes with “he”. The next verb stays as have.','has a watch?','Say “He has a watch.” When we add does to ask, use have.'],
 where:['A train enters a tunnel and comes out the other end. Which word shows the whole trip?','through','Through takes us inside and out the other side.','in','In tells us where it is while we cannot see it. How did it get to the other end?'],
 people:['“I help ___.” The girl gets the help. Which word fits?','her','I do the helping. Her tells us who gets the help.','she','She works at the start of “She helps me.” Who does the helping there?'],
 now:['Change “every day” to “right now”. What should “He runs” become?','He is running','Right now means we can see it happening. Add is and double the n in running.','He run','Run alone does not tell us it is happening now. Try saying “He is …”'],
 articles:['Umbrella and uniform both start with u. Do we use an for both?','Listen to the first sound','An umbrella starts with “uh”. A uniform starts with a “yoo” sound.','Look at the first letter','The letters match. Say both words slowly. Can you hear two different sounds?'],
 ask:['The answer is “Twice a week.” Which question did I ask?','How often?','Twice tells us how many times something happens in a week.','What time?','A clock time such as four o’clock answers that. Does twice a week tell you the hour?'],
 point:['I move two watches far away. What changes in “These are watches”?','These becomes Those','They are now far away. There are still two watches.','Are becomes is','Moving things does not change how many there are. Is would fit just one watch.'],
 owner:['Why does “Holly’s hairbands” have two different endings?','Owner and number','The ’s tells whose. The s at the end of hairbands means there is more than one.','Two owners','Only Holly is named. Try “Holly’s hairband”. Which s has gone?'],
 edit:['“It’s blue.” How can you check the apostrophe?','Say “It is blue.”','The sentence still makes sense. The apostrophe stands in for the missing i in is.','Count the blue things','The number of things does not tell us where a letter is missing. Try saying the long form.'],
 join:['“It is raining, ___ we play inside.” Which word introduces the result?','so','First comes the reason. So tells what we do as a result.','because','Because introduces the reason. Try “We play inside because it is raining.”'],
 caption:['“The Chan family is having dinner.” What does “in the dining room” add?','Where','It names the place. Now try telling the same idea with the place first.','Who','The Chan family already tells us who. Point to the words that tell us the action.'],
 sequence:['Which cake step must come before baking?','Pour the mixture into a pan','The pan holds the mixture while it bakes.','Decorate the baked cake','Read the word baked. What must already have happened to the cake?'],
 notice:['Two pink notebooks turn up. Which detail helps the finder tell them apart?','Three flowers on the cover','Check the cover of each one. Does only one match that detail?','It is pink','Both are pink. Find a detail they may not share.'],
 mind:['Which detail helps a reader see why the teacher is helpful?','She explains homework','This shows something she does to help. Think of a time someone helped you.','She likes tennis','That tells a hobby. What would she do to help a pupil?'],
 digits:['In 702, why do we need the zero?','It holds the tens place','There are 7 hundreds, no tens and 2 units. Cover the zero. What is the 7 worth now?','We can leave it out','Read 72. Its 7 means 70. What happened to the 700?'],
 count:['Can 027 be the smallest three-digit number made with 0, 2 and 7?','No, it is just 27','There are no hundreds. Put the smallest non-zero digit first to make 207.','Yes, it has three marks','Read it aloud. Zero hundreds and two tens and seven units is only 27.'],
 add:['When 8 + 8 makes 16 units, what does the little 1 above the tens mean?','One ten','Bundle 10 units. Move that bundle one column left and keep 6 units.','One unit','A single unit stays in the units column. The little 1 moved one place to the left.'],
 friendly:['For 48 + 21 + 52, why add 48 and 52 first?','They make 100','8 + 2 makes a ten, so 48 and 52 make 100. Then add the 21.','It changes the total','Try 48 + 21 first. You get 69, then 69 + 52 is still 121. Only the work changes.'],
 subtract:['When we open one ten in 30, how many sweets are left before we eat any?','30','Two tens and ten loose sweets make 30. Trading changes the bundles, not how many sweets you have.','20','There are two full bundles left. Where are the 10 loose sweets from the open bundle?'],
 storysum:['A has 12. B has 5 more. Is 17 the number they have together?','17 is B’s share','12 + 5 tells us how many B has. To find both shares, add A’s 12 to B’s 17.','17 is the total','If B has 5 more than A, can B have just 5? Draw the two shares.'],
 opening:['I make both arms longer but keep them pointing the same way. What happens?','Same angle','An angle measures a turn. Slide Length and watch the yellow opening.','Bigger angle','The tips get farther apart. Look close to the corner. Did either arm turn?'],
 angles:['A corner fits the corner of a sheet of paper. I turn the sheet. What is the angle now?','Still a right angle','The two arms moved together. The opening still fits the same square corner.','An acute angle','A tilt can look like a smaller turn. Try turning the paper back without folding it.'],
 shortest:['What makes B the shortest way down to the line?','It makes a square corner','B goes straight to the line. Each sloping route also goes sideways.','It is near the middle','Cover the left end of the line. The middle moves but the shortest way is still B.'],
 compass:['I face east. Why is south on my right?','I turned with the arrow','Put your finger on east. Move one quarter turn clockwise. You reach south.','Right always means east','East is on the right of the map. Your own right changes when you turn.'],
 groups:['Four dishes have 3 buns each. What does the 4 tell us?','How many groups','Point to four rows. There are three buns in each row. Say 3 + 3 + 3 + 3.','How many buns in a dish','That would show four buns in each row. The total can be the same, but the rows tell different stories.'],
 smalltables:['Why does doubling 2 × 6 help us find 4 × 6?','Double each group','Six groups stay in place. Give each group two more. Now every group has four.','Double both numbers','That would make 4 × 12. We would have twice as many in each group and twice as many groups!'],
 bigtables:['How can 10 × 6 help you find 9 × 6?','Take away 6','We have six groups of ten. Remove one from each group to leave six groups of nine.','Take away 1','Removing just one leaves five groups with ten. We need nine in every group.'],
 more:['There are 3 bags of 6 chocolates and 2 loose chocolates. Should we use 8 × 3?','No, add 2 once','6 × 3 gives 18. Only two are loose, so add 2 to get 20.','Yes, add 2 to each bag','Three bags would get two each. That would mean six extra chocolates. How many are really loose?'],
 minutes:['At 1:48, which hour do we name when we say “minutes to”?','Two','The next hour starts in 60 − 48 = 12 minutes. Say twelve minutes to two.','One','One is the hour we have already passed. Follow the long hand forward to the top.'],
 interval:['From 10:45 to 12:15 the hour hand passes 11 and 12. Is that two full hours?','Only 1 h 30 min','One full hour takes us to 11:45. Another 30 minutes takes us to 12:15.','Two full hours','Two full hours would end at 12:45. The first and last jumps are only 15 minutes each.'],
 day:['Why does 12:00 a.m. show 00:00 on the other clock?','A new day begins','After 23:59 the hour count starts again at zero. This is midnight.','It is lunchtime','Noon is 12:00 p.m. On a 24-hour clock it stays 12:00.'],
 months:['Is the 28th always the last day of February?','Check the year','Compare February 2024 with February 2027. A leap year has a 29th day.','Yes, every year','Try February 2024. What date comes straight after the 28th on that calendar?'],
 dates:calendarDiscussion(schoolDay(2027,6,5),schoolDay(2027,6,10),false,false),
 coins:['Two $5 coins make $10. Will five $2 coins buy the same thing?','Yes, both make $10','The coins look different. Compare their values by counting in fives and then in twos.','Five coins buy more','Five coins are more pieces. Count their value aloud. Two, four, six, eight, ten.'],
 measure:['From 2 cm to 8 cm I see seven marks. Is the line 7 cm long?','It is 6 cm long','Trace the six spaces from mark to mark. Length counts spaces. When we count dates, we count the squares themselves.','It is 7 cm long','You counted the mark at 2 before moving. Has your finger travelled a centimetre yet?'],
 solids:['A shape has a triangular face. Does that prove it is a pyramid?','We need another clue','A triangular prism has two matching triangular ends. Check how the other faces join.','Yes, one triangle is enough','Look at the prism tab. Can you spot the two matching triangles?'],

 pollution:['A ship leaks fuel into the sea. What tells you which kind of pollution it causes first?','Where the fuel goes','It enters the water and can harm sea life. Follow the fuel from its source.','What the ship is called','A name may tell us which ship it is. To name the pollution, look for what gets dirty.'],
 protect:['What helps stop plastic waste before it is made?','Refill a bottle','Using the bottle again means we need fewer new bottles.','Recycle a used bottle','Recycling helps after we have used the plastic. Which choice helps us use less to begin with?'],
 report:['Tomorrow’s forecast and today’s report both give a temperature. How can we tell them apart?','Look for the time','Tomorrow is still to come. A forecast tells us what may happen.','Pick the bigger number','Tomorrow could be warmer or cooler. The temperature alone cannot tell us which day it is.'],
 observe:['The leaves are moving a lot. What do they tell us more about?','Wind force','Look at what the wind moves. Compare still leaves with moving branches.','Temperature','Leaves can blow about on hot and cold days. A thermometer would give us the temperature.'],
 rain:['Cup A has more water, but we left it out twice as long. Did it rain more there?','We cannot tell yet','The longer time could explain the extra water. Start and stop both cups together.','Yes, the water is higher','You spotted a real difference in the cups. Could extra collecting time also make the water higher?'],
 seasons:['Why watch the same tree in each season?','To see how it changes','When we keep the tree the same, we can follow its leaves from buds to bare branches.','Every tree flowers together','Cotton trees flower in spring and lotus flowers bloom in summer. Different plants have different times.'],
 adapt:['Why might an elephant spray itself with water on a hot day?','To cool down','As water dries, heat leaves its body. A horse sweating uses a similar idea.','To keep heat in','Penguins huddle to keep heat in. What does an animal need to do when it is already hot?'],
 wildlife:['How are flying south and sleeping through winter different?','Only one means moving away','Some birds travel to warmer places. Some animals stay and become less active.','Both are long journeys','An animal in a deep sleep stays where it is. Think about how much it moves.'],
 facts7:['The question asks which part of a carrot we eat. What sort of answer do we need?','A plant part','Root names the part. Try starting your answer with “We eat the …”','A number','A number answers “how many”, like the question about bones. What does “which part” ask for?'],
 facts10:['The polar bear looks white. Does this tell us the colour of its skin?','We see its fur','The class question asks about the skin underneath. The skin is black.','The skin must be white','Its white coat is what we see first. Which word in the question tells us to look underneath?'],

 timeoff:['Chinese painting and street dance are on different days. Is the day enough to choose a class?','Check the ages too','Chinese painting is for ages 6–12. Street dance starts at age 12. Both the day and the age must fit.','Just check the day','The day tells when to go. Which part of the leaflet tells who can join?'],
 care:['Why does Hera walk slowly with her older dog?','Its needs change','Hera changes how she cares for her pet as it grows older.','It needs no care now','An older dog still needs its owner. What does Hera do differently on the walk?'],
 private:['Why could a photo of a test paper tell a stranger about Amanda?','It may show personal details','The name on the paper can tell someone who it belongs to. Think about what else is in the picture.','It is just a picture','A photo can show words too. What might be written at the top of a test paper?'],
 project:['Which gives Hugo a picture that he made himself?','Taking a photo at the Gardens','Hugo makes the picture by taking the photo himself.','Copying a picture he finds','Finding a picture does not make Hugo its creator. Who made it, and has Hugo asked to use it?'],
 friends:['Eva cannot find the coloured pencils. Does that mean she wanted to upset Henry?','Ask what happened','We know the pencils are missing. Listening helps the friends understand each other.','Henry is upset, so yes','Henry’s feelings matter. Do his feelings tell us what Eva meant to do?'],
 respect:['Henry says the kicking hurts. What matters most now?','Stop and listen','Stop when a friend is hurt. Listen to what Henry says and respect his choice.','Keep the game going','Even if someone meant to play, Henry is hurt. What did he ask his friend to do?'],
 toys:['What makes a doctor playset good for using your imagination?','You can act out a role','You can pretend to do a job. What other playset lets you pretend?','It is a kind of toy','That is true of the tricycle too. Think about what you do when playing doctor.'],
 gift:['The dinosaur costs less than the car. Why might Henry still choose the car?','His brother likes moving toys','The car fits the $50 budget and his brother’s interest. He still needs to check the age label.','It must cost the least','The $40 figure costs less than the $45 car. Think about what his brother enjoys as well as the price.'],
 festival:['The report mentions 200 and more than 3,500. Which number tells us how many schools?','200','Look for the word schools. The larger number tells how many young people took part.','More than 3,500','That number counts young people. More than one pupil can come from a school.'],
 fishing:['Why change the two fishing boats?','To take passengers to sea','Visitors can learn about fish. Carrying passengers also gives fishermen another way to earn a living.','To change the kinds of fish','Visitors learn about common fish. The boats changed what people could do on board.'],
 foil:['The report uses 15 twice. Does it mean the same thing both times?','No, check what it counts','15–8 is the final score. The other 15 counts the athletes Hong Kong sent.','Both count athletes','Look at the 8 next to the 15. Those two numbers tell us the result of the final.'],
 lights:['Which clue explains why the blue lights stayed up longer?','Visitors enjoyed them','The visitors’ reaction gives the reason for keeping the display longer.','30 November 2026','That tells us when the display ended. What tells us why it was extended?']
};

const dateQuestions=[[2027,6,5,5,true],[2027,6,8,0,false],[2027,3,31,2,false],[2027,12,30,3,true],[2027,2,27,2,false],[2027,6,8,4,false]];
const rulerEnds=[7,9,8];
const ideaCounts={dates:dateQuestions.length,compass:4,solids:1};

// Objective: Change the numbers or the question without turning a discussion into a test.
// Expected output: A new situation, a conclusion with its reason, and a tempting alternative with its reason.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
function mathsQuestion(id,turn){
 const n=turn%3,a=3+n,b=5+n,g=a*b;
 switch(id){
  case 'dates':{
   const [year,m,d,diff,stay]=dateQuestions[turn];
   const {a:start,b:end,jumps,days}=countDates(schoolDay(year,m,d),schoolDay(year,m,d+diff));
   if(stay)return [`We arrive on ${start.short} and go home on ${end.short}. How many nights do we sleep at camp?`,
    `${jumps} nights`,`One sleep takes us to the next date. There are ${jumps} jumps.`,`${days} nights`,`We visit on ${days} dates. On the last one we go home before bedtime.`];
   if(!diff)return [`The show starts and ends on ${start.short}. On how many dates can we see it?`,'1 day','We can see it on the starting date. No jump is needed.','0 days','There are zero jumps, but we can still go to the show that day.'];
   return [`The fair opens every day from ${start.short} to ${end.short}. Both dates count. How many days?`,`${days} days`,`Count ${start.short} as day 1. Then make ${jumps} jumps. ${jumps} + 1 = ${days}.`,`${jumps} days`,`That counts the jumps. Were the gates open on ${start.short} too?`]
  }
  case 'digits':return [`Move the ${b} in ${b}0${a} from hundreds to tens. What is it worth now?`,`${b}0`,`${b} tens make ${b}0. The same digit now has a different job.`,`${b}00`,`That was the value in the hundreds column. Which column is it in now?`];
  case 'count':return [`Count on ten from ${a}95. Where do you land?`,`${a+1}05`,'Nine tens and one more ten make a new hundred. Keep the five units.',`${a}96`,'That is one step of 1. Which digit stays the same when we add 10?'];
  case 'add':return [`${a-2}8 + ${b-1}5 starts with 8 + 5 = 13. How many tens do we have in all?`,`${a+b-2} tens`,`The 13 gives one extra ten. Add ${a-2} + ${b-1} + 1.`,`${a+b-3} tens`,'You counted the old tens. Can you bundle ten of the 13 units?'];
  case 'friendly':return [`In ${a}8 + 11 + ${9-a}2, which pair would you add first to make 100?`,`${a}8 + ${9-a}2`,'8 + 2 makes the tenth ten. Now add the 11.',`${a}8 + 11`,`This gives ${a+1}9. It still works, but is there a pair that makes a round hundred?`];
  case 'subtract':return [`${a}0 stickers. Give away ${b}. How many are left?`,String(a*10-b),`Open a ten. 10 − ${b} leaves ${10-b} loose stickers. Keep the other ${a-1} tens.`,String(a*10+b),'Giving stickers away makes the pile smaller. This number would be right if someone gave you more.'];
  case 'storysum':return [`I have ${b} shells. You have ${a} more than me. How many do we have together?`,String(2*b+a),`You have ${b} + ${a} = ${b+a}. Now include my ${b} too.`,String(b+a),'That is how many you have. Which pile is missing?'];
  case 'opening':case 'angles':return [
    ['I turn a right angle so one arm points down. Is it still a right angle?','Yes','Its opening still fits a square corner.','No','Turning the paper moves both arms together. Try lining it up again.'],
    ['A corner opens wider than a right angle but less than a straight line. What is it?','Obtuse','An obtuse angle opens wider than the corner of your book.','Acute','An acute angle is smaller than your book’s corner.'],
    ['I keep one arm still and turn the other closer to it. What changes?','The angle gets smaller','The opening gets narrower.','The angle stays the same','The arms did not get shorter, but look at the space between them.']
   ][n];
  case 'shortest':return [
   ['Imagine the dot straight above A. Which path is shortest now?','A','The shortest path goes straight down from the new dot.','B','B was shortest from the old dot. Is B still directly below the dot?'],
   ['If I extend the line on the right, is B still the shortest path from the same dot?','Yes','B still meets the line at a right angle.','No','The line got longer. Did the dot or B move?'],
   ['What if C is directly below the dot instead?','Choose C','C now makes the square corner.','Choose A','A is off to the side. Look for the square corner.']
  ][n];
  case 'compass':{
   const dirs=['north','east','south','west'],i=turn%4;
   return [`Face ${dirs[i]}. Turn a quarter turn left. Which way do you face?`,dirs[(i+3)%4],`Trace a quarter turn to the left from ${dirs[i]}.`,dirs[(i+1)%4],`That is a right turn from ${dirs[i]}. Try turning the other way.`]
  }
  case 'groups':case 'smalltables':case 'bigtables':{
   const size=id==='bigtables'?a+4:a,total=size*b;
   return [`There are ${b} rows with ${size} seats in each row. We add one whole row. How many seats now?`,String(total+size),`We add ${size} seats at once. ${total} + ${size} = ${total+size}.`,String(total+1),'That adds a single seat. How many seats go into a whole row?']
  }
  case 'more':return [`There are ${a} boxes of ${b} buns and 2 loose buns. How many buns?`,String(g+2),`Count the boxes first. ${b} × ${a} = ${g}. Add 2 just once.`,String(g+2*a),'This puts two extra buns in every box. How many extra buns can you see in the story?'];
  case 'minutes':return [`At ${a}:${60-b}, how many minutes until the next hour?`,`${b} minutes`,`A whole turn takes 60 minutes. 60 − ${60-b} = ${b}.`,`${60-b} minutes`,'That many minutes have already passed. What is left in this hour?'];
  case 'interval':return [`We start at ${a}:45. What time is it 90 minutes later?`,`${a+2}:15`,`Add one hour to reach ${a+1}:45. Then 15 minutes to the hour and 15 more make ${a+2}:15.`,`${a+1}:15`,'This is just 30 minutes later. Where is the other whole hour?'];
  case 'day':return [`School finishes at ${a}:00 p.m. What would a 24-hour clock show?`,`${12+a}:00`,`It is ${a} hours after noon. 12 + ${a} = ${a+12}.`,`0${a}:00`,'That is early in the morning. Did noon already pass?'];
  case 'months':return [`Today is ${b} May. What date is the same weekday next week?`,`${b+7} May`,'Move down one row. You made seven jumps.',''+(b+6)+' May','Counting today as one gives seven dates. Here we want seven jumps.'];
  case 'coins':return [`I swap ${a} $2 coins for $1 coins. How many coins will I get?`,String(a*2),`Each $2 coin is worth two $1 coins. Double ${a}.`,String(a),'That keeps the number of coins the same. Would they still buy the same amount?'];
  case 'measure':{
   const end=rulerEnds[n];
   return [`One end of a pencil is at ${a} cm. The other is at ${end} cm. How long is it?`,`${end-a} cm`,`Count the spaces. ${end} − ${a} = ${end-a}. Slide both ends one mark. Does the length change?`,`${end} cm`,'That is the end mark. The pencil does not start at zero.']
  }
  case 'solids':return ['Two circular faces and a curved side. Which solid fits?','Cylinder','Find its two flat circles. The middle surface can roll.','Triangular prism','Its ends are triangles. What shape are the ends here?'];
 }
}

// Objective: Encourage predictions and comparison without any marks, logging or automatic advancement.
// Expected output: A prompt with feedback tied to the chosen idea and a separate maths scenario control.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
function thinkingActivity(book,unit){
 const zh=book.id==='chinese',math=book.id==='maths',box=$('.thinking');
 let turn=-1;
 box.innerHTML=`<div class="think-heading">${badge('book')}<h2>${zh?'想一想':'Think together'}</h2></div>
  <p class="think-ask" tabindex="-1"></p><div class="ideas"></div>
  <div class="idea-why" role="status"></div>
  <button class="see-model" hidden></button>
  <div class="think-tools"><button class="compare-idea" hidden>${zh?'看看另一個想法':'Why not the other one?'}</button>
   ${math?`<button class="new-idea">Try another ${icon('redo',17)}</button>`:''}</div>`;
 const question=box.querySelector('.think-ask'),answers=box.querySelector('.ideas');
 const reply=box.querySelector('.idea-why'),compare=box.querySelector('.compare-idea');
 // Objective: Keep each answer paired with its explanation after shuffling.
 // Expected output: Two reversible choices and a short explanation of both after comparison.
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
 // Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Changed | NK-20270102-DRAG
 const ask=card=>{
  question.textContent=card[0];reply.replaceChildren();compare.hidden=true;
  const see=box.querySelector('.see-model');
  const model=$('#model');
  const showDate=unit.id==='dates',canDraw=['groups','smalltables','bigtables','measure','more'].includes(unit.id);
  see.hidden=(!showDate&&!canDraw)||(showDate&&turn<0);
  see.textContent=showDate?'Show on calendar':'Show the picture';
  see.onclick=()=>{
   if(showDate){
    const range=turn<0?[2027,6,5,5,false]:dateQuestions[turn];
    $('.example-pager select').value='custom';
    calendarLesson(model,0,range)
   }else{
    const a=3+turn,b=5+turn;
    let tab=0,values;
    if(unit.id==='measure'){
     values=turn<0?[2,8]:[a,rulerEnds[turn]]
    }else if(unit.id==='more'){
     tab=2;values=turn<0?[6,3]:[b,a]
    }else if(turn>=0){
     values=[unit.id==='bigtables'?a+4:a,b]
    }else{
     tab=unit.id==='groups'?1:0;
     values={groups:[3,4],smalltables:[2,6],bigtables:[10,6]}[unit.id]
    }
    const picker=$('.example-pager select');picker.selectedIndex=tab;picker.onchange();
    model.querySelectorAll('input').forEach((el,j)=>el.value=values[j]);
    model.dispatchEvent(new Event('input'));
    $('.example-pager select').value='custom';
    $('.study-example').textContent=card[0]
   }
   model.scrollIntoView({block:'center'});
  };
  const order=shuffle([1,3]);
  answers.innerHTML=order.map(n=>`<button aria-pressed="false">${esc(card[n])}</button>`).join('');
  const buttons=answers.querySelectorAll('button');
  buttons.forEach((btn,i)=>btn.onclick=()=>{
   buttons.forEach((other,j)=>other.setAttribute('aria-pressed',i===j));
   const choice=order[i],good=choice===1;
   reply.className='idea-why '+(good?'fits':'consider');
   reply.innerHTML=`<b>${good?(zh?'這個想法有根據！':'That fits!'):(zh?'再想一想':'Look closer.')}</b> ${esc(card[choice+1])}`;
   compare.hidden=false;
   compare.textContent=good?(zh?'為甚麼不選另一個？':'Why not the other one?'):(zh?'看看另一個想法':'Compare the other idea');
   compare.onclick=()=>buttons[1-i].click()
  })
 };
 if(math){
  box.querySelector('.new-idea').onclick=()=>{
   turn++;
   const cycle=ideaCounts[unit.id]||3;
   if(turn===cycle)turn=-1;
   if(turn<0&&unit.id==='dates'){
    const picker=$('.example-pager select');picker.selectedIndex=0;picker.onchange()
   }
   else ask(turn<0?thinkCards[unit.id]:mathsQuestion(unit.id,turn));
   question.focus({preventScroll:true});
  }
 }
 if(unit.id==='dates')$('#model').addEventListener('calendarquestion',e=>{turn=-1;ask(e.detail)});
 else ask(thinkCards[unit.id])
}

// Each distractor in the original pick activities is explained in its own context.
const whyChoice={
 shoulders:['聞到味道是鼻子能感覺到的。找一件孩子只能在想像中做到的事。','孩子真的可以坐在爸爸的肩膀上。哪件事在現實中做不到？'],
 pe:['這說明同學坐在哪裏。想想運動後身體有甚麼改變。','這說明甚麼時候上課。要找的是做運動得到的好處。'],
 clues:['乘客多只告訴我們車廂裏的情況。找一個老婆婆身上的線索。','肚子餓的是「我」。題目問的是誰站不穩？'],
 friendly:['If you start with 43, you need 57 to make 100. Is 57 here?','73 needs 27 to make 100. Look for a pair whose tens and units both work.'],
 opening:['Longer arms change how far apart the tips are. Look at the opening near the corner.','Sliding the angle moves both arms together. Does either arm turn away from the other?'],
 shortest:['A goes left as well as down. Can you go straight down instead?','C goes right as well as down. Which line makes a square corner?'],
 groups:['4 + 5 adds the number of rows to the seats in one row. We need 5 seats again for every row.','4 + 4 + 4 shows three rows of four. How many seats are in one row here?'],
 dates:['12 − 8 counts four jumps. You are at the show on 8 June before you make a jump.','Check the last date. Six dates starting on 8 June would take you to 13 June.'],
 protect:['Water from that drain can reach a river or the sea. Where would the waste go?','Old fishing nets can trap animals. Would leaving the nets there protect sea life?'],
 private:['Many people can read the same book. Does the title tell you which person is reading it?','A picture of just an animal tells you about the animal. Which details tell you about a person?'],
 project:['The report belongs to the person who wrote it. How could Hugo get information himself?','Pirated software ignores the creator’s work. Which choice respects the person who made it?'],
 respect:['Keeping quiet may leave Macy without help. What could she say or who could she tell?'],
 gift:['The robot can move, but it costs $200 more than Henry has. Check both clues.','The figure is within budget. Does it also fit his brother’s wish for a moving toy?']
};

// Objective: Explain the specific misconception before suggesting a possible next step.
// Expected output: A targeted clue without penalty or advancing the exercise.
// Date: 2027-01-02 (Asia/Hong_Kong) | By: Codex | Created | NK-20270102-THINK
function choiceHint(unit,word,count,zh){
 const a=unit.activity;
 if(a.kind==='pick')return whyChoice[unit.id][a.others.indexOf(word)];
 if(a.kind==='match'){
  const alt=a.pairs.find(p=>p[1]===word)[0],target=a.pairs[count][0];
  return zh?`「${word}」和「${alt}」相配。這次要找的是「${target}」。`:
   `“${word}” fits “${alt}”. Look at the difference. We need “${target}”.`
 }
 const left=count?a.steps[count-1]:'';
 if(left)return zh?`「${left}」之後還有一步才到「${word}」。中間漏了甚麼？`:
  `Between “${left}” and “${word}” there is more to do. What did we skip?`;
 return zh?`「${word}」之前要先交代甚麼？`:`What needs to come before “${word}”?`
}
