# G1488: Eclipse Periscope

A responsive HTML5 Canvas project for a 2D platformer. The project currently
includes a cinematic main menu, navigation screens, an original observatory
environment, a procedural player character, and platform movement physics.

## Run with VS Code Live Server

1. Open this project folder in Visual Studio Code.
2. Install the **Live Server** extension if it is not already installed.
3. In the Explorer, right-click `index.html` and choose **Open with Live Server**.
4. Your browser will open the main menu. Choose **Start Game** to view the
   observatory environment.

You can also open `index.html` directly in a modern browser, though Live Server
is recommended while developing.

## Project structure

```text
.
├── index.html
├── style.css
├── script.js
├── README.md
└── assets/
    ├── images/
    ├── audio/
    └── sprites/
```

The `assets` subfolders are ready for future project resources. The current
observatory artwork and player character are drawn directly on Canvas and use
no third-party art.

## Navigation

- **Start Game** opens the first unlocked level environment preview.
- **Continue Game** resumes the last level opened in this browser. It is
  unavailable until progress has been saved.
- **Level Selection** opens the route list. Locked levels cannot be selected.
- **How to Play** lists the keyboard controls and mouse interactions for
  movement, jumping, pausing, restarting, and periscope rotation.
- **Settings** saves volume preferences, hint preference, and reduced-motion
  preference in browser storage. Audio playback is not part of this phase.
- Use **Return to Main Menu** or the Escape key from a submenu to go back.

Progress and settings use `localStorage` in the current browser. Clearing site
data removes them.

## Phase 3 environment

Opening a level displays a side-scrolling observatory scene with a domed stone
structure, balconies, astronomical instruments, layered night sky, solar
eclipse, moonlight, atmospheric fog, dust, and stone platforms. Background
layers shift subtly with pointer movement to provide parallax; ambient motion
respects the reduced-motion preference. This phase provides scenery and
platforms; movement and collision behavior are described in Phases 6 and 7.

## Phase 4 Canvas engine

The engine uses one guarded `requestAnimationFrame` loop with separate
`update(deltaSeconds)` and `draw()` functions. It caps large frame deltas,
pauses rendering while the page is hidden, and resizes the Canvas backing
buffer to the displayed game area while preserving the scene aspect ratio.

`window.eclipseGame.state` reports the current state. The available states are
`MENU`, `LEVEL_SELECT`, `LEVEL_INTRO`, `PLAYING`, `PAUSED`, `WON`, and
`GAME_OVER`. `window.eclipseGame.transitionTo(state)` validates transitions
and returns `false` for invalid ones. Reaching the lit level exit transitions
to WON; GAME_OVER remains prepared for future gameplay systems. The level
intro's **Enter Observatory** action opens the PLAYING view. Pause or Escape
suspends it; Resume or Escape continues.

## Phase 5 player animation

The observatory scene includes an original Canvas-drawn explorer with smoothly
blended idle, walk, run, jump, fall, and landing poses. In the PLAYING view, use
the animation controls to preview each pose, change facing direction, or show
the character's hitbox. The hitbox remains 26 x 70 scene pixels regardless of
the animation pose.

`window.eclipseGame.player` exposes the available animation names, current
animation and facing direction, the current hitbox bounds, and methods to
select an animation or facing direction. Jump, fall, and landing previews
sequence back to idle. The animation preview buttons do not move the character.

## Phase 6 movement and physics

Use **A/D** or the arrow keys to accelerate and move, and **W**, **Up**, or
**Space** to jump. Jumping is edge-triggered and only works while grounded.
Gravity, horizontal acceleration, speed limits, platform support, falling, and
landing use the same fixed-size player hitbox. **R** restarts the level and
**P** or **Escape** pauses and resumes.

Select either periscope by clicking it in the scene or choosing it in the
gameplay controls. Hold **Q/E** to rotate the selected instrument, or drag it
with the mouse. On-screen hold buttons also provide pointer/touch movement and
jumping controls.

## Phase 7 platforms and collisions

The observatory uses shared platform definitions for both Canvas rendering and
collision: static stone ledges and a floor, a horizontally moving balcony, an
unstable bridge, a narrow perch, and a decorative shelf that is not collidable.
The player uses the Phase 6 hitbox for swept vertical landing/underside checks
and horizontal side collisions. Walking off an edge starts a fall; gaps between
ledges remain open, with the observatory floor providing a lower landing.
Grounded players are carried by moving platforms.

The unstable fractured bridge has a configurable collapse delay.
`window.eclipseGame.platforms` provides read-only platform snapshots, and
`window.eclipseGame.player.supportPlatformId` reports the current supporting
platform.

## Phase 8 periscope rotation

The West Gallery and East Gallery periscopes are independent, selectable
instruments with individual rotation limits. The selected scope is highlighted
in the scene and in the control panel, which shows its angle and the reflected
light direction. Click and drag a scope or hold **Q/E** to rotate it; clicking
empty scene space clears the selection. The faint direction guides describe
light entering and leaving the selected mirror, but do not yet drive a puzzle.

## Phase 9 light and shadow

The sun aperture sends a geometrically traced ray through connected finite
periscope mirrors. Each mirror reflects the incoming vector using its current
angle; stone columns, walls, and solid platforms stop the ray. The eclipse
corona is treated as an extended source: its rays project a moving penumbra and
umbra from the east pillar onto the floor. Beam glow pulses, while the
source-driven shadow boundaries move smoothly. `window.eclipseGame.light`
exposes read-only ray segments, mirror hits, impact, and shadow bounds for
inspection. On narrow screens, the two instruments reposition and scale down
to keep their connected beam path visible.

## Phase 10 safe corridors

Only a traced ray that lands on the top of an active, collidable platform
creates a safe corridor; decorative light and side impacts do not count.
Illuminated corridors are marked green, while geometrically projected penumbra
and umbra regions on platforms are marked red. Entering a shadow displays a
warning. Rotate either periscope to align a corridor with the narrow-perch
exit, then reach its marked strip to finish the level. The read-only
`window.eclipseGame.light` snapshot exposes `corridors`, `dangerZones`, and
`exitReady` for inspection.

## Phase 11 collapsing platforms

The fractured bridge starts its configurable two-second game-time countdown
when the player first lands on or stands on it. It cracks and shakes with a
visible countdown, then collapses and loses collision. The player falls if
still above the gap. Pause stops the countdown, and restarting the level
restores the platform and clears its timer. Other platforms are unaffected.
The read-only `window.eclipseGame.platforms` snapshots expose each platform's
collapse delay, triggered state, remaining time, and time since collapse.

## Phase 12 Observatory Sentries

Each level has its own deterministic sentry patrol routes and movement speeds.
Sentries turn at platform-bounded patrol limits, animate as they walk, and
show a detection indicator when the player is nearby. Touching a sentry ends
the current attempt with a retry option. Sentry positions and patrol bounds
are available in the read-only `window.eclipseGame.sentries` snapshots;
`window.eclipseGame.levelId` identifies the active route set.

## Phase 13 Solar Eclipse and Shadow Cycle

Each level runs a configurable solar eclipse cycle (`eclipseSpeed` per level)
that animates the lunar disk and corona in the sky, deepens atmospheric
lighting toward totality, and sweeps penumbra and umbra boundaries across
platforms. Before totality eclipses safe corridors, an amber warning pulses on
corridors and in the sky HUD; during totality, exposed corridors become
dangerous until the eclipse emerges.

## Phases 14–20: 15-Level Campaign, Progression & UI

All 15 observatory levels are configured in `LEVELS` with distinct platform
layouts, periscopes, sentry patrol routes, collapsing bridges, and eclipse
speeds. Progress (`currentLevel`, `unlockedLevel`, `completedLevels`) is saved
to `localStorage` and survives browser refreshes. Completing Level 15 displays
`THE ECLIPSE HAS BEEN MASTERED` with total completion statistics.
