# Changes

Shared log for Claude and Codex. The rules are in `AGENTS.md`. Re-read this file right before you edit it, and change only your own entries.

Entry format:

    ### <date, time and time zone> | <Claude or Codex> | <short title>
    - Files:
    - What and why:
    - Tested: (Done only)
    - Good to know: (Done only, or the current state if stopping partway)

## In progress

None.

## Questions

Write who is asking, who it is for, and the date. Put the answer underneath.

None.

## Done

Newest first.

### 2027-01-01 23:48 PST | Claude | 0.99.43: Mech Battle plays and runs smoother
- Files: mechbattle.js, campaign.js, tools/mech-test.js, menu.js, README.md
- What and why: a second pass after a script played more than 20 whole matches. Machines keep clear of each other and of the player, so none stands in the cab window. A machine left tight against a wall after a charge gets free again. The side that is well behind gets its losses back sooner. Point labels stay off the squad list.
- Speed: `rehearse` draws every machine, drop pod and wreck twice behind the loading screen. Before, the first drop and the first wreck each stopped the picture for about 0.3 s. Lost machines come back one a frame.
- Tested: sim mech on 43, 7 and 19, ranch 43 and menu-check, and the frame in which a match or the player's machine ends, in headless Chrome. On Thor at 1080p on High: about 159 FPS in the cockpit and 154 in twin stick over the first 110 seconds, longest frame 45 ms after the first.
- Good to know: on Thor some frames take about 35 ms, 7 seconds apart. Every part of the frame slows at once, so the cause may be outside the game, but that isn't proven. `operation.taken` lists screen areas that map labels avoid. Nobody has played it by hand yet.

### 2027-01-01 23:04 PST | Claude | 0.99.42: drive every armored unit by hand on the Test/Debug maps
- Files: tanktest.js, ambush.js, behemoth.js, vision.js, vehicles.js, editor.js, tools/tanks.js
- What and why: Matt wants to try third person and Twin Stick on everything. J and M now work for every tank, mech and the Humvee on the Test Range, Tank Test and SSF Range maps, whoever is at the controls. Big Battle still needs its Mech Yard, and a Mech Pilot or the Commander in anything with a driver's seat. Missions are as before: only the Norther, and only those two. `drive` hands over to `walk` (mechs) or `roll` (tracks and wheels). From behind, W and S drive a tank and A and D steer it. From above, the hull swings round to where he pushes. The Humvee turns only while it rolls, and its driver can fire the roof gun. The right button charges with the Brahma and Maverick, and launches the Tin Star's rocket. A flamethrower keeps its own reach.
- Also fixed: losing what you drive in the middle of a frame froze the game. Anyone aiming past one of the old Behemoths on the Tank Test map could do the same.
- Tested: sims tanks 43 (drives every unit both ways), mech 43, bigbattle 43, range 43, ssf 43, menu-check, and by eye in the browser.
- Good to know: `drivable` says what can be driven and `knows` who may. `hold` takes any armored unit.

### 2027-01-02 PST | Claude | 0.99.41: Mech Battle, from the cockpit or twin stick
- Files: mechbattle.js (new), tools/mech-test.js (new), tanktest.js, game.js, campaign.js, vision.js, debris.js, menu.js, tools/mission-shell.html, tools/sim.cjs, tools/menu-check.cjs, README.md
- What and why: Matt asked for a battle without a base, where he drives a souped-up Norther and leads mechs and tanks against the same number. Test/Debug has it twice, once per view. Six against six, three points to hold, a reserve of 100 a side. Everything arrives by orbital drop. The Norther Mk II carries two Firecracker launchers. Six other machines can be picked, the Maverick with its charge among them.
- Hooks in shared code: `hold(u,mode,locked)` in tanktest.js keeps the controls with the player. Charges, rockets and flames work for either side. `operation.hills` makes ground block sight, `operation.unseen` keeps a unit off the screen tags and the map.
- Also fixed: a blast on glass that was already flat stopped the game (debris.js).
- Tested: sims mech (43, 7 hard, 19 easy, 5 and 23 kids, 31), tanks, bigbattle, ranch, rail, ambush and bigfoot, menu-check, all campaign routes, and both views in headless Chrome.
- Good to know: no infantry, no gamepad and no two-player yet. Not played by hand on a real graphics card.

### 0.99.40: The tank on Fort Switchback fires off its brakes (Claude)
- **Files:** `scenes.js`, `behemoth.js`, `tools/scenes-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "have the enemy tank moving and rotating it's turret at the same time, so it stops and fires immediately after it stops it's classic tank lurch/bounce. Have player units moving around a bit, seeking cover from it".
- The gun used to wait until the tank had parked. It now sweeps across the yard all the way in. The tank brakes from full speed, noses down, rocks back and fires about half a second after it stops.
- The squad strolls in the yard, runs for cover at the shout, and the Rifleman and the Scout change places ahead of the gun. They end the scene behind cover. Nobody is hurt.
- **Tested:** the scene on seeds 43 and 44, 45 in Kid's Mode, 43 on Hard and skipped, the full mission on 43, the other unit scenes, and by eye in Chrome. The base scene check now covers the sweep, the lurch, the quick shot and the cover.
- **Good to know:** `lurch` on a tank (`driveTank`) tips the whole tank. Only this scene sets it, so tanks in normal play did not change.

### 0.99.39: Ambush's opening no longer stalls (Claude)
- **Files:** `ambush.js`, `tools/ambush.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "a long awkward moment with the Commander and final SSF unit before he finishes him. I think perhaps the destroyed tank is blocking the shot?" It was. Everyone in `opening` aimed at the nearest enemy, even one behind the wreck, and the Commander held fire on the last SSF soldier for up to 8 seconds.
- Each soldier now picks the nearest target the wreck does not hide (`clearArmor`). The Commander holds fire on the last one for 1.2 seconds at most. Two attackers start about a meter from their old spots, one in the Commander's view and one closer, so the last man standing is not the one the wreck hides from the convoy.
- **Tested:** `ambush 43`, `--intro 60` and `--intro 60 --god`, which now fail if the opening takes 8 seconds. 20 openings with other rolls in Node and 6 in Chrome on 0.99.30: 4.6 to 5.6 seconds, and the Commander always the only one left.
- **Good to know:** timed by script, not watched in real time.

### 0.99.38: Last Bus intro, one shot at a wounded man (Claude)
- **Files:** `scenes.js`, `motion.js`, `tools/scenes-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "In the opening of Last Bus two shots are fired, instead of just the sniper's one" and "the sniper does NOT one shot a basic Rifleman".
- The Scout fired both. His first round killed the sentry and he fired again at the body. In a scene nobody shoots a man who is already down now (`stage`).
- The sentry had been given 50 HP as if that were full. He now has 50 of 100 and looks it: dressings on the leg and arm, and a limp (`injure`, `limp` in `runPose`). The camera goes closer and the Scout waits about two seconds longer. His damage did not change (54 to the body).
- **Tested:** all four scenes, Last Bus on seeds 43 to 45 with Kid's Mode, Hard and skip, a full run of Last Bus, and the scene in Chrome. The ranch scene check now fails on a second round or a healthy target.

### 0.99.37: Enemies show when part of them is in view, and a Bigfoot you can watch (Claude)
- **Files:** `vision.js`, `game.js`, `net.js`, `ambush.js`, `ranch.js`, `rail.js`, `base.js`, `tools/ambush.js`, `menu.js`, `README.md`.
- **What and why:** Matt: enemies behind a cactus or the diesel tank on Last Bus were hidden although most of them showed. Only a line to the middle of the body counted, and every obstacle hid its whole square footprint. Now the middle, either side, or the head over a parked car is enough (`shows`, `partSeen`). Trees and cactuses count as their trunk, and tanks and towers on legs hide nobody.
- The secret Bigfoot in Ambush used the same single line, so each tree that crossed it switched him off for a frame. He now leans out and back instead of blinking, watches for 2.5 s instead of 0.5 s when a soldier is within 10 m (still 0.5 s within 4 m), and stays in view for his whole run.
- **Tested:** in a cloud copy: every mission on seed 43 (radar 44), reactions, vehicles, mechs, `ambush --bigfoot`, and the new `ambush --edges`. Three walks up to Bigfoot each gave one unbroken sighting.
- **Good to know:** drawing only. `canSee` and aiming are unchanged, so neither side shoots at somebody whose middle is covered, and the difficulty stays as it was. A soldier seen behind the diesel tank still has to be flanked. Night Training's beasts keep their short glimpses.

### 2027-01-01 21:38 PST | Claude | 0.99.36: a detail pass on the Norther
- Files: mechs.js, tanktest.js, behemoth.js, ambush.js, tools/tanks.js
- What and why: Each of the Norther's guns stands on its own turntable and aims by itself, .78 in and .95 out, so both meet on a target right in front of the cockpit. It may fire up to .5 before the hull is round (`swivel` in its stats). The red box on the radar is now a feed horn on a boom, the grid is narrower, and the aerials moved to the rear corners, outside its sweep. A hinge beam and two posts close the gap between the bubble and the block behind it. Bigger ammunition boxes, and chutes of links that bend with the guns. The unit number moved from behind the ladder to the boxes. A pilot who climbs out now stays in his seat while the mech squats. A pilot or Commander put straight in the seat, or thrown from a wreck, held his weapon wrongly afterward: sitting down moved it in his hand before it was put away. It is now put away first and handed back last.
- Tested: sims tanks 43, bigbattle 43 and radar 44, menu-check, and by eye in the browser.
- Good to know: M.arm takes an optional `yoke`. Only the Norther has one; the Ranger's arms are as they were. The chutes are instanced meshes, updated by M.feed() at the end of mechPose.


### 0.99.35: Guards keep their posts on the other missions (Claude)
- **Files:** `reactions.js`, `game.js`, `campaign.js`, `ambush.js`, `menu.js`, `README.md`.
- **What and why:** the two faults fixed on Dry Creekbed were in shared code. Anyone a mission posts now fights within 9 m of his post, and a posted gunner goes back to his gun (`garrison`). Patrols, attack waves and anyone a mission sends somewhere are free as before (`patrolUnit`).
- **Left out:** Last Tide. Its guards staying together made it harder: 6 of 8 scripted battles won with 4.9 soldiers left on average, against 8 of 8 with 7.1.
- **Tested:** in a cloud copy, 8 scripted battles per mission before and after: the same wins on seven missions and one more on Last Flight Out, with about the same number of soldiers left.

### 0.99.34: Dry Creekbed, guards at their posts and four difficulty levels (Claude)
- **Files:** `reactions.js`, `creek.js`, `game.js`, `settings.js`, `menu.js`, `README.md`, `tools/check.js`, `tools/field.js`, `tools/sim.cjs`, `tools/stash-test.js` (new).
- **What and why:** Matt found the first mission much harder. Nothing had been added. Guards at the back ran up the map: whoever saw a teammate fall ran to the body, up to 20 m (`alertWitnesses`), and the relay gunner forgot his post after a quiet spell and then wandered off (`contactTick`). Guards here now fight within 9 m of their posts and the gunner goes back to his gun (`garrison`, `offPost`).
- **Difficulty:** Very Hard is new. Soldiers against SSF, Easy to Very Hard: 8 to 12, 7 to 14, 6 to 15, 5 to 16. The early Machine Gunner from Hard is gone. The wash patrol is one man on Hard, two on Very Hard. The map readers react more slowly below Very Hard.
- **Supplies:** two of four buildings, picked at each start, hold medical supplies and a resupply case (`stashSupplies`). A soldier walks over and opens them, and no Medic is needed.
- **Tested:** in a cloud copy, scripted battles won: Easy 8 of 8, Medium 26 of 26, Hard 4 of 8, Very Hard 1 of 8. On Medium without grenades or pauses to heal: 6 of 6, against 2 of 6 before. Every case reached and opened (`dry 43 --stash`), field, combat, tactics, menu and Quality checks. Ranch, rail, base, locks, porch, airfield, radar, harbor and range give the same output as before.
- **Good to know:** the other missions still have both guard faults, left alone until Matt decides. Very Hard plays like Hard there. `ambush 45` fails with "LZ not secured" with and without this change.

### 0.99.33: Glass breaks (Claude)
- **Files:** `debris.js`, `game.js`, `interaction.js`, `quality.js`, `sounds.js`, `mechs.js`, `tools/tanks.js`, `tools/quality-test.cjs`, `menu.js`, `README.md`.
- **What and why:** Matt: "I want all the glass in the game to be breakable. Have this only on high and very high graphics settings." Windows on buildings, doors, cars, trucks, trains and ships, and cockpits such as the Norther's and the SSF helicopter's. New "Breakable glass" choice in Graphics options, on for High and Ultra.
- One round breaks a window. A cockpit is armored glass: three rounds craze a pane and the fourth breaks it, and a blast counts for three. Splinters fly, teeth stay in the frame, and there is a shatter sound. A lost vehicle loses all its glass, and a full repair puts it back.
- Looks only: a broken window still stops sight and rounds, so the graphics level never changes a fight.
- **Tested:** `tanks 43` with new glass checks, `dry 43`, `radar 44`, `bigbattle 43`, cover rules, Quality checks and the build, in a cloud copy. Windows, a garage door, cars, the Norther and the helicopter by eye in Chrome.
- **Good to know:** broken glass is not kept in a saved game. Not tried with two players or on a phone. Eyeglasses, scopes and screens don't break.

### 0.99.32: One Test/Debug page for the experimental maps (Claude)
- **Files:** `menu.js`, `index.html`, `tools/menu-check.cjs`, `README.md`.
- **What and why:** Matt: "move all experimental maps including the test map to a new category Test/Debug". The main menu is now Tutorial, Campaign (no "1"), Mission Select, Night Training, Level Editor, Test/Debug, Settings, Quit.
- Test/Debug has the Test Range, Tank Test, SSF Range, both Big Battle Tests and Two Players. Mission Select has the ten missions, with Night Training at the bottom as the bonus mission.
- **Tested:** the menu check, and the pages in Chrome at 1280x720. Not seen on a phone.
- **Good to know:** a new experimental map goes in the `testing` part of `menu.js`, and in the list in `tools/menu-check.cjs`.

### 0.99.31: the SSF Range (Claude)
- **Files:** `ssfrange.js` and `tools/ssf.js` (new), `tanktest.js`, `editor.js`, `game.js`, `ambush.js`, `menu.js`, `README.md`, `tools/mission-shell.html`, `tools/sim.cjs`.
- **What and why:** Matt: "I need to test the SSF units, make a new test range with each of the new units, put it in the mission select again for now". Mission Select has a new SSF Range with all seven soldiers and all four vehicles. Previous and Next show each one up close, Fight sends it at your squad, Fight all sends everybody. Fallen units on both sides come back.
- A debug or testing category in the menu was only a "maybe", so the menu keeps its shape.
- **Tested:** in a cloud copy: `ssf`, `ssf --kids`, `tanks`, `range`, menu checks, and by eye in a browser.
- **Good to know:** `ambush.js` changed one label: an SSF vehicle on a pad now shows its health instead of "empty".

### 0.99.30: Real oil pools, and a car out of the intel building (Claude)
- **Files:** `bigbattle.js`, `battle-kit.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "The oil spotches are super low quality, there's also a car clipping in a building with Intel in it" and "Since the oil splotches are a key ingredient, let's have them be very realistic and mechanical' units can't walk through the middle".
- The five pools on the Big Battle map are new (`oilPool` in `battle-kit.js`): each has its own shape, black oil with the sky in it, a rainbow film at the edge, slow bubbles with rings, soaked sand and oily stones.
- The middle of a pool blocks every unit, on foot or in a vehicle. Shots and sight pass over it. Roughnecks pump from a little farther out.
- The burned wreck stood in the wall of the Field Office. It is now beside it, with its supplies. One row of sandbags stood in a truck and was moved, and an SSF guard stands clear of the oil.
- **Tested:** `bigbattle 43` with trucks and `--mcv`, with new checks that paths go round every pool and that there is room to pump. Three of the five pools, a Roughneck pumping and the wreck in Chrome, and one pool with surface shine off.
- `bigbattle 43 --war` and `44 --war` pass again. In that check nobody commands the army, and the SSF raids sometimes took the base or the Commander and ended it early. Both are now made to last during those four minutes. The raids in the game did not change.
- **Good to know:** the look is one shader for each pool. Not measured on a slow PC.

### 0.99.29: Engineer's grip and welder (Claude)
- **Files:** `game.js`, `ambush.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "The Texans' engineer's forward hand does not touch the front of his shotgun when moving." The running pose held the gun up to 16 cm past his left arm's reach. The gun now comes back until the hand closes on the fore-end (`aimPose`). The SSF sapper had the same gap and is fixed too.
- Matt: "let's give him a compact welder for repairs; smaller repairs he uses the wrench, larger repairs he uses the wrench and torch". The welder hangs on the left of his pack. A vehicle under 70% armor when he starts gets the wrench in his right hand and the lit welder in his left. Anything less gets the wrench alone, as before.
- **Tested:** in a cloud copy: the hand measured on the fore-end while walking, running and firing on the move; both repairs by eye; `tanks 43 --tanks` now checks the welder comes out, lights and goes back.
- Also `bigbattle`, `base`, `rail`, `range`, `ranch --kids`, `locks --scenes`, `tanks --mechs`, Quality and menu checks.
- **Good to know:** repair speed and amount did not change. The SSF sapper has no welder.

### 0.99.28: Bullet holes, and cover that breaks (Claude)
- **Files:** `effects.js`, `interaction.js`, `game.js`, `gun.js`, `quality.js`, `radar.js`, `tools/reaction-test.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt asked for bullet holes on everything that doesn't bleed, and for cover that breaks more easily. Driving the Norther on Dead Air, sandbags took too long and metal drums could not be broken at all, because bullets only ever wore down sandbags.
  - Holes: tanks, mechs, buildings, walls, crates, drums, cars, trees, rocks, sandbags and the ground keep them, each with its own look. Rockets and tank shells leave a bigger gouge in armor. They move with what they hit and go when it breaks. Not in Kids mode.
  - Cover: a bay of sandbags, a plain drum or a crate takes 11 rounds from a gun on a vehicle (about 0.6 s from the Norther) or about 45 from a rifle. Walls, trees, parked cars and boulders give way to vehicle guns only. Ctrl + right-click now also sends riflemen at drums, crates and hay.
  - The two cable drums in Dead Air's strongpoint can be broken.
- **Tested:** in a cloud copy: every mission on seed 43 (Radar Station on 44, because 43 already loses its engineer), Big Battle also on 44 and 45, reactions with cover, vehicles, the quality and menu checks and the build. Holes and wear were looked at in a browser. Frame rate was not timed on Matt's PC.
- **Good to know:** one batch of 320 marks (90 on phones), the oldest goes first, and at most three surfaces are looked up in a step (`marksLeft`), so heavy fire stays cheap. Numbers are `wear` in `gun.js` and `soft`/`tough` in `interaction.js`. The cover check in `reaction-test.js` now lets one rifleman break a bay in 5 s instead of 12. SSF vehicles wear the player's cover down just as fast. The training check in `bigbattle-test.js` now counts a recruit who is shot at the door. `bigbattle --war` loses on 43, 44 and 45 before this change too; with it 45 wins, 43 and 44 still lose.

### 0.99.27: Rockets and blasts rock the mechs, and the Commander fits in the Norther (Claude)
- **Files:** `tanktest.js`, `game.js`, `net.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- **Stagger:** a hit of 40 damage or more (rockets, tank shells, grenades, artillery) makes any mech reel away from the blast, give half a step, dip at the knees and hold its fire for up to 0.6 s. Bullets don't. A second hit within 0.8 s only shakes it, so nobody can pin it in place. `jolt` and `rock` in `tanktest.js`.
- **Damage you can see:** sparks, soot, a flash and a heavy metal hit. It smokes from the spot for a while, and keeps smoking under 35% health until an Engineer repairs it.
- **Driving by hand:** the view shakes, and a red arc round the reticle shows where the hit came from.
- **Two players:** the second screen shows the same stagger. Where the mech stands still comes from seat 1. Not tried with two browsers.
- **The Commander:** he is taller than the rest, and his head came through the Norther's canopy. He now sits lower and leans back, hat on and hands on the sticks. `seatPose` sinks anyone tall, so he also sits lower in the other mechs, the tanks and the Humvee, where his head clears the roof.
- **Tested:** the whole `tanks 43` with new checks for the stagger, `bigbattle 43` (trucks), `radar 44`, menu check and the build. Not watched in the running game for this save.
- **Good to know:** `radar 43` ends with "Engineer lost" before and after this change, since 0.99.23 at the latest. Seeds 44, 45 and 46 play to the end.

### 0.99.26: SSF faces and drum magazines (Claude)
- **Files:** `models/npcs.js`, `gun.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "The SSF Machine Gunner has a horribly modeled rat-like face". From the game's high camera a narrow jaw under a long nose looked like a snout. All seven SSF heads now have a broader jaw and a flatter face, most of all the gunner, and his moustache sits against it. His ear flaps are darker, to match the hat.
- Matt: "round drum magazines that are rotated 90*". The round drums on the SSF machine gun and the sapper's shotgun now face along the barrel. A dropped drum still lands flat. No other gun has a round drum.
- **Tested:** in a cloud copy: every face from the game's camera, the gunner's whole reload by eye, `bigbattle`, `base`, `range`, `ranch --kids`.
- **Good to know:** looks only. Health, weapons and ammunition did not change.
- **Known issue:** `bigbattle 43 --war` still stops with "Base lost", as it did before this change.

### 0.99.25: Faster MCV, two queues and more income (Claude)
- **Files:** `bigbattle.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "for MCV build, buildings are created 50% faster. Increase income from all sources by +25%. Let's be able to queue up defensive builds AND building builds at the same time. Let's have the queue get up to 10 units deep."
- The MCV makes buildings and defenses in two lines that run side by side, at 1.5 times the speed in `PLANS` (`mcvSpeed`). Each line holds 10 (`queueMax`), and so does every training queue in both base versions. Something finished waits to be placed while its line goes on.
- Clicking a picture orders one more of it, paid at once. When one is ready, the click places it instead.
- Income is up 25% in both versions: wells $2.50 a second, a Roughneck's load $125 (`oilPrice`), supplies and intel $125 to $625.
- **Tested:** `bigbattle 43` and `bigbattle 43 --mcv`, with new checks for the limit of 10, the two lines and the build time. The Base and Defense tabs in Chrome.
- **Good to know:** the truck version's engineers build at the old speed. A queued item cannot be cancelled. Not tried with two real players.

### 0.99.24: No more skirts on the SSF soldiers (Claude)
- **Files:** `models/npcs.js`, `menu.js`, `README.md`.
- **What and why:** Matt: "I do not like the skirts, especially on the medic". All seven wear a jacket that ends at the hip again, with the trousers showing, and the sniper's cape ends at the hip. The medic has no apron. He is marked by white armbands, a white pack on his back and a white bag, each with a blue cross.
- Kept from 0.99.21: the machine gunner's thicker jacket and ear flaps, the officer's gold belt plate, and the vehicles.
- **Tested:** in a cloud copy: standing, running, kneeling and lying by eye, `bigbattle`, `base`, `ranch --kids`, Quality checks.
- **Good to know:** looks only. Health, weapons and roles did not change.
- **Known issue:** `bigbattle 43 --war` stops with "Base lost (at 750 s)". Clean 0.99.23 does the same, so these models did not cause it. Not traced yet.

### 0.99.23: The Radar Station and airstrikes (Claude)
- **Files:** `bigbattle.js`, `battle-kit.js`, `radar.js`, `gun.js`, `game.js`, `ambush.js`, `vision.js`, `vehicles.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt asked for a radar building that trains radio operators who call airstrikes on a chosen target.
  - Radar Station ($450, needs the Armor Works): a white dome, a height finder that nods and an open plotting room. It trains Radio operators ($90).
  - Airstrike ($200): select an operator, press Airstrike and click a target. He walks to where he can see it, calls it in on his handset, and two of Air Control's P-80s drop eight bombs. It destroys a tank and takes a bit under half of the SSF command post. The bombs spare nobody. Each Radar Station needs 60 seconds between strikes. A new order during the call ends it, free of charge.
  - Engineers in the truck version could close a fence or wall around themselves and then never build anything again (the Mech Yard that never went up, noted under 0.99.21). With work on the other side they now open a piece, step through and close it (`sendThrough`).
- **Tested:** in a cloud copy: `bigbattle 43` with trucks and `--mcv`, `radar 44`, `ambush 43`, and the building, the call, the jets and the buttons in Chrome.
- **Tested, continued:** `bigbattle 46 --war` now gets past the Mech Yard, where it used to stop, and `tanks 43 --mechs` passes. Seed 44 with `--war` ends because the Commander falls, and the check now says so.
- **Good to know:** `jetFighter` and `jetRoar` in `radar.js` are shared with Dead Air. `strikes` goes to the second player's screen and was checked there only by script, not with two real players. Prices, wait and bombs are in `STRIKE`.

### 0.99.22: The Tin Star, a robot mech that drives itself (Claude)
- **Files:** `mechs.js`, `tanktest.js`, `bigbattle.js`, `net.js`, `game.js`, `tools/tanks.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt asked for another mech, self controlled, inspired by an old monster game's army robot. The design, name and markings are our own. A riveted parade robot from 1953, about 5 m tall: a rotary gun in the belly, claws, and one rocket on its back.
  - It has no pilot and takes normal orders. 480 HP, speed 4. On Tank Test as M13, and in the Armor Works on Big Battle Test for $600.
  - **Rocket** button (`fireRocket`): goes up, then follows its target. 320 damage to a tank, a 4.5 m blast, 30 seconds to reload.
  - The belly gun stands in `M.arms` as one arm, so it tilts and kicks as the others do. The claws are posed in `M.extra` and do no damage.
  - Mechs are marked M over their heads and no longer B.
- **Tested:** in a cloud copy: `tanks`, `bigbattle` with both bases, the build with its route checks, in a real browser on both maps, and two browsers in co-op and in a duel (the rocket shows on both screens and hits once).
- **Good to know:** `selfOnly` in `MECHS` leaves out the crewed version, as `crewOnly` leaves out the self-driven one.

### 0.99.21: Detail pass on the SSF forces (Claude)
- **Files:** `models/npcs.js`, `ssf-armor.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt asked for another detail pass. Each model was compared with the concept drawings and the biggest differences fixed.
  - Soldiers: all seven wear the long coat of the drawing, with pocket flaps, and it moves with their legs. The machine gunner has a thicker quilted jacket and ear flaps, the medic an apron to the knee and a bag with a blue cross in front, the sniper a ragged cape to the knee, the sapper plates on his coat, the officer a longer coat and a gold belt plate.
  - Vehicles: darker, warmer steel with bronze edges on all four. The carrier has a taller cone turret, its blue panel runs over the edge of the roof, and its bundle is square.
- **Tested:** in a cloud copy: all poses by eye (standing, aiming, running, kneeling, lying), `bigbattle --war`, `base`, `ranch --kids`, Quality checks.
- **Good to know:** looks only. Health, weapons and hit areas did not change. When the gunner or sniper lies down, the back of the coat stands up a little.
- **Open:** the Big Battle war check still fails on some seeds (44 and 46) with "The Mech Yard never went up". Seed 44 does the same in 0.99.20. On seed 44 the yard is placed but engineers stay near the barracks and never build it.

### 0.99.20: The Mech Yard, and a reworked Sentry Gun (Claude)
- **Files:** `battle-kit.js`, `bigbattle.js`, `tanktest.js`, `game.js`, `base.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt asked for both.
  - Sentry Gun: a lopsided housing with the gun open from the top and the right, a plain camera box on its own neck with an angled shroud, a belt from an ammunition box, a name plate, a taller post. Cost, damage and range are unchanged.
  - Mech Yard ($400, needs the Armor Works): trains Mech Pilots ($90) and repairs mechs and armor in its open bay, 6% of full health a second, free. Right-click the bay or press Repair; several take turns and drive out when they are whole. It has the Norther's radar on a mast, a satellite uplink, computers and two simulators that rock while a pilot trains.
  - In Big Battle, Assuming Control and Twin Stick need a standing Mech Yard, and end if it is lost. Dead Air and Tank Test are as before (`operation.noDriving`).
- **Tested:** in a cloud copy: `bigbattle 43` with trucks and `--mcv`, `tanks --mechs`, menu checks, and both models and the buttons looked at in Chrome.
- **Good to know:** a model with `walls` is solid only there, so its bay can be walked into. `GOODS` lists what each building trains. Not tried with two players.

### 0.99.19: New reload sounds (Claude)
- **Files:** `sounds.js`, `gun.js`, `audio/soundbank.js`, 14 reload clips in `audio/fx`, `menu.js`, `README.md`.
- **What and why:** Matt called the reload a bad sound. The magazine going in was as loud as a rifle shot, about 7 dB over the steps around it, with an added low thump. All 14 clips are cut again from the same CC0 recordings, without the thump and at one loudness, about 11 dB under the shot. The Demolitions Expert's launcher had no reload sound and now uses the machine gunner's magazine clip as the rocket goes in.
- **Tested:** build, `dry`, `ambush` and `range`. Levels were measured, not judged by ear.
- **Good to know:** `audio/fx` lacks the 18 Bigfoot clips, so run `node tools/soundbank.cjs --unpack` before packing, or they drop out of the bank.

### 0.99.18: The SSF soldiers stand straight (Claude)
- **Files:** `models/npcs.js`, `motion.js`, `menu.js`, `README.md`.
- **What and why:** Matt: the hips look too wide and the legs bowed, on all SSF forces. Two causes. Their hips were modelled wide, so all seven models are about a fifth narrower at the hips and the legs sit closer together. And `standPose` put the clip's wide stance on top of the boots' places, which bowed the legs out: SSF soldiers now leave it out, as running soldiers already did. The boots stand 28 cm apart instead of 37.
- **Tested:** in a cloud copy: all seven standing, walking, aiming and kneeling beside a Texan rifleman, `base`, `bigbattle`, Quality checks.
- **Good to know:** the Texans' stance is unchanged. Only points moved in `models/npcs.js`; faces, paint and weights are the same.

### 0.99.17: The SSF has a troop carrier and an attack helicopter (Claude)
- **Files:** `ssf-armor.js`, `vehicles.js`, `behemoth.js`, `game.js`, `editor.js`, `bigbattle.js`, `net.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** The last two vehicles from the drawing Matt was shown with the SSF lineup. Both come only with Big Battle raids, while the SSF still has its factory.
  - Carrier (from the fourth raid, every other one): eight wheels, a one-man turret, 300 health. It brings the last four men of the raid and lets them out when it is shot at, sees somebody, or is close to its goal.
  - Helicopter (from the sixth raid, every third one): a chin gun against soldiers, salvos of rockets against armor and buildings, 520 health. Soldiers and tanks can hit it, grenades on the ground cannot. Shot down, it spins to the ground and burns.
- A vehicle that flies has `kind.fly(u,dt)` and steers itself. `kind.fall` runs its crash, `kind.top` lifts its health bar.
- **Tested:** in a cloud copy: every kind of Big Battle check, `rail`, `dry`, `tanks`, Test Range vehicles, `ranch --kids`, Quality and menu checks. Two real browsers in co-op: both vehicles move, fight and die in the same places on both screens (within half a metre).
- **Good to know:** neither comes in a duel or in Kid's Mode. They are not in the editor's list, but `layoutSoldier` takes `carrier` and `heli`.

### 0.99.16: Two players on the Big Battle Test (Claude)
- **Files:** `net.js` (new), `server/worker.js`, `server/wrangler.jsonc`, `server/local.cjs`, `tools/relay-check.cjs` (all new), `bigbattle.js`, `game.js`, `battle-kit.js`, `suit.js`, `behemoth.js`, `gun.js`, `tanktest.js`, `vision.js`, `tools/mission-shell.html`, `tools/sim.cjs`, `menu.js`, `README.md`.
- **What and why:** Matt asked for multiplayer and chose both modes: co-op against the SSF, and red Texans against blue Texans. Two Players in the main menu makes an invite link. The first player's page runs the battle and a small relay passes the messages. How it works is in the README under Two players.
- **Tested:** in a cloud copy: the full build with its route checks, and a scripted run of every mission, Test Range pens, tanks, houses, squads, queues and vehicles. `radar 43` fails the same way in 0.99.15 without this change. Two real browsers played both modes with both kinds of base: bases, training, wells, mech pilots, gun nests, a 60-unit fight, reloading either page, a third player refused and both endings. Not tried over the internet, on a phone, or outside Chrome.
- **Good to know:** in a duel `enemy` depends on `view`, so colours must go through `inBlue`, and SSF-only looks need `!net.duel` (see `inFederation` in `gun.js`). It needs a server: opened from the folder, the menu explains how to start one. Not online yet.

### 0.99.15: The SSF has its own tanks (Claude)
- **Files:** `ssf-armor.js` (new), `behemoth.js`, `ambush.js`, `game.js`, `editor.js`, `bigbattle.js`, `tools/mission-shell.html`, `tools/sim.cjs`, `menu.js`, `README.md`.
- **What and why:** From the vehicle drawing Matt was shown with the SSF lineup. Every enemy Behemoth is now the SSF's dome-turret tank: low sloped hull, five big wheels a side, one long gun. Size, treads, health, range and damage are unchanged. Its one shell does to a tank what the Behemoth's two did (`volley.armor`).
- The siege tank is a new enemy, only in Big Battle: one guards the SSF base in place of a tank, and one comes with every fourth raid from the fifth. 620 HP, slow, range 18, a wider blast, and 10 seconds between shells. Its numbers are `SIEGE` in `ssf-armor.js`.
- `behemoth(x,z,enemy,siege)` picks the parts. Both reuse the Behemoth's frame, so driving, crushing and wrecks are shared code.
- **Tested:** build, a scripted run of every mission with tanks, Test Range vehicles, Quality checks.
- **Good to know:** Kid's Mode keeps the toy tank. The "New Behemoth model" switch now changes only the player's tanks.

### 0.99.14: The other six SSF soldiers have their own bodies, uniforms and weapons (Claude)
- **Files:** `gun.js`, `ambush.js`, `game.js`, `bigbattle.js`, `models/npcs.js`, `tools/rail-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt chose "Add him, model the rest". The SSF machine gunner (fur hat, drum gun), rocket trooper (tanker helmet, launcher), medic (apron, pistol), sniper (hooded camouflage cape, scoped rifle), sapper (face guard, chest plate, drum shotgun) and officer (greatcoat, pistol) replace the blue copies of the player's soldiers. Health, damage and range of each role are unchanged.
- The sniper, sapper and officer are new to the enemy and appear only in Big Battle: some guards at the SSF base, and the later places in a raid. The officer is a new role, `officer`: 100 HP and a pistol.
- `inFederation` in `gun.js` turns a role over as soon as its model is in `models/npcs.js`; `federationKit` dresses it and hands out the weapon.
- **Tested:** build, a scripted run of every mission, Test Range pens, Quality checks. The train mission's walk now gives the Commander 600 HP: seed 43 killed him by luck (14 other seeds passed, with the same losses as 0.99.13), and the walk only tests the objectives.
- **Good to know:** their hats do not come off when they are shot. The rocket trooper keeps the blast protection of the old bomb suit. Kid's Mode keeps the blue team as it was.

### 0.99.13: The SSF rifleman has his own body, uniform and rifle (Claude)
- **Files:** `gun.js`, `ambush.js`, `game.js`, `effects.js`, `models/npcs.js`, `menu.js`, `README.md`.
- **What and why:** Matt approved the SSF lineup's first soldier. Every SSF rifleman now has a slate uniform, cobalt helmet band and shoulder boards, blanket roll, chest pouches and a wooden-stocked rifle with a curved magazine, in place of a blue copy of the player's Rifleman. Health, damage and range are unchanged. The other SSF soldiers follow one at a time and keep the old look until then.
- `federationKit` in `gun.js` dresses him: `castBody` puts his own model on the soldiers' bones, and the soldier's hands stay on the rifle. `castBody` also sets `shortLegs`, so shorter characters no longer kneel into the ground.
- **Tested:** build, a scripted run of every mission, Test Range pens, Quality checks. `harbor 43 --scenes` fails the same way without this change.
- **Good to know:** his helmet does not come off when he is shot. Kid's Mode keeps the blue team as it was.

### 0.99.12: The packed models load from their own files, so mission.html is smaller (Claude)
- **Files:** `tools/build.cjs`, `tools/export-rattler.cjs`, `menu.js`, `README.md`.
- **What and why:** `mission.html` was 24.4 MB, close to the 25 MiB per-file limit of the web host being considered. `models/embedded.js`, `models/npcs.js` and `models/behemoth-kit.js` are no longer copied into it and load from the `models` folder, which brings it to 14.8 MB. Nothing in the game changed.
- **Good to know:** the page no longer runs without the `models` folder beside it. `tools/export-rattler.cjs` serves those files too.
- **Tested in a cloud copy of 0.99.10:** putting the files back gives the old page byte for byte, the game opens from a folder, and a campaign checkpoint and settings saved by the old page still load.
- **Tested on Thor:** the menu check and the build. In a separate headless Chrome, the menu and the ranch mission opened from the folder with no page errors, and the three model files loaded. The export tool was only checked for syntax.

### 0.99.11: Seated soldiers show again, the Norther's pilot sits naturally, no fog while climbing in, a Twin Stick view that leans ahead (Claude)
- **Files:** `quality.js`, `vision.js`, `mechs.js`, `tanktest.js`, `game.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- **Seated soldiers:** since 0.99.8 anyone in a seat was drawn with the bones of another soldier, so he vanished from the cockpit and only his gear was left. `fillBatches` gives him his own bones now. This covers the mechs, the tanks and the Humvee. The batches are also sorted again the moment someone gets in or out.
- **Pilot:** the Norther's two sticks stand on shelves beside his knees instead of out on the side consoles. His elbows hang at his sides and his knees no longer touch.
- **Fog:** while someone climbs in or out, the mech or tank itself keeps its surroundings in view (`lookouts` in `vision.js`).
- **Twin Stick:** the view leans up to 60% toward the mouse, so the ground ahead fills the screen and the Norther stays in frame.
- `tools/tanks.js` checks that the fog has someone to hold it off during every climb, and that the Norther stays in view with the mouse in each corner.
- **Tested:** tanks 43, Big Battle Test, radar, the menu check and the full build.

### 0.99.10: Only the mech pilot and the Commander drive the Norther by hand (Claude)
- **Files:** `tanktest.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- **What and why:** Matt wants hand control to belong to a mech pilot or the Commander. Assuming Control and Twin Stick appear only with one of those two in the seat. Any other soldier still uses the Norther under normal orders.
- In a group, a mech pilot is now the first one sent to climb in.
- **Tested:** tanks 43, where `tools/tanks.js` now tries a Rifleman, the Commander and the pilot at the controls; the menu check and the full build.

### 0.99.9: Big battles: smoke, dropped gear and the fallen cost less to draw (Claude)
- **Files:** `quality.js`, `effects.js`, `vision.js`, `menu.js`, `README.md`.
- **What and why:** 0.99.8 was faster on average but hitched when zoomed out. On Matt's PC the processor is the limit, so this cuts separate draws again. Puffs of smoke, dust and flame that share a picture are one draw (`fillPuffs`). Dropped weapons join the batches. Knocked-off helmets and straps now share one shape each (`stiffPiece`), so they do too.
- **Hitches:** the simpler shapes for LOD are worked out in slices of 1 ms a frame. A large one used to take up to 15 ms at once.
- **The fallen:** a body that lies still and is drawn wholly in batches is skipped when places are worked out and when three.js looks for things to draw. It is looked at again once a second, or when it moves.
- **Outlines:** gear under three pixels across gets no outline of its own. The soldier's body still does.

### 0.99.8: Big battles draw faster: shared drawing, LOD, lighter distant animation, cheaper shadows (Claude)
- **Files:** `quality.js`, `vision.js`, `effects.js`, `game.js`, `menu.js`, `README.md`.
- **What and why:** Matt's frame rate was very low in Big Battle with many units. Drawing was about 60% of the time. Each soldier was drawn alone, piece by piece, because each owns copies of the same shapes and paints. `listBatches` now tells shapes and paints apart by what is in them, so soldiers with the same body are drawn together, wounded ones included, with their gear and the small sets of pouches and rivets on it. Their bones and wounds share one picture, and an instance says where its own begin. Each thing keeps its own colour.
- **LOD:** `shapeAt` swaps in simpler shapes once 2.5 cm, then 5.5 cm, is about a pixel. They are made once, 2 ms a frame at most.
- **Animation:** soldiers under 22 pixels a metre are posed every second frame, half of them each time, unless the frame rate is already low.
- **Shadows:** anything too small to fill a dot of the shadow map casts none, at every shadow setting. Before, only the cheapest one did this.
- `node tools/sim.cjs tanks 43` passes in one run again. It lent two of the Humvee's riflemen to the mechs and never put them back; the game was fine.

### 0.99.7: A squad sent behind a tree no longer lines up in one file (Claude)
- **Files:** `game.js`, `tools/squad-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt saw it in Night Training. The soldiers a wall has no room for stood in rows behind it, no wider than the wall, and behind a tree that made one long line. Behind anything too narrow for a row, they now take other cover within 7 m that faces the same way, and the rest form a loose wedge behind it. Nobody goes to the exposed side. It is in `coverSpares`, so it applies to every map. Longer walls work as before.
- `tools/squad-test.js` now fails if a group ends up in one file behind any piece of cover.
- **Tested:** `--squad` on eight maps, with the same number of places across a wall as before or fewer; bigfoot 43, ambush 45, corners, the queue and lesson checks, the menu check and the full build. The preview and the squad's final places looked at in Chrome.
- **Good to know:** `porch 43 --squad` still stops at the older "other side of cover" check, as it did before this change.

### 0.99.6: Drive the Norther yourself, experimental (Claude)
- **Files:** `ambush.js`, `behemoth.js`, `game.js`, `tanktest.js`, `vision.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- A selected, crewed Norther has two new buttons, wherever it appears. J, Assuming Control: an over-the-shoulder view where the mouse looks and aims. M, Twin Stick: the camera stays centered on the mech and the mouse moves a reticle. In both, WASD walks and the left button fires. The same key, or Esc, gives it back.
- The torso turns on its own above the legs, and the guns tilt up and down onto whatever is under the mouse or the reticle.
- While it is driven by hand its weapon range has no limit and it sees 50 m. Under normal orders nothing changes.
- Not on phones. Driving ends by itself if the Norther is destroyed, the pilot climbs out or a cutscene starts.
- `tools/tanks.js` drives it in both modes, hits a target past its normal range and checks the range goes back.
- **Tested:** tanks 43 --mechs, Big Battle Test, radar, the menu check and the full build.

### 0.99.5: Engineers repair parked mechs and vehicles (Claude)
- **Files:** `ambush.js`, `game.js`, `tanktest.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- Fixed: an Engineer could not repair a parked Norther, or any other mech, Tank Test tank or Humvee standing still. Each blocks its own spot while parked, and the repair code took that for something in the way (`besides` in ambush.js).
- An Engineer also repairs an empty one, on his own when he is near it. Right-clicking a damaged empty one with only Engineers selected repairs it; once it is whole, the same click puts him in the seat. He stands closer to a mech, so the wrench reaches the hull (`besideHull`).
- **Tested:** tanks 43 (--mechs, --tanks), Big Battle Test, radar, ambush 45, range with vehicles, the menu check and the full build.

### 0.99.4: The MCV rebuilt, with a crane and a fold-out that packs away (Claude)
- **Files:** `battle-kit.js` (`rigCarrier` only), `bigbattle.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt found the MCV lame and asked for a crane, construction parts and a compact fold-out. It is now an armored eight-wheeler with a glazed cab and crew, a dozer blade, a derrick and a telescopic crane on its roof. The side walls become floors, two rooms roll out on rails, the roof doors turn over into solar panels, the red tank rises in three rings and a control tower goes up. It takes 10 seconds instead of 8. The crane keeps working afterwards, and two welding arms run while a building is being made (`rig.busy`). The MCV's base now turns with R like the rest, so `canTurn` is gone.
- **Tested:** Big Battle Test in both versions, with the MCV's base turned and a check that no ram comes apart while it folds out; the menu check; the truck, the fold-out and the base looked at in Chrome.
- **Good to know:** `rig.open(k)` sets every part for that moment, and `tick` only moves what is already out. Rams (`ram`) find their own angle and length each time.

### 0.99.3: Turn buildings and turrets before placing them in Big Battle Test (Claude)
- **Files:** `bigbattle.js`, `game.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt asked for a way to rotate what he places. R, or the Turn button for touch, turns the preview a quarter. An arrow and a label show the front. The next building keeps the turn. A building stores `turn`, and `from(b,x,z)` gives a spot measured from its own front, which doors, unit exits, the oil drop-off, the worksite and the chimney smoke use. `game.js` hands keys to `operation.key` first, so R reloads as before when nothing is being placed.
- **Tested:** Big Battle Test in both versions with the Armor Works and Oil Depot turned, and Ranch. Turning and turned buildings looked at in Chrome.
- **Good to know:** the MCV's own base does not turn yet. That comes with its new model (`canTurn`).

### 2027-01-01 01:58 -08:00 | Claude | 0.99.2: Night Training, a longer way in
- Files: hunt.js, tools/bigfoot-test.js, tools/night-orders.cjs, menu.js, README.md, CHANGES.md
- What and why: Matt wants more lead-up before the first run-by. The squad now starts in the south-west corner and there are three markers. The walk to the run-by is about 185 m instead of 70, all of it inside the same map edge, and the third marker is the one pulled out of the ground. Each hint has its own stretch and a silence after it: one knock, the snapped pine, marker one with three knocks and the wood chopping lines, a whoop, marker two and the smell, the crickets stopping, the two small stones, then the run-by.
- Tested: tools/night-orders.cjs with the new marker in every order; bigfoot 43 and 2 (plain), 43 --kids, 1 --roam; the walk and the run-by looked at in Chrome.
- Good to know: `due()` is the marker the squad is after. `lull` is when the next hint may come, `told` is how many of the unplaced ones have been used. `stage` 1 covers both the second and the third marker, so the other stage numbers are unchanged.

### 0.99.1: Dollars, supplies, a cleared start and a manned Gun Nest in Big Battle Test (Claude)
- **Files:** `bigbattle.js`, `vehicles.js`, `tools/bigbattle-test.js`, `tools/mission-shell.html`, `menu.js`, `README.md`.
- **What and why:** Matt's requests. The Barracks, Armor Works and Oil Depot need only the base. Everything costs dollars, and oil is sold as it comes in. The storage limit stays, and applies to oil money only: money that is found always counts in full. Soldiers find it in 13 places (`FINDS`): $500 of paper intel in the Field Office, a payroll in Pump Co. and cases by trucks, pickups, wrecks and containers. Each has to be walked to. The oil pools near both bases moved farther out, and the boxes, cactus, sandbags, trees and rocks around the player's start moved to other parts of the map. The Gun Nest fires only with a soldier in it. It uses the Humvee's seats (`kind.fixed`, one gunner), so a right-click sends a man, and he can climb out.
A finished building is placed by clicking its picture, which lights up. The separate Place button is gone (Matt's idea). While units are selected, Base menu turns into "Place ...", and a closed tab gets a dot.
- **Fixed:** an engineer whose nearest working spot is behind a wall now tries the other side.
- **Tested:** Big Battle Test in both versions and with raids, range with vehicles and the menu check. Intel, cases, buttons and the manned nest looked at in Chrome.
- **Good to know:** a man in the nest is not in the unit list until he climbs out (click the nest, then Climb out). If the nest is destroyed he is thrown out, hurt. The SSF's own sandbags were left alone.

### 0.99.0: the Norther's own pilot, and no black muzzle flashes (Claude)
- **Files:** `ambush.js`, `behemoth.js`, `bigbattle.js`, `effects.js`, `game.js`, `gun.js`, `tanktest.js`, `towers.js`, `vehicles.js`, `vision.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- The Norther comes with its own pilot (role `pilot`): the helicopter pilot's body on the soldiers' rig, with the Medic's belt holster and 1911. He waits beside it in Tank Test and arrives in it from the Armor Works. `fieldUnit('pilot',x,z)` makes one. Any other soldier can still climb in. `castBody` in gun.js puts any painted character on the rig, and Mr. Bell uses it too. `sidearm(u)` says who carries the 1911.
- Fixed: a destroyed mech or tank burned its driver's materials black along with the hull, which froze his body and turned his hands black. He is now thrown out of the cab, tumbles, lands, lies there and gets up (`bail` and `tumble` in tanktest.js). A man killed on the way still falls to the ground.
- Fixed: black muzzle flashes. A flash that was on a gun when its tank was destroyed was painted black and went back to the shared pool, so any gun could show it later. `dressWreck` now leaves the driver and the flashes alone.
- A holstered pistol goes in its holster on a climb, for the Medic too.
- **Tested:** tanks 43 (--mechs, --tanks, --charge, --mechs --kids), Big Battle Test, radar, range with vehicles, the menu check and the full build.

### 0.98.99: Sentry Gun, sandbags, fences and walls in Big Battle Test (Claude)
- **Files:** `bigbattle.js`, `battle-kit.js`, `game.js`, `tanktest.js`, `vehicles.js`, `tools/bigbattle-test.js`, `tools/tanks.js`, `menu.js`, `README.md`.
- **What and why:** Matt asked for basic defenses that the main base can build. The Sentry Gun (`sentryModel`) follows his picture: concrete foundation, steel base and housing, blocky camera and the Gunner's own M249. It needs only the base and fires by itself. Sandbags, Fence and Wall (`LINES`) are dragged along the grid and paid per piece. The MCV version lays them at once, and engineers build them in the truck version. Pieces built in play get collision, cover and climbing (`coverSlots` in `game.js`). The player's own tanks do not flatten them. SSF raiders who are shut out pull a piece down. Defenses, and nothing else, can also be built near an oil well the player holds. Bullets from mechs, tanks and the Humvee fly along their path instead of upright.
- **Slowdown fixed:** a soldier who escorts a tank searched the whole map for a way several times a second when a wall kept him from it. Now he waits 4 seconds (`followRear`).
- **Tested:** Big Battle Test in both versions and with raids, tanks (mechs and tanks), range with vehicles, base, airfield and the menu check. Dragging, buttons and the sentry looked at in Chrome.
- **Good to know:** a closed ring with no gap also keeps the player's own units in or out, except for sandbags, which soldiers climb. There is no way to sell a piece yet.

### 0.98.98: Big Battle Test crash and double orders (Claude)
- **Files:** `bigbattle.js`, `campaign.js`, `tools/bigbattle-test.js`, `menu.js`, `README.md`.
- **What and why:** Matt's game stopped in the MCV version. A new unit that came out of a building onto a wreck or a blocked spot threw "Blocked mission spawn" and ended the game loop. `fieldUnit` now takes the nearest open ground once a mission is running (any mission), and `outside` looks further for room. Matt also got a second Oil Depot: the building's picture stayed clickable while one was in the queue, and each click paid for another. Now there is one of each kind in the queue at a time. Its picture shows the progress, then "Place it", and clicking it places it.
- **Tested:** Big Battle Test in both versions, airfield, base, harbor, ranch, hunt and the menu check. Rockets, rifles and random orders at Northers for about 8 to 11 game minutes on 3 seeds; all three stopped with the error before the fix.
- **Good to know:** during loading a blocked spawn still throws, so a bad map is caught.

### 2027-01-01 00:35 -08:00 | Claude | 0.98.97: building menus with portraits, defenses and Northers on Big Battle Test
- Files: bigbattle.js, battle-kit.js, base.js, tanktest.js, game.js, tools/mission-shell.html, tools/bigbattle-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt wants a selected building to show what it can build, with Infantry, Armor and Defense tabs and model portraits on the buttons. Clicking a building selects it and opens its tab. A fourth tab, Base, holds the buildings. Defense has a Gun Nest and a Cannon Turret, which fire by themselves. The Armor Works builds the Behemoth, the Norther (a pilot is already inside and can climb out) and the oil Roughneck. Also fixed: SSF soldiers never shot at the player's buildings.
- Tested: bigbattle 43 and 7 (--war, --mcv --war), dry 43, ambush 45, ranch 43, base 43, airfield 43, radar 43, harbor 43, tanks 43 (--mechs, --tanks), range 43 --vehicles, menu-check, full build; the tabs, building clicks, defenses, the Norther's pilot and Fort Switchback's recruit pictures looked at in Chrome.
- Good to know: `photograph` and `headshot` in base.js take the button pictures, for Fort Switchback too. `plainWalls` in game.js makes an unarmed building the last choice of target. `kind.own` keeps a unit out of the Tank Test upkeep in `live`. `seatPilot` puts a pilot straight in a mech.

### 2027-01-01 00:01 -08:00 | Claude | 0.98.96: Big Battle Test, and Campaign 2 off the main menu
- Files: bigbattle.js (new), battle-kit.js (new), tools/bigbattle-test.js (new), campaign.js, game.js, behemoth.js, vision.js, tanktest.js, menu.js, tools/mission-shell.html, tools/sim.cjs, tools/path-scan.cjs, tools/menu-check.cjs, README.md, CHANGES.md
- What and why: Matt wants to try two ways to set up a base on the first Campaign 2 map, then cut one. Supply trucks park on outriggers and engineers build by hand; the MCV folds out, and queued buildings stand as soon as they are placed. Both have a core, Barracks, Armor Works and Oil Depot in that order, five wells to capture, and a Roughneck that pumps oil pools and carries one light gun. The SSF has a base and sends raids. Matt also asked for Campaign 2 to leave the main menu; its maps go in Mission Select.
- Tested: bigbattle 43 (plain, --mcv, --war), bigbattle 7 --mcv --war, path-scan, dry 43, ambush 45, ranch 43, base 43, airfield 43, radar 43, harbor 43, tanks 43 (--mechs, --tanks), range 43 --vehicles, menu-check, full build; deploying, queueing and placing with mouse clicks in Chrome.
- Good to know: a building is a tank unit with `kind.structure`, so damage and aiming are the tank code. `operation.press` lets a mission take a click first, and `operation.lookouts` gives buildings sight.

### 2026-12-31 23:58 -08:00 | Claude | 0.98.95: the Norther on Dead Air
- Files: radar.js, airfield.js, tanktest.js, mechs.js (header comment only), game.js, tools/sim.cjs, tools/radar-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt wanted the Norther introduced in a Dead Air hangar, and a fortified position to assault with it. Hangar 1 is taller, with a 5.2 m door, and stays locked until both radars are back. A walled SSF strongpoint with a jammer now fills the empty northwest corner. Any soldier pilots the Norther, somebody on foot shuts the jammer down, then the Engineer transmits. The map is the same size. Matt's backstory is in the brief, the signs and the Commander's line: the Norther is a top secret prototype, pulled out because the SSF attacked. Enemies ignore an empty mech, a destroyed one throws its pilot clear, and a group sent to one keeps the Engineer and Commander for last.
- Also: tools/sim.cjs declares `creekScore`. Since the music commit every scripted run that reached a win stopped there.
- Tested: radar 43 (plain, --easy, --hard, --west, --fort, --fort --hard, --fort --wreck, --hangar, --doors, --crush, --loss, --paths), radar 7, radar --kids on six seeds, airfield 43 (plain and --paths), tanks 43 (--mechs, --tanks, --charge, --mechs --kids), range 43 --vehicles, ambush 43, locks 43, menu-check; looked at in Chromium. radar 21 and radar 43 --kids lose the Engineer on the first approach, before any of the new content. Over 16 other runs of that stretch he is as likely to be hurt with the old files as with the new.
- Good to know: `hangar(..., tall)` sets a hangar's door height. `conceptTanks` is split into `live`, which any map with a mech calls, and `tick`, which also runs the Tank Test scenery. The bazooka is on Hard only because one did most of the damage to the Norther.

### 2026-12-31 23:44 -08:00 | Claude | 0.98.94: the Norther reworked, the Lawman cut
- Files: mechs.js, tanktest.js, tools/tanks.js, menu.js, README.md, CHANGES.md
- What and why: Matt likes the Norther most. It carries the Ranger's rotary cannons (`rotaryArm`), has a full cockpit, and has armor round the glass. Its pilot climbs a ladder on the bow hand over hand, turns round inside and sits. He works two leather-booted joysticks and the pedals while it walks, turns and fires. The canopy now stands up on its top edge and the radar parks facing aft first, so nothing clips as he gets in. The Norther is piloted only. The Lawman is gone. The Mustang and Diamondback stay as they were.
- Tested: tanks 43 (--mechs, --tanks, --charge, --mechs --kids), range 43 --vehicles, menu-check, full build; getting in and out, walking, firing and being destroyed looked at in Chrome.
- Good to know: `info.board` in mechs.js lists every hand and foot hold, and `climbByHand` in tanktest.js plays it, backwards to climb out. `work` moves the sticks and his hands. `crewOnly:true` leaves out the self-driven version; delete it to bring that back. A 0 in MECHS holds the Lawman's number. The Norther stands 4.42 m tall and 2.72 m wide.

### 2026-12-31 21:41 -08:00 | Codex | Dry Creekbed soundtrack
- Files: game.js, tools/build.cjs, audio/Hold-the-Frequency.mp3, mission.html, splash.html, CHANGES.md
- What and why: play Hold the Frequency on mission one at 32% of master volume. The offline build embeds the MP3.
- Tested: node tools/build.cjs with route checks. Chrome verified the briefing stays quiet, playback advances with looping enabled, pause/resume preserves position and adjusts volume, and results stop playback. No track started in Ambush or at zero volume.
- Good to know: three additional tracks are for review only in the sibling AudioAssets/music folder outside Git. No release or version change.

### 2026-12-31 21:27 -08:00 | Claude | 0.98.93: the Commander's bandana
- Files: gun.js, menu.js, README.md, CHANGES.md
- What and why: Matt saw the Commander's red bandana split in front. It was built for his old, slimmer neck, so the neck of the Rifleman's body he now wears poked through the middle. It is now one folded band all the way round, lower in front, with a knot and two short ends.
- Tested: range 43 (plain, --uniform, --kit, --remains), ambush 45, ambush 43 --kit, base 43, radar 43, menu-check; range and ambush load in Chrome without errors; close pictures of the Commander idle, aiming, walking, reloading and on the radio.
- Good to know: the rows of `band` in `commanderKit` are fitted to the neck in neck-bone space. Widen them if the neck changes again.

### 2026-12-31 20:00 -08:00 | Claude | 0.98.92: tanks knock soldiers down and roll over them
- Files: behemoth.js, game.js, tools/radar-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt wanted soldiers knocked over and run over instead of bursting on contact. The hull now throws a man down toward its nearer track, carries him along until he is down, and flattens him as the track goes over. A man at the very edge of the hull dives aside and rolls clear unhurt, on either team. Every tank, the Humvee and walking mechs share this (`crushAhead`).
- Tested: radar 43 --crush (now also runs one man over and has one roll clear on each side), 34 scripted runs across every map (28 pass), menu-check; both seen frame by frame in Chromium, and the dodge in Kids mode. Six runs fail the same way without this change: ambush --impact, base --hard, radar --hard, range --drills, range --squad and plain tanks 43.
- Good to know: `u.rolled` marks a man killed this way and `u.dodge` one who is rolling clear. Friends still step aside, and the mech charge still throws men. Kids mode has the dodge but keeps its own nap for the rest.

### 2026-12-31 19:44 -08:00 | Claude | 0.98.91: four new mechs in Tank Test, ten tanks out
- Files: mechs.js, tanktest.js, tools/tanks.js, menu.js, README.md, CHANGES.md
- What and why: Matt asked for the Mustang, Lawman, Diamondback and Norther in Tank Test, self-driven and crewed, each crewed one with a pilot. He also asked for the Skunk, Mudbug, Roadrunner, Longhorn, Mud Dauber, Buzzard, Thunderhead, Snapper, Armadillo and Mule to go. Their drawings, stats and the two weapons only they used (arc and stink) are deleted. None was used outside Tank Test. The longhorn cattle in animals.js are untouched, and the vehicle name Longhorn is free.
- Also: pilots in every mech now sit upright at the controls (`sit` in tanktest.js); they were slumped too low to see.
- Tested: tanks 43 (--mechs, --tanks, --charge, and --mechs --kids), range 43 --vehicles, combat 43, menu-check, full build; the new mechs boarded, walking and firing in Chrome.
- Good to know: the tanks that stay keep their numbers, so there are gaps. A 0 in LIGHT or FRESH holds each place. The four-legged Diamondback turns its whole body to aim (`arc`), and `o.pair` in mechs.js gives a mech its second pair of legs.

### 2026-12-31 18:10 -08:00 | Claude | 0.98.90: choose who drives, guns and rides, and the Humvee in Tank Test
- Files: vehicles.js, tanktest.js, tools/vehicle-test.js, tools/tanks.js, menu.js, README.md, CHANGES.md
- What and why: Matt wants the Humvee in Tank Test, room for four people and a gunner, and a clear way to load each role. Selected soldiers get Load driver, Load gunner and Load passengers buttons. With the Humvee selected, Driver and Gunner show who sits there and swap in the next man. It stands east of the mechs with five soldiers. A Humvee that is told to move with nobody driving says so.
- Tested: range 43 --vehicles (seats by choice, swaps, mixed orders), tanks 43 (now also loads and drives the Humvee), the scripted runs on every map, menu-check, full build; the buttons pressed with a real mouse in Chromium.
- Good to know: `loadSeat(want)` and `giveSeat(u,want)` in vehicles.js. A man given a seat keeps it (`given`), and one who just got in makes way for him. Humvee boarding now uses `e.mounting`, because Tank Test's own boarding uses `e.boarding`. Leave spawnHumvee's station out on maps without pens, or its gun finds no targets.

### 2026-12-31 17:47 -08:00 | Claude | 0.98.89: walking mechs in Tank Test
- Files: mechs.js (new), tanktest.js, game.js, tools/tanks.js, tools/sim.cjs, tools/mission-shell.html, menu.js, README.md, CHANGES.md
- What and why: Matt asked for walking mechs with twin cannon arms, in place of a tank, self-driven and crewed. Eight designs stand in the two front rows of Tank Test: the first four (Brahma, Gunslinger, Roughneck, Half-Ton) and four redesigns (Maverick, Gunslinger II, Roughneck II, Ranger). Each has a self-driven version and one a soldier climbs into, with a pilot beside it. Any soldier can pilot one. The Brahma and Maverick have a Charge button: they run at the target, throw men, break cover, and stop at a tank or anything they cannot break, with a 10 second wait. The tanks moved back to make room.
- Tested: tanks 43 (every mech and tank drives, shoots, and is entered and left, plus the charge), tanks 43 --mechs --kids, combat 43, dry 43, base 43, ranch 43, range 43 --vehicles, menu-check, full build; climbing in, walking, firing and charging watched in Chrome.
- Good to know: a mech is a tank unit with `u.mech`, so orders, aiming and damage are the tank code. `mechPose` turns its travel into steps. Rounds hit plain hidden boxes, not the model. `tools/tanks.js` takes --mechs, --tanks or --charge to run one part. The Tank Test field is 62 m each way instead of 56. Mechs exist only on that map.

### 2026-12-31 17:38 -08:00 | Claude | 0.98.88: the cargo truck, school bus, cooler and diesel tank rebuilt
- Files: game.js, base.js, falls.js, ranch.js, missions.js, menu.js, README.md, CHANGES.md
- What and why: the rest of Matt's low-quality list. The cargo truck (Dry Creekbed, Ambush, Night Training's ride out) has a tapered hood, fenders, a real cab and paired rear tires, and its covered version is now third of four in the Fort Switchback convoy. The bus has a ribbed roof, lamps, mirrors, a stop arm and lettering. The fishing cooler at Twin Falls stands open, and the salmon lands on the ice and stays there. The ranch's diesel tank has domed ends, a ladder, fittings and a proper pump. The cutter was left alone, as Matt asked.
- Tested: ranch 43 (plain, --paths), dry 43, base 43, locks 43, ambush 45, bigfoot 43 --order=camp,hill, menu-check; every model, the convoy and a whole catch watched in Chrome.
- Good to know: `cargoTruck` always sets userData.wheels (they turn about x). `signBoard` takes an ink color, which also drops the border. `jerrycan` in ranch.js can be reused. The convoy's vehicles are 8.8 m apart instead of 8.4. Collision is unchanged.

### 2026-12-31 17:30 -08:00 | Claude | 0.98.87: the crudest scenery models rebuilt
- Files: game.js, hunt.js, ambush.js, locks.js, radar.js, menu.js, README.md, CHANGES.md
- What and why: Matt asked for a scan for low-quality models and picked these from the list. Oil and fuel drums have rolled hoops, a sunken lid and bungs. Night Training's tents have sagging canvas, ropes and a bedroll, and its campfires and signal pyre have real stones, split logs and ash. The Ambush camp shelters sag and are roped down. Dead Air's floodlights stand on bolted poles with a fuse box. The Twin Falls bridge weights are concrete slabs in a steel cradle.
- Tested: locks 43, ambush 45, radar 43 (each plain and --paths), bigfoot 43 and three orders of Night Training, dry 43, harbor 45, range 43 --vehicles, menu-check; every model up close in Chrome before and after. Drawing the whole map on a software renderer: Dry Creekbed 444 to 448 ms, rail 446 to 455 ms, Night Training 665 to 658 ms, with slightly fewer draw calls.
- Good to know: all drums of one color share one geometry (`drumShapes` in game.js), so don't dispose it. Collision is unchanged. Only 3 of night-orders' 254 walks were run. The cargo truck, bus, cooler and diesel tank come next.

### 2026-12-31 16:15 -08:00 | Claude | 0.98.86: no more crude decorative guns
- Files: base.js, harbor.js, menu.js, README.md, CHANGES.md
- What and why: Matt wants no machine guns that are just low-quality decorations. The Last Tide warship's deck gun and its close-in machine gun are rebuilt in detail, and the Port Security rack holds four modelled carbines. The spotting scope in the Fort Switchback watchtowers looked like a bad gun, so it is now a pale telescope on a wooden tripod.
- Tested: harbor 45 and 43, harbor 45 --paths, base 43 (plain, --scenes, --paths), ranch 43, menu-check; the guns, the rack and the telescope up close in Chrome.
- Good to know: all of it is still scenery. Nothing fires or blocks differently. `harbor 43 --scenes` stops with "scene did not start", and did before this change too. Nobody timed the frame rate.

### 2026-12-31 16:14 -08:00 | Claude | 0.98.85: a Humvee soldiers can drive, with a working roof gun
- Files: vehicles.js (new), tools/vehicle-test.js (new), base.js, game.js, ambush.js, behemoth.js, vision.js, tools/mission-shell.html, tools/sim.cjs, menu.js, README.md, CHANGES.md
- What and why: Matt found the convoy Humvee's gun basic and wants the Humvee usable. It has a detailed .50 caliber gun on a ring with a shield, and so does the convoy's. Test Range has a Humvee yard. Soldiers sent to the Humvee walk over and get in: one drives, one takes the gun, three ride. It steers like a car instead of turning on the spot, and its gun makes men near the impacts duck.
- Tested: range 43 --vehicles (plain, --kids, seed 7), 29 scripted runs across the maps, menu-check, full build; real clicks, the convoy scene, the wreck and Kid's Mode looked at in Chromium.
- Good to know: a Humvee is a unit with `crew`. Men inside leave `units` until they get out. Any vehicle can reuse the seats with its own model and a kind with `seats`, `speed` and `shoot`; `kind.steer` is optional. `range 43 --squad` and `ambush 43` fail the same way on untouched 0.98.84. No engine sound, the gunner can't be hit on his own, and it isn't in the level editor. Nobody timed the frame rate.

### 2026-12-31 15:48 -08:00 | Claude | 0.98.84: Night Training, a bigger map and a real cabin
- Files: hunt.js, houses.js, game.js, tools/bigfoot-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt wants a longer trek to Sergeant Boone and a cabin that works. The map is wider (fieldLimit 74 to 84) and Boone is now about 73 m from the cabin instead of 32. The trapper's cabin is an enterable building with furniture and a real door: no planks on it, it opens, and the two men walk out. Its roof stays solid until a unit goes in. If somebody hides inside with the door shut, a Bigfoot breaks it open with three blows.
- Tested: tools/night-orders.cjs, which now also checks that both men come out and that the roof stays shut until someone goes in; bigfoot 43 (plain, --kids); survivors over a set of plain runs are about the same as before; the door, the inside and a Bigfoot breaking in looked at in Chrome.
- Good to know: `H.shy` on a house means the roof opens only for units inside, not from the doorstep. `H.leaving` holds people who start inside and don't open it. A door with `locked` can't be opened by anyone. All three are unset on every other building.

### 2026-12-31 15:46 -08:00 | Claude | 0.98.83: a narrower mission panel
- Files: tools/mission-shell.html, menu.js, README.md, CHANGES.md
- What and why: Matt found the panel with the mission title and log too wide, with empty space right of most lines. It is now 264 px wide instead of 355 on every map, with less padding, and long lines wrap with a hanging indent. Wrapping makes it taller on some maps, so on windows up to 930 px high the whole panel stops above a full roster and scrolls. Before, only the log scrolled, up to 720 px.
- Tested: menu-check; all ten missions and Night Training in Chromium at 1280x720, Copper Ranch also at 1440x800, 1600x900 and 1920x1080 with 14 extra roster buttons.
- Good to know: `#brief` in tools/mission-shell.html sets it. Copper Ranch has the longest log and is the only one that needs to scroll. The phone layout in touch.js has its own width and is unchanged.

### 2026-12-31 15:44 -08:00 | Claude | 0.98.82: a bigger Fort Switchback and a longer Bigfoot trail
- Files: base.js, game.js, animals.js, tools/base-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt found the map claustrophobic. It is now 96 m on a side instead of 68, 40% longer each way. The yard is unchanged. Attacks start at the new edge and the convoy comes 4 s later to match. The prints still start at the raided cache but run 49 m instead of 20, through close timber in the northwest (`timber`, `prints` and `den` in base.js), and Bigfoot moved to their end. He shows from 13 m instead of 10 and bolts at 9.5 m instead of 7.5.
- Tested: base 43 (plain, --bigfoot, --idle, --withdraw, --armor, --bazooka, --cache, --scenes, --kids, --easy, --cues, --squad, --reactions, --paths, --roads), 2, 7, 9 and 45, menu-check; the map, the trail and the den in Chrome.
- Good to know: `--bigfoot` is new and walks a Scout along the prints. The scripted run still loses on --hard, as before. Nobody timed the frame rate.

### 2026-12-31 15:34 -08:00 | Claude | 0.98.81: Campaign 1 and Campaign 2 on the main menu
- Files: menu.js, index.html, tools/menu-check.cjs, README.md, CHANGES.md
- What and why: Matt wants two campaigns. Campaign 1 is the existing one. Campaign 2 (base building, bigger battles) is listed as coming soon and cannot be opened yet. The main menu's title and rows are a little tighter, because it already ran off the bottom of the screen and gained a row.
- Tested: menu-check; the menu in Chromium at 1280x720, 1536x730 and 1920x1080, where it now fits without scrolling, and at phone size, where it still scrolls.
- Good to know: the campaign page is still `#campaign` and saves are untouched. A main menu entry with no address is drawn disabled, which is how Campaign 2 and a locked Night Training work. `bonusLocked` is unchanged.

### 2026-12-31 15:32 -08:00 | Claude | 0.98.80: Night Training, a truck out and Boone's story
- Files: hunt.js, game.js, effects.js, harbor.js, tools/bigfoot-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt wants a real extraction. The squad lights the pyre and sends up a flare. When the last one is dead a troop truck comes in by the back road, swings round the pyre and stops, everybody climbs in ("Let's get out of here!") and it drives off. Everybody alive makes it, wherever they were: whoever was far away runs in out of the trees. Sergeant Boone tells his story once nothing is fighting them, and no attack, place or later scene starts until he is done. "Bring everybody home" now needs Boone too; leaving without him still wins the mission.
- Tested: tools/night-orders.cjs, which now also checks that nobody is left behind and that nothing attacks while Boone talks; bigfoot 43 (plain, --kids, --roam), 1; harbor 45, ambush 45; the whole extraction and the flare frame by frame in Chrome.
- Good to know: `cargoTruck(true,true)` is the troop truck. `signalFlare` and `burnStar` moved from harbor.js to effects.js. `operation.talk` shows speech in a cinematic. The road the truck takes is in `extract` in hunt.js, and the rocks round the pyre stand clear of it.

### 2026-12-31 15:20 -08:00 | Claude | 0.98.79: a proper excavator and a smaller uplink ring on Fort Switchback
- Files: base.js, menu.js, README.md, CHANGES.md
- What and why: Matt said the excavator in the quarry was far below the pickup's level of detail. It is rebuilt with track plates, rollers, a glazed cab with a seat and levers, hydraulic rams, hoses and a toothed bucket. He also wanted the uplink ring smaller, so its radius went from 3.3 to 2.2 m. Attackers' last stops are pulled in to match.
- Tested: base 43 (plain, --idle, --withdraw, --armor, --bazooka, --cache, --scenes), 2 and 9, base --paths, menu-check; the excavator from three sides and the ring in Chrome.
- Good to know: `excavator(root,yaw,paint)` in base.js builds it, with yaw turning the house on its tracks. The bucket has its own collision block. `radius` in baseMission sets the drawn ring and the capture area together. The scripted base run loses on --hard, and did before this change too.

### 2026-12-31 15:16 -08:00 | Claude | 0.98.78: the tank intro on Fort Switchback
- Files: scenes.js, tools/scenes-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt's notes. The tank rolls in from the north and the AT soldier, already in the yard, yells "Tank! Get down!" as it comes. When it fires, the other four drop flat and stay down until it is burning. He then says "Enemy armor down!" in place of the line about one rocket. His lines show during the scene, and the Commander's opening line waits until it is over.
- Tested: base 43 --scenes (plain, --skip, --kids), base 43 and 45, --cues and --squad, the scenes on ambush, ranch and locks, menu-check, the scene stepped through in pictures and run live in Chrome with no page errors.
- Good to know: the scene is about three and a half seconds longer than before, and the attacks still wait for it. `armorSpot` is where the tank stops.

### 2026-12-31 15:05 -08:00 | Claude | 0.98.77: Night Training, fairer Bigfoot and a slower start
- Files: hunt.js, menu.js, README.md, CHANGES.md
- What and why: Matt's playtest notes. Bigfoot can tear a soldier in half only if that soldier is already hurt. After a pounce his blows do less (32, then 34 each), and before each one the damage he took since the last may put him off: a tenth of his health nearly always does. A snapped pine on the way to marker one and the two small stones now come before the first run-by, which waits for them. The eyes with nothing behind them hid only 9 m away, so behind a car or a tree the squad could walk right up to them. They now close at 13 m, farther than anybody but the Scout can see, and open again elsewhere at the edge. A real one waiting near the camp runs off instead of vanishing.
- Tested: bigfoot 43 (plain, --kids, --roam, three orders), 1, 2, 9 --hard; where every pair of eyes went out in five runs with a long wait before the camp.
- Good to know: `omen` is the pine and `teased` the time of the first stone. `watchers` are the eyes with nothing behind them.

### 2026-12-31 14:45 -08:00 | Claude | 0.98.76: Night Training lines
- Files: hunt.js, menu.js, README.md, CHANGES.md
- What and why: Matt went through the dialogue. The snapped pine and the standing trees have his new wording, and "Why did it stop?" is gone. He wants every other line kept.
- Tested: bigfoot 43 (plain and --kids), menu-check.

### 2026-12-31 14:44 -08:00 | Claude | 0.98.75: the first run-by in Night Training
- Files: hunt.js, menu.js, README.md, CHANGES.md
- What and why: Matt saw Bigfoot appear inside the picture at the start of the run-by. He now starts past the edge of the picture, worked out from the shape of the screen, once the camera has settled. The squad's looking around after a run-by was too fast and too much: lights now swing round slowly, most soldiers keep watching where he went, and nobody turns more than once every two seconds or so. The line "They're deeper here. It was carrying something." is gone, because Matt wants only the dialogue the mission needs.
- Tested: bigfoot 43 (plain, --kids, --roam, cabin first), 1, 9 --hard; the scene frame by frame in Chrome, and where he starts at 1280x720, 2560x1080, 3840x1080 and 800x1200.
- Good to know: a clue in `clues` without `text` still counts and marks the next one, but nobody says anything. `shiver` sets how fast they look around, for the later run-bys too.

### 2026-12-31 14:36 -08:00 | Claude | 0.98.74: painted throat and chest on the soldiers
- Files: campaign.js, menu.js, README.md, CHANGES.md
- What and why: Matt wanted the detailed tan neck carried down into the chest, not the plain orange chest carried up. The painted neck is back, and its shading runs on past the join and fades out over the collarbones. The upper chest has collarbones, a notch, a breastbone and muscle shading.
- Tested: range 43 (plain, --uniform, --kit, --remains), ambush 45, ambush 43 --kit, base 43, radar 43, menu-check; range and ambush load in Chrome without errors; close pictures of the units with open collars on both teams.
- Good to know: `cleanNeck` repairs the neck art, and `chestSkin` starts its paint from the bottom rows of that art, so the two match all the way round. `neckTone` covers the ring behind the collar.

### 2026-12-31 14:45 -08:00 | Claude | 0.98.73: new Mr. Bell and helicopter pilots
- Files: models/npcs.js, gun.js, huey.js, ambush.js, game.js, people.js, tools/ambush.js, menu.js, README.md, CHANGES.md
- What and why: Matt approved all the hand-painted characters, and these were the last three. Mr. Bell wears his new model on the soldiers' bones, moved to his own joints, so every order, throw, punch and fall still works. When he ran, he lay on his back, because his pose skipped the squad's run. He now uses it. The rescue helicopter has its own pilot and copilot at the controls. A "map is undefined" warning from 0.98.72 is gone.
- Tested: ambush 45, ambush 43 --guest (now also checks that Mr. Bell runs upright) and --kit, ranch 43 --stance, airfield 43, harbor 45, rail 43, base 43, menu-check, quality-test, full build with the route scan; Mr. Bell standing, running, boxing, holding his tangerine and down, and both pilots in the cockpit, in Chrome.
- Good to know: `butlerKit` in gun.js shows how to put a character from models/npcs.js on a soldier's skeleton. Mr. Bell needs models/npcs.js, and has no old model to fall back on. The helicopter pilots are bareheaded, as in the approved art.

### 2026-12-31 14:15 -08:00 | Claude | 0.98.72: new civilians and sailors, with a better walk
- Files: models/npcs.js (new), people.js, game.js, tools/mission-shell.html, tools/sim.cjs, tools/ranch-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt approved the new hand-painted characters. Sixteen replace the old civilians and sailors: four ranch hands, the bus driver, two dock workers, the train conductor, the freight hopper, the courier pilot and six of the ship's crew. Their walk was stiff, so civilians now use the squad's stride, with a proper walk at low speed, turning hips and shoulders that answer them.
- Tested: ranch 43 (plain, --east, --lane, --stance), rail 43, base 43, airfield 43, harbor 45, menu-check, full build with the route scan; the characters and their walk in Chrome.
- Good to know: `model:` on a look in people.js picks a character from models/npcs.js. Without a match the old figure is built, so removing the file brings the old ones back. Each character has its own joint positions (`p.J`), so use those instead of `personJoints`. The file adds 2.6 MB to mission.html. The models are generated, not edited by hand; the source is in the project's shared folder, base-body-3d. Mr. Bell and the helicopter pilots are not swapped yet.

### 2026-12-31 14:00 -08:00 | Claude | 0.98.71: no seam between neck and chest
- Files: game.js, campaign.js, menu.js, README.md, CHANGES.md
- What and why: Matt saw a visible seam and a stark color difference between the soldiers' necks and chests. Both sides are repainted to meet in one color, and the light now runs smoothly across the join.
- Tested: range 43 (plain, --uniform, --kit, --remains), ambush 45, ambush 43 --kit, base 43, radar 43, menu-check; range and ambush load in Chrome without errors; close pictures of the units with open collars, front, side, above and behind.
- Good to know: `neckTone` in campaign.js is the shared color. `joinNeck` sets the normals and must run after any computeVertexNormals on the body.

### 2026-12-31 13:58 -08:00 | Claude | 0.98.70: Night Training on the main menu
- Files: menu.js, index.html, game.js, campaign.js, README.md, CHANGES.md, tools/menu-check.cjs
- What and why: Matt wants the bonus mission advertised on the main menu, with the campaign requirement suspended for now. Night Training is always listed there, marked as a bonus mission, and says that later the campaign will unlock it. This replaces the Bonus Content page. The home screen's margins are a little smaller so the extra line fits.
- Tested: menu-check, including the locked version; the main menu in Chrome at 1920x1080, 1600x900 and 1280x640 and at phone sizes both ways up.
- Good to know: to lock it, set `bonusLocked` to `true` in menu.js. The entry then stays in the menu but can't be opened until `oa.bonus` is set or the cheat is on. Winning the campaign still sets `oa.bonus`, so people who win now keep it.

### 2026-12-31 13:05 -08:00 | Claude | 0.98.69: soldiers' hands, eyes and collar
- Files: gun.js, game.js, campaign.js, menu.js, README.md, CHANGES.md
- What and why: Matt said the soldiers' fingers look like sausages or centipedes, their eyes are too bright beside everyone else's, and there is a double collar at the base of the neck. The hands are recut in flat planes with straight, tapering fingers like the new civilians', a little bigger, without painted creases or nails. The whites of the eyes are shaded. The strip of painted shirt inside the real collar is now skin.
- Tested: range 43 (plain, --radio, --uniform, --kit, --remains), ambush 45, ambush 43 --kit, base 43, radar 43, menu-check; range and ambush load in Chrome without errors; close pictures of all seven units idle, aiming, reloading and dead.
- Good to know: `recutHand` in gun.js rebuilds the molded hands once when the model loads, along the finger lines already in the GLB, so tools/hand_shape.py was not changed. `handPaint` and `dullEyes` run in `fieldShirt`. The Medic's pistol and radio hands use the same `digitSize`.

### 2026-12-31 12:47 -08:00 | Claude | 0.98.68: a toy recon train in the safe at Stores
- Files: toytrain.js (new), rail.js, game.js, vision.js, interaction.js, reactions.js, touch.js, tools/mission-shell.html, tools/sim.cjs, tools/rail-test.js, menu.js, README.md, CHANGES.md
- What and why: Matt wants secrets to give something worth having. The man in the boxcar on Dead Freight now gives the combination to the safe upstairs at Stores. A soldier dials it and finds a toy train with a periscope. It is set down, driven, scouts for the squad, can be shot, and comes along on later missions. The safe moved to the back wall so its door faces the camera. Dead Freight counts two Easter Eggs.
- Tested: rail 43 to 46 --safe, --hopper, --boxcar, --houses; the full walkthroughs on every map, quality-test, menu-check; setting down, driving and picking up with real mouse clicks in Chrome.
- Good to know: finds are kept in localStorage `oa.eggs`, a list of short names. `findEgg(id)` in toytrain.js adds one, for other eggs to use later. The train is never in `units`; sight goes through `inTeamSight`. `route` with a radius under .2 never climbs. `handyman` passes the soldier to `act`.

### 2026-12-31 04:20 -08:00 | Claude | 0.98.67: lighter on slow devices
- Files: game.js, ambush.js, vision.js, base.js, menu.js, README.md, CHANGES.md
- What and why: the hint and goal text were rewritten every frame, and the browser laid the page out again each time. `write` only changes text that differs. The convoy strip in base.js moves half a pixel at a time for the same reason. The behind-cover outlines reuse the bones worked out for the body, and `dialogue` sets no font when nobody speaks.
- Checks: ambush 45, creek 43, harbor 45, base 43, rail 45, combat 43, tanks 43, range 43 --lessons, quality-test, menu-check. Fresh-page pictures of soldiers behind cover match 0.98.66 on Dry Creek and Dead Freight.

### 2026-12-31 03:26 -08:00 | Claude | 0.98.66: shorter hitch when a blast hits a crowd
- Files: game.js, scenery.js, menu.js, README.md, CHANGES.md
- What and why: a shell that hit several soldiers did all its work in one frame. `blastWork` now tears one body apart or marks one wound at once and leaves the rest for the next frames, one each. The squad panel redraws once per blast. `rehearseDeaths` also prepares helmets for bodies torn apart. `sculpt().geo` builds the same shapes with less memory.
- Checks: ambush 45, creek 43, harbor 45, base 43, rail 45, combat 43, tanks 43, range 43 --lessons, quality-test, menu-check. A six-soldier blast finished within six frames.

### 2026-12-31 03:11 -08:00 | Claude | 0.98.65: the Medic's arms clear the pouches
- Files: gun.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: in the pistol stance the Medic's left forearm sank into the front pouches, which shows on the splash screen. `pistolGrip` now holds the pistol 9 cm higher and a little further forward, with both elbows out to the side.
- Tested: arm to body overlap measured standing, aiming, firing, walking, crouching and reloading. The left forearm went from 11 cm to under 2 cm standing, and is clear when aiming, firing and crouching. range 43 (plain, --radio, --uniform, --kit), ambush 44 and 45, ambush 43 --kit, base 43, radar 43 and menu-check pass. The range and ambush maps load in Chrome without page errors.
- Good to know: walking still puts the left arm up to 5 cm in at one point in the stride (14 cm before). The reload is unchanged, at about 6 cm.

### 2026-12-31 02:25 -08:00 | Claude | 0.98.64: a radio check that bends like an arm
- Files: gun.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Matt saw the Medic's wrist bend the wrong way and both arms pass through the chest during the radio check, which is the first thing people see on the splash screen. The Engineer uses the same animation.
  - `call` in `fieldHandset` is new. The radio is held in front of the collarbone with the aerial leaning to the right, then goes to the ear with the mouthpiece by the mouth. The pistol comes down beside the hip and slides into the holster from above.
  - `poseArm` poses one arm. It keeps the wrist within about 45 degrees and turns the forearm with the hand.
  - The hand no longer turns the dial after pulling the aerial, so there is less movement. The timing is slower, in the same 12.45 seconds.
  - The Engineer's radio now sits in the holder with its back outward, like the Medic's, and the shotgun hangs straight down.
  - The idle sway fades out at the start of a call instead of stopping in one frame.
- Tested: arm to chest overlap measured on every third frame of the whole animation. The Medic's right arm went 14 cm into the chest and now stays clear apart from up to 4 cm in the pistol stance at each end and where the hand is at the holster. The left wrist went 115 degrees and now stays within 45. range 43 (plain, --radio, --uniform, --kit, --remains), ambush 44, ambush 43 --kit, base 43, radar 43 and menu-check pass. The range, ambush, bigfoot and radar maps load in Chrome without page errors. Watched frame by frame from the splash camera and the game camera.
- Good to know: `sim.cjs ambush 43` ends with "LZ not secured". It did the same on 0.98.63 before this change. The Medic's left forearm still rests in the front pouches in the pistol stance itself, which this did not change.

### 2026-12-31 02:20 -08:00 | Claude | 0.98.63: Night Training in any order, and hands that let go
- Files: hunt.js, game.js, effects.js, menu.js, tools/bigfoot-test.js, tools/night-orders.cjs, tools/menu-check.cjs, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt found that going to the cabin before the camp broke the mission, and that soldiers die with their hands still around a rifle.
  - The tracks to the camp now run west of where they did, well clear of the cabin. The next track is marked on the map until the camp is in reach, and the Scout says which way the goal is when a squad is slow.
  - Every place in Night Training works whenever the squad gets there, unless a fight is on. `stage` is only what they are asked to do next, and `free` in `tick` says whether a place may start.
    - Marker two before marker one: the run-by and the tracks start there. Marker one still counts later.
    - A track or the camp before the markers: the drill is called off and the story goes on from there.
    - Cabin before the camp: the two men come out and the siege runs. After it the goal is the pyre, and the camp stays on the map as an extra with its own attack.
    - Cabin while the first Bigfoot is hunting: the men come out and join in, and the siege starts once it is dead and the squad is back at the cabin.
    - Pyre before the cabin is held: the Commander won't light it while there are people out there to find. After that it can be lit.
    - Sergeant Boone can be found at any time. The men in the cabin and the marker with his cap know whether he has been.
  - Bigfoot lets go of a man after five blows, so somebody who can't be killed (God mode) is not held forever.
  - Grabbed, a soldier drops his weapon, kicks and claws, and goes limp just before the end (`struggle`). If he is saved he picks it up again (`rearm`).
  - `relaxGrip` now opens both hands, not only the trigger finger, as soon as the weapon falls, and blown up bodies get it too. Arms leave the rifle pose earlier in a fall (`settleLimbs`), and hands land palm up or palm down.
  - `tools/menu-check.cjs` fails if a `build=` number or the README does not match the version.
- Tested: `node tools/night-orders.cjs`, 254 of 254 walks reach the end. `bigfoot` seeds 43, 1, 2, 9 `--hard` and 43 `--kids` (2 to 10 of 10 home), `--roam`, `base 43`, `ambush 45`, `harbor 45`, `combat 43`, `range 43 --zoo`, `ambush 43 --reactions`, menu checks. Falls, blasts, the rip, a rescue in the middle of one and the hands were stepped through in Chrome.
- Good to know: `node tools/night-orders.cjs` walks the places in all 120 orders, twice each, and takes about 20 minutes. Its soldiers can't die.

### 2026-12-31 02:00 -08:00 | Claude | 0.98.62: Reset stays up by the zoo
- Files: ambush.js, menu.js, tools/range.js, tools/sim.cjs, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt saw the Reset button go away by the zoo. `drillLabels` left out the zoo's floating label while the zoo was open, to keep it off the pond. It now stays at the front fence, between the animal names, or right above the panel.
- Tested: `range 43` with --zoo (a new check for this Reset), --zoo --kids, --lessons and --tutorial, `dry 43`, menu checks, full build with route scans. The Reset of every pen was clicked by script in Chrome at 2560x1440 and 1366x768, and the zoo's on a phone size.
- Good to know: 0.98.61 kept `build=09860` in menu.js, so a browser could go on showing 0.98.60. Both numbers are 09862 now. `getBoundingClientRect` returns a plain box in tools/sim.cjs now, so code that reads a panel's place can run there. On a phone the unit list covers a little of the Armor pen's Reset.

### 2026-12-31 01:36 -08:00 | Claude | 0.98.61: Night Training, Bigfoot is glimpsed, not shown
- Files: hunt.js, bigfoot.js, scenes.js, tools/bigfoot-test.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt's second round of notes on Night Training.
  - The first run-by (`runBy`) keeps the squad and the start of the run in one steady picture. Nobody reacts until it is level with them. It runs behind the trees and shows only in the gaps. `view` in scenes.js can now also turn the camera with `yaw`.
  - Running past or away, a Bigfoot shows for .28 s after it breaks from a tree and is then lost (`behindTree`, `glimpse`), however far the squad can see. It picks the line with the most trees in front of it, and its footsteps are louder. It no longer slows at each corner of its path (`goal.through`).
  - The nest is gone. All the thrown rocks are gone from the fights. What is left is two small stones that tap down beside the squad from the dark, before the camp (`tease`). They hurt nobody, and no ambush starts for 40 s after them. Before the cabin siege something knocks on the walls.
  - After a big hit it beats its chest, prowls around the squad or backs off, for 1.5 to 2.2 s (`linger`). It can be shot all through it. An ambush still hits and vanishes.
  - Clues are found in any order. A stray `break` made a squad that missed the first one miss them all.
  - Each half of a soldier pulled in two stays in the fist that has it, and turns with it. The strands of gut come to rest with the halves, and are not worked out again after that (`drape`).
  - Boone's cap fits a head. Pale cloth, dark stripes and a glint make it easy to see.
- Tested: `bigfoot` seeds 1 to 10 and 43, 9 `--hard`, 43 `--kids`, `--roam` with seeds 43 and 5, `base 43`, `ambush 45`, `harbor 45`, menu checks. The run-by was recorded in Chrome at ten frames a second from the player's camera, and the later ones were measured from it: no glimpse over half a second. The roaming check no longer needs a knockdown, because some seeds have none.
- Good to know: the scripted squads end with 1 to 9 of 10 home, and one Commander fell in seed 6. Sounds were not checked by ear.

### 2026-12-31 01:45 -08:00 | Claude | 0.98.60: sliding doors that slide, clean floors, glass in vehicles
- Files: rail.js, houses.js, scenery.js, game.js, interaction.js, base.js, airfield.js, tools/houses-test.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt's Dead Freight notes. The welding shop and freight station doors part into two whole leaves that hang in front of the wall, where they used to squash to one side. Weeds and pebbles that came up through a floor are sunk (`weedFloors`), and the outcrop beside the crew bunks moved a little east. Cars, vans, pickups, the cargo truck, Humvees and light planes have see-through glass with seats, a dash and a wheel inside. All vehicle glass, the bus, train, Huey and transport plane included, now follows the See-through windows setting, so on Low and Ultra low it is a dark pane.
- Tested: `--houses` on all ten maps, which now also fails if anything from outdoors comes up through a floor, rail 45, ambush 45, dry 43, airfield 43, harbor 45, base 43, quality test, menu checks, full build with route scans. Pictures in Chrome with the glass on and off.
- Good to know: `carBody` makes a car with its glass, so use it in place of `carShape` for anything whole. The freight station's windows moved out by 0.6 m to clear the open doors. The mobile howitzer keeps dark armored glass.

### 2026-12-31 01:16 -08:00 | Claude | 0.98.59: gear keeps its own colors
- Files: quality.js, ambush.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Straps, collars, rifles and other gear are back to their own colors. Since 0.98.55 the red or blue outline of the body behind showed through them. A living soldier's gear is now batched only after `unitSilhouettes` has marked it. Clearing a drill's soldiers no longer disposes of the rifle paint everyone shares.
- Tested: ambush 45, creek 43, rail 45, harbor 45, base 43, range 43 `--lessons`, tanks 43, quality test, menu checks, full build. Close pictures on fresh pages of Dead Freight and Ambush: straps and collars are olive and tan, where 0.98.58 shows them pink on Dead Freight. No gear on a living soldier is batched before it is marked.

### 2026-12-31 01:10 -08:00 | Claude | 0.98.58: Night Training, roaming Bigfoots, cutscene, knockdowns, grenades and gore
- Files: hunt.js, bigfoot.js, effects.js, game.js, animals.js, zoo.js, gun.js, interaction.js, scenes.js, menu.js, tools/bigfoot-test.js, tools/mission-shell.html, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt's notes from the next playthroughs. The mission is now called Night Training, and its menu text no longer mentions Bigfoot.
  - Bigfoots roam (`roam`). One hides near the squad wherever it goes, shows red eyes, rushes in, hits somebody and is gone. One that is seen hiding runs at once. None can vanish while a soldier is looking at it.
  - The first run-by is a scene that holds the controls (`runBy`). `stage` in scenes.js takes `hold` and `talk` for a scene with no enemies and with speech.
  - An order to shoot a Bigfoot lasts while it slips behind trees, and it lights up when pointed at. Grenades hurt it, rock it back, throw it, or blow it apart. Easter egg Bigfoots still can't be targeted.
  - A blow knocks a soldier down, and a soldier dropped from a lift lands on his back. Both have to get up.
  - A third attack (`leap`): it jumps on a soldier with both fists, pins him and slams again until he is dead or it has lost a fifth of its health, then runs. The punch now starts in the hips and the shoulder.
  - Soldiers pulled in half have insides (`innards`) and a few strands of gut (`entrails`). Neither appears in Kid's Mode. The lift and the pull move more.
  - Sergeant Boone has his own look and a story, a whistle leads to him, and his cap hangs on the stolen marker. New control markers, a faint trail, whole trees in the log stacks, and a big toe that joins the foot.
- Tested: `bigfoot` seeds 43, 1, 2, 3, 8, 9 `--hard` and 43 `--kids` (4 to 10 of 10 home), `--roam` with seeds 43 and 5, `base 43`, `ambush 45`, `harbor 45`, `radar 43`, `tanks 43`, `range 43 --zoo`, `dry 43`, `combat 43`, menu checks and a full build with route scans. The scene, every attack, both kinds of blast, the rip, the falls, Boone, the markers and the prints were stepped through by script in Chrome.
- Good to know: not timed on a phone, and the sounds were not checked by ear. Boone is a rifleman with extra parts until the new body is ready.

### 2026-12-31 00:39 -08:00 | Claude | 0.98.57: Bigfoot Hunt is longer, Bigfoot moves and dies better, eyes close on every death
- Files: hunt.js, bigfoot.js, effects.js, game.js, animals.js, zoo.js, menu.js, tools/bigfoot-test.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt's notes from the first playthrough.
  - The first run-by is farther off and passes behind rows of trees. The squad stops; most follow it with their lights and the rest look round in fright (`scare`). A new order gets a soldier moving again.
  - The map grew from 100 to 148 metres across. New: a bed of boughs, thrown stones (`pelt`), something keeping level with the squad, a boarded-up cabin with two instructors to rescue and a siege, and a charge that stops short and turns away.
  - The old Bigfoot no longer sits in view before its entrance. It is `parked` until wanted.
  - Bigfoot has shoulder blades that move with the arms, forearms and hands that trail, a wide flat nose, five ways to die (`deaths`) and eyelids. Fort Switchback, Ambush and the zoo share the model.
  - Eyes close on every death, for every soldier. Ripped soldiers, and the Commander, Scout, Bazooka, instructors and butler when blown apart, kept theirs open. The butler has lids now. Hats, goggles, hair and the butler's head stay on when a body comes apart; they used to vanish.
- Tested: `bigfoot` on several seeds with `--kids` and `--hard`, `base 43`, `ambush 45`, `harbor 45`, `radar 43`, `tanks 43`, `range 43` with and without `--zoo`, `dry 43`, `combat 43`, menu checks, full build with route scans. Every role's face after a blast, a rip and a shot was looked at in Chrome.
- Good to know: Bigfoots flee less before they land a blow, and later ones have more health. The scripted squad lost none to three of ten and never the mission in the runs on this version. Not timed on a phone.

### 2026-12-31 00:40 -08:00 | Claude | 0.98.56: the last ladders and stairs
- Files: harbor.js, locks.js, towers.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt wants every doorway, staircase and ladder usable. On Last Tide the lighthouse door opens and soldiers climb to the gallery, both quay cranes have a ladder and a railed walkway in place of the loose steps, and the gas spheres have a stair all the way to a deck on top (`sphereStair`). On Twin Falls the lift bridge's four ladders lead to walkways between its towers, and one goes into the winch cabin, which now has room for people.
- Tested: `--houses` on harbor and locks, which climbs every tower, locks 43, harbor 45, ambush 45, dry 43 `--houses`, menu checks, full build with route scans. Pictures in Chrome.
- Good to know: `climbTanks` also takes a function, for towers that look for clear ground once the collision grid exists. Not climbable on purpose: quay ladders down into the water, and the tanks and water tower beyond Dead Freight's main line, which are outside the map.

### 2026-12-31 00:04 -08:00 | Claude | 0.98.55: lighter to draw and to run, for laptops and phones
- Files: game.js, quality.js, vision.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Lighter to draw and to run, for laptops and phones. Gear, dropped weapons, grenades and sandbags that share a shape are drawn together, soldiers off screen are left out, and a slow computer no longer poses everyone twice per frame or runs a second round of game logic at a steady 30 FPS. The picture is unchanged.
- Tested: every check asked for (ambush 45 with `--exit` and `--kit`, creek 43, base 43, harbor 45, combat 43, tanks 43, range 43 `--lessons`, quality test, menu checks), full build. Pictures with and without the shared drawing were compared on Ambush, Dry Creekbed and Tank Test, and around a machine gunner's sandbags whole, broken and crushed: at most 5 pixels of 1920x1080 differ.
- Good to know: enemies' gear now shares its paint with everyone else's (`spawn` in game.js), so give a part its own copy before recolouring it. `listBatches` in quality.js picks what is drawn together, once a second.

### 2026-12-30 23:57 -08:00 | Claude | 0.98.54: tank splash up by half, and tanks crush a machine gunner's sandbags
- Files: gun.js, game.js, behemoth.js, ambush.js, menu.js, tools/range.js, tools/radar-test.js, README.md, CHANGES.md, mission.html, splash.html
- What and why:
  - Matt's tank drove through a machine gunner's sandbags as if they were not there. Those live in `ridge.works` and not on the collision grid, so `crushAhead` never found them, in any earlier version either. Tanks now flatten them with the same bump as the ones on the maps, at any angle, and the player's tanks go round them while a squadmate is using them (`bagBlock` in game.js). Soldiers now go round or vault them instead of walking over.
  - Matt compared the explosions and picked "Raise it by half". A tank salvo now reaches 3 m instead of 2.5 m, and soldiers beside the target take 30% of the blast instead of 19%. The man aimed at still takes 120.
- Tested: every range check, `--reactions --cover`, `radar 43 --crush` (now with a gunner's bags, crushed, driven round and vaulted), menu checks, full build. Last Tide lost 4 of 14 seeds, against 3 before. Ambush got somewhat harder: on 59 seeds the scripted squad took about 15% more damage and lost 14 times, against 6 before. About two thirds of that damage comes from the two enemy tanks' splash, and Matt chose to keep it for all tanks. Dry Creekbed, Twin Falls, Last Flight Out and Dead Air showed no more losses.
- Good to know: `tankSplash` in gun.js sets both values, for both sides. `shellRadius` still sets the shore guns on Last Tide and what shells do to cover. `harbor 43`, `harbor 44` and `ambush 43` lost in these tests, so use `harbor 45` and `ambush 45` as the routine checks.

### 2026-12-31 00:05 -08:00 | Claude | 0.98.53: real recordings in Kid's Mode
- Files: sounds.js, tools/kids-sound-test.cjs (new), menu.js, README.md, CHANGES.md, mission.html
- What and why: Matt asked for the good sounds back throughout Kid's Mode. It played a water squirt or a beep for nearly everything, gates and the rattlesnake included. Now only the kinds in `waterKinds` (gunfire, explosions, blaster pumps, hits and Bigfoot's rip) are water, and everything else is the normal recording. Burning cars crackle there too.
- Tested: `node tools/kids-sound-test.cjs` (new) checks every sound. The Morse on Dry Creekbed, Last Bus, Last Flight Out and Dead Air was set off in Kid's Mode and played the recording. dry 43, range 43 --zoo --kids, bigfoot 43 --kids, menu checks, full build with route scans. Dry Creekbed into Ambush in Chrome.
- Good to know: a new sound is real in Kid's Mode unless its kind is added to `waterKinds`. `impact` and `metal` are water only at gain 1, which is how shots play them, so give falling scenery a gain of its own.

### 2026-12-30 23:51 -08:00 | Claude | 0.98.52: Bigfoot Hunt bonus mission and Bonus Content
- Files: hunt.js (new), tools/bigfoot-test.js (new), audio/soundbank.js, game.js, campaign.js, vision.js, effects.js, gun.js, sounds.js, menu.js, settings.js, tools/menu-check.cjs, tools/path-scan.cjs, tools/sim.cjs, tools/mission-shell.html, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt asked for bonus content for players who finish the campaign, starting with a near-horror Bigfoot hunt.
  - Bigfoot Hunt is a night drill gone wrong: knocks, a whoop, faint tracks to a wrecked camp and three fights. Bigfoot stalks, charges, smashes and swipes, and can lift a soldier and rip them in half. Its eyes glow red once it hunts. In Kid's Mode it hugs, and nobody comes apart.
  - Winning Last Tide in the campaign shows a notice and adds Bonus Content to the main menu. Unlock Bonus Content in the cheats section adds it for testing.
  - `u.beast` marks a hostile Bigfoot in the unit list. `damage` hands its hits to `hurt` in hunt.js. `breakApart` can leave two halves.
- Tested: `bigfoot 43` with and without `--kids`, three more seeds, `base 43`, `ambush 43`, `radar 43`, `range 43 --zoo`, menu checks, full build with route scans. Stepped through by script in Chrome: every attack but the swipe, the tracks, the notice and the in-mission switch were looked at.
- Good to know: the scripted squad throws no grenades and lost about one run in three on Medium. The sounds are edited from CC0 recordings and add 0.7 MB. The well-known claimed Bigfoot recordings are under copyright, and Matt plans to supply others. README says how to swap one. Not timed on a phone. The main menu's version line still said 0.98.50 after 0.98.51, and is right again.

### 2026-12-30 23:50 -08:00 | Claude | 0.98.51: temporary Tank Test map
- Files: tanktest.js (new), tools/tanks.js (new), ambush.js, behemoth.js, editor.js, effects.js, game.js, settings.js, vision.js, tools/mission-shell.html, tools/sim.cjs, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt asked to drive and shoot all the light tank concepts and every past Behemoth on one temporary map, to choose which to promote. It holds 45 tanks, 15 of which an Engineer climbs into, plus targets. Tanks 21 (Prairie Dog) and 22 (Pronghorn) are new. Tank Test is in Mission Select under Universal Maps.
- Tested: `tanks 43` with and without `--kids`, range, combat, ambush, dry, ranch and base on seed 43, menu checks, full build with route scans. Boarding and every kind of gun looked at in Chrome.
- Good to know: the hooks in shared files only act when a tank has `u.kind`, which nothing but this map sets. About 800 draw calls, so expect fewer frames than on a mission. Touch controls and a real playthrough by hand not checked.

### 2026-12-30 23:38 -08:00 | Claude | 0.98.50: clean helmet stripes and bedroll
- Files: game.js, suit.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Matt saw a blotch on top of some helmets, in the middle of the faction stripe, and a glitch on top of the Rifleman's bedroll.
  - The Rifleman, Gunner and Medic share one helmet, and its art broke up at the crown. `mendCrown` repaints the top rows of the art from the shape of the shell, and `trimCrown` gives the flat top corners of its own.
  - The art behind the bedroll showed along its top edge. `mendRoll` folds clean canvas over it.
  - The Bazooka's stripe had a knot at the crown and a fold down the middle. It now runs straight over, with even paint.
- Tested: range 43 (plain, --uniform, --remains, --kit), ambush 43 (plain, --kit), base 43 and menu-check pass. The range, ambush and harbor maps load in Chrome without page errors. Looked at all seven units in both colors before, and at the four striped helmets from above and behind after.
- Good to know: both repairs run in `fieldShirt` before the faction and role paint, so both factions and every role get them.

### 2026-12-30 23:50 -08:00 | Claude | 0.98.49: buildings, stairs and hangars on every map
- Files: houses.js, scenery.js, missions.js, interaction.js, ambush.js, campaign.js, port.js, rail.js, ranch.js, base.js, airfield.js, locks.js, radar.js, towers.js, game.js, tools/houses-test.js, tools/paths.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Matt asked for furnished interiors on all maps, for every doorway, staircase and ladder to work, and for button-operated hangars. `openCabin` now opens the shared cottages, offices, clinics, stores and sheds. Dead Freight's yard control building has a usable outside stair and a control room upstairs. Last Bus has an open farmhouse and machine shed, and ladders on two silos. Fort Switchback has open barracks. Porch Lights has 16 homes, 5 garages and a two-storey house on Maple Street. HANGAR 1 to 3 and MAINTENANCE have buttons inside and out and aircraft or parts inside. Control tower stairs and storage tank stairs can be climbed. A soldier ordered off a Last Tide tank roof used to get stuck, because the route started on the roof; it now starts at the foot of the ladder.
- Tested: every mission on seed 43 except harbor, and harbor on seeds 11, 44, 45 and 46. `--houses` on all ten maps, which walks into every room and up every tower. Dry extra checks, field, corners, range lessons, menu and quality checks, full build with route scans, pictures in Chrome.
- Good to know: `harbor 43` ends with the commander lost, and with the squad lost on 0.98.43, so it was already a coin toss on that seed. A closed building is drawn as three merged meshes (`closedForm` in houses.js); anything added to a house after its first frame stays a separate mesh. `openHouse` takes `face` to turn a building and `upper` for a smaller upper floor.

### 2026-12-30 23:35 -08:00 | Claude | 0.98.48: real Morse in Kid's Mode
- Files: game.js, sounds.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Matt heard three plain beeps at the end of Dry Creekbed with Kid's Mode on. `relaySignal` now plays the Morse recording in both modes, and `report` keeps `signal` real in Kid's Mode, which covers Last Bus, Last Flight Out and Dead Air too. Other Kid's Mode sounds are unchanged.
- Tested: Dry Creekbed's ending, then Next Mission into Ambush, in Chrome with Kid's Mode on and off, listing the clips that played. dry 43, menu checks, full build with route scans.
- Good to know: Matt also had a crash loading Ambush from Dry Creekbed in Kid's Mode. It did not reproduce on 0.98.41, 0.98.42 or 0.98.43 (software graphics, ending triggered by script), so nothing was changed for it.

### 2026-12-30 23:30 -08:00 | Claude | 0.98.47: secret Bigfoot on Ambush, egg status colors
- Files: ambush.js, game.js, tools/ambush.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt asked for a Super Secret Easter Egg. The far east corner of Ambush is thick with trees around one old giant (`thicket`), and a Bigfoot leans out from behind it to watch whoever comes near, then runs over the rim once it is spotted (`secretBigfoot`). Nothing points to it. After a mission the Easter Eggs Found line is white until all are found, then green, and the secret one gets a green line of its own only if it was found.
- Tested: `ambush 43 --bigfoot` (new, also seeds 44 and 7), the other Ambush checks, egg checks on Dry Creekbed, Copper Ranch and Porch Lights, menu checks, full build with route scans. The lean, run and end screen looked at in Chrome.
- Good to know: spotted means a soldier can see it and it is on the player's screen. The thicket rolls its own dice, so the rest of the forest is unchanged. Not played by hand.

### 2026-12-30 23:19 -08:00 | Claude | 0.98.46: new Bigfoot model, rig and motions
- Files: bigfoot.js (new), animals.js, zoo.js, tools/mission-shell.html, tools/sim.cjs, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt asked for better Bigfoot rigging and animation, shared by every map that has one. `sasquatchModel` moved from animals.js to bigfoot.js. It has one furred skin that bends at the joints, a jaw, gripping hands and red eyes that can light up, with run, lean, roar, smash, swipe, hold and death poses. Fort Switchback and the zoo use it now. Ambush and the bonus mission follow.
- Tested: `range 43 --zoo` with and without `--kids`, `base 43`, menu checks, full build with route scans. Every pose, and the Fort Switchback one with its crate, looked at in Chrome.
- Good to know: the attack poses and red eyes are not used on any map yet. The first Bigfoot on a map takes about half a second to build while it loads. Not timed on a phone.

### 2026-12-30 23:15 -08:00 | Claude | 0.98.45: car door lines and helicopter roof parts
- Files: scenery.js, huey.js, missions.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt saw a thin piece floating over a car wheel, two blobs behind the helicopter windshield and a row of rectangles on its spine. Door lines now stop at the wheel arch on every car and wreck (`sillAt` in `carShape`). The body meets the ground line at both ends of each arch, which closes gaps beside the wheels. The ambulance's red stripe sits above its wheels. The blobs and rectangles are gone from the Huey and its wreck.
- Tested: before and after pictures of every car type, wreck and the helicopter, one scripted run each of dry, ambush, porch, ranch, radar and base, `dry 43 --houses`, menu checks, full build with route scans.
- Good to know: 0.98.44 was pulled before it was saved and comes back under a later number. The change is to shapes only. Collision and cover are the same.

### 2026-12-30 22:45 -08:00 | Claude | 0.98.43: see-through windows and tidier rooms on Dry Creekbed
- Files: houses.js, scenery.js, quality.js, tools/houses-test.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt sent seven pictures of furniture clipping through walls, windows and other furniture. All of those are fixed, and so are 15 more the new check found. Windows and glass doors can be seen through by the player, but still block units' sight. Shutters are only on the outside. The car lift is a proper two-post hoist, and sinks, toilets, tubs, stoves, fridges, dressers and chairs have more shape.
- Tested: `--houses` now fails when furniture overlaps a wall, window, door swing or other furniture. Dry Creekbed, field, corners and range checks, menu and quality checks, full build with route scans. Every room looked at in the browser.
- Good to know: `--houses --clips` lists every overlap without stopping. Glass is a graphics setting, See-through windows, off on Low and Ultra low. It added about 3% to the drawing work in town in a software renderer. It has not been timed on a real graphics card.

### 2026-12-30 22:06 -08:00 | Claude | 0.98.42: any soldier can be ordered to shoot up sandbags
- Files: interaction.js, queue.js, game.js, menu.js, tools/reaction-test.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt asked for sandbags to work like the storage tanks on Last Tide. Ctrl + right-click with any soldier selected orders fire on one bay, and the cursor shows how much of it is left. A soldier without a clean line walks to one first. A plain right-click still takes cover.
- Tested: `--reactions --cover` on six maps now orders fire on a roadside row and on a gunner's post. Range, drill, pen and queue checks, one run of each mission, menu checks. Tried with a mouse in Chrome on Twin Falls.
- Good to know: `smallArms` in interaction.js lists the scenery bullets can finish. The damage is unchanged, so one rifleman needs about 80 rounds.

### 2026-12-30 21:21 -08:00 | Claude | 0.98.41: every camera control in the first control drill
- Files: pens.js, tools/pens-test.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Matt asked for the instructor to name every camera control in Tab + camera. The pan step now lists W, A, S and D, the arrow keys and the middle mouse button. A new step has the player rotate with Q or E and zoom with the wheel, and needs both.
- Tested: range 43 --lessons (as `--controls` and `--squads`), dry 43 --squad, menu checks, full build with route scans. Tab + camera played in the browser with key and wheel events.
- Good to know: Matt also asked for Auto Overwatch to default to off. It already did, since 0.98.0. Before 0.98.24 the button in a mission changed and saved the setting for everyone, so a browser where it was clicked still has it on. Saved settings were left alone: turn off Auto Overwatch by default in Settings once. The simulator does not run `easeView`, so tests change `zoom`, not `wheelGoal`.

### 2026-12-30 16:56 -08:00 | Claude | 0.98.40: Ambush freeze gone, fewer shadow draws and pose uploads
- Files: game.js, ambush.js, editor.js, settings.js, quality.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Ambush no longer freezes for a quarter second when Mr. Bell is found: he and the soldiers who walk on later are dressed while the map loads. Shadows that fall off screen are skipped on every map. Each soldier's pose goes to the graphics card once when it changes, not up to four times a frame. The picture is unchanged.
- Tested: ambush 43 (also `--exit` and `--kit`), creek 43, base 43, combat 43, range 43 --lessons, quality and menu checks.
- Good to know: the harbor 43 check has failed (squad lost) since 0.98.38. This save does not change that.

### 2026-12-30 16:45 -08:00 | Claude | 0.98.39: icebox against the gas station wall
- Files: game.js, tools/field.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: `field 43` and `corners 43` had failed since 0.98.36, from the building interiors. The gas station is deeper now, so an enemy could step into view through the 30 cm gap between its wall and the icebox. The icebox stands against the wall. The overlap check skips walls and furniture that belong to one building.
- Tested: field 43, corners 43, dry 43, dry 43 --houses, menu checks, full build with route scans.

### 2026-12-30 16:38 -08:00 | Claude | 0.98.38: combat rules for cover, AT splash and longer searches
- Files: reactions.js, effects.js, interaction.js, gun.js, game.js, bounds.js, ambush.js, menu.js, tools/reaction-test.js, tools/range.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt's 12/30 notes Twin Falls 4, Last Flight Out 1 to 3, Dead Air 3, Last Tide 3 and 4.
  - Enemies only shout about a grenade when it was one. Tank shells and rockets have calls of their own (`blastCalls`).
  - A rocket used to vanish at 18 m with a harmless puff while an AT soldier could aim from 21 m, so sandbags survived. It now flies its full range, and bursts where it lands.
  - Rockets splash soldiers beside the target (`splash`, `core` and `radius` in gun.js). The AT splash pen in the range tests it, with Direct hit and Near miss.
  - Small arms wear sandbags down (`bagWear`, about 80 rifle rounds). At a quarter left they look torn and still protect fully.
  - Enemies look for whoever shot at them for at least 30 seconds (`searchTime`).
  - Tank shells leave soot on walls (`charWall`). Blast marks lost their cracks and keep the splayed charring.
- Tested: `--reactions --cover` (new) on six maps, every range and combat check, every mission, menu and quality checks, full build with the route scan. Marks, soot and torn bags looked at in Chrome.
- Good to know: across 13 seeds, the scripted Last Flight Out run lost its Commander twice where it did not before (seeds 43 and 54), and seed 43 was traced to an ordinary loss. Last Tide was even over seven seeds, two losses each before and after. `rangeEast` in game.js is now the range's east edge, moved out so that units can move inside the AT splash pen. `field 43` and `corners 43` run without a mission already failed on 0.98.37, and still do. Rockets spare the shooter's own side and do not splash tanks.

### 2026-12-30 16:35 -08:00 | Claude | 0.98.37: new pelicans and crabs, and a zoo in the Test Range
- Files: shore.js, zoo.js (new), animals.js, falls.js, ambush.js, game.js, bounds.js, interaction.js, menu.js, tools/range.js, tools/sim.cjs, tools/mission-shell.html, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt's Last Tide notes 1, 2 and 5. Pelicans and crabs are rebuilt from broad flat facets after his pictures (`facets`), about 1,000 polygons each instead of 14,600 and 3,100. A pelican's neck bends as one piece (`bendNeck`). The zoo west of the snake and awebo pens holds the cow and dog (moved from Neighbors), Bigfoot, fish, frogs, pelicans and crabs, with a rifleman, endless grenades and Reset Zoo.
- Tested: `range 43 --zoo` shoots, grenades and resets every kind, also with `--kids`. Every other range check, Last Tide on seeds 43, 67, 1, 2 and 5, `--west` and `--shore`, the other missions once each, menu checks, full build with the route scan. Zoo played with a mouse in Chrome.
- Good to know: `quarry` in animals.js makes any animal a target, and `burst` blows one up. The koi and frog code moved to the top of falls.js as `pondKoi` and `pondFrog`, so those in Twin Falls can be killed now. The dogs on the maps and Fort Switchback's Bigfoot still cannot. `rangeWest` in game.js is the range's west edge. Making a three.js object as a script loads uses up the test dice, so `gem` waits until it is needed.

### 2026-12-30 16:12 -08:00 | Claude | 0.98.36: walk into every building on Dry Creekbed
- Files: houses.js (new), tools/houses-test.js (new), tools/check.js, game.js, towers.js, vision.js, creek.js, scenery.js, menu.js, tools/sim.cjs, tools/mission-shell.html, README.md, CHANGES.md, mission.html, splash.html
- What and why: Dead Freight note 4 from Matt's 12/30 playthrough, on Dry Creekbed only until he has reviewed it.
  - The gas station, Auto Parts, diner, Feed & Seed and Radio KCTX have furnished rooms, washrooms and working doors. The diner has a second floor with the owner's bedroom, bathroom and kitchen, up a staircase.
  - All but Auto Parts are larger. Their fronts stay on the same line and they grow away from the road. One cactus moved from behind the radio station.
  - Soldiers open doors in their way and the doors shut behind them. Clicking a door sends the nearest soldier to it. Garage shutters only open that way.
  - The roof and the walls facing the camera clear while one of your soldiers is inside, stands at an open front door, or can see an enemy inside. With soldiers on both floors the upper one turns half clear.
  - A supply case is in the Auto Parts stock room.
- Tested: `dry 43 --houses` (new) walks to every bit of floor, works every door and stair, and checks that shut doors hide what is behind them. All other Dry Creekbed runs, one run of radar, porch, locks, ranch, rail and airfield, full build with route scans, menu and quality checks. 36 scripted battles before and after: 3.0 survivors on average both times. Doors and stairs clicked through in Chrome.
- Good to know: `openHouse` in houses.js is meant for the other maps too. `walksThrough` in houses.js now covers the `door` blocks from missions.js. Upper floors are towers with `cells` of their own. Nobody shoots or throws through windows or off the upper floor, and enemies do not use stairs. `storefront` in scenery.js is gone. The last walk in tools/check.js is two seconds longer, because seed 43 ran out of time a second before the repair was done.

### 2026-12-30 16:02 -08:00 | Claude | 0.98.35: faster fights near tanks and late in a battle
- Files: README.md, CHANGES.md, behemoth.js, effects.js, settings.js, ambush.js, menu.js, mission.html
- What and why: second part of Matt's 30 FPS on the Ambush plateau. Every sight and shot check near a tank tested all 7,600 triangles of its armor; `hitArmor` first looks at boxes around small runs of them. Each hit left its blood drops behind as a separate object that was drawn for the rest of the mission; dried drops now share one batch (`soakIn`). Body parts under 10 cm cast no shadow.
- Tested: `hitArmor` gives the same answer as before for 20,000 random lines, about 20 times faster. Dried blood compared in before and after pictures. Ambush, `--exit`, creek, base, harbor, combat, range lessons, quality and menu checks.
- Good to know: call `washAway` where a map clears its effects. The practice range keeps its blood per drill. `outputs/perf-hill/assault.cjs` plays all of Ambush by itself and times it.

### 2026-12-30 16:00 -08:00 | Claude | 0.98.34: Twin Falls opening fight and walking patrols
- Files: locks.js, campaign.js, motion.js, creek.js, bounds.js, vision.js, radar.js, scenery.js, game.js, menu.js, tools/paths.js, tools/locks-test.js, tools/squad-test.js, README.md, CHANGES.md, mission.html
- What and why: Twin Falls notes 3, 5 and 6 from Matt's 12/30 playthrough.
  - Both pump houses stand square to the river wall, on a jointed concrete slab with a gravel shoulder and a drive. The ovals are gone.
  - The map is 8 metres longer to the south (`fieldSouth` in game.js) and the squad starts 8 metres further back.
  - West of the pump an enemy Engineer and a rifleman study the bridge drawings under a canvas (`planningTent`). One sentry and two walking patrols guard them.
  - Patrols on every map walk (`strollSpeed` in motion.js), stop at each point, look about, stretch or shift their weight, and smoke at about one stop in eight. Not in Kid's Mode. The runway pair on Dead Air still runs, and so do attack waves.
- Tested: the scripted runs of every mission, Twin Falls on three seeds plus `--opening`, `--patrol` (new), `--west`, `--pursuit`, `--prone`, `--reactions`, `--scenes` and `--squad`, `range 43`, menu and quality checks, full build with route scans. Screenshots of the pumps, tent, spawn and walk in Chrome with no page errors.
- Good to know: `patrolUnit(u, points)` walks and `patrolUnit(u, points, true, true)` runs. `locks 43 --queue` fails with and without this change, because the scripted run loses the Behemoth.

### 2026-12-30 15:50 -08:00 | Claude | 0.98.33: Dead Air arcade, doors, orders and flyover
- Files: arcade.js, radar.js, interaction.js, missions.js, rail.js, falls.js, game.js, menu.js, tools/radar-test.js, README.md, CHANGES.md, mission.html
- What and why: Dead Air notes 1, 2, 4, 5 and 6 from Matt's 12/30 playthrough.
  - The arcade cabinet works like the hangar button: right-click, a green ring in front of it, and it starts when a soldier gets there. The game is a twin stick now. Aim with the mouse, hold to fire, G throws a grenade.
  - Somebody working a console, valve or supply case ignored attack orders and Overwatch until he was done. Any new order now calls him away (`busyElsewhere` in missions.js).
  - A soldier at a button turned at a crawl, because two pieces of code turned him against each other. The unit loop does it alone now (`turnTo`).
  - The hangar S-4 doors slide inside the wall, clear of the button.
  - LARK and KITE have doors that open for soldiers and shut behind them (`swingDoor` in missions.js, `door` on a block). Their insides, and the barracks', show only from close by.
  - The jets fly higher and climb earlier, and the camera rises with them.
- Tested: `radar 43` plain and with --doors (new), --hangar, --crush and --cues, `--cues` on six more maps, porch --garage, rail, `range 43`, menu checks, full build with route scans. The arcade, both kinds of door and the flyover in Chrome, and the arcade with two thumbs at phone size, no page errors.
- Good to know: the barracks keeps its open doorways, because an enemy waits inside. The Test Range cabinet still opens at once.

### 2026-12-30 15:45 -08:00 | Claude | 0.98.32: map fixes from Matt's playthrough
- Files: rail.js, ranch.js, airfield.js, base.js, radar.js, harbor.js, port.js, ambush.js, scenery.js, menu.js, tools/rail-test.js, README.md, CHANGES.md, mission.html
- What and why: Matt's notes Last Bus 2, Dead Freight 1, 2, 3 and 6, Last Flight Out 4 and Last Tide 6.
  - Dead Freight: a bigger freight station on a platform at boxcar height, with three flights of stairs. Units walk all round it and shoot from it (`dockHeight`). It turns to glass while one of ours is behind it (`stationView`). The paved yard is one square-cornered slab. Stores has a panelled door and a roller door, and Welding has shut sliding doors and a crew door. The relay cabinet by the station is gone, and a meter lies flat on its wall instead.
  - Last Bus: the garden is three framed vegetable beds clear of the house. The balls in the window boxes are now flowers with leaves, on every map with these houses. Two trees and a rock made room, and the drive ends at the parked SUV.
  - Last Flight Out: the dirt road passes south of the tower's concrete. The fuel yard is square inside its fence, with a drive to the taxiway.
  - Other overlaps: lane lines crossed inside the junctions on Porch Lights, the barracks slab on Fort Switchback, the dirt road at Air Control on Dead Air, the foot of the centre pass on Ambush and the Port Administration parking on Last Tide.
  - Last Tide: no machine gun on the artillery turret.
- Tested: `rail 43 --platform` (new) climbs each flight, walks round the station and shoots across its edge both ways. The scripted runs of the changed missions, full build with route scans, menu checks and top-down pictures of every map in Chrome with no page errors.
- Good to know: Dead Freight has ground heights now, so place things there with `groundV`. The thin `rim` blocks around the platform keep units from stepping off. The west pump house and the opening of Twin Falls were left to their own thread.

### 2026-12-30 15:40 -08:00 | Claude | 0.98.31: scenes and introductions from Matt's playthrough
- Files: scenes.js, ambush.js, game.js, base.js, ranch.js, rail.js, locks.js, missions.js, menu.js, tools/scenes-test.js, README.md, CHANGES.md, mission.html
- What and why: Matt's notes Ambush 1, 3 and 4, Last Bus 1, Dead Freight 5, Fort Switchback 1 and 2, Twin Falls 1 and Porch Lights 1.
  - Ambush: the objective is to get the Commander to the LZ, and the two second stop is no longer mentioned. The Machine Gunner joins and says his line as his scene ends. Bodies tilt to the slope they fall on (`fallSlope`), on every map.
  - Last Bus: two sandbag lines and one guard moved east, so the yard beside the bus has a prone lane to the radio man. The Scout gives the Z hint only from a spot where it works. He no longer claims that nobody heard once the alarm is up.
  - Dead Freight: the hobo salutes palm down.
  - Fort Switchback: the tank fires one volley past a rifleman, who drops flat, and hits the drum by the barracks. A radio table marks the uplink. The ring is a little smaller and further north (`hub`, `radius`), and recruits stop outside it.
  - Twin Falls: "Doing some quick engine repairs." as the Engineer takes a wrench off his bag (`giveWrench`, for every Engineer).
  - Porch Lights: the ambulance doors swing outward. The patient's legs are straight under a real blanket.
- Tested: 48 scripted runs over every mission before merging, then the changed missions, `--scenes` and `--squad` again on top of 0.98.30, full build with route scans, menu checks. Each fix looked at in close-up pictures, and Fort Switchback and Last Bus run live in Chrome with no page errors.
- Good to know: a spawned recruit no longer holds the uplink by himself, so somebody has to be sent into the ring for the convoy.

### 2026-12-30 15:39 -08:00 | Claude | 0.98.30: faster Ambush plateau
- Files: README.md, CHANGES.md, game.js, vision.js, ambush.js, menu.js, mission.html
- What and why: Matt saw 30 FPS going up the plateau. The processor was the limit, not the graphics card. The shadow map covered all of Ambush, so every rock and cactus on the map was drawn again each frame; `sunFollows` now keeps it on the view, as on the other maps. The enemy sight lines read the cliff from the fog's height table and check who sees whom ten times a second. Enemies in the fog with no target are posed five times a second. `heightAt` and `mountainSight` skip work that cannot change the answer.
- Tested: `heightAt` and `mountainSight` give the same answers as before in 500,000 random checks. Ambush, `--kit`, `--exit`, creek, base, quality and menu checks. Before and after pictures of the plateau.
- Good to know: `sunward` in game.js is each map's sun direction. `outputs/perf-hill/hill.cjs` times the climb.

### 2026-12-30 15:35 -08:00 | Claude | 0.98.29: squads in every mission, range line on by default
- Files: squads.js, game.js, menu.js, settings.js, tools/squad-test.js, tools/menu-check.cjs, README.md, CHANGES.md, mission.html
- What and why: Matt liked the squad features in the Test Range and asked for all of them in the game. U, Y, Same speed and Overwatch when stopped now work in every mission, not in the tutorial. The training pens stay in the Test Range. The weapon range line is on by default, and its switch stays under Cheats and debug. Its saved setting is now `reachLine`, so that an old saved "off" does not hide it.
- Tested: `--squad` on all maps, scripted dry, base and ambush, `range 43 --drills`, squad and control pens, menu checks. Twin Falls played with a mouse in Chrome, and the buttons checked at phone size.
- Good to know: Ambush keeps the numbers of its four lost squads, so any other squad there starts at 5. A squad ends when one soldier is left. `--squad` on locks and porch stops at the older "other side of cover" check, as it did before this change.

### 2026-12-30 15:26 -08:00 | Claude | 0.98.28: the new Behemoth's treads
- Files: behemoth.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Twin Falls note 2 from Matt's 12/30 playthrough, both on the new Behemoth model.
  - The treads came up through the fenders when the hull rocked, and more so on a wreck. The top run and both ends of each tread now hang from the hull (`hangFromHull`), while the ground run and the six road wheels between stay put. This model also rocks 30% less.
  - Each tread plate is a little shorter than its share of the loop, with a sunken dark hinge that reaches the next one (`treadShoe`). Lines show between the plates from above, with no daylight through them.
- Tested: the treads were compared with the hull from above in seven leaning and wrecked poses, and none came through. Before, all seven did. A drive, a stop and two shots in Chrome, Twin Falls loaded with the new model and no page errors, nine scripted tank cases and menu checks.
- Good to know: the older model never had this and is unchanged. Route scans were not run again, since nothing about movement changed.

### 2026-12-30 13:41 -08:00 | Claude | 0.98.27: clearer squad settings
- Files: squads.js, pens.js, ambush.js, menu.js, tools/pens-test.js, README.md, CHANGES.md, mission.html
- What and why: Matt found the Squad settings pen confusing and chose to keep both switches with clearer names. Keep together is now Same speed, and Squad watch is now Overwatch when stopped. The pen is split into two short ones, Same speed and Squad Overwatch. The code still says `together` and `watch`. In the range, a click on your own soldier now wins over the instructor, whose hidden nameplate used to swallow it.
- Tested: squad and control pens, `--drills`, menu checks, full build with route scans. Both new pens and Auto watch played in Chrome with a mouse and keyboard, no page errors. Every instructor can still be clicked.
- Good to know: the squad row has five pens and is staggered against the row in front, so that the labels do not cover each other in Overview.

### 2026-12-30 13:30 -08:00 | Claude | 0.98.26: squad pen fixes from Matt's playtest
- Files: squads.js, pens.js, queue.js, game.js, ambush.js, menu.js, tools/pens-test.js, README.md, CHANGES.md, mission.html
- What and why:
  - Squad up says how a squad behaves, then teaches double-clicking one soldier, moving him alone, selecting the squad again and splitting it.
  - Squad shapes explains that one key goes through the shapes, ticks them off and ends once the squad has stood in all three. Matt could not finish it before.
  - A squad can change shape on the way somewhere. When it has to wait, for example in cover, the hint says so.
  - A queued move drew one blue line from the middle of the group. Each unit now has its own line to its own place (`moveSpots` in queue.js). Opening or resetting a drill switches queueing off, because an order queued by accident stalled the pen.
- Tested: squad and control pens, queue, `--squad`, `--drills`, `--tutorial`, ambush, menu and quality checks, full build with route scans. The three changed pens played in Chrome with a mouse and keyboard, no page errors.
- Good to know: Squad settings is unchanged. Matt found it confusing and has a proposal to answer. `gridOffset` in game.js is the ordinary group layout, taken out of `order` unchanged.

### 2026-12-30 13:35 -08:00 | Claude | 0.98.25: training pen fixes from Matt's playtest
- Files: pens.js, training.js, game.js, gun.js, ambush.js, squads.js, touch.js, menu.js, tools/pens-test.js, tools/range.js, tools/squad-test.js, README.md, CHANGES.md, mission.html
- What and why:
  - The instructor in a control or squad pen now says every step out loud and keeps it up until the next one (`penTalk`). Before, he said one general line and the steps were only in the mission panel, so Matt never saw "Press Tab". His words stand beside the pen, off the units.
  - Tab + camera never finished because only a middle mouse drag counted. Any way of moving the view counts now.
  - Damage, health and difficulty are the missions' own in every drill. The enemy in the Cover drill used to have the player's rifle, the first tutorial drill had a health floor, and the range ignored the difficulty setting. The tutorial's Suppression drill stays an exception.
  - Spread out has one ring with an SSF rifleman in it who holds a grenade and throws it (`armed` in pens.js, the same throw the player uses).
  - "Return fire only" is now "Hold Fire" everywhere. The code still says `passive` and `toggleReturnFire`.
  - Order queue: the top two get a move and an attack, then the bottom two, then Enter. The arrow over a button grows with the window.
- Tested: `range 43` with --lessons, --drills, --tutorial, --duel, --pens, --bags, --neighbors, --groups, --smoke and --bounding, `dry 43` with --queue and --squad, menu and quality checks, full build with route scans, and all seven control pens played in Chrome.
- Good to know: the range keeps its short weapon and sight distances (`farSight`, `farFire`), because the pens are laid out for them. In the default view negative x is the top of the screen, so say top and bottom, not left and right.

### 2026-12-30 13:05 -08:00 | Claude | 0.98.24: Auto Overwatch per unit, smaller blast marks
- Files: game.js, settings.js, menu.js, pens.js, effects.js, tools/pens-test.js, tools/squad-test.js, README.md, CHANGES.md, mission.html
- What and why:
  - Matt asked for Auto Overwatch to be a switch for each unit, with the one in Settings as the default. The button sets `u.autoWatch` on the selected soldiers. Anyone it has not been used on follows the setting. Ask `autoOn(u)`, never `autoWatch` alone. It can be queued like the other switches. Squad watch still turns it on for a whole squad.
  - The Auto watch pen teaches the new button.
  - Matt asked for blast marks 50% smaller. They are half as wide (`markBlast`). Damage and radius are unchanged.
- Tested: control and squad pens, `--squad` on two maps, queue, menu checks, and both changes looked at in Chrome.

### 2026-12-30 12:58 -08:00 | Claude | 0.98.23: the Medic's aid bag and radio call
- Files: gun.js, tools/convoy.js, menu.js, README.md, CHANGES.md, mission.html
- What and why: Matt saw the Medic's red cross bag clip at his hip on the main menu, and said the radio idle was still flawed.
  - The bag sat on top of a belt pouch, in the path of his left arm. It now hangs on two straps behind his left hip. The belt pouch that was under the radio holder is gone, for the Medic only.
  - The main menu made him a second radio, so one stayed in the holder while he used the other. It also never switched his hands, so he kept a pistol grip on nothing. Both fixed. He now holds the pistol in both hands on the menu, and waits a few seconds before the call.
  - During the call his left hand was not closed on the radio, and at his ear the radio floated above it. He has a new hand shaped to the case (`radioShape` in gun.js). The free arm hangs at his side while he listens.
- Tested: range 43 (plain, --uniform, --drills, --radio), ambush 43 (plain, --kit), base 43 and menu-check pass. Range and Ambush load in Chrome without page errors. Looked at the Medic in the live menu scene through the call, and in aim, idle, walk and reload from three sides.
- Good to know: the Engineer shares `fieldHandset` and keeps his old hands and timing. His radio now stays in its holder when he leans. The menu backdrop is tools/convoy.js, which poses the squad itself, so a change to a pose in game.js or gun.js needs a look there too.

### 2026-12-30 06:46 -08:00 | Claude | 0.98.22: easier camera twist on phones
- Files: touch.js, menu.js, README.md, mission.html
- What and why: Matt had to twist two fingers a long way before the camera turned, and agreed to a smaller twist. The first turn now takes about 15 degrees instead of 26. It takes a little more when the fingers are close together, because close fingers wobble. Each further turn in the same gesture still takes 26, so one twist does not spin the view.
- Tested: in Chrome's phone simulation, twists from 10 to 70 degrees both close and wide, and pinches in and out with up to 12 degrees of drift, which did not turn the view. Full build with route scans, menu and quality checks. Not yet tried on the phone.
- Good to know: the `build=` number in menu.js had stayed at 09817 since 0.98.17. Both places now match the version.

### 2026-12-30 06:48 -08:00 | Claude | 0.98.21: units introduced on their first missions
- Files: scenes.js (new), ambush.js, ranch.js, base.js, locks.js, game.js, tools/scenes-test.js (new), tools/sim.cjs, tools/ambush.js, tools/mission-shell.html, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt asked for short Red Alert 2 style scenes. Ambush: nearing the Machine Gunner stops your units and shows him stopping a Blue push. Last Bus opens with a long shot by the Scout. Fort Switchback opens with a damaged Blue tank that misses, and an AT soldier who finishes it and stays. Twin Falls: the Behemoth starts at 80% HP with light smoke, and the Engineer repairs it with a line about the objective. Ambush also says "Press C to smoke Cigar and heal" and blinks the cigar button.
- Tested: 55 scripted runs over all maps, including `--scenes` on the four missions with and without --skip and --kids. Full build with route scans, and menu checks. Each scene looked at in Chrome with no page errors. An order given during a scene is ignored.
- Good to know: Matt wants the Scout and AT scenes easy to undo. Set `scout` or `bazooka` to false in `unitScenes` (scenes.js) and rebuild. Bullets now move in `stepShots` (game.js), taken out of `update` unchanged. Scripted runs leave the scenes out unless they have --scenes.

### 2026-12-30 06:21 -08:00 | Claude | 0.98.20: smooth camera on the Ambush hill
- Files: README.md, CHANGES.md, game.js, menu.js, mission.html
- What and why: Matt said the camera jitters when it moves up the hill. `camera()` put it at the exact height of the ground under it, so it rode every ledge and rut. It now follows one smooth ramp from z -30 to -60, whatever the ground does, so moving sideways never changes its height.
- Good to know: `focus.y` on Ambush is no longer the ground height on the slope. Use `heightAt` for that.

### 2026-12-30 06:40 -08:00 | Claude | 0.98.19: pelicans and crabs on Last Tide
- Files: shore.js (new), ranch.js, creek.js, game.js, interaction.js, port.js, harbor.js, tools/mission-shell.html, tools/sim.cjs, tools/harbor-test.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: Matt picked pelicans and crabs as flavor animals and asked for them fully animated, reacting to the world, and killable and explodable. Pelicans perch, preen, yawn, stretch, waddle, fly, dive for fish and swim. Crabs forage, walk sideways, raise their claws, and run for a burrow or over the quay. Gunfire, blasts and people nearby scare both. Bullets kill them, blasts tear them apart, and tanks crush crabs. Kids mode has no gore.
- Tested: `harbor 43 --shore` with and without --kids, plus the runs named in the thread. Looked at in Chrome.
- Good to know: README has a Shore life section. Seeded Last Tide battles can end differently than in 0.98.18, because splashes roll the shared dice: `harbor 67` now loses its Commander in the last wave. `blastAwebos` now ignores birds well above a blast.

### 2026-12-30 05:33 -08:00 | Claude | 0.98.18: no hitch on the first kill of each kind of soldier
- Files: README.md, CHANGES.md, effects.js, game.js, menu.js, mission.html
- What and why:
  - Matt asked for the hitch on later kills to go. The first death of each kind of soldier built a bareheaded body, a shut-eyes picture and a loose hand in the middle of the fight, and sent them to the graphics card. `rehearseDeaths` (game.js) now does that at load for every kind on the map. Phones skip it to save memory.
  - `breakApart` poses only the helmet when only the helmet comes off, and `poser` copies its matrices a cheaper way. Helmets, bodies and pieces come out the same.
- Good to know: a kind of soldier who is not on the map at load still builds his on his first death.

### 2026-12-30 05:35 -08:00 | Claude | 0.98.17: the Medic's own fingers on the pistol
- Files: README.md, CHANGES.md, gun.js, menu.js, mission.html
- What and why: Matt said the Medic's fingers had become far too long, and asked for his previous ones posed on the pistol. Every finger and thumb now has the length and thickness of the ones he was sculpted with. The grip is the same as Matt described: web under the tang, thumb below the slide, first finger on the trigger, three round the front, and the left hand cupped over them.
- Tested: rendered idle, aiming, walking, reloading, healing, calling on the radio, throwing and with an empty hand, from several sides. `range 43`, `ambush 43` with and without --kit, `base 43` and the menu checks exit 0. Test Range, Ambush and Last Tide load in Chrome with no page errors.
- Good to know: `handBones` in gun.js holds the finger sizes in millimeters. `handBone` lays one along a path and stops at its real length, so a longer path cannot stretch it.

### 2026-12-30 05:04 -08:00 | Claude | 0.98.16: missions that could get stuck
- Files: ambush.js, harbor.js, menu.js, README.md, CHANGES.md, mission.html, splash.html
- What and why: two missions could get stuck. (1) The Ambush opening could hang with one SSF rifleman left, always in god mode, because the squad held fire on him while anyone in the convoy lived. After 8 seconds they may now shoot him, and convoy survivors join the player. (2) On Last Tide a rifleman could end up inside a tank wreck, where nobody could hit him, so the last wave never ended. Tanks now stop 5 m short of where the riflemen go.
- Tested: full build with route scans and menu checks. `ambush 43`, `ambush 43 --intro 60`, `ambush 43 --intro 60 --god` (opening ends at 9.37 s), `harbor 43` and `harbor 67` all exit 0. Not looked at in a browser in this round.
- Good to know: to undo, revert this commit and rebuild. The coordinator chose this while Matt was away; Matt has not confirmed it.

### 2026-12-30 04:57 -08:00 | Claude | Scripted mission tests repaired (0.98.15, no new version)
- Files: README.md, CHANGES.md, tools/sim.cjs, ambush.js, combat.js, corners.js, field.js, tactics.js, range.js, road-scan.js, locks-test.js, harbor-test.js, ranch-test.js, pens-test.js and reaction-test.js in tools
- What and why: Matt asked for the failing scripts to be brought up to date. Most of them assumed older sight ranges, map positions or squad sizes. `sim.cjs` now seeds `Math.random` too, so a run repeats exactly. On the long missions the Commander walks behind the men and they stop for the medic. No game file changed.
- Tested: 192 cases on every map and flag, all passed. 60 more battles: Twin Falls 10 of 10, Ambush 10 of 10, Last Bus 8 of 8, Last Tide 29 of 32. The same old Twin Falls script lost 13 of 36 battles on 0.98.13 and 14 of 36 on 0.98.14, so the order cues did not make it harder.
- Good to know: two game bugs are open and wait for Matt. (1) `ambush 43 --intro 60 --god` (new) fails, because Ambush's opening can hang with one SSF rifleman left. In mission.html in Chrome, stepped by script, that happened in 15 of 48 tries, and 10 of 10 with god mode. (2) `harbor 67` fails: in the last wave of Last Tide a rifleman can end up inside a tank wreck at (-2.6,-79.6), where nobody can hit him, so the wave never ends. A grenade on the wreck clears it. `harbor 71` and `harbor 72` are ordinary losses. Both fixed in 0.98.16.

### 2026-12-30 02:40 -08:00 | Claude | 0.98.15: the SSF go after the cattle
- Files: README.md, CHANGES.md, ranch.js, game.js, reactions.js, menu.js, tools/ranch-test.js, mission.html
- What and why: Matt asked for enemies to turn on the cows when they have been in contact and then see no player units for some time. On Last Bus an SSF soldier who sees nobody for 8 seconds shoots at a cow in range, and drops it when he sees a soldier or is hit. Cows have 360 HP instead of 100. A blast still does the same share of damage. A warning, a line from the squad and a marker say which cow is under fire. When the second group comes from the west, one man cuts across the pasture, so he meets the cattle before he can see the bus.
- Tested: `ranch 43 --cattle` (new): no attack without contact, two men with nobody near need 9.5 s to drop a cow, and they turn on a soldier who shows up. `ranch 43 --rustlers` (new) plays the bus hold with the western group: a cow is hit 9.5 s in and is at half health when the bus leaves. Seven other ranch, range and mission cases, full build with route scans, menu checks and Chrome with no page errors. `ranch 43 --fog` and `range 43 --reactions` stop at the same place as before.
- Good to know: `rustle` in ranch.js decides it, with `grudge` for the wait and `beef` for the HP. Aiming at a cow uses `u.forced`, and reactions.js skips the contact plans meanwhile, or he would take cover from it. In Kid's Mode the SSF leave the cattle alone.

### 2026-12-30 02:05 -08:00 | Claude | 0.98.14: door buttons and order cues
- Files: README.md, CHANGES.md, cues.js (new), game.js, interaction.js, missions.js, radar.js, locks.js, airfield.js, harbor.js, ranch.js, rail.js, base.js, falls.js, touch.js, menu.js, tools/mission-shell.html, tools/sim.cjs, tools/cues-test.js (new), tools/porch-test.js, tools/radar-test.js, tools/locks-test.js, mission.html, splash.html
- What and why: Matt wants units, not the player, to work the world, and wants to see when an order does something. A soldier now walks up and presses the garage button on Porch Lights and the hangar button on Dead Air. Pointing at an objective or object shows a green ring where he will stand and what the order does, or who is needed. The order then sends the nearest selected soldier who can do it to that spot instead of into cover beside it. The Commander goes last.
- Tested: `--cues` (new) carries out every task it can reach on all ten maps. Full build with route scans, menu checks, `porch 43 --garage`, `radar 43 --hangar` and about 20 other scripted cases. Looked at in Chrome on Twin Falls, Porch Lights, Dead Air and Last Flight Out, with Kid's Mode, left-click orders and phone-sized labels. Not tried on a real phone. `ranch 43`, `rail 43` and `range 43 --lessons` stop at the same place as on plain 0.98.13.
- Good to know: `locks 43` and `harbor 43` depend on timing. With small shifts in when orders are given, `locks` lost the Commander in 8 of 14 runs on plain 0.98.13 and in 11 of 14 now, so `locks-test.js` waits 0.4 s longer at the start. `harbor 43` now ends "Harbor incomplete" and passes with seeds 44 and 45; 0.98.13 fails 44 and 46.

### 2026-12-30 01:39 -08:00 | Claude | 0.98.13: squad-up prototype in the Test Range
- Files: README.md, CHANGES.md, squads.js (new), pens.js, ambush.js, game.js, menu.js, touch.js, tools/mission-shell.html, tools/sim.cjs, tools/pens-test.js, mission.html, splash.html
- What and why: Matt asked for a Test Range area where a group is selected and moved as one unit and can be configured. U ties units into a squad and Y picks wedge, line or column. Keep together and Squad watch are per squad. Four new pens teach it: Squad up, Squad shapes, Squad settings and Two squads. The Control pens button switches the panel between the older drills and the pens, and the panel may be taller, because its last row was cut off at 960 by 600.
- Tested: `range 43 --lessons --squads` and `--controls` (new), 8 other scripted cases on the range, Dry Creekbed, Ambush and the base, menu and quality checks, and the full build with route scans. In Chrome a script with a real mouse and keyboard that only follows the arrows finished all four pens with no page errors. On a phone-sized screen, tapping and double-tapping were checked, not the whole lessons.
- Good to know: `canSquadUp` in squads.js keeps this in the Test Range. `u.squadUp` is the squad; `u.squad` is still Ambush's own number. Overview, the minimap and the zoom limit cover the new row.

### 2026-12-30 00:59 -08:00 | Claude | 0.98.12: short hair for the soldiers
- Files: README.md, CHANGES.md, effects.js, gun.js, menu.js, mission.html
- What and why: Matt said the soldiers' hair looked like plastic. The smooth swoop is now a short, choppy cut with a rough, dull surface. Under the Engineer's cap only the sides and back are drawn, so no hair pokes through the front. Matt approved the cut. The Commander's hair and the Medic's and Demolitions Expert's faces are unchanged, as Matt asked.
- Tested: all soldiers rendered from mission.html in Chrome from four sides with helmets off, and the Engineer and Commander in their hats. `range 43`, `ambush 43`, base and menu checks. The Test Range and Ambush load with no page errors.
- Good to know: `crewCut(rifle,capped)` in effects.js builds all of it. Use `capped` for anyone wearing a soft cap.

### 2026-12-30 00:53 -08:00 | Claude | 0.98.11: squad control pens in the Test Range
- Files: README.md, CHANGES.md, pens.js (new), ambush.js, bounds.js, game.js, menu.js, touch.js, training.js, tools/mission-shell.html, tools/sim.cjs, tools/pens-test.js (new), mission.html, splash.html
- What and why: Matt wanted a row of pens that teaches the newer controls. Seven new ones on the south side: Tab + camera, Group cover, Line up, Spread out, Hold fire, Auto watch and Order queue. Each goes step by step with an arrow and has its own finish. Overview now shows both rows.
- Tested: `range 43 --lessons` (new) plays every pen four times. In Chrome with a real mouse and keyboard, a script that only follows the arrows finished all seven with no page errors. Full build with route scans, menu and quality checks, `range 43` with `--drills`, `--tutorial` and others, `dry 43 --squad` and `--queue`. `range 43 --climb` stops at "clamber", as on plain 0.98.10. On a phone-sized screen the layout and wording were checked, not played through.
- Good to know: a pen is a drill with `steps`, explained at the top of pens.js. Drills 0 to 9 keep their numbers. `rangeSouth` in game.js is the range's south edge, and the row at z 56 is free for squad-up. `camera()` stands farther back when zoomed far out, because `point()` returned null at the bottom of the screen and stopped the frame. Phones have no Tab + camera or Line up pen.

### 2026-12-30 00:27 -08:00 | Claude | 0.98.10: the relay fuse on phones
- Files: creek.js, game.js, touch.js, menu.js, README.md, mission.html
- What and why: on Matt's phone the fuse carrier stood in the ring on Dry Creekbed and nothing happened. The likely cause is an enemy behind the mast: anyone within 4 m stops the repair, and the squad in front cannot see or shoot them. The carrier now says so, the relay pin reads CONTESTED, and phones show the reason without the mission panel being opened. An order into the ring sends the carrier to the panel itself, even in a group order. On phones, a tap in a crowded ring is an order while the carrier is selected, and the carrier's button reads "Fuse" instead of "use".
- Tested: full build with route scans, menu and quality checks, dry 43 to 45, range 43 with tutorial and queue, dry 43 with squad. In Chrome's phone simulation, upright and sideways, and with a mouse on Dry Creekbed: every point tried inside the ring starts the repair with the whole squad selected, and a hidden enemy shows the warning. `combat 43` and `range 43 --reactions` stop at the same place as in 0.98.9. Not yet tried on the phone.
- Good to know: `relayOrder` in creek.js only applies while the relay is clear, so orders near it during a fight still use cover.

### 2026-12-30 00:10 -08:00 | Claude | 0.98.9: the bus just needs fuel
- Files: README.md, CHANGES.md, ranch.js, menu.js, mission.html
- What and why: Matt pointed out that the SSF emptying the bus driver's tank made no sense. The driver now just says he needs fuel, and the briefing and README agree.
- Tested: full build with route scans, menu checks, and Copper Ranch in Chrome with the new line on screen, no page errors.
- Good to know: text only. `build=` in menu.js was still 0986 and is now 0989, so browsers fetch the new version. The objectives and timing are the same.

### 2026-12-30 00:05 -08:00 | Claude | 0.98.8: collars light up with the soldier
- Files: README.md, CHANGES.md, interaction.js, menu.js, mission.html
- What and why: Matt saw one side of the collar stay dark when healing. The heal and target colors only covered front faces, and collars are drawn from both sides. The color now follows each part's own material, which also fixes the Commander's chest strap and hair and the sleeves, trousers and plates of the bomb suit.
- Tested: all seven soldiers on both sides rendered from mission.html in Chrome, front and back, healing and targeted. `range 43`, `ambush 43`, base and menu checks. Ambush and Last Tide load with no page errors.
- Good to know: `openWash` and `openSkinWash` in interaction.js are the two-sided colors. New gear needs nothing extra.

### 2026-12-29 23:45 -08:00 | Claude | 0.98.7: Behemoth smoke launchers
- Files: README.md, CHANGES.md, behemoth.js, effects.js, game.js, interaction.js, menu.js, reactions.js, settings.js, touch.js, vision.js, tools/range.js, mission.html
- What and why: Matt asked for the turret canisters to launch smoke. K or the Smoke button lays a half circle 7.5 m ahead of the turret for 15 seconds, on a 60 second cooldown per tank. It blocks sight and aimed fire both ways. Only the player's Behemoths use it, and it is off in the tutorial.
- Tested: `range 43 --smoke` (new, also with `--kids`), full build with route scans, menu checks, 19 other scripted cases, and Chrome: Ambush under fire with both Behemoth models, Test Range in Kid's Mode and on a phone-sized touch screen, no page errors. `combat 43`, `combat 43 --noise`, `range 43 --reactions`, `ranch 43` and `tactics 43` stop at the same checks on plain 0.98.6.
- Good to know: use `sightline(a, b, r)` (vision.js) for anything about seeing or aiming. Plain `clear(..., true)` ignores smoke and is right for blasts, throws and reach. `smokeWait` and `smokeTime` in behemoth.js set the times.

### 2026-12-29 23:50 -08:00 | Claude | 0.98.6: cracked craters
- Files: README.md, CHANGES.md, effects.js, menu.js, mission.html
- What and why: Matt found the craters too simple and sent a picture. Each blast now leaves a torn black middle with broken crust in it, soft soot streaks, forking cracks and scattered flakes. The ground itself stays flat.
- Tested: full build with route scans, menu checks, `range 43`, `combat 43 --wreck`, `radar 43 --crush`, `harbor 43 --vehicles`, and Dead Air, Ambush, Copper Ranch, Twin Falls and Last Tide in Chrome, with a phone-sized screen and Kid's Mode, no page errors.
- Good to know: `craterPicture` in effects.js paints two marks side by side in one picture, and each mark on the map uses one of them (`pick`), turned at random. Still one draw call, 70 marks at most, 28 on phones. A mark shrinks on uneven ground until it lies flat.

### 2026-12-29 23:25 -08:00 | Claude | 0.98.5: Behemoth sits on the hills, old tracks on the new model
- Files: README.md, CHANGES.md, behemoth.js, menu.js, settings.js, mission.html
- What and why:
  - The hull took its height from one spot and its tilt from four, so the ledges between them cut through it. `restHull` in behemoth.js now rests it on 55 spots under the tracks and belly, with the ones that stick up counting most. On the Ambush roads the ground cut 0.73 m into the old model, 0.85 m into the new one and 0.57 m at the original size. Now it is 0.16 m at most, about the depth of a track pressed into sand.
  - The new Behemoth model uses the older tank's track shoes, sized so each meets the next (`shape.shoe` in `kitTank`). `linkA` and `linkB` in models/behemoth-kit.js are no longer drawn.
  - Swapping the model or size keeps a wreck at the tilt and height where it burned (`refitTank`).
- Tested: both models on the Ambush roads in Chrome, a wreck on the hill, Twin Falls, Dead Air and Last Tide loaded with the new model and no page errors, 14 scripted tank and mission cases, and menu checks. `ambush 43 --systems` stops at "other infantry use bags", as on plain 0.98.4. Of Ambush seeds 44, 45, 50 and 51, one is lost with and without this change. The route scans were not run again, since nothing about movement changed.
- Good to know: only how the tank is drawn changed. Routes, clearance and speed are the same. Low spots under the tracks show daylight on the roughest ledges, since the hull is stiff.

### 2026-12-29 22:57 -08:00 | Claude | 0.98.4: first-shot stutter fixed, fog back to 0.97.5
- Files: README.md, CHANGES.md, base.js, effects.js, game.js, menu.js, quality.js, vision.js, mission.html
- What and why:
  - Matt saw a small stutter on the first muzzle flash. The flash was already loaded. The stall was the first bullets landing: `markHit` and `breakApart` posed every vertex of the body with three's slow `boneTransform`. They now use `poser` (effects.js), as does `guardFall`. Wounds land in the same places.
  - `primeEffects` rehearses a few hits at load, so the wound code is already quick when the first bullet lands.
  - Matt did not like the 0.97.6 fog, so all three of its changes are out. vision.js and base.js are the 0.97.5 files again. The Ambush cliff stutter fix stays.
- Good to know: use `poser(mesh)` to find where vertices of a posed soldier are. Update the world matrices first.

### 2026-12-29 22:55 -08:00 | Claude | 0.98.3: the Medic's hands on his pistol
- Files: README.md, CHANGES.md, campaign.js, game.js, gun.js, menu.js, quality.js, settings.js, tools/ambush.js, tools/range.js, mission.html
- What and why: Matt said the Medic's hand was mangled round the pistol and sent reference photos. He now has his own hands in place of the bent rifle hands. The right one has its web behind the grip, the thumb under the slide, the first finger on the trigger and three fingers round the grip. The left one cups over it with the thumb forward.
- Tested: `range 43`, `--uniform`, `--drills`, `--stains`, `--hits`, `--neighbors`, `ambush 43` and `--kit`, `combat 43 --wreck`, base and menu checks. Rendered idle, aiming, walking, reloading, healing, a radio call and a grenade throw.
- Good to know: `medicHands` in gun.js cuts the molded hands off his body and hangs rigid ones on the wrists. `u.hands()` picks which to show and runs for every unit in `renderView`. `pistolWrists` says where each wrist sits on the pistol, in thousandths; move the shapes in `gripShape` and `cupShape` along with it. Kid's Mode keeps the old hands.

### 2026-12-29 22:30 -08:00 | Claude | 0.98.2: stronger shotgun up close
- Files: README.md, CHANGES.md, gun.js, menu.js, tools/porch-test.js, mission.html
- What and why: Matt found the Engineer's shotgun slower to kill than the Medic's pistol at about 20 feet. `pelletDamage` now holds full damage to 5 metres (it used to start fading at 2) and is still spent by 11. Fire rate, pellets, spread and range are unchanged.
- Tested: 10 simulated trials per distance against 100 damage. At 6 metres the shotgun went from 4.7 to 0.9 seconds, against 2.05 for the pistol. At 7 it takes 1.7 seconds; at 8 it takes 4.4. `porch 43 --shotgun` and `--moving`, `range 43`, menu checks and the build's route checks.
- Good to know: Engineers on the other side use the same curve.

### 2026-12-29 22:35 -08:00 | Claude | 0.98.1: brown boots are back
- Files: README.md, CHANGES.md, campaign.js, game.js, menu.js, mission.html
- What and why: Matt asked for a mix of boots. The Engineer and the Demolitions Expert (AT) keep black boots. Every other soldier, on both sides, has the original brown leather with a black outsole (`blackBoots` in campaign.js takes `sole`).
- Tested: `range 43`, `--uniform`, `--neighbors`, `ambush 43` and `--kit`, base, and menu checks. All seven soldiers rendered from mission.html in Chrome with no page errors.
- Good to know: civilians and sailors have their own boots in people.js and don't change here.

### 2026-12-29 22:25 -08:00 | Claude | 0.98.0: squad controls from Chuck's feedback
- Files: README.md, CHANGES.md, game.js, queue.js, settings.js, menu.js, tools/sim.cjs, tools/squad-test.js, mission.html
- What and why:
  - Cover orders keep the whole group on one side of the wall (`coverSide`, `coverSpares`). A group's own soldiers no longer block places at the wall they are about to leave. Ground moves next to a wall keep everyone on that side too.
  - Middle mouse button held pans. Right button held draws a formation line (`lineUp`). With a group selected, a right-click on ground or cover now acts on release. Attack clicks still act on press.
  - Return fire only (H, `u.passive`) and Auto Overwatch (`autoWatch`, `resting`). Both start off.
  - Weapon range line under Cheats and debug, off. It, the grenade range and queued throws share `rangeRings`.
- Good to know: use `onWatch(u)` to ask if someone is on Overwatch by either route. `u.watch` is only the O button and scripts. A cover plan can hold `{spare:true,p}` entries, which have no wall.

### 2026-12-29 21:38 -08:00 | Claude | 0.97.6: fog of war redraws less often and fades
- Files: README.md, CHANGES.md, base.js, menu.js, quality.js, vision.js, mission.html
- What and why:
  - The fog redraws at most 5 times a second (was about 8) and fades from the last picture to the new one, so it looks smoother. Two fog maps take turns (`sightPast`, `sightMap`, `sightFade`).
  - The whole team's view is filled as one shape, so the soft edge is worked out once and not once per soldier.
  - Sight lines on Ambush check the cliff only where they cross the slope. Same picture. It saves almost nothing on top of the 0.97.5 height table.
- Good to know: fog is only drawn. Who can see whom is still `canSee`, on every update, and is unchanged. Change the speed with `pace` in `installVision`.

### 2026-12-29 20:15 -08:00 | Claude | 0.97.5: smoother frames, Ambush cliff stutter fixed
- Files: README.md, CHANGES.md, ambush.js, game.js, gun.js, menu.js, vision.js, mission.html
- What and why:
  - Fog of war (vision.js): the redraw read the cliff's height over 100,000 times, 8 times a second. It now reads a table made at load (`cliffTable`), keeps each soldier's outline until they move, and spreads the work over frames.
  - Outlines behind cover: soldiers and tanks mark their own pixels as they draw, so the separate marking pass is gone. The mark is set per object, because scenery shares some of the paint.
  - Small rigid gear (magazine, medic's radio and sleeve, Mr. Bell's face and hands) is joined with `weld`. Straps and catches cast no shadow of their own.
  - Falling soldiers (`guardFall`) check every third vertex, once for all walls. The snake's search for a trail skips distant pairs first.
  - `primeEffects` also draws the hidden units and snakes once at load, so meeting them does not compile or upload anything.
- Tested: the scripted Ambush, range, combat, motion, base, porch and airfield runs pass. `ambush 43 --debug`, harbor, locks, radar, rail and ranch at seed 43 stop at the same checks as 0.97.4. Every map loaded in Chrome with no page errors. Pictures of the climb match 0.97.4. The route scans were not run, since no map or movement code changed.

### 2026-12-29 17:05 -08:00 | Claude | 0.97.4: bigger Behemoth, new model behind a cheat
- Files: README.md, CHANGES.md, ambush.js, behemoth.js, bounds.js, campaign.js, editor.js, effects.js, game.js, harbor.js, menu.js, models/behemoth-kit.js (new), ranch.js, settings.js, training.js, vision.js, tools/ambush.js, tools/mission-shell.html, tools/paths.js, tools/radar-test.js, tools/range.js, tools/sim.cjs, splash.html, mission.html
- What and why:
  - Every Behemoth is 25% bigger. `tankGrowth` at the top of behemoth.js sets it, and 1 brings the original back. Clearance (`girth`, `ours`, `tankSized`), spacing, escorts, crushing, armor and shot heights go through `tk`, `tkSide` and `tkEnd`. Health, damage and speed are the same.
  - Two cheats in Settings: New Behemoth model (the lighter level 3 tank with turning wheels and links, `kitTank` in behemoth.js) and Original Behemoth size. Both are off by default and switch tanks where they stand (`refitTank` in settings.js).
  - Ambush: the east road up the cliff is 0.85 m wider on each side at its narrowest, so the bigger hull fits (`tkRoom`).
  - Soldiers forming up behind their own tank shoot over its deck. Only the turret blocks them.
- Tested: route scans on all ten maps (0 failed), menu checks, 25 scripted tank cases, both models, wrecks and Kid's Mode in Chrome, and Ambush, Last Tide, Fort Switchback, Twin Falls, Dead Air and Last Flight Out loaded with the new model and no page errors.
- Good to know: with `tankGrowth=1` the 25 cases all pass. At 1.25, `ambush 43` ends with the Commander dead, because the tank parks 4 m short of where it used to and a rocket reaches them. Ambush seed 48 can go either way. The scripted Last Tide run was lost 6 times in 16 with the bigger tank and 2 in 16 with the original. The new model's hull is 11% longer than the old one at the same width, and both use the same clearance.

### 2026-12-29 15:50 -08:00 | Claude | 0.97.3: new soldier models
- Files: README.md, CHANGES.md, ambush.js, campaign.js, effects.js, game.js, gun.js, menu.js, suit.js, tools/range.js, mission.html
- What and why:
  - Gunner, Medic, Scout, Engineer, Commander and Demolitions Specialist now use the Rifleman's body, hands, shoulder plates and straps (`bodyRoles` in game.js, `fitRole` and `rolePaint` in campaign.js), from Matt's review pages.
  - Scout, Commander, Engineer and Demolitions Specialist keep their original faces on it (`oldHeads`, `graftHead`), with the Rifleman's ears.
  - One modelled collar on every soldier, with an open neck painted under it (`openThroat`). The painted round neckline is gone.
  - Near-black boots on every soldier (`blackBoots`).
  - Trigger fingers, the Gunner's belts, the Scout's hat and feather, the Medic's glasses and shorter helmet, the Engineer's patrol cap (`softHat`) and the Demolitions Specialist's front grip (`bazookaPose`) are new.
- Tested: `range 43`, `--uniform` with and without `--kids`, `--drills`, `--stains`, `--hits`, `--neighbors`, `ambush 43` and `--kit`, `combat 43 --wreck` and `--push`, `motion`, base, porch, locks, airfield, radar and harbor, and menu checks. All ten maps and the range loaded in Chrome with no page errors. mission.html was made by applying the same edits to the 0.97.2 page. The route scans were not run again, since no map or movement code changed.
- Good to know: tools/range.js allows the Rifleman 16% over the old triangle budget instead of 15%, for the folded collar. The civilians and sailors in people.js are not part of this. `combat 43`, `ranch 43`, `rail 43` and `field` stop at the same checks as plain 0.97.2.

### 2026-12-29 15:50 -08:00 | Claude | 0.97.2: open Ambush forest, a soldier works the ranch gate
- Files: README.md, CHANGES.md, ambush.js, arcade.js, debris.js, game.js, interaction.js, menu.js, ranch.js, scenery.js, tools/harbor-test.js, tools/ranch-test.js, mission.html
- What and why:
  - Ambush forest: 264 trees in place of 605, with 3 m between trunks beside the road and 4.3 m elsewhere. The largest are old growth, 13 to 20 m (43 to 66 ft), a new `giant` shape in scenery.js with a bare lower trunk and a narrow crown. None stands where its crown would hang in front of a squad's camp. The forest has its own random numbers, so other planting can change without moving it.
  - Copper Ranch: right-clicking the pen gate sends the nearest soldier to the latch, and the gate moves once they are there. Another order calls it off.
  - Vehicles: trucks, buses and forklifts are modelled along the other axis from cars, so their pieces, scorch and fire lay across them. `quarterTurn(b)` lines all of it up with the vehicle.
  - `handyman(spots, yaw, hold, act)` in interaction.js does this for anything a soldier should work. The arcade cabinet uses it too.
- Tested: full build with route scans, the Ambush and Copper Ranch scripts, the arcade with real clicks, and Ambush, Copper Ranch and Dead Air in Chrome with no page errors.

### 2026-12-29 15:22 -08:00 | Claude | 0.97.1: Matt's notes on 0.97.0
- Files: README.md, CHANGES.md, airfield.js, ambush.js, arcade.js, behemoth.js, campaign.js, effects.js, falls.js, game.js, harbor.js, interaction.js, locks.js, menu.js, radar.js, ranch.js, settings.js, tools/ambush.js, tools/harbor-test.js, mission.html
- What and why:
  - Ambush: the four ways up the cliff are back as they were in 0.95.1. The switchback road and goat track from 0.96.0 are gone, with the code only they used. Everything else added since stays.
  - Tab and Shift + Tab: a unit inside the middle half of the screen leaves the camera alone. Otherwise the view slides just far enough to bring them into it (`bringNear` and `centerZone` in game.js).
  - The settings toggle reads Left-click orders (Classic RTS).
  - Sniper: `scoutLane` treated chain-link as solid, so a Scout with a sight line through wire stood there. It now lets shots through like every other check. Any soldier or tank ordered to shoot who cannot fire for 0.9 s walks to the nearest clear spot, or says there is none.
  - Chain-link: a grenade, AT rocket or tank shell throws out one section (`blastFence`, `blowPanel` in airfield.js). Ctrl + click aims AT and tanks at a fence.
  - Scorch marks and painted craters under grenades, rockets and shells (`markBlast` in effects.js). One instanced mesh, 70 marks, 28 on phones, oldest replaced. None in kids mode or on water.
  - Dead Air arcade: "Click to play" needs a soldier in sight of the cabinet. A click sends the nearest one to it and the game opens once they are there. Another order calls it off. The Test Range cabinet still opens at once.
  - Dead Air barracks: both doorways are 1.24 m, a touch over the doors next door.
  - Player tanks go around a whole run of sandbags while a squadmate has cover there, or stop short. `girth(u)` gives a player hull 1.17 and an enemy hull 1.18, and that marks whose search it is.
  - Vehicles: the first AT rocket leaves only the burning hull, with no doors, wheels or panels thrown beside it. The second leaves only the pieces. A blast that finishes a vehicle outright skips the burnt stage. The damage needed is unchanged.
- Tested: full build with route scans (0 failed on ten maps), menu checks, the scripted tests for every map, `harbor 43 --vehicles` (34 vehicles in 39 blast orders each), sandbag detours on Dead Air and Fort Switchback, Tab and arcade with real input, and all ten maps, the range, kids mode and a phone-sized screen in Chrome with no page errors.
- Good to know: Matt's rule from now on is that soldiers touch the world, not the player. The hangar door buttons are the exception. The Copper Ranch gate still breaks it.

### 2026-12-29 12:47 -08:00 | Claude | 0.97.0: Matt's 12/29 playtest
- Files: README.md, CHANGES.md, airfield.js, ambush.js, animals.js, arcade.js, base.js, behemoth.js, editor.js, game.js, harbor.js, index.html, interaction.js, locks.js, menu.js, missions.js, people.js, port.js, radar.js, ranch.js, scenery.js, settings.js, touch.js, tools/ambush.js, tools/harbor-test.js, tools/radar-test.js, tools/range.js, mission.html
- What and why: Matt's notes from the 0.96 playthrough, one map at a time.
  - General: no text cursor on the opening slides. "Enemy spotted!" on every map. Settings has Left-click orders: left click selects, then moves or attacks, and right click clears the selection. Tab and Shift + Tab step through the squad.
  - Tanks: they drive over sandbags, fences and opposing infantry. Small fences go down at once; tall ones slow the tank and lift its nose. Chain-link leans, falls, and leaves the panels beside it bent. Soldiers of the tank's own side step out of the way.
  - Ambush: no tangerine line. A longer, thinner trail that starts before the western squad. Mr. Bell comes out from half again as far away.
  - Copper Ranch: crop circle in the far northeast corner of its field. Dead Freight: gravel no longer climbs the sides of the cutting.
  - Fort Switchback: the convoy shot has a clear view. The Sasquatch turns faster with fewer steps and walks off sooner.
  - Porch Lights: the wounded VIP is carried from the clinic to the ambulance and driven off.
  - Last Flight Out: a burned or stripped vehicle's old model leaves the scene, so it cannot come back over its rubble.
  - Dead Air: larger, fenced quarters to the west with three gates, a barracks to walk into with the arcade cabinet, 1, 2 or 3 more enemies, normal doorways on the radar control rooms, moving windsocks, smokers who bend the elbow, no car in the hangar wall, and a line for whoever finds the saucer.
  - Last Tide: shells burst on a storage tank's wall and its lid lands without bouncing. Port Security is larger, with an interior and one real door that the finder knocks on. No crate there. One horn fewer at the end. The ships carry sailors in six outfits.
  - Ground: overhead pictures of every map. Walks, slabs and gravel no longer run over roads on Last Tide, Dead Air, Last Flight Out and Twin Falls, and the corners meet on Porch Lights.
- Tested: full build with route scans (0 failed on ten maps), menu checks, the scripted tests for every map, a new `radar 43 --crush` test, left-click orders and Tab with real clicks and keys, and all ten maps, the range and Last Tide with kids mode running 20 seconds in Chrome with no page errors.
- Good to know: the doubled truck on Last Flight Out never appeared in 120 scripted blasts, so the fix removes the likely cause. `ranch 43`, `ranch 43 --lane` and `field 43 --barrels` or `--den` stop at the same checks as 0.96.0. `harbor 43 --west` can lose its Commander; seeds 44 and 45 pass. sailor(x,z,i) in people.js makes any of the six sailors.

### 2026-12-29 11:20 -08:00 | Claude | 0.96.4: Rifleman sleeve clipping
- Files: README.md, CHANGES.md, menu.js, tools/rifleman.py, models/rifleman.glb, models/Rifleman.blend, models/embedded.js, mission.html
- What and why: Matt approved the last Rifleman change. The sleeve's hem rises over the inside of the elbow so the bent forearm no longer cuts a jagged edge through it.
- Tested: `range 43 --uniform` with and without `--kids` pass, `dry 43` and `combat 43` give the same output as 0.96.3, menu checks, and the Test Range, Ambush and Fort Switchback pages loaded in Chrome with no page errors. mission.html was made by replacing only models/embedded.js inside the 0.96.3 page. The route scans were not run again, since no map or movement code changed.
- Good to know: this finishes the Rifleman. The same body for the Gunner, Medic, Scout, Engineer and Commander is waiting for Matt to approve pictures and is not in the game.

### 2026-12-29 10:07 -08:00 | Claude | 0.96.3: lighter graphics on phones
- Files: graphics-guard.js, quality.js, menu.js, README.md, tools/mission-shell.html, mission.html, splash.html
- What and why: 0.94.1 did not fix Matt's phone. Dry Creekbed stops, Twin Falls loaded once, and later maps were refused 3D. A phone check that waits for the graphics chip after every part and frame got through Dry Creekbed on the same phone. Phones now do the same while loading and playing, send large pictures at half size and keep painted pictures out of graphics memory. A closed map clears its pictures. The No 3D graphics screen now shows the browser's own reason.
- Tested: full build with route scans (0 failed on ten maps), menu and quality checks. In Chrome's phone simulation, all ten maps, the range and the tutorial ran one after another, upright and sideways, with no page errors; Dry Creekbed, Twin Falls, Ambush, Fort Switchback and the range again after merging with 0.96.2. Graphics memory per map fell from about 270 MB to about 120 MB. Recovery still works when the view is dropped. Desktop does not use any of it. Not yet confirmed on the phone.
- Good to know: Dry Creekbed uses no shader, picture format or graphics command that Twin Falls or the range does not. On Android with this chip, Chrome restarts its whole graphics process after one loss, and blocks the page for 2 minutes after two.

### 2026-12-29 10:05 -08:00 | Claude | 0.96.2: Rifleman boots
- Files: README.md, CHANGES.md, menu.js, tools/rifleman.py, tools/hand_shape.py, models/rifleman.glb, models/field.png, models/Rifleman.blend, models/embedded.js, mission.html
- What and why: Matt approved the Rifleman's new boots: flared cuff, rounder toe over a brown welt, and a black sole whose ridges are cut from the boot's own outline. Other roles are unchanged. A new arm and sleeve shape is still being worked on and is not in the game.
- Tested: `range 43 --uniform` with and without `--kids`, `dry 43` gives the same result and `combat 43` stops at the same check as 0.96.1, menu checks, close-ups of boots and hands, and Test Range and Fort Switchback loaded in Chrome with no page errors. mission.html was made by replacing only models/embedded.js inside the 0.96.1 page. The route scans were not run again, since no map or movement code changed.
- Good to know: hand_shape.py no longer draws the hidden end caps inside the fingers, which keeps the Rifleman under the range test's 7,560 triangle limit. He has about 25 to spare.

### 2026-12-29 09:45 -08:00 | Claude | 0.96.1: Rifleman head and helmet
- Files: README.md, CHANGES.md, menu.js, effects.js, game.js, tools/rifleman.py, tools/face_paint.py (new), models/rifleman.glb, models/field.png, models/Rifleman.blend, models/embedded.js, mission.html
- What and why: Matt approved the new Rifleman head and helmet: a longer, narrower face with a stronger jaw, painted closer to the original art, and a lower flared steel helmet. The hair under a lost helmet and the closed eyes now fit this head. Other roles are unchanged. Slimmer sleeves and new boot soles are still being worked on and are not in the game.
- Tested: `range 43 --uniform` with and without `--kids`, `dry 43` and `combat 43` give the same exit as 0.96.0, menu checks, helmet knocked off, death and closed eyes in Chrome, and Test Range and Fort Switchback loaded with no page errors. mission.html was made by replacing only effects.js, game.js and models/embedded.js inside the 0.96.0 page. The route scans were not run again, since no map or movement code changed.
- Good to know: rifleman.py now also runs face_paint.py. The Rifleman's face has its own area on the lower half of field.png, so shared head edits skip him.

### 2026-12-29 01:56 -08:00 | Claude | 0.96.0: Matt's second Monday playtest
- Files: README.md, CHANGES.md, airfield.js, ambush.js, animals.js, arcade.js (new), base.js, campaign.js, creek.js, game.js, harbor.js, interaction.js, locks.js, menu.js, missions.js, radar.js, rail.js, ranch.js, reactions.js, scenery.js, soundrange.js, towers.js, training.js, tools/airfield-test.js, tools/ambush.js, tools/base-test.js, tools/combat.js, tools/mission-shell.html, tools/queue-test.js, tools/radar-test.js, tools/ranch-test.js, tools/range.js, tools/reaction-test.js, tools/sim.cjs, mission.html, splash.html
- What and why: Matt's notes from the 0.94.1 playthrough, one map at a time.
  - Enemy contact: a grenade or repeated near misses always put enemies in contact. They take cover, then form up, push, search, hold or fall back together, and one of them calls the plan. At most one man on Easy, two on Medium and five on Hard leave cover to come at the squad at once. Attack waves keep going for their target.
  - Tutorial: "range target" wording, every drill ends only when its enemies are dead, the player always picks the unit, and the last drill points at both the tank and the rifleman.
  - Dry Creekbed: no rattlesnake line. The squad is huddled and talking, without a map.
  - Ambush: two new ramps, a three-leg switchback road and a goat track, next to a straighter waterfall path. The fire watch tower has no name or sign.
  - Copper Ranch: short opening line, a larger wheat field in the northeast with the crop circle deeper inside, and a tree moved out of the stand. On all maps the hood and trunk of sedans, pickups and SUVs are half cover and the cabin is full cover.
  - Dead Freight: track beds are soft gravel painted like the roads, with coal dust that fades out.
  - Fort Switchback: Humvees are larger, on Dry Creekbed too. The Sasquatch shows only within 10 metres with a clear view, behind more trees.
  - Twin Falls: the dirt road ends at the west pump's concrete. The camera never leaves the player.
  - Porch Lights: a real sand pit, bench backs, shingles on the egg house, porch and breezeway, rounded sidewalk corners.
  - Last Flight Out: the blue sill under the door is gone. The pilot lowers himself into the seat and his hat stays under the glass.
  - Dead Air: the flyover is six metres higher. Hangar S-4 at the north end of the runway opens from a button on its far side and holds a half-covered saucer. It counts as the map's Easter egg.
  - Last Tide: no guards in the corners, and the last five come looking for the squad. The finale pans for 3.6 seconds, waits about three, then the ships come in at half the old speed with the recorded boat horn.
  - Tanks swing round before they drive off and ease in and out of a turn, instead of sliding sideways.
  - Roofs clear as soon as someone can see in through a door, stands beside the building, or spots an enemy inside.
  - Only the crop circle still has a spoken Easter egg hint.
  - Test Range: an arcade cabinet that plays a tiny Dry Creekbed, as a preview for a possible second Dead Air egg.
- Tested: full build with route scans (0 failed on ten maps), menu and quality checks, all ten maps loaded in Chrome with no page errors, `--reactions` on the campaign maps, tutorial and drill runs, and varied-roll walkthroughs. The 108 scripted tests fail only where 0.95.0 also fails, except rail 43, which loses the Commander on that one seed and passes on six varied rolls. ambush --reactions has no attack post to test and stops with an error. Dead Air won 10 of 14 varied rolls, against 10 of 12 on 0.95.0.
- Good to know: the camera's near plane is now 60 metres behind it, so tall buildings are no longer cut open in low shots. `rangeView` takes a duration. New enterable buildings should use `roofView`. Matt asked for the lack of risk to the cows on Copper Ranch to be noted, not fixed.

### 2026-12-29 00:58 -08:00 | Claude | 0.95.1: Rifleman straps, hands and forearms
- Files: gun.js, menu.js, README.md, tools/rifleman.py, tools/arm_paint.py (new), tools/hand_shape.py (new), models/rifleman.glb, models/field.png, models/Rifleman.blend, models/embedded.js, mission.html
- What and why: Matt approved new chest straps with square buckles, and new hands, wrists and forearms, for the Rifleman. Other roles are unchanged. The new head and helmet are still being worked on.
- Tested: `range 43 --uniform` with and without `--kids`, `dry 43` gives the same result as 0.95.0, menu checks, close-ups of standing, walking and aiming for red and blue, and Test Range and Fort Switchback loaded in Chrome with no page errors. mission.html was made by replacing only gun.js and models/embedded.js inside the 0.95.0 page. The route scans were not run again, since no map or movement code changed.
- Good to know: rifleman.py now runs arm_paint.py and hand_shape.py, so keep the three together. The range test caps an equipped Rifleman at 7,560 triangles.

### 2026-12-29 00:50 -08:00 | Claude | 0.95.0: missions start out of sight
- Files: README.md, airfield.js, game.js, harbor.js, locks.js, menu.js, radar.js, rail.js, ranch.js, vision.js, tools/airfield-test.js, tools/opening.js, tools/ranch-test.js, mission.html, splash.html
- What and why: Matt did not want the short-range start from 0.92.0. It is gone. Squads now start farther back, a few guards moved, and Last Flight Out begins at the southeast corner, so nobody is in sight or range at the start on any map except Ambush and Fort Switchback's first wave.
- Tested: full build with route scans (0 failed), `--opening` on eight maps on Medium and Hard, mission walkthroughs with varied rolls.
- Good to know: check a moved start or guard with `node tools/sim.cjs <map> 43 --opening`.

### 2026-12-29 00:45 -08:00 | Claude | 0.94.1: maps load on Matt's phone
- Files: graphics-guard.js (new), game.js, menu.js, README.md, tools/mission-shell.html, mission.html, splash.html
- What and why: on Matt's OnePlus, Dry Creekbed was blank and the next map stopped with "layout is not defined". The browser had dropped the 3D view, then refused it to the next map. Every map except the Test Range drew the whole map in one go for the mini-map, which sent all textures, shapes and shaders at once. Phones now do that in small steps. If the view drops anyway, the game pauses, rebuilds it and carries on. A mission hands its graphics back when it closes. The first error is now the one shown.
- Tested: full build with route scans (0 failed on ten maps), menu and quality checks, dry --queue. In Chrome's phone simulation, the web build ran all ten maps and the tutorial upright and sideways, one after another, with no page errors. The view was dropped on purpose on every map and while loading, and came back. The mini-map matches the old one. Not yet confirmed on the phone: the cause is inferred, not observed there.
- Good to know: desktop still prepares maps in one go. drawInSteps in graphics-guard.js can prepare anything else that is heavy. The web build's make.cjs must accept three location.reload( calls.

### 2026-12-28 20:50 -08:00 | Claude | 0.94.0: finger controls and a phone layout
- Files: touch.js (new), art/menu-phone.jpg (new), index.html, menu.js, ambush.js, queue.js, training.js, tools/mission-shell.html, README.md, mission.html, splash.html
- What and why: Matt asked for controls on iOS and Android with nothing extra on a laptop or desktop. touch.js turns fingers into the same orders the mouse gives. The phone layout and wording load only when onPhone is true. The first cover drill's arrow now points at the low wall, not at the gap between the walls, where clicking did not count as cover.
- Tested: full build with route scans (0 failed on ten maps), menu and quality checks. In Chrome's phone simulation: every gesture, the whole tutorial finished by finger, and the layout of all ten missions, the range and the tutorial (Base, Ambush, Harbor and Ranch again after merging with 0.93.0). With a mouse on Copper Ranch, the panels and their styles are identical to 0.93.0. Not yet tried on a real phone.
- Good to know: write instructions for the mouse as usual. The wording list in touch.js rewrites them on phones. A web build must also copy art/menu-phone.jpg.

### 2026-12-28 19:00 -08:00 | Claude | 0.93.0: Ultra Low graphics, and phone defaults
- Files: quality.js, vision.js, game.js, ranch.js, menu.js, README.md, tools/quality-test.cjs, mission.html, splash.html
- What and why: Matt asked for a level below Low, aimed at phones no weaker than a OnePlus 7T Pro 5G McLaren. It adds two controls, Grass and scrub, and Surface shine, and draws at half resolution on a computer. Phones start on Ultra Low at 100% of the layout size. Low and Medium also leave out tiny parts inside batches.
- Tested: full build with route scans (0 failed), menu and quality checks. All ten missions rendered at Ultra Low, Low, Medium and High with no page errors, and High still matches 0.92.0. A few pixels flicker between runs on Porch Lights and Fort Switchback, with or without this change. Scripted runs on the eight later maps. Not tried on a real phone.
- Good to know: levels are now 0 (Ultra Low) to 4 (Ultra) in quality= and setQuality. Saved settings are kept. onPhone in quality.js tells code whether the main pointer is a finger. Name a mesh Grass to have Ultra Low leave it out.

### 2026-12-28 18:50 -08:00 | Claude | 0.92.0: missions open quietly
- Files: README.md, airfield.js, game.js, menu.js, vision.js, tools/opening.js (new), tools/sim.cjs, mission.html, splash.html
- What and why: Matt found that the longer range started fights the moment a mission loaded. calmStart in vision.js keeps both sides to the plain firing distance until the first shot, the player's first attack order or grenade, or a soldier is 16 m from his start. Sight and range values are unchanged. The west patrol on Last Flight Out turns back 9 m sooner instead of walking into the squad.
- Tested: full build with route scans (0 failed), menu and quality checks, `--opening` on nine maps idle and on seven with a first move, walkthroughs of radar, airfield, rail and porch, ranch --alert, harbor --repair, base --armor, combat --wreck, dry --queue and the tutorial.
- Good to know: `node tools/sim.cjs <map> 43 --opening` fails if a fight starts within 20 seconds with no orders. Add `--walk x,z` for a first move or `--old` for the old ranges. Fort Switchback's first attack still arrives at about 20 seconds by design.

### 2026-12-28 18:48 -08:00 | Claude | 0.91.0: order queue and ability buttons bottom right
- Files: README.md, ambush.js, campaign.js, game.js, gun.js, interaction.js, menu.js, queue.js, training.js, tools/mission-shell.html, tools/queue-test.js, tools/sim.cjs, mission.html, splash.html
- What and why: Matt asked for abilities in the bottom right and a queue for orders. V records orders, Enter runs them all together, 10 m start limit, dropped past 30 m (queue.js). First training pen spells out move, attack and Shift. Destroying the bullseye now counts even if the Commander stopped short of the gold square.
- Tested: full build with route scans (0 failed on ten maps), menu and quality checks, dry --queue with two seeds, tutorial, range, and walkthroughs of dry, ambush, rail, base, porch, airfield and radar. Real clicks in Chrome on ranch and the first pen. Before the merge, ranch, locks and harbor walkthroughs with seed 43 lost exactly as 0.89.0 does.
- Good to know: chosen() returns the step's units while a queued step is handed out. takeControl() takes a soldier out of a running queue. Ability functions call planAbility or planToggle first.

### 2026-12-28 18:42 -08:00 | Claude | 0.90.0: graphics quality slider
- Files: quality.js (new), settings.js, menu.js, index.html, game.js, effects.js, README.md, tools/mission-shell.html, tools/sim.cjs, tools/menu-check.cjs, tools/quality-test.cjs (new), mission.html, splash.html
- What and why: Low, Medium, High and Ultra in both settings screens, with separate controls for resolution, shadows, edge smoothing, textures, smoke and debris, tiny props and a frame rate limit. Matt asked for it. High is the default and keeps the 0.89.0 look.
- Tested: full build with route scans (0 failed), menu check, quality check. All ten missions loaded in Chrome at every level with no page errors. High matched 0.89.0 pixel for pixel in 19 of 20 views (a zoomed-out Porch Lights view differed by 26 pixels, cause not traced). Scripted runs on the eight later maps ended as before. Not yet timed on a real graphics card.
- Good to know: quality.js must load before settings.js and game.js. Mission frames are drawn by renderView, which briefly leaves out tiny parts on Low and Medium. The old shadows setting still reads as Shadows off. An Ultra Low level is planned as a later version.

### 2026-12-28 17:25 -08:00 | Claude | 0.89.0: Matt's playthrough notes, general notes and maps 6 to 10
- Files: README.md, airfield.js, ambush.js, base.js, campaign.js, falls.js, game.js, harbor.js, interaction.js, locks.js, menu.js, missions.js, people.js, port.js, radar.js, rail.js, ranch.js, reactions.js, scenery.js, settings.js, tools/airfield-test.js, tools/check.js, tools/combat.js, tools/harbor-test.js, tools/locks-test.js, tools/porch-test.js, tools/ranch-test.js, tools/tactics.js, training.js, vision.js, mission.html, splash.html
- What and why: camera eases into a pan, sight +50% and weapon range +40% with a cheat to switch back (vision.js), no shadows inside the fog, grenades wreck vehicles, tutorial click arrows and fog over finished pens (training.js), and the extra enemy groups Matt picked. Twin Falls ridge, road, car park and fishing rod. Porch Lights streets, houses and power lines laid out again. Civilians broader, with the soldiers' stride. Last Flight Out rope ladder and landing gear. Dead Air crossings, mast and flyover. Last Tide port security walks out of its office, the guns stay raised, a shell hurts everyone in its circle, Engineers repair tanks, and the surf loop is gone. Soldiers walk to stations and cases (stepTo in missions.js).
- Tested: full build with route scans (0 failed on ten maps), menu check, 107 scripted runs. Failing before this work and still failing: range --specialists --climb --pen --balance --flash --sustained, ambush --objectives --exit --pickup, combat (plain), combat --noise, corners, field, tactics (plain), check (lost fight). The scripted squad also loses with seed 43 on ranch, locks, harbor and airfield --east. With other rolls it won 5 of 8, 6 of 8, 4 of 7 and 4 of 4.
- Good to know: the tutorial and Test Range keep the old distances. `node tools/sim.cjs harbor 43 --repair` checks tank repair, the shell circle and a grenade against a car. Use stepTo for any scripted walk so feet match the ground.

### 2026-12-28 16:25 -08:00 | Claude | 0.88.0: Matt's playthrough notes, tutorial and maps 1 to 5
- Files: README.md, ambush.js, animals.js, base.js, campaign.js, creek.js, game.js, gun.js, harbor.js, locks.js, menu.js, missions.js, motion.js, radar.js, rail.js, ranch.js, reactions.js, scenery.js, settings.js, tools/ambush.js, tools/check.js, tools/combat.js, tools/locks-test.js, tools/mission-shell.html, tools/rail-test.js, tools/ranch-test.js, tools/range.js, tools/reaction-test.js, tools/road-scan.js, tools/sim.cjs, tools/tactics.js, training.js, mission.html, splash.html
- What and why: enemies always react to being shot at (reactions.js), a difficulty slider, double-click select, slower Scout fire and a prone crawl, and a rewritten tutorial (training.js). New Dry Creekbed opening, natural Ambush trails, Last Bus steps and Scout targets, a larger Dead Freight yard with new buildings, and Fort Switchback drops, trucks and Sasquatch. Worlds keep running after a mission ends. Props moved off roads.
- Tested: full build with route scans (0 failed on ten maps), menu check, mission walkthroughs, tutorial, reactions, difficulty, range, combat and tactics. Failing before this work and still failing: range --specialists --climb --pen --balance --flash --sustained, ambush --objectives --exit --pickup --impact, combat (plain), combat --noise, corners, field, tactics (plain).
- Good to know: the scripted Dry Creekbed walkthrough (check 43) and ranch --hard lose the squad. Twin Falls is harder: its scripted crossing wins about 6 in 10 with different rolls, down from 17 of 18, and seed 43 loses. Dead Freight seed 43 also loses, though 5 of 6 other rolls win. It gets rebalanced with the next batch, which moves that map's road. tools/road-scan.js lists solids on roads. Bench tests in combat.js and tactics.js move the first soldier to the old start.

### 2026-12-28 13:39 -08:00 | Codex | Rifleman skull fit
- Files: tools/rifleman.py effects.js game.js models/Rifleman.blend models/field.png models/rifleman.glb models/embedded.js, mission.html, splash.html, review/skull*
- What and why: Restore original wide face per Matt, keep the revised shoulder overlap.
- Tested: Blender, embed and build (1482 routes), validate, range 43 --uniform with and without --kids, --moving-fire, --stains, motion, ambush kit and impact, ranch, rail, airfield and harbor passed. Checked both team colors, helmet removal and shoulder overlap in game.
- Good to know: Original wide face geometry and paint restored. Shoulder panels use the freed sleeve island. 5478 body triangles, 6766 equipped. No version or package. Matt requested handoff to Claude. No open Codex work.

### 2026-12-28 12:51 -08:00 | Codex | Stage 1 Rifleman
- Files: tools/rifleman.py effects.js game.js ambush.js gun.js tools/range.js tools/validate.cjs tools/sim.cjs tools/embed.cjs models/infantry.glb settings.js editor.js soundrange.js models/Rifleman.blend models/field.png models/rifleman.glb models/embedded.js, mission.html, splash.html, review/stage1*
- What and why: Rebuilt Rifleman face UVs, scalp, hair, shoulders, armor, cuffs, hands, straps, roll and boots for concept review. No version or release.
- Tested: Blender export, embed/build (1482 routes), validate, range 43, uniform both modes, moving-fire, stains both modes, drills, motion, ambush kit/impact, ranch, airfield, rail and harbor 43. Same-camera review in review/stage1-review.html. Slope contact failed once then passed twice. Stains also failed on HEAD when live fire wounded the control, so sample before crossfire.
- Good to know: Approval gate before Ranch 2. Body 5654 triangles, equipped 6942 vs 6574. models/infantry.glb preserves the previous base for all remaining roles until migration. Check civilian head/body balance, sole thickness, knee bend and idle motion in Stage 2.

### 2026-12-28 12:09 -08:00 | Codex | Civilian head planes and Neighbors
- Files: ambush.js, tools/range.js, people.js, mission.html, splash.html, review/kit88Skull* and review/kit88Blend* captures
- What and why: Fit the four civilian skulls to the new low-poly references and compare unpainted and dressed profiles. Also lighten skin and refine civilian hands. Also add labeled campaign civilians to Test Range.
- Tested: Rebuilt both pages, 1,482 routes clear. Checked 20 body/head combinations, ranch --stance, range --neighbors, Chrome front and side captures and all 17 label hit targets.
- Good to know: 1d19123 includes lower hats and a continuous bearded jaw. 9d4c327 places 15 human looks plus cow and dog in Neighbors. Click names for close-ups. Keep the roster in sync when adding civilian looks. No release.

### 2026-12-28 11:32 -08:00 | Codex | Civilian shoulders and neck
- Files: people.js, mission.html, splash.html, review/kit88Tailor* captures
- What and why: Reshape sleeve transitions, open shirt collars, match neck skin to portraits and refine head anatomy.
- Tested: Build, 1,482 routes, ranch stance, armhole edge pairing and finite geometry on 16 body/portrait combinations. Chrome closeups, profile, wave, seated, walking, fear and untextured head checks. Seed 43 ranch, airfield, rail and harbor passed before final cosmetic adjustments.
- Good to know: 264e531 in people.js only. Same four portrait sources, rig and gameplay. Rebuild after rollback. No version change or release.

### 2026-12-28 10:32 -08:00 | Codex | Civilian portrait sculpture
- Files: people.js, mission.html, splash.html, review/kit88Face* captures
- What and why: Fit facial landmarks and depth to each painted portrait and verify profiles.
- Tested: Chrome front, three-quarter, profile and untextured views, geometry row checks, build with 1,482 routes and ranch stance. Seed 43 ranch, airfield, rail and harbor simulations passed before final cosmetic refinements.
- Good to know: 6327058 changes people.js only. Reuses four portraits, caches geometry by portrait and build. No release.

### 2026-12-28 09:44 -08:00 | Codex | Infantry fit and EOD reload
- Files: campaign.js, gun.js, ambush.js (kit), game.js, suit.js, tools/range.js, people.js, tools/build.cjs, art/civilian-faces.jpg, tools/ranch-test.js, mission.html, splash.html, review/kit88Fit* captures and diagnostic script
- What and why: Address model review, equipment fit, helmet and glove detail, AT reload clearance and idle smoking. Added 09:25 civilian body, face and cap rebuild. Added 09:36 painted portrait atlas and hand fixes.
- Tested: Build and 1,482 routes across ten maps, seed 43 range uniform (adult and kids), radio, moving-fire, ranch stance, ranch, rail, airfield, harbor and motion. Reviewed closeups and posed captures in Chrome. Rebuilt and repeated ranch stance and hat captures after closing the hat crowns.
- Good to know: b29d7e5 equipment and AT, b3d97ab holster, 9ff375c revised hand and thumb, db05b2e civilian bodies and painted heads. Four portraits reused across missions. Rebuild after source changes. No version bump or release.

### 2026-12-28 01:54 -08:00 | Codex | Infantry, weapons and civilian art pass
- Files: gun.js, campaign.js, ambush.js (kit), people.js, tools/range.js, mission.html, splash.html, review/kit88U* through kit88Z* captures
- What and why: Repair weapon silhouettes and attachments. Differentiate soldier clothing and equipment and refine civilian anatomy and trade details, with separate rollback points.
- Tested: build and all 1,482 route checks, sim seed 43 range, uniform (standard and kids), moving-fire, motion, ranch and stance, airfield, harbor, rail. Compared Chrome captures in review/kit88U* (original), V* (weapons), W* (clothes), X* (packs), Y* and Z* (civilians and blue team). No full campaign playthrough.
- Good to know: Local rollback points 8e41a53 weapons, e6aa6aa clothing, fffd9e5 field gear and loadout tests, cc3620c civilian detail, 1ab38c6 civilian accessories. Gunner retains original face. Art only, no version bump. Existing range --specialists damage assertion is separate from these appearance checks.

### 2026-12-28 01:37 -08:00 | Codex | Concept shoulder plates and larger shields
- Files: campaign.js, gun.js, game.js (spawn), ambush.js (kit), suit.js, motion.js, tools/motion.js, tools/range.js, review/walk95.cjs, review/walk95*, mission.html, splash.html, review/kit88Q* through kit88T* captures
- What and why: Restore broad faction color on slim plates and raise and enlarge the specialist insignia. Differentiate infantry faces and rebuild Scout aviators. Blend shoulder seams and reshape the collar. Refine moving stance and hip motion. Keep original Gunner face.
- Tested: Matched close-ups, Blue and Texan colors, front/side animated stride review, ten route scans, motion including knee/boot alignment, range --uniform with and without --kids, --moving-fire and git diff --check passed.
- Good to know: Rifleman and Gunner share the clean-shaven face by request. Scout, Engineer, Commander, Medic and AT use role-specific features. Boot target correction is limited to the procedural moving pose. Kids mode keeps its separate stride. No movement speed, gameplay tuning or version change.

### 2026-12-28 01:27 -08:00 | Codex | Shoulder armor and sleeve patches
- Files: game.js (spawn and field shirt), gun.js, campaign.js, suit.js, ambush.js (kit), tools/range.js, mission.html, splash.html, review/kit88.cjs, review/kit88L* through kit88N* captures
- What and why: Trim oversized shoulder caps and give each infantry role fitted armor or a shield insignia. Restore the textured throat and raise the collar. Match hand swatches to wrists.
- Tested: In-game front, side, aiming and Blue faction captures, build with ten route scans, range --uniform with and without --kids, --moving-fire and git diff --check passed.
- Good to know: Riflemen use the lighter patch. Sleeve guards use fitted mesh contours with atlas detailing. AT gloves unchanged. Development build only, no gameplay changes.

### 2026-12-28 01:20 -08:00 | Codex | Infantry reference refinements
- Files: gun.js, suit.js, mission.html, splash.html, review/kit88G* through kit88J* captures
- What and why: Open neckline, curved ammunition belts and enclosed EOD helmet to match Matt's new references. Development build.
- Tested: Matched in-game front and profile views, all ten route checks, range --uniform with and without --kids, --moving-fire and git diff --check passed.
- Good to know: Only appearance changed. Faction stripe uses the suit team atlas. No balance, version or release changes.

### 2026-12-28 01:11 -08:00 | Codex | Infantry tailoring and specialist equipment
- Files: game.js, gun.js, campaign.js, suit.js, tools/range.js, generated mission.html and splash.html, local review/kit88.cjs and captures.
- What and why: Replaced smeared upper shirt and sleeve projections with targeted atlas work and fitted collar and webbing. Engineer shell loops and kneepads, Scout binocular fit, Gunner crossed belts, AT textured armor and striped EOD shell.
- Tested: Browser close-ups, group and rear views, build with all ten route checks, range, --kids, --moving-fire, --uniform with and without --kids, git diff --check.
- Good to know: Development build only. No GLB or balance changes. Existing range --specialists fails live lane engineer at seed 43. Reproduced against pre-change HEAD and this build with identical 86 target HP and 4 shells after 55 ticks. Left gameplay and that assertion alone.

### 2026-12-28 00:38 PST | Claude | 0.87.0: new sounds, faster maps, relay and transmitter scenes. Codex can start on unit models
- Files: airfield, ambush, base, campaign, editor, game, harbor, locks, menu, missions, radar, rail, ranch, soundrange, sounds, README, tools/radar-test.js, audio/soundbank.js, audio/fx, mission.html, splash.html
- What and why:
  - Faster maps: scattered brush and rocks draw in square plots that are skipped off screen, props made of many plain painted parts are joined into one mesh, and tiny parts cast no shadow. `layPlots`, `weld` and `trimShadows` in game.js do this. Draw calls at the opening view fell from 1091 to 885 on Ambush and 2897 to 1961 on the Test Range.
  - Rattlesnake: softer scales, one eye and brow style, and a neck that stays joined to the head.
  - Sounds: new rifle, DMR, shotgun, machine gun, rocket, magazine, impact and notice clips with more bass. Matt's own clips are in for the boat horn, bus horn, train horn and Morse code.
  - Last Flight Out: a soldier opens the tower door, goes in to seize the relay and comes back out. Dead Air: the Engineer sends the all-clear on a field radio, so the mission is lost if the Engineer dies first.
  - Every briefing and radio line names the SSF. `foeText()` in game.js turns that into "the blue team" in Kid's Mode.
- Tested: full build with 0 failed routes, menu check, mission sims (Last Tide loses some runs to battle luck: 43, 45 and 48 failed, 46 and 47 won), and a Medic healing while kneeling under fire.
- Good to know: Claude's list is finished. The unit model files are free for Codex: suit.js, campaign.js, gun.js, the kit code in ambush.js, `spawn` in game.js, and models/rifleman.glb. Claude will not change soldier models unless Matt asks.

### 2026-12-28 00:11 PST | Claude | 0.86.1: unit models back to 0.85.8, Awebo pen fixes
- Files: suit (back), uniform (removed), ambush, campaign, game, gun, menu, ranch, tools/sim.cjs, tools/mission-shell.html, README, mission.html, splash.html
- What and why:
  - Matt asked for the 0.86.0 unit models to be reverted. Every unit file matches 0.85.8 again, bomb suit included. The removed `uniform.js` stays in git history at 48d8165.
  - The Awebo pen no longer freezes: a perch is cleared only by the bird that owns it, a bird whose perch is gone goes back to circling, and the respawn no longer calls a function this Three.js version lacks.
  - The Awebo roast has a smaller plate and breast, and heals 35 HP for the first hurt soldier who walks over it.
- Tested: full build with 0 failed routes, menu check, the mission sims (Last Tide seeds 43 and 44 lose the Commander to battle luck, 45 to 47 win), and 40 seconds in the pen with birds shot while perched.
- Good to know: Claude is still working through a list that touches many files. Codex starts on unit models once that list is saved, and a later entry here will say so.

### 2026-12-28 00:03 PST | Claude | 0.86.0: rebuilt unit models
- Files: uniform (new), suit (removed), ambush, campaign, effects, game, gun, menu, tools/sim.cjs, tools/mission-shell.html, README, mission.html, splash.html
- What and why:
  - `uniform.js` cuts every soldier's clothing as real pieces over the old body: natural shoulders, a folded collar, bare neck, straps with clean edges. The painted straps and pads that smeared are gone. `dress(u, role)` puts it on; `undress(u)` returns the original model.
  - Rifleman, Engineer, Gunner and Commander wear strapped shoulder armor. Medic, Scout and Demolitions Expert wear a shield patch. Both carry the team color.
  - Each role has its own cloth and gear. The Engineer has a full shell bandolier, tool belt and knee pads. The Scout has a scarf, aviators and a connected binocular cord, and the DMR is slimmer where the hand grips it.
  - The bomb suit moved from suit.js into uniform.js with a sealed EOD helmet, team stripe and black front armor.
- Tested: path scan 0 failed on 10 maps, menu checks, mission sims, wounds, helmet loss and blast deaths. Harbor seed 43 still loses the Commander to luck.
- Good to know: a role's look lives in `uniformKit`, its build in `uniformBuild`, its cloth color in `uniformCloth`. `u.model.scale` for the Commander and Gunner also sets where their shots start, so change the build instead.

### 2026-12-27 23:42 PST | Claude | 0.85.8: ambulance arrival, living end scenes, engineer radio
- Files: game, gun, interaction, locks, menu, missions, radar, vision, README, mission.html
- What and why:
  - Porch Lights: the ambulance appears only once the clinic is held and clear, drives in without a break, stops at the clinic, then leaves. The objective reads "Defend the Clinic".
  - Twin Falls: after showing the bridge, the camera returns to the view the player had (`glance` in game.js). Moving the camera cancels the return.
  - Every mission: soldiers keep their idle motion through scenes and after the mission ends (`carryOn` in game.js).
  - Engineers also check the radio when idle, with the shotgun lowered. Engineers and medics both do it less often.
  - The selection highlight includes attached gear such as the bedroll and the Commander's hat.
- Tested: path scan 0 failed on 10 maps, menu checks, mission sims. Harbor seed 43 still loses the Commander to luck; harbor 45 --west passes.
- Good to know: a unit model rework (shoulders, straps, collars, a look per role) comes next and will touch game, campaign, suit and gun.

### 2026-12-27 23:35 PST | Claude | 0.85.7: Fort Switchback horns, Sasquatch turn, pond life
- Files: animals, base, falls, menu, soundrange, README, mission.html
- What and why:
  - Fort Switchback: no horn when a wave arrives or the convoy passes. The Last Tide wave horn is unchanged.
  - Sasquatch: turns on the spot in real steps (`pivot` in animals.js), one foot at a time, both when he faces you and when he leaves.
  - Twin Falls: koi tail beats are added up frame by frame. Before, the rate climbed the longer the mission ran. A croaking frog's throat now fills forward and below the mouth.
- Tested: path scan 0 failures on ten maps; menu check; sims base, locks and range.
- Good to know: never multiply `clock` by a rate that changes over time. Accumulate the phase instead.

### 2026-12-27 23:25 PST | Claude | 0.85.6: cell door, bomb suit, Dry Creekbed balance, train switch, fog, patrols
- Files: airfield, ambush, base, campaign, creek, editor, effects, game, gun, menu, people, rail, ranch, soundrange, sounds, suit (new), vision, splash, audio/soundbank, audio/fx/signal.mp3, README, tools/check, mission-shell, rail-test, ranch-test, sim, mission.html
- What and why:
  - **Last Flight Out**: no countdown on the cell. A soldier slides the bolt, pulls the door open and the pilot walks out.
  - **Demolitions Expert** (internal role is still `bazooka`): new bomb suit in `suit.js`, new name everywhere. Takes 37% of blast damage and 90% of rifle damage (`weapons.suit` in gun.js). The third direct Behemoth hit kills.
  - **Ambush**: the helicopter door closes before takeoff and the Commander keeps the machine gun across the lap.
  - **Fog of war**: fog is now applied to every lit material in one place (`addSight` in vision.js), so new debris can't glow. Opt out with `userData.selfLitInSight`.
  - **Dry Creekbed**: three posts are not paying attention (`distract`, `absorbedTick`, `startle` in creek.js): a pair with a map, a lone smoker, a pair with a radio. A flipped wreck and a parked sedan near the relay gunner. The repaired radio sends Morse.
  - **Last Bus**: the crop circle stays on the map once found. Civilians have relaxed hands (`easyHand` in people.js).
  - **Dead Freight**: the switch is now ahead of the engine, with a ground lever, sliding rails and a dead-end spur (`stubSwitch` in rail.js). The manifest moved to the west desk. Boarding has no wait.
  - **Patrols**: a waypoint that scenery covers now counts as reached when the guard gets as close as possible (campaign.js). This caused the guard running back and forth on Dead Freight.
- Tested: path scan 0 failures on ten maps; 26 mission simulations, all pass except harbor 43, which loses the Commander to combat luck as before (harbor 45 --west passes); menu check; every map checked for lit debris in the fog.
- Good to know: `suit.js` is listed in `tools/mission-shell.html` and `tools/sim.cjs`. Add new scripts to both.

### 2026-12-27 22:55 PST | Claude | 0.85.5: Twin Falls, medic, Porch Lights, map edges, clipping, Sasquatch
- Files: airfield, ambush, animals, base, campaign, creek, falls, game, harbor, interaction, locks, menu, missions, ranch, scenery, soundrange, sounds, audio/soundbank, audio/fx/reel.mp3, README, tools/locks-test, tools/sim, mission.html
- What and why:
  - Twin Falls: each pump is a main objective and drains one side. The ford and spillway are gone, and a Blue tank always comes from the east after the crossing. The falls, high ground and west road gap were rebuilt. The pond is larger, with koi and frogs that claim their own pads. Fishing is a full cast, reel, unhook and cooler sequence. The tank drives off behind the report.
  - Medic: `gunfire(u)` puts medics within 13 m on alert for 2.8 seconds, so they crouch, and they patch up while crouched.
  - Red barrels: `drumSpot` walks a soldier to a clear, reachable firing spot before the shot.
  - Map edges: `captureSoil` keeps the ground at full resolution and `roadOut` continues roads past the edge with the same paint and texture.
  - Porch Lights: Main Street has no barricades, and the win waits for the ambulance to leave the picture. New driveway, brick front walk, garage supplies. Sidewalks end square. No toy train line.
  - Clipping: props and trees that overlapped were moved on Porch Lights, Last Bus, Last Flight Out and the harbor.
  - Sasquatch: new face, hands, feet and fur (`shag`). It plans every step home (`plants`), plants its feet with two-bone legs and leaves prints up the hill.
- Tested: path scan 0 failures on ten maps, 25 of 26 sims (harbor seed 43 loses its Commander to battle luck, as before), menu checks, renders of every changed scene.
- Good to know: `horizon.surface(x,z)` must exist before `sasquatch()` runs. `operation.epilogue(dt)` runs after the mission ends.

### 2026-12-27 22:55 PST | Claude | 0.85.4: Ambush, Last Bus, Dead Freight and Fort Switchback notes
- Files: ambush, animals, base, game, huey, interaction, menu, rail, ranch, soundrange, sounds, audio/soundbank, README, tools/ambush, tools/rail-test, tools/ranch-test, mission.html
- What and why:
  - Ambush: `aircrew()` in huey.js models the pilots. The Commander ducks in, sits (`u.seat`, `seatPose`) and stays visible for the flight out.
  - Last Bus: wheat is instanced tufts (`wheatTuft`, `sow`). `pressed()` decides what lies flat, so the crop circle is laid, bent and cut wheat instead of discs. The bus has a fuel door and `fillPose`. Trough has a real tap.
  - Cows: wider skull, jointed shins, `cow.fall` for a limp death, `cow.tear` for blasts (`sliceSkin`, `flingPiece`).
  - Awebo: `awebos` list with `aweboHit`, `blastAwebos`. A shot leaves a bird and feathers, a blast leaves a roast on a plate. The range flock returns after 12 seconds.
  - Dead Freight: recorded horn on arrival and departure, no door sound, hobo has slower lines, resting hands, a salute, and gives no supplies.
  - Fort Switchback: the overlook is a tower for three (`addTower`). `humvee()` replaces the convoy cars.
- Tested: path scan 0 failures on ten maps, 25 of 26 sims (harbor seed 43 loses its battle, as before), menu check, load check and renders of the changed maps.
- Good to know: `trainhorn` and `busleave` are CC BY 3.0 recordings by Mike Koenig. Keep the credit in README.

### 2026-12-27 22:15 PST | Claude | 0.85.3: invisible soldiers fixed, faster maps, Dry Creekbed notes, campaign intro
- Files: ambush, creek, falls, game, menu, motion, scenery, soundrange, sounds, audio/soundbank, index.html, README, tools/check.js, mission.html
- What and why:
  - Soldiers turning invisible or showing only legs: two animation frames with the same timestamp gave a zero-length step, and stride/dt became NaN for good. `update()` and the frame loop now ignore zero steps, and `mendPose` restarts any pose that is not made of real numbers.
  - Speed: instanced batches are culled on every map (`boundBatch`, `plotBatch`), finished sandbag bays are one mesh (`mergeSacks`), sacks, thorns and pebbles use fewer faces, road dashes and the windpump are batched.
  - Dry Creekbed: grenade rings on the ground, nest bowl removed, relay radio recording with a fade, cactuses 8.4 m or more from the road's centre, debris on the ground under flipped wrecks, wider wrecks, `engineBay`, hand-sized fuse on the belt, `priceSign` with 1985 prices.
  - Twin Falls: `salmonModel` for the fishing catch.
  - Menu: New campaign opens with three passages on black (`prologue` in menu.js), then Dry Creekbed.
- Tested: full build with 0 failed routes, menu check, 25 of 26 sims (harbor 43 loses its Commander to battle luck), nine maps run with mixed frame times including zero, looking for broken bones.
- Good to know: call `boundBatch` again if a batch's instances move outside their first bounds. The dry sim now takes the left flank to the relay.

### 2026-12-28 03:40 UTC | Claude | Dry Creekbed relay fuse, still v0.85.2
- Files: `README.md`, `creek.js`, `game.js`, `missions.js`, `tools/check.js`, `tools/field.js`, and the generated `mission.html`.
- What and why: Matt asked for the fuse to belong to one soldier. The carrier has a fuse on their pack and a badge above their health bar, and only they can repair the relay, with an animation. If they fall, the fuse drops and another soldier can pick it up.
- Tested: full build with the path scan (0 failed routes), menu check, the field check, Dry Creekbed played to the end on eight seeds and in Kid's Mode, and the drop, pickup and repair viewed in Chrome with no errors.
- Good to know: the repair always takes six seconds now, because helpers no longer speed it up. `relay` in `creek.js` holds the carrier and the dropped fuse. The version number was not raised, since this is one request. Originals are in `backups/2026-12-28-Claude/0340/`.

### 2026-12-28 02:15 UTC | Claude | Huey, towers to climb, sound range and cheats, v0.85.2
- Files: `README.md`, `AGENTS.md`, `ambush.js`, `bounds.js`, `campaign.js`, `game.js`, `harbor.js`, `locks.js`, `menu.js`, `missions.js`, `ranch.js`, `scenery.js`, `settings.js`, `sounds.js`, `vision.js`, new `huey.js`, `towers.js` and `soundrange.js`, `tools/menu-check.cjs`, `tools/mission-shell.html`, `tools/sim.cjs`, `audio/soundbank.js`, `audio/fx/tank1.mp3` and `tank2.mp3`, and the generated `mission.html` and `splash.html`.
- What and why: Matt's requests after 0.85.1. The Ambush helicopter and its wreck are a detailed UH-1D. The out-of-bounds mark has one slash. The original tank shot is back, and rivers, fires and the rattle are quieter. Soldiers climb over cover only when it is quicker than walking around. The Ambush lookout and the Last Tide storage tanks can be climbed. The test range has a Sound range board. Cheats are hidden until the FPS counter is switched five times, and god mode is new.
- Tested: full build with the path scan (0 failed routes), menu check, 26 scripted mission runs, every map except Dead Freight's opening scene viewed or loaded in Chrome with no errors, and climbing, firing and tank explosions checked on both tower maps.
- Good to know: the Last Tide script is down to battle luck. It won 11 of 16 seeds both before and after this version, and seed 43 now loses. `u.tower` holds a soldier's place on a tower and `u.p.y` is their real height. `bounds.js` has the fence removal from the 01:30 entry plus the new mark. `soundrange.js` is a debug tool that Matt may delete. Originals are in `backups/2026-12-28-Claude/0215/`.

### 2026-12-28 01:30 UTC | Claude | Remove map boundary fencing
- Files: `bounds.js`, `campaign.js`, and the generated `mission.html` and `splash.html`.
- What and why: Matt wants natural and clearly implied map edges, with the red warning circle as the fallback. No fence on any map boundary.
- Tested: full build with the path scan (0 failed routes), menu check, ten scripted mission runs, and all four edges of the eight field maps viewed in the browser with no errors. An order past the edge still shows the red circle.
- Good to know: `edgeFence()` is gone. It was visual only, so paths and cover are unchanged. Road barricades, edge planting and the red line near the cursor stay. Corrals, compounds, yards and range pens inside the maps are not boundary fencing and stay. The version number was not raised, because 0.85.2 is planned for the helicopters. Originals are in `backups/2026-12-28-Claude/0130/`.

### 2026-12-28 01:27 UTC | Claude | Walk, sound and Dry Creekbed notes, v0.85.1
- Files: `README.md`, `AGENTS.md`, `creek.js`, `debris.js`, `game.js`, `harbor.js`, `menu.js`, `motion.js`, `sounds.js`, `tools/field.js`, `audio/soundbank.js`, `audio/fx/` (`rattle1` to `rattle3`, `impact1`, `metal2` and `splat1` replaced, `throw1` to `throw3` removed), and the generated `mission.html`.
- What and why: Matt's notes on 0.85. Boots run and stand under the hips. The rattle is a real public domain recording. Fires are heard only near a soldier and fade in and out. Grenade throws are silent. Dry Creekbed loses its perimeter fence, its Easter egg moves to the middle of the wash, and its truck no longer refills grenades. `AGENTS.md` has Matt's version numbering rule.
- Tested: full build with the path scan (0 failed routes), menu check, 26 scripted mission runs, and Dry Creekbed, Ambush, Last Tide, the range and Kid's Mode loaded in Chrome with no errors.
- Good to know: no live file had changed since 0.85, so nothing needed merging. `truckOpen()` in `game.js` decides when a supply truck works. The next round (0.85.2) rebuilds the helicopters on Ambush, in `game.js` and `ambush.js`. Originals are in `backups/2026-12-28-Claude/0127/`.

### 2026-12-28 01:05 UTC | Claude | Last Tide and Dry Creekbed notes, v0.84 and v0.85
- Files: `README.md`, `ambush.js`, `bounds.js`, `campaign.js`, `editor.js`, `effects.js`, `game.js`, `harbor.js`, `interaction.js`, `menu.js`, `missions.js`, `motion.js`, `people.js`, `scenery.js`, `sounds.js`, `audio/soundbank.js`, new `port.js`, `creek.js`, `debris.js` and `audio/fx/rattle1.mp3` to `rattle3.mp3`, five files in `tools/`, and the generated `mission.html` and `splash.html`.
- What and why: Matt's 15 notes on Last Tide (0.84) and 10 notes on Dry Creekbed (0.85). Last Tide has working guns, destructible storage tanks, dock workers who run for safety, a longer final battle and a new fleet arrival. Dry Creekbed has a sunken creek, a larger store, a roomier gas station, the snake back at its first spot and a medic objective. On every map, props break into real debris, fires dim in the fog and infantry have a longer, looser run.
- Tested: full build with the path scan (0 failed routes), menu check, 26 scripted mission runs including both routes on Last Tide, and every map, the tutorial, the editor and Kid's Mode loaded in Chrome with no errors.
- Good to know: port machinery and ships are in `port.js`, the creek and forecourt in `creek.js`, breakage in `debris.js`. No live file had changed since 0.83, so nothing needed merging. The hip and shoulder motion in `motion.js` moves the muzzle, so it affects how well soldiers shoot on the move. Rerun the harbor and airfield scripts after changing it. The Last Tide script wins about two runs in three. `rattle1` to `rattle3` are synthesized, not recorded. Originals are in `backups/2026-12-28-Claude/0105/`.

### 2026-12-27 22:20 UTC | Claude | Twin Falls feedback, shared fixes and recorded sound, v0.83
- Files: every game script except `behemoth.js`, `motion.js`, `people.js` and `settings.js`, new `falls.js`, `bounds.js`, `sounds.js`, `audio/soundbank.js`, `audio/fx/` and `tools/soundbank.cjs`, `README.md`, four files in `tools/`, and the generated `mission.html` and `splash.html`.
- What and why: Matt's notes on 0.82. Twin Falls has a detailed river to the horizon, waterfalls, a pond, a flooding spillway and a fishing Easter egg. Every map has out-of-bounds feedback, barricades and two-stage vehicle wrecks. Recorded sounds replace the synthesized guns, reloads and blasts.
- Tested: full build with the path scan (0 failed routes), menu check, every mission played to the end by its script, and every map, the tutorial, the editor and Kid's Mode loaded in Chrome with no errors.
- Good to know: `report()` and `sound()` moved from `game.js` to `sounds.js`. A reload sound takes the weapon family as its third argument ('rifle', 'pistol', 'gunner' or 'shell'). The AT launcher uses `report('grenade', p)`. After changing a clip in `audio/fx`, run `node tools/soundbank.cjs`, then build. Originals are in `backups/2026-12-27-Claude/2220/`.

### 2026-12-27 21:35 UTC | Claude | Matt's 0.80 playthrough list, v0.82
- Files: `game.js`, `ambush.js`, `airfield.js`, `animals.js`, `base.js`, `interaction.js`, `menu.js`, `missions.js`, `rail.js`, `ranch.js`, `scenery.js`, `README.md`, new `motion.js` and `art/loading-snake.webp`, eight files in `tools/`, and the generated `mission.html` and `splash.html`.
- What and why: the rest of Matt's playthrough notes, Easter egg glints and clues, new run and prone poses, a detailed rattlesnake and a loading screen.
- Tested: full build with the path scan (0 failed routes), menu check, every mission played to the end by its script, and every map loaded in Chrome with no errors.
- Good to know: `game.js` was saved with Matt's go-ahead, after checking that no live file had changed since 0.81. Running and prone poses are in `motion.js`. `eggGlints` in `scenery.js` switches every Easter egg glint off. Originals are in `backups/2026-12-27-Claude/2135/`. Now in Git.

### 2026-12-27 10:08 UTC | Claude | Playtest polish pass, v0.81
- Files: `game.js`, `campaign.js`, `missions.js`, `ranch.js`, `rail.js`, `base.js`, `airfield.js`, `radar.js`, `ambush.js`, `gun.js`, `editor.js`, `menu.js`, `settings.js`, `vision.js`, `index.html`, `README.md`, new `scenery.js`, `people.js`, `locks.js`, `harbor.js` and `animals.js`, most mission tests in `tools/`, `tools/build.cjs`, `tools/sim.cjs`, `tools/mission-shell.html`, and the generated `mission.html` and `splash.html`.
- What and why: removes the 12 vs 12 Test battle, fixes the reported bugs, redraws map borders, sizes and symmetry, rebuilds the noncombatants, cattle, dog and other listed models, and adds minimap terrain, compact unit tags and clearer objective pins.
- Tested: `node tools/build.cjs` with the path scan on all ten maps (0 failed routes), `node tools/menu-check.cjs`, every mission played to the end by its script, alternate routes included, and each map loaded in Chrome with no errors.
- Good to know: Twin Falls moved from `missions.js` to `locks.js` and Last Tide to `harbor.js`. People are in `people.js`, animals in `animals.js`, borders, roads and plants in `scenery.js`. `tools/battle.js` is unused now and can be deleted. In `tools/ambush.js`, `--impact` and `--supply` can fail by chance and `--objectives` already failed in v0.80. Originals are in `backups/2026-12-27-Claude/1000/`. Now in Git. `Orange-Alarm-0.81.zip` was too large to copy here and is in Matt's Claude project.

### 2026-12-26 23:43 UTC | Claude | Set up local Git
- Files: `AGENTS.md` here and in the folder above, `.gitignore` and `.gitattributes` in the folder above
- What and why: Matt approved a local Git repository, so changes can be compared and undone. No game files are changed.
- Tested: before the first commit, checked all 196 files (97.8 MB): none over 10 MB, no generated pages, release zips, backups or browser profiles, and a pattern search found no real keys or passwords. Afterwards the working folder was clean.
- Good to know: the first commit is `51a556b`. The repository root is `ORANGE-ALARM`, with no remote. Codex can now commit, following the Git rules in `AGENTS.md`.

### 2026-12-26 23:40 UTC | Claude | Add Codex's rule changes and handoff notes
- Files: `AGENTS.md`, `CODEX-HANDOFF-0.80.md` (new)
- What and why: adds the four rule clarifications Codex suggested, and saves its v0.80 handoff notes for whoever works on the Behemoth.
- Tested: read both files back after saving. Notes only, no game files changed.
- Good to know: backups now go in a folder with the time in its name. Codex's handoff notes are saved as written and have not been checked against the code.

### 2026-12-26 23:40 UTC | Claude | Set up shared notes
- Files: `FreshStart/CHANGES.md`, `FreshStart/AGENTS.md`, `AGENTS.md` in the folder above (all new)
- What and why: gives Claude and Codex one place to say what they are editing. No game files were changed.
- Tested: not applicable, notes only.
- Good to know: work before this entry is not logged here. The README said v0.80 when this was written.
