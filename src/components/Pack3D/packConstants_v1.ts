import { AudioChannel, RandomPitch } from "@stores/AudioStore/audioStore.d";
import { ASSETS } from "@constants/index";

// a pack is always built at this width, in world units
// a pack3d's packWidth prop scales it from there
// the numbers below can be read as css pixels: on a 320px pack, 1 world unit is 1 css pixel
export const PACK_WIDTH = 320;
export const CAMERA_FOV = 35;
export const MAX_CANVAS_PIXELS = 1920 * 1080 * 2;
export const LOW_PERFORMANCE_HEIGHT = 720;
export const TILE_TEXTURE_WIDTH = 1024;
export const LAZY_MARGIN = "300px";

// the model only has ~250 points, so it gets subdivided until no edge is longer than this
export const MAX_EDGE_LENGTH = 12;

// balloon shape at full inflation, all relative to the resting pack
export const BULGE_DEPTH = 80; // how far each face pushes out
export const BELLY_WIDTH = 0.1; // how much wider the middle gets
export const NECK_PINCH = 0.3; // how much the seels get pulled in
export const STRETCH = 0.15; // how much taller the body gets, this is what pushes the seels apart
export const ROUNDNESS = 0.9; // lower = rounder shoulders next to the seels

export const TEAR_DURATION = 320;
export const TEAR_END = 700; // when the whole tear is over, the pack has dropped off the bottom of the screen
export const TEAR_STRIP_WIDTH = 0.3; // how much of the seel is left as a strip once it has folded over
export const TEAR_TIP_AT = 300; // the body tips over on its corner
export const TEAR_TIP_DURATION = 100;
export const TEAR_TIP_ANGLE = 5; // degrees
export const TEAR_DROP_AT = 400; // the pack drops off the bottom of the screen
export const TEAR_DROP_DURATION = 200;
export const TEAR_DROP_MARGIN = 180; // how far past the bottom edge it drops, in px
export const TEAR_STRIP_FALL_RAMP = 500; // how long the strip takes to get up to speed once it lets go
export const TEAR_STRIP_FADE_DURATION = 400;

// the shadows are worked out in linear color, so a strength of 0.85 looks closer to 60% darker than 85% on screen
export const TEAR_SHADOW_WIDTH = 100; // how far the flap's shadow reaches past its edge
export const TEAR_SHADOW_STRENGTH = 0.5;
export const TEAR_CREASE_WIDTH = 40; // how far the flap stays dark coming away from the fold
export const TEAR_CREASE_STRENGTH = 0.8;

// hover tilt and shine
export const TILT_MAX = 50 / 3.5; // degrees at the edge of the pack
export const SPRING_HOVER = { stiffness: 0.066, damping: 0.25 };
export const SPRING_LEAVE = { stiffness: 0.01, damping: 0.06 };
export const LEAVE_DELAY = 500; // how long to wait before letting go once the pointer has left
export const SHINE_OPACITY = 0.2;

// spinning the pack to its other face
export const SPRING_SPIN = { stiffness: 0.04, damping: 0.2 };
export const FLICK_FRAMES = 12; // how far ahead a flick is projected to pick which face to land on
export const MOUSE_DRAG_DISTANCE = 5; // how far a press has to move before it's a drag and not a click, in px
export const TOUCH_DRAG_DISTANCE = 10;
export const TOUCH_TAP_DURATION = 400; // a finger held down for longer than this in ms isn't a tap

export interface ShakeProfile {
    distance: number; // how far a strength 1 rattle throws the pack, in px
    roll: number; // and how far it rolls it, in degrees
    start: number; // when the rattle starts, in ms
    end: number; // and when it ends
    strengthFrom: number; // how strong the rattle is at its start, 0 to 1
    strengthTo: number; // and at its end
    strengthCurve: number; // 1 is a straight line, higher stays weak for longer and then climbs quicker at the end
    ramp?: number; // how long it takes to start up, so that it doesn't jump straight in
}

// the build up before a pack explodes
export interface GrowProfile {
    duration: number; // when the pack pops
    maxScale: number;
    shake: ShakeProfile; // the pack grows from its start to its end. anything from its end to duration is the pack sitting dead still before the pop
}

export const GROW_CHROMA: GrowProfile = {
    duration: 4000,
    maxScale: 2,
    shake: { distance: 10, roll: 1.5, start: 0, end: 4000, strengthFrom: 0.2, strengthTo: 1, strengthCurve: 1 }
};

export const GROW_DIVINE: GrowProfile = {
    duration: 8200,
    maxScale: 3.5,
    shake: { distance: 8, roll: 2, start: 0, end: 8200, strengthFrom: 0.1, strengthTo: 1, strengthCurve: 1 }
};

export const GROW_BRIGHTNESS = 0.3; // how much brighter the pack is by the time it pops
export const DIVINE_INFLATION = 1.5; // how much further a divine blows up than a chroma
export const DIVINE_SHINE_RATE = 0.001; // brightness gained per ms once it starts to shine
export const DIVINE_GLOW = 3; // px of white glow around it per 1 of brightness

export const GROW_THROW_MIN = 1; // the smallest a throw can be, as a share of the rattle's strength. lower is more random
export const GROW_JITTER_SLOW = 60; // ms between new shake positions when the rattle is weak
export const GROW_JITTER_FAST = 30; // and at strength 1
export const GROW_JITTER_FOLLOW = 20; // how fast the pack gets to each position in ms, higher is less snappy

// the pop when a pack explodes
export const POP_DURATION = 0;
export const SEEL_POP_SPEED = 0.0005; // launch speed in screen widths per ms, so that the flight looks the same on any screen
export const SEEL_POP_DRAG = 0.001; // burst out fast, then slow down
export const SEEL_POP_GRAVITY = 0.001; // px per ms^2
export const SEEL_POP_SPIN = 0.5; // degrees per ms
export const SEEL_POP_MAX_SCALE = 1; // big packs has its seels way off screen, they snap back to this to be seen
export const SEEL_POP_SHRINK_DURATION = 30;

export interface MythicalShot {
    at: number; // when the bloom into this shot peaks. the zoom into it starts MYTHICAL_BLOOM_RISE before
    bloom: boolean; // false is a hard cut
    packScale: number;
    gemScale: number;
    pulses: number; // rings rolling outward
}

export const MYTHICAL_SHOTS: MythicalShot[] = [
    { at: 0, bloom: false, packScale: 0, gemScale: 1, pulses: 0 },
    { at: 1000, bloom: false, packScale: 1, gemScale: 1, pulses: 0 }, // the pack fades in
    { at: 6000, bloom: true, packScale: 1.35, gemScale: 1.25, pulses: 0 }, // zoomed in
    { at: 8400, bloom: true, packScale: 1, gemScale: 1, pulses: 1 }, // pulled back
    { at: 10700, bloom: true, packScale: 0.8, gemScale: 0.8, pulses: 2 } // pulled back more
];

export const MYTHICAL_PACK_APPEAR = 500; // how long the pack takes to fade in out of the black, from the second shot
export const MYTHICAL_DRAW_START = 3400;
export const MYTHICAL_DRAW_END = 5200;
export const MYTHICAL_RAYS_IN = [4200, 5000];
export const MYTHICAL_TUNNEL_IN = [4900, 5600];
export const MYTHICAL_BLOOM_RISE = 50; // how long the white takes to swell out to the edges
export const MYTHICAL_BLOOM_FALL = 300; // and to sink back into the middle
export const MYTHICAL_BLOOM_OPACITY = 0.5;
export const MYTHICAL_ZOOM_DURATION = 300; // the zoom into a shot, from the start of its bloom until the white has mostly sunk back
export const MYTHICAL_PACK_WHITE_HOLD = 200; // how long the pack stays white after a bloom peaks
export const MYTHICAL_PACK_COOL = 200; // and how long it takes to get its colors back
export const MYTHICAL_RUSH_START = 13000; // the gem and the pack rush at the camera
export const MYTHICAL_RUSH_DURATION = 1100;
export const MYTHICAL_RUSH_SCALE = 40; // how much bigger the gem gets over the rush
export const MYTHICAL_RUSH_PACK_SCALE = 24; // and the pack
export const MYTHICAL_REVEAL = 13900; // what was in the pack shows under the white, a little before the rush is over
export const MYTHICAL_WHITE_HOLD = 1500; // how long the white stays up
export const MYTHICAL_REVEAL_FADE = 500; // and how long it takes to fade off what was in the pack
export const MYTHICAL_END = MYTHICAL_REVEAL + MYTHICAL_WHITE_HOLD + MYTHICAL_REVEAL_FADE;
export const MYTHICAL_EXPLODE_SOUND_DELAY = 1000; // from the end of the rush
export const MYTHICAL_SOUND_STOP_DELAY = 1500; // the ambience and the rumble are cut off this long after the end of the rush

export const MYTHICAL_SHAKE: ShakeProfile = { distance: 10, roll: 2, start: 6000, end: MYTHICAL_REVEAL, strengthFrom: 0.2, strengthTo: 1, strengthCurve: 1, ramp: 1000 };
export const MYTHICAL_SPIN = Math.PI * 2 / 2000; // radians per ms
export const MYTHICAL_DRIFT = 0.1; // how much everything slowly grows over a shot, so that nothing is ever dead still

// the gem's outline, clockwise from its top left corner. in gem heights from its middle, so the top is at 0.5
export const MYTHICAL_GEM: [number, number][] = [[-0.3, 0.5], [0.3, 0.5], [0.55, 0.2], [0, -0.5], [-0.55, 0.2]];
export const MYTHICAL_GEM_SIZE = 0.7;
export const MYTHICAL_PACK_SIZE = 0.6;
export const MYTHICAL_GEM_STROKE = 0.06;
export const MYTHICAL_TINT_BRIGHTNESS = 0.6; // how bright the tunnel behind everything is
export const MYTHICAL_BACKDROP_DEPTH = 3000; // how far behind the pack the backdrop sits, so that a spinning pack never cuts into it

type Point = [number, number, number];

export const IRIDESCENT_MODEL_PATH = ASSETS.MODELS.MONITOR;
export const IRIDESCENT_BLACK = 3000; // how long it stays black
export const IRIDESCENT_FADE_IN = 2000; // how long the room takes to come up out of the black
export const IRIDESCENT_BEHIND_CUT = 11000; // the cut to a still shot from behind the avatar
export const IRIDESCENT_SCREEN_CUT = 14000; // the cut to the screen
export const IRIDESCENT_VIDEO_LEAD = 1000; // the monitor's video starts this long before the cut to the screen
export const IRIDESCENT_ZOOM_AT = 9800; // this far into the video, it closes in on the screen and the rest of the video plays on its own
export const IRIDESCENT_ZOOM = 200; // how long closing in takes

export const IRIDESCENT_CAMERA_FOV = 50;
export const IRIDESCENT_APPROACH_FROM = -12;
export const IRIDESCENT_APPROACH_TO = -4.5;
export const IRIDESCENT_APPROACH_HEIGHT = 0.65;
export const IRIDESCENT_APPROACH_TILT = 0.07;
export const IRIDESCENT_BEHIND: Point = [0, 0.5, 3.5];
export const IRIDESCENT_POV: Point = [0, 0.4, 0.5];
export const IRIDESCENT_AVATAR_Z = 0.9;
export const IRIDESCENT_AVATAR_SIZE = 0.62;
export const IRIDESCENT_BEHIND_AVATAR_SIZE = 0.54;
export const IRIDESCENT_NAME_WIDTH = 1.15;
export const IRIDESCENT_NAME_MAX_HEIGHT = 0.15;
export const IRIDESCENT_NAME_GLOW = 0.15;
export const IRIDESCENT_NAME_GAP = 0.05;
export const IRIDESCENT_FLOOR_TILE = 0.3;
export const IRIDESCENT_FOG = 0.06;

export const IRIDESCENT_SCREEN_BRIGHTNESS = 1.5;
export const IRIDESCENT_SCREEN_LIGHT = 45;
export const IRIDESCENT_SCREEN_LIGHT_MIN = 0.4;
export const IRIDESCENT_SCREEN_HALO = 0.03;
export const IRIDESCENT_CAMERA_LIGHT = 0.3;
export const IRIDESCENT_BEHIND_LIGHT = 0.6;
export const IRIDESCENT_AVATAR_SHADOW = 0.7;
export const IRIDESCENT_MONITOR_LIGHT = 0.6;
export const IRIDESCENT_RESOLUTION = 1;
export const IRIDESCENT_DISTORTION = 0.2;
export const IRIDESCENT_VIGNETTE = 0.6;
export const IRIDESCENT_GRAIN = 0;
export const IRIDESCENT_TOON_STEP = 0.1;
export const IRIDESCENT_INK = 0.5;

export const RESTING_FILTER = "drop-shadow(0 0 20px rgba(var(--black), 0.3))";
export const EXPLODED_FILTER = "brightness(1) drop-shadow(0 0 0px rgba(var(--white), 1))";

export const PACK_TEAR_SOUND = "pack-tear";
export const CHROMA_GROW_SOUND = "chroma-grow";
export const CHROMA_EXPLODE_SOUND = "chroma-explode";
export const DIVINE_GROW_SOUND = "divine-grow";
export const DIVINE_SHINE_SOUND = "divine-shine";
export const DIVINE_EXPLODE_SOUND = "divine-explode";
export const ANGELIC_CHORDS_SOUND = "angelic-chords";
export const PACK_SOUNDS = [PACK_TEAR_SOUND, CHROMA_GROW_SOUND, CHROMA_EXPLODE_SOUND, DIVINE_GROW_SOUND, DIVINE_SHINE_SOUND, DIVINE_EXPLODE_SOUND];

export const REWARD_SOUNDS = ["common", "rare", "epic", "legendary", "shiny"];
export const TEAR_PITCH: RandomPitch = [0.9, 1.2];
export const DIVINE_SHINE_AT = 5100;
export const GROW_SOUND_STOP_DELAY = 400; // how long the grow keeps going after the pop before it's cut off

export const ANGELIC_CHORDS_DIVINE = 2500;
export const ANGELIC_CHORDS_MYTHICAL = 5000;

export const MYTHICAL_AMBIENCE_SOUND = "mythical-ambience";
export const MYTHICAL_PACK_SHOW_SOUND = "mythical-pack-show";
export const MYTHICAL_GEM_DRAW_SOUND = "mythical-gem-draw";
export const MYTHICAL_PACK_SHAKE_SOUND = "mythical-pack-shake";
export const MYTHICAL_ZOOM_SOUNDS = ["mythical-zoom-1", "mythical-zoom-2", "mythical-zoom-3"];
export const MYTHICAL_RUSH_SOUND = "mythical-rush";

const MYTHICAL_IMPACT_PATH = ASSETS.AUDIO.IMPACT;

export const MYTHICAL_SOUNDS: Record<string, { path: string, rate: number, loop?: boolean, fadeIn?: number, volume?: number, channel?: AudioChannel; }> = {
    [MYTHICAL_AMBIENCE_SOUND]: { path: ASSETS.AUDIO.ANGELIC_HUM, rate: 0.9, loop: true, fadeIn: 2, volume: 0.2, channel: AudioChannel.MUSIC },
    [MYTHICAL_PACK_SHOW_SOUND]: { path: ASSETS.AUDIO.CHURCH_BELL, rate: 0.7 },
    [MYTHICAL_GEM_DRAW_SOUND]: { path: ASSETS.AUDIO.PACK.DIVINE_SHINE, rate: 1.1 },
    [MYTHICAL_PACK_SHAKE_SOUND]: { path: ASSETS.AUDIO.RUMBLE, rate: 1, loop: true, fadeIn: 1, volume: 0.8 },
    [MYTHICAL_ZOOM_SOUNDS[0]]: { path: MYTHICAL_IMPACT_PATH, rate: 0.6 },
    [MYTHICAL_ZOOM_SOUNDS[1]]: { path: MYTHICAL_IMPACT_PATH, rate: 0.8 },
    [MYTHICAL_ZOOM_SOUNDS[2]]: { path: ASSETS.AUDIO.IMPACT_SHINE, rate: 1 },
    [MYTHICAL_RUSH_SOUND]: { path: ASSETS.AUDIO.MENTION, rate: 0.3 }
};

export const IRIDESCENT_MONITOR_VIDEO = ASSETS.VIDEO.MONITOR;
export const IRIDESCENT_FAILURE_SOUND = "iridescent-electrical-failure";
export const IRIDESCENT_FLICKER_SOUND = "iridescent-lights-flicker-on";
export const IRIDESCENT_HUM_SOUND = "iridescent-lights-humming";
export const IRIDESCENT_CLOCK_SOUND = "iridescent-clock-ticking";
export const IRIDESCENT_FAILURE_LEAD = 100; // the power goes this long before the chroma cuts to black
export const IRIDESCENT_AMBIENCE_AT = IRIDESCENT_BLACK + 2050; // the hum and the clock start once the lights have flickered on

export const IRIDESCENT_SOUNDS: Record<string, { path: string, loop?: boolean; }> = {
    [IRIDESCENT_FAILURE_SOUND]: { path: ASSETS.AUDIO.ELECTRICAL_FAILURE },
    [IRIDESCENT_FLICKER_SOUND]: { path: ASSETS.AUDIO.LIGHTS_FLICKER_ON },
    [IRIDESCENT_HUM_SOUND]: { path: ASSETS.AUDIO.LIGHTS_HUMMING, loop: true },
    [IRIDESCENT_CLOCK_SOUND]: { path: ASSETS.AUDIO.CLOCK_TICKING }
};

export const ANIMATION_SOUNDS = [...PACK_SOUNDS, ...Object.keys(MYTHICAL_SOUNDS), ...Object.keys(IRIDESCENT_SOUNDS), ANGELIC_CHORDS_SOUND];

export const FALLBACK_TEXTURE_PATH = ASSETS.MODELS.PACK_FALLBACK;

// onFinished goes off this long before an animation ends, so that whatever comes next is already there when it does.
// finishedDelay on Pack3D moves it later, or earlier when it's negative
export const FINISHED_LEAD = 1000;
