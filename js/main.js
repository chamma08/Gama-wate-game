// Sets up the scene, the day and the camera, and runs the open world, the challenge and the wadiya.
import * as THREE from 'three';
import { air, lookDown, softSun } from './light.js';
import { buildTown, route, PLACES, WADIYA } from './town.js';
import { Vehicle, Walker, PARKED, resolve } from './vehicles.js';
import { tidy, savour, mouthfuls, tinted, clearer, clear, pose, settle, reach } from './models.js';
import { Traffic, STOPS } from './traffic.js';
import { Buses } from './bus.js';
import { setDown, park } from './parking.js';
import { Folk } from './folk.js';
import { Rides } from './rides.js';
import { shared, gloss, paint, paintTwoSided, Builder, M, shed, twin } from './builder.js';
import { setupInput, readInput, releaseAll, input, touching } from './input.js';
import { mouse, setupMouse, mouseTick } from './mouse.js';
import { Film, UNFILM, unfilm, onFilm } from './film.js';
import { fell, lean } from './lean.js';
import { SurfaceLoader, modest } from './surfaces.js';
import { heroes } from './hero.js';
import { wild } from './wild.js';
import { attend, apart, resting, eye as detail } from './lod.js';
import { Quality, Counter, LEVELS } from './quality.js';
import { grow } from './flora.js';
import { save, store, COSTS } from './save.js';
import { stats, count, begin, finish as ended, pace } from './stats.js';
import { startAudio, setMuted, pauseAudio, engineSound, ambience, sfx, hush, rainSound, trainSound } from './audio.js';
import { say, ready, lasts } from './voice.js';
import { music, setMusic } from './music.js';
import { tilt } from './tilt.js';
import { Pets } from './animals.js';
import { Flocks } from './birds.js';
import { HOMES, FLOCKS, RIDER, BULK } from './homes.js';
import { Bag, dine, lastsFor } from './bag.js';
import { ask, tell, hushed } from './talk.js';
import { openCarrom } from './carrom.js';
import { openOmi } from './omi.js';
import { openCricket, CricketGround } from './cricket.js';
import { openVolley, VolleyCourt } from './volley.js';
import { Story, LOOKS } from './story.js';
import { SAY, NAMES } from './script.js';
import { garland, tuk } from './machines.js';
import { Track } from './track.js';
import { openRace, PRIZE } from './race.js';
import { shown, readPage, setLang, changeLang, renamed, onLang } from './lang.js';
import { Boarding } from './doors.js';
import { Estate } from './estate.js';
import { Life, PRICE as PRICE_ } from './life.js';
import { Rain } from './weather.js';
import { Vitals } from './vitals.js';
import { eat } from './meals.js';
import { Meal, Pass, ROOM, thingFor } from './feeding.js';
import { Weather, shelter } from './sky.js';
import { Season } from './season.js';
import { Shops } from './shops.js';
import { Hospital } from './hospital.js';
import { indoors } from './clinic.js';
import { SEASON, NY } from './calendar.js';
import { CROWD } from './models.js';
import { Mirror, MIRROR } from './mirror.js';
import { choices, tip } from './looks.js';
import { Farm, FIELD } from './farm.js';
import { openFishing, PLACES_ } from './fishing.js';
import { Pals } from './pals.js';
import { Damage } from './damage.js';
import { Crash, Rescue } from './crash.js';
import { W as WORDS } from './phonetext.js';
import { Street } from './street.js';
import { Law, level } from './law.js';
import { Beat } from './beat.js';
import { inStation } from './station.js';
import { Bank } from './bank.js';
import { inBank, underBank, X as BANKX, Z as BANKZ } from './branch.js';
import { Papers } from './papers.js';
import { Respray } from './respray.js';
import { inWorkshop, near as nearPaint, X as PAINTX, Z as PAINTZ } from './workshop.js';
import { DropMe, drops, rating, stars } from './dropme.js';
import { Cab } from './cab.js';
import { Phone } from './phone.js';
import { W as PHONE } from './phonetext.js';
import { garage_ } from './mymap.js';
import { Pickpocket } from './pickpocket.js';
import { CellRoom } from './cell.js';
import { DogRide } from './dogride.js';
import { V } from './village-text.js';
import { T, XMAS, LIFE, LOOK, PALS, FISHING, STREET, SHOUTS, WADIYA_TALK, CARROM_TALK, OMI_TALK, CRICKET_TALK, VOLLEY_TALK, RACE_TALK, FOLK, WHEEL, REPLY, OFFER, BUS, PETS, SERVED, FOODS, LAW, rupees } from './text.js';
import { $, show, popup, speech, bubble, placeBubbles, chat, meal, hud, clearHud, navigator as drawNav, bigMap, titleNumbers, garage, teaMenu, results } from './ui.js';

const SHIFT = 180, OVERTIME = 20, DAY = 720; // seconds; DAY is a full 24 hours
const coarse = matchMedia('(pointer: coarse)').matches, calm = matchMedia('(prefers-reduced-motion: reduce)').matches, touch = coarse ? 'touch' : 'keys';
const ease = (k, dt) => 1 - Math.exp(-k * dt), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), turnTo = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: coarse, powerPreference: 'high-performance' }); } catch (e) { $('loadSay').textContent = T.no3d; count('no 3D'); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08; const film = new Film(renderer, { rich: !coarse }), simple = coarse || modest(renderer), surfaces = new SurfaceLoader(renderer, { phone: coarse }); if (lean) { film.to(0); surfaces.fail('light form'); } else if (coarse && save.gfx === 'low') film.to(0);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(56, 1, .25, 1100); scene.fog = new THREE.Fog('#bcd3da', 130, 470);

// The day, as colours at given hours (calibrated for UE5-style natural high-dynamic-range tropical sunlight & twilight).
const HOURS = [
  [0, '#050b1a', '#111d32', '#9fb9e5', 1.05, '#425d88', '#1e222a', 1.2, 1], [5, '#09122a', '#232e48', '#a5bde6', .14, '#4f658d', '#242730', 1.3, 1], [6.3, '#527cb5', '#f0c4a0', '#ffba7c', 2.7, '#a3b4d8', '#7d654d', .75, .22], [8, '#2f78be', '#bed8e2', '#ffecd0', 4.3, '#a9cbee', '#948360', .62, 0],
  [12, '#2f78be', '#c2dbe4', '#fff3e0', 4.7, '#a9cbee', '#948360', .62, 0], [15.5, '#2f78be', '#bed8e2', '#ffeccf', 4.4, '#a9cbee', '#948360', .62, 0], [17.3, '#4a72b4', '#f3c79c', '#ffae68', 4.1, '#a6b6dc', '#8f7258', .85, 0], [18.5, '#374a86', '#ee9a72', '#ff8448', 1.7, '#8d9cc4', '#5f5250', 1.15, .48], [19.4, '#131e44', '#4a4668', '#a3a8df', .65, '#5d6c9d', '#2d303c', 1.35, .95], [20.3, '#081128', '#1a2744', '#a2bce6', .85, '#475e8c', '#22262f', 1.22, 1], [24, '#050b1a', '#111d32', '#9fb9e5', 1.05, '#425d88', '#1e222a', 1.2, 1],
].map(([h, ...v]) => ({ h, v: v.map(x => typeof x === 'string' ? new THREE.Color(x) : x) }));
const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), lamp = new THREE.SpotLight('#fff0cf', 0, 52, .5, .75, 1.05), hut = new THREE.PointLight('#ffb35c', 0, 17, 1.6), R = coarse ? 34 : 16, WIDE = 90, MAPSIZE = coarse ? 1024 : 2048, wide = coarse ? null : new THREE.DirectionalLight('#000', 0);
softSun(!simple);
sun.castShadow = true; sun.shadow.mapSize.setScalar(MAPSIZE); sun.shadow.bias = -.00025; sun.shadow.normalBias = .025; Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 10, far: 240 }); hut.position.set(WADIYA.x, 2.5, WADIYA.z); scene.add(hemi, sun, sun.target, lamp, lamp.target, hut);
// The wide shadow map is drawn anew only now and then. What moves far away is too small for that to show.
if (wide) { sun.shadow.bias = 0; sun.shadow.normalBias = .035; const s = wide.shadow; wide.castShadow = true; s.autoUpdate = false; s.mapSize.setScalar(MAPSIZE); s.bias = 0; s.normalBias = .1; Object.assign(s.camera, { left: -WIDE, right: WIDE, top: WIDE, bottom: -WIDE, near: 10, far: 240 }); air.uSpan.value.set(R * 2, WIDE * 2); scene.add(wide, wide.target); }
// Headlights and the torch throw shadows too, on computers that can bear it.
if (!simple) { lamp.castShadow = true; lamp.shadow.autoUpdate = false; lamp.shadow.mapSize.setScalar(1024); lamp.shadow.bias = -.002; lamp.shadow.normalBias = .03; lamp.shadow.camera.near = .3; }
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: { top: { value: new THREE.Color() }, low: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 1, 0) }, t: shared.time, night: shared.night, cloud: { value: 0 }, bow: { value: 0 }, onFilm },
  vertexShader: 'varying vec3 d; void main(){ d=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 d; uniform vec3 top, low, glow, dir; uniform float t, night, cloud, bow; ${UNFILM}
    float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
    float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
    float f5(vec2 p){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*n(p); p=p*2.04+vec2(7.1,4.3); a*=.5; } return s; }
    // Henyey-Greenstein phase for realistic cloud silver-lining forward scattering
    float hg(float c, float g){ float g2=g*g; return (1.-g2)/(4.*3.14159*pow(max(.001,1.+g2-2.*g*c),1.5)); }
    void main(){
      vec3 v=normalize(d); float s=max(0.,dot(v,dir)); float h0=max(0.,v.y);
      // UE5 SkyAtmosphere Rayleigh zenith + Mie horizon scattering belt
      vec3 k=mix(low,top,pow(smoothstep(-.02,.70,v.y),.62));
      float horiz=exp(-h0*8.2);
      k=mix(k,low*1.06+glow*.20*(1.-night),horiz*.50);
      // Physically-shaped solar aureole + crisp HDR sun / moon disc
      float mie=pow(s,5.)*.18*(1.-night)+pow(s,36.)*.38*(1.-night*.65)+pow(s,220.)*.75*(1.-night*.5);
      float disc=smoothstep(mix(.99935,.99955,night),mix(.99972,.99982,night),s);
      k+=glow*(mie+disc*mix(3.2,1.9,night));
      if(v.y>.01){
        // High-altitude wispy cirrus veil
        vec2 cp=v.xz/(v.y+.24)*2.1+vec2(t*.0025,-t*.0012);
        float wisp=smoothstep(.56,.82,f5(cp*vec2(1.4,.6)+f5(cp*1.2)*.4))*smoothstep(.02,.24,v.y)*(1.-cloud*.5);
        k=mix(k,mix(low*.82+glow*.36,vec3(1.08),1.-night*.75),wisp*.22*(1.-night*.6));
        // Multi-tap shadow-marched volumetric tropical cumulus layer (Beer-Lambert + dual-lobe HG phase)
        vec2 p=v.xz/(v.y+.135)*1.20+vec2(t*.0042,t*.0008);
        p+=(f5(p*1.65)-.5)*.60;
        float c=f5(p), detail=n(p*7.2);
        float c1=f5(p+dir.xz*.07), c2=f5(p+dir.xz*.17), c3=f5(p+dir.xz*.30);
        float dens=c+(detail-.5)*.065;
        float a=smoothstep(.48-cloud*.35,.655-cloud*.2,dens)*smoothstep(.016,.19,v.y);
        float shadowTap=(c1*.45+c2*.35+c3*.20);
        float beer=exp(-max(0.,(shadowTap-.44)*4.2));
        float powder=1.-exp(-max(0.,(dens-.45)*6.5));
        float phase=mix(hg(s,.68),hg(s,-.25),.22);
        float lit=clamp(.32+beer*(.72+.45*powder)+(c-c2)*2.6,0.,1.35);
        float silver=min(1.6,phase*.38)*(1.-smoothstep(.44,.76,c))*(1.-night);
        vec3 baseShade=mix(low*.58+top*.20,low*.36,cloud*.52);
        vec3 sunSide=min(glow*.56+.54,vec3(1.25));
        vec3 cc=mix(baseShade,sunSide,clamp(lit,0.,1.))+glow*silver*.55;
        k=mix(k,mix(cc,low*.44,night),a*.95);
        // Multi-brightness twinkling night stars
        vec2 q=v.xz/(v.y+.34)*82.; float sh=h(floor(q));
        float star=step(.9952,sh)*smoothstep(.05,.32,v.y)*step(length(fract(q)-.5),.22);
        float twink=.62+.38*sin(t*(2.5+fract(sh*91.)*4.)+sh*62.8);
        vec3 starCol=mix(vec3(.80,.88,1.),vec3(1.,.93,.80),fract(sh*37.));
        k+=starCol*star*twink*night*(1.-a)*.9;
      }
      // A rainbow stands opposite the sun, with a fainter one outside it.
      if(bow>.01){ float r=degrees(acos(clamp(dot(v,normalize(vec3(-dir.x,-.12,-dir.z))),-1.,1.))), u=(r-39.)/4.2, w=(55.-r)/5.; vec3 one=clamp(1.5-abs(4.*vec3(u-.86,u-.55,u-.2)),0.,1.)*smoothstep(0.,.15,u)*smoothstep(1.15,.95,u), two=clamp(1.5-abs(4.*vec3(w-.86,w-.55,w-.2)),0.,1.)*smoothstep(0.,.15,w)*smoothstep(1.15,.95,w); k+=(one*.42+two*.1)*bow*smoothstep(-.02,.12,v.y); k*=1.+.06*bow*smoothstep(39.5,37.,r); }
      gl_FragColor=vec4(unfilm(k),1.);
      #include <colorspace_fragment>
    }`,
});
const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), skyMat); sky.frustumCulled = false; scene.add(sky);
const sunDir = new THREE.Vector3(), tmp = new THREE.Color(); let glows = [], dusk = 0;
const torching = () => !!bag?.lit && !!walker?.up.visible && (state === 'play' || state === 'talk' || state === 'bag');
function daylight(h) {
  const i = Math.max(1, HOURS.findIndex(k => k.h > h)), a = HOURS[i - 1], b = HOURS[i], f = (h - a.h) / (b.h - a.h), v = k => a.v[k].isColor ? tmp.copy(a.v[k]).lerp(b.v[k], f) : a.v[k] + (b.v[k] - a.v[k]) * f;
  const night = v(7), up = Math.sin((h - 6) / 12 * Math.PI), day = h > 5.3 && h < 18.9; if (day) sunDir.set(Math.cos((h - 6) / 12 * Math.PI) * .9, Math.max(.105, up * .95), .42).normalize(); else sunDir.set(-.45, .72, .5).normalize();
  const wet = story?.wet ?? 0, bolt = rain?.flash ?? 0, turn = Math.min(1, Math.abs(h - 18.9) / .3, Math.abs(h - 5.3) / .25), rise = turn * turn * (3 - 2 * turn);
  const U = skyMat.uniforms, C = weather.cloud, F = weather.mist; U.cloud.value = Math.max(C, wet); U.bow.value = weather.bow * (day ? 1 - night : 0); U.top.value.copy(v(0)); U.low.value.copy(v(1)); scene.fog.color.copy(v(1)); U.glow.value.copy(v(2)); sun.color.copy(v(2)); sun.intensity = v(3) * rise; hemi.color.copy(v(4)); hemi.groundColor.copy(v(5)); hemi.intensity = v(6) * (1.12 - .12 * rise); U.glow.value.multiplyScalar(.25 + .75 * rise); U.dir.value.copy(sunDir); shared.night.value = night;
  if (C > .01) { tmp.set('#a3aeb4').multiplyScalar(1 - night * .86); U.top.value.lerp(tmp, C * .62); U.low.value.lerp(tmp, C * .5); scene.fog.color.lerp(tmp, C * .5); U.glow.value.multiplyScalar(1 - C * .6); sun.intensity *= 1 - C * .62 * (1 - night * .7); }
  if (F > .01) { tmp.set('#d6dad8').multiplyScalar(1 - night * .84); U.top.value.lerp(tmp, F * .7); U.low.value.lerp(tmp, F * .8); scene.fog.color.lerp(tmp, F * .8); sun.intensity *= 1 - F * .45; }
  { const a = chunks ? 60 : 130, b = chunks ? 210 : 470; scene.fog.near = a * (1 - F * .93) * (1 - wet * .5); scene.fog.far = (b + (105 - b) * F) * (1 - wet * .3); if (town) { const W = town.water.material.uniforms; W.near.value = scene.fog.near; W.far.value = scene.fog.far; } }
  if (wet > .01) { tmp.set('#6d7883').multiplyScalar(1 - night * .8 + bolt * .8); U.top.value.lerp(tmp, wet * .92).multiplyScalar(1 - wet * .3); U.low.value.lerp(tmp, wet * .9); scene.fog.color.lerp(tmp, wet * .9); U.glow.value.multiplyScalar(1 - wet * .9); sun.intensity *= 1 - wet * (.82 - night * .4); hemi.intensity *= 1 - wet * (.3 - night * .3) - bolt * -1.6 * wet; }
  // What the ground outside throws back into rooms and under roofs.
  { const s = sun.intensity * Math.max(.12, sunDir.y), k = hemi.intensity, B = air.uBounce.value; B.set((sun.color.r * s + hemi.color.r * k) * .105, (sun.color.g * s + hemi.color.g * k) * .096, (sun.color.b * s + hemi.color.b * k) * .080); }
  if (!town) return; const W = town.water.material.uniforms; W.fog.value.copy(scene.fog.color); shared.sky.value.copy(U.low.value); shared.ground.value.copy(hemi.groundColor); shared.sun.value.copy(sun.color).multiplyScalar(day ? Math.min(1, sun.intensity / 3.2) : .12); shared.sunDir.value.copy(sunDir); if (film.on) unfilm(scene.fog.color); W.sky.value.copy(U.low.value).lerp(U.top.value, .45); W.sun.value.copy(sun.color); W.dir.value.copy(sunDir); W.lit.value = 1 - night * .86; town.setNight(night); hut.intensity = 5 + night * 12; dusk = Math.max(0, 1 - Math.abs(h - 18.1) / 1.5); lamp.intensity = torching() ? bag.power * 105 * Math.max(.2, night) : (night > .2 || wet > .5) && (me.vehicle && me.vehicle.kind !== 'cycle' || sport === 'race') ? Math.max(night, wet * .5) * (sport === 'race' ? 125 : 105) : 0;
  // Reflections come from the nearest of a few skies made while loading.
  let near = glows[0]; for (const g of glows) if (Math.abs(g.h - h) < Math.abs(near.h - h)) near = g; if (!coarse) near = mirrored(h, wet) ?? near; if (near && gloss.envMap !== near.map) { gloss.envMap = tinted.envMap = clearer.envMap = clear.envMap = paint.envMap = paintTwoSided.envMap = near.map; }
}
// On a computer the sky in the reflections is made again whenever the hour or the weather has changed enough: one side of it in a picture, then it is swapped in.
// All of one size: the size is part of every program, and another one would mean making them all again.
const MIRROR_SIZE = 128, mirrorSky = { state: '', at: 0, map: null, next: 0 };
function mirrored(h, wet) {
  const M = mirrorSky, C = weather.cloud, F = weather.mist, key = [Math.round(h * 5), Math.round(C * 5), Math.round(F * 5), Math.round(wet * 5)].join(), t = performance.now(); if (!M.maker || state === 'loading') return null;
  if (key !== M.state && t > M.next) { M.state = key; M.next = t + (simple ? 6000 : 1500); const f = onFilm.value, rt = renderer.getRenderTarget(); onFilm.value = 0; M.floor.material.color.copy(hemi.groundColor).multiplyScalar(.55 * Math.min(1, sun.intensity / 3.2 + .18)); const old = M.rt; M.rt = M.maker.fromScene(M.scene, 0, .1, 1000, { size: MIRROR_SIZE }); M.map = { map: M.rt.texture }; onFilm.value = f; renderer.setRenderTarget(rt); if (old) requestAnimationFrame(() => old.dispose()); }
  return M.map;
}
function makeReflections() { onFilm.value = 0; const p = new THREE.PMREMGenerator(renderer), s = new THREE.Scene(), ground = new THREE.Mesh(new THREE.CircleGeometry(800, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial()); ground.position.y = -6; s.add(new THREE.Mesh(sky.geometry, skyMat), ground); for (const h of [1, 5.8, 6.8, 10, 14, 17.2, 18.4, 21]) { daylight(h); ground.material.color.copy(hemi.groundColor).multiplyScalar(.55 * Math.min(1, sun.intensity / 3.2 + .18)); glows.push({ h, map: p.fromScene(s, 0, .1, 1000, { size: MIRROR_SIZE }).texture }); } if (coarse) p.dispose(); else Object.assign(mirrorSky, { maker: p, scene: s, floor: ground }); onFilm.value = film.on ? 1 : 0; }

const weather = new Weather();
let vitals, ground, court, track, town, traffic, people, pets, flocks, rides, arrow, puffs, fleet = [], walker, estate, life, rain;
const me = { vehicle: null, get body() { return this.vehicle ?? walker; }, get taxi() { return !!this.vehicle?.taxi && !story?.busy && (left != null || !!drop?.live); } };
let drop = null, cabs = null, phone = null; // the telephone, and DropMe for drivers and for passengers
let streets = null, beat = null, law = null, damage = null, crash = null, rescue = null; const vans = () => { const l = law ? law.vans.map(p => p.v) : []; if (streets?.amb) l.push(streets.amb.p.v); if (cabs?.v) l.push(cabs.v); if (streets?.pick?.bike) l.push(streets.pick.bike.v); return l; }, rough = () => mode === 'open' && left == null;
let papers = null, respray = null;
let story = null, farm = null, pals = null, season = null, shops = null, hospital = null, bank = null, bag = null, driven = null; const host = o => o.host ?? pals;
let state = 'loading', mode = 'open', now = 0, hour = 7.5, left = null, overtime = null, shake = 0, moved = 0, rode = false, ticked = 99, option = null, wantJump = false, goalKey = null, path = null, pathWait = 0, seat = null, table = null, tiredSaid = 0, saveWait = 5, skids = null, squeal = 0;
const hullList = [], world = { town: null, hulls(x, z, self) { hullList.length = 0; traffic.hulls(x, z, hullList); for (const v of law ? [...fleet, ...vans()] : fleet) if (v !== self && Math.abs(v.x - x) < 6 && Math.abs(v.z - z) < 6) { const s = Math.sin(v.h), c = Math.cos(v.h); for (const k of v.circles) hullList.push({ x: v.x + s * k, z: v.z + c * k, r: v.r, vx: v.npc || v.coasting ? v.vx : 0, vz: v.npc || v.coasting ? v.vz : 0, owner: 'parked', ref: v.npc ? null : v }); } for (const b of pets?.list ?? []) if (BULK[b.kind] && b !== self && Math.abs(b.x - x) < 6 && Math.abs(b.z - z) < 6) for (const [k, r] of BULK[b.kind]) hullList.push({ x: b.x + Math.sin(b.h) * k, z: b.z + Math.cos(b.h) * k, r, vx: 0, vz: 0, owner: 'parked' }); if (sport === 'race') table?.hulls(x, z, hullList); return hullList; } };

// The long programs for walls, ground, vehicles and people take the graphics card seconds to prepare. It starts on them here, on shapes nobody sees, while the village is still being built.
function early() {
  // It must be the same program as later: with reflections, and with as many lamps as there will be (the hut; hospital.js and shops.js on a computer; season.js). A wrong number costs time only.
  daylight(12); for (const m of [paint, paintTwoSided, gloss]) m.envMap = glows[0].map; const g = new THREE.Group(), had = renderer.getRenderTarget(), one = m => new Builder(0).box(0, 0, 0, .01, .01, .01, '#ffffff').mesh({ material: m });
  for (const m of [paint, paintTwoSided, gloss]) g.add(one(m)); for (const [m, how] of [[paint, 'many'], [paint, 'tinted'], [paintTwoSided, 'tinted'], [gloss, 'many'], [gloss, 'tinted']]) { const o = new THREE.InstancedMesh(one(m).geometry, twin(m, how), 1); if (how === 'tinted') o.setColorAt(0, new THREE.Color()); g.add(o); }
  { const o = one(gloss), n = o.geometry.attributes.position.count, s = new THREE.SkinnedMesh(o.geometry, twin(gloss, 'skin')), b = new THREE.Bone(); o.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(n * 4), 4)); o.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(n * 4).map((_, i) => i % 4 ? 0 : 255), 4, true)); s.add(b); s.bind(new THREE.Skeleton([b])); g.add(s); }
  g.traverse(o => { o.receiveShadow = true; }); for (let i = (coarse ? 0 : 2) + (SEASON ? 1 : 0); i > 0; i--) g.add(new THREE.PointLight('#fff', 0)); scene.add(g); renderer.setRenderTarget(film.on ? film.scene : null); try { renderer.compile(scene, camera); } catch { /* prepared later, as before */ } renderer.setRenderTarget(had); scene.remove(g);
}

function makeArrow() {
  const s = new THREE.Shape([[0, 1], [.7, .1], [.26, .24], [.2, -.75], [-.2, -.75], [-.26, .24], [-.7, .1]].map(p => new THREE.Vector2(...p))), m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .14, bevelEnabled: true, bevelSize: .04, bevelThickness: .04, bevelSegments: 2 }).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#f7b925', depthTest: false, transparent: true, opacity: .92, fog: false, toneMapped: false }));
  m.renderOrder = 9; m.visible = false; m.scale.setScalar(.5); scene.add(m); return m;
}
class Puffs { // dust and smoke
  constructor() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), f = g.createRadialGradient(32, 32, 2, 32, 32, 31); f.addColorStop(0, 'rgba(255,255,255,.55)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(0, 0, 64, 64);
    const map = new THREE.CanvasTexture(c); this.list = Array.from({ length: 40 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); s.visible = false; scene.add(s); return { s, life: 0 }; }); this.next = 0;
  }
  burst(x, y, z, n, color, size = .7, life = .9) { for (let i = 0; i < n; i++) { const p = this.list[this.next = (this.next + 1) % 40], a = Math.random() * 6.283, v = .5 + Math.random(); Object.assign(p, { vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: .5 + Math.random() * .6, life, all: life, size: size * (.7 + Math.random() * .6) }); p.s.position.set(x, y, z); p.s.material.color.set(color); p.s.visible = true; } }
  update(dt) { for (const p of this.list) { if (p.life <= 0) continue; p.life -= dt; p.s.visible = p.life > 0; p.s.position.x += p.vx * dt; p.s.position.y += p.vy * dt; p.s.position.z += p.vz * dt; const k = Math.max(0, p.life / p.all); p.s.scale.setScalar(p.size * (2 - k)); p.s.material.opacity = k * .7 * (1 - shared.night.value * .7); } }
}

class Skids { // black marks the tyres leave, the oldest replaced first
  constructor() {
    const n = this.n = 420, g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 12); this.a = new Float32Array(n * 4); const ix = []; for (let i = 0; i < n; i++) ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.a, 1)); g.setIndex(ix);
    const m = new THREE.MeshBasicMaterial({ color: '#0b0a0a', transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float a; varying float vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvA = a;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vA;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vA;'); };
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; scene.add(this.mesh); this.next = 0; this.last = [];
  }
  clear() { this.a.fill(0); this.mesh.geometry.attributes.a.needsUpdate = true; this.last = []; }
  track(v) {
    const s = Math.sin(v.h), c = Math.cos(v.h), back = Math.min(...v.circles), w = v.kind === 'bus' ? .14 : .085, wheels = v.kind === 'bike' ? [0] : [v.r * .78, -v.r * .78]; if (v.skid < .2) { this.last = []; return; }
    wheels.forEach((o, k) => {
      const x = v.x + s * back + c * o, z = v.z + c * back - s * o, l = this.last[k]; if (!l) { this.last[k] = { x, z, a: 0 }; return; } const dx = x - l.x, dz = z - l.z, d = Math.hypot(dx, dz); if (d < .22) return; if (d > 2.5) { this.last[k] = null; return; }
      const nx = dz / d * w, nz = -dx / d * w, y = v.y + .012, i = this.next, a = v.skid * .62, L = l.e ?? [l.x - nx, l.z - nz, l.x + nx, l.z + nz], E = [x - nx, z - nz, x + nx, z + nz]; this.next = (i + 1) % this.n;
      this.p.set([L[0], y, L[1], L[2], y, L[3], E[2], y, E[3], E[0], y, E[1]], i * 12); this.a.set([l.a, l.a, a, a], i * 4); this.last[k] = { x, z, a, e: E }; const G = this.mesh.geometry.attributes; G.position.needsUpdate = G.a.needsUpdate = true;
    });
  }
}

const cushion = () => 1 - .2 * save.up.seats, wallet = n => { save.bank += n; };
const hooks = {
  hit(power, what, i) { buses.job?.bump(power); const mine = Math.abs(me.vehicle.speed); if (rough()) { const v = me.vehicle, m = damage.hit(v, power, i.nx, i.nz); if (power > 6) sfx.wreck(Math.min(1, power / 16)); if (m?.harm >= 100) { if (story.busy) m.harm = 92; else if (!m.told) { m.told = true; popup(LAW.broken); } } if (what?.lane) { damage.hit(what, power, -i.nx, -i.nz); setTimeout(() => { if (state === 'play' && power > 2.8 && !law.stars) streets.getsOut(what, power, mine > 1.2 || !(what.v > 2)); }, 700); } if (what?.lane && law.stars && Math.random() < .3) law.karma(-1, true); } if (left == null && power > 3.4) life.hurt(Math.min(34, (power - 2.4) * 2.1) * (['bike', 'cycle'].includes(me.vehicle.kind) ? 1.7 : 1)); sfx.crash(); shake = Math.min(.26, power * .018); const v = me.vehicle; puffs.burst(v.x + Math.sin(v.h) * 1.2, .5, v.z + Math.cos(v.h) * 1.2, 5, '#cfc4ae'); rides.crash(power, cushion()); if (what?.lane) { what.hush = 0; traffic.shout(what, 'crash', street); } if (what?.head) { sfx.moo(); traffic.scare(v.x, v.z, 5); } else if (what?.lane) { what.stun = 1.2; sfx.traffic(what.kind, 1, true, what.id); } if (rough() && state === 'play') crash.impact(v, power, what, i); },
  bump() { sfx.bump(); shake = .07; puffs.burst(me.vehicle.x, .15, me.vehicle.z, 3, '#b7a180'); rides.pothole(cushion()); },
};

const remark = () => story.wet > .35 && Math.random() < .6 ? 'rain' : SEASON && Math.random() < .45 ? SEASON : 'greet';

// People in the street speak in bubbles over their heads, and only when close enough to hear.
const line = {}, anyOf = why => { const l = SHOUTS[why]; line[why] = ((line[why] ?? Math.floor(Math.random() * l.length)) + 1) % l.length; return l[line[why]]; }, calm3 = ['greet', 'rain', 'xmas', 'newyear', 'wave', 'driver', 'horn', 'hail'];
function voice(who, why, at, high) { const p = at(), d = Math.hypot(p.x - me.body.x, p.z - me.body.z); if (d > 38) return; const text = anyOf(why); bubble(who, text, at, now, !calm3.includes(why)); say(text, speaker(who, high), Math.max(0, 1 - d / 40), !calm3.includes(why)); }
const speaker = (who, female) => { who.pitch ??= .97 + Math.random() * .06; return { key: who, female: !!female, pitch: who.pitch }; };
const overCar = v => { const p = new THREE.Vector3(); return () => p.set(v.x, ({ bus: 3.1, lorry: 3.05, car: 1.75, van: 2.25 })[v.kind] ?? 2.05, v.z); }, overHead = c => { const p = new THREE.Vector3(); return () => p.set(c.p.position.x, c.p.position.y + 1.95, c.p.position.z); };
// Somebody with a body of their own says something. The police have their own voice.
const speak = (b, female, t, at, loud) => { const p = at?.(), d = p ? Math.hypot(p.x - me.body.x, p.z - me.body.z) : 0; if (d > 40) return; if (at) bubble(b, t, at, now, loud); say(t, b.role === 'police' ? 'police' : speaker(b, female), Math.max(0, 1 - d / 42), loud); };
const street = { traffic: (...a) => sfx.traffic(...a), door: () => sfx.door(), shout: (v, why) => voice(v, why, overCar(v)) }, folk = (c, why) => voice(c, why === 'greet' ? save.law.k <= -25 && Math.random() < .6 ? 'wary' : save.law.k >= 60 && Math.random() < .35 ? 'star' : remark() : why, overHead(c), !!c.p.userData.look.female);
const seen = new THREE.Vector3(), project = p => { const d = seen.copy(p).distanceTo(camera.position); if (d > 48) return null; seen.project(camera); if (seen.z > 1 || Math.abs(seen.x) > 1.05 || seen.y > 1.3 || seen.y < -1) return null; const k = Math.max(.72, Math.min(1, 1.12 - d / 60)); return [(seen.x + 1) / 2 * innerWidth, Math.max(state === 'bank' ? 64 : innerWidth < 700 && $('hint').textContent ? 340 : 150, (1 - seen.y) / 2 * innerHeight), k]; };

// What the action button would do right now.
function findOption() {
  if (hop || chore) return null; { const o = story?.offer, p = o?.live ?? o; if (o && !me.vehicle && !rides.current && Math.hypot(p.x - walker.x, p.z - walker.z) < o.r) return { text: o.text, run: o.run }; }
  { const o = respray?.option(); if (o) return o; }
  { const o = !me.vehicle && kaluwa?.option(walker); if (o) return o; }
  if (story?.hold_) return null; if (me.vehicle) return mode === 'open' && !rides.hold && Math.abs(me.vehicle.speed) < 2.5 ? { text: T.exit, run: () => buses.leaveBus(getOut) || getOut() } : null;
  { const o = cabs?.option(walker); if (o) return o; }
  const w = walker, d = (o, r) => Math.hypot(o.x - w.x, o.z - w.z) - r, friend = r => { const a = mode === 'open' && !story.busy ? pals.near(w, r) : null; return a && { text: PALS.talk(NAMES[a.key]), run: () => meet('pal', a) }; }; let best = friend(1.8), score = 0; if (best) return best;
  if (rough() && !story.busy) { const s = streets.option(w, a => meet('pal', a)); if (s) return s; const o = law.near(w); if (o) return { text: LAW.station, run: () => meet('pal', o) }; }
  const spots = own => { for (const s of town.spots) { if (!T[s.kind] !== own || s.hide?.()) continue; const k = d(s, s.r); if (k < score) { score = k; best = { text: s.label ? s.label() : own ? life.label(s) : T[s.kind], run: () => useSpot(s) }; } } }; spots(false); if (best) return best; score = 1.9;
  for (const v of fleet) if (!v.npc) for (const c of v.circles) { const k = Math.hypot(v.x + Math.sin(v.h) * c - w.x, v.z + Math.cos(v.h) * c - w.z) - v.r; if (k < score) { score = k; best = v.fell ? { text: LAW.right, run: () => crash.right(v) } : damage.dead(v) ? { text: LAW.mend(rupees(fixPrice(v))), run: () => mendHere(v) } : life.free(v) || law.hot.has(v) ? { text: T.enter[v.kind], run: () => getIn(v) } : story.busy ? null : { text: (law.trusted(v) ? LAW.lend : LAW.steal)(T.vehicle[v.kind]), run: () => { law.taking(v); badges(); getIn(v); } }; } } if (best) return best; score = 0; spots(true); if (best) return best; score = 2.3;
  { const o = friend(); if (o) return o; }
  if (law.stars) return null; // nobody stops to chat now
  for (const c of town.crowd) { if (c.state === 'act') continue; const k = Math.hypot(c.p.position.x - w.x, c.p.position.z - w.z); if (k < score) { score = k; best = { text: T.talk, run: () => meet('folk', c) }; } }
  { const pet = pets.nearest(w, Math.min(2.3, score)); if (pet) { score = 0; best = { text: PETS[pet.kind].near(shown(pet.name ?? PETS[pet.kind].names[0])), run: () => meet(pet.kind, pet) }; } else for (const c of traffic.cows) { const k = Math.hypot(c.x - w.x, c.z - w.z) - .5; if (k < score && !(c.scared > 0)) { score = k; best = { text: PETS.cow.near(PETS.cow.names[0]), run: () => meet('cow', c) }; } } } if (best) return best;
  const v = traffic.stopped(w); return v?.kind === 'bus' ? buses.open() && !buses.job ? { text: BUS.getIn, run: () => buses.ride(v) } : null : v ? { text: T.driver, run: () => meet('wheel', v) } : null;
}
const fixPrice = v => Math.max(50, Math.round(damage.of(v) * .7) * 10); function mendHere(v) { const n = fixPrice(v); if (save.bank < n) return popup(T.poor); save.bank -= n; store(); sfx.pay(); sfx.clack(900); damage.mend(v); puffs.burst(v.x, .8, v.z, 6, '#d9dad8', .8, 1); popup(LAW.mended); }
// Face to face with a person or an animal: a list of things to say or do, and what comes of it.
let kaluwa = null; // the dog as a passenger
let chatting = null; const lap = new THREE.Vector3(), cab = new THREE.Vector3(), GAP = { pal: 1.3, folk: 1.35, dog: .82, goat: .92, cow: 1.45, cat: .7, monkey: .85, buffalo: 1.62, elephant: 2.8 }, PRICE = { biscuit: 20, fish: 30, fruit: 20, cane: 60 }, FEED = ['biscuit', 'fish', 'fruit', 'cane', 'grass', 'leaves'], SMALL = ['dog', 'goat', 'cat', 'monkey'], cry = (k, idle) => k === 'dog' ? sfx.bark(true) : k === 'goat' ? sfx.goat() : k === 'cow' ? sfx.moo() : sfx.animal(k, 1, idle);
const grown = c => c.p.scale.x >= .9, head2 = new THREE.Vector3(), spotOf = o => o.p ? o.p.position : o, menuOf = c => { const R = REPLY, { kind, o, done } = c, off = k => done.has(k); if (kind === 'pal') return host(o).menu(o); return kind === 'folk' ? [...['how', 'tea', 'see', 'joke', 'gift'], ...(grown(o) && rough() && !story.busy ? ['rob'] : []), 'bye'].map(k => [k, R[k], off(k)]) : kind === 'wheel' ? [['where', R.where, off('where')], ['lift', R.lift, off('lift')], ...(rough() && !story.busy && o.kind !== 'bus' && !o.cabin ? [['out', R.out]] : []), ['bye', R.go]] : [['pet', R.pet, !!feast], ...{ dog: [['biscuit', R.biscuit, !!feast], o.mode === 'follow' ? ['stay', R.stay] : ['call', R.call]], goat: [['leaves', R.leaves, !!feast]], cow: [['grass', R.grass, !!feast], ['shoo', R.shoo]], cat: [['fish', R.fish, !!feast], o.mode === 'follow' ? ['stay', R.stay] : ['call', R.call]], buffalo: [['grass', R.grass, !!feast]], monkey: [['fruit', R.fruit, !!feast]], elephant: [['cane', R.cane, !!feast], ['bow', R.bow, !!feast]] }[kind], ['bye', R.bye]]; };
let feast = null, passes = []; const stopMeal = () => { feast?.stop(); feast = null; for (const p of passes) p.stop(); passes = []; };
// Food for an animal: the player gets it out, holds it, and the animal eats it from the hand.
function serve(c, food) {
  const { kind, o } = c, w = walker, B = o.b ?? o, P = PETS[kind], right = (camera.position.x - w.x) * -Math.cos(w.h) + (camera.position.z - w.z) * Math.sin(w.h) > 0; stopMeal(); c.gap = ROOM[kind]; c.step = c.t + 1.2; if (kind === 'elephant') B.glad = 0; tell(OFFER[food]);
  feast = new Meal({ scene, walker: w, beast: B, at: o, food, low: SMALL.includes(kind), arm: right ? 0 : 1, wild: town.surface(w.x, w.z) === 2, ground: (x, z) => town.height(x, z), crumbs: (x, y, z, hue, n) => puffs.burst(x, y, z, n, hue, .09, .5), sound: n => sfx[n](), bite: n => { if (n === 1) { tell(P[food](shown(o.name))); if (kind !== 'elephant') B.glad = 7; } } });
}
// Something goes from the player to somebody, or back: money, a present, goods over the counter.
function handOver(o, thing, back = false, arm = 0, wait = 0) { const you = walker.up, they = o.p; passes.push(back ? new Pass(scene, thing, they, you, 1 - arm, wait) : new Pass(scene, thing, you, they, arm, wait)); }
const PAID = ['compost', 'paper'], goods = (o, k) => { const id = k.replace(/^(buy:|bag:|now:|keep:|more:|\+)/, ''); if (o.host === bank) { const g = bank.thing(k); return g && handOver(o, g[0], g[1]); } if (o.host === law || o.host === streets || id === 'amends') return handOver(o, k === 'purse' ? 'parcel' : 'note500'); if (!o.host) return handOver(o, thingFor(id)); if (!o.front) return handOver(o, 'present', true); if (id === 'donate') return handOver(o, 'note500'); if (id === 'sell') { handOver(o, 'veg'); return handOver(o, 'note100', true, 1, .5); } if (id === 'parcel') return handOver(o, 'parcel', true); handOver(o, 'note100', false, 1); handOver(o, PAID.includes(id) ? id : thingFor(id), true, 0, .45); };
function meet(kind, o) {
  state = 'talk'; stopMeal(); releaseAll(); show('talk'); $('talk').scrollTop = 0; engineSound(0, 0, 0); walker.vx = walker.vz = walker.speed = 0; const c = chatting = { kind, o, done: new Set(), t: 0, act: '', until: 0, side: 0, set: 0 };
  if (kind === 'pal') { ask(host(o).title(o.key), menuOf(c), answer); host(o).greet(o); } else if (kind === 'folk') { o.id ??= town.crowd.indexOf(o); c.set = FOLK[o.id % 2]; const again = o.met2; o.met2 = true; o.talk = 0; ready(Object.values(c.set), o.p.userData.look.female ? 'f' : 'm'); ask(REPLY.man, menuOf(c), answer); voiceOf(again ? 'again' : 'hello'); }
  else if (kind === 'wheel') { c.set = WHEEL; o.rage = 0; ready(Object.values(WHEEL)); ask(REPLY.driver, menuOf(c), answer); voiceOf('hello');
    // Stand beside the driver's seat, unless in front of the vehicle or behind it.
    o.man.getWorldPosition(cab); const sn = o.fx, cs = o.fz, out = (walker.x - o.x) * cs - (walker.z - o.z) * sn, on = (cab.x - o.x) * sn + (cab.z - o.z) * cs, r = Math.sign(out) * clamp(Math.abs(out), o.r + .45, o.r + .9); c.goal = Math.abs(out) > o.r * .8 ? { x: o.x + sn * on + cs * r, z: o.z + cs * on - sn * r } : { x: walker.x, z: walker.z }; }
  else { const P = PETS[kind]; o.name ??= P.names[0]; ask(o.name, menuOf(c), answer); tell(P.hello(shown(o.name))); if (kind !== 'cow') cry(kind, true); }
}
function voiceOf(k) { const { kind, o, set } = chatting, t = set[k], long = Math.max(1.6, lasts(t)); tell(t); if (kind === 'folk') { o.says = now + long; say(t, speaker(o, o.p.userData.look.female), 1); } else { o.chat = long + .6; say(t, speaker(o), 1); } }
function answer(k) {
  const c = chatting; if (!c || c.leaving) return; const { kind, o } = c;
  if (kind === 'pal') { const r = host(o).answer(o, k); if (chatting !== c) return; if (r === 'give') { c.act = 'give'; c.until = c.t + 2.2; goods(o, k); } if (r === 'bye') { c.leaving = true; c.end = c.t + 1.3; } else ask($('askName').textContent, menuOf(c), answer); if (r === 'bye' || r === 'wait') for (const b of $('answers').children) b.disabled = true; return; }
  if (k === 'rob') { part(); return streets.rob(o); } if (k === 'out') { part(); const v = law.jack(o); badges(); return setTimeout(() => { if (state === 'play' && !me.vehicle && !hop && fleet.includes(v)) getIn(v); }, 650); }
  if (kind === 'folk' || kind === 'wheel') {
    if (k === 'gift') law.karma(1); if (k === 'gift') { if (save.bank < 50) return popup(T.poor); save.bank -= 50; store(); sfx.pay(); c.act = 'give'; c.until = c.t + 2.2; handOver(o, 'note50'); } if (k !== 'bye') c.done.add(k); voiceOf(k); if (k === 'tea' || k === 'see') { goalKey = k === 'tea' ? 'wadiya' : c.set.place; path = null; pathWait = 0; popup(REPLY.marked); }
  } else {
    const P = PETS[kind], p = spotOf(o), B = o.b ?? o; if (PRICE[k]) { if (save.bank < PRICE[k]) return popup(T.poor); save.bank -= PRICE[k]; store(); } if (FEED.includes(k)) { serve(c, k); ask($('askName').textContent, menuOf(c), answer); return; } stopMeal(); c.gap = null; c.step = c.t + 1; tell(P[k](shown(o.name)));
    if (k === 'pet') { c.act = 'pet'; c.until = c.t + 3.4; B.glad = kind === 'elephant' ? 0 : 5; if (kind === 'dog') setTimeout(() => sfx.bark(true), 700); else kind === 'cat' ? sfx.animal('purr') : cry(kind, true); B.crown(lap); puffs.burst(lap.x, lap.y + .12, lap.z, 4, '#ff9db0', .16, 1.1); }
    if (k === 'bow') { B.glad = 3.4; sfx.animal('elephant'); } if (k === 'call') { o.mode = 'follow'; B.glad = 4; cry(kind); } if (k === 'stay') o.mode = 'stay'; if (k === 'shoo') { o.hold = 0; o.away = 60; o.scared = 0; sfx.moo(); }
  }
  if (k === 'bye' || k === 'shoo') { c.leaving = true; c.end = c.t + (kind === 'folk' || kind === 'wheel' ? Math.max(1.1, lasts(c.set.bye) * .8) : k === 'shoo' ? 1.2 : .5); for (const b of $('answers').children) b.disabled = true; } else ask($('askName').textContent, menuOf(c), answer);
}
const endTalk = () => part();
function part() { const c = chatting; if (!c) return; stopMeal(); if ((c.kind === 'dog' || c.kind === 'cat') && c.o.mode === 'home') c.o.busy = 0; if (c.kind === 'pal') host(c.o).gone(); chatting = null; hushed(); glide.t = 0; glide.p.copy(camera.position); glide.q.copy(camera.quaternion); document.activeElement?.blur(); state = 'play'; show('play'); walker.kind = ''; walker.mix = 0; }
function conversing(dt) {
  const c = chatting, { kind, o } = c, w = walker, p = kind === 'wheel' ? o.man.getWorldPosition(cab) : spotOf(o); c.t += dt; if (c.leaving && c.t > c.end) return part(); if (PETS[kind] && kind !== 'cow') o.busy = .5; if (kind === 'cow' && !c.leaving) { o.hold = .5; o.meet = true; } if (kind === 'wheel') { o.stun = Math.max(o.stun, .6); o.hush = 2; o.honk = 3; } if (kind === 'folk') o.said = now + 4;
  // Step to a natural distance and turn to them.
  const to = c.goal, dx = (to ?? p).x - w.x, dz = (to ?? p).z - w.z, d = Math.hypot(dx, dz) || 1, off = d - (to ? 0 : c.gap ?? o.gap ?? GAP[kind]), pace = to ? 2.4 : 1.5, move = Math.sign(off) * Math.min(Math.abs(off), dt * pace), going = Math.abs(off) > .06 && c.t < (to ? 3.6 : Math.max(1.6, c.step ?? 0)) && !c.leaving; if (going) { w.x += dx / d * move; w.z += dz / d * move; w.vx = w.vz = 0; resolve(w, w.circles, w.r, world, w); w.phase += dt * pace * 3.3; } w.h += turnTo(w.h, going && to ? Math.atan2(dx, dz) : Math.atan2(p.x - w.x, p.z - w.z)) * ease(8, dt); w.idle += dt; w.y += (town.height(w.x, w.z) - w.y) * ease(16, dt); w.up.position.set(w.x, w.y, w.z); w.up.rotation.set(0, w.h, 0, 'YXZ'); w.up.visible = true;
  const act = c.until > c.t ? c.act : '', low = SMALL.includes(kind), pose1 = going ? 'walk' : (low && c.t > .5 || feast?.crouched()) && !c.leaving ? 'crouch' : 'idle'; pose(w.up, pose1, going ? w.phase : w.idle, -.3);
  if (feast && !going && !c.leaving) { const l = feast.lean(); if (l) { w.up.userData.hips.rotation.x += l; for (const g of w.up.userData.legs) g.a.rotation.x -= l; } if (!feast.tick(dt)) { stopMeal(); c.step = c.t + 1; c.gap = null; ask($('askName').textContent, menuOf(c), answer); } }
  if (act && act !== 'give') { w.up.updateMatrixWorld(true); const B = o.b ?? o, k = Math.min(1, (c.until - c.t) * 3, 1.2), hips = w.up.userData.hips; { const s = Math.sin(c.t * 5) * .06 - .02; B.crown(lap); lap.y += .035; lap.x += Math.sin(w.h) * s; lap.z += Math.cos(w.h) * s; hips.worldToLocal(lap); } if (k > .2) reach(w.up, 0, lap, .33); }
  settle(w.up, ease(pose1 === 'crouch' ? 7 : 9, dt)); shelter(w.up, story.wet > .3 && !act && !low && !roofed(w) && !feast, 1); bag?.hold(w.up, !act && !low && !feast, w.h, w.h, dt);
}
// After a conversation the camera glides back to where it was.
const glide = { t: 9, p: new THREE.Vector3(), q: new THREE.Quaternion() };
function easeBack(dt) { if (glide.t > .7) return; glide.t += dt; const k = Math.min(1, glide.t / .7), e = k * k * (3 - 2 * k); camera.position.lerpVectors(glide.p, camera.position.clone(), e); camera.quaternion.slerpQuaternions(glide.q, camera.quaternion.clone(), e); }

// Getting in: walk to the driver's door, open it, sit down and pull it shut. Where there is no room for that, a short climb instead.
let hop = null, chore = null; const seatAt = new THREE.Vector3();
const seatOf = v => { v.group.updateWorldMatrix(true, true); if (v.hidden) seatAt.set(v.x, v.y + .75, v.z); else { v.driver.getWorldPosition(seatAt); } return seatAt; };
const probe = { h: 0 }, roomAt = (x, z) => { Object.assign(probe, { x, z, vx: 0, vz: 0 }); resolve(probe, [0], .3, world, walker); return Math.hypot(probe.x - x, probe.z - z) < .14; };
const doorSound = n => sfx[n]?.();
function board(dt) {
  const { go, v, out } = hop, busy = Math.hypot(input.x, input.y) > .5; if (!busy) hop.loose = true;
  if (!out && !hop.there) { if (hop.loose && busy) { hop = null; return; } hop.there = go.approach(dt, world); if (go.foot) sfx.step(); go.foot = false; if (hop.there) { walker.vx = walker.vz = walker.speed = 0; } return; }
  walker.idle += dt; if (!go.update(dt, doorSound)) return; if (out) { hop = null; walker.kind = ''; walker.mix = 0; walker.up.position.set(walker.x, walker.y, walker.z); } else takeSeat(v, true);
}
function getIn(v) {
  v.vx = v.vz = v.speed = 0; const go = new Boarding(v, walker, roomAt, false); if (go.ok) { hop = { v, out: false, go }; return; }
  const p = seatOf(v), c = Math.cos(v.h), s = Math.sin(v.h), side = (walker.x - v.x) * c - (walker.z - v.z) * s > 0 ? 1 : -1, r = v.r + .42, on = (p.x - v.x) * s + (p.z - v.z) * c;
  hop = { v, t: 0, out: false, x: v.x + s * on + c * r * side, z: v.z + c * on - s * r * side };
}
function takeSeat(v, quiet) { if (tilt.on) tilt.level(); else if (tilt.can && !save.tiltTold && !quiet) { save.tiltTold = true; store(); popup(T.tiltTip); } slideCamera(() => { me.vehicle = v; }); rode = true; walker.board(v); if (!quiet) sfx.door(); cam.off = turnTo(v.h, cam.yaw); cam.head = v.h; pathWait = 0; hop = null; }
function climb(dt) {
  if (hop.go) return board(dt);
  const h = hop, v = h.v, w = walker; h.t += dt;
  if (!h.at) { // still walking there
    const dx = h.x - w.x, dz = h.z - w.z, d = Math.hypot(dx, dz); if (!h.out && d > .3 && h.t < 1.5) { const run = d > 1.6; if (w.update(dt, dx / d * Math.min(1, d * 1.6), dz / d * Math.min(1, d * 1.6), run, false, world)) sfx.step(); return; }
    h.at = w.up.position.clone(); h.turn = w.h; h.t = 0; w.vx = w.vz = w.speed = 0; if (!h.out) sfx.door();
  }
  const all = h.out ? .42 : .46, k = Math.min(1, h.t / all), e = h.out ? 1 - k : k, q = e * e * (3 - 2 * e), p = seatOf(v), up = w.up; up.visible = true;
  up.position.set(h.at.x + (p.x - h.at.x) * q, h.at.y + (p.y - (v.hidden ? .75 : 0) - h.at.y) * q + Math.sin(q * Math.PI) * .16, h.at.z + (p.z - h.at.z) * q); up.rotation.set(0, h.turn + turnTo(h.turn, v.h) * Math.min(1, q * 1.5), 0, 'YXZ');
  pose(up, q > .3 ? v.hidden ? 'car' : v.pose : 'idle', w.idle); settle(up, ease(15, dt)); if (v.hidden && q > .72) up.visible = false; w.kind = 'climb';
  if (k >= 1) { if (h.out) { hop = null; up.visible = true; up.position.set(w.x, w.y, w.z); } else takeSeat(v); }
}
// The camera glides from what it was following to what it follows next.
function slideCamera(change) { const a = me.body, x = a.x, y = a.y, z = a.z; change(); const b = me.body; cam.sx += x - b.x; cam.sy += y - b.y; cam.sz += z - b.z; }
function getOut() { const v = me.vehicle; if (rides.current || rides.hold) return popup(T.busy); const go = new Boarding(v, walker, roomAt, true); if (!go.ok && !walker.leave(v, world)) return popup(T.noRoom); v.vx = v.vz = v.speed = 0; v.steer = v.yaw = v.skid = 0; if (go.ok) { slideCamera(() => { walker.down.removeFromParent(); me.vehicle = null; walker.reset(go.stand.x, go.stand.z, v.h); walker.y = town.height(walker.x, walker.z); }); cam.yaw = cam.head + cam.off; pathWait = 0; hop = { v, t: 0, out: true, go }; return climb(0); } slideCamera(() => { me.vehicle = null; }); sfx.door(); pathWait = 0; hop = { v, t: 0, out: true, x: walker.x, z: walker.z }; climb(0); }
function action() { if (state === 'sport') return table.press('a'); if (state === 'play') { if (streets?.fight.hot && rough() && !me.vehicle) return kick(); findOption()?.run(); } }
function second() { if (state === 'sport') return table.press('b'); if (state !== 'play') return; if (hop) return; if (!me.vehicle) { { const s = Math.sin(cam.yaw), c = Math.cos(cam.yaw); if (streets?.block(s * input.y - c * input.x, c * input.y + s * input.x)) return; } wantJump = true; return; } sfx.horn(me.vehicle.kind, fleet.indexOf(me.vehicle) + 1); if (traffic.horn(me.body, 13 + 5 * save.up.horn)) setTimeout(sfx.moo, 260); const c = town.crowd.find(c => !(c.said > now) && Math.hypot(c.p.position.x - me.body.x, c.p.position.z - me.body.z) < 14); if (c) { c.said = now + 12; c.talk = 2.4; folk(c, 'wave'); } }

function third() { if (state === 'play' && kaluwa?.call()) return;
  if (state === 'play' && !hop && !chore && rough() && !me.vehicle) streets.punch(); }
function kick() { if (state === 'play' && !hop && !chore && rough() && !me.vehicle) streets.kick(); }
// While the game holds the mouse, its buttons are fists and feet.
addEventListener('mousedown', e => { if (!mouse.held || state !== 'play' || me.vehicle || e.button === 1) return; if (e.button === 2) kick(); else if (rough() && !hop && !chore) streets.punch(); });
// Down low, and up again.
function fourth() { if (state === 'play' && !me.vehicle && !hop && !chore && !streets?.low && !walker.air) walker.duck = !walker.duck; }
const roofed = o => Math.hypot(o.x - WADIYA.x, o.z - WADIYA.z) < 5.6 || indoors(o.x, o.z) || inStation(o.x, o.z) || underBank(o.x, o.z) || inWorkshop(o.x, o.z);
const petStep = dt => { const fast = !!me.vehicle && Math.abs(me.vehicle.speed) > 2; pets.update(dt, me.body, fast, b => resolve(b, [0], BULK[b.kind] ? .9 : .22, world, b), (x, z) => town.height(x, z)); if (state !== 'title') flocks.update(dt, me.body, fast); if (sport !== 'cricket') ground.idle(dt, state === 'title' ? WADIYA : me.body); if (sport !== 'volley') court.idle(dt, state === 'title' ? WADIYA : me.body); if (sport !== 'race') track.idle(dt, state === 'title' ? WADIYA : me.body); };
const walled = (x, z) => { if (indoors(x, z) || inStation(x, z) || underBank(x, z) || town.surface(x, z) === 0 || z > 130.5) return true; const n = town.near(x, z); return n.boxes.some(b => x > b.x0 - .3 && x < b.x1 + .3 && z > b.z0 - .3 && z < b.z1 + .3) || n.posts.some(p => Math.hypot(x - p.x, z - p.z) < p.r + .25); };
// dt for whoever the player moves. world: for the village around, which moves once for each picture, however many steps the player takes in it.
function step(dt, world_ = dt) {
  if (state !== 'play') return; now += dt; const v = me.vehicle, b = me.body; if (left == null) { const h = hour; hour = (hour + dt * 24 / DAY) % 24; if (h < 6 && hour >= 6) life.morning(); life.tick(dt); if (state !== 'play') return; }
  if (v) {
    v.update(dt, rides.hold ? { steer: 0, throttle: v.speed > .3 ? -.7 : v.speed < -.3 ? .7 : 0 } : rough() && damage.dead(v) ? { ...input, throttle: 0 } : input, rides.load, save.up, world, hooks); skids.track(v); if (v.skid > .3) { if (now > squeal) { squeal = now + .16; sfx.skid(v.skid); } if (Math.random() < dt * 26 * v.skid) puffs.burst(v.x + Math.sin(v.h) * Math.min(...v.circles), .1, v.z + Math.cos(v.h) * Math.min(...v.circles), 1, '#dcdad6', .75, 1.1); } moved += Math.abs(v.speed) * dt; if (v.pose === 'cycle') { walker.phase += v.speed * dt * 1.6; pose(walker.down, 'cycle', walker.phase); }
    if (traffic.nearMiss(v)) { const tip = rides.nearMiss(); if (tip) { sfx.near(); popup(T.near(rupees(tip))); } } if ((v.slip > 3 || v.surface === 2 && Math.abs(v.speed) > 4) && Math.random() < dt * 16) puffs.burst(v.x - Math.sin(v.h) * 1.1, .12, v.z - Math.cos(v.h) * 1.1, 1, v.surface === 2 ? '#c0a678' : '#d9d6cf', .6);
  } else if (hop) { shelter(walker.up, false); bag.hold(walker.up, false); climb(dt); } else if (chore) { shelter(walker.up, false); bag.hold(walker.up, false); toil(dt); } else if (streets.low) { shelter(walker.up, false); bag.hold(walker.up, false); streets.lying(dt); } else {
    const fx = Math.sin(cam.yaw), fz = Math.cos(cam.yaw), l = Math.max(1, Math.hypot(input.x, input.y)), dx = (fx * input.y - fz * input.x) / l, dz = (fz * input.y + fx * input.x) / l; if (walker.update(dt, dx, dz, vitals.pace(input.run), wantJump, world)) sfx.step(); if (wantJump && walker.prep > 0) vitals.jump(); wantJump = false; if (walker.thump) { sfx.step(); if (walker.thump > .8) sfx.thud(.25); puffs.burst(walker.x, walker.y + .05, walker.z, 3, town.surface(walker.x, walker.z) === 2 ? '#c0a678' : '#cfcac0', .28, .45); walker.thump = 0; } shelter(walker.up, story.wet > .3 && !story.busy && walker.speed < 4.2 && !roofed(walker), 1); bag.hold(walker.up, !story.busy || !story.hold_, walker.h, cam.yaw, dt); { const hit = walker.struck; if (rough() && hit?.what?.lane && hit.power > 2.6 && !(streets.safe > now)) { streets.safe = now + 3; sfx.crash(); sfx.thud(); shake = .16; life.hurt(Math.min(38, hit.power * 3.6)); if (state !== 'play') return; streets.bowled(hit.what, hit.power, hit.nx, hit.nz); } else if (left == null && hit && hit.power > 3.2 && hit.what && hit.what !== 'parked') { life.hurt(Math.min(42, hit.power * 4.2)); sfx.crash(); shake = .12; if (state !== 'play') return; } } moved += walker.speed * dt; if (rough() && !streets.low) streets.overlay(dt, input.guard);
  }
  vitals.tick(dt, { foot: !v, running: walker.speed > 4.9, moving: walker.speed > .4, hot: hour > 10 && hour < 15.5 && story.wet < .1, sat: left != null });
  if (!world_) return; dt = world_;
  if (v) v.stopping = input.throttle < 0 && v.speed > .3 || Math.abs(v.speed) < .2; traffic.mine = v; traffic.update(dt, b, street, v ? [...fleet, ...vans()] : [walker, ...fleet, ...vans()]); town.update(dt, now, b); farm.tick(save.day * 24 + (hour + 18) % 24, Math.hypot(b.x - FIELD.x, b.z - FIELD.z), now); pals.tick(dt); railSounds(b); people.update(dt, now, b, { fast: !!v && Math.abs(v.speed) > 1.5 || !v && walker.speed > 5, say: folk, night: shared.night.value, wet: story.wet }); if (rough()) { streets.tick(dt, now); law.tick(dt, true); beat.tick(dt, b); crash.tick(dt); damage.tick(dt, b); if (state !== 'play') return; } puffs.update(dt); petStep(dt);
  if (now > (weather.said ?? 0) && weather.news) { const k = weather.news; weather.news = ''; if (!story.busy && !rides.current) { weather.said = now + 25; popup(T.sky[k]); } }
  const e = rides.update(dt, now, overtime == null && !story.busy && !law.stars); story.tick(dt); if (state !== 'play') return;
  if (e?.type === 'board') { sfx.board(); ready(Object.values(rides.current.type.say).flat(), rides.current.type.look.female ? 'f' : 'm'); goalKey = null; pathWait = 0; } if (e?.type === 'goat') { sfx.goat(); popup(T.goat); } if (e?.type === 'quit') { sfx.sad(); popup(T.left(e.ride.type.name)); pathWait = 0; }
  if (e?.type === 'paid' && !drop.paid(e)) { sfx.pay(); popup(`+${rupees(e.pay)}\n${'★'.repeat(e.stars)}${e.streak > 1 ? `\n${T.streak(e.streak)}` : ''}`); pathWait = 0; if (left == null) { wallet(e.pay); store(); } }
  drop.tick(dt, e); cabs.tick(dt);
  if (left != null) {
    if (rides.hold) { /* the clock waits for the door */ } else if (overtime == null) { left -= dt; const s = Math.ceil(left); if (s <= 5 && s > 0 && s !== ticked) { ticked = s; sfx.tick(); } if (left <= 0) { if (rides.current) { overtime = OVERTIME; popup(T.last); } else finish(); } } else { overtime -= dt; if (overtime <= 0 || !rides.current) finish(); }
  } else if ((saveWait -= dt) <= 0) { saveWait = 8; remember(); store(); }
}
// The player's own vehicles wait where they were left. Grandpa's has its own mark on the map, and wears flowers once it is repaired.
// Until it is repaired it is a rusty old thing that smokes. Twenty years ago it was new as well.
const Old = { pairs: null, fresh: true, next: 0, set() {
  const t = fleet[6], on = save.jobs.includes('tuk') || !!story.fixed || !!story.dressed || document.body.classList.contains('past'); if (!this.pairs) { const list = g => { const l = []; g.traverse(o => { if (o.isMesh) l.push(o); }); return l; }, a = list(t.group), b = list(tuk('#20613f', undefined, 'old').group); this.pairs = a.map((m, i) => [m, m.geometry, b[i].geometry]); }
  if (on !== this.fresh) { this.fresh = on; for (const [m, neat, old] of this.pairs) m.geometry = on ? neat : old; }
  if (!on && me.vehicle === t && now > this.next && state === 'play') { const go = Math.abs(input.throttle) > .1; this.next = now + (go ? .16 : .55); puffs.burst(t.x - Math.sin(t.h) * 1.55 + Math.cos(t.h) * .3, .32, t.z - Math.cos(t.h) * 1.55 - Math.sin(t.h) * .3, 1, go ? '#5d5a57' : '#8a8783', go ? .85 : .5, 1.5); if (go && Math.random() < .02) { sfx.pop(.35); puffs.burst(t.x - Math.sin(t.h) * 1.6, .35, t.z - Math.cos(t.h) * 1.6, 5, '#3f3c3a', .9, 1.4); } }
} };
let abroad = false; const keeps = i => life.mine(i) || save.rent.includes(i), flowers = garland();
function badges() { fleet.forEach((v, i) => { v.own = keeps(i); }); const t = fleet[6]; t.dear = SAY.myTuk; const on = save.jobs.includes('tuk') || !!story.dressed; if (on !== !!flowers.parent) { if (on) t.lean.add(flowers); else flowers.removeFromParent(); } }
function fetchCars() { for (const i in save.cars) if (fleet[i] && !fleet[i].npc && keeps(+i)) setDown(fleet[i], fleet, ...save.cars[i]); if (!save.cars[6] && save.story > 0) park(fleet[6], fleet, 'wadiya'); }
const remember = () => { if (abroad && mode === 'open' && left == null) { save.hour = hour; if (!story.busy) { save.cars = {}; fleet.forEach((v, i) => { if (keeps(i)) save.cars[i] = [v.x, v.z, v.h].map(n => +n.toFixed(2)); }); } badges(); if (!story.busy) save.at = [walker.x, walker.z, walker.h].map((v, i) => +(me.vehicle ? [me.vehicle.x + Math.cos(me.vehicle.h) * 1.9, me.vehicle.z - Math.sin(me.vehicle.h) * 1.9, me.vehicle.h][i] : v).toFixed(2)); } };
const goal = () => rides.current?.to ?? drop?.pickup ?? buses?.job?.goal ?? cabs?.spot ?? (goalKey?.x != null ? goalKey : goalKey ? PLACES.find(p => p.key === goalKey) : story.goal && !story.blind ? story.goal.live ?? story.goal : rides.target), onTask = () => !!story.goal && !story.blind && !rides.current && !goalKey && !buses?.job && !drop?.pickup && !cabs?.spot;
function navigate(dt) {
  const g = goal(), b = me.body; if (!g) { path = null; return; } if ((pathWait -= dt) <= 0 || path?.goal !== g) { pathWait = .4; path = story.busy && !me.vehicle && Math.hypot(g.x - b.x, g.z - b.z) < 40 && streets.sees(b.x, b.z, g.x, g.z) ? [{ x: b.x, z: b.z }, { x: g.x, z: g.z }] : route(b, g); path.goal = g; }
  if (goalKey && !rides.current && Math.hypot(g.x - b.x, g.z - b.z) < (g.key ? 9 : 4)) { if (!g.quiet) popup(T.arrived(g.name)); goalKey = null; path = null; }
}
function hintText() {
  if (mouse.loose) return T.loose;
  { const s = streets?.pick?.hint || kaluwa?.hint(touch); if (s) return s; }
  const r = rides.current, b = me.body; if (rides.hold) return r ? T.hintIn : T.hintOut; if (r) return Math.hypot(r.to.x - b.x, r.to.z - b.z) < 14 ? T.hintDrop : rides.done.length ? '' : T.hintGo(r.to.name); if (buses?.job) return buses.job.say;
  if (drop?.pickup && !rides.offer) return drop.hint; if (cabs?.spot) return option ? '' : PHONE.hereText[touch];
  if (story.hintSay) return story.hintSay; if (story.goal && !rides.offer) return moved < 3 && !rode ? T.hintWalk[touch] : ''; if (rides.offer) return T.hintPick; if (rides.done.length || rides.lost) return ''; if (me.vehicle) return me.taxi && !goalKey && moved < 700 ? T.hintFind : ''; const more = moved > 25 && moved < 160 && SEASON && !save.season.day ? XMAS.hint[touch] : moved > 45 && moved < 190 && !save.grown && !save.caught && !Object.keys(save.bonds).length ? T.hintMore[touch] : ''; return rode ? more : moved < 3 ? T.hintWalk[touch] : !option && fleet.some(v => !v.npc && life.free(v) && Math.hypot(v.x - b.x, v.z - b.z) < 9) ? T.hintRide[touch] : more;
}

// The camera is placed from the player's exact position each frame, so only its angle is smoothed and nothing judders.
const cam = { yaw: 2.6, head: 0, off: 0, pitch: 0, idle: 9, dist: 5, high: 1.6, lift: 1.4, k: 1, fov: 56, sx: 0, sy: 0, sz: 0, tip: 0 }, look = new THREE.Vector3();
// While people get on or off the bus the player drives, the camera looks from the pavement, where the doors are. It goes back as soon as they sit or the player drives on.
const VIEWS = [[5.6, 2.1, 5.4], [5.8, 2.1, -4.6], [6.6, 2.4, .6], [4.3, 1.9, 5.8], [4.3, 1.9, -5.8]], eyeAt = new THREE.Vector3(), eyeTo = new THREE.Quaternion();
function boarding(v, dt, snap, portrait) {
  const job = buses?.job, c = v?.kind !== 'bus' ? null : story?.hold_ === v ? story.cabin : job?.phase === 'stop' && job.v === v && Math.abs(v.speed) < .4 && Math.abs(input.throttle) < .1 && !job.cabin.settled() ? job.cabin : null; if (snap) cam.door = 0;
  if (c && !(cam.door > 0)) { const open = (x, y, z) => { const n = town.near(x, z); return !n.boxes.some(o => o.h > y - .3 && x > o.x0 - .35 && x < o.x1 + .35 && z > o.z0 - .35 && z < o.z1 + .35) && !n.posts.some(o => Math.hypot(x - o.x, z - o.z) < o.r + .35) && !town.shades.some(o => y > o.lo - .2 && y < o.hi && (o.w ? Math.abs(x - o.x) < o.w && Math.abs(z - o.z) < o.d : Math.hypot(x - o.x, z - o.z) < o.r)); }; cam.spot = VIEWS.find(([X, Y, Z]) => { for (let k = .3; k <= 1; k += .1) if (!open(...(([x, z]) => [x, 1.4 + (Y - 1.4) * k, z])(c.world(1.4 + (X - 1.4) * k, Z * k)))) return false; return true; }); }
  cam.door = clamp((cam.door ?? 0) + (c && cam.spot ? dt / .9 : -dt / .7), 0, 1); if (!(cam.door > 0) || !cam.spot || v?.kind !== 'bus') { cam.door = 0; return; }
  const [X, Y, Z] = cam.spot, s = Math.sin(v.h), q = Math.cos(v.h), out = portrait ? 1.35 : 1, at = (x, z) => [v.x + q * x + s * z, v.z - s * x + q * z], [x, z] = at(X * out, Z * out), [lx, lz] = at(.9, Z * -.06), k = calm ? 1 : cam.door * cam.door * (3 - 2 * cam.door); eyeAt.copy(camera.position); eyeTo.copy(camera.quaternion); camera.position.set(x, v.y + Y, z); camera.lookAt(lx, v.y + 1.35, lz); camera.position.lerpVectors(eyeAt, camera.position.clone(), k); camera.quaternion.slerpQuaternions(eyeTo, camera.quaternion.clone(), k);
}
function cameraStep(dt, snap) {
  const portrait = camera.aspect < 1; let fov = portrait ? 70 : 54; const lx = input.lookX, ly = input.lookY; input.lookX = input.lookY = 0; if (camera.view?.enabled) camera.clearViewOffset();
  if (state === 'title' || state === 'loading' || state === 'who' || state === 'shop' && shopFrom === 'title') {
    const a = calm ? 0 : Math.sin(now * .07) * .22, d = portrait ? 15 : 12.5; camera.position.set(WADIYA.x + 1.5 + Math.sin(.62 + a) * d, 2.5, WADIYA.z - Math.cos(.62 + a) * d); camera.lookAt(WADIYA.x, portrait ? .2 : 1.9, WADIYA.z); if (!portrait) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * .2, 0, innerWidth, innerHeight);
  } else if (state === 'carrom') {
    const wide = camera.aspect > 1.2 && innerHeight < 520; fov = portrait ? 64 : 58; cam.fov = fov; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } if (table.seat.above < .5 && wide) camera.setViewOffset(innerWidth, innerHeight, -innerWidth * .11, 0, innerWidth, innerHeight); table.seat.place(camera, dt, fov, wide ? [.62, .6] : [.93, portrait ? .56 : .5], calm); return;
  } else if (state === 'talk' && chatting) {
    // Beside the two of them, on whichever side is nearer and clear of walls.
    const c = chatting, p = c.kind === 'wheel' ? c.o.man.getWorldPosition(cab) : spotOf(c.o), w = c.goal ?? walker, high = c.kind === 'wheel' ? clamp(p.y - .35, 0, .9) : 0, small = SMALL.includes(c.kind), huge = c.kind === 'elephant', X = (p.x + w.x) / 2, Z = (p.z + w.z) / 2, dx = p.x - w.x, dz = p.z - w.z, l = Math.hypot(dx, dz) || 1, D = (small ? 2.2 : huge ? 6.4 : c.kind === 'cow' || c.kind === 'buffalo' ? 3.4 : 2.7 + high) * (portrait ? c.kind === 'wheel' ? 1.95 : huge ? 1.25 : c.o.gap ? 1.95 : 1.5 : 1) * (1 - .2 * (c.zoom = (c.zoom ?? 0) + ((feast ? 1 : 0) - (c.zoom ?? 0)) * ease(2.5, dt))), free = s => { let n = 0; for (let k = .25; k <= 1; k += .125) { const x = X + (dz / l * s * .86 - dx / l * .5) * D * k, z = Z + (-dx / l * s * .86 - dz / l * .5) * D * k; const q = town.near(x, z); if (q.boxes.some(o => o.h > 1 && x > o.x0 - .3 && x < o.x1 + .3 && z > o.z0 - .3 && z < o.z1 + .3)) n++; if (q.posts.some(o => Math.hypot(x - o.x, z - o.z) < o.r + .3)) n += k > .6 ? 2 : 1; if (c.o.host === streets) for (const q of world.hulls(x, z)) if (Math.hypot(x - q.x, z - q.z) < q.r + .35) { n += 2; break; } } return n; };
    if (!c.side) { const s = Math.sign(c.goal ? c.o.fx * dz - c.o.fz * dx : (camera.position.x - X) * dz - (camera.position.z - Z) * dx) || 1; c.side = free(s) <= free(-s) ? s : -s; c.fromP = camera.position.clone(); c.fromQ = camera.quaternion.clone(); c.spin = 0; }
    c.spin = clamp(c.spin + lx * .004, -.7, .7); const a = Math.atan2(dz / l * c.side * .86 - dx / l * .5, -dx / l * c.side * .86 - dz / l * .5) - c.spin, floor = walker.y || 0, y = floor + (small ? 1.25 : huge ? 1.9 : 1.62 + high * .3); camera.position.set(X + Math.sin(a) * D, y, Z + Math.cos(a) * D); camera.lookAt(X, floor + (small ? portrait ? .3 : .42 : huge ? 1.25 : (portrait ? .95 : 1.12) + high * .3), Z); const k = clamp(c.t / .75, 0, 1), e = calm ? 1 : k * k * (3 - 2 * k); camera.position.lerpVectors(c.fromP, camera.position.clone(), e); camera.quaternion.slerpQuaternions(c.fromQ, camera.quaternion.clone(), e); fov = portrait ? 60 : 50;
  } else if (state === 'bank') { bank.view(camera, dt, portrait); cam.fov = camera.fov; return;
  } else if (state === 'paint') { respray.view(camera, dt, portrait, lx); cam.fov = camera.fov; return;
  } else if (state === 'look') { mirror.place(camera, dt, lx, calm); camera.updateProjectionMatrix(); return;
  } else if (state === 'film') { story.view(camera, dt, portrait); cam.fov = camera.fov; return;
  } else if (state === 'sport') {
    table.place(camera, dt, portrait); cam.fov = camera.fov; shake = Math.max(0, shake - dt * .25); if (shake && !calm) { camera.rotation.z += Math.sin(now * 60) * shake * .1; camera.rotation.x += Math.sin(now * 47) * shake * .08; } return;
  } else if (state === 'omi') {
    fov = portrait ? 66 : 62; cam.fov = fov; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); } table.seat.place(camera, dt, fov, portrait, calm); return;
  } else if (state === 'sit' || state === 'menu' && seat) {
    if (!seat) return; seat.a -= lx * .004; const a = seat.a + (calm ? 0 : Math.sin(now * .12) * .12), g = walker.glass.position, d = portrait ? 2.9 : 2.35; seat.p = clamp(seat.p + ly * .003, -.12, .75); camera.position.set(g.x + Math.sin(a) * d * Math.cos(seat.p), g.y + .5 + Math.sin(seat.p) * d, g.z + Math.cos(a) * d * Math.cos(seat.p)); camera.lookAt(g.x, g.y + (portrait ? .22 : .34), g.z); fov = portrait ? 58 : 42;
  } else {
    const o = me.body, v = me.vehicle, moving = Math.abs(o.speed); { const k = snap ? 0 : Math.exp(-6.5 * dt); cam.sx *= k; cam.sy *= k; cam.sz *= k; } const b = { x: o.x + cam.sx, y: o.y + cam.sy, z: o.z + cam.sz }; if (Math.abs(lx) + Math.abs(ly) > .8) cam.idle = 0; else cam.idle += dt; cam.pitch = clamp(cam.pitch + ly * .0035, mouse.led ? -.62 : -.22, .8);
    if (v) { cam.head += turnTo(cam.head, v.h) * (snap ? 1 : ease(4.6, dt)); cam.off -= lx * .0052; if (cam.idle > 1 && moving > 1) { cam.off = turnTo(0, cam.off) * Math.exp(-2.4 * dt); cam.pitch *= Math.exp(-1.2 * dt); } if (rides?.hold && cam.idle > .6 && state === 'play') cam.off += turnTo(cam.off, -.8 * (rides.near || 1)) * ease(1.6, dt); cam.yaw = cam.head + cam.off; fov += clamp(moving * .5, 0, 11); }
    else if (cam.yaw -= lx * .0052, walker.aim != null && cam.idle > .7) { const t = turnTo(cam.yaw, walker.aim), s = t < 0 ? -1 : 1; const q = streets.fight.aimed?.a, near = q ? clamp((3.4 - Math.hypot(q.x - walker.x, q.z - walker.z)) / 1.4, 0, 1) : 0; cam.yaw += (t - s * .62 * near) * ease(2, dt); /* past the shoulder, so that both can be seen */ } else { if (cam.idle > (mouse.led ? 4 : .7) && moving > 1) { const t = turnTo(cam.yaw, walker.h); if (Math.abs(t) < 2.4) cam.yaw += t * ease(.95 * Math.min(1, moving / 3), dt); } }
    const [d0, h0] = v ? v.cam : [walker.aim != null ? 3.9 : 4.1, 1.05], e = snap ? 1 : ease(4, dt); cam.dist += ((d0 + (v ? moving * .055 : 0)) * (portrait ? 1.22 : 1) - cam.dist) * e; cam.high += (h0 * (portrait ? 1.25 : 1) - cam.high) * e; cam.lift += ((v ? v.kind === 'bus' ? 1.7 : 1.15 : 1.42 - .42 * walker.low) - cam.lift) * e;
    const p0 = Math.atan2(cam.high, cam.dist) + cam.pitch, p = Math.max(p0, -.04), up = p - p0, flat = Math.cos(p) * Math.hypot(cam.dist, cam.high), rise = Math.sin(p) * Math.hypot(cam.dist, cam.high), sx = Math.sin(cam.yaw), sz = Math.cos(cam.yaw), ty = b.y + cam.lift;
    // Pull in when a wall is between the camera and the player: quick in, slow out.
    const big = v ? [] : [...traffic.cars, ...fleet].filter(o => ['bus', 'lorry', 'van', 'tuk'].includes(o.kind) && !o.away && Math.hypot(o.x - b.x, o.z - b.z) < 13), inBig = (x, y, z) => big.some(o => { const s = Math.sin(o.h), c = Math.cos(o.h), X = x - o.x, Z = z - o.z, l = o.kind === 'bus' ? 4.9 : o.kind === 'lorry' ? 3.7 : o.kind === 'tuk' ? 1.6 : 2.6; return y < (o.kind === 'tuk' ? 1.95 : o.kind === 'van' ? 2.3 : 3.3) && Math.abs(X * c - Z * s) < (o.kind === 'tuk' ? .85 : o.kind === 'van' ? 1.1 : 1.45) && Math.abs(X * s + Z * c) < l; });
    let k = 1; for (let q = .15; q <= 1; q += .085) { const x = b.x - sx * flat * q, z = b.z - sz * flat * q, y = ty + rise * q; if (inBig(x, y, z) || town.near(x, z).boxes.some(o => o.h > y - .2 && x > o.x0 - .35 && x < o.x1 + .35 && z > o.z0 - .35 && z < o.z1 + .35) || town.shades.some(o => y > o.lo && y < o.hi && (o.w ? Math.abs(x - o.x) < o.w && Math.abs(z - o.z) < o.d : Math.hypot(x - o.x, z - o.z) < o.r))) { k = Math.max(.14, q - .1); break; } } cam.k += (k - cam.k) * (snap ? 1 : ease(k < cam.k ? 16 : 2.6, dt));
    camera.position.set(b.x - sx * flat * cam.k, Math.max(.35, ty + rise * cam.k), b.z - sz * flat * cam.k); const f = v ? 2.4 : .2; look.set(b.x + sx * f, ty + (v ? .1 : .12), b.z + sz * f); camera.lookAt(look); if (up > 0) camera.rotateX(up); boarding(v, dt, snap, portrait); cam.tip += ((v && !calm ? clamp(-v.yaw * v.speed * .0016, -.035, .035) : 0) - cam.tip) * ease(3.5, dt); camera.rotateZ(cam.tip);
    shake = Math.max(0, shake - dt * .5); if (shake && !calm) { camera.rotation.z += Math.sin(now * 60) * shake * .12; camera.rotation.x += Math.sin(now * 47) * shake * .1; }
  }
  cam.fov += (fov - cam.fov) * (snap ? 1 : ease(3, dt)); if (Math.abs(camera.fov - cam.fov) > .01) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
}
const UP = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3(), turn = new THREE.Quaternion(), sm = new THREE.Matrix4(), si = new THREE.Matrix4(), sp = new THREE.Vector3(), zero = new THREE.Vector3();
function shadowAt(x, z) { // move the shadow in whole texels, or its edges crawl
  sm.lookAt(sunDir, zero, UP); si.copy(sm).invert(); const q = camera.matrixWorld.elements, l = Math.hypot(q[8], q[10]) || 1, X = -q[8] / l, Z = -q[10] / l, go = (o, r, on) => { const t = r * 2 / o.shadow.mapSize.x; sp.set(x + X * on, 0, z + Z * on).applyMatrix4(si); sp.x = Math.round(sp.x / t) * t; sp.y = Math.round(sp.y / t) * t; sp.applyMatrix4(sm); o.target.position.copy(sp); o.position.copy(sp).addScaledVector(sunDir, 120); };
  if (!wide) { go(sun, R, 0); return; } go(sun, R, 5);
  // Anew when the eye has moved or turned, when the sun has, and otherwise a few times a second.
  const w = shadowAt, a = x + X * 45, b = z + Z * 45; if (--w.wait > 0 && Math.hypot(a - w.x, b - w.z) < 12 && w.sun.dot(sunDir) > .99999) return; w.wait = 12; w.x = a; w.z = b; w.sun.copy(sunDir); go(wide, WIDE, 45); wide.shadow.needsUpdate = true;
}
Object.assign(shadowAt, { x: 1e9, z: 0, wait: 0, sun: new THREE.Vector3() });
// Which roofs and trees stand where, for the light under them. Again when the player's house has grown.
function roofs() { const still = new Set([paint.onBeforeCompile, paintTwoSided.onBeforeCompile]); lookDown(renderer, scene, o => o.castShadow && !o.isSkinnedMesh && (!!o.material.alphaTest && o.isInstancedMesh || still.has(o.material.onBeforeCompile))); roofs.key = estate.key; }
// A tube on the ceiling: whiter than the lamp of the hut and spread over the whole room, with what the walls throw back.
function roomLight(n) { hut.color.set('#ffe3bd'); hut.decay = .9; hut.intensity = n * (.5 + .5 * shared.night.value); const k = hut.intensity * .08, B = air.uBounce.value; B.r += hut.color.r * k; B.g += hut.color.g * k; B.b += hut.color.b * k; }
let navTick = 0;
function draw(dt) {
  hut.color.set('#ffb35c'); hut.decay = 1.6;
  // One warm lamp serves the hut, the police station and the bank, whichever is near.
  if (['play', 'film', 'talk', 'deal', 'bank'].includes(state) && !seat && !table) { const c = camera.position; if (Math.hypot(c.x + 44, c.z - 9) < 22) { c.x < -45.4 && c.z < 11 ? hut.position.set(-49.1, 2.65, 6.8) : hut.position.set(-41.6, 2.72, 8); roomLight(c.x < -45.4 && c.z < 11 ? 5 : 5.5); } else if (Math.hypot(c.x - BANKX, c.z - BANKZ - 8) < 22) { hut.position.set(BANKX - .6, 2.95, BANKZ + 8.4); roomLight(4); } else if (hut.position.z < 20) hut.position.set(WADIYA.x, 2.5, WADIYA.z); }
  law?.room?.light(hut);
  if (['play', 'film', 'talk', 'deal', 'paint'].includes(state) && !seat && !table && nearPaint(camera.position)) { hut.position.set(PAINTX + (state === 'paint' && respray.v ? -4.6 : .9), 2.85, PAINTZ + (state === 'paint' && respray.v ? 11.6 : 9.6)); hut.intensity = 12; }
  const b = me.body, play = state === 'play'; arrow.visible = false;
  if (play) {
    navigate(dt); option = findOption(); if (streets.fight.hot && !me.vehicle && rough()) option = { text: LAW.kick, run: kick }; const g = goal();
    if (path) { let i = 1; while (i < path.length - 1 && Math.hypot(path[i].x - b.x, path[i].z - b.z) < 9) i++; const p = path[i], d = Math.hypot(g.x - b.x, g.z - b.z); arrow.visible = d > 7 && !onTask() && (!!me.vehicle || !!goalKey || !!buses.job || !!cabs.spot); arrow.position.set(b.x, b.y + (me.vehicle ? me.vehicle.kind === 'bus' ? 3.9 : 2.6 : 2.25), b.z); const a = Math.atan2(p.x - b.x, p.z - b.z); arrow.head = (arrow.head ?? a) + turnTo(arrow.head ?? a, a) * ease(9, dt); arrow.quaternion.setFromAxisAngle(side.set(1, 0, 0).applyQuaternion(camera.quaternion), .8).multiply(turn.setFromAxisAngle(UP, arrow.head)); arrow.material.color.set(rides.current || goalKey || buses.job ? '#ff4d7a' : '#f7b925'); }
    let dist = 0; if (path) { let q = b; for (const p of path.slice(1)) { dist += Math.hypot(p.x - q.x, p.z - q.z); q = p; } }
    hud({ now, hour, sign: weather.sign(shared.night.value > .6), left, overtime, rides, hint: hintText(), dist, prompt: option?.text ?? '', kind: me.vehicle ? 'horn' : streets.t < streets.mad ? 'block' : 'jump', duck: walker.duck, second: me.vehicle ? me.vehicle.kind === 'cycle' ? T.bell : T.horn : streets.t < streets.mad ? LAW.block : T.jump, third: kaluwa?.callable ? V.dogShort : !me.vehicle && rough() && (streets.t < streets.mad || !!streets.target(2.6, 3.2)) ? LAW.punch : '', vehicle: me.vehicle, coarse, job: buses.job?.card ?? drop.card ?? cabs.card }); phone.light(left == null); vitals.draw(); if (navTick++ % 2 === 0) drawNav(b, cam.yaw, rides, cabs.v ? [...fleet, cabs.v] : fleet, path, rides.current || goalKey || buses.job || onTask() ? g : null, me.taxi, town.spots, story.marks(), season.marks(b)); story.measure(dist); }
  story.guide(path, now, play && onTask());
  camera.updateMatrixWorld(); if (play || state === 'carrom' || state === 'omi' || state === 'talk' || state === 'sport' || state === 'bank') placeBubbles(now, project); if (state === 'omi') table.tags(spot);
  const c = state === 'title' || state === 'who' || seat ? WADIYA : b; if (state === 'look') shadowAt(MIRROR.x, MIRROR.z); else if (seat) shadowAt(walker.glass.position.x, walker.glass.position.z); else if (state === 'sport') shadowAt(table.focus.x, table.focus.z); else if (state === 'film' && story.focus) shadowAt(story.focus.x, story.focus.z); else shadowAt(c.x, c.z); if (me.vehicle || sport === 'race') { const v = me.vehicle ?? table.car, s = Math.sin(v.h), k = Math.cos(v.h), n = Math.max(...v.circles) + .5; lamp.position.set(v.x + s * n, 1, v.z + k * n); lamp.target.position.set(v.x + s * 18, 0, v.z + k * 18); lamp.angle = .5; } else if (torching()) { const w = walker, a = w.h + bag.aim, s = Math.sin(a), k = Math.cos(a); lamp.position.set(w.x + s * .3 + Math.cos(w.h) * .17, w.y + 1.22, w.z + k * .3 - Math.sin(w.h) * .17); lamp.target.position.set(w.x + s * 11, w.y + .1, w.z + k * 11); lamp.angle = .37; }
  cabs?.beam(lamp, shared.night.value); if (lamp.castShadow && lamp.intensity > 0) lamp.shadow.needsUpdate = true;
  for (const v of law ? [...fleet, ...vans()] : fleet) v.group.visible = !v.away && Math.hypot(v.x - camera.position.x, v.z - camera.position.z) < detail.far; if (!sun.shadow.autoUpdate && (draw.n = (draw.n ?? 0) + 1) > detail.skip) { draw.n = 0; sun.shadow.needsUpdate = true; } if (chunks) for (const [m, s] of chunks) m.visible = Math.hypot(s.center.x - camera.position.x, s.center.z - camera.position.z) - s.radius < 215; sky.position.copy(camera.position); shared.time.value = now; detail.all = state !== 'play'; town.turf.update(camera.position, camera, walker?.up.visible ? walker : null); surfaces.fine = quality.level === 'high' || quality.level === 'auto' && quality.k === 1 && quality.frames > 600; surfaces.tick(dt); story?.shine(coarse ? [hut] : [hospital?.lamp, shops?.lamp].filter(Boolean)); film.render(scene, camera, { sunDir, dusk, night: shared.night.value, now, cut: state !== draw.was, sunny: Math.max(0, 1 - weather.cloud * 1.2 - weather.mist - (story?.wet ?? 0)), focus: state === 'sport' ? table.focal ?? 0 : state === 'talk' && !calm ? 6.5 : 0, twin: state === 'sport' && film.rich ? table.pair : null }); draw.was = state; if (roofs.key !== estate.key && state === 'play') roofs();
  // Without the film nothing measures the picture, so the eye only opens under a roof.
  if (!film.on) { const e = 1.08 * (roofed(camera.position) ? 1.5 - .3 * shared.night.value : 1); renderer.toneMappingExposure += (e - renderer.toneMappingExposure) * ease(1.6, dt); }
}

// Smooth out timer jitter, and drop the resolution a little if the device cannot keep up.
const quality = new Quality({ renderer, film, sun, wide, coarse, scene, camera, grass: () => town?.turf, leaves: on => { if (town) town.foliage.palm.fine = on; }, lighten: n => { detail.fine = [.8, 1.5, 2.3][n]; detail.shadow = (coarse ? 2 : 1) + (n > 1); detail.far = [210, 170, 120][n]; sun.shadow.autoUpdate = !n; detail.skip = n; }, near: () => shortenView(), whole: () => { for (const [m] of chunks ?? []) m.visible = true; chunks = null; }, resize: () => resize() }), counter = new Counter($('fps'));
let driving = false, previous = 0, smooth = 1 / 60, chunks = null;
// Last resort for weak devices: a hazier, shorter view, with everything behind the haze left out.
function shortenView() { chunks = []; scene.traverse(o => { if (o.isMesh && (o.material === paint || o.material === paintTwoSided || o.isInstancedMesh && o.material.fog && !o.material.transparent)) { if (o.isInstancedMesh) { o.computeBoundingSphere(); chunks.push([o, o.boundingSphere.clone().applyMatrix4(o.matrixWorld)]); } else { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); chunks.push([o, o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld)]); } } }); }
function frame(ms) {
  requestAnimationFrame(frame); counter.tick(ms); pace(ms, (state === 'play' || state === 'sport') && !document.hidden); let dt = Math.min(.1, (ms - previous) / 1000 || 0); previous = ms;
  smooth += (dt - smooth) * (Math.abs(dt - smooth) > .012 ? 1 : .15); dt = Math.min(.1, smooth); input.wheel = state === 'play' && !!me.vehicle || state === 'sport' && !!table?.wheel; input.pedals = coarse && state === 'play' && !!me.vehicle && save.drive !== 'stick'; if (input.pedals !== driving) { driving = input.pedals; document.body.classList.toggle('driving', driving); releaseAll(); } mouseTick(dt); readInput();
  if (state === 'phone' && phoning(dt)) return;
  if (state === 'play') { const d = dt * (streets?.fight.tempo(dt) ?? 1), n = Math.max(1, Math.ceil(d * (coarse && d > .036 ? 40 : 60) - .1)); const w = Math.min(n, Math.ceil(d / .05)); for (let i = 0; i < n; i++) step(d / n, i < n - w ? 0 : d / w); quality.tick(dt); }
  else if (state !== 'paused' && state !== 'map' && state !== 'loading' && state !== 'life' && state !== 'bag' && state !== 'deal' && state !== 'who' && state !== 'look') { now += dt; traffic.update(dt, me.body, { traffic() {} }, state === 'talk' ? [walker, ...fleet] : state === 'film' && story.focus ? [{ ...story.focus, h: 0, speed: 1, vx: 0, vz: 0, r: 9, circles: [0] }, ...fleet] : cabs?.v ? [...fleet, cabs.v] : fleet); if (state === 'talk') { conversing(dt); puffs.update(dt); if (rough() && state === 'talk') { streets.tick(dt, now); law.t += dt; law.station(dt, me.body, false); } } if (state === 'talk' || state === 'film') pals.tick(dt); if (state === 'film' || state === 'sport') puffs.update(dt); petStep(dt); { const b = seat ? walker.glass.position : state === 'title' ? WADIYA : state === 'film' && story.focus || me.body; town.update(dt, now, b); railSounds(b); people.update(dt, now, { x: b.x, z: b.z, speed: state === 'talk' ? 0 : 9 }, { night: shared.night.value, wet: story.wet, keep: state === 'film' && story.focus ? { ...story.focus, r: 7.5 } : state === 'sport' && sport !== 'bus' ? { x: me.body.x, z: me.body.z, r: 9 } : null }); } if (state === 'talk' && passes.length) passes = passes.filter(p => p.tick(dt) || p.stop()); if (state === 'sit') sitting(dt); if (state === 'carrom' || state === 'omi') table.tick(dt, shared.night.value); if (state === 'sport') { const n = Math.max(1, Math.ceil(dt * 60 - .1)); for (let i = 0; i < n && state === 'sport'; i++) table.tick(dt / n); if (sport === 'race' && table.car) { const v = table.car; Object.assign(walker, { x: v.x, z: v.z, h: v.h, vx: v.vx, vz: v.vz, speed: Math.abs(v.speed) }); for (const c of traffic.cows) c.away = 11; } if (sport === 'bus') { const p = table.at; walker.x = p.x; walker.z = p.z; walker.h = p.h; pass(dt); } } if (state === 'film' || state === 'sport') story.tick(dt); }
  { const open = mode === 'open' && left == null && !['title', 'loading', 'who', 'over', 'look'].includes(state) && !(state === 'shop' && shopFrom === 'title'), still = ['paused', 'map', 'life', 'bag', 'deal', 'shop', 'look'].includes(state); weather.tick(still ? 0 : dt, story, hour, open, !open); if (walker && !still && state !== 'play' && state !== 'talk') { shelter(walker.up, false); bag?.hold(walker.up, false); } bag?.tick(still ? 0 : dt, state === 'play' && !document.hidden); }
  if (me.vehicle && !me.vehicle.npc) driven = me.vehicle; if (shops) shops.tick(['paused', 'map', 'life', 'bag', 'deal', 'shop', 'who', 'look'].includes(state) ? 0 : dt, state === 'play');
  if (buses && !['paused', 'map', 'life', 'bag', 'deal', 'shop', 'who', 'look', 'loading', 'title'].includes(state)) buses.tick(dt, now, state === 'play');
  if (hospital) hospital.tick(['paused', 'map', 'life', 'bag', 'deal', 'shop', 'who', 'look'].includes(state) ? 0 : dt, state === 'play');
  if (bank) bank.tick(['paused', 'map', 'life', 'bag', 'deal', 'shop', 'who', 'look'].includes(state) ? 0 : dt, state === 'play');
  if (season) season.tick(['paused', 'map', 'life', 'bag', 'deal', 'shop', 'who', 'look'].includes(state) ? 0 : dt, hour, state === 'play');
  if (story) Old.set();
  if (papers) papers.past(document.body.classList.contains('past'));
  if (respray) respray.tick(['paused', 'map', 'life', 'bag', 'deal', 'shop', 'who', 'look'].includes(state) ? 0 : dt);
  if (state === 'paint') puffs.update(dt);
  if (town?.workshop) town.workshop.tick(camera.position);
  if (state === 'look') now += dt; daylight(state === 'look' ? 15.4 : state === 'title' || state === 'who' && whoFrom === 'title' || shopFrom === 'title' && state === 'shop' ? 17.2 : left != null ? 15.6 + 2.6 * (1 - Math.max(0, left) / SHIFT) : hour);
  const b = me.body; { const m = state === 'sport' ? table?.motor : null; m ? engineSound(m.speed, m.throttle, m.base) : engineSound(Math.abs(b.speed), input.throttle, state === 'play' && me.vehicle ? me.vehicle.eng : 0); } ambience(clamp(1 - (126 - b.z) / 60, 0, 1), shared.night.value); rainSound(['play', 'film', 'talk', 'sit', 'menu', 'omi', 'carrom', 'sport', 'bank'].includes(state) ? story.wet * (seat || roofed(b) ? .6 : 1) : 0); music(tune()); cameraStep(dt); if (state === 'play') easeBack(dt); { const c = camera.position, h = Math.hypot(c.x - 88, c.z + 88) < 45, v = sport === 'bus' && table.bus; if (v) { const s = Math.abs(Math.sin(v.h)), k = Math.abs(Math.cos(v.h)); rain.m.material.uniforms.roof.value.set(v.x, v.z, s * 4.7 + k * 1.25, k * 4.7 + s * 1.25); } else { const p = Math.hypot(c.x + 44, c.z - 9) < 24; rain.m.material.uniforms.roof.value.set(...(p ? [-44, 9.1, 8, 5.2] : Math.hypot(c.x - BANKX, c.z - BANKZ - 8) < 24 ? [BANKX, BANKZ + 8.7, 8.7, 5.2] : h ? [88, -89.1, 12, 7.5] : [WADIYA.x, WADIYA.z, 5.4, 4.4])); } }
  cabs?.roof(rain.m.material.uniforms.roof.value); rain.update(state === 'paused' ? 0 : dt, story.wet, camera.position, () => sfx.thunder()); draw(dt);
}
// The music that suits what is going on.
const tune = () => season?.on && (state === 'title' || state === 'shop' && shopFrom === 'title' || season.music() && ['play', 'talk'].includes(state) && left == null && !story.busy) ? SEASON : state === 'film' ? shared.night.value > .4 ? 'title' : 'wadiya' : state === 'sport' ? sport === 'race' && table?.wheel ? 'rush' : 'drive' : state === 'title' || state === 'shop' && shopFrom === 'title' ? 'title' : seat || state === 'menu' ? 'wadiya' : left != null || law?.stars || story.runners?.length || story.timer != null ? 'rush' : me.vehicle && Math.abs(me.vehicle.speed) > 1 ? (drove = now, 'drive') : me.vehicle && now - drove < 12 ? 'drive' : shared.night.value > .55 ? 'night' : 'walk'; let drove = -99;
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(quality.ratio); renderer.setSize(w, h, false); if (season?.on) season.bulbs.high.value = renderer.getDrawingBufferSize(new THREE.Vector2()).y / 2; { const s = renderer.getDrawingBufferSize(new THREE.Vector2()); film.size(s.x, s.y); } camera.aspect = w / h; camera.updateProjectionMatrix(); }

function enter(kind) {
  respray?.reset();
  drop.clear(); cabs.clear(); rides.auto = kind === 'shift';
  buses?.drop(); bank.reset(); law.reset(); story.reset(); stopMeal(); chatting = null; hushed(); pets.home();   startAudio(); pauseAudio(false); setMuted(save.muted); document.activeElement?.blur(); releaseAll(); clearHud(); mode = kind; stand(); hop = null; skids.clear(); cam.sx = cam.sy = cam.sz = 0; if (me.vehicle) { walker.down.removeFromParent(); me.vehicle = null; }
  fleet.forEach(v => v.reset(...v.home)); traffic.reset(); rides.reset(); goalKey = null; path = null; overtime = null; shake = 0; moved = 0; rode = false; ticked = 99; now = Math.max(now, 1); tiredSaid = now + 5;
  if (kind === 'shift') { left = SHIFT; setDown(fleet[0], fleet, -9, 107.4, Math.PI / 2); takeSeat(fleet[0]); cam.sx = cam.sy = cam.sz = 0; } else { left = null; hour = save.hour; fetchCars(); const [x, z, h] = save.at ?? [-39.5, 116, 2.9]; walker.reset(x, z, h); resolve(walker, [0], walker.r, world, walker); walker.y = town.height(walker.x, walker.z); walker.up.visible = true; cam.yaw = save.at ? h : 2.75; } cam.pitch = 0; cam.off = 0; abroad = kind === 'open'; badges(); count('game started', { mode: kind === 'open' ? 'village' : 'challenge', first_time: !save.seen }); state = 'play'; show('play'); cameraStep(0, true);
}
function home() { drop.clear(); cabs.clear(); buses.drop(); bank.reset(); law.reset(); $('wanted').hidden = true; town.boards.guests.fresh(); remember(); abroad = false; story.reset(); hush(); stand(); hop = null; if (me.vehicle) { walker.down.removeFromParent(); me.vehicle = null; } walker.up.visible = false; fleet.forEach(v => v.reset(...v.home)); rides.reset(); left = null; goalKey = null; shopFrom = 'title'; state = 'title'; engineSound(0, 0, 0); store(); titleNumbers(); labels(); show('title'); $('storyGo').focus({ preventScroll: true }); }
function finish() { const best = rides.earned > save.best; save.best = Math.max(save.best, rides.earned); wallet(rides.earned); save.shifts++; store(); count('challenge finished', { earned: Math.round(rides.earned), record: best }); clearHud(); results(rides, best); sfx.over(); state = 'over'; show('over'); $('again').focus({ preventScroll: true }); }
function togglePause() {
  if (state === 'paint') return respray.back();
  $('aim').hidden = coarse || !mouse.can;
  $('storyQuit').hidden = !story.busy; story.saga($('pSaga')); $('pCash').textContent = rupees(save.bank); $('pWhen').textContent = `${LIFE.day(save.day)} · ${$('clock').textContent}${weather.sign(shared.night.value > .6) ? ` · ${weather.sign(shared.night.value > .6)}` : ''}`; if (state === 'phone') return phone.back(); if (state === 'life') return closeLife(); if (state === 'bag') return closeBag(); if (state === 'deal') return dealt(null); if (state === 'look') return mirror.close(); if (state === 'who') return save.name && whoDone();
  if (state === 'play') { state = 'paused'; releaseAll(); show('paused'); $('resume').focus({ preventScroll: true }); pauseAudio(true); }
  else if (state === 'paused') { document.activeElement?.blur(); state = 'play'; show('play'); pauseAudio(false); } else if (state === 'map') closeMap(); else if (state === 'menu') closeMenu(); else if (state === 'sit') stand(true); else if (state === 'carrom' || state === 'omi') closeTable(); else if (state === 'sport') { if (!table.back?.()) leaveSport(); } else if (state === 'talk') part(); else if (state === 'bank') bank.back(); else if (state === 'film') story.skip();
}
function openMap() { badges(); if (state === 'map') return closeMap(); if (state !== 'play' && state !== 'paused') return; pauseAudio(true); releaseAll(); state = 'map'; show('map'); const redraw = () => bigMap(me.body, rides, cabs.v ? [...fleet, cabs.v] : fleet, path, goalKey, k => { goalKey = goalKey === k ? null : k; path = goal() ? route(me.body, goal()) : null; pathWait = 0; redraw(); }, onTask() ? goal() : null, story.marks()); redraw(); }
function closeMap() { document.activeElement?.blur(); state = 'play'; show('play'); pauseAudio(false); }

// Tea and tables
const placeName = s => s.sea ? T.sea : T.shop;
function useSpot(s) { if (s.use) return s.use(); if (s.kind === 'cricket' || s.kind === 'volley') return playSport(s.kind); if (s.kind === 'race') return playRace(); if (s.kind === 'garage') return openShop(); if (s.kind === 'work' || s.kind === 'house') return life.use(s); if (s.kind === 'tea') return openMenu(s); sitAt(s); s.kind === 'carrom' ? playCarrom() : playOmi(); }
// The finger that opened the menu must not press what appears under it.
let menuAt = 0, downAt = 0; addEventListener('pointerdown', () => { downAt = performance.now(); }, true); $('menu').addEventListener('click', e => { if (e.detail && downAt < menuAt) { e.stopPropagation(); e.preventDefault(); } }, true);
function openMenu(s) { releaseAll(); state = 'menu'; menuAt = performance.now(); show('menu'); teaMenu(placeName(s), m => { save.bank -= m.cost; sfx.pay(); sitAt(s); held = { id: m.id, t: 0, gone: 0 }; state = 'sit'; show('sit'); talkAt = now + 4.6; served(m); eats(m.meal); $('stand').focus({ preventScroll: true }); }); $('items').querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
const eats = k => { meal(held.id, 1); requestAnimationFrame(() => eat(k)); }; // the bars are on the screen first, then they fill
let held = null, talkAt = 0, talkNo = Math.floor(Math.random() * 8);
function closeMenu() { if (seat) { state = 'sit'; show('sit'); } else { state = 'play'; show('play'); } }
function sitAt(s) { if (seat) return; seat = { s, x: walker.x, z: walker.z, a: s.sea ? .6 : -.5, p: .12 }; held = null; const g = walker.glass; s.sea ? g.position.set(WADIYA.x - 1.05, .7, WADIYA.z + 3.02) : g.position.set(-47.02, .76, 55.8); g.rotation.y = s.sea ? .12 : -Math.PI / 2; g.visible = true; walker.up.visible = false; savour(g, null, 0); }
// The glass or plate empties as it is finished, with a sound for each mouthful.
function served(m) { const [n, t] = SERVED(m); chat(n, t); setTimeout(() => { if (state === 'sit') say(t, n); }, 350); }
function sitting(dt) {
  if (held) held.t += dt; const n = savour(walker.glass, held?.id, held ? held.t : now), all = held && mouthfuls(held.id); if (held && n !== held.gone) { held.gone = n; if (n <= all) FOODS.has(held.id) ? sfx.bite() : sfx.sip(); } if (held) meal(held.id, 1 - n / all);
  if (now > talkAt) { const [n, t] = WADIYA_TALK[talkNo++ % WADIYA_TALK.length]; talkAt = now + Math.max(5.2, lasts(t) + 2); chat(n, t); say(t, n, .9); ready([WADIYA_TALK[talkNo % WADIYA_TALK.length][1]]); } }
function stand(resume) { ended(); if (table) { table.close(); town.boards.sea.guest.visible = true; table = null; hush(); hut.position.set(WADIYA.x, 2.5, WADIYA.z); clearHud(); } if (seat) { walker.glass.visible = false; walker.up.visible = true; seat = held = null; hush(); } if (resume) { document.activeElement?.blur(); state = 'play'; show('play'); } }
// Cricket and volleyball: the game takes over the player's figure, the keys and the camera until they walk off.
let sport = null;
// A short piece of work in the field: bend down, or tip the watering can.
function work(kind, done, thing) { chore = { kind, done, thing, t: 0 }; walker.vx = walker.vz = walker.speed = 0; }
// A coconut shell of water from the clay pot: dip it, lift it to the mouth, drink.
let shell = null; function drinks(c, w, end) {
  shell ??= (() => { const b = new Builder(M.matte); b.lathe(0, 0, 0, [[.012, -.045], [.045, -.03], [.062, .01], [.058, .012], [.04, -.02], [.001, -.03]], '#5a3a22', { m: M.matte }); const m = b.mesh({ material: gloss }); m.visible = false; return m; })(); if (shell.parent !== w.up.userData.hips) w.up.userData.hips.add(shell);
  const s = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }, out = s(c.t / .5) * (1 - s((c.t - .75) / .55)), up = s((c.t - .8) / .6) * (1 - s((c.t - 2.75) / .5)), P = w.up.userData, q = shell.position; q.set(-.1 + .08 * up, .24 + .1 * out + .375 * up, .3 + .2 * out - .105 * up); shell.visible = c.t > .3 && c.t < end - .2; shell.rotation.x = -.95 * s((c.t - 1.4) / .9) * up; P.torso.rotation.x -= .09 * s((c.t - 1.4) / .8) * up; lap.copy(q); lap.x -= .05; lap.y -= .03; reach(w.up, 0, lap, .33); if (!c.dip && c.t > .45) { c.dip = true; sfx.pour(); } if (!c.sip && c.t > 1.6) { c.sip = true; sfx.sip(); } if (!c.sip2 && c.t > 2.2) { c.sip2 = true; sfx.sip(); }
}
function toil(dt) {
  const c = chore, w = walker, end = c.kind === 'pour' ? 1.7 : c.kind === 'drink' ? 3.4 : lastsFor(c.kind) || 1.25; c.t += dt; w.idle += dt; pose(w.up, !['pour', 'drink', 'hail', 'eat', 'sip', 'rub'].includes(c.kind) ? 'crouch' : 'idle', w.idle); if (c.kind === 'drink') drinks(c, w, end); else if (lastsFor(c.kind)) dine(c, w.up); else if (c.kind === 'hail') { const k = Math.min(1, c.t * 4, (end - c.t) * 5); reach(w.up, 0, lap.set(-.3 - .1 * k, .1 + .38 * k + Math.sin(c.t * 9) * .05, .12 + .36 * k), .3); } else if (c.kind === 'pour') { const b = canOf(); b.visible = true; w.up.userData.hips.add(b); const k = Math.min(1, c.t * 3, (end - c.t) * 4); b.position.set(-.16, .1 + .12 * k, .42); b.rotation.set(.75 * k, 0, 0); reach(w.up, 0, lap.set(-.16, .3 + .1 * k, .36), .33); if (c.t > .35 && c.t < 1.4) { if (Math.random() < dt * 30) { const s = Math.sin(w.h), q = Math.cos(w.h); puffs.burst(w.x + s * 1.05, w.y + .55, w.z + q * 1.05, 1, '#9fd4ee', .16, .45); } if (!c.wet) { c.wet = true; sfx.pour(); } } } else if (!c.dug && c.t > .5) { c.dug = true; sfx.munch(); }
  settle(w.up, ease(lastsFor(c.kind) && c.t > .2 ? 34 : 9, dt)); w.up.position.set(w.x, w.y, w.z); if (c.t >= end) { can && (can.visible = false); shell && (shell.visible = false); c.clean?.(); chore = null; w.kind = ''; w.mix = 0; c.done(); }
}
let can = null; const canOf = () => { if (can) return can; const b = new Builder(M.paint); b.cyl(0, 0, 0, .11, .2, '#3f8a6a', { seg: 14 }).rod([0, .05, .1], [0, .2, .33], .018, '#3f8a6a').ball(0, .21, .345, .045, .028, .03, '#2f6a52').rod([0, .2, -.08], [0, .3, 0], .012, '#2f6a52').rod([0, .3, 0], [0, .2, .09], .012, '#2f6a52'); can = b.mesh({ material: gloss }); return can; };
function goFishing(where) { begin('fishing'); releaseAll(); clearHud(); state = 'sport'; show('sport'); engineSound(0, 0, 0); walker.vx = walker.vz = walker.speed = 0; table = openFishing({ scene, hero: walker.up, input, touch, where, shake: k => { shake = Math.max(shake, k); }, night: () => shared.night.value, wet: () => story.wet, result: (n, v) => popup(FISHING.done(n, rupees(v))) }); sport = 'fish'; table.onLeave = leaveSport; cameraStep(0, true); }
// Something new to walk round, once the town stands.
const solid = (x, z, r) => { for (const dx of [-r, r]) for (const dz of [-r, r]) { const n = town.near(x + dx, z + dz).posts; if (!n.some(p => p.x === x && p.z === z)) n.push({ x, z, r }); } };
function playSport(kind, event = '') { if (kind === 'race') return playRace(); begin(kind); releaseAll(); clearHud(); state = 'sport'; show('sport'); engineSound(0, 0, 0); walker.vx = walker.vz = walker.speed = 0; ready(Object.values(kind === 'cricket' ? CRICKET_TALK : VOLLEY_TALK).flat()); const head = new THREE.Vector3(), voices = { cricket: ['cricket'], volley: ['bandu', 'chaminda'] }[kind]; const common = { scene, hero: walker.up, input, touch, event, wide: () => film.on && film.rich && innerWidth > 900 && innerWidth > innerHeight * 1.3, shake: k => { shake = Math.max(shake, k); } };
  table = kind === 'cricket' ? openCricket({ ...common, ground, dust: (...a) => puffs.burst(...a), say: (t, who) => say(t, who ?? voices[0]), result: (won, S, cfg = {}) => prize(won, 'cricket', cfg.bonus ?? (cfg.quick ? [0, 150, 250, 450][{ 1: 1, 2: 2, 5: 3 }[cfg.overs]] : 400), !!cfg.bonus) }) : openVolley({ ...common, court, hush: clearHud, dust: (...a) => puffs.burst(...a), say: (t, who, i) => { bubble(who, t, () => head.set(who.x, who.y + 1.95, who.z), now); say(t, voices[i]); }, result: (won, cfg = {}) => prize(won, 'volley', cfg.bonus ?? (cfg.kind === 'story' ? 300 : cfg.sets > 1 ? 500 : { 7: 200, 9: 250, 11: 300, 15: 400 }[cfg.to] ?? 200) + 50 * Math.round(cfg.level ?? 0), !!cfg.bonus) }); sport = kind; table.onLeave = leaveSport; cameraStep(0, true); }
// A race: the roads are closed, the cows are sent to the side, and the player's place in the village follows the three-wheeler.
function playRace() {
  begin('race');  releaseAll(); clearHud(); hop = null; state = 'sport'; show('sport'); engineSound(0, 0, 0); walker.vx = walker.vz = walker.speed = 0; ready(Object.values(RACE_TALK).flat()); traffic.quiet(true, walker.x, walker.z); for (const c of traffic.cows) if (c.sx != null) { c.x = c.sx; c.z = c.sz; } skids.clear(); sport = 'race'; const head = new THREE.Vector3(), voices = { boss: 'cricket', bandu: 'bandu', chaminda: 'chaminda', ruwan: 'street1' };
  table = openRace({ scene, track, beam: () => new THREE.Mesh(traffic.beams.geometry, traffic.beams.material), night: () => shared.night.value, world, fleet, walker, input, touch, hero: walker.up, wet: () => story.wet, shake: k => { shake = Math.max(shake, k); }, dust: (...a) => puffs.burst(...a), horn: () => sfx.horn('tuk'), cheer: v => sfx.cheer(v), pay: n => { wallet(-n); store(); }, whoosh: () => sfx.swish?.(),
    say: (t, who) => { const c = who === 'boss' ? null : table?.cars.find(c => c.key === who), a = track.boss; if (c || table?.phase !== 'over' || innerWidth > innerHeight) bubble(who, t, () => c ? head.set(c.v.x, 2.35, c.v.z) : head.set(a.x, a.y + 1.95, a.z), now); say(t, voices[who]); },
    crash: (v, p) => { const d = Math.hypot(v.x - table.car.x, v.z - table.car.z); if (d > 30) return; if (v === table.car) { sfx.crash(); shake = Math.min(.2, p * .015); } puffs.burst(v.x + Math.sin(v.h) * 1.2, .5, v.z + Math.cos(v.h) * 1.2, 4, '#cfc4ae'); }, bump: v => { sfx.bump(); shake = .07; puffs.burst(v.x, .15, v.z, 3, '#b7a180'); },
    trail: (v, dt) => { skids.track(v); const b = Math.min(...v.circles), x = v.x + Math.sin(v.h) * b, z = v.z + Math.cos(v.h) * b; if (v.skid > .3) { if (now > squeal) { squeal = now + .16; sfx.skid(v.skid); } if (Math.random() < dt * 26 * v.skid) puffs.burst(x, .1, z, 1, '#dcdad6', .75, 1.1); } if (v.surface === 2 && Math.abs(v.speed) > 4 && Math.random() < dt * 16) puffs.burst(x, .12, z, 1, '#c0a678', .6); },
    blocked: (x, y, z) => town.near(x, z).boxes.some(o => o.h > y - .2 && x > o.x0 - .3 && x < o.x1 + .3 && z > o.z0 - .3 && z < o.z1 + .3),
    result: (place, cfg) => { count('activity finished', { activity: 'race', won: place === 1, place }); const sum = cfg.bonus ?? Math.round((PRIZE[cfg.route] * (.5 + cfg.laps * .25) + 60 * cfg.level) * [1, .5, .25, 0][place - 1] / 10) * 10; return sum ? prize(true, 'race', sum, true) : ''; } });
  table.onLeave = leaveSport; table.ready(); cameraStep(0, true);
}
function prize(won, key, sum, extra) { if (key !== 'race') count('activity finished', { activity: key, won: !!won }); sport_done?.(key, won); sport_lost(key, won); if (!won) return ''; if (!extra) save[key]++; wallet(sum); store(); return rupees(sum); }
const sport_done = (key, won) => { if (won) story.won = key; };
const sport_lost = (key, won) => { if (!won) story.lost_ = key; };
// What the story may do with the game: film a scene, or hand the player back their legs.
const filming = {
  state: () => state, hour: () => hour, setHour, look: h => { hour = h; }, toFilm() { if (rough()) { streets.clear(); law.clear(); } $('wanted').hidden = true; releaseAll(); clearHud(); hop = null; if (me.vehicle) alight(); walker.up.visible = true; engineSound(0, 0, 0); state = 'film'; show('film'); },
  badges: () => badges(),
  toPlay(x, z, h, yaw = h) { if (x != null) { walker.reset(x, z, h); walker.y = town.height(x, z); cam.yaw = yaw; cam.pitch = 0; } cam.sx = cam.sy = cam.sz = 0; walker.up.visible = !me.vehicle; releaseAll(); document.activeElement?.blur(); state = 'play'; show('play'); pathWait = 0; cameraStep(0, true); },
  ride(v) { hop = null; takeSeat(v); }, clearRoad(x, z) { traffic.clear(x, z, 24); }, unride() { if (me.vehicle) alight(); }, playSport: kind => playSport(kind, 'story'), quietRoads: on => traffic.quiet(on, me.body.x, me.body.z), shout: t => popup(t), deal: o => openDeal(o), caption: (n, t) => speech(n, t, now),
};
function alight() { const v = me.vehicle; v.vx = v.vz = v.speed = 0; walker.down.removeFromParent(); me.vehicle = null; walker.reset(v.x + Math.cos(v.h) * 1.6, v.z - Math.sin(v.h) * 1.6, v.h); walker.up.visible = true; }
// A later scene may be on another hour. Going back in time means a night has passed.
function setHour(h, slept) { if (h < hour - 1 || slept && hour < 6 && h >= 6) life.morning(); hour = h; }
// What is heard and seen of the train: the engine, the rail joints, the horn and its smoke.
let beats = 0, smoke = 0;
function railSounds(b) {
  const t = town.train, shown = t.group.visible, near = shown ? clamp(1 - t.far(b.x, b.z) / 150, 0, 1) ** 1.6 : 0; trainSound(near, t.v, t.pulling ? 1 : 0);
  for (const e of t.events) { if (e === 'beat') { if (near > .03 && now > beats) { beats = now + .05; sfx.beat(near); } } else if (e === 'horn') { if (shown) sfx.trainHorn(Math.max(.12, near)); } else if (e === 'brake' && near > .05) sfx.squeal(near); }
  if (shown && near > .02 && now > smoke) { smoke = now + (t.pulling ? .13 : .5); const [x, y, z] = t.stack; puffs.burst(x, y, z, 1, t.pulling ? '#4b4a4a' : '#8d8b88', t.pulling ? 1.5 : .8, t.pulling ? 1.9 : 1.2); }
}
// Into the village: the first time by train, later where the player was.
function playOpen() { enter('open'); story.begin(); if (save.seen && save.intro) return; opening(!save.seen); }
// The letter, and for somebody new the train as well.
function opening(fresh) { const { x, z, h } = me.body; story.playScene(async s => { if (fresh !== true || !save.intro) await s.backstory(); if (fresh === true) await s.arrival(); else { s.toPlay(x, z, h); await s.fade(false); } }).then(() => { if (state !== 'play') return; if (fresh !== true) return; popup(SAY.free); setTimeout(() => { if (state === 'play' && !story.busy) popup(SAY.bang); }, 2600); }); }
const labels = () => { $('wish').hidden = !SEASON; if (SEASON) { $('wish').textContent = XMAS.wish[SEASON]; $('wish').classList.toggle('year', NY); } $('storyGo').textContent = save.seen ? LIFE.goOn : LIFE.play; $('lang').textContent = T.lang; $('lang2').firstElementChild.textContent = T.langWord; for (const b of $('lang2').lastElementChild.children) b.className = b.lang === save.lang ? 'on' : ''; $('pName').textContent = save.name || NAMES.hero; $('storyQuit').textContent = SAY.quit; { const t = LIFE.rename(save.name || NAMES.hero); $('rename').title = t; $('rename').setAttribute('aria-label', t); } $('dress').lastElementChild.textContent = LOOK.open; $('hat').lastElementChild.textContent = choices().hat === 'none' ? LOOK.hatOn : LOOK.hatOff; };
function tipHat() { if (hop || chore || state === 'sport') return; const l = tip(); store(); walker.dress(l); story.newLook(l); sfx.swish(); labels(); }

// Yes or no to an offer.
function openDeal({ title, tag, text, note, buttons }) { releaseAll(); clearHud(); state = 'deal'; const [a, b, c, d, e] = $('dealBox').children; a.textContent = tag; b.textContent = title; c.textContent = text; d.textContent = note; e.replaceChildren(...buttons.map(([t, run, off], i) => { const k = document.createElement('button'); k.className = i ? 'plain' : 'main'; k.textContent = t; k.disabled = !!off; k.onclick = () => dealt(run); return k; })); show('deal'); e.querySelector('button:not(:disabled)')?.focus({ preventScroll: true }); }
function dealt(run) { if (state !== 'deal') return; document.activeElement?.blur(); state = 'play'; show('play'); run?.(); }
function openLife(tab) { if (state === 'life') return closeLife(); if (state !== 'play' && state !== 'paused' || mode !== 'open' || hop) return; if (state === 'paused') pauseAudio(false); life.show(typeof tab === 'string' ? tab : undefined); }
function closeLife() { if (state !== 'life') return; document.activeElement?.blur(); state = 'play'; show('play'); }
// The player's name and language.
let whoFrom = 'title';
function askName() { whoFrom = state; state = 'who'; const f = $('name'); f.value = save.name; whoText(); show('who'); if (!coarse || !save.name) f.focus({ preventScroll: true }); }
function whoText() { $('whoTitle').textContent = LIFE.ask; $('whoText').textContent = LIFE.askText; $('name').placeholder = LIFE.hold; $('whoOk').textContent = LIFE.ok; $('whoSi').setAttribute('aria-pressed', save.lang === 'si'); $('whoEn').setAttribute('aria-pressed', save.lang === 'en'); $('whoOk').disabled = !$('name').value.trim(); }
// The bag, opened from the game or from the pause menu.
function openBag() { if (state === 'bag') return closeBag(); if (state !== 'play' && state !== 'paused' || mode !== 'open' || hop || chore || !bag) return; if (state === 'paused') pauseAudio(false); bag.show(); }
function closeBag() { if (state !== 'bag') return; document.activeElement?.blur(); state = 'play'; show('play'); }
// The telephone in the hand: the village waits as it does for the bag, and only the figure and the picture move.
function takePhone() { releaseAll(); clearHud(); if (state === 'paused') pauseAudio(false); state = 'phone'; show('phone'); }
function putPhone(then) { document.activeElement?.blur(); releaseAll(); glide.t = phone.shot && !then ? 0 : 9; glide.p.copy(camera.position); glide.q.copy(camera.quaternion); cam.fov = camera.fov; if (!me.vehicle) { walker.kind = ''; walker.mix = 0; } state = 'play'; show('play'); then?.(); }
function phoning(dt) { phone.tick(dt); if (state !== 'phone') return false; bag.hold(walker.up, false); daylight(hour); engineSound(0, 0, 0); ambience(clamp(1 - (126 - me.body.z) / 60, 0, 1), shared.night.value); rainSound(0); music(tune()); phone.view(camera, dt); rain.update(0, story.wet, camera.position, () => {}); draw(dt); return true; }
function whoDone() { const n = $('name').value.replace(/\s+/g, ' ').trim(); if (!n) return; save.name = n.slice(0, 16); store(); renamed(); document.activeElement?.blur(); const back = whoFrom === 'life' || whoFrom === 'paused' ? 'paused' : 'title'; state = back; show(back); if (back === 'title') { if (!save.look && !save.seen) openLook(); else $('storyGo').focus({ preventScroll: true }); } }
// How the player looks. The figure on the beach shows every choice at once.
let mirror = null, lookFrom = 'title';
let worn = ''; function openLook() { worn = JSON.stringify(walker.look); if (state === 'life') closeLife(); lookFrom = state; releaseAll(); clearHud(); state = 'look'; show('look'); mirror ??= new Mirror(scene, town.height(MIRROR.x, MIRROR.z)); const seen = walker.up.visible, shy = [...town.crowd.map(c => c.p), ...Object.values(pals.here).map(a => a.p)].filter(p => p.visible && Math.hypot(p.position.x - MIRROR.x, p.position.z - MIRROR.z) < 16); for (const p of [walker.up, ...shy]) p.visible = false; mirror.open(l => { if (JSON.stringify(l) !== worn) law?.disguise(); labels(); walker.up.visible = seen; for (const p of shy) p.visible = true; walker.dress(l); story.newLook(l); camera.clearViewOffset(); document.activeElement?.blur(); state = lookFrom; show(lookFrom); if (state === 'title') $('storyGo').focus({ preventScroll: true }); cameraStep(0, true); }); $('lookOk').focus({ preventScroll: true }); }
// Out cold: the mission is over, and the day goes on in hospital.
// The ambulance has the player on board: the picture goes dark, and the next thing they see is the ward.
function toHospital() {
  if (state !== 'play') return; sfx.door(); engineSound(0, 0, 0); releaseAll(); state = 'faint'; show('film'); $('filmFade').className = 'on'; $('filmCard').textContent = WORDS.help.ride; $('filmCard').className = 'on';
  setTimeout(() => { if (rides.current || rides.hold) rides.reset(); if (me.vehicle) alight(); hop = null; streets.clear(); goalKey = null; save.health = 100; save.energy = Math.max(60, save.energy); save.water = Math.max(70, save.water); setHour((hour + 1) % 24); store(); hospital.wake(() => popup(WORDS.help.well)); }, 2400);
}
function faint() { if (state !== 'play') return; count('fainted'); const bill = life.bill(); sfx.sad(); engineSound(0, 0, 0); releaseAll(); state = 'faint'; show('film'); $('filmFade').className = 'on'; $('filmCard').textContent = LIFE.faint; $('filmCard').className = 'on'; setTimeout(() => { if (rides.current || rides.hold) rides.reset(); if (me.vehicle) alight(); hop = null; streets.clear(); law.clear(); law.calls = []; law.stars = save.law.stars = 0; law.giveBack(); story.abandon(); goalKey = null; save.health = 50; save.energy = Math.max(45, save.energy); save.water = Math.max(60, save.water); save.bank -= bill; setHour((hour + 2) % 24); store(); hospital.wake(() => popup(LIFE.wake(save.name || NAMES.hero, rupees(bill)))); }, 2400); }
function leaveSport() { ended(); const at = table.close(), raced = sport === 'race'; table = null; sport = null; if (raced) { traffic.quiet(false, at.x, at.z); skids.clear(); } hushed(); clearHud(); walker.reset(at.x, at.z, at.h); walker.y = town.height(at.x, at.z); walker.up.visible = true; cam.yaw = at.h; cam.pitch = 0; releaseAll(); document.activeElement?.blur(); state = 'play'; show('play'); cameraStep(0, true); }
// On the bus: the hours pass, and the player's place in the village follows the bus.
let buses = null, dark = 0; const pass = dt => { const h = hour; hour = (hour + dt * 24 / DAY) % 24; if (h < 6 && hour >= 6) life.morning(); };
function boardBus(api, what = 'bus') { begin(what); releaseAll(); clearHud(); hop = null; walker.vx = walker.vz = walker.speed = 0; state = 'sport'; sport = 'bus'; show('sport'); table = api; table.onLeave = leaveSport; cameraStep(0, true); }
function treat(won, key) { count('activity finished', { activity: key, won: !!won }); if (won) { story.won = key;  save[key]++; life.heal(10); } store(); }
function playCarrom() { begin('carrom'); table?.close(); state = 'carrom'; show('carrom'); engineSound(0, 0, 0); const board = seat.s.sea ? town.boards.sea : town.boards.shop, head = new THREE.Vector3(); clearHud(); ready(Object.values(CARROM_TALK).flat()); walker.glass.visible = false; if (!seat.s.sea) hut.position.set(board.group.position.x - .8, 2.6, board.group.position.z + 1); table = openCarrom({ board, camera, say: t => { bubble(board, t, () => board.headOf(head), now); say(t, 'chaminda'); }, result: w => treat(w, 'carrom') }); $('board').focus({ preventScroll: true }); cameraStep(1, true); }
const spot = p => { seen.copy(p).project(camera); return seen.z > 1 || Math.abs(seen.x) > 1.6 ? null : [(seen.x + 1) / 2 * innerWidth, (1 - seen.y) / 2 * innerHeight]; };
function playOmi() { begin('omi'); table?.close(); clearHud(); state = 'omi'; show('omi'); engineSound(0, 0, 0); const at = seat.s.sea ? town.boards.seaCards : town.boards.shopCards, p = at.group.position, who = [1, 2, 3], heads = who.map(() => new THREE.Vector3()); ready(Object.values(OMI_TALK).flatMap(o => Object.values(o).flat())); walker.glass.visible = false; if (seat.s.sea) town.boards.sea.guest.visible = false; hut.position.set(p.x + (seat.s.sea ? -1.5 : 0), 2.05, p.z + (seat.s.sea ? 0 : 1.5)); table = openOmi({ table: at, say: (i, t) => { bubble(who[i - 1], t, () => at.headOf(i, heads[i - 1]), now); say(t, ['bandu', 'siri', 'chaminda'][i - 1]); }, result: w => treat(w, 'omi') }); cameraStep(1, true); }
// Leaving a game is getting up from the table: straight back on your feet.
function closeTable() { story.rose = state; glide.t = 0; glide.p.copy(camera.position); glide.q.copy(camera.quaternion); cam.fov = 42; stand(true); }

// The bank takes over the screen for its machines, its papers and the counter.
function banking(on) { releaseAll(); if (on) { clearHud(); hop = null; walker.vx = walker.vz = walker.speed = 0; engineSound(0, 0, 0); state = 'bank'; show('bank'); return; } hushed(); document.activeElement?.blur(); glide.t = 0; glide.p.copy(camera.position); glide.q.copy(camera.quaternion); walker.kind = ''; walker.mix = 0; state = 'play'; show('play'); }
// The paint shop and its table with the papers.
function painting(on) { releaseAll(); if (on) { clearHud(); hop = null; walker.vx = walker.vz = walker.speed = 0; engineSound(0, 0, 0); state = 'paint'; show('paint'); return; } document.activeElement?.blur(); walker.kind = ''; walker.mix = 0; state = 'play'; show('play'); pathWait = 0; if (respray.v) return; glide.t = 0; glide.p.copy(camera.position); glide.q.copy(camera.quaternion); }
// Three instalments missed: the dearest vehicle that was bought goes to the bank.
function seize() { const l = save.own.filter(i => fleet[i] && !fleet[i].npc && i !== 2 && i !== 6).sort((a, b) => PRICE_(fleet[b]) - PRICE_(fleet[a])); if (!l.length) return 0; const i = l[0], v = fleet[i]; save.own = save.own.filter(k => k !== i); delete save.cars[i]; papers.drop(i); return { worth: Math.round(PRICE_(v) * .7), name: T.vehicle[v.kind] }; }

let shopFrom = 'title';
// Dents are taken out first, for whoever wants that.
function openShop() { const v = state === 'play' && driven && damage.of(driven) > 6 && Math.hypot(driven.x - me.body.x, driven.z - me.body.z) < 40 ? driven : null; if (v) return openDeal({ title: T.garage, tag: T.vehicle[v.kind], text: LAW.mend(rupees(fixPrice(v))), note: LAW.cash(rupees(save.bank)), buttons: [[LAW.mend(rupees(fixPrice(v))), () => mendHere(v), save.bank < fixPrice(v)], [T.garage, () => shopping()], [SAY.notNow, null]] }); shopping(); }
function shopping() { shopFrom = state; releaseAll(); state = 'shop'; const buy = id => { const cost = COSTS[save.up[id]]; if (cost == null || cost > save.bank) return; save.bank -= cost; save.up[id]++; store(); startAudio(); setMuted(save.muted); sfx.pay(); garage(buy); $('leave').focus(); }; garage(buy); show('shop'); }

$('storyGo').onclick = playOpen; $('lang').onclick = $('lang2').onclick = () => changeLang(save.lang === 'en' ? 'si' : 'en'); $('rename').onclick = askName; $('dress').onclick = openLook; $('hat').onclick = tipHat; $('name').oninput = whoText; $('whoami').querySelector('form').onsubmit = e => { e.preventDefault(); whoDone(); }; for (const [id, l] of [['whoSi', 'si'], ['whoEn', 'en']]) $(id).onclick = () => { changeLang(l); whoText(); }; $('lifeOpen').onclick = $('toLife').onclick = openLife; $('lifeClose').onclick = closeLife; $('bagOpen').onclick = () => openBag(); $('storyQuit').onclick = () => { togglePause(); if (rides.current || rides.hold) rides.reset(); if (me.vehicle) alight(); story.abandon(); }; $('challenge').onclick = $('again').onclick = () => enter('shift'); $('home').onclick = home; $('quit').onclick = () => { pauseAudio(false); home(); };
$('pause').onclick = $('resume').onclick = togglePause; $('gps').onclick = $('toMap').onclick = openMap; $('mapClose').onclick = closeMap; $('garage').onclick = openShop; $('leave').onclick = () => { document.activeElement?.blur(); titleNumbers(); state = shopFrom; show(shopFrom); };
$('menuClose').onclick = closeMenu; $('more').onclick = () => openMenu(seat.s); $('toCarrom').onclick = $('carromAgain').onclick = playCarrom; $('toOmi').onclick = $('omiAgain').onclick = playOmi; $('stand').onclick = () => stand(true); $('carromClose').onclick = $('omiClose').onclick = closeTable;
const soundLabel = () => { $('sound').firstElementChild.textContent = T.sound; $('sound').setAttribute('aria-checked', !save.muted); }; $('sound').onclick = () => { save.muted = !save.muted; setMuted(save.muted); store(); soundLabel(); }; onLang(soundLabel); const tuneLabel = () => { $('tunes').firstElementChild.textContent = T.tunes; $('tunes').setAttribute('aria-checked', !!save.music); setMusic(save.music); }; $('tunes').onclick = () => { save.music = !save.music; store(); tuneLabel(); }; onLang(tuneLabel); const tiltLabel = () => { $('tilt').hidden = !tilt.can; $('tilt').firstElementChild.textContent = T.tilt; $('tilt').setAttribute('aria-checked', !!save.tilt); }; $('tilt').onclick = async () => { save.tilt = !save.tilt; if (!save.tilt) tilt.stop(); else if (!await tilt.start()) { save.tilt = false; popup(T.noTilt); } store(); tiltLabel(); }; onLang(tiltLabel); const aimLabel = () => { $('aim').hidden = coarse || !mouse.can; $('mouse').firstElementChild.textContent = T.mouse; $('mouse').setAttribute('aria-checked', save.mouse); $('speed').disabled = !save.mouse; $('speed').value = mouse.speed = save.aim; $('speed').setAttribute('aria-label', T.mouseSpeed); mouse.on = save.mouse; }; $('mouse').onclick = () => { save.mouse = !save.mouse; store(); aimLabel(); }; $('speed').oninput = () => { save.aim = mouse.speed = +$('speed').value; store(); }; onLang(aimLabel);
const feelLabel = () => { $('gas').textContent = T.pedals[0]; $('brake').textContent = T.pedals[1]; $('drive').hidden = !coarse; $('drive').firstElementChild.textContent = T.drive; $('drive').setAttribute('aria-label', T.drive); for (const b of $('drive').querySelectorAll('button')) { b.textContent = T.driveOf[b.dataset.q]; b.setAttribute('aria-pressed', b.dataset.q === save.drive); b.onclick = () => { save.drive = b.dataset.q; store(); feelLabel(); }; } $('feel').hidden = $('pads').hidden = !coarse; $('feel').firstElementChild.textContent = T.feel; $('touch').setAttribute('aria-label', T.feel); $('touch').value = touching.speed = save.touch; $('pads').firstElementChild.textContent = T.pads; $('pads').setAttribute('aria-label', T.pads); for (const b of $('pads').querySelectorAll('button')) { b.textContent = T.padsOf[b.dataset.q]; b.setAttribute('aria-pressed', b.dataset.q === save.pads); b.onclick = () => { save.pads = b.dataset.q; store(); feelLabel(); }; } document.documentElement.style.setProperty('--z', { s: .86, m: 1, l: 1.17 }[save.pads]); }; $('touch').oninput = () => { save.touch = touching.speed = +$('touch').value; store(); }; onLang(feelLabel);
const fineLabel = () => { $('gfx').firstElementChild.textContent = T.gfx; $('gfx').setAttribute('aria-label', T.gfx); for (const b of $('gfx').querySelectorAll('button')) { b.textContent = T.gfxOf[b.dataset.q]; b.setAttribute('aria-pressed', b.dataset.q === save.gfx); b.onclick = () => { if (save.gfx === b.dataset.q) return; save.gfx = b.dataset.q; store(); fineLabel(); quality.to(save.gfx); }; } $('fpsOn').firstElementChild.textContent = T.fps; $('fpsOn').setAttribute('aria-checked', !!save.fps); }; $('fpsOn').onclick = () => { save.fps = !save.fps; store(); fineLabel(); }; onLang(fineLabel);
// May the playing be counted? Asked once on the first page, and it can be changed in the pause menu.
const statsLabel = () => { const S = T.stats, b = $('statsOn'); b.hidden = !stats.can; b.firstElementChild.textContent = S.share; b.setAttribute('aria-checked', stats.on); const a = $('askStats'); a.hidden = !stats.ask; $('asText').textContent = S.ask; $('asMore').textContent = S.more; $('asMore').hreflang = save.lang; $('asYes').textContent = S.yes; $('asNo').textContent = S.no; }; $('statsOn').onclick = () => { stats.choose(!stats.on); statsLabel(); }; $('asYes').onclick = () => { stats.choose(true); statsLabel(); }; $('asNo').onclick = () => { stats.choose(false); statsLabel(); }; onLang(statsLabel);
// Chosen last time: start with the first tap, because some phones only allow it then.
if (tilt.can) addEventListener('click', () => { if (save.tilt && !tilt.on) tilt.start(); }, { once: true }); onLang(labels); onLang(titleNumbers);
$('third').addEventListener('pointerdown', e => { e.preventDefault(); third(); }); $('fourth').addEventListener('pointerdown', e => { e.preventDefault(); fourth(); }); $('spLeave').onclick = () => table?.quit ? table.quit() : leaveSport();
setupMouse({ view: $('view'), want: () => state === 'play' || state === 'sport' && sport === 'bus' && document.body.dataset.screen === 'sport' && $('spPick').hidden, lost: () => togglePause() });
setupInput({ playing: () => state === 'play' || state === 'sport', action, second, pause: togglePause, map: openMap, life: openLife, bag: openBag, goals: () => story.fold(), track: () => story.nextGoal(), hat: tipHat, extra: c => {
  if (state === 'play' && (drop?.key(c) || c === 'KeyC')) { if (c === 'KeyC') phone?.open(); return true; }
  if (c === 'KeyF' && state === 'play') { third(); return true; } if (c === 'KeyV' && state === 'play') { kick(); return true; } if (c === 'KeyX' && state === 'play') { fourth(); return true; } if (c === 'KeyQ' && state === 'play' && bag && !me.vehicle) { bag.toggle(); return true; } const k = state === 'sport' && table.key?.(c); if (k) table.press(k); return !!k; } });
document.addEventListener('visibilitychange', () => { if (document.hidden) { store(); if (state === 'play') togglePause(); } }); addEventListener('pagehide', () => { if (town) remember(); store(); }); addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', resize);

// Each step is shown before its work starts, because building the village keeps the page busy.
async function load() {
  readPage(); renamed();
  // A short pause between the large pieces, or the browser of a phone gets no chance to let go of what is no longer needed.
  const rest = () => { tidy(); return coarse ? new Promise(r => setTimeout(r, 25)) : null; };
  const part = async n => { $('loadBar').style.transform = `scaleX(${[.12, .22, .66, .78, .88, .97][n]})`; $('loadSay').textContent = T.steps[n]; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 40))); };
  $('loadTip').textContent = T.tips[Math.floor(Math.random() * T.tips.length)]; titleNumbers(); resize(); const models = Promise.all([heroes(['tuk', 'bike', 'bus'], coarse || save.gfx === 'low'), wild(coarse || save.gfx === 'low')]); await part(0);
  // Signs are painted with the web font, so give it a moment to arrive.
  try { await Promise.race([Promise.all([document.fonts.load('700 60px "Gemunu Libre"', 'කa'), document.fonts.load('700 30px "Noto Sans Sinhala"', 'කa')]), new Promise(r => setTimeout(r, 2500))]); } catch { /* fallback font */ }
  await part(1); daylight(12); makeReflections(); early(); await models; await part(2); setLang('si'); world.town = town = buildTown(scene, { modest: save.gfx === 'high' ? false : save.gfx === 'low' || modest(renderer) }); const signs = STOPS.map(s => PLACES.find(p => p.key === s.place).name); setLang(); await rest(); estate = new Estate(scene, town); await part(3); fleet = PARKED.map(p => new Vehicle(scene, ...p)); await rest(); walker = new Walker(scene); walker.up.visible = false; await part(4); traffic = new Traffic(scene); await rest(); people = new Folk(scene, { town, hulls: world.hulls, player: () => me.body }, traffic, camera, matchMedia('(pointer: coarse)').matches ? lean ? 7 : 11 : 18); town.crowd = people.list; await rest(); pets = new Pets(scene, HOMES); flocks = new Flocks(scene, FLOCKS, { ground: (x, z) => town.height(x, z), blocked: walled, say: (k, b, idle) => { if (state === 'play') sfx.animal(k, Math.max(0, 1 - Math.hypot(b.x - me.body.x, b.z - me.body.z) / 26), idle); } }); flocks.list.find(b => b.kind === 'egret' && b.F.x < 0).on = pets.list[RIDER]; await rest(); rides = new Rides(scene, me, (n, t, who) => { speech(n, t, now); say(t, who.id); }); rides.world = world; rides.sound = doorSound; await rest(); ground = new CricketGround(scene, () => ({ wet: story?.wet ?? 0, hour }), solid); await rest(); court = new VolleyCourt(scene, () => ({ wet: story?.wet ?? 0, hour }), solid); await rest(); track = new Track(scene, (x, z) => town.height(x, z), solid); await rest(); story = new Story({ scene, camera, me, walker, town, pets, fleet, looks: CROWD, world, ...filming }); story.newLook(walker.look); for (const [k, p] of Object.entries(PLACES_)) town.spots.push({ kind: 'fishing', where: k, x: p.x, z: p.z, r: 1.7, label: () => FISHING[k], use: () => goFishing(k) }); story.around = () => pals ? pals.names() : []; await rest(); farm = new Farm({ scene, spots: town.spots, pay: n => life.pay(n), popup, deal: openDeal, toil: work, wet: () => story.wet > .5 }); await rest(); pals = new Pals({ scene, town, story, looks: LOOKS, me, walker, popup, hour: () => hour, setHour, open: () => mode === 'open' && left == null, part: endTalk, hearts: (x, y, z) => { for (let i = 0; i < 3; i++) setTimeout(() => puffs.burst(x, y, z, 4, '#ff7fa0', .17, 1.3), i * 220); } }); await rest(); season = new Season({ scene, town, me, walker, story, popup, deal: openDeal, puffs: { burst: (...a) => puffs.burst(...a) }, open: () => mode === 'open' && left == null, meet: a => meet('pal', a), goTo: g => { goalKey = g; path = null; pathWait = 0; }, wear: l => { walker.dress(l); story.newLook(l); labels(); } }); await rest(); shops = new Shops({ scene, town, me, story, weather, popup, hour: () => hour, open: () => mode === 'open' && left == null, meet: a => meet('pal', a), again: () => { if (chatting && !chatting.leaving) ask($('askName').textContent, menuOf(chatting), answer); }, part: endTalk, look: tab => { endTalk(); openLook(); mirror.tab = tab; mirror.draw(); }, goTo: g => { goalKey = g; path = null; pathWait = 0; }, bubble: (a, t) => bubble(a, t, () => head2.set(a.x, a.y + 1.95, a.z), now), last: () => { const i = fleet.indexOf(driven); return i >= 0 && life.mine(i) ? i : 6; } }); await rest(); rain = new Rain(scene); rain.m.material.uniforms.roof.value.set(WADIYA.x, WADIYA.z, 5.4, 4.4); resize(); shops.life = life = new Life({ town, fleet, estate, story, me, walker, popup, deal: openDeal, faint, open: () => mode === 'open' && left == null, openPanel() { releaseAll(); clearHud(); state = 'life'; show('life'); }, closePanel: closeLife, goTo: g => { goalKey = g; path = null; pathWait = 0; }, setHour, hour: () => hour, rename: askName, dress: openLook, pals: () => pals, farm: () => farm, season: () => season, again: () => { closeLife(); opening(); } }); hospital = new Hospital({ scene, town, me, walker, story, looks: LOOKS, popup, hour: () => hour, setHour, meet: a => meet('pal', a), part: endTalk, pay: n => life.pay(n), pass: (a, thing) => handOver(a, thing, false, 1), small: matchMedia('(pointer: coarse)').matches }); vitals = new Vitals({ scene, town, solid, popup, body: () => me.body, busy: () => story.busy, toil: work, goTo: g => { goalKey = g; path = null; pathWait = 0; } }); buses = new Buses({ scene, camera, town, traffic, people, walker, me, fleet, input, touch, popup, si: signs, hour: () => hour, pass, ask, tell, screen: show, begin: boardBus, bubble: (who, t, at) => bubble(who, t, at, now), signal: f => work('hail', f), busy: () => story.busy,
    open: () => mode === 'open' && left == null && !story.busy && !rides.current && !rides.hold && state === 'play' && !hop && !chore, deal(o) { const go = () => state === 'play' && !hop && !story.busy ? openDeal(o) : state === 'title' ? 0 : setTimeout(go, 500); go(); }, keeps: v => keeps(fleet.indexOf(v)), lend: (v, on) => on ? story.lent.add(v) : story.lent.delete(v), again: () => { path = null; pathWait = 0; goalKey = null; }, alight: v => { if (me.vehicle === v && !keeps(fleet.indexOf(v))) getOut(); },
    feed: (...a) => vitals.feed(...a), heal: n => life.heal(n), shake: k => { shake = Math.max(shake, k); }, fade: on => { $('filmFade').className = on ? 'on' : ''; dark = on ? performance.now() : 0; }, faded: () => dark && performance.now() - dark > 420, light: (x, y, z) => x == null ? hut.position.set(WADIYA.x, 2.5, WADIYA.z) : hut.position.set(x, y, z),
    blocked: (x, y, z) => town.near(x, z).boxes.some(o => o.h > y - .2 && x > o.x0 - .3 && x < o.x1 + .3 && z > o.z0 - .3 && z < o.z1 + .3) }); arrow = makeArrow(); puffs = new Puffs(); skids = new Skids();
  damage = new Damage({ puffs, small: matchMedia('(pointer: coarse)').matches }); const seenAt = (x, z) => { const c = camera.position, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz); if (d > 95) return false; const q = camera.getWorldDirection(new THREE.Vector3()); return (dx * q.x + dz * q.z) / (d * Math.hypot(q.x, q.z) || 1) > .45 && streets.sees(c.x, c.z, x, z); }, common = { scene, camera, town, world, people, traffic, me, walker, fleet, damage, puffs, popup, voice: speak, goTo: g => { goalKey = g; path = null; pathWait = 0; }, deal: openDeal, life, story, shake: k => { shake = Math.max(shake, k); }, seen: seenAt, open: () => state === 'play' && rough() };
  garage_.list = () => fleet.filter((v, i) => !v.npc && !v.loot && life.mine(i)); // whose is it? The maps ask only here.
  kaluwa = new DogRide({ scene, story, me, walker, fleet, town, popup, open: v => (life.free(v) || law.hot.has(v)) && !damage.dead(v), room: roomAt });
  streets = new Street({ ...common, calm, touch: coarse }); law = new Law({ ...common, street: streets, setHour, alight: () => { buses.drop(); if (rides.current || rides.hold) rides.reset(); if (me.vehicle) alight(); hop = null; } }); streets.law = shops.law = law; streets.toHospital = toHospital; Object.assign(story, { folk: people, streets, life, puffs }); beat = new Beat({ people, street: streets, law, story, town, me, seen: seenAt, open: common.open }); law.rounds = () => beat.officers;
  crash = new Crash({ ...common, law, street: streets, streets, damage, life, puffs, small: coarse, loose: () => !rides.current && !rides.hold && !rides.booked && !story.busy && !buses.job, alight: () => { cam.yaw = cam.head + cam.off; slideCamera(alight); pathWait = 0; } }); streets.quarrel.loose = crash.loose; rescue = new Rescue({ me, streets, law, damage, popup, crash, price: fixPrice, pay: n => { if (save.bank < n) { popup(T.poor); return false; } save.bank -= n; store(); sfx.pay(); return true; }, driven: () => driven, health: () => save.health, mended: v => { sfx.clack(900); puffs.burst(v.x, .8, v.z, 6, '#d9dad8', .8, 1); } }); law.room = story.room = new CellRoom({ scene, hour: () => hour }); streets.pick = new Pickpocket({ ...common, street: streets, roofed, touch: touch === 'touch' }); garage_.alert = () => streets.pick.mark; life.bank = bank = new Bank({ ...common, law, open: () => state === 'play' && rough() && !hop && !chore && !rides.current && !rides.hold, hour: () => hour, setHour, meet: a => meet('pal', a), part: endTalk, bubble: (a, t, y = 1.95) => bubble(a, t, () => head2.set(a.x, a.y + y, a.z), now), enter: banking, seize, turn: h => { cam.yaw = h; cam.pitch = 0; cameraStep(0, true); glide.t = 9; }, fade: on => { $('filmFade').className = on ? 'on' : ''; }, coarse }); shops.bag = vitals.bag = bag = new Bag({ popup, me, walker, renderer, vitals, coarse, night: () => shared.night.value, free: () => !me.vehicle && !hop && !chore && !rides.hold && !streets.low && !(story.busy && story.hold_), calm: () => state === 'play' && !story.busy && !rides.current && !chore && !hop, toil: work, find: k => vitals.find(k), openPanel() { releaseAll(); clearHud(); state = 'bag'; show('bag'); }, closePanel: closeBag }); await part(5);
  papers = new Papers({ ...common, law, old: Old, badges: () => badges(), alight: () => alight() });
  respray = new Respray({ ...common, law, papers, coarse, calm, enter: painting, fade: on => { $('filmFade').className = on ? 'on' : ''; }, seat: v => { takeSeat(v, true); cam.yaw = cam.head = v.h; cam.off = cam.pitch = cam.sx = cam.sy = cam.sz = 0; cameraStep(0, true); glide.t = 9; }, alight: () => alight(), meet: a => meet('pal', a), part: endTalk, bubble: (a, t) => bubble(a, t, () => head2.set(a.x, a.y + 1.95, a.z), now), open: () => state === 'play' && rough() && !rides.current && !rides.hold && !buses.job });
  const busy = () => !!buses.job; drop = new DropMe({ ...common, rides, law, busy, coarse, open: rough, night: () => shared.night.value, wet: () => story.wet, aim: () => { goalKey = null; path = null; pathWait = 0; } });
  cabs = new Cab({ ...common, law, busy, coarse, input, night: () => shared.night.value, wet: () => story.wet, room: roomAt, begin: a => boardBus(a, 'DropMe ride'), pass, blocked: buses.blocked, fade: buses.fade, faded: buses.faded, bubble: (who, t, at) => bubble(who, t, at, now), rate: r => phone.rate(r) });
  life.weakTip = () => rough() && !story.busy ? WORDS.help.tip : null; phone = new Phone({ rescue, me, walker, popup, coarse, calm, touch, story, bank, drop, cab: cabs, hour: () => hour, sign: () => weather.sign(shared.night.value > .6), blocked: buses.blocked, free: () => (state === 'play' || state === 'paused') && rough() && !hop && !chore && !rides.hold && !streets.low && !(story.busy && story.hold_), enter: takePhone, leave: putPhone, map: openMap, life: openLife, bag: openBag, goTo: common.goTo });
  life.dropRow = () => life.row(PHONE.row.title, PHONE.row.text, PHONE.row.note(drops().all, stars(rating())), [[PHONE.row.open, () => { closeLife(); phone.open('drop'); }]]);
  // Draw everything once from above so nothing has to be prepared mid-drive.
  daylight(12); camera.position.set(0, 260, 200); camera.lookAt(0, 0, 0); arrow.visible = true; detail.shadow = coarse ? 2 : 1; tidy(); attend(scene, twin); apart(scene); resting(scene, camera); shed(scene); renderer.domElement.addEventListener('webglcontextrestored', () => { remember(); store(); if (document.visibilityState === 'visible') fell(); location.reload(); }); renderer.setRenderTarget(film.on ? film.scene : null); try { await renderer.compileAsync(scene, camera); } catch { /* the first frame prepares them instead */ } roofs(); film.render(scene, camera, { sunDir, dusk, night: 0, now }); arrow.visible = false; state = 'title'; if (save.gfx !== 'auto') quality.to(save.gfx); else if (lean) quality.to('low'); if (!lean && !navigator.connection?.saveData) setTimeout(async () => { await surfaces.begin(); setTimeout(() => grow(scene, camera, renderer, town.foliage, { target: film.on ? film.scene : null, lite: coarse || surfaces.small }).then(ok => { town.foliage.done = ok; }), 5000); }, 1200); daylight(17.2); cameraStep(0, true); $('storyGo').disabled = $('challenge').disabled = false; labels(); $('loadBar').style.transform = 'scaleX(1)'; count('game loaded', { seconds: Math.round(performance.now() / 100) / 10 }); requestAnimationFrame(frame); requestAnimationFrame(() => requestAnimationFrame(() => save.name ? show('title') : askName()));
}
load();

// For testing from the console.
window.game = { surfaces, quality, get phone() { return phone; }, get drop() { return drop; }, get cab() { return cabs; }, get papers() { return papers; }, get respray() { return respray; }, get kaluwa() { return kaluwa; }, get streets() { return streets; }, get crash() { return crash; }, get rescue() { return rescue; }, get law() { return law; }, get damage() { return damage; }, third, weather, get buses() { return buses; }, get vitals() { return vitals; }, Old, get season() { return season; }, get shops() { return shops; }, get hospital() { return hospital; }, get bank() { return bank; }, get bag() { return bag; }, openBag, get walker() { return walker; }, daylight, get cam() { return cam; }, get farm() { return farm; }, get pals() { return pals; }, goFishing, film, openLook, get mirror() { return mirror; }, get people() { return people; }, get story() { return story; }, get life() { return life; }, get estate() { return estate; }, playStory: playOpen, playOpen, openLife, closeLife, enter, faint, setHour, input, meet, answer, part, get chatting() { return chatting; }, get pets() { return pets; }, get flocks() { return flocks; }, tune, takeSeat, get hop() { return hop; }, get state() { return state; }, get left() { return left; }, set left(v) { left = v; }, get hour() { return hour; }, set hour(v) { hour = v; }, get table() { return table; }, playSport, leaveSport, get option() { return option; }, get scale() { return scale; }, find: findOption, shortenView, me, cam, save, step, get parts() { return { town, traffic, rides, fleet, walker, renderer, scene, camera }; } };
