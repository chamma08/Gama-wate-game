// What cricket and volleyball share: players who run, throw, catch, bat and jump, a ball with a shadow of its own, and the panel over the game.
import * as THREE from 'three';
import { Builder, M, gloss } from './builder.js';
import { person, pose, settle, reach } from './models.js';
import { BODY, BLADE, MEET, MEET_OUT } from './strokes.js';

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), ease = (k, dt) => 1 - Math.exp(-k * dt), smooth = k => k * k * (3 - 2 * k);
export const bell = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) * .87; // about -1.7 to 1.7, mostly near 0

// Movements: [seconds, hips tip, hips twist, right thigh, knee, left thigh, knee, right arm forward, out, elbow, left arm forward, out, elbow, feet apart, chest tip]
const STILL = [0, 0, 0, 0, .05, 0, .05, .04, -.1, -.25, .04, .1, -.25, .04, 0];
const MOVES = {
  ready: [[0, .3, 0, -.75, 1.0, -.75, 1.0, -.62, -.16, -.85, -.62, .16, -.85, .16, .12]],
  keep: [[0, .42, 0, -1.55, 2.15, -1.55, 2.15, -.75, .05, -.5, -.75, -.05, -.5, .26, .08]],
  hands: [[0, .1, 0, -.2, .35, -.2, .35, -1.0, .1, -1.0, -1.0, -.1, -1.0, .1, .05]],
  throw: [[0, .05, -.5, .25, .3, -.35, .3, -1.5, -.75, -1.75, -1.1, .3, -.2, .12, 0], [.16, 0, -.55, .3, .3, -.45, .2, -1.75, -.8, -1.6, -1.3, .25, -.15, .12, -.05], [.27, .15, .35, .35, .25, -.5, .35, -2.1, -.3, -.15, -.3, .35, -.9, .12, .1], [.5, .3, .6, .3, .4, -.45, .5, -.55, .25, -.2, .3, .3, -.7, .12, .18]],
  pick: [[0, .85, 0, -1.05, 1.15, -.6, 1.05, -.95, .02, -.1, -.95, -.02, -.1, .12, .55], [.2, .9, 0, -1.1, 1.2, -.65, 1.1, -1.0, .06, -.08, -1.0, -.06, -.08, .12, .6]],
  catch: [[0, -.05, 0, -.2, .35, -.15, .35, -2.35, .22, -.75, -2.35, -.22, -.75, .1, -.12], [.18, .05, 0, -.4, .7, -.35, .7, -1.5, .22, -1.35, -1.5, -.22, -1.35, .1, .05]],
  // The arm comes over from behind while the front leg braces.
  bowl: [[0, .02, -.25, -.75, 1.1, -.1, .3, -.6, -.1, -1.5, -1.0, .1, -1.3, .05, .02], [.1, -.1, -.8, .15, .6, -.6, .6, .35, -.1, -.25, -2.6, .1, -.2, .06, -.05], [.19, -.1, -.7, .35, .3, -.85, .15, 1.6, -.12, -.08, -1.7, .12, -.25, .06, -.05], [.27, .08, -.1, .45, .45, -.5, .08, 3.0, -.1, 0, -.5, .15, -.7, .06, .05], [.36, .35, .35, .2, .8, -.5, .12, 4.5, -.05, -.1, .4, .2, -.9, .06, .18], [.6, .42, .5, -.4, .9, -.15, .3, 5.5, .15, -.3, .5, .2, -.7, .06, .2]],
  // After a good moment, and after a bad one: arms out like an aeroplane, a slide on one knee, round and round together, up on two shoulders, clapping, a hand to shake, the lonely walk, down on the grass, and a hand on a friend's shoulder.
  plane: [[0, .22, .06, -1.05, .75, .5, 1.1, -.35, -1.42, -.08, -.35, 1.1, -.08, .04, .02], [.17, .22, 0, -.2, .5, -.2, 1.5, -.35, -1.25, -.08, -.35, 1.25, -.08, .04, .02], [.34, .22, -.06, .5, 1.1, -1.05, .75, -.35, -1.1, -.08, -.35, 1.42, -.08, .04, .02], [.51, .22, 0, -.2, 1.5, -.2, .5, -.35, -1.25, -.08, -.35, 1.25, -.08, .04, .02], [.68, .22, .06, -1.05, .75, .5, 1.1, -.35, -1.42, -.08, -.35, 1.1, -.08, .04, .02]],
  knee: [[0, .05, 0, .12, 1.72, -1.5, 1.5, -2.5, -.3, -.9, -.5, .5, -1.7, .08, -.05], [.28, -.06, 0, .14, 1.72, -1.5, 1.5, -2.95, -.25, -.12, -.5, .5, -1.7, .08, -.14], [.56, .05, 0, .12, 1.72, -1.5, 1.5, -2.5, -.3, -.9, -.5, .5, -1.7, .08, -.05]],
  huddle: [[0, .2, 0, -.5, .85, -.5, .85, -1.45, -1.0, -.35, -1.45, 1.0, -.35, .1, .12], [.2, .12, 0, -.05, .1, -.05, .1, -1.5, -1.0, -.3, -1.5, 1.0, -.3, .1, .08], [.4, .2, 0, -.5, .85, -.5, .85, -1.45, -1.0, -.35, -1.45, 1.0, -.35, .1, .12]],
  ride: [[0, 0, 0, -1.45, 1.4, -1.45, 1.4, -2.75, -.3, -.5, -2.75, .3, -.5, .16, -.05], [.3, 0, .1, -1.45, 1.3, -1.45, 1.5, -3.0, -.4, -.1, -3.0, .4, -.1, .16, -.12], [.6, 0, 0, -1.45, 1.4, -1.45, 1.4, -2.75, -.3, -.5, -2.75, .3, -.5, .16, -.05]],
  lift: [[0, .04, 0, -.15, .28, -.1, .2, -2.3, -.1, -.95, -2.3, .1, -.95, .1, 0], [.3, .02, 0, -.08, .14, -.16, .3, -2.3, -.1, -.95, -2.3, .1, -.95, .1, 0], [.6, .04, 0, -.15, .28, -.1, .2, -2.3, -.1, -.95, -2.3, .1, -.95, .1, 0]],
  clap: [[0, .02, 0, -.02, .06, .02, .06, -1.0, -.12, -.9, -1.0, .12, -.9, .06, .02], [.12, .02, 0, -.02, .06, .02, .06, -1.0, .14, -.9, -1.0, -.14, -.9, .06, .02], [.24, .02, 0, -.02, .06, .02, .06, -1.0, -.12, -.9, -1.0, .12, -.9, .06, .02]],
  shake: [[0, .06, .1, -.12, .15, .08, .1, -1.0, -.02, -.5, .05, .1, -.25, .06, .02], [.16, .06, .1, -.12, .15, .08, .1, -1.14, -.02, -.4, .05, .1, -.25, .06, .02], [.32, .06, .1, -.12, .15, .08, .1, -1.0, -.02, -.5, .05, .1, -.25, .06, .02]],
  trudge: [[0, .1, 0, -.3, .12, .28, .3, .1, -.06, -.12, -.05, .06, -.12, .03, .34], [.42, .12, 0, 0, .1, -.02, .55, .02, -.06, -.12, .02, .06, -.12, .03, .36], [.84, .1, 0, .28, .3, -.3, .12, -.05, -.06, -.12, .1, .06, -.12, .03, .34], [1.26, .12, 0, -.02, .55, 0, .1, .02, -.06, -.12, .02, .06, -.12, .03, .36], [1.68, .1, 0, -.3, .12, .28, .3, .1, -.06, -.12, -.05, .06, -.12, .03, .34]],
  // In the street: fists up, two punches, a kick, being hit, on the ground, hands in the air, hiding the face, a telephone at the ear, a bad leg.
  guard: [[0, .12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12]],
  cover: [[0, .24, -.1, -.4, .7, -.5, .7, -1.75, .22, -2.05, -1.75, -.22, -2.05, .16, .22]],
  jab: [[0, .12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12], [.1, .16, -.62, -.2, .45, -.6, .55, -1.2, .12, -2.0, -1.56, .1, -.04, .15, .12], [.17, .16, -.6, -.2, .45, -.6, .55, -1.2, .12, -2.0, -1.55, .1, -.1, .15, .12], [.34, .12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12]],
  cross: [[0, .12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12], [.07, .1, -.6, -.1, .5, -.45, .5, -.95, -.1, -2.1, -1.3, -.05, -1.8, .15, .08], [.17, .22, .5, .25, .5, -.72, .6, -1.58, -.08, -.02, -1.0, -.1, -2.0, .15, .2], [.25, .22, .48, .25, .5, -.72, .6, -1.55, -.08, -.1, -1.0, -.1, -2.0, .15, .2], [.46, .12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12]],
  kick: [[0, .12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12], [.12, -.04, 0, -1.35, 1.75, .02, .3, -.8, -.3, -1.7, -1.3, .15, -1.6, .1, .05], [.22, -.24, .35, -1.45, .12, .22, .22, .1, -.5, -.9, -1.2, .35, -1.2, .1, .1], [.3, -.22, .32, -1.4, .2, .2, .22, .1, -.5, -.9, -1.2, .35, -1.2, .1, .1], [.42, 0, 0, -.95, 1.3, .02, .3, -.7, -.2, -1.6, -1.3, .15, -1.6, .12, .08], [.6, .12, -.3, -.3, .5, -.42, .5, -1.25, .12, -1.95, -1.4, -.05, -1.75, .15, .12]],
  reel: [[0, -.02, 0, -.1, .3, -.1, .3, -.6, -.4, -1.0, -.6, .4, -1.0, .12, 0], [.09, -.3, .28, -.45, .5, .22, .5, -.75, -.8, -.8, -.5, .75, -.9, .16, -.32], [.28, -.12, .14, -.2, .5, .1, .5, -.9, -.2, -1.7, -.7, .4, -1.2, .16, -.05], [.5, .06, 0, -.15, .3, -.1, .3, -.7, -.1, -1.5, -.4, .2, -.8, .12, .12]],
  tumble: [[0, -.1, 0, -.3, .5, .1, .5, -1.4, -.7, -.5, -1.4, .7, -.5, .15, -.2], [.25, .12, .1, -1.0, 1.3, -.5, 1.0, -1.9, -.8, -.6, -1.6, .8, -.5, .2, .15], [.5, 0, .04, -.6, .9, -.15, .4, -.6, -.7, -.5, -.4, .7, -.4, .15, .05]],
  floored: [[0, 0, .03, -.75, 1.25, 0, .12, -.75, .62, -1.35, .12, .45, -.25, .08, .08], [1.1, 0, -.04, -.95, 1.5, -.05, .2, -.75, .66, -1.42, .2, .55, -.4, .08, .16], [2.2, 0, .03, -.75, 1.25, 0, .12, -.75, .62, -1.35, .12, .45, -.25, .08, .08]],
  hurtsit: [[0, .1, 0, -1.75, 1.35, -1.5, .15, -1.05, .32, -.5, -.95, .05, -.55, .14, .3], [1.3, .14, .05, -1.75, 1.38, -1.5, .18, -1.05, .32, -.55, -.95, .05, -.6, .14, .38], [2.6, .1, 0, -1.75, 1.35, -1.5, .15, -1.05, .32, -.5, -.95, .05, -.55, .14, .3]],
  yield: [[0, -.02, 0, -.05, .12, -.05, .12, -2.55, -.42, -.75, -2.55, .42, -.75, .08, -.06]],
  cower: [[0, .42, 0, -1.05, 1.6, -1.05, 1.6, -2.1, .42, -2.15, -2.1, -.42, -2.15, .08, .5]],
  phone: [[0, .02, 0, -.02, .06, .02, .06, -.72, -.16, -2.5, .05, .1, -.3, .06, .05]],
  limp: [[0, .14, .05, -.35, .25, .25, .35, -.35, .3, -1.35, .15, .12, -.3, .05, .12], [.34, .2, 0, -.05, .1, -.05, .75, -.35, .3, -1.35, .0, .12, -.4, .05, .22], [.62, .14, -.05, .22, .3, -.3, .2, -.35, .3, -1.35, -.15, .12, -.4, .05, .12], [.86, .1, 0, -.1, .6, -.02, .08, -.35, .3, -1.35, 0, .12, -.4, .05, .1], [1.0, .14, .05, -.35, .25, .25, .35, -.35, .3, -1.35, .15, .12, -.3, .05, .12]],
  slump: [[0, .22, 0, -2.45, 1.95, -2.4, 1.9, -1.25, .12, -.55, -1.25, -.12, -.55, .14, .42]],
  console: [[0, .16, .12, -.2, .3, -.05, .2, -.9, .3, -.12, .05, .1, -.4, .05, .12]],
  chop: [[0, .16, .06, -.1, .15, -.16, .2, -2.1, -.12, -1.3, -.8, .1, -.5, .12, .06], [.5, .16, .1, -.1, .15, -.16, .2, -2.35, -.12, -1.45, -.8, .1, -.5, .12, .02], [.64, .24, -.04, -.12, .2, -.2, .26, -.95, -.05, -.4, -.8, .1, -.5, .12, .2], [.9, .16, .06, -.1, .15, -.16, .2, -2.1, -.12, -1.3, -.8, .1, -.5, .12, .06]],
  bump: [[0, .35, 0, -.95, 1.35, -.95, 1.35, -.7, .3, -.05, -.7, -.3, -.05, .2, .1], [.14, .2, 0, -.6, .85, -.6, .85, -1.15, .32, 0, -1.15, -.32, 0, .2, .05], [.34, .08, 0, -.25, .4, -.25, .4, -1.45, .32, 0, -1.45, -.32, 0, .16, 0]],
  set: [[0, .02, 0, -.5, .8, -.5, .8, -2.3, .12, -1.35, -2.3, -.12, -1.35, .12, -.12], [.14, 0, 0, -.1, .15, -.1, .15, -2.72, .1, -.55, -2.72, -.1, -.55, .1, -.12], [.32, .02, 0, 0, .05, 0, .05, -2.95, .05, -.12, -2.95, -.05, -.12, .08, -.08]],
  spike: [[0, -.2, -.45, .35, 1.1, .1, .8, -2.7, -.45, -1.9, -2.6, .25, -.3, .05, -.15], [.13, -.05, -.1, .2, .9, .0, .5, -3.05, -.2, -.4, -1.7, .25, -.6, .05, 0], [.2, .15, .3, -.1, .5, -.2, .3, -2.5, .0, -.05, -.7, .25, -.8, .05, .15], [.4, .25, .4, -.3, .5, -.3, .5, -.7, .15, -.2, -.1, .3, -.7, .08, .15]],
  block: [[0, .02, 0, -.1, .4, -.1, .4, -2.95, .08, -.12, -2.95, -.08, -.12, .08, .02]],
  serve: [[0, .12, -.15, .1, .35, -.45, .45, .95, -.05, -.1, -1.05, -.1, -.35, .08, .05], [.2, .15, -.2, .15, .4, -.5, .5, 1.15, -.05, -.1, -1.05, -.1, -.35, .08, .05], [.34, .1, .1, .3, .3, -.4, .3, -1.15, .1, -.1, -.5, .3, -.4, .08, .02], [.6, 0, .15, .3, .2, -.3, .2, -2.0, .1, -.25, -.1, .3, -.3, .08, 0]],
  six: [[0, 0, 0, 0, .05, 0, .05, -3.0, -.12, -.05, -3.0, .12, -.05, .06, -.04]],
  out: [[0, 0, 0, 0, .05, 0, .05, -2.95, -.05, -.08, .04, .1, -.2, .05, 0]],
  // Volleyball: the ball in both hands, a jump serve, a dive, a soft touch over the block, and the hug afterwards.
  cradle: [[0, .02, 0, -.03, .08, .03, .08, -.62, -.12, -1.12, -.62, .12, -1.12, .07, .04]],
  toss: [[0, .12, 0, -.35, .6, -.15, .4, -.9, .05, -.3, -.9, -.05, -.3, .08, .05], [.16, -.05, 0, -.05, .15, .1, .2, -2.7, .1, -.12, -2.4, -.1, -.2, .08, -.14], [.42, .2, -.1, -.5, .7, .3, .5, .7, -.25, -.3, .7, .25, -.3, .08, .1], [.62, .1, -.3, -.7, 1.0, -.6, .9, -.9, -.4, -1.2, -1.6, .2, -.4, .08, 0]],
  dive: [[0, .5, 0, -.5, .7, -.1, .5, -1.5, .12, -.35, -1.5, -.12, -.35, .12, .1], [.15, 1.16, 0, -.05, .25, .15, .4, -2.45, .1, -.08, -2.45, -.1, -.08, .13, -.22], [.55, 1.34, 0, .06, .16, .1, .3, -2.5, .22, -.3, -2.5, -.22, -.3, .14, -.26], [.86, .85, 0, -1.25, 1.7, -.3, 1.45, -1.0, .2, -.7, -1.0, -.2, -.7, .16, .1], [1.12, .2, 0, -.5, .8, -.3, .6, -.5, .1, -.6, -.5, -.1, -.6, .12, .08]],
  tip: [[0, -.2, -.3, .3, 1.0, .1, .8, -2.6, -.35, -1.2, -2.5, .25, -.3, .05, -.12], [.13, -.02, 0, .15, .8, 0, .5, -2.95, -.1, -.35, -1.7, .25, -.6, .05, 0], [.3, .04, .1, 0, .5, -.1, .3, -2.6, 0, -.1, -.8, .25, -.8, .05, .04]],
  five: [[0, 0, 0, 0, .05, 0, .05, -2.2, -.25, -.7, .04, .1, -.3, .1, 0], [.18, .05, .25, -.1, .2, .05, .1, -1.95, .35, -.15, .04, .1, -.3, .1, .05], [.42, 0, .05, 0, .05, 0, .05, -1.4, 0, -.6, .04, .1, -.3, .1, 0]],
  sad: [[0, .12, 0, -.1, .2, -.1, .2, -.35, .45, -1.9, -.35, -.45, -1.9, .06, .38]],
  // Up on the toes with a fist in the air, down in the knees, and up again with the other.
  joy: [[0, .06, .14, -.42, .82, -.2, .5, -2.0, -.24, -1.75, -1.5, .28, -1.95, .06, .05], [.17, -.05, .06, -.02, .06, .12, .3, -2.95, -.2, -.3, -2.25, .3, -1.25, .05, -.14], [.4, .06, -.14, -.2, .5, -.42, .82, -1.5, -.28, -1.95, -2.0, .24, -1.75, .06, .05], [.57, -.05, -.06, .12, .3, -.02, .06, -2.25, -.3, -1.25, -2.95, .2, -.3, .05, -.14], [.8, .06, .14, -.42, .82, -.2, .5, -2.0, -.24, -1.75, -1.5, .28, -1.95, .06, .05]],
  lie: [[0, 0, 0, 0, .04, 0, .03, .04, -.1, -.12, .04, .1, -.12, .05, 0]], tend: [[0, .16, 0, -.3, .3, -.1, .2, -.9, -.05, -.7, -.9, .05, -.7, .07, .14]], aid: [[0, .03, 0, -.05, .08, 0, .06, -.9, -.05, -.7, -.9, .05, -.7, .01, .2]],
  fold: [[0, -.03, 0, -.02, .06, .04, .06, -.62, .42, -1.72, -.5, -.42, -1.62, .1, -.03]], hips: [[0, -.02, 0, -.02, .05, .06, .1, .52, -.62, -1.5, .52, .62, -1.5, .13, -.03]], head: [[0, .04, 0, -.05, .12, -.05, .12, -2.35, -.62, -2.1, -2.35, .62, -2.1, .1, .1]],
  wide: [[0, 0, 0, 0, .05, 0, .05, -.1, -1.5, -.08, -.1, 1.5, -.08, .07, 0]],
  fist: [[0, .02, .1, -.18, .4, -.1, .3, -1.2, -.2, -2.0, -.3, .3, -1.2, .14, 0], [.22, -.08, -.12, -.05, .12, .05, .1, -2.75, -.22, -.55, -.4, .35, -1.4, .14, -.14], [.42, .02, .1, -.2, .42, -.12, .32, -1.5, -.2, -1.9, -.3, .3, -1.2, .14, 0], [.62, -.08, -.12, -.05, .12, .05, .1, -2.75, -.22, -.55, -.4, .35, -1.4, .14, -.14], [1.1, 0, .05, -.1, .25, -.05, .2, -2.3, -.25, -.9, -.35, .35, -1.3, .14, -.06], [1.4, .02, .1, -.18, .4, -.1, .3, -1.2, -.2, -2.0, -.3, .3, -1.2, .14, 0]],
  // For the crowd and the teams: a hop with one fist, both arms waving, drum, trumpet, an umbrella in the air, telling somebody off, a hand over the face or the mouth, a shrug, a hug, thumping one's chest, bat slammed down, pointing at the crowd, a bow.
  hop: [[0, .06, .14, -.55, 1.0, -.5, .95, -2.1, -.2, -1.5, -.8, .28, -1.9, .1, .04], [.17, -.06, -.1, -.05, .1, -.4, 1.0, -3.0, -.22, -.25, -1.25, .34, -1.75, .1, -.1], [.36, .02, .05, -.15, .3, -.1, .3, -2.6, -.3, -.8, -.6, .3, -1.6, .12, 0], [.52, .06, .14, -.55, 1.0, -.5, .95, -2.1, -.2, -1.5, -.8, .28, -1.9, .1, .04]],
  wave2: [[0, 0, .08, -.06, .12, -.16, .35, -2.75, -.62, -.35, -2.7, .12, -.5, .13, -.05], [.26, -.03, 0, -.12, .25, -.08, .2, -2.95, -.25, -.2, -2.9, .3, -.25, .13, -.09], [.52, 0, -.08, -.16, .35, -.06, .12, -2.7, -.1, -.5, -2.75, .66, -.35, .13, -.05], [.78, -.03, 0, -.12, .25, -.08, .2, -2.95, -.25, -.2, -2.9, .3, -.25, .13, -.09], [1.04, 0, .08, -.06, .12, -.16, .35, -2.75, -.62, -.35, -2.7, .12, -.5, .13, -.05]],
  drum: [[0, -.04, .07, -.1, .22, -.02, .08, -1.0, -.62, -1.35, -.5, .62, -.95, .12, -.04], [.15, -.02, 0, -.06, .14, -.06, .14, -.62, -.62, -1.0, -.85, .62, -1.3, .12, -.02], [.3, -.04, -.07, -.02, .08, -.1, .22, -.48, -.62, -.95, -1.0, .62, -1.35, .12, -.04], [.45, -.02, 0, -.06, .14, -.06, .14, -.85, -.62, -1.3, -.62, .62, -1.0, .12, -.02], [.6, -.04, .07, -.1, .22, -.02, .08, -1.0, -.62, -1.35, -.5, .62, -.95, .12, -.04]],
  hold: [[0, -.04, 0, -.03, .08, .03, .08, -.42, -.42, -.85, -.42, .42, -.85, .1, -.03]],
  trumpet: [[0, -.06, .22, -.14, .3, -.02, .08, -1.3, .16, -1.35, -1.25, -.1, -1.2, .1, -.12], [.3, -.12, 0, -.05, .1, -.05, .1, -1.45, .16, -1.3, -1.4, -.1, -1.15, .1, -.2], [.6, -.06, -.22, -.02, .08, -.14, .3, -1.3, .16, -1.35, -1.25, -.1, -1.2, .1, -.12], [.9, -.12, 0, -.05, .1, -.05, .1, -1.45, .16, -1.3, -1.4, -.1, -1.15, .1, -.2], [1.2, -.06, .22, -.14, .3, -.02, .08, -1.3, .16, -1.35, -1.25, -.1, -1.2, .1, -.12]],
  parasol: [[0, .02, .3, -.5, .85, -.06, .2, -2.75, -.2, -.45, .45, .62, -1.5, .1, 0], [.28, -.03, 0, -.1, .2, -.1, .2, -3.0, -.12, -.1, .5, .62, -1.5, .1, -.05], [.56, .02, -.3, -.06, .2, -.5, .85, -2.75, -.02, -.45, .45, .62, -1.5, .1, 0], [.84, -.03, 0, -.1, .2, -.1, .2, -3.0, -.12, -.1, .5, .62, -1.5, .1, -.05], [1.12, .02, .3, -.5, .85, -.06, .2, -2.75, -.2, -.45, .45, .62, -1.5, .1, 0]],
  scold: [[0, .08, -.1, -.1, .15, .05, .08, -1.9, -.2, -.9, .5, .62, -1.5, .08, .08], [.16, .14, .05, -.14, .18, .05, .08, -1.45, -.12, -.35, .5, .62, -1.5, .08, .14], [.34, .08, -.1, -.1, .15, .05, .08, -2.0, -.24, -1.0, .5, .62, -1.5, .08, .06], [.5, .14, .05, -.14, .18, .05, .08, -1.4, -.05, -.35, .5, .62, -1.5, .08, .14], [1.1, .05, 0, -.1, .15, .05, .08, -1.7, -.3, -.7, .5, .62, -1.5, .08, .05], [1.4, .08, -.1, -.1, .15, .05, .08, -1.9, -.2, -.9, .5, .62, -1.5, .08, .08]],
  facepalm: [[0, .1, 0, -.05, .1, 0, .06, -1.5, .32, -2.3, -.5, -.42, -1.6, .08, .24], [.9, .12, .06, -.05, .1, 0, .06, -1.5, .32, -2.3, -.5, -.42, -1.6, .08, .3], [1.8, .1, 0, -.05, .1, 0, .06, -1.5, .32, -2.3, -.5, -.42, -1.6, .08, .24]],
  mouth: [[0, .02, 0, -.02, .06, .02, .06, -1.3, .3, -2.25, -1.3, -.3, -2.25, .05, .06], [.8, .04, .08, -.02, .06, .02, .06, -1.3, .3, -2.25, -1.3, -.3, -2.25, .05, .1], [1.6, .02, 0, -.02, .06, .02, .06, -1.3, .3, -2.25, -1.3, -.3, -2.25, .05, .06]],
  shrug: [[0, 0, 0, -.02, .06, .02, .06, -.3, -.3, -1.2, -.3, .3, -1.2, .08, .02], [.3, -.03, .06, -.02, .06, .02, .06, -.4, -.75, -1.4, -.4, .75, -1.4, .08, -.04], [1.0, -.03, -.06, -.02, .06, .02, .06, -.42, -.75, -1.45, -.42, .75, -1.45, .08, -.04], [1.4, 0, 0, -.02, .06, .02, .06, -.3, -.3, -1.2, -.3, .3, -1.2, .08, .02]],
  hug: [[0, .1, .1, -.1, .2, -.06, .14, -1.42, .1, -.62, -1.2, -.1, -.8, .1, .08], [.4, .12, -.1, -.06, .14, -.1, .2, -1.36, .1, -.72, -1.26, -.1, -.7, .1, .1], [.8, .1, .1, -.1, .2, -.06, .14, -1.42, .1, -.62, -1.2, -.1, -.8, .1, .08]],
  chest: [[0, 0, -.1, -.1, .2, .05, .1, -.8, .2, -2.05, .2, .3, -.6, .13, -.02], [.12, -.02, 0, -.1, .2, .05, .1, -1.15, 0, -1.55, .2, .3, -.6, .13, -.08], [.24, 0, -.1, -.1, .2, .05, .1, -.8, .2, -2.05, .2, .3, -.6, .13, -.02], [.5, -.06, .1, -.1, .2, .05, .1, -2.5, -.5, -.3, -2.5, .5, -.3, .15, -.14], [1.2, -.08, .1, -.1, .2, .05, .1, -2.65, -.6, -.2, -2.65, .6, -.2, .15, -.16], [1.5, 0, -.1, -.1, .2, .05, .1, -.8, .2, -2.05, .2, .3, -.6, .13, -.02]],
  pointup: [[0, 0, -.2, -.1, .2, .05, .1, -1.9, -.3, -.1, .5, .62, -1.5, .12, -.04], [.5, -.03, .1, -.05, .1, 0, .1, -2.05, -.25, -.05, .5, .62, -1.5, .12, -.08], [1.0, 0, -.2, -.1, .2, .05, .1, -1.9, -.3, -.1, .5, .62, -1.5, .12, -.04]],
  bow: [[0, 0, 0, 0, .05, 0, .05, -.4, -.9, -.2, -.4, .9, -.2, .05, 0], [.5, .75, 0, -.75, .1, -.75, .1, -.9, -.1, -1.3, .5, .3, -.6, .05, .25], [.95, .75, 0, -.75, .1, -.75, .1, -.9, -.1, -1.3, .5, .3, -.6, .05, .25], [1.4, 0, 0, 0, .05, 0, .05, -2.6, -.4, -.3, -2.6, .4, -.3, .08, -.08], [2.2, 0, 0, 0, .05, 0, .05, -2.7, -.5, -.2, -2.7, .5, -.2, .08, -.1]],
  slam: [[0, .1, 0, -.1, .15, 0, .1, -.4, 0, -.6, -.4, 0, -.6, .1, .1], [.35, -.1, 0, -.15, .3, -.05, .2, -2.9, .05, -.7, -2.9, -.05, -.7, .12, -.15], [.52, .45, 0, -.6, .6, -.5, .6, -.9, .05, -.1, -.9, -.05, -.1, .12, .3], [1.2, .3, 0, -.4, .4, -.3, .4, -.3, 0, -.2, -.3, 0, -.2, .1, .35]],
  // A baila step: hips one way, elbows the other.
  dance: [[0, .06, .36, -.36, .72, -.06, .24, -1.0, -.5, -1.6, -2.15, .34, -1.05, .09, -.03], [.24, .03, 0, -.16, .32, -.16, .36, -1.5, -.42, -1.75, -1.6, .46, -1.65, .08, .02], [.48, .06, -.36, -.06, .24, -.36, .72, -2.15, -.34, -1.05, -1.0, .5, -1.6, .09, -.03], [.72, .03, 0, -.16, .36, -.16, .32, -1.6, -.46, -1.65, -1.5, .42, -1.75, .08, .02], [.96, .06, .36, -.36, .72, -.06, .24, -1.0, -.5, -1.6, -2.15, .34, -1.05, .09, -.03]],
  scoop: [[0, .22, 0, -.42, .62, -.42, .62, 0, 0, 0, 0, 0, 0, .2, .1], [.12, .3, .1, -.5, 1.5, -1.2, 1.5, 0, 0, 0, 0, 0, 0, .28, .15], [.26, .1, .2, -.2, 1.2, -1.1, 1.25, 0, 0, 0, 0, 0, 0, .28, -.1], [.6, .16, .1, -.35, .7, -.5, .7, 0, 0, 0, 0, 0, 0, .22, 0]],
  bat: [[0, .22, 0, -.42, .62, -.42, .62, 0, 0, 0, 0, 0, 0, .2, .1]], hit: [[0, .22, 0, -.42, .62, -.42, .62, 0, 0, 0, 0, 0, 0, .2, .1], [.14, .2, .1, .1, .45, -.62, .62, 0, 0, 0, 0, 0, 0, .3, .1], [.4, .05, .25, .2, .35, -.45, .4, 0, 0, 0, 0, 0, 0, .28, 0]],
};
// The strokes and the bowling actions, called b:drive, b:bowl and so on.
for (const [k, v] of Object.entries(BODY)) MOVES[`b:${k}`] = v; const ROUND = new Set(['bowl', 'b:bowl', 'b:sling', 'b:spin']);
const frame = new Array(16);
function between(keys, t, even = false) { let i = 0; while (i < keys.length - 1 && keys[i + 1][0] <= t) i++; const a = keys[i], b = keys[i + 1] ?? a, u = b === a ? 0 : clamp((t - a[0]) / (b[0] - a[0]), 0, 1), k = even ? u : smooth(u); frame[15] = 0; for (let j = 0; j < a.length; j++) frame[j] = mix(a[j], b[j], k); return frame; }
// The lower foot is on the ground, whatever the knees do.
// round: the arms swing past the ear, straight down the pitch, however far the body is turned.
const ARM = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
function strike(p, f, air, round = false) {
  // In a sarong or a skirt the steps are short, so that no leg comes through the cloth.
  if (p.userData.look?.skirt) { const k = mix(.35, 1, clamp((Math.max(f[4], f[6]) - 1.1) / .5, 0, 1)); for (const i of [3, 4, 5, 6, 13]) f[i] *= k; }
  if (p.userData.stick) p.userData.stick.visible = false; const { hips, legs, arms, torso } = p.userData, down = (l, k) => .02 * Math.cos(f[1]) + .41 * Math.cos(f[1] + l) + .47 * Math.cos(f[1] + l + k);
  const lean = f[15] || 0; hips.rotation.set(f[1], f[2], lean, 'YXZ'); hips.position.y = air ? .9 : Math.max(down(f[3], f[4]), down(f[5], f[6])); torso.scale.set(1, 1, 1); torso.rotation.set(f[14], f[2] * .3, 0);
  legs[0].a.rotation.set(f[3], 0, -f[13] - lean); legs[0].k.rotation.set(f[4], 0, 0); legs[1].a.rotation.set(f[5], 0, f[13] - lean); legs[1].k.rotation.set(f[6], 0, 0);
  arms[0].a.rotation.set(f[7], 0, f[8]); arms[0].k.rotation.set(f[9], 0, 0); arms[1].a.rotation.set(f[10], 0, f[11]); arms[1].k.rotation.set(f[12], 0, 0);
  if (round) for (const a of arms) a.a.quaternion.premultiply(ARM.setFromAxisAngle(UP, -f[2] * 1.3));
}

// One moment of a movement on a figure that somebody else is walking. legs: false leaves the way it stands or walks alone.
export function gesture(p, name, t, legs = true) {
  const keys = MOVES[name]; if (legs) return strike(p, between(keys, t), false); const { hips, legs: L } = p.userData, y = hips.position.y, x = hips.rotation.x, was = L.flatMap(l => [l.a, l.k]).map(o => [o, o.quaternion.clone()]); strike(p, between(keys, t), false); hips.position.y = y; hips.rotation.x = x; for (const [o, q] of was) o.quaternion.copy(q);
}
// More movements, from the files that need them.
export const learn = l => { Object.assign(MOVES, l); };
export const lengthOf = name => MOVES[name].at(-1)[0];

// A bat held in both hands. Each key: [seconds, handle x, y, z, blade direction x, y, z, face x, y, z], measured from the hips of a right-hander who faces +z with the bowler on the left.
const SWINGS = {
  tap: [[0, .02, .03, .37, -.06, -.98, .16, 1, 0, .1]], lift: [[0, -.2, .2, .33, -.72, .62, -.12, .6, .7, .2]],
  hit: [[0, -.2, .2, .33, -.72, .62, -.12, .6, .7, .2], [.07, -.06, .16, .38, -.75, -.55, .2, .55, -.8, .1], [.14, .26, .1, .42, .42, -.86, .3, .9, .42, .1], [.21, .4, .26, .42, .97, -.02, .2, 0, 1, 0], [.32, .34, .46, .28, .2, .92, -.3, -.95, .2, 0], [.5, .26, .5, .2, -.45, .7, -.55, -.7, -.3, .5]],
  run: [[0, -.24, -.12, .16, -.1, -.35, .93, 1, 0, .1]],
  block: [[0, .1, .1, .46, -.05, -.97, -.2, 1, 0, .12]],
  scoop: [[0, -.2, .2, .33, -.72, .62, -.12, .6, .7, .2], [.07, .02, 0, .42, .3, -.72, .62, .2, .62, .7], [.14, .08, .06, .46, .5, -.35, .79, -.1, .9, .42], [.24, .1, .4, .36, .1, .85, .5, 0, -.5, .85], [.5, .02, .5, .2, -.3, .8, -.5, -.7, -.3, .5]],
  rest: [[0, -.31, .24, .17, -.06, .74, -.67, .8, .3, .3]], lean: [[0, -.36, -.06, .1, -.1, -.99, .08, .3, 0, 1]],
  raise: [[0, -.3, 1.02, .16, -.08, .98, .16, .2, 0, 1]], drag: [[0, -.3, -.06, -.1, -.12, -.72, -.68, .3, .6, -.7]],
};
// Hands that rest on something: right, left, measured from the hips. The third: elbows out.
const HELD = { fold: [[.15, .34, .23], [-.15, .29, .26]], hips: [[-.2, .1, .03], [.2, .1, .03], 1], head: [[-.1, .8, .1], [.1, .8, .1], 1] };
for (const [k, v] of Object.entries(BLADE)) SWINGS[`b:${k}`] = v;
const TIMED = { hit: 1, scoop: 1, ...Object.fromEntries(Object.keys(BLADE).map(k => [`b:${k}`, 2])) }, ONE = { run: .1, rest: .1, lean: .02, raise: .1, drag: .06 };
// The bats: what they look like, what they cost and how much further the ball goes.
export const BATS = [{ id: 'village', cost: 0, color: '#a3241c', grip: '#23262b', wood: '#dcbd80', power: 0 }, { id: 'sea', cost: 800, color: '#1f6f9e', grip: '#e9e2d2', wood: '#e3c891', power: .04 }, { id: 'lion', cost: 2000, color: '#8c1d3f', grip: '#e0a52c', wood: '#d9b36c', power: .07 }, { id: 'fire', cost: 4500, color: '#e8641b', grip: '#b3221b', wood: '#e9d3a0', power: .1 }];
const batShape = B => { const b = new Builder(M.plain); b.rod([0, 0, 0], [0, -.28, 0], .0155, B.grip).round(0, -.84, .004, .108, .56, .034, .014, B.wood, { m: M.matte }).box(0, -.5, .0215, .07, .13, .002, B.color).box(0, -.62, .0215, .07, .05, .002, B.power ? B.grip : '#1f4585').box(0, -.42, -.018, .05, .16, .002, B.color); return b.geometry(); };
const batGeometry = {};
// Leg guards and gloves for whoever bats.
let padShape, gloveShape;
function dress(p) { if (!padShape) { const b = new Builder(M.plain); b.round(0, -.41, .058, .135, .4, .06, .025, '#f4f1e8').round(0, -.05, .066, .15, .13, .075, .03, '#fbf9f2').round(0, .06, .05, .13, .09, .05, .024, '#f4f1e8'); for (const x of [-.036, 0, .036]) b.box(x, -.4, .0895, .006, .34, .004, '#d5cfbf'); for (const y of [-.34, -.2]) b.box(0, y, -.012, .148, .03, .13, '#2b5f9e'); padShape = b.geometry(); const g = new Builder(M.plain); g.round(0, -.38, .012, .085, .12, .085, .03, '#f4f1e8').box(0, -.285, .01, .09, .035, .09, '#2b5f9e'); gloveShape = g.geometry(); } const on = []; for (const l of p.userData.legs) { const m = new THREE.Mesh(padShape, gloss); m.castShadow = true; l.k.add(m); on.push(m); } for (const a of p.userData.arms) { const m = new THREE.Mesh(gloveShape, gloss); a.k.add(m); on.push(m); } return on; }
const turnBack = new THREE.Quaternion(), hA = new THREE.Vector3(), hD = new THREE.Vector3(), hF = new THREE.Vector3(), hX = new THREE.Vector3(), hM = new THREE.Matrix4();

export class Athlete {
  // look: what they wear. Or give a figure that exists already.
  constructor(look, scene, figure) { this.p = figure ?? person(look); if (!figure) scene.add(this.p); this.owned = !figure; Object.assign(this, { x: 0, z: 0, y: 0, h: 0, vx: 0, vz: 0, vy: 0, speed: 0, phase: Math.random() * 6, t: Math.random() * 9, rest: 'idle', act: null, to: null, face: null, floor: 0, top: 5.4, blend: 1, last: '' }); }
  put(x, z, h) { this.x = x; this.z = z; this.h = h ?? this.h; this.vx = this.vz = this.speed = 0; this.y = this.floor; this.vy = 0; this.to = null; this.act = null; this.lie = 0; this.tweak = null; if (this.owned) this.p.position.set(x, this.y, z); return this; }
  go(x, z, top = 5.4) { this.to = { x, z }; this.top = top; return this; }
  stop() { this.to = null; return this; }
  // hold: stay in the last position until something else happens.
  play(name, { hold = false, rate = 1, loop = false } = {}) { this.act = { name, t: 0, hold, rate, loop }; return this; }
  jump(v) { if (this.y <= this.floor + .01) { this.vy = v; this.y += .012; } return this; }
  // kit: pads and gloves too, as in a real match. In the village they bat without.
  take(bat, style = '', kit = true) { const B = BATS.find(q => q.id === style) ?? BATS[0]; if (bat && this.bat && this.made !== B.id) this.bat.geometry = batGeometry[this.made = B.id] ??= batShape(B); if (bat && !this.bat) { this.made = B.id; this.kit = dress(this.p); this.bat = new THREE.Mesh(batGeometry[B.id] ??= batShape(B), gloss); this.bat.castShadow = true; this.p.userData.hips.add(this.bat); } else if (!bat && this.bat) { this.bat.removeFromParent(); this.bat = null; for (const m of this.kit) m.removeFromParent(); } if (this.bat) for (const m of this.kit) m.visible = kit; return this; }
  update(dt) {
    let wx = 0, wz = 0; if (this.to) { const dx = this.to.x - this.x, dz = this.to.z - this.z, d = Math.hypot(dx, dz); if (d < .06) this.to = null; else { const s = Math.min(this.top, d * 6); wx = dx / d * s; wz = dz / d * s; } } else if (this.steer) { wx = this.steer.x * this.top; wz = this.steer.z * this.top; }
    const air = this.y > this.floor + .005 || this.vy > 0, k = ease(air ? 1.2 : 10, dt); this.vx += (wx - this.vx) * k; this.vz += (wz - this.vz) * k; this.x += this.vx * dt; this.z += this.vz * dt; this.speed = Math.hypot(this.vx, this.vz); if (air) { this.vy -= 11 * dt; this.y += this.vy * dt; if (this.y <= this.floor) { this.y = this.floor; this.vy = 0; } }
    const run = this.speed > .5 && !air && !(this.act && !this.act.moving), want = run && this.speed > 1 && this.back !== true ? Math.atan2(this.vx, this.vz) : this.face; if (want != null) this.h += turnTo(this.h, want) * ease(run ? 12 : 9, dt); this.t += dt; const a = this.act; let id = 'idle';
    if (a) { a.t += dt * a.rate; const keys = MOVES[a.name], end = keys.at(-1)[0]; if (a.loop && a.t > end) a.t %= end; strike(this.p, between(keys, a.t, ROUND.has(a.name)), air, ROUND.has(a.name)); id = a.name; if (!a.hold && !a.loop && a.t > end + .12) { this.act = null; if (TIMED[this.grip]) this.grip = 'tap'; } }
    else if (run) { this.phase += dt * (3.1 + this.speed * 1.5); pose(this.p, 'walk', this.phase, clamp((this.speed - 2.7) / 3.2, 0, 1)); id = 'walk'; } else if (MOVES[this.rest]) { const f = between(MOVES[this.rest], 0); f[14] += Math.sin(this.t * 1.7) * .02; strike(this.p, f, air); id = this.rest; } else pose(this.p, this.rest, this.t);
    if (id !== this.last) { this.last = id; this.blend = 0; } this.blend = Math.min(1, this.blend + dt * 5); settle(this.p, this.blend < 1 ? ease(id === 'walk' ? 14 : 20, dt) + this.blend * .3 : 1);
    const held = HELD[id]; if (held) for (const i of [0, 1]) if (!(this.bat && i === 0 && this.grip)) reach(this.p, i, hX.set(...held[i]), .3, held[2] ? [i ? 1 : -1, .1, -.3] : undefined);
    if (this.bat) { const S = run ? 'run' : this.grip ?? 'tap', b = between(SWINGS[S], TIMED[S] ? a?.t ?? 9 : 0); if (TIMED[S] === 2) this.free(b, a?.t ?? 9, S); const q = this.keep ??= b.slice(0, 10), m = TIMED[S] ? 1 : ease(13, dt); for (let i = 1; i < 10; i++) q[i] = mix(q[i], b[i], m); hA.set(q[1], q[2], q[3]); hD.set(q[4], q[5], q[6]).normalize(); hF.set(q[7], q[8], q[9]).addScaledVector(hD, -hF.dot(hD)).normalize(); hX.crossVectors(hF, hD); hM.makeBasis(hX, hD.clone().negate(), hF); this.bat.quaternion.setFromRotationMatrix(hM); this.bat.position.copy(hA); if (ONE[S]) reach(this.p, 0, hX.copy(hA).addScaledVector(hD, ONE[S]), .3); else { reach(this.p, 1, hX.copy(hA).addScaledVector(hD, .06), .3); reach(this.p, 0, hX.copy(hA).addScaledVector(hD, .17), .3); } }
    this.p.position.set(this.x, this.y, this.z); this.p.rotation.set(-Math.PI / 2 * (+this.lie || 0), this.h, 0, 'YXZ'); this.tweak?.(this.p); // flat on the back, and hands that are busy with something
  }
  // The keys of a stroke are measured from the ground. The middle of the blade goes through the ball (meet: x, y, z from the feet), and all of it turns into the way the hips see it.
  free(b, t, S) {
    const { hips } = this.p.userData, m = this.meet; hD.set(b[4], b[5], b[6]).normalize(); hA.set(b[1], b[2], b[3]); if (m) { const k = Math.exp(-(((t - (S === 'b:step' ? MEET_OUT : MEET)) / .055) ** 2)); hX.set(m.x, m.y, m.z).sub(hA).addScaledVector(hD, -.6); hX.clampLength(0, .42).multiplyScalar(k); hA.add(hX); }
    turnBack.copy(hips.quaternion).invert(); hA.y -= hips.position.y; hA.applyQuaternion(turnBack); hD.applyQuaternion(turnBack); hF.set(b[7], b[8], b[9]).applyQuaternion(turnBack); [b[1], b[2], b[3]] = hA.toArray(); [b[4], b[5], b[6]] = hD.toArray(); [b[7], b[8], b[9]] = hF.toArray();
  }
  // Where the hand is, in the world.
  hand(i, out = new THREE.Vector3()) { this.p.updateMatrixWorld(true); return this.p.userData.arms[i].k.localToWorld(out.set(0, -.33, .03)); }
  get shown() { return this.p.visible; } set shown(v) { this.p.visible = v; }
  gone() { this.take(false); if (this.owned) this.p.removeFromParent(); }
}

export class Ball {
  constructor(scene, r, geometry) {
    this.r = r; this.scene = scene; this.mesh = new THREE.Mesh(geometry, gloss); this.mesh.castShadow = true; scene.add(this.mesh); this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.spin = new THREE.Vector3(); this.axis = new THREE.Vector3();
    // A streak behind it shows where it is going.
    const n = this.n = 14, g = this.g = new THREE.BufferGeometry(), ix = []; this.trail = Array.from({ length: n }, () => new THREE.Vector3()); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); const a = new Float32Array(n * 8); for (let i = 0; i < n; i++) for (const s of [0, 1]) a.set([1, .93, .7, .5 * (1 - i / (n - 1)) ** 1.6], (i * 2 + s) * 4); g.setAttribute('color', new THREE.BufferAttribute(a, 4)); for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix);
    this.streak = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); this.streak.frustumCulled = false; this.streak.renderOrder = 2; scene.add(this.streak); this.fresh = true;
  }
  put(x, y, z) { this.p.set(x, y, z); this.v.set(0, 0, 0); this.fresh = true; return this; }
  // Flight for a time that is given, from where it is to a point.
  lob(to, time, g) { this.v.set((to.x - this.p.x) / time, (to.y - this.p.y + g * time * time / 2) / time, (to.z - this.p.z) / time); }
  draw(camera, dt, on = true) {
    this.mesh.position.copy(this.p); this.mesh.scale.setScalar(Math.max(1, camera.position.distanceTo(this.p) * camera.fov / 50 * .0042 / this.r)); const s = this.v.length(); if (s > .1 && dt) { this.axis.set(this.v.z, 0, -this.v.x).normalize(); this.mesh.rotateOnWorldAxis(this.axis, Math.min(.6, s * dt / this.r * .35)); }
    if (this.fresh) { for (const t of this.trail) t.copy(this.p); this.fresh = false; } else if (dt) { this.trail.pop(); this.trail.unshift(this.p.clone()); }
    const P = this.g.attributes.position, d = new THREE.Vector3(), c = new THREE.Vector3(); this.streak.visible = on && s > 4; if (this.streak.visible) { for (let i = 0; i < this.n; i++) { const t = this.trail[i], q = this.trail[Math.min(this.n - 1, i + 1)], o = this.trail[Math.max(0, i - 1)]; d.subVectors(o, q); c.subVectors(camera.position, t).cross(d).normalize().multiplyScalar(this.r * .85 * (1 - i / this.n)); P.setXYZ(i * 2, t.x + c.x, t.y + c.y, t.z + c.z); P.setXYZ(i * 2 + 1, t.x - c.x, t.y - c.y, t.z - c.z); } P.needsUpdate = true; }
  }
  gone() { this.mesh.removeFromParent(); this.streak.removeFromParent(); this.g.dispose(); }
}

// Marks on the ground: a ring, or a filled spot with a ring.
export function mark(scene, color, r = .3, fill = .25) {
  const g = new THREE.Group(), m = o => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3 }); g.add(new THREE.Mesh(new THREE.RingGeometry(r * .82, r, 36).rotateX(-Math.PI / 2), m(.95))); if (fill) g.add(new THREE.Mesh(new THREE.CircleGeometry(r * .82, 30).rotateX(-Math.PI / 2), m(fill))); g.renderOrder = 2; g.visible = false; scene.add(g); return g;
}

// The panel over a game.
const $ = id => document.getElementById(id);
export const board = {
  open({ us, them, leave }) { $('spUs').querySelector('b').textContent = us; $('spThem').querySelector('b').textContent = them; $('spLeave').textContent = leave; for (const k of ['spPick', 'spMeter', 'spBalls']) $(k).hidden = true; $('spSay').textContent = $('spNote').textContent = ''; $('spBig').className = ''; $('spBalls').replaceChildren(); },
  score(us, them, on) { $('spUs').querySelector('strong').textContent = us; $('spThem').querySelector('strong').textContent = them; $('spUs').classList.toggle('on', on === 0); $('spThem').classList.toggle('on', on === 1); },
  note(t) { if ($('spNote').textContent !== t) $('spNote').textContent = t; }, say(t) { if ($('spSay').textContent !== t) $('spSay').textContent = t; },
  balls(list) { $('spBalls').hidden = !list; if (list) $('spBalls').replaceChildren(...list.map(b => { const i = document.createElement('li'); i.textContent = b; i.className = b === 'W' ? 'w' : b === 4 || b === 6 ? 'b' : ''; return i; })); },
  big(t, kind = '') { const e = $('spBig'); e.textContent = t; e.className = ''; void e.offsetWidth; e.className = `on ${kind}`; },
  // buttons: [text, run]. The first is the main one.
  pick(title, text, buttons) { const p = $('spPick'); p.hidden = !title; if (!title) return; p.querySelector('h2').textContent = title; p.querySelector('p').textContent = text; const row = p.querySelector('.row'); row.replaceChildren(...buttons.map(([t, run], i) => { const b = document.createElement('button'); b.className = i ? 'plain' : 'main'; b.textContent = t; b.onclick = () => { p.hidden = true; document.activeElement?.blur(); run(); }; return b; })); row.firstChild.focus({ preventScroll: true }); },
  meter(at, lo, hi) { const m = $('spMeter'); m.hidden = at == null; if (at == null) return; m.children[0].style.cssText = `left:${lo * 100}%;width:${(hi - lo) * 100}%`; m.children[1].style.left = `${at * 100}%`; },
  // The round buttons and the key hint.
  keys(act, second, hot) { const a = $('act'), s = $('second'); if (a.textContent !== act) a.textContent = act; if (s.textContent !== second) s.textContent = second; s.style.visibility = second ? '' : 'hidden'; a.classList.toggle('hot', !!hot); },
};
