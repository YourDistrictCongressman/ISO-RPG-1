# Orange Alarm / Playtest 2 follow-up / v0.58

Matt's runs established that the campaign is beatable. The four cover traps and the unclear grenade handoff were the strongest evidence of lost player control. I fixed those first. The stepped clock makes these runs useful for checking routes and rules, but the reported 23 minutes of winning runs is a poor target for real-time difficulty.

## Fixes and controls

- Reproduced both Dead Air crate traps and the Copper Ranch and Last Flight Out traps. When the starting cell has no usable exit, the existing route search now looks up to four rings out for a collision-free connection. This avoids repeatedly running a full search. Failed moves give feedback.
- G now previews the closest eligible thrower as the cursor moves. Clicking chooses the thrower. Only that soldier spends a grenade. An out-of-range click still orders an approach.
- Shift + 1-4 saves groups and 1-4 recalls them. Ctrl works where the browser allows it. Unassigned Ambush keys keep their squad shortcuts. The Commander's Stay back toggle favors the rear on group moves without overriding direct orders.
- Ambush squads fit above the map. Fort Switchback inbound warnings clear the objective panel. The terrain continues past exposed edges on the ranch and plateau.
- The cover instructor now acknowledges wounds. The suppression drill calls out the window to move.

## Campaign decisions

| Mission | Change and next check |
| --- | --- |
| Dry Creekbed | The opening briefing explains why the Commander is alone. As a working story choice, Orange Alarm is the Texas emergency broadcast interrupted during the coastal invasion. |
| Ambush | A new briefing connects the convoy to the opening. Moved both tanks toward the approach and marked the gunner optional. Keep the five-second hold while testing the armor placement. A 20-second hold plus a counterattack would change three things at once in mission two. Once secured, extraction hides nearby enemies during pickup without counting them as kills. Orange peel leads toward Bell at the western treeline without giving him a marker. |
| Copper Ranch | Fixed the cover trap and exposed terrain edge. Kept the bird hidden. |
| Dead Freight | The locker hint points to the west fence while leaving the search to the player. |
| Fort Switchback | Three supplies per wave, up from two. An early tip explains the armor and bazooka options. Kept the wave timing. |
| Twin Falls | The gatehouse takes ten seconds to secure, up from three. Skipping the second pump gives enemy armor more time to respond. |
| Porch Lights | Kept the escort rules. Losing every engineer already ends the mission. Try another real-time rush before increasing pressure. |
| Last Flight Out | A bazooka soldier replaces the starting tank. Cut the radio before fueling for friendly armor, or face an enemy tank. Both routes can win. |
| Dead Air | Fixed both crate exits. Retest them with a crowded squad. |
| The Last Tide | Kept the finale's pressure. A deliberate retreat from artillery should stay in force until the player chooses to return. |

## What I would hold back

Try Stay back before adding a once-per-mission medic revival. Revival would change the value of the cigar and require rules for explosive deaths and missions without medics. I would prefer an explicit resume command after an artillery dodge over automatic return. Attack-move is worth a separate pass with tests for breaking contact, taking cover and resuming the route. Named survivors should wait for a decision on campaign saves, casualties and mission replays.

Bell's supplied clips remain in this prototype. Before a public release, review their use or record original lines.

## Verification

Standard-mode simulations covered all ten missions, both airfield choices and the eleven tutorial drills. The trap check exercised four destinations from each of four starts and verified actual movement. Browser checks covered the opening briefings, group recall, a 20-unit Ambush roster and the Fort Switchback warning. These checks do not measure audio, frame pacing or real-time player difficulty.
