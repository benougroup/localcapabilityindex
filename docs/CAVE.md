# NK-20261226-CAVE · Learning Quest
26 December 2026, Hong Kong · Codex

The previous home opened a sequence of ten lessons. The new entrance is a scrollable descent, with a reading scene at each stop, open stage access, two practice games and a final encounter. The separate Shadow Campaign remains accessible. A new Frizzy sprite replaces the earlier guide. Reference before this change is 15f6048 on main.

Clock and duration are free teaching pages. The practice day starts at 7:35 am and bedtime is 10 pm. Use continuous rotation, whole hours and individual minutes. Solve forward, backward and elapsed time with explicit day changes. Equal endpoints default to zero, with a choice of the following day.

Keep existing learning progress keys and RPG saves. New stars record completion only. Use the existing question and quiz mechanisms for Humanities and New Science. Keep school materials and pupil information outside the code change.

Source review
- Primary 2 General Studies Term 1 master OCR, section 6, Humanities 2B textbook units 4, 5 and 6. Use the named terms there for both keys and alternatives.
- General Studies Term 1 News 1 to 9, individual news item numbers in the cards.
- Section 5 and New Science 2A workbook transcription, chapters 1 to 3. Use observation prompts to apply the school concepts.

## Teaching clock · NK-20261226-LINKED and NK-20261226-ROUTINE

In **Teach time → My day**, the blue clock moves in whole hours and the orange clock in minutes. Both show the same time. The 24-hour reading is above the 12-hour reading. Use the hour bar to move from yesterday through today to tomorrow while keeping the minutes. Move the minute bar to 60 to reach the next hour. On release it returns to 00.

Tap **23:59** and then **+1** under Minutes. The end of one day at 24:00 is the next day's 00:00, also called 12:00 a.m. Use **−1** to go back. Compare midnight with **Noon**, which is 12:00 p.m.

Tap the current activity to find **My school day**. Each button shows both time formats and sets both clocks on the chosen day. Wake-up is at 07:35, school runs from 08:30 to 15:00, and tutorial from 16:00 to 17:00. Shower is at 18:00, dinner around 19:00, homework from 20:00 to 21:00 and bedtime at 22:00. The sleep example still spans 9 hours and 35 minutes.

Run `node scripts/clock.test.mjs` to check time conversion, both scales and the activity times. The linked clock replaces the separate scale tabs from NK-20261226-CLOCK. The angle helper in `assets/teaching.js` moved from `teachingClock` to `turnClock`.

## Mini Games

The small wizard tile shared a selector with the cave map. The duel was a shallow strip, and the static strike pose obscured the running animation. Give all six games equal entries. Fill the play space and keep the question readable in portrait and landscape. Use existing directional sprite frames, crouches, specific spell art and the wizard’s counterattack. Keep new artwork local to the learning site.

Word Snake follows a tap or click around other words. Star Patrol brings six different objects down in a wave. Cycle Fuzzy, Furry and Fluffy with a stronger effect on three consecutive first tries. Dark Wizard rewards six correct answers with six spell choices and a team finish. Incorrect answers allow another attempt at the same question. Keep first answers distinct from completion and give each standalone round its own bookmark. Respect pause and reduced motion. The still-target option changes motion only.

Moved home() from assets/academy.js to assets/journey.js. The previous version is preserved in the reference commit above.

### Timing

The clock measures active decision time. Pause dialogs, background tabs and result animations do not use the answer window. Each saved round resumes with a fresh clock on the saved problem. The last five seconds are highlighted.

| Game | Time | At zero |
| --- | --- | --- |
| Word Snake | 30 seconds per word | Hint and retry the same word |
| Star Patrol | 20 seconds per wave after arrival | Hint and retry, with a still-target option |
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
