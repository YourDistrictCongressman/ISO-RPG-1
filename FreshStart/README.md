# Orange Alarm / Texans campaign v0.98.98

## Campaign route checks

Run `node tools/build.cjs` after changing a campaign map. The build checks all ten maps before replacing the mission page and skips the checks when simulation sources are unchanged. Run `node tools/path-scan.cjs 91` to try another scenery seed. Failures print the map, unit, origin, destination and stopping position.

The checks simulate individual movement on sampled routes, including a dense grid around the Dry Creekbed opening. They assume successful vaults and a lowered Twin Falls bridge. Use the mission walkthroughs for squad movement and scripted events.

## Behemoth size and model

A tank that drives into an enemy soldier knocks him down and rolls over him. A man at the very edge of the hull, or just beside it, dives and rolls clear unhurt. The width of that edge is `tkSide(.62)` in `crushAhead` (behemoth.js); `node tools/sim.cjs radar 43 --crush` checks both.

`tankGrowth` at the top of behemoth.js sets the size of every Behemoth, 1.25 for 25% over the original. Set it to 1 to go back everywhere. Hull clearance, spacing, crushing, armor, shot heights and the tightest Ambush road all follow it (`tk`, `tkSide`, `tkEnd`, `tkRoom`). Health, damage and speed do not.

The cheats in Settings have two switches for trying things without a rebuild. New Behemoth model shows the lighter level 3 tank from models/behemoth-kit.js, with road wheels and track links that turn. Original Behemoth size puts the tanks back to 100%. Both are off by default, are kept between visits and are reset by hiding the cheats.

## Level Editor

Open Level Editor in the main menu. Dry Creekbed and Ambush keep their terrain, buildings, objectives, story actors and scripted events. Edit the defenders and roadside cover or start a blank skirmish and add at least one Texan and one Blue unit. The editor uses a fixed scenery seed.

Expand a category to browse vegetation, buildings, vehicles, wildlife and other scenery. Campaign set pieces placed as scenery have no mission scripts or unit production.

Pick a tool and click to place copies. Esc returns to selection. Drag an editable model to move it. Use R to rotate, Shift+D to copy, Delete to remove, Ctrl+Z / Ctrl+Y to undo or redo. Use WASD or right drag to pan, Q/E to turn, and the wheel to zoom. Red outlines warn of overlap. Machine gunners can start with their sandbags deployed.

Playtest opens a separate tab with the current layout. The original campaign stays unchanged. One draft per map saves locally when permitted. Export JSON (Ctrl+S) to keep versions or share a layout and import it on the matching template. A layout stores placements for up to 400 objects. Check access to objectives in playtests, since the editor cannot guarantee every route stays open.

The 70s sedan, covered SUV and roof-down wreck are stationary, destructible cover. Snake spawn places an occupied rock den. Rotate its opening with R and leave about 3 metres free in front. Each den has one rattlesnake that returns to shelter between trips. A killed snake stays dead. Rock den remains an empty shelter.

Select, move, rotate or delete individual drums, including the ones beside the Dry Creekbed gas station. Bright red fuel barrels with flame diamonds explode when shot or destroyed by a blast. The blast can set off nearby fuel barrels and hurt friendly units. Teal drums provide ordinary low cover.

## Phones and tablets

Finger controls are in `touch.js`, loaded after `game.js`. It turns touches into the same orders the mouse gives and never looks at mouse or keyboard events. Tap to select, move, attack or open. Hold a finger down to aim first, with cover shields, then slide and let go. On a friendly, holding heals, repairs or forms up behind a tank. One finger drags the camera, two zoom, pan and turn it in 45° steps. After G/Frag, hold, slide and let go to throw.

The phone layout, larger buttons, Box select, Force fire and Deselect, and the reworded instructions only exist when `onPhone` in `quality.js` is true: the browser says a finger is the main pointer. A touchscreen laptop gets the gestures and no visible change. The mission text is reworded as it is drawn by the `wording` list in `touch.js`, so write new instructions for the mouse as usual and check that list still fits. The menu shows the still art/menu-phone.jpg instead of the live scene, and leaves out Level Editor and Quit. Box select, or tapping a squad's number in Ambush, replaces control groups. There is no Shift waypoint on a phone. Queue orders does that job.

On a phone a map is prepared in small steps behind the loading screen, because sending everything at once can make the browser drop the 3D view. If the view drops anyway, the game pauses, gets it back and carries on (`graphics-guard.js`). Phones also send pictures to the graphics chip at half size, keep painted pictures out of graphics memory (`quality.js`) and never start a frame before the chip has finished the last one.

## Playing the campaign

In campaign and skirmish, use Shift + 1-4 to save a selection and the number alone to recall it and center the camera. Ctrl works too if the browser does not reserve it for tabs. In Ambush, unassigned numbers still select recovered squads. Select the Commander and toggle Stay back to favor the rear on subsequent group moves. Direct orders still take priority.

Unit abilities sit in the bottom right corner, with the order queue above them.

Orders are immediate by default. Press V, or click Queue orders, to write orders down instead. While queueing, move, attack, force fire, heal, throw and use abilities as usual. Each order is numbered on the ground and nobody acts yet. Different soldiers and groups can each have their own list. Enter or Execute starts every list at the same moment and returns to immediate orders. Shift + Enter starts only the selection. Backspace or Undo removes the last order, Clear removes them all, and Esc or V leaves queueing with the orders kept.

A queue belongs to the place it starts from. Each soldier can start his within 10 metres of that spot, so small moves, ordered or automatic, do not cancel it. If he was still walking when it was queued, the end of that walk counts. Further out, his orders turn grey and wait until he comes back. Past 30 metres they are dropped. In a mixed group the soldiers in range go and the others keep their orders. While a queue runs, a group finishes each step together before the next. A queued Overwatch holds for 4 seconds if more orders follow. A direct order, or falling back when badly hurt, takes that soldier out of the running queue. The tutorial does not use the queue. The code and the distances are in `queue.js`, checked by `node tools/sim.cjs dry 43 --queue`.

Press G and aim. The preview follows the nearest eligible thrower in the selection. Click to commit. If nobody is in range, the nearest eligible soldier advances to throw.

Click Mission Log to expand or collapse the current, completed and optional objectives.

Extract the complete folder and open index.html in a desktop browser with WebGL. Choose Campaign 1 → Texans → New campaign. Campaign 2, with base building and bigger battles, is listed as coming soon. Continue opens the latest mission checkpoint in this browser. Winning unlocks the next checkpoint immediately. A new campaign replaces the checkpoint. Blue and Green campaigns are coming soon. Mission Select opens all ten Texans missions, and the Test Range without changing campaign progress.

Dry Creekbed, Ambush, Last Bus at Copper Ranch, Dead Freight, Fort Switchback, Twin Falls, Porch Lights and Dead Air report Easter Eggs Found after each mission. The line is white until every egg on the map is found, then green. Super Secret Easter Eggs are not counted there and get a green line of their own only once found (`secretBigfoot` in ambush.js). Units already visible to your side show a faction-colored silhouette through obstructions.

Tutorial opens an eleven-step course. The Commander reports to each sergeant along the central trail, and the mission log crosses off each drill as it is finished. Only the current and previous lines of instruction stay on screen. A gold arrow points at whatever to click next. A finished pen goes under the fog of war until you reset it, with its soldiers still in view. Every pen shows its name and a Reset button at all times, and resetting a finished drill does not change your progress. The lessons are in `training.js`.

Settings controls difficulty, sound, graphics quality, starting speed, the FPS counter and Kid's Mode. The counter updates every half second and measures browser animation frames independently of game speed. Press Esc and choose Settings to change these in a mission. Both sides use water blasters and balloons. Gunfire, explosions and hits become soft water sounds. Every other sound is the same as in the normal game (`waterKinds` in sounds.js). Blue splashes and seated naps with floating Zs replace combat impacts and falls. Smoking is disabled. The menu stores preferences locally when the browser permits it. Always launch from index.html so preferences reach the mission. The separate rifleman.html is a development viewer for the original armed model and standard animation clips.

Graphics quality runs from Ultra Low to Ultra. Phones and tablets start on Ultra Low, where the render resolutions are 100, 100, 150, 200 and 200%, because each layout pixel covers several real ones. High is the standard look, and the default on a computer. Graphics options opens the separate controls: render resolution, shadows, edge smoothing, textures, smoke and debris, grass and scrub, surface shine, tiny props when zoomed out, and a frame rate limit. Changing one shows Custom. Edge smoothing, and the ground detail of Dry Creekbed and Last Tide, finish changing when the next map loads. The frame rate limit is separate from the levels.

| | Ultra Low | Low | Medium | High | Ultra |
|---|---|---|---|---|---|
| Render resolution | 50% | 65% | 80% | 100% | 150% |
| Shadows | Off | Off | 1024 map, every second frame | 2048 map | 4096 map |
| Edge smoothing | Off | Off | On | On | On |
| Texture sharpness | Low | Low | Standard | Standard | Sharp |
| Smoke and debris | Half | Half | Standard | Standard | Half again more |
| Grass and scrub | Off, wheat thinned | On | On | On | On |
| Surface shine | Off | On | On | On | On |
| Hidden when smaller than | 6 pixels across | 6 pixels across | 3 pixels across | Never | Never |

The processor limits the frame rate on a computer, not the graphics card, so the number of separate pieces drawn matters more than triangles. Soldiers are the largest cost: each visible piece is drawn in the view and in the shadow map, and again for its outline behind cover if it casts a shadow. Join rigid pieces that never move apart with `weld` in game.js, and leave castShadow off for small things that lie against the body. Work that runs for many units at once should be spread over frames, as the fog of war is in vision.js. `heightAt` is slow on the Ambush cliff.

quality.js holds all of this for the menu and the missions. Add quality=0 (Ultra Low) to quality=4 (Ultra) to a mission address, or call setQuality(0) to setQuality(4) in a mission, to choose a level from code. Mission frames are drawn through renderView. Run `node tools/quality-test.cjs` after changing the levels.

The standard menu renders the squad, windmill and rattlesnake live at up to 30 FPS. It pauses in hidden tabs. Kid’s Mode keeps its water-blaster artwork. The live scene fades in from black after the first render. Reduced motion holds that frame. To inspect it, open mission.html?mission=range&portrait=1 in the browser. Capture at 1536 x 1536 for art/dry-creek.png. Append &strip=1 and capture at 4096 x 3072 for art/rattler.png, or append &live=1 for the live preview. Edit tools/convoy.js and run node tools/build.cjs to rebuild.

The instructors share the rifleman’s skeleton, cloth atlas and idle movements. Their campaign hats follow their gaze and the folded sleeves move with the torso.

## Texans campaign

| Mission | Orders |
| --- | --- |
| 03 · Last Bus at Copper Ranch | Free three hands from the barn, reach the fourth at the windpump and carry a can of diesel to the bus, in any order. Then cover the bus while everyone boards. |
| 04 · Dead Freight | Retake the yard and get the Commander aboard Train 404. |
| 05 · Fort Switchback | Train 404's cargo is crossing the pass in three trucks. Keep the uplink on the air until they arrive, through four attacks. The board at the bottom of the screen shows the convoy, your supplies and every recruit in training. |
| 06 · Twin Falls | Floodwater holds the lift bridge up by its sunken counterweights. Each pump drains one side. Run both to lower the span, then escort the Behemoth to the north road exit. Losing the tank ends the mission. A Blue tank attacks from the east once you are over the canal. |
| 07 · Porch Lights | Send an engineer to any two substations, then defend the clinic. Losing all engineers before the second repair ends the mission. The third substation reveals patrols. The squad clears Main Street automatically for the ambulance. |
| 08 · Last Flight Out | Open the cell inside Holding, fuel the courier plane and protect the launch crew. The fuel alarm summons an SSF tank. Send any soldier to the northwest tower to seize the relay: they go in through the door, take it over upstairs and come back out, about 6 seconds in all. That calls in a Demolitions Expert who can help stop it. Everyone clears the runway before takeoff. |
| 09 · Dead Air | Send an engineer inside the LARK and KITE control rooms in either order. Each takes 4 seconds. Green lights confirm control. That also lifts the lockdown on Hangar 1, where a Norther is parked: any soldier can open the door and pilot it. SSF hold a walled strongpoint in the northwest with a jammer inside. Assault it with the Norther, send any soldier on foot to shut the jammer down, then have the Engineer radio the all-clear from the field set at Air Control, which takes 7 seconds. The mission is lost if no engineer is left to send it. |
| 10 · Last Tide | At Port Isabel, shoot the red drums to destroy both mobile guns. Move out of shell circles, which hurt everyone inside them, fire the signal flare, use the 28 seconds that follow to dig in, and hold the pier through three assaults until the Navy arrives. Dock workers leave once their way out is clear. Storage tanks burst after heavy damage. |

Space skips short camera cutaways, including the arrival of Train 404. Mission clocks pause during these shots. Keep the Commander alive. Use C to heal and Esc for a briefing. Scout (SC) has 85 HP, sees 39 metres and fires at 21. Press Z for Prone to tighten spread and extend range to 27.3 metres. The Scout crawls while prone and stands up when you press Z again. Move to stand up. His five-round DMR doubles rifle damage and the interval between shots. Explicit attack orders pursue moving targets while visible. Engineer (EN) repairs a damaged friendly tank by hand: right-click it with the Engineer selected, or park it within seven metres once the shooting stops. It must stand still, and work continues until it is whole. Service, available every 24 seconds, repairs up to 155 HP per tank and restores a grenade per eligible carrier within four metres, and sends the Engineer to finish the nearest damaged tank. Their five-shell pump shotgun usually kills a 100 HP soldier in one or two shells out to seven metres, fades quickly after that, and reloads one shell at a time. Engineers also accelerate pump and transformer repairs. Demolitions Experts (AT) wear a bomb suit that stops about 60 percent of blast damage and a tenth of rifle damage. They fire one rocket every 3.6 seconds at up to 21 metres, dealing 155 damage to front armor. Train one at Fort Switchback for five credits. One joins the Dead Air squad and another arrives with port security in Last Tide. All three specialists are available in the editor and in Test Range → Specialists. Neighbors shows the noncombatants.

Right-click the gate on the east fence of the cattle pen and the nearest soldier walks over to open or close it. Cattle are vulnerable to gunfire and explosions. SSF soldiers who have been in the fight and see nobody for 8 seconds shoot at a cow in range, and drop it when they see one of your units or get hit. A cow stands 360 points of rifle fire, so there is time to step in, and a marker shows which one is under fire. In Kid’s Mode they leave the cattle alone. On Copper Ranch, enter the open barn to release three ranch hands and rescue the fourth at the windpump to the east. Keep the ranch hands alive through boarding and hold the bus for 21 seconds against three waves. Each has 100 HP. Clear firing lanes before sending them back to the bus. Hay bales stop fire until a blast breaks them apart. The barn roof fades as soon as your squad sees someone inside. There are two Easter eggs on the ranch. The whole crop pattern appears when any part comes into sight and counts as discovered within 7.5 tiles. Losing sight hides the pattern again without resetting discovery. The crop circle plays a quiet one-time cue from [Alien Arrival](https://www.youtube.com/watch?v=dZipOstSTsg). Dry Creekbed’s clutch of grenades counts as discovered even if nobody can carry them.

On Dead Freight, the freight station stands on a timber platform along the main line, level with a boxcar floor. Three flights of stairs lead up, and soldiers can walk all the way round and shoot from it. The building turns to glass while one of yours stands behind it. The heights are in `dockHeight` in `rail.js`. On Dead Freight, the switch ahead of Train 404 is set for a dead-end spur. A soldier who stops in its ring throws the lever, and the rails slide across to the main line. The manifest is on the dispatch desk in the west. On Dry Creekbed, three posts are not paying attention: they miss you until you walk in front of them, get within arm's reach, shoot or throw a grenade nearby. Medical cases here and at Fort Switchback restore up to 35 HP per squad member. Black cases with yellow stripes also refill grenades. Open cases stay empty.

At Fort Switchback, the training buttons work with any selection. You can queue three recruits. Collect teal supply caches before they get destroyed. Large cases give three supplies. The first of every three fallen infantry drops a small case worth one, wherever it happens, with a teal ring that shows through the fog. Red exclamation marks warn of incoming waves. Flak jackets add 30 HP to all current and future troops. Keep a defender inside the ring if Blue breaks through.

Run `node tools/sim.cjs locks 43` for a scripted bridge crossing. The number picks the battle: the same number plays out the same way every time, and other numbers give other battles, so try a few before trusting a pass or a failure. Substitute ranch, rail, base, porch, airfield, radar or harbor for the other missions. Use --lane on airfield to block departure with a tank and --loss on radar to check engineer loss. For all three transformers use --all on porch. For alternate routes append --east on ranch or airfield and --west on rail, radar or harbor. Use --armor, --idle or --withdraw on base to check upgrades and loss conditions.

## Bonus content

Winning Last Tide in Campaign 1 shows a notice and sets `oa.bonus` in the browser's storage. Night Training is always listed on the main menu, and for now anyone can play it. Setting `bonusLocked` to `true` in `menu.js` locks it until `oa.bonus` is set. **Unlock Bonus Content** in the cheats section of Settings opens it too, for testing. Its missions are listed in `bonusIds` in `campaign.js`.

**Night Training** is in `hunt.js` and still has the mission id `bigfoot`. Its menu text, title and brief keep Bigfoot a surprise. `beastUnit` makes one hostile Bigfoot: it stalks, charges, smashes, swipes, leaps onto a soldier and pounds him until it is shot off, and lifts a soldier overhead to pull apart. Enough hits during the lift, or killing it, make it let go, and the soldier falls and has to get up (`knockDown`, which a blow uses too). It never lifts the Commander. In Kid's Mode it hugs, and the soldier takes a nap. `huntMission` holds the map and the story. It uses `scare` to make the squad stop and stare or look round, `pelt` for thrown stones, and `hunt(wait, true)` for a charge that turns away. `runBy` plays the first sighting as a scene. After that `roam` keeps one Bigfoot hidden near the squad wherever it goes: red eyes first, then a short rush, and it leaves the moment anyone sees it hiding. A Bigfoot that is `parked` is not in the world yet. A grenade counts for `weapons.beastBlast` times its usual damage. Sergeant Boone's looks are all in `booneKit`, ready to move to another body. Knocks and whoops have a caption and a pin for players without sound. Check it with `node tools/sim.cjs bigfoot 43`, and add `--trace` to follow each beast or `--roam` to test the ambushes, the knockdowns and grenades off the trail.

## Movement and awareness
Infantry accelerate into turns and brake to aim. Order a move across a low fence or chest-high wall with a clear landing to climb it. Full-height walls require a detour. Boulders and cactuses block travel until destroyed. A group move reserves space for the tank and soldiers. Infantry can settle nearby if another unit occupies the destination.

Cheats and debug options are hidden. Switch the FPS counter in Settings five times to show them, and use Turn off and hide to put them away. God mode makes any hit on an enemy fatal and any hit on your squad cost 1 HP. Old sight and weapon range returns both sides to the shorter distances used before 0.89.0. The current ones add 50% to sight and 40% to weapon range. The tutorial and Test Range always use the old distances. Missions begin with both sides out of sight and weapon range of each other at the current distances. `node tools/sim.cjs <map> 43 --opening` leaves the squad idle for 45 seconds and fails if anyone comes into view or fires. Ambush and the first wave at Fort Switchback are exceptions.

Settings → Clear fog of war reveals the map and units without changing combat sight. Auto-contact separated units gives you control without changing your selection. In Ambush this happens after the opening fight. Both debug options default to off. Disabling auto-contact leaves recovered units under your control.

Settings → Enemy vision shows where visible enemies can see. Spotting covers 360 degrees within 26.3 m for infantry or 33.8 m for tanks. The chevron shows facing. The overlay reuses stationary outlines and spreads updates over several frames. Dashed contact lines use current combat visibility. Tall obstacles, armor and terrain can cut off sight. Shots still require aiming and a clear line of fire.

During missions, up to two free enemy infantry can investigate sounds outside sight. Pistols carry 19 m, carbines 20.5 m, machine guns 21.5 m, grenades 22.5 m, cannons 23.5 m and shell impacts 24.5 m. Overwatch and posted guards stay in place. Sounds provide a location, never a moving target. The setting for sound volume does not affect detection.

The minimap shows the finished terrain from above. Objective labels point toward targets out of view.

In Ambush, supplies wait at the crashed helicopter, the line shack and the forest lookout. The Ambush map has a wooded margin, rocky plains and an eroded plateau rim outside the playable diamond.

## The recon train

The man in the boxcar on Dead Freight gives the combination to the safe upstairs at Stores. Right-click the safe and the nearest soldier goes up and dials it. The toy train inside is the map's second Easter Egg, and from then on it comes along on every mission. Press N with a soldier selected and he sets it down. Click it, then right-click where it should go. The squad sees what it sees, out to 18 m, and it is low enough to pass behind sandbags unseen. An enemy within 8 m who notices it stops, stares for 2.6 seconds and shoots it. Blasts and tanks wreck it too. It cannot open doors. Right-click it with soldiers selected, or press Pick up train, and the nearest one fetches it. A wrecked train is back on the next mission.

The train is in `toytrain.js`. `toyTrainModel()` returns the model on its own. Easter eggs found are kept in the browser as `oa.eggs`, a list of short names (`train`), through `findEgg`. `node tools/sim.cjs rail 43 --safe` plays all of it.

## Fighting tanks
Press K or click Smoke with a Behemoth selected to fire its smoke launchers. Six canisters lay a half circle 7.5 m ahead of wherever the turret points. For 15 seconds neither side can see or aim through it. Bullets already in the air, shells aimed at bare ground, grenades and blasts still pass. Soldiers within 2 m still see each other. Each Behemoth reloads in 60 seconds. Enemy Behemoths do not use it. `smokeWait` and `smokeTime` in behemoth.js set the times. Kid's Mode calls it Mist.

Press X or click Spread out to toggle 2.6 m infantry spacing. Idle infantry fan out immediately where clear. Moving units use the new spacing on their next group move. Explicit cover and escort positions take priority. Press X again to use compact spacing on the next move.

Texan Behemoths have 460 HP and Blue Behemoths have 350 HP. Turrets traverse at 1.3 radians per second. For three seconds after firing, an idle turret holds its bearing even when the hull turns. A new target takes priority immediately. Both fire twin salvos six seconds apart. Against infantry the stronger hit counts once per soldier. A paired salvo deals up to 120 HP to the intended target and up to 39 HP to bystanders on the incoming side (`tankSplash` in gun.js). Lateral splash rises by 15%. A 60° cone continuing past impact doubles splash for the first metre, tapering to normal by two metres. Survivors stagger briefly. Damage falls off between 0.65 m and 3 m. Grenades retain their 1.2 m core and 3.3 m radius. Bullets and grenades against hull sides deal 1.5 times base damage and rear hits deal double, rounded to whole HP. Each direct Behemoth shell deals 80 HP to armor. Three full volleys destroy either tank.

## Field details
B starts a short sandbag stacking animation for the machine gunner. Idle field medics and engineers now and then check the radio. A move order starts walking during the stow animation.

In standard mode infantry eject brass, with shorter cases for the pistol. Fallen helmets roll separately and reveal crew cuts. Bodies, fragments, dried blood, magazines, brass, spent cigars and cigarettes and fallen snakes stay for the session. Treatment clears stains on living soldiers. Station resets, mode changes and leaving the map can clear remains. Long range sessions can use more memory as objects accumulate.

## Gunplay
Small arms wear sandbags down slowly (`bagWear` in gun.js): about 80 rifle rounds a bay. At three quarters damage the bay looks torn but still gives full cover. Explosives break it as before. An AT rocket also hurts enemies beside the impact, up to 55 damage close in and nothing past 3.5 m (`rocket` in gun.js), and it spares its own side. AT splash on the Test Range has buttons for a direct hit and a near miss. A tank shell leaves soot on a building wall it bursts beside. Enemies who lose sight of you search for 30 seconds before walking back (`searchTime` in reactions.js). `node tools/sim.cjs ranch 43 --reactions --cover` checks these rules.

Small-arms hits on infantry use the current pose. Head hits deal 1.2x damage, torso hits 1x and limb hits 0.8x. Damage rounds to whole HP before cover adjustments. Helmets stay on until death. Rockets, explosives and vehicle armor use their own damage rules.

Firearm flashes and both tank muzzle jets follow the barrel sockets through recoil. Infantry shots leave short jets of smoke, with a lingering curl after each machine-gun burst. Water blasters keep their splash effects.
Press R to reload selected infantry after firing. Empty weapons reload automatically. Infantry top up partial magazines after 7 to 10 quiet seconds. Visible enemies delay this except on the range. Returning threats cancel an automatic reload until the old magazine comes out. In Kid's Mode the support hand cycles the blue pump on the water blaster. Press R after firing to watch the pump strokes in Close-up. Partial firearm reloads use 75% of the empty reload time and skip charging. Water blasters retain the full pump cycle. The M1 carbine and M1911 hold 15 rounds and reload in two seconds. The Commander and gunners carry 50-round M249s. Each box gives eight six-round bursts and a final pair. The Commander reloads in three seconds and retains standing accuracy on the move. Regular gunners have 140 HP, move 20% slower than riflemen and reload in five seconds. They fire with wide spread on the move and kneel when firing from a stop in open ground.

### Suppression
Three nearby machine-gun rounds with no more than 0.52 seconds between them suppress infantry. The amber bar lasts 1.35 seconds from the last passing round. Suppression increases shot spread, delays acquiring new targets and slows return fire. Troops can still move on command. The Commander’s M249 and Kid’s Mode equivalents use the same rules.

## Force fire and wildlife
Right-click a red fuel drum to attack it. Ctrl + left-click with infantry to deliberately fire on another soldier or a rattlesnake. Any soldier can also be told to shoot up sandbags with Ctrl + right-click, and the cursor shows what is left of them, as it does on the storage tanks in Last Tide. A new order cancels forced fire. With a Behemoth selected, hold Ctrl and right-click the wall or ground for one salvo. With a Demolitions Expert (AT) selected, Ctrl + right-click destructible cover to fire a rocket at it. Grenades, shells and rockets also wreck parked cars, cars you could have driven and the forklift on Last Tide. Rocket impacts, shells and grenades can clear trees, cacti, small rocks, gravel, brush, field walls and sandbags. Mission buildings stay intact.

Two roaming rattlesnakes occupy opposite ends of the dry habitat on each map. The snake pen is separate. Rattlesnakes make short trips between nearby rocks and cactuses on the range, Dry Creekbed and the dry lowlands and plateau of Ambush. They can linger in a coil or slip back under cover. Ctrl-hover shows the picked soldier, snake or demolition target. Rattlesnakes buzz now and then when a soldier is within 15 metres. Wrecked walls leave passable rubble. Props break along their own panels, trees topple away from the blast and boulders split. These effects are in `debris.js`. Map edges have no fences. The land marks them, sawhorses close the roads, and orders past the edge get a red circle with a slash. The Huey on Ambush, flying and wrecked, is `huey.js`. Half-cover corner peeks keep the kneeling legs planted.

## Tactics stations
Open Test Range and choose Overview. Both teams are present at each station. Click the instructor marked with a gold question mark for a briefing. Eight fenced drills share a walking aisle. Tank test and Splash are beside the firing lanes. Breach exposes a guard when you destroy his wall with a grenade or tank shell. Eliminate him to finish. Tank test times selected shooters against a passive tank. Splash fires a single salvo into nine riflemen and records wounds and losses. Reset Splash restores the group. Click the label on the left of a pen to visit or reset it. The active reset control stays on screen when zoomed in. Select a station, position your team, then press Start drill or give an attack order. The Overwatch patrol starts when the rifleman enters Overwatch. F selects the current team. The original ten lanes still require fire orders. The new drills allow live opponents and casualties.

- In the tutorial, right-click the low half of the wall first, then right-click the opposing rifleman. The taller half provides full cover. In the armor drill, right-click the tank with each rifleman before advancing.
- In the test range, Cover pairs two riflemen. Damage, health, aim and the difficulty setting are the ones the missions use, here and in every other drill. The one exception is the tutorial's Suppression drill (`trainingFloor`, `duel`). In the open and Behind cover restart the same duel at the same distance, changing only the wall. Automatic cover seeking and retreats are disabled in this drill. Both soldiers use the same stationary reaction time and start facing each other. The briefing shows who fired first.
- Grenades pits one rifleman against three opponents behind a tall wall. Press G and click the gold ring.
- Crossfire pits two machine gunners against each other. Engage from the low wall, then send your rifleman around the tall wall to the gold ring as the gunner starts firing. Enemy gunners finish a burst on a target that remains visible and in range.
- Crouching cuts base shot spread by about 16% compared with standing. Overwatch makes soldiers crouch and removes the normal reaction delay when unsuppressed. The drill measures time from first contact to first shot. Press O or use the Overwatch button to start the patrol. Reset for another run.
- Extraction starts a wounded rifleman outside cover. His first move starts the firefight. Move him behind the wall to receive treatment.
- Bounding pairs a machine gunner with a rifleman against two defending machine gunners. Press Start drill and wait for both enemies to show Suppressed. Right-click the gold ring with the automatically selected rifleman. The drill records his health on arrival. Use MG hold fire before starting to compare an unsupported run.
- Armor starts three riflemen following a Behemoth. Right-click the gold ring. The tank calls out “Protecting” and limits its speed to the slowest attached infantry even when ordered to move alone. The Behemoth reaches 4.5 m/s in four seconds on a straight run. Riflemen run at 3.55 m/s. The infantry follow inside the width of the tracks and kneel behind the rear deck when it stops. The two outside escorts lean around the tracks and fire as the tank advances when they have a clear shot. Moving increases shot spread. Stop the tank for better accuracy. The center escort stays low and holds fire until moved out of formation. Tank armor and wrecks block small-arms fire in both directions. Move a rifleman to a flank for a clear line of fire. Give the tank a direct attack order to fire. An individual move order breaks formation. In-range attack orders keep the escort in position. To rejoin, select up to three infantry and right-click the friendly tank. This works in Ambush too.

## Squad control pens
A second row on the south side of the Test Range teaches the newer controls: Tab + camera, Group cover, Line up, Spread out, Hold Fire, Auto watch and Order queue. Click a pen's label or its button to begin. The instructor says each step, beside the pen where he does not cover anyone, and the mission panel repeats it. A gold arrow points at who to select or what to click, without selecting for you. Reset starts the pen over. Pens with enemies finish when the enemies are dead, and the others when the last step is done. A tick by the name marks a finished pen until you reset it. In Spread out, Blast bunched up and Blast spread out set off the same grenade on both formations. The Auto watch pen switches Auto Overwatch on for its own soldiers only. Phones leave out Tab + camera and Line up, which need a mouse.

The pens are in `pens.js`, one list of steps each, built on the same drills as the older pens. `node tools/sim.cjs range 43 --lessons` plays them all. To add a pen, push another drill with `steps`. The squad-up pens fill the row at z 56. For another row, raise `rangeSouth` in game.js again. On the Test Range panel, Control pens switches between the older drills and both rows of pens. The tutorial does not use these pens yet, because it switches off drawn lines, Hold Fire, Auto Overwatch and the order queue.

Destroyed tanks settle into darkened steel wrecks with patches of oxidation, with flames near the turret for 30 seconds and smoke for two minutes, thinning during the second minute. The firing lanes still replace casualties after seven seconds. Kid's Mode uses sleeping tanks instead.

A second hit within 1.6 seconds can trigger a warning. Below 40% health a soldier can call to a medic who sees him. Spotting uses sight range, even outside firing range. Call-outs are text above friendly infantry. Scripted lines and retreats take priority.

## Squads
In every mission and the Test Range, but not in the tutorial. Select two or more units and press U to tie them into a squad. A click, tap or box on any member selects all of it. Double-click, Tab or a roster button picks one soldier, and U then takes only him out. U on a whole squad splits it up.

A squad moves in a wedge, line or column that faces the way it is going, with Medics and the Commander at the back and tanks in front. Y changes the shape, even on the way somewhere. In cover or on Overwatch the squad keeps its places until its next move. Rings under the pointer show each place. Same speed sets one pace so that everyone arrives at the same time. Overwatch when stopped puts that squad on Overwatch when it stops. Spread out and Hold Fire work on the squad, and with Hold Fire a shot at one member lets all of them shoot back. Orders into cover use the normal cover rules. Several squads ordered together go side by side. A new squad starts with the settings used last, until the page is reloaded.

A queued move draws one line for each unit, to the place it will stand. Opening or resetting a drill switches queueing off, so its orders are carried out at once.

Five pens teach it: Squad up, Squad shapes, Same speed, Squad Overwatch and Two squads. The code is in `squads.js`, and `canSquadUp` decides where it is available. Ambush keeps the numbers of its four lost squads, so any other squad there starts at 5. A squad ends when one soldier is left. `node tools/sim.cjs base 43 --squad` tests squads in a mission. `node tools/sim.cjs range 43 --lessons --squads` tests this row and `--controls` the other.

## Test Range
Choose **Test Range → Snake pen** to watch two rattlesnakes coil and shelter under rocks or inside a hollow saguaro. Try 0.25× speed and Q/E for a closer look. Ctrl-click the cactus with a Behemoth to destroy it. Reset snakes restores both snakes and their shelters.

Open Test Range on the main menu. Choose Neighbors to inspect the campaign's civilians and sailors. Their painted models are packed in models/npcs.js. Choose Zoo for the animals. Choose Arcade and click the cabinet to play a tiny Dry Creekbed. Choose Awebo pen and right-click inside the fence to visit the twelve ptarmigans. Up to three defenders can call at once, with staggered starts. Dummies selects the five left lanes. Blues selects the matching squad on the right facing four passive riflemen and a Behemoth. Press 1 through 5 for the rifleman, gunner, medic, Commander or Behemoth. Close-up smoothly lowers the camera to frame the selected model. Wheel zoom keeps the current angle. Rotate with Q and E and use the wheel to zoom. Specialists selects the Scout, Engineer and Demolitions lanes. Overview returns to all thirteen lanes.

Right-click a range target or Blue unit, or use Fire lane to order each selected unit to attack its assigned target. Fire 10x assigns the gold endurance targets with ten times normal HP. Watch ammo and reload time above selected infantry. Cease fire cancels the selected orders. Each 100 HP bullseye folds down at zero and resets two seconds later. Blues respawn after seven seconds. Firing requires a new order. The green practice patient loses 50 HP three seconds after reaching full health. The left medic walks over to treat it. Troops are protected from damage in practice.

Run node tools/sim.cjs range to check the thirteen lanes, patient, suspension clearance and turret rotation.

### Humvee
Choose Humvee on the Test Range for a yard with an empty Humvee, five soldiers and hostiles who don't shoot back. It holds four people and a gunner. Select soldiers and press **Load driver**, **Load gunner** or **Load passengers**, and they walk over and take that seat. Or right-click the Humvee: the first drives, the second takes the roof gun and three ride. A man alone who was not given a seat drives, then moves up to the gun when it stops. With the Humvee selected, **Driver** and **Gunner** show who sits there, and pressing one puts the next man in that seat. Right-click the ground to drive and a hostile to fire at him. Climb out empties it. If it is destroyed, the crew is thrown clear and hurt.

The code is in `vehicles.js`. `spawnHumvee(x,z,yaw)` puts one on any map. `loadSeat('driver')` (or `'gunner'`, `'passenger'`) sends the selected soldiers to that kind of seat, and `giveSeat(u,'driver')` swaps people inside. Another vehicle needs its own model and a kind with `seats`, `speed` and `shoot`. `parkedGun(root,paint)` is the same gun for a Humvee nobody drives. `node tools/sim.cjs range 43 --vehicles` checks getting in and out, driving, the gun, the wreck and the reset.

## Tank Test map
A temporary map under Mission Select, Universal Maps. It parks the 12 light tank concepts Matt kept and every past Behemoth in rows, with soldiers, tanks and walls to shoot at to the north. A plain number drives itself. A number ending in B needs an Engineer: select one, then click the tank to climb in, and use Climb out to leave. Everything is in `tanktest.js`: `STATS` holds each tank's speed, range and gun. The rest of the game reads those through `u.kind`, which this map and the Norther on Dead Air set. `node tools/sim.cjs tanks 43` drives and fires all of them. Dead Air builds its Norther with `buildMech` and runs it with `live`, so `tanktest.js` and `mechs.js` must stay even if the map goes.

The two front rows are walking mechs (`mechs.js`): eleven designs, each in a self-driven version and a crewed one with a pilot beside it, except the Norther, which is crewed only. Select any soldier and right-click a crewed mech to climb in. The Brahma and Maverick have a **Charge** button. The Humvee stands east of them with five soldiers.

## Big Battle Test
The first Campaign 2 test map, under Mission Select, Universal Maps. It is listed twice, once for each way to set up a base: `mission=bigbattle&base=trucks` and `&base=mcv`. The game is in `bigbattle.js` and the models are in `battle-kit.js`. Click a building to open its tab; the button pictures are taken from the models when play starts. Prices, build times and health are in `PLANS`, `GUNS` (defenses), `TROOPS` and `ARMOR` at the top of `bigbattle.js`. Play the opening with `node tools/sim.cjs bigbattle 43`, add `--mcv` for the other base, and `--war` for four more minutes of raids.

## Difficulty and enemy reactions
The difficulty slider in Settings changes the HP of your squad: 20% more on Easy, 20% less on Hard. Enemies who are shot at always react. They kneel, go prone, run for cover, fall back, warn nearby soldiers or charge, depending on health, distance and cover. Once they are in contact, nearby enemies settle on one plan and one of them calls it out: get to cover, form up, push up, search, hold or fall back. A near miss from one bullet can take a moment to register. A second one always counts, and so does any blast nearby. Nobody stays standing in the open after a grenade. The code is in `reactions.js`. Run `node tools/sim.cjs ranch 43 --reactions` to check it on any mission, add `--blast` for grenades, and add `--easy` or `--hard` to change the difficulty of a run.

Almost every building on every map can be entered. `houses.js` holds the walls, doors, stairs, furniture and see-through view, and `townHouse` lays out the five on Dry Creekbed. `openCabin` opens the smaller ones the maps share, and `openShell` starts any other. Soldiers open doors in their way and the doors shut behind them. Clicking a door sends the nearest soldier to open or close it, and garage shutters and hangar doors only open that way or by the button beside them. Outside stairs, control towers, storage tanks, the Last Tide lighthouse, cranes and gas spheres, and the Twin Falls lift bridge can be climbed. The roof and the walls facing the camera clear while one of your soldiers is inside, stands at an open front door, or can see an enemy inside. Upstairs in the diner, the floor below stays closed, and with soldiers on both floors the upper one turns half clear. Upper floors are towers with a collision grid of their own (`storeyOf`, `inStorey`). To add a building to another map, start with `openHouse`, add walls, rooms, doors and furniture, and end with `finishHouse`. `node tools/sim.cjs dry 43 --houses` walks into every room and works every door and stair. Vehicle glass follows the same See-through windows setting (`glassSetting` in game.js), and `carCabin` in scenery.js draws the seats, dash and wheel behind it.

Run `node tools/sim.cjs <map> 43 --roads` to list anything solid standing on a road, track or stream. It fails if a building is on one.

## Skirmish behaviour
Stationary soldiers check for cover every 0.45 seconds. Engaged soldiers prefer free positions within 3.9 m with protection toward the target and a clear line of fire within 10.6 m. Move orders and Overwatch take priority. An enemy who sees a teammate hit within sight range investigates the incident unless already engaged.

Dropping below 20% HP triggers a single retreat and breaks Overwatch. The soldier searches behind the front line for protective cover within 8 m, or runs away from the threat if there is no safe slot. A new direct order overrides the retreat. Watch for Falling back! over the unit.

## Texans 02 / Ambush
If your browser blocks autoplay, click Begin mission to enable sound. Spoken lines follow the speaker overhead. After the opening fight, the Commander calls for regrouping and a separate hint explains healing with C. Approach each of the four rotating gold stars and the wounded machine gunner marked by a red exclamation point within 9.5 metres. F selects the whole force. Medics carry a 1911 and a canvas pack. The stitched holster and slim radio pouch ride on opposite hips. Gunners carry a belt-fed M249. Medics approach within arm’s reach and perform a treatment animation. Each medic restores 30% of another nearby infantry unit's maximum HP every 6.5 seconds, including other medics. Press B with the machine gunner selected to deploy sandbags that can be breached section by section facing his weapon. Order infantry to the bags for low cover or across them to climb over. Click a retreating unit or its Falling back! label and give a new order to cancel retreat.

Select a medic to mark wounded allies in green. Hovering over a patient highlights their model, and the green highlight briefly confirms a treatment order. Right-click a patient to prioritize one treatment at any distance. Shift + right-click more patients to treat them in order. The medic follows each patient, skips anyone already healed or lost, then resumes automatic care. A new move order cancels the queue.

Infantry sidestep moving friendly tanks and can resume their previous route. Give a new order to interrupt a sidestep, medic approach or treatment. Overwatch holds position.

The convoy starts with a wreck. Use the tree trunks for cover and stop behind the cargo truck before the climb to refill grenades. Outside escorts can take short lateral steps to clear the hull when firing. The middle escort stays down. Find the operational Behemoth with one of the squads. Both barrels fire together and the turret tracks enemies independently while driving. Audio becomes available after the first click or keypress inside the mission. Approach the plateau via one of five switchback trails. Blue tanks guard the approach and must be visible for 1.25 seconds before firing. Keep the Commander inside the outlined helipad for two uninterrupted seconds with no active enemy within seven metres. Other units cannot start or maintain the countdown. Red exclamation marks warn of both tanks. The objective log tracks progress and the optional task of eliminating every enemy. Losing the Commander ends the mission after one second. Press Space to skip the pickup once it starts.

Press C or click Cigar to restore up to 90 of the Commander's 180 HP over 12 seconds. Taking damage or acquiring an enemy halves the remaining healing once. The Commander finishes that amount hands-free over at most two seconds and drops the cigar. You can activate it even at full health. The 30-second cooldown starts on activation. In Kid's Mode, C draws the bubble pipe and blows bubbles with the same healing and cooldown.

## Texans 01 / Dry Creekbed
Blue has cut the relay ahead of the Commander's convoy. Follow the road north through a 63 × 92 m map. A dry wash runs the length of the west side, below the level of the road. Keep the medic alive for the optional objective.

1. Walk up the south road and reach the gold star at the squad's Humvee. Three riflemen and a medic join you. 
2. Stop in the ring behind the cargo truck. A soldier steps up to retrieve the fuse. The truck carries no grenades. Fight through the roadblock or follow the wash west of the highway, where a rattler guards a clutch of them about halfway up. Wrecks and ice lockers block sight. Sandbags provide low cover.
3. Flank the gunner guarding the north relay or lob a grenade over the wreck to destroy his sandbags. Restore the relay to warn the convoy. One soldier takes six seconds in the ring. Each additional soldier adds 50% to the repair rate. Leaving the ring or an enemy within four metres pauses progress. Any squadmate can finish the job.

On group moves with other infantry, medics prefer the back row relative to the direction of travel. Explicit cover, attack and solo orders take precedence. They can still move forward to treat a casualty.

- Left click or drag to select, Shift to add, F for the full section. Double-click a unit to select every unit of its type on screen.
- With a soldier selected, hover over a visible opponent to see the targeting brackets. Right click to move or target an opponent. Settings has Left-click orders (Classic RTS) for players who prefer the left button: with a unit selected, left click moves or attacks, and right click clears the selection. Hold Shift to add waypoints to a move already under way.
- Riflemen choose targets, reload and seek nearby cover automatically. A low wall helps when it is between you and the shooter.
- Right-click on cover to reserve positions along the same edge. Click the middle of a wall to hold there, or click a corner to peek. Ground orders near tall cover stay put until a threat appears. Riflemen crouch behind low walls and stand with their backs to buildings. The half-filled amber shield marks crouching cover and the full mint shield marks standing cover. Corner positions allow soldiers to lean out. Hover to preview the exact surface. Bullets can pass over low walls and around corners.
- A group sent to cover stays on one side of it. Anyone the wall has no room for takes other cover close by that faces the same way, or waits in a ring behind it. Clicking a face chooses that face. The top of a wall or a row of sandbags could mean either side, so enemies in view decide. The rules are in `coverSide` and `coverSpares` in game.js.
- Hold the right mouse button and drag to draw a line for a group to form up on. A short line makes several ranks. Hold Shift to add it as a waypoint, Esc cancels. Not available with fingers or in the tutorial.
- H or Hold Fire keeps the selected units quiet until they are hit or narrowly missed, then they shoot back for 6 seconds (`returnTime`). Attack orders still work. Two amber bars by the health bar mark them.
- Auto Overwatch puts soldiers on Overwatch after a second standing still. The button switches it for the selected soldiers only. Auto Overwatch by default, in Settings, decides for everyone whose button has not been used, and starts off (`autoOn` in game.js). They react at once but do not run to cover. Medics still treat and nobody blocks a tank.
- Weapon range line is on by default, with its switch under Cheats and debug. It draws the reach of the selected units in the same style as the grenade range. Walls and hills can still block a shot inside it.
- Press O or click Overwatch to cancel movement and hold the exact position. Look for OW above the health bar. A target order keeps the hold. Toggle O again or issue a ground move to release.
- Overwatch keeps the weapon raised and removes the awareness delay. The soldier still needs to turn, aim and reload. Kneeling lowers the hit volume by 46 cm and reduces its radius from 34 to 30.5 cm.
- Moving infantry can fire up to 95 degrees either side of their direction of travel. Their hips and upper body turn while their feet follow the move order. Retreating soldiers still prioritize escape.
- Both teams take 0.38 seconds to react to a new target while stationary or 0.58 seconds on the move. Any full crouch reduces base spread by about 16 percent relative to standing. Moving increases it by about 71 percent. These initial values are in the handling object in game.js.
- Press G to ready a grenade or balloon. Riflemen carry two each and the Commander carries five. Medics and machine gunners carry none. One is spent at release. A fallen carrier with ammunition left has a one-in-three chance of dropping a single pickup. Walk over its small gold ring to collect it. A close blast can break apart a fallen soldier in standard mode. If the thrower drops below 20 HP, automatic retreat waits until the throw or cancellation finishes. A new order or recovery to 20 HP clears that retreat. The soldier continues along the current route while the range circle and arc update. Clicking a valid target pauses movement for the throw, then the soldier resumes the route unless retreating. Among available carriers, a soldier in range takes priority, then the one nearest the cursor. Click inside the dashed line (12.5 m for the Commander, 8.75 m for riflemen) to throw or cancel with Esc. The inner 1.2 m circle has maximum effect, falling to zero at the 3.3 m edge. Friends can also be hit. Full walls block the blast. Red previews indicate a blocked throw. Click an amber target to move the thrower into range and throw at that point automatically. Esc cancels the approach.
- WASD, arrows or holding the middle mouse button pan, Q and E smoothly rotate in 45° steps, wheel zooms, Space centers, Tab selects the next soldier (Shift + Tab the previous one) and slides the view only far enough to bring him into the middle half of the screen, Esc pauses. Click the minimap to jump. Drag the speed slider to 0.25x, 0.5x, 1x, 2x, 3x or 4x. Terrain outside friendly sight is shaded.

Run `node tools/sim.cjs range --compare 100` for 100 open and 100 covered duels. Run `node tools/sim.cjs ambush 43 --intro 60` to verify the live opening at 60 simulation steps per second. The opening protects the Commander at 50% HP until control returns. Add --god to check that the opening also ends in god mode. If one enemy is left after 8 seconds, the squad may shoot him, and anyone in the convoy who survives joins the player.

## Shared visual effects
The loading screen turns `art/loading-snake.webp`, a top-down picture of the in-game rattlesnake, while a map builds. CSS turns it, so it keeps moving while the page is busy. The markup is in `tools/mission-shell.html`, and `tools/build.cjs` puts the picture inside mission.html. Running and prone poses are in `motion.js`.

The menu animation comes from the range's rattlesnake and the portrait map. After changing the snake, rebuild mission.html and run `node tools/export-rattler.cjs` from FreshStart to refresh all 64 frames. The exporter uses local Chrome. Set CHROME to override its path.

Run `node tools/sim.cjs range --stains` to test localized hits, drying, medic treatment and mode changes. Run `node tools/sim.cjs range --drills` and `node tools/sim.cjs ambush 43 --impact` for the grenade and tank cases.

## Source
This standalone build uses Three.js r128, with its MIT license under vendor. No local server, account or old game installation is needed. The station, roadside and cover are blockouts. The enemy uses the same infantry rig with a blue team slot. The additional soldiers share the infantry rig. behemoth.js builds the tank with separate suspension, tread loops, turret and gun assemblies.

The new rifleman is a traced, skinned 3D mesh. Front and rear landmarks and the profile in art inform the mesh and UV map. Depth and unseen details are inferred. The body and carbine share a 1024 px atlas. The separate team slot allows faction colors. The hand carries the weapon. Projected textures can stretch at the sides and hands. The GLB animation timeline contains idle frames 1–31, running 32–62 and recoil 63-76. Back and side falls occupy frames 77-119, 120-154 and 155-189 with independent leg timing. The seated nap uses frames 190-254. The mission uses frames 256-316 to draw, hold, release and recover. The prop is authored in tools/frag.py and exported to models/Frag.blend and models/frag.glb. The mission adds weight shifts, glances, stretches, occasional cigarettes and action blends at runtime. The turntable previews the baked clips.

Models are in models/Rifleman.blend and models/rifleman.glb. Back up manual edits before rerunning tools/rifleman.py with Blender 5.3 from this directory. This rebuilds the Blender source, atlas, GLB and review renders. Run node tools/embed.cjs after replacing the GLB to update the offline payload. The game and viewer share this payload. Run node tools/build.cjs after changing the payload, mission scripts or tools/mission-shell.html. This regenerates the standalone mission.html.

Run `node tools/sim.cjs combat 43 --noise` for hearing, `node tools/sim.cjs ambush 43 --crowd` for crowded movement and `node tools/sim.cjs range 43 --radio` for moving during radio checks. Range checks also include `--bags`, `--remains` and `--climb`.

Run node tools/sim.cjs from this directory to check a deterministic route through the mission without rendering. Run node tools/sim.cjs field to test repair progress, interruptions and landings. Run node tools/sim.cjs tactics to check camera motion, cover, reaction times, muzzle position and Overwatch. Run node tools/sim.cjs dry 43 --squad (any map works) for group cover, drawn lines, Hold Fire and Auto Overwatch. Run node tools/sim.cjs corners for shield, targeting and sightline tests. Use node tools/sim.cjs combat for grenades, witnesses and the wall constraint, and node tools/sim.cjs battle for 24 units and FPS counter checks. Add --kids to any of those four checks for water play.


Run node tools/sim.cjs motion to check stride continuity and movement through a bend. Run node tools/sim.cjs ambush 43 for the full second mission, append --kit to check weapons and grip, --systems to check the tank, sandbags, retreat and medic behavior, or append --recovery to check healing and interruption.

## Relay fuse

On Dry Creekbed the soldier who takes the fuse from the truck carries it on their pack, with a fuse badge above their health bar. Only they can repair the relay. If they fall, the fuse drops and any soldier on foot can pick it up. An order into the gold ring sends the carrier to the panel itself. If an enemy hidden behind the mast is stopping the repair, the carrier says so, the relay is marked CONTESTED and phones show the reason without opening the mission panel. The code is in the Relay fuse section of `creek.js`.

## Order cues

Point at a place where standing somebody finishes an objective or works an object and a green double ring marks where he will stand. The label says what the order does, such as "Right-click to turn the west pump valve". The order sends the nearest selected soldier who can do it to that spot, and the Commander last. If nobody selected can do it, the label says who is needed. The ring and label stay at the end of his path until he gets there. The garage button on Porch Lights and the hangar button on Dead Air are pressed by a soldier too.

`cues.js` holds all of it. Every `holdSite` and supply case is a task by itself, and a mission adds others through `tasks()`. `node tools/sim.cjs <mission> 43 --cues` carries out every task on a map.

## Patrols

`patrolUnit(unit, points)` in `campaign.js` sends a soldier round a loop of points at a walk. At each point he stops for a few seconds to look about or stretch, and at about one stop in eight he smokes, except in Kid's Mode. He runs and fights as usual once he sees or hears somebody. Pass `true, true` after the points for a patrol that should run, as on Dead Air's runway. Patrols that go one way, such as attack waves, always run. `strollSpeed` in `motion.js` is the walking speed. `node tools/sim.cjs locks 43 --patrol` checks the speed and the stops.

Twin Falls reaches further south than its other sides (`fieldSouth` in `game.js`), so the squad starts out of sight of the planning tent. The tent, the pump houses and their ground are in `locks.js`.

## Unit introductions

A new kind of soldier is shown at work on the mission where he first appears. `scenes.js` holds the scenes: the Machine Gunner on Ambush, the Scout on Last Bus and Demolitions on Fort Switchback. Each has a switch in `unitScenes` at the top of the file, so set one to `false` and rebuild to drop it. scenes=0 in a mission address turns them all off. During a scene only its cast moves, your units stop, nobody on your side can be hurt, and Space or a tap skips it. The attacks and the convoy on Fort Switchback wait for the scene. Its Demolitions soldier stays with the squad. The Machine Gunner on Ambush joins and says his line as soon as his scene ends.

On Twin Falls the Behemoth starts at 80% HP and the Engineer takes the wrench off his bag and repairs it. Every Engineer uses it on armor (`giveWrench`). On Ambush the Commander still lights his cigar only when you press C, and the button blinks until then or for 9 seconds.

`node tools/sim.cjs ambush 43 --scenes` plays and checks a scene. It also works with ranch, base and locks, and with --skip and --kids. Every other scripted run leaves the scenes out.

## Climbing and towers

`route()` compares walking around low cover with climbing it, and takes the quicker (`quickRoute` and `climbCost` in `game.js`). `towers.js` holds places soldiers can climb: the fire watch tower on Ambush, the overlook on Fort Switchback and the storage tanks on Last Tide. `addTower()` takes a line of points from the ground to the floor, standing places and any roof that should fade. Range and sight from a tower are measured along the ground, with a boost (`towerRange`, `towerSight`).

## Roofs that clear

`roofView(x, z, w, d, ways)` in `missions.js` says when a building the squad can enter should lose its roof: someone can see in through one of the `ways` in, stands within 1.6 metres of the walls, or has spotted an enemy inside. It holds for 0.8 seconds after the last look. Use it for any new building people can walk into.

## Zoo

`zoo.js` puts every flavor animal in one yard west of the snake and awebo pens: cow, dog, Bigfoot, fish, frogs, pelicans and crabs, with a rifleman whose grenades do not run out. It is an ordinary drill, so **Reset Zoo** works like the other resets and brings every animal back. `quarry` in `animals.js` puts an animal on the list that clicks, bullets and blasts look through, and `burst` takes one apart. Koi and frogs come from `pondKoi` and `pondFrog` in `falls.js`, so those in Twin Falls can be shot too. `rangeWest` in `game.js` is the west edge of the range. Check it with `node tools/sim.cjs range 43 --zoo`.

## Bigfoot

`sasquatchModel` in `bigfoot.js` builds Bigfoot for Fort Switchback, the zoo and any later map: one furred skin over a jointed body, with `silver` for an old grey-backed one. The motions are poses, applied with `apply` and blended with `mix`: `idle`, `run` (add speed × time ÷ `stride(speed)` to its phase), `lean`, `roar`, `smash`, `swipe`, `leap`, `hold` and `die`, which takes one of the names in `deaths`. `apply` moves the shoulder blades with the arms; code that turns the arms itself calls `shoulders()` afterward. `ember` lights the eyes red. The first one takes about half a second to build, so make it while the map loads.

## Shore life

`shore.js` adds eleven brown pelicans and eighteen crabs to Last Tide. They join the `awebos` list, where `wild` means stray rounds count as well as ordered ones. `startleNear` tells them about gunfire and blasts. Perches and crab spots are listed in `shoreLife`. Both animals are built from a few broad flat facets by `facets`, about 1,000 polygons each, and `bendNeck` bends a pelican's neck through its joints. Splashes and deaths use the shared effects and their dice, so a seeded battle can play out differently than before they were added. Check them with `node tools/sim.cjs harbor 43 --shore`. To remove them, delete the file, its script tag in `tools/mission-shell.html`, its name in `tools/sim.cjs`, the `shore` lines in `harbor.js` and the `--shore` block in `tools/harbor-test.js`.

## Norther strongpoint

`strongpoint` in `radar.js` builds the walls and the jammer on Dead Air, and `garrison` places its defenders: two machine guns on Easy, four on Medium and Hard, and a bazooka on Hard only. Hangar 1 is taller than the others (`tall` in `hangar`). `node tools/sim.cjs radar 43 --fort` plays the assault. Add `--foot` to try it without the Norther, or `--wreck` to check that the pilot is thrown clear.

## Hangar S-4

`quietHangar` and `sportModel` in `radar.js` build the hangar beside the north end of Dead Air's runway. Its doors and button face north, and the button only answers when the camera is turned to that side. Right-clicking it sends the nearest soldier to press it. `node tools/sim.cjs radar 43 --hangar` checks it. The doors slide inside the wall.

The LARK and KITE control rooms have doors (`swingDoor` in `missions.js`) that open for anybody on foot and shut behind them. A block with `door` set stops sight and bullets while it is shut, but never feet, so routes ignore it. Their roofs clear only for somebody inside or looking in through an open door from close by. `node tools/sim.cjs radar 43 --doors` checks this.

## Arcade cabinet

`arcade.js` puts a cabinet beside the neighbors on the Test Range that plays a tiny Dry Creekbed. `tinyCreek(canvas, demo)` is the whole game, and with `demo` set it plays itself on the cabinet's screen. The left stick or WASD moves the leader, and he shoots only where the player aims, with the mouse button held. G or Space throws a grenade at the crosshair. On a phone each thumb is a stick. In the Dead Air barracks it works like the hangar button: a right-click sends the nearest soldier to the spot in front of it. To remove it, delete the file, its script tag in `tools/mission-shell.html`, its name in `tools/sim.cjs` and the lines that mention `arcade`.

## Sound range

`soundrange.js` adds the Sound range board to the test range, with a pad for every sound. It is a debug tool. To remove it, delete the file, its script tag in `tools/mission-shell.html`, its name in `tools/sim.cjs` and the lines that mention `soundRange`. Looping sound levels are in `bedLevels` in `sounds.js`.

## Rifleman

The rifleman and carbine total 4,794 triangles. Seventeen body joints drive the infantry rig and two independent rigid hinge joints drive the helmet straps during running. Choose Run in rifleman.html to see them. Shoulder holds the raised pose for inspection. Use node tools/validate.cjs to verify the exported hinges.

Mr. Bell’s selection line uses the supplied MasterWayne-Fixed.wav, copied to audio/MasterWayne.wav.

The six ptarmigan calls in audio/ were isolated from the supplied recording at https://www.youtube.com/shorts/SC_0XrwOQjA. They are used with permission. The offline build embeds the WAV files.

Gunshots, reloads, explosions, water and other effects are edited from public domain (CC0) recordings on OpenGameArt: [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library), [Gun reload sounds](https://opengameart.org/content/gun-reload-sounds), [Gun Reload Sound Effects](https://opengameart.org/content/gun-reload-sound-effects), [Handgun Reload Sound Effect](https://opengameart.org/content/handgun-reload-sound-effect), [Shotgun Reload Sound Effects](https://opengameart.org/content/shotgun-reload-sound-effects), [25 CC0 bang / firework SFX](https://opengameart.org/content/25-cc0-bang-firework-sfx), [100 CC0 SFX #2](https://opengameart.org/content/100-cc0-sfx-2), [40 CC0 water / splash / slime SFX](https://opengameart.org/content/40-cc0-water-splash-slime-sfx), [150 Combat Sound Effects](https://opengameart.org/content/150-combat-sound-effects), [Fireplace Sound Loop](https://opengameart.org/content/fireplace-sound-loop). The rifle, DMR, shotgun, machine gun, rocket launch, magazine, and bullet impact clips layer those recordings with low thumps and air made for this game, so about 40 to 50 percent of a shot's energy sits below 200 Hz. The objective notice (`notice`) was made for this game. The tank gun (`tank1`, `tank2`) is the game's original synthesized shot, saved as clips. The rattlesnake's rattle (`rattle1` to `rattle3`) is cut from a public domain [U.S. Fish and Wildlife Service recording](https://soundbible.com/237-Rattlesnake-Rattle.html), with all three takes normalized to the same loudness (-21 LUFS). The fishing reel (`reel`) was made for this game. The boat horn on Last Tide (`boathorn`), the bus horn on Last Bus (`bushorn`), the train horn on Dead Freight (`trainhorn`), and the Morse code on Dry Creekbed and Dead Air (`signal`) are trimmed and leveled from clips supplied by the project owner in `AudioAssets`. The clips' own tags name their publishers: Effecism for the boat horn, Free Sounds Library for the train horn, and Free Effects For Clips and Ambient Music and Sound for the Morse code. The bus horn file has no such tag. The bus pulling away (`busleave`, from [Truck Idle And Pull Off](https://soundbible.com/1116-Truck-Idle-And-Pull-Off.html)) is a recording by Mike Koenig, used under [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/) and trimmed, faded and leveled for the game. Run `node tools/soundbank.cjs --unpack` to write the clips to `audio/fx`. After adding or replacing one, run `node tools/soundbank.cjs`, then rebuild. Loudness and which clips a sound picks from are listed at the top of `sounds.js`.

The Bigfoot sounds are edited from more CC0 recordings there: [Gorilla Sounds](https://opengameart.org/content/gorilla-sounds), [CC0 Deep Monster Roar](https://opengameart.org/content/cc0-deep-monster-roar), [80 CC0 creature SFX](https://opengameart.org/content/80-cc0-creature-sfx), [80 CC0 creature SFX #2](https://opengameart.org/content/80-cc0-creture-sfx-2), [100 CC0 metal and wood SFX](https://opengameart.org/content/100-cc0-metal-and-wood-sfx) and [Crickets Ambient Noise](https://opengameart.org/content/crickets-ambient-noise-loopable). None is a claimed Bigfoot recording: the known ones are under copyright. Matt may supply real ones later. To swap a sound, run `node tools/soundbank.cjs --unpack`, replace its file in `audio/fx` under the same name (`knock1` to `knock3`, `whoop1`, `whoop2`, `howl`, `beastroar1`, `beastroar2`), run `node tools/soundbank.cjs` and build. Check a recording's terms before it goes into a shared copy.

## Field model workflow

Use photos for proportions and construction details. Match the rifleman’s facets, painted shadows and texture scale. For a new family of assets, generate one reusable sheet using the existing soldier art as a style guide. Reuse models/field-atlas.png for cloth, faces, straw and painted metal. Check silhouettes at gameplay zoom, then inspect joints, soles and texture seams in motion up close.

## Updating models

Use the same model builder for missions, menus, editor previews and playtests. When replacing an asset, search the live scripts in tools/mission-shell.html for older builders and inline copies, including scenery. Preserve intentional historical range exhibits. Update sharedModels in tools/build.cjs for new shared placements. The build checks known references each time. Do a full duplicate review every fifth release and when replacing a model.

## Speed and naming

Scenery that never moves is joined into fewer meshes: `layPlots` splits a scattered batch into square plots so only those in view are drawn, `weld` joins plain painted parts into one mesh, and `trimShadows` skips shadows of parts under about 5 cm. The story's enemy is the SSF. Text goes through `foeText` in game.js, which calls them the blue team in Kid's Mode, so a nickname can be added there later. The Blue faction tab on the menu keeps its name.
