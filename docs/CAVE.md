# NK-20261226-CAVE · Learning Quest
26 December 2026, Hong Kong · Codex

The previous home opened a sequence of ten lessons. The new entrance is a scrollable descent, with a reading scene at each stop, open stage access, two practice games and a final encounter. The separate Shadow Campaign remains accessible. A new Frizzy sprite replaces the earlier guide. Reference before this change is 15f6048 on main.

Clock and duration are free teaching pages. The practice day starts at 7:35 am and bedtime is 10 pm. Use continuous rotation, whole hours and individual minutes. Solve forward, backward and elapsed time with explicit day changes. Equal endpoints default to zero, with a choice of the following day.

Keep existing learning progress keys and RPG saves. New stars record completion only. Use the existing question and quiz mechanisms for Humanities and New Science. Keep school materials and pupil information outside the code change.

Source review
- Primary 2 General Studies Term 1 master OCR, section 6, Humanities 2B textbook units 4, 5 and 6. Use the named terms there for both keys and alternatives.
- General Studies Term 1 News 1 to 9, individual news item numbers in the cards.
- Section 5 and New Science 2A workbook transcription, chapters 1 to 3. Use observation prompts to apply the school concepts.

## Teaching clock · NK-20261226-CLOCK

In **Teach time → My day**, drag a hand or slide the timeline. Both time formats follow the same clock. Compare a 24-hour day with two 12-hour rows. The dots mark the daily events. Previous day and Next day keep the time, and event buttons use the day currently shown.

Try **23:59** and tap **+1 min**. Today ends at 24:00 when tomorrow begins at 00:00. Tap **−1 min** to go back. In **60 min**, try **07:59** and move to 60. The clock shows 08:00. The marker stays at 60 so the child can compare it with the new hour's 00 minutes.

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
