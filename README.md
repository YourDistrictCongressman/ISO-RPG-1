# Orange Alarm

## Play on Windows

Open Play/Orange Alarm.exe. Keep the assets folder and both DLLs beside it. This is a local development build for 64-bit Windows. No compiler is needed to play.

- **Field training** opens ten stations culminating in a live skirmish. Start by pressing C to heal. Use Skip station to jump ahead.
- **01 Ambush** begins with an opening encounter. Wait for the commander to speak before issuing orders. Search the fog for the four squads and the Behemoth, then get the commander to the guarded helipad on the northeast plateau. The outpost gunner is an additional recruit.

Left-click or drag to select. Right-click to issue orders. Hold Shift to queue a route. Pan with WASD or arrows, rotate with Q and E, zoom with the wheel, and press Esc for pause and saves. F12 captures a screenshot. The speed controls are in the upper right.

## Build and edit

The gameplay is an independent fork of the RTS-GAME-1 Bevy prototype. Cargo run starts the source build. Cargo test runs the gameplay suite. The local play folder is a snapshot and needs repackaging after source edits. Audio attribution is in assets.

The active mesh generators and joint animation live in src/models.rs. Models/v01 holds editable GLB snapshots of the red team, with separate rigid parts. Their transforms are in the initial assembly pose. They have no baked animation clips, deforming skins or texture atlases. Blender edits do not automatically change the game. The menu portrait is concept art.

Run the following from the project root to refresh v01 from the source models. Back up any manual edits in v01 first.

    cargo test --offline export_roster -- --ignored --nocapture
    blender --background --factory-startup --python Models/verify.py
