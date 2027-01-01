# NK-20261226-CAVE · Learning Quest
26 December 2026, Hong Kong · Codex

The previous home opened a sequence of ten lessons. The new entrance is a scrollable descent, with a reading scene at each stop, open stage access, two practice games and a final encounter. The separate Shadow Campaign remains accessible. A new Frizzy sprite replaces the earlier guide. Reference before this change is 15f6048 on main.

Clock and duration are free teaching pages. The practice day starts at 7:35 am and bedtime is 10 pm. Use continuous rotation, whole hours and individual minutes. Solve forward, backward and elapsed time with explicit day changes. Equal endpoints default to zero, with a choice of the following day.

Keep existing learning progress keys and RPG saves. New stars record completion only. Use the existing question and quiz mechanisms for Humanities and New Science. Keep school materials and pupil information outside the code change.

Source review
- Primary 2 General Studies Term 1 master OCR, section 6, Humanities 2B textbook units 4, 5 and 6. Use the named terms there for both keys and alternatives.
- General Studies Term 1 News 1 to 9, individual news item numbers in the cards.
- Section 5 and New Science 2A workbook transcription, chapters 1 to 3. Use observation prompts to apply the school concepts.

## Term 1 lessons · NK-20270101-REVIEW

The previous teaching pages model time. Add a separate subject library to Home, Choose Stage and Grown-ups for the January Term 1 exam. Use the exam syllabus as the scope and the reviewed material for what to teach. Keep the earlier story, time tools and question banks available. Each lesson offers a worked example the child can change, a short activity with an explanation and a way to revisit it. No timer or marks. Never infer mastery from a tap.

There are 79 checklist entries and one optional extra. Use `node scripts/review.test.mjs` to check references, examples, activity data and checklist counts.

- Chinese I covers lessons 8, 9, 11, 12, 14 and 15, supplementary and reading exercises 3–5 and a writing model from previous work.
- General English covers units 3, 4 and 6, word banks, class exercises, tasks 5–10, Little Explorer 2 and 3, grammar 1–11 and writing 1–5. Show Grammar 12 as awaiting material. The omitted audio and game pages are not reconstructed.
- Mathematics I and II cover units 1–19 using the textbooks, workbook, worksheets and assessments 1–4. Keep solids from Assessment 4 clearly separate from the textbook list.
- Primary Science covers chapters 4–6, workbook pages 8–19 and Do You Know 7–12. Humanities covers chapters 2–5, workbook pages 4–13 and News 6–9. Leave News 10 pending. Treat news as the supplied reports. Use only course examples for Humanities.
- This guide groups related skills for revision. The school determines the test format. Keep the evidence map, personal details, documents and scans outside the web tree.

Optional local review marks live under the existing academy save at review[lesson id]. Reset learning progress also clears them. An older save opens with an empty checklist. No stars, exam results, written work or RPG changes. Remove the new page, scripts, menu links and build entries to revert, leaving optional marks harmless. See [checks](REVIEW.json).

### Think together · NK-20270102-THINK

The first version explained a solution after an activity. The parent wants a reason for each choice and different situations to explore together. Offer a short conversation starter in every lesson. Let the child try either explanation without a score, streak, timer or automatic review tick. Keep existing practice answers, free writing, topic links and saves intact. Use the current class material for Humanities. Keep the new prompts separate from the test bank.

Show why subtracting dates measures the jumps between them. Count both endpoints only for a question about all the dates including the first and last. Let the child pick real dates, compare a day event with nights away and work forwards or backwards. Show the first day even for zero jumps. Use calendar dates across month and year boundaries. Make related maths examples changeable so families can compare cases. Reverting this slice restores the previous review scripts, lesson stylesheet, tests and page generator together, followed by a site rebuild. There is no save migration. See [interaction checks](THINK.json).

### Multiplication patterns · NK-20270102-PATTERNS

The review lessons already model one set of equal groups. Add a free teaching page at `multiplication.html` for exploring how the whole table fits together. Link once from the Maths checklist. The standalone page uses no game scripts. Keep topic counts, marks, question banks and saves unchanged. See [pattern checks](PATTERNS.json).

Start at 10 × 10 and let families explore 2 to 25. Use touch or mouse to trace factors and find equal products. Offer colours without answers, ranges of five or ten starting at 1, a visible blue scale and a separate divisibility pattern. Count ordered pairs inside this table and distinguish rectangles that are only turned around. Add a growing square, last-digit paths, a times-table comparison and discussion questions with reasons. Keep all activity local and ungraded. Removing the link and this standalone page requires no migration.

### Hands-on review · NK-20270102-DRAG

The first teaching screens asked for repeated taps. For iPad and Mac, prioritise a workspace with movable objects and the activity in view. Keep the phone layout usable and the tap and keyboard routes available. Match cards to clues in any order, put steps in numbered spaces and drag choices to the question. Let learners revise an arrangement without losing correct work. Allow date ranges to be swept out on the calendar, coins to move between the tray and purse and lesson diagrams to respond directly. Drag cancellation discards the preview. Maintain the ungraded discussions, practice content and explicit review marks. Only teaching pages load the gesture code. Revert the review assets, build entry and tests as a set and rebuild to return to the earlier interaction. See [workspace checks](DRAG.json).

## Teaching clock · NK-20261226-LINKED and NK-20261226-ROUTINE

In **Teach time → My day**, the blue clock moves in whole hours and the orange clock in minutes. Both show the same time. The 24-hour reading is above the 12-hour reading. Use the hour bar to move from yesterday through today to tomorrow while keeping the minutes. Move the minute bar to 60 to reach the next hour. On release it returns to 00.

Tap **23:59** and then **+1** under Minutes. The end of one day at 24:00 is the next day's 00:00, also called 12:00 a.m. Use **−1** to go back. Compare midnight with **Noon**, which is 12:00 p.m.

Tap the current activity to find **My school day**. Each button shows both time formats and sets both clocks on the chosen day. Wake-up is at 07:35, school runs from 08:30 to 15:00, and tutorial from 16:00 to 17:00. Shower is at 18:00, dinner around 19:00, homework from 20:00 to 21:00 and bedtime at 22:00. The sleep example still spans 9 hours and 35 minutes.

### Past & to · NK-20261227-PAST

**Teach time → Past & to** adds a third free clock page. Move the minute hand to see the spoken time. Count clockwise from 12 for minutes past the current hour, then towards 12 for minutes to the next hour. Practise o’clock, quarter past, half past and quarter to. There are no marks or saved answers. See the [checks](PAST.json). To revert, remove the words page and its routing, navigation and clock changes, keeping the other teaching pages.

### Time jumps · NK-20261227-JUMPS

Use **Add time**, **Take away** or **Time between** to teach a complete example. Both clocks, their two readings, the answer and the working stay visible. The timeline groups whole hours between the first and last hour marks. Omit empty parts. Count backwards from the end for subtraction. A number line uses 24-hour labels to make noon clear. The working shows how 60 minutes make an hour and how to trade an hour for 60 minutes when subtracting.

**Time between** adds the minute jumps before combining them with the blue whole hours. At 60 minutes or more, carry one hour and keep the remaining minutes. For 13:05 to 16:35 the two minute jumps make 90 minutes. Move 60 minutes to the 2 hours and keep 30 minutes. The total is 3 h 30 min. The two minute strips use one scale to show the jump lengths and how 60 minutes fill one hour. The bottom strip shows every full hour and the remaining minutes in proportion to the complete duration. The striped blue hour comes from the minute jumps. The [carry checks](CARRY.json) cover this change from direct subtraction. Restore its sources from 866faf3 to revert it.

**Hours first** keeps the existing number line cut at whole hours. The second view takes full hours from the starting time, preserving the minute reading, then adds the remaining minutes. Take away starts at the end and moves left. Read each blue block as one hour. Teal shows remaining minutes. In the regrouping picture, the purple first piece and the striped part of the gold second piece make the striped blue hour. The [hour-first checks](HOURFIRST.json) cover this change. Restore its sources from cdb51dc to revert it.

The old step-by-step reveal in `durationPage.draw.render` and its jump buttons are replaced by the live example. The sleep link, same-time choice of zero or a full day and the My day controls remain available. No progress or question data changes. See the [verification record](JUMPS.json). Restore its sources from b5cfb8b to revert this change.

### One school day · NK-20261226-DAYLINE

The small hour bar covers three whole days. To compare the two ways of telling time, **My school day** adds a full-width view from yesterday at 20:00 to tomorrow at 08:00. Today occupies the middle 24 hours. Grey areas show the four hours before today and the eight hours after. Each printed hour pairs its 24-hour and 12-hour numbers. Narrow screens show fewer labels over the same time span.

Pick an hour or move the marker to set the linked clocks. The activity strip shows the length of sleep, school, tutorial and homework, with separate markers for shower and dinner. Use the activity buttons underneath for exact times on the selected day. The detailed view stays fixed when the clocks go outside it. The [change record](DAYLINE.json) lists checks and sources. Restore those files from 10764c7 to remove this view. No save data changes.

Run `node scripts/clock.test.mjs` to check time conversion, both scales and the activity times. The linked clock replaces the separate scale tabs from NK-20261226-CLOCK. The angle helper in `assets/teaching.js` moved from `teachingClock` to `turnClock`.

## Mini Games

The small wizard tile shared a selector with the cave map. The duel was a shallow strip, and the static strike pose obscured the running animation. Give all thirteen games equal entries. Fill the play space and keep the question readable in portrait and landscape. Use existing directional sprite frames, crouches, specific spell art and the wizard’s counterattack. Keep new artwork local to the learning site.

### Seven standalone games

NK-20261226-SEVEN · 26 December 2026, Hong Kong · Codex

The Mini Games shelf grows from six to thirteen entries. These seven games are open from the start. Each stores its own round under `mini-<game>` in the existing arcade save. Resuming restores the current task, first tries and previous progress with a fresh board and clock. Story stops, school questions, older bookmarks and RPG saves are unchanged.

Choose five or ten tasks. Use the short English cards, sums and differences to 20, or times tables. Mixed practice combines English and Maths. Word Builder has its own spelling clues. Each correct answer advances one step. A wrong answer gives a clue and another try. Obstacles, missed shots and missed catches are movement practice and do not count as subject errors. Pause, hidden tabs and feedback suspend the clock. Completion earns one star per game.

| Game | Play | Seconds per task |
| --- | --- | --- |
| River Hopper | Jump to the right moving log and cross the river in five hops. | 25 |
| Brick Breaker | Aim a ball, break the covers and rebound from a paddle to reach answer bricks. | 30 |
| Mine Cart Rush | Switch rails before the cart passes a sign. | 25 |
| Bubble Pop | Aim and fire at an answer bubble, including bank shots. | 25 |
| Shadow Maze | Collect answers, avoid a shadow and find a shield. | 35 |
| Daddy’s Snack Catch | Move the basket to catch a snack and dodge rubbish. | 25 |
| Word Builder | Drop letters into place, swap them and check the word. | 40 |

The [arcade sprite sheet](../assets/arcade-treasures.png) has nine transparent tiles. The scenes animate fish, splashes, floating lotus flowers, glowing crystals, lanterns, a mine cart, a shield, stars and Daddy’s basket. Furry uses the existing directional walk frames in the maze. In Brick Breaker the flame turns with the rebound. Reduced motion keeps decorative sprites still.

See [the change record](SEVEN.json) for files and checks. The base is 17849f6 with the existing local arcade work preserved. To roll back, restore the pre-change Mini Games menu and generator together, remove the seven-game scripts, stylesheet and sprite sheet, then rebuild. Older builds ignore the extra save slots.

### Word Snake and Star Patrol

NK-20261226-ARCADE · 26 December 2026, Hong Kong · Codex

Each of the eight story scenes gives the child one goal. The clock drops a key, the snake gives it back, and the key opens the wizard’s door. Frizzy first joins the sisters in the garden. Stage names match the map. The 17 lesson levels use shorter prompts, with separate lines for the steps of longer problems. Humanities and science retain the existing sources, questions and answer keys. Only the introductions changed in those lessons.

The original snake waited for a destination and found a path. The original patrol showed six different shapes. Both story and standalone rounds now use steering or aiming throughout the question.

**Word Snake** moves continuously around a wrapping 48 × 48 meadow. Swipe, tap a direction from the centre or use the arrow keys. The camera shows at least 22 columns and 20 rows. The snake takes one step every 260 ms. Six small bubbles appear together. Three words are repeated once on each side so she can choose a route around a rival. Touching either copy grades one answer. All the bubbles pop together and a fresh set appears on the same field. Correct answers grow the snake. Wrong answers keep the sentence and show a clue. Passing the field brings the words back without restarting the timer.

The two computer snakes aim for the green head and try to cut across its path. A rival can hit the player on its own move. A short protected start gives time to read. Avoid rocks, bombs, your own body and both rivals. Cut across a rival so it runs into your tail to earn one shield. A collision takes the shield or one of three hearts and gives six steps of protection. Refill hearts at zero and retry the current word with earned length. Collisions never enter the English answer history.

**Star Patrol** brings down one row of four matching gold stars. Alternatives are positive, at most 100 and within four of the product. Tap a lane or slide to aim and release to cast. On a keyboard use left, right and Space. A wrong or late shot costs one of three hearts. Retry the same problem after a hint and refill at zero. Cycle Fuzzy, Furry and Fluffy with a stronger effect on three consecutive first tries.

Existing bookmarks retain the current question, progress and first attempts. Older options are adapted when first played. Resuming Word Snake starts a fresh field at the earned length. Map coordinates, shields and enemies are local to that play session. Keep personal data and school material out of this arcade change.

[Rival and bubble checks](RIVALS.json) cover both routes into Word Snake. Restore the listed snake changes from cdb51dc to return to two words and the earlier opponent behaviour, preserving separate Time jumps edits. Saved question order and progress are unchanged.

The previous implementation is preserved in commit 17849f6. In `assets/arcade.js`, `snakeRoute`, `insideGrid` and `startArcade.drawSnake` gave way to movement, collisions and the camera in `assets/snake.js`. The shared countdown handles the former `startArcade.play.startClock` work. In `assets/patrol.js`, `spaceObject` draws a single star design and the old `constellations` list is retired. Restore the previous scripts, styling and generated trail entry together to roll back. See [the arcade change record](ARCADE.json).

Dark Wizard rewards six correct answers with six spell choices and a team finish. Incorrect answers allow another attempt at the same question. Keep first answers distinct from completion and give each standalone round its own bookmark. Respect pause and reduced motion. The still-target option changes motion only.

Moved home() from assets/academy.js to assets/journey.js. The previous version is preserved in the reference commit above.

### Timing

The clock measures active decision time. Pause dialogs, background tabs and result animations do not use the answer window. Each saved round resumes with a fresh clock on the saved problem. The last five seconds are highlighted.

| Game | Time | At zero |
| --- | --- | --- |
| Word Snake | 30 seconds per word | Hint and retry the same word |
| Star Patrol | 20 seconds per wave | Lose one heart and retry, with a still-target option |
| Frizzy’s Pairs | 60 seconds for four pairs | Keep the matches and try another minute |
| Potato Chip Crunch | 30 seconds per target | Show an example and the swap on retry |
| Dark Wizard | Untimed | Read and choose a spell after each correct answer |
| Castle Battle | Existing RPG time for each eligible prompt | Existing RPG turn penalty |

Castle Battle is a 3 HP practice fight. Prefer timed standalone questions in the current subject, term and tier. Where no timed item exists, keep the selected study focus and the original untimed pacing. Award practice XP and leave campaign progress alone. The crystal hall and courtyard have flat floors across the width of the scene. Keep the winding cave path on the map. The original castle PNG is retained alongside a web-specific courtyard asset.

### Potato Chip Crunch

Choose mixed practice or a single operation. Each round has five targets. Touch two adjacent chips or swipe one space to exchange them on an 8 × 8 tray. Chip colour has no effect. Try any uninterrupted horizontal or vertical line of 2, 3 or 4 numbers. For subtraction, start at either end and subtract the rest in sequence. A four-chip match clears its immediate neighbours too.

Clear existing matches automatically and let new chips fall. Show up to three waves of clears before refreshing if the board is still matching. Automatic matches count as chips collected. Only the player’s swap advances the target. Ensure a one-swap solution before starting the clock. Invalid swaps bounce back, and the hint outlines a legal swap. Show the five player equations at the end. Older 5 × 5 bookmarks retain their target and progress with a new tray.

## Verification

The local site build and engine checks passed. `node scripts/arcade.test.mjs` checks all 31 recipes across 3,100 boards, clock suspension and expiry, valid lines, gravity, blast edges and wave choices. WebKit checks covered phone and tablet layouts, keyboard and touch, local saves, pauses, hints, retries, wizard spells, a quick castle victory, both teaching tools and the new subjects. Physical devices and the published domain have not been tested. See [CAVE.json](CAVE.json) for the change record. To roll back, restore the previous code, artwork and generated pages together.
