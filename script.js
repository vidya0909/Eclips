"use strict";

const canvas = document.getElementById("game-canvas");
const announcement = document.getElementById("announcement");
const gameShell = document.querySelector(".game-shell");

if (!(canvas instanceof HTMLCanvasElement)) {
  throw new Error('The game canvas with id "game-canvas" was not found.');
}

if (!(announcement instanceof HTMLElement)) {
  throw new Error('The live status element with id "announcement" was not found.');
}

if (!(gameShell instanceof HTMLElement)) {
  throw new Error('The game shell with class "game-shell" was not found.');
}

const context = canvas.getContext("2d");

if (!context) {
  throw new Error("This browser could not create a 2D canvas context.");
}

const WIDTH = 960;
const HEIGHT = 540;
const PROGRESS_KEY = "eclipse-periscope-progress";
const SETTINGS_KEY = "eclipse-periscope-settings";
const GameState = Object.freeze({
  MENU: "MENU",
  LEVEL_SELECT: "LEVEL_SELECT",
  LEVEL_INTRO: "LEVEL_INTRO",
  PLAYING: "PLAYING",
  PAUSED: "PAUSED",
  WON: "WON",
  GAME_OVER: "GAME_OVER",
});
const STATE_SCREENS = Object.freeze({
  [GameState.MENU]: "screen-menu",
  [GameState.LEVEL_SELECT]: "screen-level-select",
  [GameState.LEVEL_INTRO]: "screen-level",
  [GameState.PLAYING]: "screen-playing",
  [GameState.PAUSED]: "screen-paused",
  [GameState.WON]: "screen-won",
  [GameState.GAME_OVER]: "screen-game-over",
});
const ALLOWED_TRANSITIONS = {
  [GameState.MENU]: new Set([GameState.LEVEL_SELECT, GameState.LEVEL_INTRO]),
  [GameState.LEVEL_SELECT]: new Set([GameState.MENU, GameState.LEVEL_INTRO]),
  [GameState.LEVEL_INTRO]: new Set([GameState.MENU, GameState.LEVEL_SELECT, GameState.PLAYING]),
  [GameState.PLAYING]: new Set([GameState.MENU, GameState.PAUSED, GameState.WON, GameState.GAME_OVER]),
  [GameState.PAUSED]: new Set([GameState.MENU, GameState.PLAYING]),
  [GameState.WON]: new Set([GameState.MENU, GameState.LEVEL_SELECT, GameState.LEVEL_INTRO]),
  [GameState.GAME_OVER]: new Set([GameState.MENU, GameState.LEVEL_SELECT, GameState.LEVEL_INTRO, GameState.PLAYING]),
};
function makeLevelPlatforms(customPlatforms) {
  return [
    { id: "observatory-floor", type: "stone", x: 0, y: 442, width: WIDTH, height: 98, collidable: true },
    ...customPlatforms,
  ];
}

function makePeriscope(id, name, x, y, angle = -0.65) {
  return {
    id,
    name,
    x,
    y,
    mobilePosition: { x: x + 120, y: y - 30 },
    mobileScale: 0.45,
    scale: 0.82,
    angle,
    limits: { min: -1.45, max: 0.45 },
    lightInputDirection: { x: 1, y: 0 },
  };
}

const LEVELS = [
  {
    id: 1,
    title: "The First Reflection",
    subtitle: "FIRST LIGHT",
    difficulty: "Tutorial",
    objective: "Rotate the periscope to illuminate the exit perch, cross the collapsing bridge, and avoid the sentry.",
    hazards: "1 Observatory Sentry, 1 Two-Second Collapsing Bridge",
    completionCondition: "Align light on the exit perch and reach the exit.",
    eclipseSpeed: 0.025,
    spawn: { x: 96, groundY: 437 },
    exit: { platformId: "narrow-perch", x: 651, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -35, y: 437, width: 264, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 263, y: 395, width: 221, height: 57, collidable: true },
      { id: "central-gallery", type: "stone", x: 521, y: 356, width: 224, height: 59, collidable: true },
      { id: "fractured-bridge", type: "unstable", x: 505, y: 284, width: 90, height: 22, collidable: true, collapseDelaySeconds: 2 },
      { id: "narrow-perch", type: "narrow", x: 620, y: 266, width: 62, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "West Gallery", 345, 260, -0.755),
      makePeriscope("east-gallery", "East Gallery", 495, 252, -0.52),
    ],
    sentries: [
      { id: "l1-sentry", platformId: "lower-gallery", start: 0.18, end: 0.82, initial: 0.55, speed: 28 },
    ],
  },
  {
    id: 2,
    title: "Twin Eclipse",
    subtitle: "SPLIT LANES",
    difficulty: "Easy",
    objective: "Navigate the split-lane observatory, align twin periscopes, and reach the upper eastern exit.",
    hazards: "2 Observatory Sentries, Moving Balcony",
    completionCondition: "Illuminate the east perch and reach the exit.",
    eclipseSpeed: 0.035,
    spawn: { x: 80, groundY: 437 },
    exit: { platformId: "east-perch", x: 810, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 230, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 240, y: 392, width: 210, height: 57, collidable: true },
      { id: "moving-balcony", type: "moving", x: 470, y: 340, width: 92, height: 14, collidable: true, motion: { axis: "x", amplitude: 36, period: 4.0, phase: 0 } },
      { id: "east-landing", type: "stone", x: 610, y: 356, width: 200, height: 59, collidable: true },
      { id: "east-perch", type: "narrow", x: 775, y: 280, width: 70, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "West Lens", 320, 255, -0.7),
      makePeriscope("east-gallery", "East Lens", 520, 240, -0.45),
    ],
    sentries: [
      { id: "l2-s1", platformId: "lower-gallery", start: 0.15, end: 0.85, initial: 0.3, speed: 32 },
      { id: "l2-s2", platformId: "east-landing", start: 0.15, end: 0.85, initial: 0.7, speed: 36 },
    ],
  },
  {
    id: 3,
    title: "The Shadow Passage",
    subtitle: "MOVING PENUMBRA",
    difficulty: "Easy",
    objective: "Time your movement with the sweeping penumbra and align the periscope to unlock the passage.",
    hazards: "Sweeping Penumbra, 2 Sentries",
    completionCondition: "Reach the illuminated exit before totality.",
    eclipseSpeed: 0.045,
    spawn: { x: 90, groundY: 437 },
    exit: { platformId: "shadow-perch", x: 700, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 220, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 230, y: 386, width: 230, height: 57, collidable: true },
      { id: "central-gallery", type: "stone", x: 490, y: 336, width: 210, height: 59, collidable: true },
      { id: "shadow-perch", type: "narrow", x: 665, y: 266, width: 72, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Passage Lens", 350, 248, -0.8),
      makePeriscope("east-gallery", "Relay Lens", 510, 236, -0.5),
    ],
    sentries: [
      { id: "l3-s1", platformId: "lower-gallery", start: 0.12, end: 0.88, initial: 0.4, speed: 34 },
      { id: "l3-s2", platformId: "central-gallery", start: 0.15, end: 0.85, initial: 0.6, speed: 38 },
    ],
  },
  {
    id: 4,
    title: "The Falling Balcony",
    subtitle: "UNSTABLE STONE",
    difficulty: "Normal",
    objective: "Cross consecutive two-second collapsing balconies and align the upper periscope.",
    hazards: "3 Collapsing Balconies, 1 Sentry",
    completionCondition: "Illuminate the exit perch and land safely.",
    eclipseSpeed: 0.045,
    spawn: { x: 85, groundY: 437 },
    exit: { platformId: "balcony-exit", x: 790, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 210, height: 61, collidable: true },
      { id: "bridge-1", type: "unstable", x: 220, y: 388, width: 94, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "bridge-2", type: "unstable", x: 355, y: 342, width: 94, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "central-gallery", type: "stone", x: 490, y: 312, width: 170, height: 50, collidable: true },
      { id: "bridge-3", type: "unstable", x: 680, y: 278, width: 80, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "balcony-exit", type: "narrow", x: 760, y: 252, width: 68, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Balcony Lens", 360, 232, -0.7),
      makePeriscope("east-gallery", "Upper Lens", 530, 224, -0.42),
    ],
    sentries: [
      { id: "l4-s1", platformId: "central-gallery", start: 0.15, end: 0.85, initial: 0.5, speed: 36 },
    ],
  },
  {
    id: 5,
    title: "The Watcher's Hall",
    subtitle: "SENTRY PATROL",
    difficulty: "Normal",
    objective: "Evade three patrolling Observatory Sentries while aligning the hall's periscopes.",
    hazards: "3 Observatory Sentries, Eclipse Cycle",
    completionCondition: "Reach the illuminated exit perch.",
    eclipseSpeed: 0.05,
    spawn: { x: 80, groundY: 437 },
    exit: { platformId: "hall-exit", x: 830, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 220, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 230, y: 392, width: 230, height: 57, collidable: true },
      { id: "central-gallery", type: "stone", x: 490, y: 348, width: 230, height: 59, collidable: true },
      { id: "east-landing", type: "stone", x: 745, y: 304, width: 160, height: 55, collidable: true },
      { id: "hall-exit", type: "narrow", x: 795, y: 242, width: 70, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Hall West", 340, 250, -0.72),
      makePeriscope("east-gallery", "Hall East", 560, 234, -0.48),
    ],
    sentries: [
      { id: "l5-s1", platformId: "lower-gallery", start: 0.12, end: 0.88, initial: 0.25, speed: 38 },
      { id: "l5-s2", platformId: "central-gallery", start: 0.14, end: 0.86, initial: 0.75, speed: 44 },
      { id: "l5-s3", platformId: "east-landing", start: 0.15, end: 0.85, initial: 0.5, speed: 36 },
    ],
  },
  {
    id: 6,
    title: "Mirror Labyrinth",
    subtitle: "REFRACTION",
    difficulty: "Normal",
    objective: "Chain light through three periscopes to illuminate the hidden upper perch.",
    hazards: "3 Periscopes, Moving Platform, 2 Sentries",
    completionCondition: "Align the mirror chain onto the exit.",
    eclipseSpeed: 0.052,
    spawn: { x: 85, groundY: 437 },
    exit: { platformId: "labyrinth-exit", x: 640, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 220, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 230, y: 388, width: 220, height: 57, collidable: true },
      { id: "moving-balcony", type: "moving", x: 470, y: 334, width: 96, height: 14, collidable: true, motion: { axis: "x", amplitude: 42, period: 3.8, phase: 0 } },
      { id: "labyrinth-exit", type: "narrow", x: 605, y: 266, width: 72, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Mirror A", 310, 255, -0.78),
      makePeriscope("mid-gallery", "Mirror B", 440, 232, -0.58),
      makePeriscope("east-gallery", "Mirror C", 560, 218, -0.4),
    ],
    sentries: [
      { id: "l6-s1", platformId: "lower-gallery", start: 0.14, end: 0.86, initial: 0.5, speed: 40 },
    ],
  },
  {
    id: 7,
    title: "The Darkening Dome",
    subtitle: "FAST ECLIPSE",
    difficulty: "Normal",
    objective: "React quickly to faster eclipse cycles and shifting shadow boundaries.",
    hazards: "Fast Eclipse Cycle, Collapsing Bridge, 2 Sentries",
    completionCondition: "Reach the illuminated exit between totalities.",
    eclipseSpeed: 0.072,
    spawn: { x: 90, groundY: 437 },
    exit: { platformId: "dome-exit", x: 745, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 220, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 235, y: 384, width: 210, height: 57, collidable: true },
      { id: "fractured-bridge", type: "unstable", x: 475, y: 332, width: 92, height: 22, collidable: true, collapseDelaySeconds: 2 },
      { id: "central-gallery", type: "stone", x: 595, y: 300, width: 160, height: 52, collidable: true },
      { id: "dome-exit", type: "narrow", x: 710, y: 242, width: 70, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Dome West", 340, 248, -0.72),
      makePeriscope("east-gallery", "Dome East", 525, 228, -0.46),
    ],
    sentries: [
      { id: "l7-s1", platformId: "lower-gallery", start: 0.15, end: 0.85, initial: 0.35, speed: 42 },
      { id: "l7-s2", platformId: "central-gallery", start: 0.15, end: 0.85, initial: 0.65, speed: 44 },
    ],
  },
  {
    id: 8,
    title: "The Sentry Crossing",
    subtitle: "HIGH ALERT",
    difficulty: "Hard",
    objective: "Cross a heavily guarded observatory wing with overlapping sentry patrols.",
    hazards: "4 Observatory Sentries, Moving Balcony",
    completionCondition: "Reach the eastern exit without being caught.",
    eclipseSpeed: 0.058,
    spawn: { x: 75, groundY: 437 },
    exit: { platformId: "crossing-exit", x: 840, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 200, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 210, y: 392, width: 230, height: 57, collidable: true },
      { id: "central-gallery", type: "stone", x: 470, y: 348, width: 230, height: 59, collidable: true },
      { id: "east-landing", type: "stone", x: 730, y: 302, width: 180, height: 55, collidable: true },
      { id: "crossing-exit", type: "narrow", x: 805, y: 238, width: 70, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Watch West", 350, 248, -0.74),
      makePeriscope("east-gallery", "Watch East", 560, 232, -0.44),
    ],
    sentries: [
      { id: "l8-s1", platformId: "lower-gallery", start: 0.1, end: 0.55, initial: 0.2, speed: 46 },
      { id: "l8-s2", platformId: "lower-gallery", start: 0.5, end: 0.9, initial: 0.8, speed: 46 },
      { id: "l8-s3", platformId: "central-gallery", start: 0.12, end: 0.88, initial: 0.5, speed: 52 },
      { id: "l8-s4", platformId: "east-landing", start: 0.15, end: 0.85, initial: 0.4, speed: 44 },
    ],
  },
  {
    id: 9,
    title: "The Narrow Horizon",
    subtitle: "PRECISION",
    difficulty: "Hard",
    objective: "Leap across narrow stone perches and align the beam with surgical precision.",
    hazards: "Narrow Perches, Collapsing Bridge, 2 Sentries",
    completionCondition: "Land on the final narrow perch while illuminated.",
    eclipseSpeed: 0.06,
    spawn: { x: 80, groundY: 437 },
    exit: { platformId: "horizon-exit", x: 800, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 190, height: 61, collidable: true },
      { id: "perch-1", type: "narrow", x: 215, y: 384, width: 74, height: 18, collidable: true },
      { id: "perch-2", type: "narrow", x: 335, y: 336, width: 74, height: 18, collidable: true },
      { id: "fractured-bridge", type: "unstable", x: 455, y: 292, width: 84, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "central-gallery", type: "stone", x: 580, y: 280, width: 140, height: 42, collidable: true },
      { id: "horizon-exit", type: "narrow", x: 765, y: 234, width: 68, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Horizon A", 355, 232, -0.7),
      makePeriscope("east-gallery", "Horizon B", 545, 214, -0.42),
    ],
    sentries: [
      { id: "l9-s1", platformId: "central-gallery", start: 0.15, end: 0.85, initial: 0.5, speed: 48 },
    ],
  },
  {
    id: 10,
    title: "The Golden Alignment",
    subtitle: "CONVERGENCE",
    difficulty: "Hard",
    objective: "Coordinate three periscopes across collapsing bridges and moving shadows.",
    hazards: "3 Periscopes, 2 Collapsing Bridges, Fast Eclipse",
    completionCondition: "Illuminate and reach the golden perch.",
    eclipseSpeed: 0.075,
    spawn: { x: 80, groundY: 437 },
    exit: { platformId: "golden-exit", x: 790, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 200, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 215, y: 386, width: 190, height: 57, collidable: true },
      { id: "bridge-1", type: "unstable", x: 435, y: 340, width: 88, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "bridge-2", type: "unstable", x: 555, y: 296, width: 88, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "golden-exit", type: "narrow", x: 755, y: 252, width: 72, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Gold West", 315, 250, -0.76),
      makePeriscope("mid-gallery", "Gold Mid", 455, 230, -0.55),
      makePeriscope("east-gallery", "Gold East", 590, 216, -0.38),
    ],
    sentries: [
      { id: "l10-s1", platformId: "lower-gallery", start: 0.15, end: 0.85, initial: 0.4, speed: 50 },
    ],
  },
  {
    id: 11,
    title: "The Celestial Tower",
    subtitle: "ASCENT",
    difficulty: "Hard",
    objective: "Climb the vertical observatory balconies and illuminate the summit.",
    hazards: "Vertical Platforming, Moving Balcony, 2 Sentries",
    completionCondition: "Reach the summit perch.",
    eclipseSpeed: 0.065,
    spawn: { x: 110, groundY: 437 },
    exit: { platformId: "tower-summit", x: 540, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: 40, y: 437, width: 220, height: 61, collidable: true },
      { id: "tier-1", type: "stone", x: 290, y: 372, width: 170, height: 34, collidable: true },
      { id: "moving-balcony", type: "moving", x: 160, y: 306, width: 96, height: 14, collidable: true, motion: { axis: "x", amplitude: 44, period: 3.6, phase: 0 } },
      { id: "tier-2", type: "stone", x: 310, y: 244, width: 170, height: 34, collidable: true },
      { id: "tower-summit", type: "narrow", x: 505, y: 190, width: 72, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Tower Base", 340, 255, -0.82),
      makePeriscope("east-gallery", "Tower Crest", 460, 175, -0.45),
    ],
    sentries: [
      { id: "l11-s1", platformId: "tier-1", start: 0.15, end: 0.85, initial: 0.5, speed: 46 },
      { id: "l11-s2", platformId: "tier-2", start: 0.15, end: 0.85, initial: 0.3, speed: 50 },
    ],
  },
  {
    id: 12,
    title: "The Vanishing Sun",
    subtitle: "RAPID TOTALITY",
    difficulty: "Expert",
    objective: "Survive rapid eclipse cycles while crossing consecutive collapsing bridges.",
    hazards: "Rapid Eclipse, 3 Collapsing Bridges, 2 Sentries",
    completionCondition: "Reach the illuminated exit before totality.",
    eclipseSpeed: 0.09,
    spawn: { x: 80, groundY: 437 },
    exit: { platformId: "vanish-exit", x: 810, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 195, height: 61, collidable: true },
      { id: "bridge-1", type: "unstable", x: 205, y: 386, width: 88, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "bridge-2", type: "unstable", x: 325, y: 340, width: 88, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "central-gallery", type: "stone", x: 445, y: 306, width: 180, height: 48, collidable: true },
      { id: "bridge-3", type: "unstable", x: 655, y: 270, width: 84, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "vanish-exit", type: "narrow", x: 775, y: 238, width: 70, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Solar West", 345, 242, -0.72),
      makePeriscope("east-gallery", "Solar East", 545, 222, -0.44),
    ],
    sentries: [
      { id: "l12-s1", platformId: "central-gallery", start: 0.14, end: 0.86, initial: 0.5, speed: 52 },
    ],
  },
  {
    id: 13,
    title: "The Twin Periscopes",
    subtitle: "DUAL OPTICS",
    difficulty: "Expert",
    objective: "Coordinate twin periscope assemblies across a moving central deck.",
    hazards: "Moving Deck, 3 Sentries, Fast Eclipse",
    completionCondition: "Align both periscopes onto the exit perch.",
    eclipseSpeed: 0.082,
    spawn: { x: 80, groundY: 437 },
    exit: { platformId: "twin-exit", x: 800, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 200, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 215, y: 388, width: 200, height: 57, collidable: true },
      { id: "moving-balcony", type: "moving", x: 445, y: 334, width: 96, height: 14, collidable: true, motion: { axis: "x", amplitude: 48, period: 3.4, phase: 0 } },
      { id: "east-landing", type: "stone", x: 580, y: 298, width: 160, height: 52, collidable: true },
      { id: "twin-exit", type: "narrow", x: 765, y: 244, width: 70, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Twin Alpha", 325, 248, -0.75),
      makePeriscope("east-gallery", "Twin Beta", 535, 226, -0.46),
    ],
    sentries: [
      { id: "l13-s1", platformId: "lower-gallery", start: 0.14, end: 0.86, initial: 0.3, speed: 48 },
      { id: "l13-s2", platformId: "east-landing", start: 0.15, end: 0.85, initial: 0.7, speed: 52 },
    ],
  },
  {
    id: 14,
    title: "The Final Penumbra",
    subtitle: "LAST SHADOW",
    difficulty: "Expert",
    objective: "Thread the needle through narrow perches, sentries, and rapid penumbra sweeps.",
    hazards: "3 Sentries, Narrow Perches, Collapsing Bridge",
    completionCondition: "Reach the illuminated final perch.",
    eclipseSpeed: 0.092,
    spawn: { x: 75, groundY: 437 },
    exit: { platformId: "penumbra-exit", x: 825, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 185, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 200, y: 386, width: 180, height: 54, collidable: true },
      { id: "perch-1", type: "narrow", x: 415, y: 334, width: 72, height: 18, collidable: true },
      { id: "fractured-bridge", type: "unstable", x: 520, y: 292, width: 84, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "central-gallery", type: "stone", x: 635, y: 274, width: 145, height: 42, collidable: true },
      { id: "penumbra-exit", type: "narrow", x: 790, y: 228, width: 68, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Penumbra A", 335, 240, -0.74),
      makePeriscope("east-gallery", "Penumbra B", 550, 214, -0.42),
    ],
    sentries: [
      { id: "l14-s1", platformId: "lower-gallery", start: 0.15, end: 0.85, initial: 0.5, speed: 54 },
      { id: "l14-s2", platformId: "central-gallery", start: 0.15, end: 0.85, initial: 0.4, speed: 56 },
    ],
  },
  {
    id: 15,
    title: "The Eclipse Periscope",
    subtitle: "GRAND FINALE",
    difficulty: "Expert",
    objective: "Master every observatory mechanic: align all three periscopes, outpace totality, and evade the sentries.",
    hazards: "All Mechanics Combined — Fast Eclipse, Sentries, Moving & Collapsing Platforms",
    completionCondition: "Illuminate the grand perch and claim mastery of the Eclipse.",
    eclipseSpeed: 0.1,
    spawn: { x: 75, groundY: 437 },
    exit: { platformId: "finale-exit", x: 830, radius: 16 },
    platforms: makeLevelPlatforms([
      { id: "west-landing", type: "stone", x: -20, y: 437, width: 180, height: 61, collidable: true },
      { id: "lower-gallery", type: "stone", x: 195, y: 386, width: 175, height: 54, collidable: true },
      { id: "moving-balcony", type: "moving", x: 400, y: 336, width: 88, height: 14, collidable: true, motion: { axis: "x", amplitude: 42, period: 3.2, phase: 0 } },
      { id: "fractured-bridge", type: "unstable", x: 525, y: 292, width: 84, height: 20, collidable: true, collapseDelaySeconds: 2 },
      { id: "central-gallery", type: "stone", x: 640, y: 268, width: 140, height: 42, collidable: true },
      { id: "finale-exit", type: "narrow", x: 795, y: 222, width: 70, height: 18, collidable: true },
    ]),
    periscopes: [
      makePeriscope("west-gallery", "Apex I", 300, 248, -0.78),
      makePeriscope("mid-gallery", "Apex II", 445, 224, -0.56),
      makePeriscope("east-gallery", "Apex III", 585, 206, -0.38),
    ],
    sentries: [
      { id: "l15-s1", platformId: "lower-gallery", start: 0.14, end: 0.86, initial: 0.3, speed: 56 },
      { id: "l15-s2", platformId: "central-gallery", start: 0.14, end: 0.86, initial: 0.7, speed: 58 },
    ],
  },
];
const SENTRY_ROUTES = Object.freeze({
  1: Object.freeze([
    Object.freeze({
      id: "first-watch-gallery-sentry",
      platformId: "central-gallery",
      start: 0.1,
      end: 0.48,
      initial: 0.5,
      speed: 34,
    }),
    Object.freeze({
      id: "first-watch-lower-sentry",
      platformId: "lower-gallery",
      start: 0.18,
      end: 0.76,
      initial: 0.28,
      speed: 26,
    }),
  ]),
  2: Object.freeze([
    Object.freeze({
      id: "archive-west-sentry",
      platformId: "west-landing",
      start: 0.14,
      end: 0.76,
      initial: 0.48,
      speed: 30,
    }),
    Object.freeze({
      id: "archive-east-sentry",
      platformId: "east-landing",
      start: 0.18,
      end: 0.82,
      initial: 0.58,
      speed: 42,
    }),
  ]),
  3: Object.freeze([
    Object.freeze({
      id: "meridian-gallery-sentry",
      platformId: "central-gallery",
      start: 0.12,
      end: 0.86,
      initial: 0.34,
      speed: 48,
    }),
    Object.freeze({
      id: "meridian-lower-sentry",
      platformId: "lower-gallery",
      start: 0.3,
      end: 0.88,
      initial: 0.72,
      speed: 36,
    }),
  ]),
});
const DEFAULT_SETTINGS = {
  masterVolume: 80,
  musicVolume: 65,
  effectsVolume: 75,
  showHints: true,
  reducedMotion: false,
};
const PLAYER_ANIMATIONS = Object.freeze({
  IDLE: "idle",
  WALK: "walk",
  RUN: "run",
  JUMP: "jump",
  FALL: "fall",
  LAND: "land",
});
const PLAYER_ANIMATION_LABELS = Object.freeze({
  [PLAYER_ANIMATIONS.IDLE]: "Idle",
  [PLAYER_ANIMATIONS.WALK]: "Walk",
  [PLAYER_ANIMATIONS.RUN]: "Run",
  [PLAYER_ANIMATIONS.JUMP]: "Jump",
  [PLAYER_ANIMATIONS.FALL]: "Fall",
  [PLAYER_ANIMATIONS.LAND]: "Land",
});
const PLAYER_HITBOX = Object.freeze({ width: 26, height: 70 });
const SAFE_CORRIDOR_MAX_HALF_WIDTH = 52;
const SAFE_CORRIDOR_EDGE_MARGIN = 2;
const LEVEL_EXIT = {
  platformId: "narrow-perch",
  x: 641,
  radius: 16,
};
const PLAYER_TRANSITION_SECONDS = 0.12;
const PLAYER_ANIMATION_DURATIONS = Object.freeze({
  [PLAYER_ANIMATIONS.JUMP]: 0.42,
  [PLAYER_ANIMATIONS.FALL]: 0.58,
  [PLAYER_ANIMATIONS.LAND]: 0.34,
});
const PLAYER_PHYSICS = Object.freeze({
  acceleration: 1450,
  friction: 1900,
  maxSpeed: 190,
  gravity: 1500,
  jumpVelocity: -540,
  maxFallSpeed: 760,
});
const UNSTABLE_PLATFORM_COLLAPSE_SECONDS = 2;
const PLATFORM_DEFINITIONS = Object.freeze([
  Object.freeze({ id: "observatory-floor", type: "stone", x: 0, y: 442, width: WIDTH, height: 98, collidable: true }),
  Object.freeze({ id: "west-landing", type: "stone", x: -35, y: 437, width: 264, height: 61, collidable: true }),
  Object.freeze({ id: "lower-gallery", type: "stone", x: 263, y: 395, width: 221, height: 57, collidable: true }),
  Object.freeze({ id: "central-gallery", type: "stone", x: 521, y: 356, width: 224, height: 59, collidable: true }),
  Object.freeze({ id: "east-landing", type: "stone", x: 779, y: 420, width: 222, height: 63, collidable: true }),
  Object.freeze({
    id: "moving-balcony",
    type: "moving",
    x: 350,
    y: 310,
    width: 88,
    height: 14,
    collidable: true,
    motion: Object.freeze({ axis: "x", amplitude: 38, period: 4.2, phase: 0 }),
  }),
  Object.freeze({
    id: "fractured-bridge",
    type: "unstable",
    x: 505,
    y: 264,
    width: 90,
    height: 22,
    collidable: true,
    collapseDelaySeconds: UNSTABLE_PLATFORM_COLLAPSE_SECONDS,
  }),
  Object.freeze({ id: "narrow-perch", type: "narrow", x: 620, y: 266, width: 62, height: 18, collidable: true }),
  Object.freeze({ id: "decorative-shelf", type: "decorative", x: 180, y: 296, width: 108, height: 18, collidable: false }),
]);

function createPlatformState(definition) {
  return {
    ...definition,
    originX: definition.x,
    originY: definition.y,
    previousX: definition.x,
    previousY: definition.y,
    previousOffset: 0,
    deltaX: 0,
    deltaY: 0,
    elapsed: 0,
    active: true,
    collapseTriggered: false,
    collapseTimeRemaining: null,
    collapseElapsed: 0,
  };
}

const platforms = PLATFORM_DEFINITIONS.map(createPlatformState);
let activeLevelId = 1;
let sentries = [];
const SENTRY_SIZE = Object.freeze({ width: 24, height: 42 });
const SENTRY_DETECTION_RANGE = 142;
const ECLIPSE_WARNING_THRESHOLD = 0.68;
const ECLIPSE_TOTALITY_THRESHOLD = 0.85;
const eclipseState = {
  phase: 0,
  totality: 0,
  speed: LEVELS[0].eclipseSpeed,
  phaseName: "Partial",
  warningActive: false,
  isTotality: false,
};

function getEclipsePhaseName(phase, totality) {
  if (totality >= ECLIPSE_TOTALITY_THRESHOLD) {
    return "Totality";
  }
  if (totality >= ECLIPSE_WARNING_THRESHOLD) {
    return Math.sin(phase * Math.PI * 2) >= 0 ? "Approaching Totality" : "Emerging";
  }
  return "Partial";
}

function resetEclipseState(levelId) {
  const level = LEVELS.find((entry) => entry.id === levelId) || LEVELS[0];
  eclipseState.phase = 0;
  eclipseState.totality = 0;
  eclipseState.speed = level.eclipseSpeed;
  eclipseState.phaseName = "Partial";
  eclipseState.warningActive = false;
  eclipseState.isTotality = false;
}

function updateEclipseCycle(deltaSeconds) {
  if (prefersReducedMotion()) {
    return;
  }
  eclipseState.phase = (eclipseState.phase + deltaSeconds * eclipseState.speed) % 1;
  const angle = eclipseState.phase * Math.PI * 2;
  eclipseState.totality = 0.5 - 0.5 * Math.cos(angle);
  eclipseState.isTotality = eclipseState.totality >= ECLIPSE_TOTALITY_THRESHOLD;
  eclipseState.warningActive =
    !eclipseState.isTotality &&
    eclipseState.totality >= ECLIPSE_WARNING_THRESHOLD &&
    Math.sin(angle) > 0;
  eclipseState.phaseName = getEclipsePhaseName(eclipseState.phase, eclipseState.totality);
}
const PERISCOPE_ROTATION_SPEED = 0.9;
const PERISCOPE_MIRROR_HALF_LENGTH = 12;
const LIGHT_RAY_EPSILON = 0.02;
const STONE_COLUMN_DEFINITIONS = Object.freeze([
  Object.freeze({ id: "west-column", x: 177, y: 272, width: 23, height: 112 }),
  Object.freeze({ id: "central-column", x: 527, y: 283, width: 25, height: 102 }),
  Object.freeze({ id: "east-shadow-pillar", x: 681, y: 248, width: 24, height: 137 }),
  Object.freeze({ id: "far-east-column", x: 965, y: 248, width: 24, height: 137 }),
]);
const LIGHT_WALL_BLOCKERS = Object.freeze([
  Object.freeze({ id: "west-wall", x: -30, y: 302, width: 194, height: 83 }),
  Object.freeze({ id: "central-wall", x: 552, y: 291, width: 146, height: 91 }),
  Object.freeze({ id: "east-wall", x: 692, y: 257, width: 288, height: 129 }),
]);
const LIGHT_SOURCES = Object.freeze([
  Object.freeze({
    id: "sun-aperture",
    name: "Sun aperture",
    x: 48,
    y: 209.18,
    mobileY: 202.375,
    aimAtId: "west-gallery",
    radius: 7,
  }),
  Object.freeze({
    id: "eclipse-corona",
    name: "Eclipse corona",
    x: 738,
    y: 147,
    radius: 14,
  }),
]);
const PERISCOPE_DEFINITIONS = Object.freeze([
  Object.freeze({
    id: "west-gallery",
    name: "West Gallery",
    x: 345,
    y: 260,
    mobilePosition: Object.freeze({ x: 540, y: 230 }),
    mobileScale: 0.5,
    scale: 0.92,
    angle: -0.755,
    limits: Object.freeze({ min: -1.35, max: 0.35 }),
    lightInputDirection: Object.freeze({ x: 1, y: 0 }),
  }),
  Object.freeze({
    id: "east-gallery",
    name: "East Gallery",
    x: 495,
    y: 252,
    mobilePosition: Object.freeze({ x: 620, y: 215.5 }),
    mobileScale: 0.4,
    scale: 0.72,
    angle: -0.52,
    limits: Object.freeze({ min: -1.2, max: 0.4 }),
    lightInputDirection: Object.freeze({ x: 1, y: 0 }),
  }),
]);

function normalizeDirection(direction) {
  const length = Math.hypot(direction.x, direction.y);
  if (!Number.isFinite(length) || length === 0) {
    throw new Error("Periscope light directions must be non-zero finite vectors.");
  }
  return { x: direction.x / length, y: direction.y / length };
}

function reflectDirection(direction, mirrorLineAngle) {
  const normal = {
    x: -Math.sin(mirrorLineAngle),
    y: Math.cos(mirrorLineAngle),
  };
  const projection = direction.x * normal.x + direction.y * normal.y;
  return normalizeDirection({
    x: direction.x - 2 * projection * normal.x,
    y: direction.y - 2 * projection * normal.y,
  });
}

class Periscope {
  constructor(definition) {
    this.id = definition.id;
    this.name = definition.name;
    this.x = definition.x;
    this.y = definition.y;
    this.mobilePosition = definition.mobilePosition;
    this.mobileScale = definition.mobileScale;
    this.scale = definition.scale;
    this.initialAngle = Math.max(
      definition.limits.min,
      Math.min(definition.limits.max, definition.angle),
    );
    this.angle = this.initialAngle;
    this.rotationLimits = Object.freeze({ ...definition.limits });
    this.rotationSpeed = PERISCOPE_ROTATION_SPEED;
    this.baseLightInputDirection = Object.freeze(
      normalizeDirection(definition.lightInputDirection),
    );
    this.lightInputDirection = this.baseLightInputDirection;
    this.lightOutputDirection = Object.freeze({ x: 0, y: 0 });
    this.illuminated = false;
    this.mirrorAngleOffset = Math.PI / 4;
    this.selected = false;
    this.rotateCounterclockwise = false;
    this.rotateClockwise = false;
    this.draggingPointerId = null;
    this.dragStartPointerAngle = 0;
    this.dragStartPeriscopeAngle = this.angle;
    this.rotationFeedbackSeconds = 0;
    this.updateLightOutputDirection();
  }

  getPivot(parallaxOffset = 0) {
    const position = this.getPosition();
    const scale = this.getScale();
    return {
      x: position.x + parallaxOffset,
      y: position.y - 21 * scale,
    };
  }

  getPosition() {
    if (window.innerWidth <= 760 && this.mobilePosition) {
      return this.mobilePosition;
    }
    return { x: this.x, y: this.y };
  }

  getScale() {
    if (window.innerWidth <= 760 && this.mobileScale) {
      return this.mobileScale;
    }
    return this.scale;
  }

  getMirrorPoint(parallaxOffset = 0) {
    const pivot = this.getPivot(parallaxOffset);
    const scale = this.getScale();
    return {
      x: pivot.x + Math.cos(this.angle) * 50 * scale,
      y: pivot.y + Math.sin(this.angle) * 50 * scale,
    };
  }

  getMirrorSegment(parallaxOffset = 0) {
    const center = this.getMirrorPoint(parallaxOffset);
    const mirrorLineAngle = this.angle + this.mirrorAngleOffset;
    const halfLength = PERISCOPE_MIRROR_HALF_LENGTH * this.getScale();
    const tangent = {
      x: Math.cos(mirrorLineAngle) * halfLength,
      y: Math.sin(mirrorLineAngle) * halfLength,
    };
    return {
      start: { x: center.x - tangent.x, y: center.y - tangent.y },
      end: { x: center.x + tangent.x, y: center.y + tangent.y },
    };
  }

  setLightInputDirection(direction) {
    const normalized = normalizeDirection(direction);
    const changed =
      Math.abs(normalized.x - this.lightInputDirection.x) > 0.0001 ||
      Math.abs(normalized.y - this.lightInputDirection.y) > 0.0001;
    this.lightInputDirection = Object.freeze(normalized);
    this.updateLightOutputDirection();
    return changed;
  }

  containsPoint(point, parallaxOffset = 0) {
    const pivot = this.getPivot(parallaxOffset);
    const scale = this.getScale();
    const cosine = Math.cos(this.angle);
    const sine = Math.sin(this.angle);
    const start = {
      x: pivot.x - 66 * scale * cosine,
      y: pivot.y - 66 * scale * sine,
    };
    const end = {
      x: pivot.x + 57 * scale * cosine,
      y: pivot.y + 57 * scale * sine,
    };
    const segmentX = end.x - start.x;
    const segmentY = end.y - start.y;
    const lengthSquared = segmentX * segmentX + segmentY * segmentY;
    const progress = Math.max(
      0,
      Math.min(
        1,
        ((point.x - start.x) * segmentX + (point.y - start.y) * segmentY) /
          lengthSquared,
      ),
    );
    const closestX = start.x + segmentX * progress;
    const closestY = start.y + segmentY * progress;
    return (
      Math.hypot(point.x - closestX, point.y - closestY) <=
      18 * scale
    );
  }

  setAngle(angle) {
    if (!Number.isFinite(angle)) {
      return false;
    }
    const boundedAngle = Math.max(
      this.rotationLimits.min,
      Math.min(this.rotationLimits.max, angle),
    );
    if (Math.abs(boundedAngle - this.angle) < 0.0001) {
      return false;
    }
    this.angle = boundedAngle;
    this.rotationFeedbackSeconds = 0.18;
    this.updateLightOutputDirection();
    return true;
  }

  updateLightOutputDirection() {
    const mirrorLineAngle = this.angle + this.mirrorAngleOffset;
    this.lightOutputDirection = Object.freeze(
      reflectDirection(this.lightInputDirection, mirrorLineAngle),
    );
  }

  update(deltaSeconds) {
    this.rotationFeedbackSeconds = Math.max(
      0,
      this.rotationFeedbackSeconds - deltaSeconds,
    );
    if (!this.selected) {
      return false;
    }
    const direction =
      Number(this.rotateClockwise) - Number(this.rotateCounterclockwise);
    return direction === 0
      ? false
      : this.setAngle(this.angle + direction * this.rotationSpeed * deltaSeconds);
  }

  reset() {
    this.angle = this.initialAngle;
    this.selected = false;
    this.rotateCounterclockwise = false;
    this.rotateClockwise = false;
    this.draggingPointerId = null;
    this.dragStartPointerAngle = 0;
    this.dragStartPeriscopeAngle = this.initialAngle;
    this.rotationFeedbackSeconds = 0;
    this.illuminated = false;
    this.setLightInputDirection(this.baseLightInputDirection);
    this.updateLightOutputDirection();
  }

  draw() {
    drawEnvironmentTelescope(this);
  }
}

function announce(message) {
  announcement.textContent = message;
}

function readStoredJson(key) {
  let serialized;

  try {
    serialized = window.localStorage.getItem(key);
  } catch (error) {
    announce("Browser storage is unavailable. Progress and preferences will last only for this visit.");
    return null;
  }

  if (serialized === null) {
    return null;
  }

  try {
    return JSON.parse(serialized);
  } catch (error) {
    announce("A saved game setting could not be read. Default values are being used.");
    return null;
  }
}

function writeStoredJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (error) {
    announce("Browser storage is unavailable. Your changes will last only for this visit.");
    return false;
  }
}

function applyLevelConfiguration(levelId) {
  const level = LEVELS.find((entry) => entry.id === levelId) || LEVELS[0];
  activeLevelId = level.id;
  platforms.splice(0, platforms.length, ...level.platforms.map(createPlatformState));
  periscopes.splice(
    0,
    periscopes.length,
    ...level.periscopes.map((definition) => new Periscope(definition)),
  );
  selectedPeriscope = periscopes[0] || null;
  Object.assign(LEVEL_EXIT, level.exit);
  playerCharacter.spawnX = level.spawn.x;
  playerCharacter.spawnGroundY = level.spawn.groundY;
  resetPlayerCharacter();
}

function completeActiveLevel() {
  const completed = Array.isArray(progress?.completedLevels)
    ? [...progress.completedLevels]
    : [];
  if (!completed.includes(activeLevelId)) {
    completed.push(activeLevelId);
  }
  const currentUnlocked = progress ? progress.unlockedLevel : 1;
  const nextUnlocked =
    activeLevelId < LEVELS.length
      ? Math.max(currentUnlocked, activeLevelId + 1)
      : currentUnlocked;
  progress = {
    currentLevel: activeLevelId,
    unlockedLevel: Math.min(LEVELS.length, nextUnlocked),
    completedLevels: completed.sort((a, b) => a - b),
  };
  writeStoredJson(PROGRESS_KEY, progress);
  updateContinueButton();
}

function isValidProgress(value) {
  return (
    value !== null &&
    typeof value === "object" &&
    Number.isInteger(value.currentLevel) &&
    Number.isInteger(value.unlockedLevel) &&
    value.currentLevel >= 1 &&
    value.currentLevel <= LEVELS.length &&
    value.unlockedLevel >= value.currentLevel &&
    value.unlockedLevel <= LEVELS.length
  );
}

function loadSettings(value) {
  if (value === null) {
    return { ...DEFAULT_SETTINGS };
  }

  const validVolume = (volume) => Number.isInteger(volume) && volume >= 0 && volume <= 100;
  const valid =
    value !== null &&
    typeof value === "object" &&
    validVolume(value.masterVolume) &&
    validVolume(value.musicVolume) &&
    validVolume(value.effectsVolume) &&
    typeof value.showHints === "boolean" &&
    typeof value.reducedMotion === "boolean";

  if (!valid) {
    announce("Saved preferences were invalid. Default values are being used.");
    return { ...DEFAULT_SETTINGS };
  }

  return {
    masterVolume: value.masterVolume,
    musicVolume: value.musicVolume,
    effectsVolume: value.effectsVolume,
    showHints: value.showHints,
    reducedMotion: value.reducedMotion,
  };
}

const storedProgress = readStoredJson(PROGRESS_KEY);
let progress = storedProgress === null ? null : storedProgress;

if (progress !== null && !isValidProgress(progress)) {
  announce("Saved progress was invalid. Start a new expedition to continue.");
  progress = null;
}

let settings = loadSettings(readStoredJson(SETTINGS_KEY));
let activeScreenId = STATE_SCREENS[GameState.MENU];
let parallaxTarget = { x: 0, y: 0 };
let parallaxPosition = { x: 0, y: 0 };
let previousPlatformOffset = 0;
const reducedMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

const dustMotes = Array.from({ length: 58 }, (_, index) => ({
  x: (index * 173.7) % WIDTH,
  y: (index * 97.3) % HEIGHT,
  speed: 5 + (index % 5) * 2.2,
  size: 0.6 + (index % 4) * 0.23,
  phase: index * 2.17,
}));
const playerCharacter = {
  x: 700,
  spawnX: 700,
  groundY: 356,
  spawnGroundY: 356,
  velocityX: 0,
  velocityY: 0,
  grounded: true,
  supportPlatformId: "central-gallery",
  facing: 1,
  animation: PLAYER_ANIMATIONS.IDLE,
  animationTime: 0,
  animationIsPreview: false,
  transitionTime: PLAYER_TRANSITION_SECONDS,
  transitionFromPose: null,
  showHitbox: false,
  dangerSeverity: null,
  dangerWarningCooldown: 0,
  input: {
    left: new Set(),
    right: new Set(),
    jump: new Set(),
  },
};
const periscopes = PERISCOPE_DEFINITIONS.map(
  (definition) => new Periscope(definition),
);
let selectedPeriscope = null;
let lightSimulation = {
  sources: [],
  segments: [],
  reflections: [],
  corridors: [],
  dangerZones: [],
  impact: null,
  shadow: null,
};
const activePlayerPointers = new Map();
const activeKeyboardControlInputs = new Map();

function resetSentries(levelId) {
  const level = LEVELS.find((entry) => entry.id === levelId);
  const routes = (level && level.sentries) || SENTRY_ROUTES[levelId] || [];

  sentries = routes.map((route) => {
    const platform = platforms.find((item) => item.id === route.platformId);
    if (!platform || !platform.collidable) {
      throw new Error(`Sentry route ${route.id} requires a collidable patrol platform.`);
    }

    const patrolStart = platform.originX + platform.width * route.start;
    const patrolEnd = platform.originX + platform.width * route.end;
    const minX = Math.max(
      platform.originX + SENTRY_SIZE.width / 2,
      Math.min(patrolStart, patrolEnd),
    );
    const maxX = Math.min(
      platform.originX + platform.width - SENTRY_SIZE.width / 2,
      Math.max(patrolStart, patrolEnd),
    );
    if (maxX <= minX) {
      throw new Error(`Sentry route ${route.id} is too small for its patrol area.`);
    }

    return {
      id: route.id,
      platformId: platform.id,
      x: minX + (maxX - minX) * route.initial,
      minX,
      maxX,
      speed: route.speed,
      direction: 1,
      groundY: platform.y,
      walkTime: 0,
      alerted: false,
    };
  });
}

function updateSentries(deltaSeconds) {
  const platformOffset = getPlatformOffset();
  for (const sentry of sentries) {
    const platform = platforms.find(
      (item) => item.id === sentry.platformId && isCollidablePlatform(item),
    );
    if (!platform) {
      sentry.alerted = false;
      continue;
    }

    sentry.groundY = platform.y;
    let nextX = sentry.x + sentry.direction * sentry.speed * deltaSeconds;
    while (nextX < sentry.minX || nextX > sentry.maxX) {
      if (nextX > sentry.maxX) {
        nextX = sentry.maxX - (nextX - sentry.maxX);
        sentry.direction = -1;
      } else {
        nextX = sentry.minX + (sentry.minX - nextX);
        sentry.direction = 1;
      }
    }
    sentry.x = nextX;
    sentry.walkTime += deltaSeconds * sentry.speed / 24;
    const screenX = sentry.x + platformOffset;
    sentry.alerted =
      Math.abs(playerCharacter.x - screenX) <= SENTRY_DETECTION_RANGE &&
      Math.abs(playerCharacter.groundY - sentry.groundY) <= 92;
  }
}

function checkSentryCollisions() {
  const player = getPlayerHitbox();
  const playerRight = player.x + player.width;
  for (const sentry of sentries) {
    const platform = platforms.find(
      (item) => item.id === sentry.platformId && isCollidablePlatform(item),
    );
    if (!platform) {
      continue;
    }

    const screenX = sentry.x + getPlatformOffset();
    const sentryLeft = screenX - SENTRY_SIZE.width / 2;
    const sentryRight = screenX + SENTRY_SIZE.width / 2;
    const sentryTop = platform.y - SENTRY_SIZE.height;
    if (
      player.x < sentryRight &&
      playerRight > sentryLeft &&
      player.y < platform.y &&
      player.y + player.height > sentryTop
    ) {
      if (gameEngine.transitionTo(GameState.GAME_OVER)) {
        announce("An Observatory Sentry caught you. Retry the expedition to try again.");
      }
      return true;
    }
  }
  return false;
}

function prepareCanvas() {
  const bounds = canvas.getBoundingClientRect();
  const viewportWidth = Math.max(1, bounds.width);
  const viewportHeight = Math.max(1, bounds.height);
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  const backingWidth = Math.round(viewportWidth * pixelRatio);
  const backingHeight = Math.round(viewportHeight * pixelRatio);

  if (canvas.width !== backingWidth || canvas.height !== backingHeight) {
    canvas.width = backingWidth;
    canvas.height = backingHeight;
  }

  const scale = Math.max(viewportWidth / WIDTH, viewportHeight / HEIGHT);
  const focusX = window.innerWidth <= 760 ? 650 : WIDTH / 2;
  const offsetX = viewportWidth / 2 - focusX * scale;
  const offsetY = viewportHeight / 2 - (HEIGHT / 2) * scale;
  context.setTransform(
    pixelRatio * scale,
    0,
    0,
    pixelRatio * scale,
    pixelRatio * offsetX,
    pixelRatio * offsetY,
  );
  context.imageSmoothingEnabled = true;
}

function scenePointFromPointer(clientX, clientY) {
  const bounds = canvas.getBoundingClientRect();
  const viewportWidth = Math.max(1, bounds.width);
  const viewportHeight = Math.max(1, bounds.height);
  const scale = Math.max(viewportWidth / WIDTH, viewportHeight / HEIGHT);
  const focusX = window.innerWidth <= 760 ? 650 : WIDTH / 2;
  const offsetX = viewportWidth / 2 - focusX * scale;
  const offsetY = viewportHeight / 2 - (HEIGHT / 2) * scale;
  return {
    x: (clientX - bounds.left - offsetX) / scale,
    y: (clientY - bounds.top - offsetY) / scale,
  };
}

function findPeriscopeAtPoint(point) {
  const parallaxOffset = parallaxPosition.x * 0.76;
  for (let index = periscopes.length - 1; index >= 0; index -= 1) {
    if (periscopes[index].containsPoint(point, parallaxOffset)) {
      return periscopes[index];
    }
  }
  return null;
}

function drawMenuScene() {
  prepareCanvas();
  const sky = context.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#11192a");
  sky.addColorStop(0.42, "#283248");
  sky.addColorStop(0.76, "#885b5b");
  sky.addColorStop(1, "#d08b67");
  context.fillStyle = sky;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const stars = [
    [62, 76], [127, 163], [198, 102], [274, 55], [338, 142], [426, 91],
    [497, 177], [571, 74], [643, 111], [760, 67], [843, 126], [910, 73],
    [82, 244], [252, 219], [444, 198], [880, 230], [526, 36], [720, 198],
  ];
  context.fillStyle = "rgba(241, 232, 213, 0.72)";
  for (const [x, y] of stars) {
    context.beginPath();
    context.arc(x, y, 1.4, 0, Math.PI * 2);
    context.fill();
  }

  const corona = context.createRadialGradient(687, 167, 68, 687, 167, 126);
  corona.addColorStop(0, "rgba(248, 192, 139, 0.38)");
  corona.addColorStop(0.58, "rgba(231, 154, 108, 0.14)");
  corona.addColorStop(1, "rgba(231, 154, 108, 0)");
  context.fillStyle = corona;
  context.fillRect(535, 15, 304, 304);

  context.save();
  context.shadowColor = "rgba(255, 195, 139, 0.9)";
  context.shadowBlur = 25;
  context.strokeStyle = "#f3c297";
  context.lineWidth = 5;
  context.beginPath();
  context.arc(687, 167, 78, 0, Math.PI * 2);
  context.stroke();
  context.restore();

  const eclipse = context.createRadialGradient(659, 140, 8, 690, 169, 82);
  eclipse.addColorStop(0, "#080b13");
  eclipse.addColorStop(0.82, "#111320");
  eclipse.addColorStop(1, "#292433");
  context.fillStyle = eclipse;
  context.beginPath();
  context.arc(687, 167, 74, 0, Math.PI * 2);
  context.fill();

  const horizon = context.createLinearGradient(0, 255, 0, 458);
  horizon.addColorStop(0, "rgba(244, 173, 125, 0)");
  horizon.addColorStop(1, "rgba(238, 164, 119, 0.23)");
  context.fillStyle = horizon;
  context.fillRect(0, 245, WIDTH, 220);

  context.fillStyle = "#333143";
  context.beginPath();
  context.moveTo(0, 353);
  context.lineTo(93, 297);
  context.lineTo(176, 340);
  context.lineTo(284, 276);
  context.lineTo(374, 335);
  context.lineTo(472, 290);
  context.lineTo(571, 350);
  context.lineTo(671, 297);
  context.lineTo(773, 345);
  context.lineTo(863, 288);
  context.lineTo(960, 339);
  context.lineTo(960, HEIGHT);
  context.lineTo(0, HEIGHT);
  context.closePath();
  context.fill();

  context.fillStyle = "#202334";
  context.beginPath();
  context.moveTo(0, 416);
  context.lineTo(132, 354);
  context.lineTo(253, 401);
  context.lineTo(355, 342);
  context.lineTo(470, 412);
  context.lineTo(597, 354);
  context.lineTo(725, 404);
  context.lineTo(841, 344);
  context.lineTo(960, 398);
  context.lineTo(960, HEIGHT);
  context.lineTo(0, HEIGHT);
  context.closePath();
  context.fill();

  drawObservatoryArchitecture();
  drawTelescope();

  const foreground = context.createLinearGradient(0, 390, 0, HEIGHT);
  foreground.addColorStop(0, "rgba(14, 17, 27, 0)");
  foreground.addColorStop(1, "#0b0e17");
  context.fillStyle = foreground;
  context.fillRect(0, 390, WIDTH, 150);
}

function drawObservatoryArchitecture() {
  context.save();

  context.fillStyle = "rgba(18, 19, 28, 0.73)";
  context.beginPath();
  context.moveTo(493, 351);
  context.lineTo(493, 230);
  context.bezierCurveTo(493, 102, 819, 102, 819, 230);
  context.lineTo(819, 353);
  context.lineTo(790, 353);
  context.lineTo(790, 231);
  context.bezierCurveTo(790, 141, 522, 141, 522, 231);
  context.lineTo(522, 351);
  context.closePath();
  context.fill();

  context.strokeStyle = "rgba(199, 157, 125, 0.32)";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(506, 350);
  context.lineTo(506, 230);
  context.bezierCurveTo(506, 120, 806, 120, 806, 230);
  context.lineTo(806, 350);
  context.stroke();

  const columns = [
    { x: 52, y: 207, w: 57, h: 243 },
    { x: 109, y: 243, w: 34, h: 207 },
    { x: 820, y: 203, w: 55, h: 250 },
    { x: 875, y: 173, w: 69, h: 280 },
  ];
  for (const column of columns) {
    context.fillStyle = "#292836";
    context.fillRect(column.x, column.y, column.w, column.h);
    context.fillStyle = "rgba(197, 149, 116, 0.16)";
    context.fillRect(column.x + 5, column.y, 5, column.h);
    context.fillStyle = "#3b3540";
    context.fillRect(column.x - 7, column.y - 9, column.w + 14, 14);
    context.fillRect(column.x - 10, column.y + column.h - 4, column.w + 20, 15);
    context.strokeStyle = "rgba(8, 10, 17, 0.48)";
    context.lineWidth = 2;
    for (let row = column.y + 32; row < column.y + column.h; row += 39) {
      context.beginPath();
      context.moveTo(column.x, row);
      context.lineTo(column.x + column.w, row);
      context.stroke();
    }
  }

  context.fillStyle = "#292836";
  context.beginPath();
  context.moveTo(0, 442);
  context.lineTo(960, 442);
  context.lineTo(960, 540);
  context.lineTo(0, 540);
  context.closePath();
  context.fill();

  context.fillStyle = "rgba(222, 169, 126, 0.22)";
  context.fillRect(0, 442, 960, 3);
  context.fillStyle = "rgba(8, 10, 17, 0.5)";
  for (let x = 0; x < WIDTH; x += 116) {
    context.fillRect(x, 476, 2, 64);
  }
  for (let y = 477; y < 540; y += 31) {
    context.fillRect(0, y, WIDTH, 2);
  }

  context.fillStyle = "#252532";
  context.fillRect(650, 422, 310, 18);
  context.fillStyle = "rgba(210, 156, 118, 0.22)";
  context.fillRect(650, 422, 310, 2);

  context.restore();
}

function drawTelescope() {
  context.save();

  context.strokeStyle = "#121621";
  context.lineWidth = 10;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(738, 403);
  context.lineTo(691, 526);
  context.moveTo(738, 403);
  context.lineTo(789, 526);
  context.moveTo(738, 403);
  context.lineTo(853, 503);
  context.stroke();

  context.strokeStyle = "rgba(183, 142, 110, 0.52)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(738, 407);
  context.lineTo(698, 515);
  context.moveTo(738, 407);
  context.lineTo(783, 514);
  context.stroke();

  context.translate(755, 390);
  context.rotate(-0.66);

  const tube = context.createLinearGradient(0, -22, 0, 22);
  tube.addColorStop(0, "#87705f");
  tube.addColorStop(0.24, "#d0ad84");
  tube.addColorStop(0.52, "#5c4d48");
  tube.addColorStop(0.8, "#b18d6e");
  tube.addColorStop(1, "#392f35");
  context.fillStyle = tube;
  context.strokeStyle = "#302a30";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-92, -15);
  context.lineTo(76, -21);
  context.lineTo(91, -15);
  context.lineTo(91, 15);
  context.lineTo(76, 21);
  context.lineTo(-92, 15);
  context.closePath();
  context.fill();
  context.stroke();

  context.fillStyle = "#2d2932";
  context.fillRect(61, -26, 13, 52);
  context.fillStyle = "#e3c29d";
  context.fillRect(66, -22, 4, 44);
  context.fillStyle = "#161b28";
  context.beginPath();
  context.ellipse(91, 0, 7, 16, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#d5b08a";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(91, 0, 7, 16, 0, 0, Math.PI * 2);
  context.stroke();

  context.fillStyle = "rgba(244, 197, 151, 0.45)";
  context.fillRect(-75, -14, 117, 2);
  context.fillStyle = "#272936";
  context.fillRect(-64, -25, 16, 50);
  context.fillRect(-42, -24, 6, 48);

  context.restore();
}

function drawEnvironmentScene(timeMilliseconds) {
  prepareCanvas();
  const time = prefersReducedMotion() ? 0 : timeMilliseconds / 1000;
  lightSimulation = traceLightSimulation(time, parallaxPosition.x);
  updateRouteReadout();

  const sky = context.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, "#080f1d");
  sky.addColorStop(0.35, "#17243a");
  sky.addColorStop(0.7, "#344052");
  sky.addColorStop(1, "#62505a");
  context.fillStyle = sky;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  drawEnvironmentStars(time);
  drawEnvironmentEclipse(time);
  drawMoonlight(time);
  drawDistantRidges(parallaxPosition.x * 0.12);
  drawObservatoryDome(parallaxPosition.x * 0.3);
  drawBalconiesAndWalls(parallaxPosition.x * 0.52);
  drawEnvironmentalFog(time, parallaxPosition.x * 0.65);
  drawLightBeams(lightSimulation, time);
  drawAstronomicalInstruments(parallaxPosition.x * 0.76);
  drawStonePlatforms(parallaxPosition.x);
  drawObservatorySentries();
  drawUmbraPenumbra(lightSimulation.shadow, time);
  drawDangerZones(lightSimulation.dangerZones, time);
  drawSafeCorridors(lightSimulation.corridors, time);
  drawLevelExit(lightSimulation.corridors, time);
  drawPlayerCharacter();
  drawPlayerDangerFeedback(time);
  drawDustAndLight(time, parallaxPosition);
  drawEclipseAtmosphere(time);
  drawEnvironmentVignette();
}

function traceLightSimulation(time, parallaxOffset) {
  const wallOffset = parallaxOffset * 0.52;
  const instrumentOffset = parallaxOffset * 0.76;
  const aperture = LIGHT_SOURCES.find((source) => source.id === "sun-aperture");
  const apertureSource = {
    id: aperture.id,
    name: aperture.name,
    x: aperture.x + wallOffset,
    y: window.innerWidth <= 760 ? aperture.mobileY : aperture.y,
    radius: aperture.radius,
  };
  const previousDirections = periscopes.map((periscope) => ({
    illuminated: periscope.illuminated,
    input: periscope.lightInputDirection,
    output: periscope.lightOutputDirection,
  }));
  for (const periscope of periscopes) {
    periscope.illuminated = false;
    periscope.setLightInputDirection(periscope.baseLightInputDirection);
  }

  const blockers = [
    ...LIGHT_WALL_BLOCKERS.map((blocker) => ({
      ...blocker,
      x: blocker.x + wallOffset,
    })),
    ...STONE_COLUMN_DEFINITIONS.map((column) => ({
      ...column,
      x: column.x + wallOffset,
    })),
    ...platforms
      .filter(isCollidablePlatform)
      .map((platform) => {
        const bounds = getPlatformBounds(platform);
        return {
          id: platform.id,
          x: bounds.left,
          y: bounds.top,
          width: bounds.right - bounds.left,
          height: bounds.bottom - bounds.top,
        };
      }),
  ];
  const segments = [];
  const reflections = [];
  const visitedPeriscopes = new Set();
  let origin = { x: apertureSource.x, y: apertureSource.y };
  const firstMirror = periscopes.find(
    (periscope) => periscope.id === aperture.aimAtId,
  );
  const firstMirrorPoint = firstMirror.getMirrorPoint(instrumentOffset);
  let direction = normalizeDirection({
    x: firstMirrorPoint.x - origin.x,
    y: firstMirrorPoint.y - origin.y,
  });
  apertureSource.direction = direction;
  let impact = null;

  for (let bounce = 0; bounce <= periscopes.length; bounce += 1) {
    let nearest = {
      type: "boundary",
      distance: getRayBoundaryDistance(origin, direction),
    };

    for (const blocker of blockers) {
      const distance = getRayRectangleDistance(origin, direction, blocker);
      if (distance !== null && distance < nearest.distance) {
        nearest = { type: "blocker", distance, blocker };
      }
    }

    for (const periscope of periscopes) {
      if (visitedPeriscopes.has(periscope.id)) {
        continue;
      }
      const mirror = periscope.getMirrorSegment(instrumentOffset);
      const hit = getRaySegmentIntersection(
        origin,
        direction,
        mirror.start,
        mirror.end,
      );
      if (hit && hit.distance < nearest.distance) {
        nearest = { type: "mirror", distance: hit.distance, periscope, point: hit.point };
      }
    }

    const end = nearest.point || {
      x: origin.x + direction.x * nearest.distance,
      y: origin.y + direction.y * nearest.distance,
    };
    segments.push({
      from: origin,
      to: end,
      kind: nearest.type,
      targetId: nearest.blocker ? nearest.blocker.id : nearest.periscope ? nearest.periscope.id : null,
    });

    if (nearest.type !== "mirror") {
      if (nearest.type === "blocker") {
        impact = {
          point: end,
          targetId: nearest.blocker.id,
        };
      }
      break;
    }

    const incoming = direction;
    const periscope = nearest.periscope;
    periscope.illuminated = true;
    periscope.setLightInputDirection(incoming);
    direction = periscope.lightOutputDirection;
    reflections.push({
      periscopeId: periscope.id,
      point: end,
      incoming,
      outgoing: direction,
    });
    visitedPeriscopes.add(periscope.id);
    origin = {
      x: end.x + direction.x * LIGHT_RAY_EPSILON,
      y: end.y + direction.y * LIGHT_RAY_EPSILON,
    };
  }

  const corona = LIGHT_SOURCES.find((source) => source.id === "eclipse-corona");
  const eclipseSweep = prefersReducedMotion()
    ? 0
    : Math.sin(eclipseState.phase * Math.PI * 2) * 95;
  const shadowSource = {
    x: corona.x + eclipseSweep,
    y: corona.y + (prefersReducedMotion() ? 0 : Math.cos(time * 0.31) * 0.8),
    radius:
      corona.radius +
      eclipseState.totality * 22 +
      (prefersReducedMotion() ? 0 : Math.sin(time * 0.72) * 1.5),
  };
  const shadowColumn = STONE_COLUMN_DEFINITIONS.find(
    (column) => column.id === "east-shadow-pillar",
  );
  const shadowOccluder = {
    ...shadowColumn,
    x: shadowColumn.x + wallOffset,
  };
  const shadow = projectShadowToHorizontalSurface(
    shadowSource,
    shadowOccluder,
    platforms[0].y,
  );
  const corridors = findSafeCorridors(segments);
  const dangerZones = findDangerZones(shadowSource, shadowOccluder);

  const directionsChanged = periscopes.some((periscope, index) => {
    const previous = previousDirections[index];
    return (
      periscope.illuminated !== previous.illuminated ||
      Math.abs(periscope.lightInputDirection.x - previous.input.x) > 0.001 ||
      Math.abs(periscope.lightInputDirection.y - previous.input.y) > 0.001 ||
      Math.abs(periscope.lightOutputDirection.x - previous.output.x) > 0.001 ||
      Math.abs(periscope.lightOutputDirection.y - previous.output.y) > 0.001
    );
  });
  if (directionsChanged && selectedPeriscope) {
    updatePeriscopeControls();
  }

  return {
    sources: [apertureSource, { id: corona.id, name: corona.name, ...shadowSource }],
    segments,
    reflections,
    corridors,
    dangerZones,
    impact,
    shadow,
  };
}

function getRaySegmentIntersection(origin, direction, start, end) {
  const segment = { x: end.x - start.x, y: end.y - start.y };
  const offset = { x: start.x - origin.x, y: start.y - origin.y };
  const denominator = direction.x * segment.y - direction.y * segment.x;
  if (Math.abs(denominator) < 0.000001) {
    return null;
  }

  const distance =
    (offset.x * segment.y - offset.y * segment.x) / denominator;
  const segmentProgress =
    (offset.x * direction.y - offset.y * direction.x) / denominator;
  if (distance <= LIGHT_RAY_EPSILON || segmentProgress < 0 || segmentProgress > 1) {
    return null;
  }
  return {
    distance,
    point: {
      x: origin.x + direction.x * distance,
      y: origin.y + direction.y * distance,
    },
  };
}

function getRayRectangleDistance(origin, direction, rectangle) {
  let near = -Infinity;
  let far = Infinity;
  const axes = [
    { origin: origin.x, direction: direction.x, min: rectangle.x, max: rectangle.x + rectangle.width },
    { origin: origin.y, direction: direction.y, min: rectangle.y, max: rectangle.y + rectangle.height },
  ];

  for (const axis of axes) {
    if (Math.abs(axis.direction) < 0.000001) {
      if (axis.origin < axis.min || axis.origin > axis.max) {
        return null;
      }
      continue;
    }
    const first = (axis.min - axis.origin) / axis.direction;
    const second = (axis.max - axis.origin) / axis.direction;
    near = Math.max(near, Math.min(first, second));
    far = Math.min(far, Math.max(first, second));
    if (near > far) {
      return null;
    }
  }

  const distance = near > LIGHT_RAY_EPSILON ? near : far;
  return distance > LIGHT_RAY_EPSILON ? distance : null;
}

function getRayBoundaryDistance(origin, direction) {
  const distances = [];
  if (direction.x > 0.000001) {
    distances.push((WIDTH - origin.x) / direction.x);
  } else if (direction.x < -0.000001) {
    distances.push(-origin.x / direction.x);
  }
  if (direction.y > 0.000001) {
    distances.push((HEIGHT - origin.y) / direction.y);
  } else if (direction.y < -0.000001) {
    distances.push(-origin.y / direction.y);
  }
  return Math.min(...distances.filter((distance) => distance > LIGHT_RAY_EPSILON));
}

function projectShadowToHorizontalSurface(source, occluder, receiverY) {
  const corners = [
    { x: occluder.x, y: occluder.y },
    { x: occluder.x + occluder.width, y: occluder.y },
    { x: occluder.x, y: occluder.y + occluder.height },
    { x: occluder.x + occluder.width, y: occluder.y + occluder.height },
  ];
  const sourceSamples = [
    { x: source.x - source.radius, y: source.y },
    { x: source.x, y: source.y },
    { x: source.x + source.radius, y: source.y },
  ];
  const intervals = sourceSamples.map((sample) => {
    const projected = corners
      .filter((corner) => corner.y > sample.y && corner.y < receiverY)
      .map((corner) => {
        const scale = (receiverY - sample.y) / (corner.y - sample.y);
        return sample.x + (corner.x - sample.x) * scale;
      });
    return {
      left: Math.min(...projected),
      right: Math.max(...projected),
    };
  });
  const penumbra = {
    left: Math.min(...intervals.map((interval) => interval.left)),
    right: Math.max(...intervals.map((interval) => interval.right)),
  };
  const umbra = {
    left: Math.max(...intervals.map((interval) => interval.left)),
    right: Math.min(...intervals.map((interval) => interval.right)),
  };
  return {
    penumbra,
    umbra: umbra.left < umbra.right ? umbra : null,
    receiverY,
    casterId: occluder.id,
  };
}

function findSafeCorridors(segments) {
  const corridors = [];
  for (const segment of segments) {
    if (segment.kind !== "blocker" || !segment.targetId) {
      continue;
    }

    const platform = platforms.find(
      (item) => item.id === segment.targetId && isCollidablePlatform(item),
    );
    if (!platform) {
      continue;
    }

    const bounds = getPlatformBounds(platform);
    const rayIsLandingOnTop =
      segment.to.y > segment.from.y &&
      Math.abs(segment.to.y - bounds.top) < 1 &&
      segment.to.x >= bounds.left &&
      segment.to.x <= bounds.right;
    if (!rayIsLandingOnTop) {
      continue;
    }

    const halfWidth = Math.min(
      SAFE_CORRIDOR_MAX_HALF_WIDTH,
      (bounds.right - bounds.left - PLAYER_HITBOX.width) / 2 -
        SAFE_CORRIDOR_EDGE_MARGIN,
    );
    if (halfWidth <= 0) {
      continue;
    }

    const centerX = Math.max(
      bounds.left + halfWidth,
      Math.min(bounds.right - halfWidth, segment.to.x),
    );
    corridors.push({
      platformId: platform.id,
      type: platform.type,
      left: centerX - halfWidth,
      right: centerX + halfWidth,
      y: bounds.top,
      impact: { x: segment.to.x, y: segment.to.y },
      warning: eclipseState.warningActive,
      eclipsed: eclipseState.isTotality,
    });
  }
  return corridors;
}

function findDangerZones(source, occluder) {
  const dangerZones = [];
  for (const platform of platforms) {
    if (!isCollidablePlatform(platform)) {
      continue;
    }

    const bounds = getPlatformBounds(platform);
    const shadow = projectShadowToHorizontalSurface(
      source,
      occluder,
      bounds.top,
    );
    if (
      !Number.isFinite(shadow.penumbra.left) ||
      !Number.isFinite(shadow.penumbra.right)
    ) {
      continue;
    }

    const penumbra = {
      left: Math.max(bounds.left, shadow.penumbra.left),
      right: Math.min(bounds.right, shadow.penumbra.right),
    };
    if (penumbra.left >= penumbra.right) {
      continue;
    }

    dangerZones.push({
      platformId: platform.id,
      type: "penumbra",
      left: penumbra.left,
      right: penumbra.right,
      y: bounds.top,
    });

    if (shadow.umbra) {
      const umbra = {
        left: Math.max(penumbra.left, shadow.umbra.left),
        right: Math.min(penumbra.right, shadow.umbra.right),
      };
      if (umbra.left < umbra.right) {
        dangerZones.push({
          platformId: platform.id,
          type: "umbra",
          left: umbra.left,
          right: umbra.right,
          y: bounds.top,
        });
      }
    }
  }
  return dangerZones;
}

function getExitCorridor(corridors = lightSimulation.corridors) {
  const playerHalfWidth = PLAYER_HITBOX.width / 2;
  const exitX = getLevelExitX();
  const exitLeft = exitX - LEVEL_EXIT.radius;
  const exitRight = exitX + LEVEL_EXIT.radius;
  return corridors.find(
    (corridor) =>
      corridor.platformId === LEVEL_EXIT.platformId &&
      corridor.left + playerHalfWidth <= exitRight &&
      corridor.right - playerHalfWidth >= exitLeft,
  ) || null;
}

function getLevelExitX() {
  const platform = platforms.find(
    (item) => item.id === LEVEL_EXIT.platformId,
  );
  return platform
    ? LEVEL_EXIT.x + getPlatformBounds(platform).left - platform.x
    : LEVEL_EXIT.x;
}

function findPlayerDangerZone() {
  if (!playerCharacter.grounded || !playerCharacter.supportPlatformId) {
    return null;
  }

  const hitbox = getPlayerHitbox();
  const hitboxRight = hitbox.x + hitbox.width;
  const isInsideSafeCorridor = lightSimulation.corridors.some(
    (corridor) =>
      !corridor.eclipsed &&
      corridor.platformId === playerCharacter.supportPlatformId &&
      hitbox.x >= corridor.left &&
      hitboxRight <= corridor.right,
  );
  if (isInsideSafeCorridor) {
    return null;
  }

  for (const severity of ["umbra", "penumbra"]) {
    const zone = lightSimulation.dangerZones.find(
      (item) =>
        item.platformId === playerCharacter.supportPlatformId &&
        item.type === severity &&
        hitbox.x < item.right &&
        hitboxRight > item.left,
    );
    if (zone) {
      return zone;
    }
  }
  if (eclipseState.isTotality) {
    return {
      platformId: playerCharacter.supportPlatformId,
      type: "umbra",
      left: hitbox.x,
      right: hitboxRight,
      y: playerCharacter.groundY,
    };
  }
  return null;
}

function isPlayerAtExit() {
  const exitX = getLevelExitX();
  return (
    playerCharacter.grounded &&
    playerCharacter.supportPlatformId === LEVEL_EXIT.platformId &&
    Math.abs(playerCharacter.x - exitX) <= LEVEL_EXIT.radius
  );
}

function updateSafeRouteGameplay(deltaSeconds) {
  playerCharacter.dangerWarningCooldown = Math.max(
    0,
    playerCharacter.dangerWarningCooldown - deltaSeconds,
  );
  const dangerZone = findPlayerDangerZone();
  const nextSeverity = dangerZone ? dangerZone.type : null;
  if (
    nextSeverity &&
    playerCharacter.dangerSeverity === null &&
    playerCharacter.dangerWarningCooldown === 0
  ) {
    announce(
      nextSeverity === "umbra"
        ? "Umbra hazard. Move or jump out of the deep shadow."
        : "Penumbra hazard. Find a marked safe corridor.",
    );
    playerCharacter.dangerWarningCooldown = 1.5;
  }
  playerCharacter.dangerSeverity = nextSeverity;

  if (!isPlayerAtExit()) {
    return;
  }

  const corridor = getExitCorridor();
  const hitbox = getPlayerHitbox();
  if (
    corridor &&
    hitbox.x >= corridor.left &&
    hitbox.x + hitbox.width <= corridor.right &&
    gameEngine.transitionTo(GameState.WON)
  ) {
    completeActiveLevel();
    const wonTitle = document.getElementById("won-title");
    const wonDesc = document.querySelector("#screen-won .screen-description");
    const nextBtn = document.querySelector('#screen-won [data-action="next-level"]');
    if (activeLevelId === LEVELS.length) {
      if (wonTitle) wonTitle.textContent = "THE ECLIPSE HAS BEEN MASTERED";
      if (wonDesc) {
        const completedCount = progress?.completedLevels?.length || LEVELS.length;
        wonDesc.textContent = `All ${completedCount} / ${LEVELS.length} observatory levels completed. You have mastered the Eclipse Periscope!`;
      }
      if (nextBtn) nextBtn.hidden = true;
    } else {
      if (wonTitle) wonTitle.textContent = "Observatory Route Cleared";
      if (wonDesc) wonDesc.textContent = `Level ${activeLevelId} complete. Level ${activeLevelId + 1} is now unlocked.`;
      if (nextBtn) nextBtn.hidden = false;
    }
    announce(
      activeLevelId === LEVELS.length
        ? "THE ECLIPSE HAS BEEN MASTERED!"
        : "Safe corridor reached. The observatory exit is open.",
    );
  }
}

function updateRouteReadout() {
  const output = document.getElementById("route-status");
  if (!(output instanceof HTMLOutputElement)) {
    return;
  }

  const exitCorridor = getExitCorridor();
  const atExit = isPlayerAtExit();
  let state = "searching";
  let message = "No safe corridor. Aim reflected light at a solid platform.";

  if (playerCharacter.dangerSeverity) {
    state = "danger";
    message =
      playerCharacter.dangerSeverity === "umbra"
        ? "UMBRA · leave the deep shadow or reach the green strip."
        : "PENUMBRA · shadow edge ahead; seek the green strip.";
  } else if (exitCorridor) {
    state = "ready";
    message = "EXIT CORRIDOR READY · reach the green strip on the narrow perch.";
  } else if (atExit) {
    state = "danger";
    message = "EXIT LOCKED · redirect the beam onto the narrow perch.";
  } else if (lightSimulation.corridors.length > 0) {
    state = "safe";
    message = "SAFE CORRIDOR FOUND · illuminate the marked exit platform.";
  }

  if (output.textContent.trim() !== message) {
    output.textContent = message;
  }
  output.dataset.routeState = state;
}

function drawLightBeams(simulation, time) {
  const pulse = prefersReducedMotion() ? 0 : (Math.sin(time * 2.4) + 1) * 0.5;
  const aperture = simulation.sources.find((source) => source.id === "sun-aperture");
  if (aperture) {
    const glow = context.createRadialGradient(
      aperture.x,
      aperture.y,
      1,
      aperture.x,
      aperture.y,
      28 + pulse * 3,
    );
    glow.addColorStop(0, "rgba(255, 228, 177, 0.86)");
    glow.addColorStop(0.18, "rgba(255, 198, 129, 0.4)");
    glow.addColorStop(1, "rgba(255, 178, 111, 0)");
    context.save();
    context.globalCompositeOperation = "screen";
    context.fillStyle = glow;
    context.fillRect(aperture.x - 30, aperture.y - 30, 60, 60);
    context.strokeStyle = "rgba(255, 222, 171, 0.8)";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(aperture.x, aperture.y, 4 + pulse, 0, Math.PI * 2);
    context.stroke();
    context.restore();
  }

  context.save();
  context.globalCompositeOperation = "screen";
  context.lineCap = "round";
  for (const segment of simulation.segments) {
    const beam = context.createLinearGradient(
      segment.from.x,
      segment.from.y,
      segment.to.x,
      segment.to.y,
    );
    beam.addColorStop(0, "rgba(255, 203, 136, 0.14)");
    beam.addColorStop(0.5, "rgba(255, 224, 172, 0.44)");
    beam.addColorStop(1, "rgba(255, 247, 215, 0.68)");

    context.globalAlpha = 0.82 + pulse * 0.18;
    context.strokeStyle = "rgba(255, 183, 109, 0.16)";
    context.shadowColor = "rgba(255, 190, 117, 0.88)";
    context.shadowBlur = 20 + pulse * 7;
    context.lineWidth = 15 + pulse * 2;
    context.beginPath();
    context.moveTo(segment.from.x, segment.from.y);
    context.lineTo(segment.to.x, segment.to.y);
    context.stroke();

    context.shadowBlur = 10;
    context.strokeStyle = beam;
    context.lineWidth = 5;
    context.stroke();

    context.shadowBlur = 2;
    context.strokeStyle = "rgba(255, 247, 218, 0.86)";
    context.lineWidth = 1.25;
    context.stroke();
  }

  if (simulation.impact) {
    const { x, y } = simulation.impact.point;
    const impactGlow = context.createRadialGradient(x, y, 1, x, y, 22 + pulse * 4);
    impactGlow.addColorStop(0, "rgba(255, 246, 209, 0.78)");
    impactGlow.addColorStop(0.22, "rgba(255, 194, 117, 0.38)");
    impactGlow.addColorStop(1, "rgba(255, 177, 110, 0)");
    context.fillStyle = impactGlow;
    context.fillRect(x - 26, y - 26, 52, 52);
  }
  context.restore();
}

function drawUmbraPenumbra(shadow, time) {
  if (!shadow || shadow.penumbra.left >= shadow.penumbra.right) {
    return;
  }
  const { penumbra, umbra, receiverY } = shadow;
  const animatedAlpha = prefersReducedMotion()
    ? 0.44
    : 0.38 + (Math.sin(time * 0.8) + 1) * 0.035;
  const gradient = context.createLinearGradient(
    penumbra.left,
    0,
    penumbra.right,
    0,
  );
  if (umbra) {
    const leftCore = (umbra.left - penumbra.left) / (penumbra.right - penumbra.left);
    const rightCore = (umbra.right - penumbra.left) / (penumbra.right - penumbra.left);
    gradient.addColorStop(0, "rgba(9, 15, 29, 0.02)");
    gradient.addColorStop(Math.max(0, leftCore - 0.001), `rgba(10, 15, 28, ${animatedAlpha * 0.32})`);
    gradient.addColorStop(leftCore, `rgba(8, 12, 24, ${animatedAlpha})`);
    gradient.addColorStop(rightCore, `rgba(8, 12, 24, ${animatedAlpha})`);
    gradient.addColorStop(Math.min(1, rightCore + 0.001), `rgba(10, 15, 28, ${animatedAlpha * 0.32})`);
    gradient.addColorStop(1, "rgba(9, 15, 29, 0.02)");
  } else {
    gradient.addColorStop(0, "rgba(9, 15, 29, 0.02)");
    gradient.addColorStop(0.5, `rgba(10, 15, 28, ${animatedAlpha * 0.5})`);
    gradient.addColorStop(1, "rgba(9, 15, 29, 0.02)");
  }

  context.save();
  context.globalCompositeOperation = "multiply";
  context.fillStyle = gradient;
  context.beginPath();
  context.moveTo(penumbra.left, receiverY);
  context.lineTo(penumbra.right, receiverY);
  context.lineTo(penumbra.right - 5, receiverY + 18);
  context.lineTo(penumbra.left + 5, receiverY + 18);
  context.closePath();
  context.fill();

  context.globalCompositeOperation = "screen";
  context.strokeStyle = "rgba(137, 190, 223, 0.36)";
  context.lineWidth = 1;
  for (const edge of [penumbra.left, penumbra.right]) {
    context.beginPath();
    context.moveTo(edge, receiverY + 1);
    context.lineTo(edge, receiverY + 12);
    context.stroke();
  }
  if (umbra) {
    context.strokeStyle = "rgba(239, 191, 139, 0.52)";
    for (const edge of [umbra.left, umbra.right]) {
      context.beginPath();
      context.moveTo(edge, receiverY + 2);
      context.lineTo(edge, receiverY + 15);
      context.stroke();
    }
    context.font = "6px sans-serif";
    context.textAlign = "center";
    context.fillStyle = "rgba(247, 214, 175, 0.76)";
    context.fillText("UMBRA", (umbra.left + umbra.right) * 0.5, receiverY + 12);
    context.fillStyle = "rgba(182, 211, 231, 0.72)";
    context.fillText("PENUMBRA", (penumbra.left + umbra.left) * 0.5, receiverY + 12);
  }
  context.restore();
}

function drawDangerZones(dangerZones, time) {
  const pulse = prefersReducedMotion() ? 0 : (Math.sin(time * 3) + 1) * 0.5;
  for (const zone of dangerZones) {
    const isUmbra = zone.type === "umbra";
    context.save();
    context.globalCompositeOperation = "screen";
    context.fillStyle = isUmbra
      ? `rgba(236, 83, 91, ${0.38 + pulse * 0.12})`
      : `rgba(206, 120, 97, ${0.25 + pulse * 0.08})`;
    context.fillRect(zone.left, zone.y - 3, zone.right - zone.left, 9);
    context.strokeStyle = isUmbra
      ? "rgba(255, 125, 125, 0.88)"
      : "rgba(247, 177, 143, 0.72)";
    context.lineWidth = 1;
    context.setLineDash([3, 3]);
    context.strokeRect(zone.left, zone.y - 3, zone.right - zone.left, 9);
    context.setLineDash([]);
    if (zone.right - zone.left > 36) {
      context.font = "6px sans-serif";
      context.textAlign = "center";
      context.fillStyle = "rgba(255, 227, 207, 0.9)";
      context.fillText(
        isUmbra ? "UMBRA" : "SHADOW",
        (zone.left + zone.right) / 2,
        zone.y - 5,
      );
    }
    context.restore();
  }
}

function drawSafeCorridors(corridors, time) {
  const pulse = prefersReducedMotion() ? 0 : (Math.sin(time * 2.6) + 1) * 0.5;
  for (const corridor of corridors) {
    const width = corridor.right - corridor.left;
    context.save();
    context.globalCompositeOperation = "screen";
    if (corridor.eclipsed) {
      context.fillStyle = `rgba(255, 110, 110, ${0.22 + pulse * 0.14})`;
      context.strokeStyle = "rgba(255, 138, 138, 0.9)";
    } else if (corridor.warning) {
      context.fillStyle = `rgba(255, 193, 94, ${0.26 + pulse * 0.22})`;
      context.strokeStyle = "rgba(255, 214, 128, 0.96)";
    } else {
      context.fillStyle = `rgba(119, 234, 205, ${0.24 + pulse * 0.12})`;
      context.strokeStyle = "rgba(169, 255, 222, 0.92)";
    }
    context.fillRect(corridor.left, corridor.y - 5, width, 8);
    context.lineWidth = 1.5;
    context.strokeRect(corridor.left, corridor.y - 5, width, 8);
    context.fillStyle = corridor.eclipsed
      ? "rgba(255, 180, 180, 0.9)"
      : corridor.warning
        ? "rgba(255, 232, 175, 0.95)"
        : "rgba(219, 255, 235, 0.9)";
    for (let x = corridor.left + 7; x < corridor.right - 4; x += 14) {
      context.beginPath();
      context.moveTo(x, corridor.y - 3);
      context.lineTo(x + 4, corridor.y - 1);
      context.lineTo(x, corridor.y + 1);
      context.closePath();
      context.fill();
    }
    if (width > 72) {
      context.font = "6px sans-serif";
      context.textAlign = "center";
      context.fillText(
        "SAFE CORRIDOR",
        (corridor.left + corridor.right) / 2,
        corridor.y - 8,
      );
    }
    context.restore();
  }
}

function drawLevelExit(corridors, time) {
  const platform = platforms.find(
    (item) => item.id === LEVEL_EXIT.platformId,
  );
  if (!platform || !isCollidablePlatform(platform)) {
    return;
  }

  const bounds = getPlatformBounds(platform);
  const corridor = getExitCorridor(corridors);
  const isReady = corridor !== null;
  const exitX = getLevelExitX();
  const pulse = prefersReducedMotion() ? 0 : (Math.sin(time * 2.2) + 1) * 0.5;
  const centerY = bounds.top - 26;
  const color = isReady ? "#a4f3d4" : "#c78b79";
  context.save();
  context.globalCompositeOperation = "screen";
  const glow = context.createRadialGradient(
    exitX,
    centerY,
    2,
    exitX,
    centerY,
    isReady ? 36 + pulse * 8 : 24,
  );
  glow.addColorStop(0, isReady ? "rgba(158, 255, 213, 0.56)" : "rgba(231, 138, 115, 0.28)");
  glow.addColorStop(1, "rgba(120, 148, 157, 0)");
  context.fillStyle = glow;
  context.fillRect(exitX - 42, centerY - 40, 84, 56);
  context.strokeStyle = color;
  context.lineWidth = isReady ? 2 : 1.5;
  context.beginPath();
  context.arc(exitX, centerY, LEVEL_EXIT.radius, Math.PI, 0);
  context.lineTo(exitX + LEVEL_EXIT.radius, bounds.top);
  context.lineTo(exitX - LEVEL_EXIT.radius, bounds.top);
  context.closePath();
  context.stroke();
  context.font = "7px sans-serif";
  context.textAlign = "center";
  context.fillStyle = color;
  context.fillText(isReady ? "EXIT OPEN" : "EXIT LOCKED", exitX, centerY - 23);
  context.restore();
}

function drawPlayerDangerFeedback(time) {
  if (!playerCharacter.dangerSeverity) {
    return;
  }

  const centerY = playerCharacter.groundY - PLAYER_HITBOX.height / 2;
  const pulse = prefersReducedMotion() ? 0 : (Math.sin(time * 5) + 1) * 0.5;
  context.save();
  context.globalCompositeOperation = "screen";
  context.strokeStyle =
    playerCharacter.dangerSeverity === "umbra"
      ? `rgba(255, 89, 97, ${0.72 + pulse * 0.22})`
      : `rgba(255, 177, 130, ${0.64 + pulse * 0.2})`;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(
    playerCharacter.x,
    centerY,
    21 + pulse * 3,
    -Math.PI * 0.82,
    Math.PI * 0.82,
  );
  context.stroke();
  context.font = "bold 8px sans-serif";
  context.textAlign = "center";
  context.fillStyle = "#ffe4d2";
  context.fillText(
    playerCharacter.dangerSeverity === "umbra" ? "UMBRA!" : "SHADOW!",
    playerCharacter.x,
    centerY - 28,
  );
  context.restore();
}

function getPlayerPose(animation, animationTime, previewLift) {
  const idleCycle = animationTime * 2.4;
  const walkCycle = animationTime * Math.PI * 2 * 1.25;
  const runCycle = animationTime * Math.PI * 2 * 2;
  const pose = {
    lift: 0,
    bob: 0,
    lean: 0,
    armLeft: -0.08,
    armRight: 0.12,
    legLeft: 0,
    legRight: 0,
    crouch: 0,
  };

  if (animation === PLAYER_ANIMATIONS.IDLE) {
    pose.bob = Math.sin(idleCycle) * 1.2;
    pose.lean = Math.sin(idleCycle * 0.5) * 0.018;
    pose.armLeft += Math.sin(idleCycle * 0.8) * 0.025;
    pose.armRight -= Math.sin(idleCycle * 0.8) * 0.025;
  } else if (animation === PLAYER_ANIMATIONS.WALK) {
    pose.bob = Math.abs(Math.sin(walkCycle)) * 1.4;
    pose.lean = 0.035;
    pose.armLeft = Math.sin(walkCycle) * 0.42;
    pose.armRight = -Math.sin(walkCycle) * 0.42;
    pose.legLeft = -Math.sin(walkCycle) * 0.34;
    pose.legRight = Math.sin(walkCycle) * 0.34;
  } else if (animation === PLAYER_ANIMATIONS.RUN) {
    pose.bob = Math.abs(Math.sin(runCycle)) * 2.2;
    pose.lean = 0.12;
    pose.armLeft = Math.sin(runCycle) * 0.78;
    pose.armRight = -Math.sin(runCycle) * 0.78;
    pose.legLeft = -Math.sin(runCycle) * 0.62;
    pose.legRight = Math.sin(runCycle) * 0.62;
  } else if (animation === PLAYER_ANIMATIONS.JUMP) {
    const progress = Math.min(animationTime / PLAYER_ANIMATION_DURATIONS[animation], 1);
    pose.lift = previewLift ? 3 + Math.sin(progress * Math.PI * 0.5) * 20 : 0;
    pose.lean = -0.08;
    pose.armLeft = -0.66;
    pose.armRight = 0.68;
    pose.legLeft = -0.22;
    pose.legRight = 0.3;
  } else if (animation === PLAYER_ANIMATIONS.FALL) {
    const progress = Math.min(animationTime / PLAYER_ANIMATION_DURATIONS[animation], 1);
    pose.lift = previewLift ? 22 * (1 - progress) : 0;
    pose.lean = 0.035;
    pose.armLeft = -0.9;
    pose.armRight = 0.9;
    pose.legLeft = -0.3;
    pose.legRight = 0.28;
  } else if (animation === PLAYER_ANIMATIONS.LAND) {
    const rebound = Math.exp(-animationTime * 10);
    pose.bob = Math.sin(animationTime * 16) * rebound * 1.4;
    pose.crouch = rebound * 0.16;
    pose.armLeft = -0.12 - rebound * 0.2;
    pose.armRight = 0.16 + rebound * 0.2;
  }

  return pose;
}

function getDisplayedPlayerPose() {
  const currentPose = getPlayerPose(
    playerCharacter.animation,
    playerCharacter.animationTime,
    playerCharacter.animationIsPreview,
  );
  if (!playerCharacter.transitionFromPose) {
    return currentPose;
  }

  const linearAmount = Math.min(playerCharacter.transitionTime / PLAYER_TRANSITION_SECONDS, 1);
  const amount = linearAmount * linearAmount * (3 - 2 * linearAmount);
  if (amount === 1) {
    playerCharacter.transitionFromPose = null;
    return currentPose;
  }

  const blendedPose = {};
  for (const key of Object.keys(currentPose)) {
    const from = playerCharacter.transitionFromPose[key];
    blendedPose[key] = from + (currentPose[key] - from) * amount;
  }
  return blendedPose;
}

function drawPlayerLimb(startX, startY, length, angle, color, width, isLeg) {
  context.save();
  context.translate(startX, startY);
  context.rotate(angle);
  context.lineCap = "round";
  context.lineWidth = width + 3;
  context.strokeStyle = "#101722";
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(0, length);
  context.stroke();
  context.lineWidth = width;
  context.strokeStyle = color;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(0, length);
  context.stroke();

  if (isLeg) {
    context.fillStyle = "#202532";
    context.strokeStyle = "#0e1520";
    context.lineWidth = 1.5;
    context.beginPath();
    context.moveTo(-width * 0.55, length - 3);
    context.lineTo(width * 0.55, length - 3);
    context.lineTo(width * 0.95, length + 2);
    context.lineTo(width * 0.75, length + 5);
    context.lineTo(-width * 0.9, length + 5);
    context.closePath();
    context.fill();
    context.stroke();
    context.strokeStyle = "#bd956d";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(-width * 0.55, length);
    context.lineTo(width * 0.55, length);
    context.stroke();
  } else {
    context.fillStyle = "#d2a274";
    context.beginPath();
    context.arc(0, length, width * 0.48, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawPlayerCharacter() {
  const pose = getDisplayedPlayerPose();
  const footY = playerCharacter.groundY - pose.lift + pose.bob;
  const hitbox = getPlayerHitbox(pose);

  const shadow = context.createRadialGradient(
    playerCharacter.x,
    playerCharacter.groundY + 2,
    2,
    playerCharacter.x,
    playerCharacter.groundY + 2,
    23,
  );
  shadow.addColorStop(0, "rgba(4, 7, 12, 0.62)");
  shadow.addColorStop(1, "rgba(4, 7, 12, 0)");
  context.fillStyle = shadow;
  context.beginPath();
  context.ellipse(playerCharacter.x, playerCharacter.groundY + 2, 23, 8, 0, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.translate(playerCharacter.x, footY);
  context.scale(playerCharacter.facing, 1);

  drawPlayerLimb(-5, -31, 25, pose.legLeft, "#354252", 7, true);
  drawPlayerLimb(5, -31, 25, pose.legRight, "#435064", 7, true);
  drawPlayerLimb(-10, -49, 19, pose.armLeft, "#344154", 7, false);

  context.save();
  context.translate(0, -37);
  context.rotate(pose.lean);
  context.translate(0, 37);

  context.fillStyle = "#222b39";
  context.strokeStyle = "#111a27";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-10, -49);
  context.lineTo(-20, -45);
  context.lineTo(-18, -28);
  context.lineTo(-11, -27);
  context.lineTo(-8, -39);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = "#c69b6b";
  context.fillRect(-18, -43, 3, 10);

  context.save();
  context.translate(0, -8);
  context.scale(1, 1 - pose.crouch);
  context.translate(0, 8);

  const cloak = context.createLinearGradient(-18, -47, 19, -8);
  cloak.addColorStop(0, "#435064");
  cloak.addColorStop(0.42, "#263447");
  cloak.addColorStop(1, "#121e2c");
  context.fillStyle = cloak;
  context.strokeStyle = "#101722";
  context.lineWidth = 2.5;
  context.beginPath();
  context.moveTo(-10, -53);
  context.quadraticCurveTo(-17, -48, -14, -34);
  context.lineTo(-20, -8);
  context.quadraticCurveTo(-1, -3, 18, -8);
  context.lineTo(12, -34);
  context.quadraticCurveTo(16, -48, 8, -53);
  context.closePath();
  context.fill();
  context.stroke();

  context.strokeStyle = "#c69b6b";
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(-15, -12);
  context.quadraticCurveTo(-1, -8, 15, -12);
  context.moveTo(-9, -49);
  context.quadraticCurveTo(-1, -43, 8, -49);
  context.stroke();

  context.fillStyle = "#d2aa78";
  context.beginPath();
  context.arc(0, -41, 4, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#8b684d";
  context.lineWidth = 1;
  context.beginPath();
  context.arc(0, -41, 2.2, 0.15, Math.PI * 1.6);
  context.stroke();
  context.restore();

  context.fillStyle = "#9c704d";
  context.beginPath();
  context.ellipse(1, -62, 6, 8, -0.08, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#293241";
  context.beginPath();
  context.moveTo(-11, -61);
  context.quadraticCurveTo(-14, -77, 0, -79);
  context.quadraticCurveTo(14, -77, 11, -60);
  context.lineTo(7, -53);
  context.lineTo(-9, -54);
  context.closePath();
  context.fill();
  context.strokeStyle = "#101722";
  context.lineWidth = 2;
  context.stroke();

  context.strokeStyle = "#cba274";
  context.lineWidth = 2;
  context.beginPath();
  context.arc(0, -66, 10, Math.PI * 1.08, Math.PI * 1.92);
  context.stroke();
  context.fillStyle = "#ebc99b";
  context.beginPath();
  context.arc(3, -63, 1.1, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "rgba(239, 209, 166, 0.72)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(-6, -52);
  context.quadraticCurveTo(0, -47, 7, -52);
  context.stroke();

  context.restore();
  drawPlayerLimb(10, -49, 19, pose.armRight, "#435064", 7, false);
  context.restore();

  if (playerCharacter.showHitbox) {
    context.save();
    context.setLineDash([4, 3]);
    context.lineWidth = 1.5;
    context.fillStyle = "rgba(108, 205, 217, 0.12)";
    context.strokeStyle = "rgba(142, 231, 236, 0.9)";
    context.fillRect(hitbox.x, hitbox.y, hitbox.width, hitbox.height);
    context.strokeRect(hitbox.x, hitbox.y, hitbox.width, hitbox.height);
    context.restore();
  }
}

function getPlayerHitbox(pose = getDisplayedPlayerPose()) {
  const bottom = playerCharacter.animationIsPreview
    ? playerCharacter.groundY - pose.lift + pose.bob
    : playerCharacter.groundY;
  return {
    x: playerCharacter.x - PLAYER_HITBOX.width / 2,
    y: bottom - PLAYER_HITBOX.height,
    width: PLAYER_HITBOX.width,
    height: PLAYER_HITBOX.height,
  };
}

function getPlatformOffset() {
  return parallaxPosition.x * 0.82;
}

function getPlatformBounds(platform, previous = false) {
  const x = previous ? platform.previousX : platform.x;
  const y = previous ? platform.previousY : platform.y;
  const offset = previous ? platform.previousOffset : getPlatformOffset();
  return {
    left: x + offset,
    right: x + offset + platform.width,
    top: y,
    bottom: y + platform.height,
  };
}

function isCollidablePlatform(platform) {
  return platform.active && platform.collidable;
}

function overlapsHorizontally(left, right, bounds) {
  return left < bounds.right && right > bounds.left;
}

function overlapsVertically(top, bottom, bounds) {
  return top < bounds.bottom && bottom > bounds.top;
}

function updatePlatforms(deltaSeconds) {
  updateUnstablePlatformTimers(deltaSeconds);
  const currentOffset = getPlatformOffset();
  for (const platform of platforms) {
    platform.previousX = platform.x;
    platform.previousY = platform.y;
    platform.previousOffset = previousPlatformOffset;

    if (platform.motion) {
      platform.elapsed += deltaSeconds;
      const progress =
        (platform.elapsed / platform.motion.period) * Math.PI * 2 + platform.motion.phase;
      const displacement = Math.sin(progress) * platform.motion.amplitude;
      if (platform.motion.axis === "x") {
        platform.x = platform.originX + displacement;
      } else {
        platform.y = platform.originY + displacement;
      }
    }

    platform.deltaX =
      platform.x - platform.previousX + currentOffset - previousPlatformOffset;
    platform.deltaY = platform.y - platform.previousY;
  }
  previousPlatformOffset = currentOffset;
}

function resetPlatforms() {
  previousPlatformOffset = getPlatformOffset();
  for (const platform of platforms) {
    platform.x = platform.originX;
    platform.y = platform.originY;
    platform.previousX = platform.originX;
    platform.previousY = platform.originY;
    platform.previousOffset = previousPlatformOffset;
    platform.deltaX = 0;
    platform.deltaY = 0;
    platform.elapsed = 0;
    platform.active = true;
    platform.collapseTriggered = false;
    platform.collapseTimeRemaining = null;
    platform.collapseElapsed = 0;
  }
}

function startUnstablePlatformCountdown(platform) {
  if (
    platform.type !== "unstable" ||
    !platform.active ||
    platform.collapseTriggered
  ) {
    return false;
  }

  platform.collapseTriggered = true;
  platform.collapseTimeRemaining = platform.collapseDelaySeconds;
  platform.collapseElapsed = 0;
  announce("The fractured bridge is crumbling. Move quickly!");
  return true;
}

function updateUnstablePlatformTimers(deltaSeconds) {
  for (const platform of platforms) {
    if (platform.type !== "unstable") {
      continue;
    }

    if (!platform.active) {
      platform.collapseElapsed += deltaSeconds;
      continue;
    }
    if (!platform.collapseTriggered) {
      continue;
    }

    platform.collapseTimeRemaining = Math.max(
      0,
      platform.collapseTimeRemaining - deltaSeconds,
    );
    if (platform.collapseTimeRemaining === 0) {
      platform.active = false;
      platform.collapseElapsed = 0;
      announce("The fractured bridge collapsed!");
    }
  }
}

function findPlayerSupport() {
  const hitbox = getPlayerHitbox();
  let support = null;
  for (const platform of platforms) {
    if (!isCollidablePlatform(platform)) {
      continue;
    }
    const bounds = getPlatformBounds(platform);
    if (
      Math.abs(bounds.top - playerCharacter.groundY) < 1 &&
      overlapsHorizontally(hitbox.x, hitbox.x + hitbox.width, bounds) &&
      (support === null || bounds.top < getPlatformBounds(support).top)
    ) {
      support = platform;
    }
  }
  return support;
}

function resolvePlayerHorizontalCollisions(previousX, proposedX) {
  const halfWidth = PLAYER_HITBOX.width / 2;
  const playerTop = playerCharacter.groundY - PLAYER_HITBOX.height;
  const playerBottom = playerCharacter.groundY;
  let resolvedX = proposedX;
  let blocked = false;

  for (const platform of platforms) {
    if (!isCollidablePlatform(platform)) {
      continue;
    }
    const bounds = getPlatformBounds(platform);
    const previousBounds = getPlatformBounds(platform, true);
    if (!overlapsVertically(playerTop, playerBottom, bounds)) {
      continue;
    }

    const previousPlayerLeft = previousX - halfWidth;
    const previousPlayerRight = previousX + halfWidth;
    const nextPlayerLeft = resolvedX - halfWidth;
    const nextPlayerRight = resolvedX + halfWidth;
    let collisionSide = 0;

    if (
      previousPlayerRight <= previousBounds.left &&
      nextPlayerRight > bounds.left
    ) {
      collisionSide = -1;
    } else if (
      previousPlayerLeft >= previousBounds.right &&
      nextPlayerLeft < bounds.right
    ) {
      collisionSide = 1;
    } else if (overlapsHorizontally(nextPlayerLeft, nextPlayerRight, bounds)) {
      const relativeMovement = resolvedX - previousX - platform.deltaX;
      if (relativeMovement > 0) {
        collisionSide = -1;
      } else if (relativeMovement < 0) {
        collisionSide = 1;
      } else {
        collisionSide =
          previousX < (bounds.left + bounds.right) / 2 ? -1 : 1;
      }
    }

    if (collisionSide < 0) {
      const stoppedX = bounds.left - halfWidth;
      if (resolvedX > stoppedX) {
        resolvedX = stoppedX;
        blocked = true;
      }
    } else if (collisionSide > 0) {
      const stoppedX = bounds.right + halfWidth;
      if (resolvedX < stoppedX) {
        resolvedX = stoppedX;
        blocked = true;
      }
    }
  }

  const boundedX = Math.max(
    halfWidth,
    Math.min(WIDTH - halfWidth, resolvedX),
  );
  return { x: boundedX, blocked: blocked || boundedX !== proposedX };
}

function findPlayerVerticalCollision(previousFootY, nextFootY) {
  const hitboxX = playerCharacter.x - PLAYER_HITBOX.width / 2;
  const hitboxRight = hitboxX + PLAYER_HITBOX.width;
  const previousTop = previousFootY - PLAYER_HITBOX.height;
  const nextTop = nextFootY - PLAYER_HITBOX.height;
  let collision = null;

  for (const platform of platforms) {
    if (!isCollidablePlatform(platform)) {
      continue;
    }
    const bounds = getPlatformBounds(platform);
    const previousBounds = getPlatformBounds(platform, true);
    if (!overlapsHorizontally(hitboxX, hitboxRight, bounds)) {
      continue;
    }

    if (
      nextFootY >= previousFootY &&
      previousFootY <= previousBounds.top &&
      nextFootY >= bounds.top &&
      (collision === null || bounds.top < collision.bounds.top)
    ) {
      collision = { type: "landing", platform, bounds };
    } else if (
      nextFootY < previousFootY &&
      previousTop >= previousBounds.bottom &&
      nextTop <= bounds.bottom &&
      (collision === null ||
        (collision.type === "ceiling" && bounds.bottom > collision.bounds.bottom))
    ) {
      collision = { type: "ceiling", platform, bounds };
    }
  }

  return collision;
}

function updatePlayerMovement(deltaSeconds) {
  updatePlatforms(deltaSeconds);

  let support = playerCharacter.grounded
    ? platforms.find((platform) => platform.id === playerCharacter.supportPlatformId)
    : null;
  if (support && isCollidablePlatform(support)) {
    playerCharacter.x += support.deltaX;
    playerCharacter.groundY += support.deltaY;
    startUnstablePlatformCountdown(support);
  } else if (playerCharacter.grounded) {
    support = findPlayerSupport();
    if (!support) {
      playerCharacter.grounded = false;
      playerCharacter.supportPlatformId = null;
      playerCharacter.velocityY = 0;
      setPlayerAnimation(PLAYER_ANIMATIONS.FALL, false);
    }
  }

  const input = playerCharacter.input;
  const direction = Number(input.right.size > 0) - Number(input.left.size > 0);

  if (direction === 0) {
    const friction = PLAYER_PHYSICS.friction * deltaSeconds;
    if (Math.abs(playerCharacter.velocityX) <= friction) {
      playerCharacter.velocityX = 0;
    } else {
      playerCharacter.velocityX -= Math.sign(playerCharacter.velocityX) * friction;
    }
  } else {
    playerCharacter.velocityX = Math.max(
      -PLAYER_PHYSICS.maxSpeed,
      Math.min(
        PLAYER_PHYSICS.maxSpeed,
        playerCharacter.velocityX + direction * PLAYER_PHYSICS.acceleration * deltaSeconds,
      ),
    );
    const facing = direction < 0 ? "left" : "right";
    if (playerCharacter.facing !== (direction < 0 ? -1 : 1)) {
      setPlayerFacing(facing);
    }
  }

  const previousX = playerCharacter.x;
  const requestedX = previousX + playerCharacter.velocityX * deltaSeconds;
  const boundedX = Math.max(
    PLAYER_HITBOX.width / 2,
    Math.min(
      WIDTH - PLAYER_HITBOX.width / 2,
      requestedX,
    ),
  );
  const horizontalResult = resolvePlayerHorizontalCollisions(previousX, boundedX);
  playerCharacter.x = horizontalResult.x;
  if (horizontalResult.blocked) {
    playerCharacter.velocityX = 0;
  }

  if (playerCharacter.grounded) {
    support = findPlayerSupport();
    if (support) {
      playerCharacter.supportPlatformId = support.id;
      playerCharacter.groundY = getPlatformBounds(support).top;
      startUnstablePlatformCountdown(support);
    } else {
      playerCharacter.grounded = false;
      playerCharacter.supportPlatformId = null;
      playerCharacter.velocityY = 0;
      setPlayerAnimation(PLAYER_ANIMATIONS.FALL, false);
    }
  }

  if (playerCharacter.grounded) {
    if (playerCharacter.animation !== PLAYER_ANIMATIONS.LAND) {
      if (Math.abs(playerCharacter.velocityX) < 3) {
        if (!playerCharacter.animationIsPreview && playerCharacter.animation !== PLAYER_ANIMATIONS.IDLE) {
          setPlayerAnimation(PLAYER_ANIMATIONS.IDLE, false);
        }
      } else {
        const animation =
          Math.abs(playerCharacter.velocityX) > PLAYER_PHYSICS.maxSpeed * 0.72
            ? PLAYER_ANIMATIONS.RUN
            : PLAYER_ANIMATIONS.WALK;
        if (playerCharacter.animationIsPreview || playerCharacter.animation !== animation) {
          setPlayerAnimation(animation, false);
        }
      }
    } else if (direction !== 0 && playerCharacter.animationIsPreview) {
      setPlayerAnimation(PLAYER_ANIMATIONS.WALK, false);
    }
  } else {
    if (
      playerCharacter.velocityY >= 0 &&
      playerCharacter.animation !== PLAYER_ANIMATIONS.FALL
    ) {
      setPlayerAnimation(PLAYER_ANIMATIONS.FALL, false);
    }

    const previousFootY = playerCharacter.groundY;
    playerCharacter.velocityY = Math.min(
      PLAYER_PHYSICS.maxFallSpeed,
      playerCharacter.velocityY + PLAYER_PHYSICS.gravity * deltaSeconds,
    );
    const nextFootY = previousFootY + playerCharacter.velocityY * deltaSeconds;
    const collision = findPlayerVerticalCollision(previousFootY, nextFootY);
    if (collision && collision.type === "landing") {
      playerCharacter.groundY = collision.bounds.top;
      playerCharacter.velocityY = 0;
      playerCharacter.grounded = true;
      playerCharacter.supportPlatformId = collision.platform.id;
      startUnstablePlatformCountdown(collision.platform);
      setPlayerAnimation(PLAYER_ANIMATIONS.LAND, false);
    } else if (collision && collision.type === "ceiling") {
      playerCharacter.groundY = collision.bounds.bottom + PLAYER_HITBOX.height;
      playerCharacter.velocityY = 0;
      playerCharacter.supportPlatformId = null;
    } else {
      playerCharacter.groundY = nextFootY;
      playerCharacter.supportPlatformId = null;
    }
  }

  updatePeriscopes(deltaSeconds);
  updateSafeRouteGameplay(deltaSeconds);
}

function setPlayerInput(inputName, source, pressed) {
  const sources = playerCharacter.input[inputName];
  if (!(sources instanceof Set)) {
    throw new Error(`Unknown player input: ${inputName}`);
  }

  if (pressed) {
    if (gameEngine.state !== GameState.PLAYING || sources.has(source)) {
      return false;
    }
    sources.add(source);
    if (inputName === "jump") {
      tryJump();
    }
  } else {
    sources.delete(source);
  }

  return true;
}

function tryJump() {
  if (gameEngine.state !== GameState.PLAYING || !playerCharacter.grounded) {
    return false;
  }

  playerCharacter.grounded = false;
  playerCharacter.supportPlatformId = null;
  playerCharacter.velocityY = PLAYER_PHYSICS.jumpVelocity;
  setPlayerAnimation(PLAYER_ANIMATIONS.JUMP, false);
  return true;
}

function stopPeriscopeDrag() {
  for (const periscope of periscopes) {
    const pointerId = periscope.draggingPointerId;
    periscope.draggingPointerId = null;
    if (pointerId !== null && gameShell.hasPointerCapture(pointerId)) {
      gameShell.releasePointerCapture(pointerId);
    }
  }
}

function clearPlayerInputs() {
  for (const sources of Object.values(playerCharacter.input)) {
    sources.clear();
  }
  activePlayerPointers.clear();
  activeKeyboardControlInputs.clear();
  for (const periscope of periscopes) {
    periscope.rotateCounterclockwise = false;
    periscope.rotateClockwise = false;
  }
  stopPeriscopeDrag();
}

function resetPlayerCharacter() {
  clearPlayerInputs();
  resetPlatforms();
  resetSentries(activeLevelId);
  resetEclipseState(activeLevelId);
  playerCharacter.x = playerCharacter.spawnX;
  playerCharacter.groundY = playerCharacter.spawnGroundY;
  playerCharacter.velocityX = 0;
  playerCharacter.velocityY = 0;
  playerCharacter.grounded = true;
  playerCharacter.supportPlatformId = null;
  playerCharacter.facing = 1;
  playerCharacter.animation = PLAYER_ANIMATIONS.IDLE;
  playerCharacter.animationTime = 0;
  playerCharacter.animationIsPreview = false;
  playerCharacter.transitionTime = PLAYER_TRANSITION_SECONDS;
  playerCharacter.transitionFromPose = null;
  playerCharacter.showHitbox = false;
  playerCharacter.dangerSeverity = null;
  playerCharacter.dangerWarningCooldown = 0;
  const support = findPlayerSupport();
  playerCharacter.supportPlatformId = support ? support.id : null;
  periscopes.forEach((periscope) => periscope.reset());
  selectedPeriscope = null;
  updateAnimationPreviewControls();
  updatePeriscopeControls();
}

function restartLevel() {
  if (gameEngine.state !== GameState.PLAYING && gameEngine.state !== GameState.PAUSED) {
    return false;
  }

  parallaxTarget = { x: 0, y: 0 };
  parallaxPosition = { x: 0, y: 0 };
  resetPlayerCharacter();
  if (gameEngine.state === GameState.PAUSED) {
    gameEngine.transitionTo(GameState.PLAYING);
  } else {
    gameEngine.requestRender();
  }
  announce("Level restarted.");
  return true;
}

function selectPeriscope(periscope) {
  if (periscope !== null && !periscopes.includes(periscope)) {
    return false;
  }
  if (selectedPeriscope === periscope) {
    return false;
  }
  stopPeriscopeDrag();
  for (const item of periscopes) {
    item.selected = false;
    item.rotateCounterclockwise = false;
    item.rotateClockwise = false;
  }
  selectedPeriscope = periscope;
  if (selectedPeriscope) {
    selectedPeriscope.selected = true;
  }
  updatePeriscopeControls();
  gameEngine.requestRender();
  return true;
}

function updatePeriscopeControls() {
  const selector = document.querySelector('[data-action="select-periscope"]');
  if (selector instanceof HTMLSelectElement) {
    selector.value = selectedPeriscope ? selectedPeriscope.id : "";
  }

  const angle = document.getElementById("periscope-angle");
  if (angle) {
    angle.textContent = selectedPeriscope
      ? `${Math.round((selectedPeriscope.angle * 180) / Math.PI)}°`
      : "—";
  }

  const status = document.getElementById("periscope-status");
  if (status) {
    if (!selectedPeriscope) {
      status.textContent = "Select a telescope to see its rotation";
    } else if (!selectedPeriscope.illuminated) {
      status.textContent = `${selectedPeriscope.name} selected · No light reaches this mirror`;
    } else {
      const direction = selectedPeriscope.lightOutputDirection;
      const degrees =
        (Math.atan2(direction.y, direction.x) * 180) / Math.PI;
      status.textContent =
        `${selectedPeriscope.name} selected · Light exits at ${Math.round(degrees)}°`;
    }
  }
}

function updatePeriscopes(deltaSeconds) {
  let selectedAngleChanged = false;
  for (const periscope of periscopes) {
    const changed = periscope.update(deltaSeconds);
    selectedAngleChanged = selectedAngleChanged || (changed && periscope.selected);
  }
  if (selectedAngleChanged) {
    updatePeriscopeControls();
  }
}

function updatePlayerAnimation(deltaSeconds) {
  playerCharacter.animationTime += deltaSeconds;
  playerCharacter.transitionTime += deltaSeconds;

  const animationDuration = PLAYER_ANIMATION_DURATIONS[playerCharacter.animation];
  if (animationDuration === undefined || playerCharacter.animationTime < animationDuration) {
    return;
  }

  if (!playerCharacter.animationIsPreview) {
    if (playerCharacter.animation === PLAYER_ANIMATIONS.LAND) {
      setPlayerAnimation(PLAYER_ANIMATIONS.IDLE, false);
    }
    return;
  }

  const nextAnimation = {
    [PLAYER_ANIMATIONS.JUMP]: PLAYER_ANIMATIONS.FALL,
    [PLAYER_ANIMATIONS.FALL]: PLAYER_ANIMATIONS.LAND,
    [PLAYER_ANIMATIONS.LAND]: PLAYER_ANIMATIONS.IDLE,
  }[playerCharacter.animation];
  if (nextAnimation) {
    setPlayerAnimation(nextAnimation, true);
  }
}

function setPlayerAnimation(animation, isPreview = true) {
  if (!Object.values(PLAYER_ANIMATIONS).includes(animation)) {
    announce(`Unknown player animation: ${String(animation)}.`);
    return false;
  }

  playerCharacter.transitionFromPose = getDisplayedPlayerPose();
  playerCharacter.animation = animation;
  playerCharacter.animationTime = 0;
  playerCharacter.animationIsPreview = isPreview;
  playerCharacter.transitionTime = 0;
  updateAnimationPreviewControls();
  gameEngine.requestRender();
  return true;
}

function setPlayerFacing(direction) {
  if (direction !== "left" && direction !== "right") {
    announce("Player direction must be left or right.");
    return false;
  }

  playerCharacter.facing = direction === "left" ? -1 : 1;
  updateAnimationPreviewControls();
  gameEngine.requestRender();
  return true;
}

function togglePlayerHitbox() {
  playerCharacter.showHitbox = !playerCharacter.showHitbox;
  updateAnimationPreviewControls();
  gameEngine.requestRender();
}

function updateAnimationPreviewControls() {
  for (const button of document.querySelectorAll("[data-preview-animation]")) {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.previewAnimation === playerCharacter.animation),
    );
  }

  for (const button of document.querySelectorAll("[data-preview-facing]")) {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.previewFacing === (playerCharacter.facing < 0 ? "left" : "right")),
    );
  }

  const animationStatus = document.getElementById("player-animation-status");
  if (animationStatus) {
    animationStatus.textContent = PLAYER_ANIMATION_LABELS[playerCharacter.animation];
  }

  const hitboxButton = document.querySelector("[data-preview-hitbox]");
  if (hitboxButton instanceof HTMLButtonElement) {
    hitboxButton.setAttribute("aria-pressed", String(playerCharacter.showHitbox));
    hitboxButton.textContent = playerCharacter.showHitbox ? "Hide hitbox" : "Show hitbox";
  }
}

function drawEnvironmentStars(time) {
  const stars = [
    [35, 54], [94, 122], [153, 44], [211, 89], [279, 35], [344, 118],
    [395, 65], [462, 39], [523, 102], [577, 56], [631, 31], [786, 44],
    [846, 91], [918, 52], [59, 206], [174, 178], [350, 190], [536, 188],
    [847, 205], [927, 164], [268, 155], [474, 143], [592, 209], [754, 228],
  ];

  context.save();
  for (let index = 0; index < stars.length; index += 1) {
    const [x, y] = stars[index];
    const twinkle = prefersReducedMotion() ? 0.62 : 0.45 + Math.sin(time * 1.4 + index) * 0.2;
    context.globalAlpha = twinkle;
    context.fillStyle = index % 5 === 0 ? "#f5d6b1" : "#c7d7e8";
    context.beginPath();
    context.arc(x + parallaxPosition.x * 0.035, y, index % 7 === 0 ? 1.7 : 1, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawEnvironmentEclipse(time) {
  const totality = eclipseState.totality;
  const lunarOffsetX = prefersReducedMotion()
    ? 0
    : Math.cos(eclipseState.phase * Math.PI * 2) * 34;
  const glow = context.createRadialGradient(738, 147, 52, 738, 147, 196 + totality * 36);
  glow.addColorStop(0, `rgba(244, 191, 142, ${0.28 + totality * 0.26})`);
  glow.addColorStop(0.44, `rgba(215, 164, 145, ${0.12 + totality * 0.14})`);
  glow.addColorStop(1, "rgba(120, 157, 198, 0)");
  context.fillStyle = glow;
  context.fillRect(534, 0, 408, 352);

  const coronaPulse = prefersReducedMotion() ? 0 : Math.sin(time * 0.55) * 1.4;
  context.save();
  context.shadowColor = `rgba(255, 202, 152, ${0.72 + totality * 0.28})`;
  context.shadowBlur = 24 + totality * 24 + coronaPulse;
  context.strokeStyle = "#efc69f";
  context.lineWidth = 2.5 + totality * 1.5;
  context.beginPath();
  context.arc(738, 147, 77, 0, Math.PI * 2);
  context.stroke();
  context.restore();

  const lunarX = 738 + lunarOffsetX;
  const lunarDisk = context.createRadialGradient(lunarX - 23, 126, 4, lunarX + 2, 151, 81);
  lunarDisk.addColorStop(0, "#060b15");
  lunarDisk.addColorStop(0.78, "#101727");
  lunarDisk.addColorStop(1, "#24273a");
  context.fillStyle = lunarDisk;
  context.beginPath();
  context.arc(lunarX, 147, 73, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.strokeStyle = `rgba(248, 219, 180, ${0.42 + totality * 0.45})`;
  context.lineWidth = 1 + totality * 0.8;
  context.beginPath();
  context.arc(738, 147, 83, -0.75, 0.26);
  context.stroke();
  context.restore();
}

function drawEclipseAtmosphere(time) {
  const totality = eclipseState.totality;
  if (totality > 0.05) {
    context.save();
    context.fillStyle = `rgba(5, 8, 18, ${totality * 0.34})`;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.restore();
  }

  if (eclipseState.warningActive || eclipseState.isTotality) {
    const pulse = prefersReducedMotion() ? 1 : 0.65 + 0.35 * Math.sin(time * 6);
    context.save();
    context.font = "bold 12px sans-serif";
    context.textAlign = "center";
    context.fillStyle = eclipseState.isTotality
      ? `rgba(255, 128, 128, ${0.85 * pulse})`
      : `rgba(255, 208, 122, ${0.9 * pulse})`;
    context.fillText(
      eclipseState.isTotality
        ? "TOTALITY — CORRIDORS ECLIPSED"
        : "ECLIPSE APPROACHING — CORRIDORS AT RISK",
      WIDTH / 2,
      28,
    );
    context.restore();
  }
}

function drawMoonlight(time) {
  context.save();
  context.beginPath();
  context.moveTo(676, 196);
  context.lineTo(811, 196);
  context.lineTo(960, 450);
  context.lineTo(563, 450);
  context.closePath();
  context.clip();

  const beam = context.createLinearGradient(0, 185, 0, 450);
  beam.addColorStop(0, "rgba(172, 199, 224, 0.12)");
  beam.addColorStop(0.55, "rgba(180, 198, 219, 0.06)");
  beam.addColorStop(1, "rgba(203, 169, 145, 0)");
  context.fillStyle = beam;
  context.fillRect(540, 185, 440, 270);

  const warmHorizon = context.createRadialGradient(810, 318, 12, 810, 318, 280);
  warmHorizon.addColorStop(0, "rgba(232, 161, 119, 0.18)");
  warmHorizon.addColorStop(1, "rgba(232, 161, 119, 0)");
  context.fillStyle = warmHorizon;
  context.fillRect(530, 180, 430, 300);
  context.restore();

  if (!prefersReducedMotion()) {
    context.save();
    context.globalAlpha = 0.12 + (Math.sin(time * 0.35) + 1) * 0.025;
    context.fillStyle = "#c5d5e7";
    context.fillRect(715, 210, 1, 164);
    context.restore();
  }
}

function drawDistantRidges(offset) {
  context.save();
  context.translate(offset, 0);
  context.fillStyle = "#1b2637";
  context.beginPath();
  context.moveTo(-20, 343);
  context.lineTo(64, 283);
  context.lineTo(138, 315);
  context.lineTo(230, 245);
  context.lineTo(307, 303);
  context.lineTo(399, 254);
  context.lineTo(480, 324);
  context.lineTo(574, 260);
  context.lineTo(654, 317);
  context.lineTo(750, 260);
  context.lineTo(846, 312);
  context.lineTo(938, 256);
  context.lineTo(990, 293);
  context.lineTo(990, 402);
  context.lineTo(-20, 402);
  context.closePath();
  context.fill();

  context.strokeStyle = "rgba(183, 197, 216, 0.12)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(64, 283);
  context.lineTo(138, 315);
  context.lineTo(230, 245);
  context.lineTo(307, 303);
  context.lineTo(399, 254);
  context.lineTo(480, 324);
  context.stroke();

  const ridgeLight = context.createLinearGradient(0, 280, 0, 390);
  ridgeLight.addColorStop(0, "rgba(182, 198, 218, 0.16)");
  ridgeLight.addColorStop(1, "rgba(182, 198, 218, 0)");
  context.fillStyle = ridgeLight;
  context.fillRect(0, 270, WIDTH, 130);
  context.restore();
}

function drawObservatoryDome(offset) {
  context.save();
  context.translate(offset, 0);

  context.fillStyle = "rgba(9, 14, 24, 0.55)";
  context.beginPath();
  context.ellipse(330, 383, 270, 37, 0, 0, Math.PI * 2);
  context.fill();

  const domePath = new Path2D();
  domePath.moveTo(80, 391);
  domePath.lineTo(80, 323);
  domePath.bezierCurveTo(87, 206, 191, 126, 326, 122);
  domePath.bezierCurveTo(461, 126, 565, 206, 572, 323);
  domePath.lineTo(572, 391);
  domePath.closePath();

  const stone = context.createLinearGradient(100, 147, 560, 390);
  stone.addColorStop(0, "#766d69");
  stone.addColorStop(0.28, "#514d52");
  stone.addColorStop(0.62, "#373743");
  stone.addColorStop(1, "#242b39");
  context.fillStyle = stone;
  context.fill(domePath);

  context.save();
  context.clip(domePath);
  context.fillStyle = "rgba(203, 177, 150, 0.12)";
  for (let row = 160; row < 392; row += 27) {
    context.fillRect(70, row, 510, 2);
    const stagger = Math.floor(row / 27) % 2 === 0 ? 0 : 28;
    for (let column = 100 + stagger; column < 570; column += 56) {
      context.fillRect(column, row, 1, 26);
    }
  }

  context.strokeStyle = "rgba(219, 195, 164, 0.26)";
  context.lineWidth = 5;
  const ribs = [133, 198, 263, 390, 455, 520];
  for (const x of ribs) {
    context.beginPath();
    context.moveTo(x, 390);
    context.quadraticCurveTo(326 + (x - 326) * 0.38, 108, 326 + (x - 326) * 0.62, 126);
    context.stroke();
  }

  context.strokeStyle = "rgba(13, 17, 26, 0.34)";
  context.lineWidth = 2;
  for (let y = 187; y < 388; y += 52) {
    context.beginPath();
    context.moveTo(84, y);
    context.lineTo(570, y);
    context.stroke();
  }
  context.restore();

  context.strokeStyle = "rgba(231, 205, 169, 0.47)";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(80, 322);
  context.bezierCurveTo(87, 206, 191, 126, 326, 122);
  context.bezierCurveTo(461, 126, 565, 206, 572, 322);
  context.stroke();

  const aperture = context.createLinearGradient(270, 0, 380, 0);
  aperture.addColorStop(0, "#151927");
  aperture.addColorStop(0.5, "#080d17");
  aperture.addColorStop(1, "#191c2a");
  context.fillStyle = aperture;
  context.beginPath();
  context.moveTo(291, 136);
  context.lineTo(301, 83);
  context.lineTo(350, 83);
  context.lineTo(361, 136);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(226, 190, 152, 0.54)";
  context.lineWidth = 3;
  context.stroke();

  context.fillStyle = "#413d43";
  context.fillRect(60, 381, 538, 18);
  context.fillStyle = "rgba(234, 195, 156, 0.38)";
  context.fillRect(63, 381, 531, 3);

  drawDomeDoorway();
  context.restore();
}

function drawDomeDoorway() {
  context.fillStyle = "#151a25";
  context.beginPath();
  context.moveTo(271, 384);
  context.lineTo(271, 322);
  context.bezierCurveTo(271, 277, 374, 277, 374, 322);
  context.lineTo(374, 384);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(218, 191, 158, 0.42)";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(265, 385);
  context.lineTo(265, 322);
  context.bezierCurveTo(265, 269, 380, 269, 380, 322);
  context.lineTo(380, 385);
  context.stroke();
  context.fillStyle = "rgba(228, 172, 125, 0.2)";
  context.fillRect(314, 336, 17, 48);
}

function drawBalconiesAndWalls(offset) {
  context.save();
  context.translate(offset, 0);

  const wall = context.createLinearGradient(0, 264, 0, 434);
  wall.addColorStop(0, "#4b4850");
  wall.addColorStop(0.5, "#333440");
  wall.addColorStop(1, "#202735");
  context.fillStyle = wall;
  context.fillRect(-40, 337, 1040, 104);

  context.fillStyle = "#262b38";
  context.fillRect(-30, 302, 194, 83);
  context.fillRect(552, 291, 146, 91);
  context.fillRect(692, 257, 288, 129);

  drawBalconyArc(20, 304, 70, 80);
  drawBalconyArc(101, 304, 54, 80);
  drawBalconyArc(574, 293, 56, 88);
  drawBalconyArc(638, 293, 48, 88);
  drawBalconyArc(714, 274, 75, 111);
  drawBalconyArc(798, 274, 75, 111);
  drawBalconyArc(882, 274, 75, 111);

  context.fillStyle = "#70615e";
  context.fillRect(-40, 376, 1040, 11);
  context.fillStyle = "rgba(244, 200, 154, 0.43)";
  context.fillRect(-40, 376, 1040, 2);

  context.fillStyle = "#393842";
  context.fillRect(-30, 298, 200, 12);
  context.fillRect(548, 287, 153, 12);
  context.fillRect(688, 253, 299, 13);
  context.fillStyle = "rgba(231, 190, 151, 0.32)";
  context.fillRect(-30, 298, 200, 2);
  context.fillRect(548, 287, 153, 2);
  context.fillRect(688, 253, 299, 2);

  for (const column of STONE_COLUMN_DEFINITIONS) {
    drawStoneColumn(column.x, column.y, column.width, column.height);
  }

  context.restore();
}

function drawBalconyArc(x, y, width, height) {
  context.fillStyle = "#171d29";
  context.beginPath();
  context.moveTo(x, y + height);
  context.lineTo(x, y + width * 0.48);
  context.bezierCurveTo(x, y - 4, x + width, y - 4, x + width, y + width * 0.48);
  context.lineTo(x + width, y + height);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(193, 165, 143, 0.18)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x + 5, y + height);
  context.lineTo(x + 5, y + width * 0.48);
  context.bezierCurveTo(x + 5, y + 2, x + width - 5, y + 2, x + width - 5, y + width * 0.48);
  context.lineTo(x + width - 5, y + height);
  context.stroke();
}

function drawStoneColumn(x, y, width, height) {
  const shaft = context.createLinearGradient(x, 0, x + width, 0);
  shaft.addColorStop(0, "#282c38");
  shaft.addColorStop(0.4, "#655b59");
  shaft.addColorStop(1, "#292d39");
  context.fillStyle = shaft;
  context.fillRect(x, y, width, height);
  context.fillStyle = "rgba(224, 192, 160, 0.22)";
  context.fillRect(x + 4, y, 2, height);
  context.fillStyle = "#68605d";
  context.fillRect(x - 5, y - 5, width + 10, 8);
  context.fillRect(x - 5, y + height - 3, width + 10, 8);
}

function drawAstronomicalInstruments(offset) {
  context.save();
  context.translate(offset, 0);
  drawArmillarySphere(220, 351, 27);
  for (const periscope of periscopes) {
    periscope.draw();
  }
  context.restore();
}

function drawArmillarySphere(x, y, radius) {
  context.save();
  context.translate(x, y);
  context.strokeStyle = "#b49a7e";
  context.lineWidth = 3;
  context.beginPath();
  context.ellipse(0, 0, radius, radius * 0.53, -0.44, 0, Math.PI * 2);
  context.stroke();
  context.strokeStyle = "rgba(230, 202, 164, 0.78)";
  context.lineWidth = 2;
  context.beginPath();
  context.ellipse(0, 0, radius * 0.48, radius, 0.4, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.ellipse(0, 0, radius * 0.83, radius * 0.72, 0.8, 0, Math.PI * 2);
  context.stroke();
  context.fillStyle = "#e3c19a";
  context.beginPath();
  context.arc(0, 0, 4, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#6b5b54";
  context.lineWidth = 5;
  context.beginPath();
  context.moveTo(0, radius * 0.66);
  context.lineTo(0, radius + 25);
  context.moveTo(-18, radius + 25);
  context.lineTo(18, radius + 25);
  context.stroke();
  context.restore();
}

function drawEnvironmentTelescope(periscope, parallaxOffset = 0) {
  const { x, y } = periscope.getPosition();
  const scale = periscope.getScale();
  const { angle, selected } = periscope;
  context.save();
  context.translate(x + parallaxOffset, y);
  context.scale(scale, scale);

  context.strokeStyle = "#171d29";
  context.lineWidth = 9;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(0, 2);
  context.lineTo(-29, 66);
  context.moveTo(0, 2);
  context.lineTo(31, 66);
  context.moveTo(0, 2);
  context.lineTo(3, 70);
  context.stroke();

  context.translate(0, -21);
  context.rotate(angle);
  const barrel = context.createLinearGradient(0, -14, 0, 14);
  barrel.addColorStop(0, "#cbb08d");
  barrel.addColorStop(0.28, "#665d5a");
  barrel.addColorStop(0.72, "#a38468");
  barrel.addColorStop(1, "#3b3944");
  context.fillStyle = barrel;
  context.strokeStyle = "#282d38";
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-66, -10);
  context.lineTo(44, -15);
  context.lineTo(57, -11);
  context.lineTo(57, 11);
  context.lineTo(44, 15);
  context.lineTo(-66, 10);
  context.closePath();
  context.fill();
  context.stroke();

  context.fillStyle = "#282b37";
  context.fillRect(-48, -17, 9, 34);
  context.fillRect(39, -18, 8, 36);
  context.fillStyle = "#d1b18b";
  context.fillRect(-44, -11, 3, 22);
  context.fillStyle = "#111926";
  context.beginPath();
  context.ellipse(56, 0, 5, 11, 0, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = "#d8b48c";
  context.lineWidth = 2;
  context.stroke();

  context.strokeStyle = selected
    ? "rgba(192, 230, 238, 0.95)"
    : "rgba(143, 180, 193, 0.72)";
  context.lineWidth = selected ? 4 : 2.5;
  context.beginPath();
  context.moveTo(50 - Math.SQRT1_2 * PERISCOPE_MIRROR_HALF_LENGTH, -Math.SQRT1_2 * PERISCOPE_MIRROR_HALF_LENGTH);
  context.lineTo(50 + Math.SQRT1_2 * PERISCOPE_MIRROR_HALF_LENGTH, Math.SQRT1_2 * PERISCOPE_MIRROR_HALF_LENGTH);
  context.stroke();

  if (selected) {
    context.save();
    const feedbackPulse = Math.min(1, periscope.rotationFeedbackSeconds / 0.18);
    context.strokeStyle = "rgba(244, 201, 145, 0.9)";
    context.shadowColor = "rgba(244, 201, 145, 0.8)";
    context.shadowBlur = 12 + feedbackPulse * 12;
    context.lineWidth = 2;
    context.setLineDash([5, 4]);
    context.strokeRect(-69, -18, 128, 36);
    context.setLineDash([]);
    context.fillStyle = "#f4d2a4";
    context.beginPath();
    context.arc(0, 0, 5 + feedbackPulse * 2, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  if (selected) {
    drawPeriscopeDirectionGuide(periscope);
  }
  context.restore();
}

function drawPeriscopeDirectionGuide(periscope) {
  const mirrorX = 50;
  const guideLength = 47;
  const rotateDirectionToLocal = (direction) => ({
    x:
      direction.x * Math.cos(periscope.angle) +
      direction.y * Math.sin(periscope.angle),
    y:
      -direction.x * Math.sin(periscope.angle) +
      direction.y * Math.cos(periscope.angle),
  });
  const input = rotateDirectionToLocal(periscope.lightInputDirection);
  const output = rotateDirectionToLocal(periscope.lightOutputDirection);

  context.save();
  context.lineWidth = 2;
  context.setLineDash([4, 5]);
  context.strokeStyle = "rgba(144, 202, 221, 0.55)";
  context.beginPath();
  context.moveTo(mirrorX + input.x * guideLength, input.y * guideLength);
  context.lineTo(mirrorX, 0);
  context.stroke();
  context.setLineDash([]);
  context.strokeStyle = "rgba(255, 213, 147, 0.86)";
  context.beginPath();
  context.moveTo(mirrorX, 0);
  context.lineTo(mirrorX + output.x * guideLength, output.y * guideLength);
  context.stroke();
  drawDirectionArrow(
    mirrorX + output.x * guideLength,
    output.y * guideLength,
    Math.atan2(output.y, output.x),
  );
  context.restore();
}

function drawDirectionArrow(x, y, angle) {
  const arrowLength = 7;
  context.beginPath();
  context.moveTo(x, y);
  context.lineTo(
    x - Math.cos(angle - 0.48) * arrowLength,
    y - Math.sin(angle - 0.48) * arrowLength,
  );
  context.moveTo(x, y);
  context.lineTo(
    x - Math.cos(angle + 0.48) * arrowLength,
    y - Math.sin(angle + 0.48) * arrowLength,
  );
  context.stroke();
}

function drawEnvironmentalFog(time, offset) {
  context.save();
  context.globalCompositeOperation = "screen";
  for (let index = 0; index < 5; index += 1) {
    const drift = prefersReducedMotion() ? 0 : time * (8 + index * 1.8);
    const x = ((index * 246 + drift + offset + 160) % (WIDTH + 320)) - 160;
    const y = 365 + Math.sin(time * 0.22 + index * 1.7) * 9 + (index % 2) * 48;
    const fog = context.createRadialGradient(x, y, 4, x, y, 168);
    fog.addColorStop(0, index % 2 === 0 ? "rgba(183, 199, 214, 0.14)" : "rgba(222, 174, 148, 0.11)");
    fog.addColorStop(1, "rgba(172, 194, 215, 0)");
    context.fillStyle = fog;
    context.fillRect(x - 170, y - 90, 340, 180);
  }
  context.restore();
}

function drawStonePlatforms(offset) {
  context.save();
  context.translate(offset * 0.82, 0);
  for (const platform of platforms) {
    if (!platform.active) {
      if (platform.type === "unstable") {
        drawCollapsedPlatform(platform);
      }
      continue;
    }

    const collapseProgress = platform.collapseTriggered
      ? 1 - platform.collapseTimeRemaining / platform.collapseDelaySeconds
      : 0;
    const shake =
      platform.collapseTriggered && !prefersReducedMotion()
        ? Math.sin(
            (platform.collapseDelaySeconds - platform.collapseTimeRemaining) *
              (24 + collapseProgress * 38),
          ) *
          (0.4 + collapseProgress * 2.4)
        : 0;
    const drawX = platform.x + shake;
    const drawY = platform.y + (platform.collapseTriggered ? Math.abs(shake) * 0.28 : 0);
    drawStonePlatform(
      drawX,
      drawY,
      platform.width,
      platform.height,
      platform.type,
    );
    if (platform.type === "unstable" && platform.collapseTriggered) {
      drawUnstablePlatformWarning(platform, drawX, drawY, collapseProgress);
    }
  }
  context.restore();
}

function drawObservatorySentries() {
  context.save();
  context.translate(getPlatformOffset(), 0);
  for (const sentry of sentries) {
    const platform = platforms.find(
      (item) => item.id === sentry.platformId && isCollidablePlatform(item),
    );
    if (!platform) {
      continue;
    }

    drawSentryDetectionIndicator(sentry, platform);
    drawObservatorySentry(sentry, platform);
  }
  context.restore();
}

function drawSentryDetectionIndicator(sentry, platform) {
  if (!sentry.alerted) {
    return;
  }

  const sentryX = sentry.x;
  const sentryY = platform.y - 28;
  const targetX = playerCharacter.x - getPlatformOffset();
  const targetY = playerCharacter.groundY - 38;
  context.save();
  context.strokeStyle = "rgba(255, 142, 116, 0.62)";
  context.fillStyle = "rgba(255, 142, 116, 0.12)";
  context.lineWidth = 1;
  context.setLineDash([4, 4]);
  context.beginPath();
  context.moveTo(sentryX, sentryY);
  context.lineTo(targetX, targetY);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = "#ff9379";
  context.strokeStyle = "rgba(49, 18, 24, 0.94)";
  context.lineWidth = 2.5;
  context.font = "bold 12px sans-serif";
  context.textAlign = "center";
  context.strokeText("!", sentryX, platform.y - SENTRY_SIZE.height - 8);
  context.fillText("!", sentryX, platform.y - SENTRY_SIZE.height - 8);
  context.restore();
}

function drawObservatorySentry(sentry, platform) {
  const stride = Math.sin(sentry.walkTime * Math.PI * 2);
  const bodyBob = Math.abs(stride) * 1.2;
  const facing = sentry.direction;
  context.save();
  context.translate(sentry.x, platform.y);
  context.scale(facing, 1);

  context.fillStyle = "rgba(5, 8, 14, 0.58)";
  context.beginPath();
  context.ellipse(0, 3, 17, 5, 0, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "#222735";
  context.lineWidth = 6;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(-5, -15 + bodyBob);
  context.lineTo(-7 + stride * 3, -2);
  context.moveTo(5, -15 + bodyBob);
  context.lineTo(7 - stride * 3, -2);
  context.stroke();
  context.strokeStyle = "#a8876f";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-7 + stride * 3, -2);
  context.lineTo(-12 + stride * 3, -1);
  context.moveTo(7 - stride * 3, -2);
  context.lineTo(12 - stride * 3, -1);
  context.stroke();

  const armor = context.createLinearGradient(-10, -33, 11, -12);
  armor.addColorStop(0, "#a78369");
  armor.addColorStop(0.45, "#55505a");
  armor.addColorStop(1, "#292d3a");
  context.fillStyle = armor;
  context.strokeStyle = "#171b27";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-8, -34 + bodyBob);
  context.lineTo(7, -34 + bodyBob);
  context.lineTo(11, -18 + bodyBob);
  context.lineTo(5, -12 + bodyBob);
  context.lineTo(-8, -14 + bodyBob);
  context.lineTo(-11, -24 + bodyBob);
  context.closePath();
  context.fill();
  context.stroke();

  context.strokeStyle = "rgba(220, 184, 141, 0.82)";
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(-8, -29 + bodyBob);
  context.lineTo(8, -29 + bodyBob);
  context.moveTo(-4, -19 + bodyBob);
  context.lineTo(5, -19 + bodyBob);
  context.stroke();

  context.fillStyle = "#b8916b";
  context.beginPath();
  context.arc(0, -39 + bodyBob, 7, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#272a38";
  context.beginPath();
  context.moveTo(-8, -40 + bodyBob);
  context.lineTo(-6, -49 + bodyBob);
  context.lineTo(0, -53 + bodyBob);
  context.lineTo(7, -49 + bodyBob);
  context.lineTo(8, -40 + bodyBob);
  context.lineTo(3, -43 + bodyBob);
  context.lineTo(-3, -43 + bodyBob);
  context.closePath();
  context.fill();
  context.strokeStyle = "rgba(207, 165, 121, 0.85)";
  context.lineWidth = 1.4;
  context.beginPath();
  context.moveTo(-6, -48 + bodyBob);
  context.lineTo(0, -52 + bodyBob);
  context.lineTo(6, -48 + bodyBob);
  context.stroke();

  context.fillStyle = sentry.alerted ? "#ff8c70" : "#c7e2d9";
  context.shadowColor = sentry.alerted ? "#ff604d" : "#84c8c0";
  context.shadowBlur = sentry.alerted ? 9 : 5;
  context.beginPath();
  context.arc(4, -39 + bodyBob, 1.8, 0, Math.PI * 2);
  context.fill();

  context.strokeStyle = "#282b37";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(-8, -31 + bodyBob);
  context.lineTo(-12 - stride * 2, -21 + bodyBob);
  context.moveTo(8, -31 + bodyBob);
  context.lineTo(12 + stride * 2, -23 + bodyBob);
  context.stroke();
  context.strokeStyle = "#b88e6c";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(12 + stride * 2, -23 + bodyBob);
  context.lineTo(14 + stride * 2, -20 + bodyBob);
  context.stroke();

  context.restore();
}

function drawUnstablePlatformWarning(platform, x, y, progress) {
  const remaining = Math.max(0, platform.collapseTimeRemaining);
  context.save();
  context.strokeStyle = `rgba(37, 22, 27, ${0.72 + progress * 0.2})`;
  context.lineWidth = 1.5 + progress;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(x + platform.width * 0.22, y + 5);
  context.lineTo(x + platform.width * 0.32, y + 9);
  context.lineTo(x + platform.width * 0.27, y + 14);
  context.lineTo(x + platform.width * 0.42, y + 19);
  context.moveTo(x + platform.width * 0.7, y + 4);
  context.lineTo(x + platform.width * 0.62, y + 9);
  context.lineTo(x + platform.width * 0.74, y + 13);
  context.lineTo(x + platform.width * 0.66, y + 20);
  if (progress > 0.45) {
    context.moveTo(x + platform.width * 0.48, y + 3);
    context.lineTo(x + platform.width * 0.54, y + 8);
    context.lineTo(x + platform.width * 0.46, y + 13);
    context.lineTo(x + platform.width * 0.55, y + 20);
  }
  context.stroke();

  context.font = "bold 7px sans-serif";
  context.textAlign = "center";
  context.fillStyle = progress > 0.65 ? "#ffd0a5" : "#f0d7b4";
  context.shadowColor = "rgba(35, 14, 14, 0.95)";
  context.shadowBlur = 4;
  context.fillText(
    `CRUMBLING · ${remaining.toFixed(1)}s`,
    x + platform.width / 2,
    y - 5,
  );
  context.restore();
}

function drawCollapsedPlatform(platform) {
  const fallDistance = Math.min(34, platform.collapseElapsed * 110);
  const fade = Math.max(0, 0.68 - platform.collapseElapsed * 0.42);
  if (fade === 0) {
    return;
  }

  context.save();
  context.globalAlpha = fade;
  context.fillStyle = "#554a4b";
  context.strokeStyle = "rgba(195, 156, 128, 0.62)";
  context.lineWidth = 1;
  for (const fragment of [
    { x: 8, y: 1, width: 22, height: 8, rotation: -0.18 },
    { x: 36, y: 4, width: 18, height: 7, rotation: 0.13 },
    { x: 59, y: 0, width: 23, height: 8, rotation: 0.2 },
  ]) {
    context.save();
    context.translate(
      platform.x + fragment.x + fragment.width / 2,
      platform.y + fallDistance + fragment.y,
    );
    context.rotate(fragment.rotation);
    context.fillRect(-fragment.width / 2, -fragment.height / 2, fragment.width, fragment.height);
    context.strokeRect(-fragment.width / 2, -fragment.height / 2, fragment.width, fragment.height);
    context.restore();
  }
  context.restore();
}

function drawStonePlatform(x, y, width, height, type) {
  context.save();
  if (type === "decorative") {
    context.globalAlpha = 0.42;
  }
  const isMoving = type === "moving";
  const isUnstable = type === "unstable";
  const isNarrow = type === "narrow";
  const bevel = Math.min(8, width * 0.12);
  const topDepth = Math.min(17, Math.max(6, height * 0.42));
  const frontTop = Math.min(9, height * 0.25);
  context.shadowColor = "rgba(4, 7, 13, 0.55)";
  context.shadowBlur = 16;
  context.shadowOffsetY = 9;
  const front = context.createLinearGradient(x, y, x, y + height);
  front.addColorStop(0, isMoving ? "#62594f" : isUnstable ? "#5d4c4a" : "#56515a");
  front.addColorStop(0.2, isMoving ? "#3d3c43" : "#343844");
  front.addColorStop(1, "#1c2431");
  context.fillStyle = front;
  context.beginPath();
  context.moveTo(x + bevel, y + frontTop);
  context.lineTo(x + width - 12, y);
  context.lineTo(x + width, y + frontTop);
  context.lineTo(x + width - 3, y + height);
  context.lineTo(x, y + height - 4);
  context.closePath();
  context.fill();
  context.restore();

  context.save();
  if (type === "decorative") {
    context.globalAlpha = 0.42;
  }
  const top = context.createLinearGradient(x, y, x, y + topDepth);
  top.addColorStop(0, isMoving ? "#c7a77e" : isUnstable ? "#a98772" : "#a18a77");
  top.addColorStop(0.4, isNarrow ? "#806f64" : "#756760");
  top.addColorStop(1, "#47434b");
  context.fillStyle = top;
  context.beginPath();
  context.moveTo(x + bevel, y + frontTop);
  context.lineTo(x + width - 12, y);
  context.lineTo(x + width, y + frontTop);
  context.lineTo(x + width - 10, y + topDepth);
  context.lineTo(x + 7, y + Math.min(height - 1, topDepth + 1));
  context.closePath();
  context.fill();

  context.strokeStyle = "rgba(240, 207, 165, 0.46)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(x + bevel + 1, y + frontTop);
  context.lineTo(x + width - 12, y + 1);
  context.stroke();

  context.strokeStyle = "rgba(11, 15, 23, 0.48)";
  context.lineWidth = 2;
  for (let seam = x + 43; seam < x + width - 14; seam += 47) {
    context.beginPath();
    context.moveTo(seam, y + Math.min(height - 3, topDepth + 5));
    context.lineTo(seam - 2, y + height - Math.min(5, height * 0.12));
    context.stroke();
  }

  if (isMoving) {
    context.strokeStyle = "rgba(233, 195, 139, 0.8)";
    context.lineWidth = 2;
    for (const railX of [x + width * 0.28, x + width * 0.72]) {
      context.beginPath();
      context.moveTo(railX, y + height - 2);
      context.lineTo(railX, y + height + 5);
      context.stroke();
    }
  } else if (isUnstable) {
    context.strokeStyle = "rgba(31, 24, 29, 0.78)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(x + width * 0.36, y + topDepth);
    context.lineTo(x + width * 0.43, y + topDepth + 5);
    context.lineTo(x + width * 0.38, y + topDepth + 9);
    context.lineTo(x + width * 0.47, y + height - 3);
    context.moveTo(x + width * 0.72, y + topDepth + 2);
    context.lineTo(x + width * 0.66, y + topDepth + 7);
    context.stroke();
  } else if (isNarrow) {
    context.fillStyle = "rgba(234, 207, 169, 0.22)";
    context.fillRect(x + 12, y + topDepth + 1, Math.max(0, width - 24), 2);
  }
  context.restore();
}

function drawDustAndLight(time, parallax) {
  context.save();
  for (const mote of dustMotes) {
    const drift = prefersReducedMotion() ? 0 : time * mote.speed;
    const x = (mote.x + drift + parallax.x * 0.3) % WIDTH;
    const y = mote.y + Math.sin(time * 0.65 + mote.phase) * 6 + parallax.y * 0.2;
    context.globalAlpha = 0.22 + (Math.sin(time * 1.2 + mote.phase) + 1) * 0.12;
    context.fillStyle = mote.phase % 2 > 1 ? "#f0d2ae" : "#c7d9ec";
    context.beginPath();
    context.arc(x, y, mote.size, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

function drawEnvironmentVignette() {
  const vignette = context.createRadialGradient(
    WIDTH / 2,
    HEIGHT / 2,
    170,
    WIDTH / 2,
    HEIGHT / 2,
    590,
  );
  vignette.addColorStop(0, "rgba(5, 8, 14, 0)");
  vignette.addColorStop(1, "rgba(5, 8, 14, 0.48)");
  context.fillStyle = vignette;
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

function prefersReducedMotion() {
  return settings.reducedMotion || reducedMotionPreference.matches;
}

function isEnvironmentState(state) {
  return [
    GameState.LEVEL_INTRO,
    GameState.PLAYING,
    GameState.PAUSED,
    GameState.WON,
    GameState.GAME_OVER,
  ].includes(state);
}

function update(deltaSeconds) {
  if (gameEngine.state !== GameState.LEVEL_INTRO && gameEngine.state !== GameState.PLAYING) {
    return;
  }

  const reducedMotion = prefersReducedMotion();
  if (reducedMotion) {
    parallaxPosition = { ...parallaxTarget };
  } else {
    gameEngine.elapsedTime += deltaSeconds;
    const easing = 1 - Math.exp(-10 * deltaSeconds);
    parallaxPosition.x += (parallaxTarget.x - parallaxPosition.x) * easing;
    parallaxPosition.y += (parallaxTarget.y - parallaxPosition.y) * easing;
  }

  if (gameEngine.state === GameState.PLAYING) {
    updateEclipseCycle(deltaSeconds);
    updateSentries(deltaSeconds);
    updatePlayerMovement(deltaSeconds);
    if (gameEngine.state === GameState.PLAYING) {
      checkSentryCollisions();
    }
  }
  if (!reducedMotion || gameEngine.state === GameState.PLAYING) {
    updatePlayerAnimation(deltaSeconds);
  }
}

function draw() {
  if (isEnvironmentState(gameEngine.state)) {
    drawEnvironmentScene(gameEngine.elapsedTime * 1000);
  } else {
    drawMenuScene();
  }
  gameEngine.renderDirty = false;
}

function showScreen(screenId) {
  const screens = document.querySelectorAll(".screen");
  let activeScreen = null;

  for (const screen of screens) {
    const active = screen.id === screenId;
    screen.hidden = !active;
    screen.classList.toggle("is-active", active);
    if (active) {
      activeScreen = screen;
    }
  }

  if (!activeScreen) {
    throw new Error(`Unknown menu screen: ${screenId}`);
  }

  activeScreenId = screenId;
  gameShell.classList.toggle("environment-scene", isEnvironmentState(gameEngine.state));
  gameEngine.requestRender();

  const heading = activeScreen.querySelector("h1, h2");
  if (heading) {
    heading.focus({ preventScroll: true });
  }
}

function showMenuPanel(screenId) {
  const menuPanels = ["screen-menu", "screen-how-to", "screen-settings"];
  if (gameEngine.state !== GameState.MENU || !menuPanels.includes(screenId)) {
    announce("That menu screen is not available from the current game state.");
    return false;
  }

  showScreen(screenId);
  return true;
}

const gameEngine = {
  state: GameState.MENU,
  running: false,
  frameId: null,
  lastTimestamp: null,
  elapsedTime: 0,
  renderDirty: true,

  start() {
    if (this.running) {
      return false;
    }

    this.running = true;
    this.lastTimestamp = null;
    this.requestFrame();
    return true;
  },

  stop() {
    if (!this.running) {
      return false;
    }

    this.running = false;
    if (this.frameId !== null) {
      window.cancelAnimationFrame(this.frameId);
      this.frameId = null;
    }
    this.lastTimestamp = null;
    return true;
  },

  requestFrame() {
    if (!this.running || document.hidden || this.frameId !== null) {
      return;
    }

    this.frameId = window.requestAnimationFrame((timestamp) => this.frame(timestamp));
  },

  requestRender() {
    this.renderDirty = true;
    this.requestFrame();
  },

  frame(timestamp) {
    this.frameId = null;
    if (!this.running || document.hidden) {
      this.lastTimestamp = null;
      return;
    }

    const elapsed = this.lastTimestamp === null ? 0 : (timestamp - this.lastTimestamp) / 1000;
    const deltaSeconds = Math.min(Math.max(elapsed, 0), 0.05);
    this.lastTimestamp = timestamp;

    update(deltaSeconds);
    if (this.renderDirty || this.shouldAnimate()) {
      draw();
    }
    if (this.shouldAnimate()) {
      this.requestFrame();
    }
  },

  shouldAnimate() {
    return (
      !document.hidden &&
      (this.state === GameState.PLAYING ||
        (!prefersReducedMotion() && this.state === GameState.LEVEL_INTRO))
    );
  },

  transitionTo(nextState) {
    if (!Object.values(GameState).includes(nextState)) {
      announce(`Unknown game state: ${String(nextState)}.`);
      return false;
    }

    if (!ALLOWED_TRANSITIONS[this.state].has(nextState)) {
      announce(`Cannot transition from ${this.state} to ${nextState}.`);
      return false;
    }

    clearPlayerInputs();
    this.state = nextState;
    this.lastTimestamp = null;
    if (nextState === GameState.LEVEL_INTRO) {
      this.elapsedTime = 0;
      parallaxTarget = { x: 0, y: 0 };
      parallaxPosition = { x: 0, y: 0 };
      resetPlayerCharacter();
    }
    document.body.dataset.gameState = nextState;
    showScreen(STATE_SCREENS[nextState]);
    return true;
  },
};

window.eclipseGame = Object.freeze({
  states: GameState,
  get levelId() {
    return activeLevelId;
  },
  get sentries() {
    const offset = getPlatformOffset();
    return Object.freeze(
      sentries.map((sentry) =>
        Object.freeze({
          id: sentry.id,
          platformId: sentry.platformId,
          x: sentry.x + offset,
          minX: sentry.minX + offset,
          maxX: sentry.maxX + offset,
          speed: sentry.speed,
          direction: sentry.direction,
          groundY: sentry.groundY,
          alerted: sentry.alerted,
        }),
      ),
    );
  },
  player: Object.freeze({
    animations: Object.freeze(Object.values(PLAYER_ANIMATIONS)),
    get animation() {
      return playerCharacter.animation;
    },
    get x() {
      return playerCharacter.x;
    },
    get y() {
      return playerCharacter.groundY;
    },
    get grounded() {
      return playerCharacter.grounded;
    },
    get supportPlatformId() {
      return playerCharacter.supportPlatformId;
    },
    get falling() {
      return !playerCharacter.grounded && playerCharacter.velocityY > 0;
    },
    get dangerSeverity() {
      return playerCharacter.dangerSeverity;
    },
    get velocity() {
      return Object.freeze({
        x: playerCharacter.velocityX,
        y: playerCharacter.velocityY,
      });
    },
    get facing() {
      return playerCharacter.facing < 0 ? "left" : "right";
    },
    get hitbox() {
      return Object.freeze(getPlayerHitbox());
    },
    setAnimation: setPlayerAnimation,
    setFacing: setPlayerFacing,
    restart: restartLevel,
  }),
  periscope: Object.freeze({
    get selected() {
      return selectedPeriscope !== null;
    },
    get angle() {
      return (selectedPeriscope || periscopes[0]).angle;
    },
    get pivot() {
      return Object.freeze(
        (selectedPeriscope || periscopes[0]).getPivot(
          parallaxPosition.x * 0.76,
        ),
      );
    },
    select() {
      selectPeriscope(selectedPeriscope || periscopes[0]);
    },
    deselect() {
      selectPeriscope(null);
    },
    selectById(id) {
      const target = periscopes.find((item) => item.id === id);
      return target ? selectPeriscope(target) : false;
    },
    get all() {
      return Object.freeze(
        periscopes.map((item) =>
          Object.freeze({
            id: item.id,
            name: item.name,
            angle: item.angle,
            selected: item.selected,
            illuminated: item.illuminated,
            rotationLimits: item.rotationLimits,
            lightInputDirection: item.lightInputDirection,
            lightOutputDirection: item.lightOutputDirection,
            pivot: Object.freeze(item.getPivot(parallaxPosition.x * 0.76)),
            mirrorPoint: Object.freeze(item.getMirrorPoint(parallaxPosition.x * 0.76)),
          }),
        ),
      );
    },
  }),
  get light() {
    const snapshotPoint = (point) =>
      point ? Object.freeze({ x: point.x, y: point.y }) : null;
    return Object.freeze({
      sources: Object.freeze(
        lightSimulation.sources.map((source) =>
          Object.freeze({
            id: source.id,
            name: source.name,
            x: source.x,
            y: source.y,
            radius: source.radius,
            direction: source.direction
              ? Object.freeze({ ...source.direction })
              : null,
          }),
        ),
      ),
      segments: Object.freeze(
        lightSimulation.segments.map((segment) =>
          Object.freeze({
            from: snapshotPoint(segment.from),
            to: snapshotPoint(segment.to),
            kind: segment.kind,
            targetId: segment.targetId,
          }),
        ),
      ),
      reflections: Object.freeze(
        lightSimulation.reflections.map((reflection) =>
          Object.freeze({
            periscopeId: reflection.periscopeId,
            point: snapshotPoint(reflection.point),
            incoming: Object.freeze({ ...reflection.incoming }),
            outgoing: Object.freeze({ ...reflection.outgoing }),
          }),
        ),
      ),
      corridors: Object.freeze(
        lightSimulation.corridors.map((corridor) =>
          Object.freeze({
            platformId: corridor.platformId,
            type: corridor.type,
            left: corridor.left,
            right: corridor.right,
            y: corridor.y,
            impact: snapshotPoint(corridor.impact),
            warning: Boolean(corridor.warning),
            eclipsed: Boolean(corridor.eclipsed),
          }),
        ),
      ),
      dangerZones: Object.freeze(
        lightSimulation.dangerZones.map((zone) =>
          Object.freeze({
            platformId: zone.platformId,
            type: zone.type,
            left: zone.left,
            right: zone.right,
            y: zone.y,
          }),
        ),
      ),
      exitReady: getExitCorridor() !== null,
      impact: lightSimulation.impact
        ? Object.freeze({
            point: snapshotPoint(lightSimulation.impact.point),
            targetId: lightSimulation.impact.targetId,
          })
        : null,
      shadow: lightSimulation.shadow
        ? Object.freeze({
            penumbra: Object.freeze({ ...lightSimulation.shadow.penumbra }),
            umbra: lightSimulation.shadow.umbra
              ? Object.freeze({ ...lightSimulation.shadow.umbra })
              : null,
            receiverY: lightSimulation.shadow.receiverY,
            casterId: lightSimulation.shadow.casterId,
          })
        : null,
    });
  },
  get platforms() {
    return Object.freeze(
      platforms.map((platform) =>
        Object.freeze({
          id: platform.id,
          type: platform.type,
          x: platform.x,
          y: platform.y,
          width: platform.width,
          height: platform.height,
          collidable: platform.collidable,
          active: platform.active,
          collapseDelaySeconds:
            platform.collapseDelaySeconds === undefined
              ? null
              : platform.collapseDelaySeconds,
          collapseTriggered: platform.collapseTriggered,
          collapseTimeRemaining: platform.collapseTimeRemaining,
          collapseElapsed: platform.collapseElapsed,
        }),
      ),
    );
  },
  get state() {
    return gameEngine.state;
  },
  get running() {
    return gameEngine.running;
  },
  get framePending() {
    return gameEngine.frameId !== null;
  },
  transitionTo(nextState) {
    return gameEngine.transitionTo(nextState);
  },
});

function updateContinueButton() {
  const continueButton = document.querySelector('[data-action="continue"]');
  continueButton.disabled = progress === null;
  continueButton.title = progress === null ? "Start an expedition to create saved progress." : "";
}

function firstUnlockedLevel() {
  const unlocked = progress === null ? 1 : progress.unlockedLevel;
  return LEVELS.find((level) => level.id <= unlocked).id;
}

function renderLevelSelect() {
  const container = document.querySelector("#screen-level-select .level-list");
  if (!container) {
    return;
  }
  const unlocked = progress === null ? 1 : progress.unlockedLevel;
  const completed = Array.isArray(progress?.completedLevels) ? progress.completedLevels : [];

  let progressSummary = document.getElementById("level-progress-summary");
  if (!progressSummary) {
    progressSummary = document.createElement("div");
    progressSummary.id = "level-progress-summary";
    progressSummary.style.marginBottom = "12px";
    container.parentNode.insertBefore(progressSummary, container);
  }
  const pct = Math.round((completed.length / LEVELS.length) * 100);
  progressSummary.innerHTML = `<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;opacity:0.9;"><span>EXPEDITION PROGRESS</span><span>${completed.length} / ${LEVELS.length} Completed (${pct}%)</span></div><div style="height:6px;background:rgba(255,255,255,0.12);border-radius:3px;overflow:hidden;"><div style="height:100%;width:${pct}%;background:linear-gradient(90deg,#d9a45b,#f7d996);transition:width 0.3s ease;"></div></div>`;

  container.innerHTML = "";
  for (const level of LEVELS) {
    const isUnlocked = level.id <= unlocked;
    const isCompleted = completed.includes(level.id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `level-option ${isUnlocked ? "is-unlocked" : "is-locked"}`;
    btn.setAttribute("role", "listitem");
    if (isUnlocked) {
      btn.dataset.level = String(level.id);
      btn.addEventListener("click", () => beginLevel(level.id, false));
    } else {
      btn.disabled = true;
      btn.title = `Complete Level ${level.id - 1} to unlock.`;
      btn.setAttribute("aria-label", `Level ${level.id}, ${level.title}, locked. Complete Level ${level.id - 1} to unlock.`);
    }
    const statusText = isCompleted
      ? `${level.difficulty.toUpperCase()} <span>·</span> COMPLETED ✓`
      : isUnlocked
        ? `${level.difficulty.toUpperCase()} <span>·</span> UNLOCKED`
        : `${level.difficulty.toUpperCase()} <span>·</span> LOCKED (Complete Lv ${level.id - 1})`;
    btn.innerHTML = `
      <span class="level-option-number">${String(level.id).padStart(2, "0")}</span>
      <span class="level-option-copy">
        <strong>${level.title}</strong>
        <small>${statusText}</small>
      </span>
      <span class="${isUnlocked ? "level-option-arrow" : "lock-mark"}" aria-hidden="true">${isCompleted ? "✓" : isUnlocked ? "↗" : "🔒"}</span>
    `;
    container.appendChild(btn);
  }
}

function beginLevel(levelId, isContinue) {
  const level = LEVELS.find((entry) => entry.id === levelId);
  const unlocked = progress === null ? 1 : progress.unlockedLevel;

  if (!level || level.id > unlocked) {
    announce("That level is locked. Choose an unlocked route.");
    return;
  }

  activeLevelId = level.id;
  applyLevelConfiguration(level.id);
  const existingCompleted = Array.isArray(progress?.completedLevels)
    ? progress.completedLevels
    : [];
  progress = {
    currentLevel: level.id,
    unlockedLevel: unlocked,
    completedLevels: existingCompleted,
  };
  writeStoredJson(PROGRESS_KEY, progress);

  document.getElementById("level-number").innerHTML =
    `LEVEL ${String(level.id).padStart(2, "0")} <span>/</span> ${level.subtitle}`;
  document.getElementById("level-title").textContent = level.title;
  document.getElementById("level-description").innerHTML =
    `<strong>Objective:</strong> ${level.objective}<br>` +
    `<strong>Difficulty:</strong> ${level.difficulty} · <strong>Hazards:</strong> ${level.hazards}`;

  updateContinueButton();
  gameEngine.transitionTo(GameState.LEVEL_INTRO);
  announce(`${isContinue ? "Resuming" : "Opened"} ${level.title}.`);
}

function applySettingsToForm() {
  for (const input of document.querySelectorAll("[data-setting]")) {
    const settingName = input.dataset.setting;
    const value = settings[settingName];

    if (input instanceof HTMLInputElement && input.type === "checkbox") {
      input.checked = value;
    } else if (input instanceof HTMLInputElement) {
      input.value = String(value);
      const output = input.parentElement.querySelector("output");
      output.value = `${value}%`;
      output.textContent = `${value}%`;
    }
  }

  document.body.classList.toggle("reduce-motion", settings.reducedMotion);
}

document.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const animationButton = event.target.closest("[data-preview-animation]");
  if (animationButton instanceof HTMLButtonElement) {
    setPlayerAnimation(animationButton.dataset.previewAnimation);
    return;
  }

  const facingButton = event.target.closest("[data-preview-facing]");
  if (facingButton instanceof HTMLButtonElement) {
    setPlayerFacing(facingButton.dataset.previewFacing);
    return;
  }

  if (event.target.closest("[data-preview-hitbox]")) {
    togglePlayerHitbox();
    return;
  }

  const levelButton = event.target.closest("[data-level]");
  if (levelButton instanceof HTMLButtonElement) {
    beginLevel(Number(levelButton.dataset.level), false);
    return;
  }

  const button = event.target.closest("button[data-action]");
  if (!(button instanceof HTMLButtonElement) || button.disabled) {
    return;
  }

  switch (button.dataset.action) {
    case "start":
      beginLevel(firstUnlockedLevel(), false);
      break;
    case "continue":
      if (progress === null) {
        announce("No saved expedition yet. Start a new game first.");
      } else {
        beginLevel(progress.currentLevel, true);
      }
      break;
    case "level-select":
      renderLevelSelect();
      gameEngine.transitionTo(GameState.LEVEL_SELECT);
      break;
    case "how-to":
      showMenuPanel("screen-how-to");
      break;
    case "settings":
      applySettingsToForm();
      showMenuPanel("screen-settings");
      break;
    case "main-menu":
      if (gameEngine.state === GameState.MENU) {
        showMenuPanel("screen-menu");
      } else {
        gameEngine.transitionTo(GameState.MENU);
      }
      break;
    case "enter-level":
      if (gameEngine.transitionTo(GameState.PLAYING)) {
        announce("Expedition active. Move with A/D or the arrow keys, and jump with W, Up, or Space.");
      }
      break;
    case "pause":
      if (gameEngine.transitionTo(GameState.PAUSED)) {
        announce("Expedition paused.");
      }
      break;
    case "resume":
      if (gameEngine.transitionTo(GameState.PLAYING)) {
        announce("Expedition resumed.");
      }
      break;
    case "retry":
      beginLevel(progress === null ? 1 : progress.currentLevel, false);
      break;
    default:
      throw new Error(`Unknown menu action: ${button.dataset.action}`);
  }
});

document.addEventListener("input", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.matches('input[type="range"][data-setting]')) {
    return;
  }

  const settingName = input.dataset.setting;
  settings[settingName] = Number(input.value);
  const output = input.parentElement.querySelector("output");
  output.value = `${input.value}%`;
  output.textContent = `${input.value}%`;
  writeStoredJson(SETTINGS_KEY, settings);
});

document.addEventListener("change", (event) => {
  const input = event.target;
  if (
    input instanceof HTMLSelectElement &&
    input.matches('[data-action="select-periscope"]')
  ) {
    const selected = periscopes.find((item) => item.id === input.value) || null;
    selectPeriscope(selected);
    if (selected) {
      announce(`${selected.name} selected. Hold Q or E to rotate it.`);
    }
    return;
  }

  if (!(input instanceof HTMLInputElement) || input.type !== "checkbox" || !input.dataset.setting) {
    return;
  }

  settings[input.dataset.setting] = input.checked;
  applySettingsToForm();
  writeStoredJson(SETTINGS_KEY, settings);
  announce("Gameplay preference saved.");
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    if (event.repeat) {
      return;
    }

    switch (gameEngine.state) {
      case GameState.PLAYING:
        gameEngine.transitionTo(GameState.PAUSED);
        announce("Expedition paused.");
        break;
      case GameState.PAUSED:
        gameEngine.transitionTo(GameState.PLAYING);
        announce("Expedition resumed.");
        break;
      case GameState.MENU:
        if (activeScreenId !== STATE_SCREENS[GameState.MENU]) {
          showMenuPanel(STATE_SCREENS[GameState.MENU]);
        }
        break;
      default:
        gameEngine.transitionTo(GameState.MENU);
    }
    return;
  }

  if (event.altKey || event.ctrlKey || event.metaKey) {
    return;
  }

  if (
    event.target instanceof HTMLElement &&
    (event.target.isContentEditable || event.target.matches("input, textarea, select"))
  ) {
    return;
  }

  if (gameEngine.state === GameState.PLAYING || gameEngine.state === GameState.PAUSED) {
    if (event.code === "KeyR" && !event.repeat) {
      event.preventDefault();
      restartLevel();
      return;
    }

    if (event.code === "KeyP" && !event.repeat) {
      event.preventDefault();
      if (gameEngine.state === GameState.PLAYING) {
        gameEngine.transitionTo(GameState.PAUSED);
        announce("Expedition paused.");
      } else {
        gameEngine.transitionTo(GameState.PLAYING);
        announce("Expedition resumed.");
      }
      return;
    }
  }

  if (gameEngine.state !== GameState.PLAYING) {
    return;
  }

  const controlButton =
    event.target instanceof Element ? event.target.closest("[data-player-input]") : null;
  if (controlButton instanceof HTMLButtonElement && (event.code === "Space" || event.code === "Enter")) {
    const inputName = controlButton.dataset.playerInput;
    const source = `control:${event.code}`;
    activeKeyboardControlInputs.set(event.code, { inputName, source });
    setPlayerInput(inputName, source, true);
    event.preventDefault();
    return;
  }

  let inputName = null;
  if (event.code === "KeyA" || event.code === "ArrowLeft") {
    inputName = "left";
  } else if (event.code === "KeyD" || event.code === "ArrowRight") {
    inputName = "right";
  } else if (event.code === "KeyW" || event.code === "ArrowUp" || event.code === "Space") {
    inputName = "jump";
  }

  if (inputName) {
    setPlayerInput(inputName, `key:${event.code}`, true);
    event.preventDefault();
    return;
  }

  if (event.code === "KeyQ" || event.code === "KeyE") {
    event.preventDefault();
    if (!selectedPeriscope) {
      if (!event.repeat) {
        announce("Select a periscope before rotating it.");
      }
      return;
    }
    if (event.code === "KeyQ") {
      selectedPeriscope.rotateCounterclockwise = true;
    } else {
      selectedPeriscope.rotateClockwise = true;
    }
    gameEngine.requestRender();
  }
});

window.addEventListener("keyup", (event) => {
  const control = activeKeyboardControlInputs.get(event.code);
  if (control) {
    setPlayerInput(control.inputName, control.source, false);
    activeKeyboardControlInputs.delete(event.code);
  }

  let inputName = null;
  if (event.code === "KeyA" || event.code === "ArrowLeft") {
    inputName = "left";
  } else if (event.code === "KeyD" || event.code === "ArrowRight") {
    inputName = "right";
  } else if (event.code === "KeyW" || event.code === "ArrowUp" || event.code === "Space") {
    inputName = "jump";
  }
  if (inputName) {
    setPlayerInput(inputName, `key:${event.code}`, false);
  }

  if (event.code === "KeyQ" || event.code === "KeyE") {
    for (const periscope of periscopes) {
      if (event.code === "KeyQ") {
        periscope.rotateCounterclockwise = false;
      } else {
        periscope.rotateClockwise = false;
      }
    }
  }
});

document.addEventListener("pointerdown", (event) => {
  if (!(event.target instanceof Element)) {
    return;
  }

  const button = event.target.closest("[data-player-input]");
  if (!(button instanceof HTMLButtonElement)) {
    return;
  }

  const inputName = button.dataset.playerInput;
  const source = `pointer:${event.pointerId}`;
  activePlayerPointers.set(event.pointerId, { inputName, source });
  setPlayerInput(inputName, source, true);
  event.preventDefault();
});

function releasePlayerPointer(event) {
  const control = activePlayerPointers.get(event.pointerId);
  if (!control) {
    return;
  }

  setPlayerInput(control.inputName, control.source, false);
  activePlayerPointers.delete(event.pointerId);
}

document.addEventListener("pointerup", releasePlayerPointer);
document.addEventListener("pointercancel", releasePlayerPointer);

window.addEventListener("blur", clearPlayerInputs);

gameShell.addEventListener("pointermove", (event) => {
  if (gameEngine.state !== GameState.LEVEL_INTRO && gameEngine.state !== GameState.PLAYING) {
    return;
  }

  const draggedPeriscope = periscopes.find(
    (item) => item.draggingPointerId === event.pointerId,
  );
  if (draggedPeriscope) {
    const point = scenePointFromPointer(event.clientX, event.clientY);
    const pivot = draggedPeriscope.getPivot(parallaxPosition.x * 0.76);
    const pointerAngle = Math.atan2(point.y - pivot.y, point.x - pivot.x);
    const angleDelta = Math.atan2(
      Math.sin(pointerAngle - draggedPeriscope.dragStartPointerAngle),
      Math.cos(pointerAngle - draggedPeriscope.dragStartPointerAngle),
    );
    if (
      draggedPeriscope.setAngle(
        draggedPeriscope.dragStartPeriscopeAngle + angleDelta,
      )
    ) {
      updatePeriscopeControls();
    }
    gameEngine.requestRender();
    return;
  }

  const bounds = gameShell.getBoundingClientRect();
  parallaxTarget = {
    x: ((event.clientX - bounds.left) / bounds.width - 0.5) * 28,
    y: ((event.clientY - bounds.top) / bounds.height - 0.5) * 14,
  };

  gameEngine.requestRender();
});

gameShell.addEventListener("pointerdown", (event) => {
  if (gameEngine.state !== GameState.PLAYING || !(event.target instanceof Element)) {
    return;
  }

  if (
    event.target.closest(
      "button, a, input, textarea, select, .playing-hud, .animation-preview, .gameplay-controls",
    )
  ) {
    return;
  }

  const point = scenePointFromPointer(event.clientX, event.clientY);
  const periscope = findPeriscopeAtPoint(point);
  if (!periscope) {
    selectPeriscope(null);
    return;
  }

  selectPeriscope(periscope);
  periscope.draggingPointerId = event.pointerId;
  const pivot = periscope.getPivot(parallaxPosition.x * 0.76);
  periscope.dragStartPointerAngle = Math.atan2(
    point.y - pivot.y,
    point.x - pivot.x,
  );
  periscope.dragStartPeriscopeAngle = periscope.angle;
  gameShell.setPointerCapture(event.pointerId);
  announce(`${periscope.name} selected. Drag to rotate or hold Q/E.`);
});

function finishPeriscopeDrag(event) {
  const draggedPeriscope = periscopes.find(
    (item) => item.draggingPointerId === event.pointerId,
  );
  if (!draggedPeriscope) {
    return;
  }
  draggedPeriscope.draggingPointerId = null;
  if (gameShell.hasPointerCapture(event.pointerId)) {
    gameShell.releasePointerCapture(event.pointerId);
  }
}

gameShell.addEventListener("pointerup", finishPeriscopeDrag);
gameShell.addEventListener("pointercancel", finishPeriscopeDrag);

gameShell.addEventListener("pointerleave", () => {
  parallaxTarget = { x: 0, y: 0 };
  if (gameEngine.state === GameState.LEVEL_INTRO || gameEngine.state === GameState.PLAYING) {
    gameEngine.requestRender();
  }
});

window.addEventListener("resize", () => {
  gameEngine.requestRender();
});

reducedMotionPreference.addEventListener("change", () => {
  gameEngine.requestRender();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearPlayerInputs();
    if (gameEngine.frameId !== null) {
      window.cancelAnimationFrame(gameEngine.frameId);
      gameEngine.frameId = null;
    }
    gameEngine.lastTimestamp = null;
  } else {
    gameEngine.requestRender();
  }
});

if ("ResizeObserver" in window) {
  const canvasResizeObserver = new ResizeObserver(() => {
    gameEngine.requestRender();
  });
  canvasResizeObserver.observe(gameShell);
}

applySettingsToForm();
updateContinueButton();
updateAnimationPreviewControls();
updatePeriscopeControls();
document.body.dataset.gameState = gameEngine.state;
gameEngine.start();
