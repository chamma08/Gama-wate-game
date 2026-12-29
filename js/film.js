// The camera's film. The scene is drawn with its full range of light, then gets soft shading in corners,
// glow round bright things, sun rays and a colour grade. Weak devices skip all of it.
import * as THREE from 'three';

// The film curve three.js uses, and its inverse, so colours chosen for the screen (sky, haze, sea) come out as chosen.
const IN = new THREE.Matrix3().set(.59719, .35458, .04823, .076, .90834, .01566, .0284, .13383, .83777), OUT = new THREE.Matrix3().set(1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602);
const IN1 = IN.clone().invert(), OUT1 = OUT.clone().invert(), glsl = m => `mat3(${m.elements.map(v => v.toFixed(7)).join(',')})`, EXPOSURE = 1.08, GAIN = EXPOSURE / .6;
const back = y => { const a = y * .983729 - 1, b = y * .432951 - .0245786, c = y * .238081 + .000090537; return (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a); }, v3 = new THREE.Vector3();
export function unfilm(color) { v3.set(Math.min(color.r, .93), Math.min(color.g, .93), Math.min(color.b, .93)).applyMatrix3(OUT1); v3.set(back(v3.x), back(v3.y), back(v3.z)).applyMatrix3(IN1).divideScalar(GAIN); return color.setRGB(Math.max(0, v3.x), Math.max(0, v3.y), Math.max(0, v3.z)); }
export const onFilm = { value: 0 }; // 1 while the film is in use
export const UNFILM = `uniform float onFilm;
  vec3 unfilm(vec3 c){ if(onFilm<.5) return c; vec3 y=${glsl(OUT1)}*min(c,vec3(.93)), a=y*.983729-1., b=y*.432951-.0245786, k=y*.238081+.000090537;
    return max(vec3(0.),${glsl(IN1)}*((-b-sqrt(max(vec3(0.),b*b-4.*a*k)))/(2.*a)))/${GAIN.toFixed(5)}+max(c-.93,0.)*5.; }`;

const VERT = 'varying vec2 u; void main(){ u=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }';
// One broken pixel (not a number) would be spread into a dark block by every blur, so ok() leaves it out.
const pass = (fragmentShader, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: `varying vec2 u; vec3 ok(vec3 c){ return c.r+c.g+c.b<2e5&&c.r>-1e3&&c.g>-1e3&&c.b>-1e3?c:vec3(0.); }\n${fragmentShader}`, uniforms: Object.fromEntries(Object.entries(uniforms).map(([k, value]) => [k, { value }])), defines, depthTest: false, depthWrite: false, toneMapped: false });
const target = (w, h, type = THREE.HalfFloatType, more = {}) => new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...more });

export class Film {
  // rich: also corner shading and sun rays
  constructor(renderer, { samples = 4, rich = true } = {}) {
    Object.assign(this, { renderer, rich, full: rich, on: true }); renderer.info.autoReset = false; onFilm.value = 1;
    this.scene = target(4, 4, THREE.HalfFloatType, { depthBuffer: true, samples }); if (rich) this.scene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    this.mips = Array.from({ length: 5 }, () => target(4, 4)); this.ups = Array.from({ length: 4 }, () => target(4, 4)); this.shade = target(4, 4, THREE.UnsignedByteType); this.soft = target(4, 4, THREE.UnsignedByteType); this.rays = target(4, 4); this.far = [target(4, 4), target(4, 4), target(4, 4)];
    const px = () => new THREE.Vector2(), T = null;
    // Averaging bright pixels by their brightness stops small sparkles from flickering.
    this.bright = pass(`uniform sampler2D t; uniform vec2 px; uniform float cut; vec3 g(vec2 o){ vec3 c=min(ok(texture2D(t,u+o*px).rgb),vec3(24.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(cut,cut*2.2,l)/(1.+l*.35); }
      void main(){ gl_FragColor=vec4((g(vec2(0.))*2.+g(vec2(1.,1.))+g(vec2(-1.,1.))+g(vec2(1.,-1.))+g(vec2(-1.,-1.)))/6.,1.); }`, { t: T, px: px(), cut: 1.2 });
    this.down = pass(`uniform sampler2D t; uniform vec2 px; vec3 s(float x,float y){ return ok(texture2D(t,u+vec2(x,y)*px).rgb); }
      void main(){ gl_FragColor=vec4(s(0.,0.)*.25+(s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))*.125+(s(2.,0.)+s(-2.,0.)+s(0.,2.)+s(0.,-2.))*.0625,1.); }`, { t: T, px: px() });
    this.up = pass(`uniform sampler2D t, own; uniform vec2 px; vec3 s(float x,float y){ return texture2D(t,u+vec2(x,y)*px).rgb; }
      void main(){ gl_FragColor=vec4(texture2D(own,u).rgb+(s(0.,0.)*4.+(s(1.,0.)+s(-1.,0.)+s(0.,1.)+s(0.,-1.))*2.+s(1.,1.)+s(-1.,1.)+s(1.,-1.)+s(-1.,-1.))/16.,1.); }`, { t: T, own: T, px: px() });
    if (rich) {
      // UE5 GTAO-inspired 16-sample rotated spiral horizon ambient occlusion for realistic grounded contact shadows.
      this.corners = pass(`uniform sampler2D depth; uniform mat4 inv; uniform vec2 size; uniform float reach;
        vec3 at(vec2 q){ vec4 p=inv*vec4(vec3(q,texture2D(depth,q).r)*2.-1.,1.); return p.xyz/p.w; }
        void main(){ float z=texture2D(depth,u).r; if(z>.99999){ gl_FragColor=vec4(1.); return; } vec3 p=at(u), dx=dFdx(p), dy=dFdy(p); vec2 e=1./size;
          vec3 l=at(u-vec2(e.x,0.)), r=at(u+vec2(e.x,0.)), d=at(u-vec2(0.,e.y)), t=at(u+vec2(0.,e.y)); dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p; dy=abs(d.z-p.z)<abs(t.z-p.z)?p-d:t-p; vec3 n=normalize(cross(dx,dy));
          float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, dist=-p.z, rad=min(.17,reach/max(dist,.52)), sum=0.;
          for(int i=0;i<16;i++){ float f=(float(i)+.5)/16., w=a+f*23.999; vec2 q=u+vec2(cos(w),sin(w)*size.x/size.y)*rad*f; if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) continue; vec3 v=at(q)-p; float m=dot(v,v); sum+=max(0.,dot(v,n)-.016-.0032*dist)/(m+.025)*smoothstep(1.85,.16,m); }
          float ao=clamp(1.-sum*.115,.26,1.);
          gl_FragColor=vec4(vec3(mix(pow(ao,1.12),1.,smoothstep(52.,105.,dist))),1.); }`, { depth: this.scene.depthTexture, inv: new THREE.Matrix4(), size: px(), reach: .68 });
      // Depth-aware bilateral blur prevents dark AO halos bleeding across silhouettes or onto the sky.
      this.smooth = pass(`uniform sampler2D t, depth; uniform vec2 px;
        void main(){ float z0=texture2D(depth,u).r; if(z0>.99999){ gl_FragColor=vec4(1.); return; }
          float s=0., wsum=0.;
          for(int x=-1;x<=2;x++) for(int y=-1;y<=2;y++){
            vec2 q=u+(vec2(float(x),float(y))-.5)*px;
            float z1=texture2D(depth,q).r;
            float w=exp(-abs(z1-z0)*2600.);
            s+=texture2D(t,q).r*w; wsum+=w;
          }
          gl_FragColor=vec4(vec3(wsum>.001?s/wsum:1.),1.); }`, { t: T, depth: this.scene.depthTexture, px: px() });
      // 24-tap smooth volumetric sun shafts
      this.beams = pass(`uniform sampler2D t; uniform vec2 sun; uniform float amount; void main(){ vec3 c=vec3(0.); vec2 d=(sun-u)*.042, q=u+d*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); float w=1.; for(int i=0;i<24;i++){ c+=min(texture2D(t,q).rgb,vec3(3.4))*w; w*=.935; q+=d; } gl_FragColor=vec4(c*amount/11.,1.); }`, { t: T, sun: px(), amount: 0 });
    }
    // The eye: how bright the picture is, mostly in the middle, and how wide the pupil stands. It closes faster than it opens.
    this.eyes = [target(1, 1), target(1, 1)]; this.last = 0; this.where = new THREE.Vector3(1e9, 0, 0);
    this.pupil = pass(`uniform sampler2D t, was; uniform float night, dt; void main(){ float s=0., w=0.; for(int i=0;i<12;i++) for(int j=0;j<8;j++){ vec2 q=(vec2(float(i),float(j))+.5)/vec2(12.,8.), c=(q-vec2(.5,.45))*vec2(1.5,1.7); float k=exp(-dot(c,c)*2.2), l=dot(ok(textureLod(t,q,0.).rgb),vec3(.25,.65,.1)); s+=log2(clamp(l,.012,2.2))*k; w+=k; }
      float mean=exp2(s/w), want=clamp(pow(mix(KEY,.034,night)/mean,.55),mix(.82,.9,night),mix(1.9,1.35,night)), old=texture2D(was,vec2(.5)).r; gl_FragColor=vec4(old>0.?mix(old,want,1.-exp(-dt*(want<old?2.6:1.3))):want,mean,0.,1.); }`.replace('KEY', '.205'), { t: T, was: T, night: 0, dt: 0 });
    this.print = pass(`uniform sampler2D t, glow, shade, rays, away, depth, pupil; uniform mat4 inv; uniform vec2 size; uniform vec3 focus; uniform float bloom, dusk, night, tick; uniform vec3 flare;
      vec3 film(vec3 c){ c=${glsl(IN)}*(c*${GAIN.toFixed(5)}*texture2D(pupil,vec2(.5)).r); c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(${glsl(OUT)}*c,0.,1.); }
      void main(){
        // Subtle UE5 cinema-lens edge chromatic aberration (zero at screen center, faint optic fringe at corners)
        vec2 rad=u-.5; float edgeCA=dot(rad,rad)*.0032;
        vec3 c=vec3(ok(texture2D(t,u+rad*edgeCA).rgb).r, ok(texture2D(t,u).rgb).g, ok(texture2D(t,u-rad*edgeCA).rgb).b);
        // Contrast-adaptive micro-sharpening (CAS) for photorealistic PBR surface crispness
        vec2 tx=1./max(size,vec2(1.));
        vec3 n1=ok(texture2D(t,u+vec2(tx.x,0.)).rgb), n2=ok(texture2D(t,u-vec2(tx.x,0.)).rgb), n3=ok(texture2D(t,u+vec2(0.,tx.y)).rgb), n4=ok(texture2D(t,u-vec2(0.,tx.y)).rgb);
        vec3 mn=min(c,min(min(n1,n2),min(n3,n4))), mx=max(c,max(max(n1,n2),max(n3,n4)));
        vec3 sharp=clamp(c+(c-(n1+n2+n3+n4)*.25)*.26, mn*.96, mx*1.03);
        c=mix(c,sharp,1.-step(.01,focus.y));
        #ifdef RICH
          float a=mix(1.,texture2D(shade,u).r,focus.z);
          if(focus.y>0.){ vec4 p=inv*vec4(u*2.-1.,texture2D(depth,u).r*2.-1.,1.); float k=smoothstep(focus.x,focus.x*2.3,-p.z/p.w)*focus.y; c=mix(c,texture2D(away,u).rgb,k); a=mix(a,1.,k); }
          float l=dot(c,vec3(.3,.6,.1)); c*=mix(vec3(a),vec3(1.),smoothstep(.85,3.2,l)); c+=ok(texture2D(rays,u).rgb)*mix(vec3(1.,.96,.88),vec3(1.,.82,.60),dusk);
        #endif
        c+=ok(texture2D(glow,u).rgb)*bloom;
        #ifdef RICH
          if(flare.z>.001){ vec2 r=vec2(size.x/size.y,1.), s=flare.xy; float seen=0.; for(int i=0;i<9;i++) seen+=step(.99999,texture2D(depth,s+vec2(float(i%3)-1.,float(i/3)-1.)*.006).r); seen*=flare.z/9.; if(seen>.001){ vec3 g=vec3(0.); vec2 v=vec2(.5)-s;
            #define GHOST(k,R,C) { float d=length((u-s-v*k)*r); g+=C*smoothstep(R,R*.72,d)*(.35+.65*smoothstep(0.,R,d)); }
            GHOST(.55,.035,vec3(.9,.5,.2)) GHOST(.82,.018,vec3(.3,.9,.5)) GHOST(1.25,.06,vec3(.35,.5,1.)) GHOST(1.5,.03,vec3(1.,.7,.3)) GHOST(1.95,.11,vec3(.5,.35,.8))
            float h=length((u-s)*r); g+=vec3(1.,.82,.56)*(exp(-h*6.5)*1.75+exp(-abs((u-s).y)*140.)*exp(-abs((u-s).x)*4.5)*.62); c+=ok(g*seen*.095); } }
        #endif
        // UE5 ACES Filmic Tone Mapping + Photographic Tropical Color Grade
        c=film(c); float l1=dot(c,vec3(.2126,.7152,.0722));
        // Naturalize vivid synthetic greens into rich photographic foliage tones
        { float gr=max(0.,c.g-max(c.r,c.b)); c.r+=gr*.36; c.g-=gr*.14; c.b+=gr*.04; }
        // Balanced photographic saturation & (the S-curve follows below, on the finished picture)
        c=mix(vec3(l1),c,1.09-.07*dusk-.12*night);
        // Split-tone lift: cool atmospheric shadows by day, rich amber-violet at golden hour, deep indigo at night
        c+=(1.-l1)*(1.-l1)*mix(vec3(.0006,.0014,.0026),mix(vec3(.004,.0024,.0046),vec3(.0010,.0030,.0080),night),max(dusk,night));
        c*=mix(vec3(1.02,1.,.96),vec3(1.055,.985,.94),dusk*l1*.65);
        // Subtle photographic lens vignette
        vec2 q=(u-.5)*vec2(1.,.86); c*=1.-smoothstep(.15,.65,dot(q,q)*1.55)*.24;
        c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));
        c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),.24);
        // Subtle organic 35mm cinema micro-grain & anti-banding dither
        float grain=fract(52.9829189*fract(dot(gl_FragCoord.xy+tick,vec2(.06711056,.00583715))))-.5;
        gl_FragColor=vec4(c+grain*(1.6/255.),1.); }`, { t: T, glow: T, shade: T, rays: T, size: px(), bloom: .5, dusk: 0, night: 0, tick: 0, away: T, pupil: T, depth: rich ? this.scene.depthTexture : T, inv: new THREE.Matrix4(), focus: new THREE.Vector3(5, 0, 1), flare: new THREE.Vector3() }, rich ? { RICH: 1 } : {});
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.quad = new THREE.Mesh(g, this.down); this.quad.frustumCulled = false; this.flat = new THREE.Scene(); this.flat.add(this.quad); this.eye = new THREE.Camera(); this.sun = new THREE.Vector3();
  }
  size(w, h) {
    this.scene.setSize(w, h); let a = w, b = h; this.mips.forEach((m, i) => { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); m.setSize(a, b); this.ups[i]?.setSize(a, b); });
    const x = Math.max(2, w >> 1), y = Math.max(2, h >> 1); if (this.rich) { this.shade.setSize(x, y); this.soft.setSize(x, y); this.rays.setSize(Math.max(2, w >> 2), Math.max(2, h >> 2)); this.far.forEach((f, i) => f.setSize(Math.max(2, w >> (i ? 3 : 2)), Math.max(2, h >> (i ? 3 : 2)))); }
  }
  run(m, to, set) { for (const k in set) { const v = m.uniforms[k]; if (v.value?.isVector2) v.value.set(set[k].width ?? set[k].x, set[k].height ?? set[k].y); else v.value = set[k]; } this.quad.material = m; this.renderer.setRenderTarget(to); this.renderer.render(this.flat, this.eye); }
  texel(rt) { return { x: 1 / rt.width, y: 1 / rt.height }; }
  // sunDir points at the sun. dusk and night: 0 to 1.
  // focus: how far away things start to blur, or 0. twin: a second camera, for the right half of the picture.
  render(scene, camera, { sunDir, dusk, night, now, cut = false, focus = 0, twin = null, sunny = 1 }) {
    const r = this.renderer; r.info.reset(); if (!this.on) { r.setRenderTarget(null); r.render(scene, camera); return; }
    const { mips, ups } = this, src = this.scene.texture; const auto = r.shadowMap.autoUpdate, S = this.scene, half = (x, w, on) => { S.viewport.set(x, 0, w, S.height); S.scissor.set(x, 0, w, S.height); S.scissorTest = on; r.setRenderTarget(S); }; if (twin) { const h = S.width >> 1; half(0, h, true); r.render(scene, camera); r.shadowMap.autoUpdate = false; half(h, S.width - h, true); r.render(scene, twin); half(0, S.width, false); } else { r.setRenderTarget(S); r.render(scene, camera); }
    r.shadowMap.autoUpdate = false;
    this.run(this.bright, mips[0], { t: src, px: this.texel(this.scene), cut: 1.25 - night * .45 }); for (let i = 1; i < 5; i++) this.run(this.down, mips[i], { t: mips[i - 1].texture, px: this.texel(mips[i - 1]) });
    for (let i = 3; i >= 0; i--) { const from = i === 3 ? mips[4] : ups[i + 1]; this.run(this.up, ups[i], { t: from.texture, own: mips[i].texture, px: this.texel(from) }); }
    const F = this.print.uniforms.focus.value; F.set(focus || 5, focus ? 1 : 0, twin ? 0 : 1); if (focus && this.rich) { const [a, b, c] = this.far; this.run(this.down, a, { t: src, px: this.texel(a) }); this.run(this.down, b, { t: a.texture, px: this.texel(b) }); this.run(this.down, c, { t: b.texture, px: this.texel(b) }); this.run(this.down, b, { t: c.texture, px: this.texel(b) }); }
    if (this.rich) {
      if (!twin) this.run(this.corners, this.shade, { inv: camera.projectionMatrixInverse, size: this.shade }); this.run(this.smooth, this.soft, { t: this.shade.texture, depth: this.scene.depthTexture, px: this.texel(this.shade) });
      const s = this.sun.copy(sunDir).multiplyScalar(500).add(camera.position), ahead = s.clone().applyMatrix4(camera.matrixWorldInverse).z < 0; s.project(camera); const off = Math.max(Math.abs(s.x), Math.abs(s.y)), amount = ahead && !twin ? Math.max(0, 1 - Math.max(0, off - .7) / .6) * (.05 + .16 * dusk) * (1 - night) : 0;
      this.print.uniforms.flare.value.set(s.x * .5 + .5, s.y * .5 + .5, ahead && !twin && off < 1.25 ? (1 - night) * (1 - Math.max(0, off - .9) / .35) * (sunny ?? 1) : 0);
      this.run(this.beams, this.rays, { t: mips[1].texture, sun: { x: s.x * .5 + .5, y: s.y * .5 + .5 }, amount });
    }
    { const [a, b] = this.eyes, far = this.where.distanceTo(camera.position) > 14 || cut, dt = Math.min(.1, Math.max(0, now - this.last)); this.where.copy(camera.position); this.last = now; this.run(this.pupil, b, { t: src, was: a.texture, night, dt: far ? 9 : dt }); this.eyes = [b, a]; }
    this.run(this.print, null, { pupil: this.eyes[0].texture, size: this.scene, t: src, glow: ups[0].texture, shade: this.soft.texture, rays: this.rays.texture, bloom: .3 + .1 * dusk + .18 * night, dusk, night, tick: now * 60 % 97 | 0, away: this.far?.[1].texture ?? null, inv: camera.projectionMatrixInverse }); r.shadowMap.autoUpdate = auto;
  }
  // 2: everything this device can have, 1: light and colours only, 0: nothing. What was thrown away is made again when it is next drawn to.
  to(n) { const rich = n > 1 && this.full; if (rich !== this.rich) { this.rich = rich; if (rich) this.print.defines.RICH = 1; else delete this.print.defines.RICH; this.print.needsUpdate = true; if (!rich) for (const t of [this.shade, this.soft, this.rays, ...this.far]) t.dispose(); } if (this.on !== n > 0) { this.on = n > 0; onFilm.value = +this.on; if (!this.on) for (const t of [this.scene, ...this.mips, ...this.ups]) t.dispose(); } }
  // Give up the extras, then the film itself, when a device cannot keep up. Returns false when there is nothing left to give up.
  ease() {
    if (this.rich) { this.rich = false; delete this.print.defines.RICH; this.print.needsUpdate = true; for (const t of [this.shade, this.soft, this.rays, ...this.far]) t.dispose(); return true; }
    if (this.on) { this.on = false; onFilm.value = 0; for (const t of [this.scene, ...this.mips, ...this.ups]) t.dispose(); return true; } return false;
  }
}
