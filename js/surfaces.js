// Surface pictures as texture arrays, filled one layer at a time on the graphics card.
// albedo.rgb = colour (sRGB array, linear in the shader), albedo.a = height; normal.xy = slope (v*2-1)*gain, normal.z = roughness, normal.w = AO.
// Colour is multiplied by texel / mean, so a far wall keeps exactly the colour the village chose. Sources and licences: CREDITS.md.
// Block-compressed form (bc): albedo BC3 sRGB, slope BC5, and a third array "mat" BC5 = roughness, AO. 3 bytes instead of 8 a texel.
import * as THREE from 'three';
import { surf } from './builder.js';

// name, metres one picture covers (across, up), slope gain, mean colour (linear), mean roughness. The place in this list is the layer number used by uKind in builder.js.
const LIST = [
  ['asphalt', 2, 2, 0.5196, 0.185, 0.175, 0.165, 0.88],
  ['asphalt_cracked', 3, 3, 0.6278, 0.17, 0.163, 0.155, 0.88],
  ['grass', 1.4, 1.4, 0.6981, 0.1294, 0.1635, 0.0353, 0.74],
  ['litter', 2.3, 2.3, 0.7881, 0.08, 0.052, 0.032, 0.922],
  ['laterite', 2, 2, 0.7572, 0.235, 0.105, 0.058, 0.9],
  ['sand', 3, 3, 0.5769, 0.52, 0.405, 0.265, 0.9],
  ['sand_wet', 2, 2, 0.328, 0.225, 0.165, 0.105, 0.5],
  ['plaster', 2, 2, 0.2927, 0.5, 0.5, 0.5, 0.88],
  ['plaster_old', 1.8, 1.8, 0.2825, 0.2452, 0.224, 0.1858, 0.854],
  ['pavement', 1.8, 1.8, 0.4972, 0.33, 0.33, 0.33, 0.84],
  ['concrete', 2.4, 2.4, 0.499, 0.33, 0.33, 0.33, 0.82],
  ['roof_calicut', 2.6, 2.6, 1, 0.29, 0.152, 0.088, 0.818],
  ['iron', 2, 2, 0.7041, 0.4483, 0.4485, 0.4484, 0.5],
  ['iron_rusty', 2, 2, 0.7014, 0.1004, 0.0248, 0.0102, 0.86],
  ['thatch', 1.5, 1.5, 0.9469, 0.1608, 0.1269, 0.0923, 0.88],
  ['woven', 1.9, 1.9, 0.7208, 0.3068, 0.1774, 0.0942, 0.76],
  ['wood', 1.4, 1.4, 0.12, 0.3198, 0.3198, 0.3198, 0.52],
  ['planks', 1, 1, 0.9312, 0.3, 0.3, 0.3, 0.8],
  ['bark', 2.2, 2.2, 0.8963, 0.248, 0.1956, 0.1527, 0.88],
  ['palm_trunk', 1.1, 1.8, 0.2923, 0.33, 0.285, 0.235, 0.86],
  ['rock', 1.5, 1.5, 0.5627, 0.2785, 0.2105, 0.1354, 0.78],
  ['cloth', 0.3, 0.3, 0.2411, 0.5, 0.5, 0.5, 0.86],
  ['leather', 0.6, 0.6, 0.3209, 0.45, 0.45, 0.45, 0.46],
  ['gravel', 2, 2, 0.8161, 0.2795, 0.2566, 0.2058, 0.84],
  ['cement', 1.5, 1.5, 0.624, 0.2984, 0.2776, 0.2206, 0.86],
].map(([name, w, h, normalGain, r, g, b, meanRough]) => ({ name, metres: [w, h], normalGain, meanAlbedo: [r, g, b], meanRough }));

// The five that come closest to the eye once more with 2048 points: name, slope gain. Files: art/surf/2048.
const NEAR = [['asphalt', .6161], ['sand', .7202], ['pavement', .4818], ['plaster', .3648], ['laterite', .8084]].map(([name, normalGain]) => ({ ...LIST.find(l => l.name === name), normalGain }));

const VS = `#version 300 es
void main(){ gl_Position = vec4(gl_VertexID==1?3.:-1., gl_VertexID==2?3.:-1., 0., 1.); }`;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;`;
const UNPACK = `${HEAD}
uniform sampler2D tA, tS; uniform int S; layout(location=0) out vec4 A; layout(location=1) out vec4 N;
float g(ivec2 p){ return texelFetch(tS,p,0).r; }
const int P=16; // margin round every tile in the file
float hf(ivec2 p, int k){ int M=S/2; vec2 f=(vec2(p)+.5)*.5-.5; ivec2 i=ivec2(floor(f)); vec2 w=fract(f); ivec2 a=(i+M)%M, b=(i+1+M)%M; int x=k*(M+2*P)+P, y=S+3*P; return mix(mix(g(ivec2(x+a.x,y+a.y)),g(ivec2(x+b.x,y+a.y)),w.x),mix(g(ivec2(x+a.x,y+b.y)),g(ivec2(x+b.x,y+b.y)),w.x),w.y); }
void main(){ ivec2 p=ivec2(gl_FragCoord.xy); p.y=S-1-p.y; // picture row 0 is the top, v=1
  A=vec4(texelFetch(tA,p+P,0).rgb, hf(p,1)); N=vec4(g(p+P), g(p+P+ivec2(S+2*P,0)), hf(p,0), hf(p,2)); }`;
const MIP = `${HEAD}
uniform sampler2D tA, tN; uniform float gain; layout(location=0) out vec4 A; layout(location=1) out vec4 N;
void main(){ ivec2 p=ivec2(gl_FragCoord.xy)*2; A=vec4(0); vec4 n=vec4(0); float v=0., a2=0.; for(int j=0;j<2;j++) for(int i=0;i<2;i++){ ivec2 q=p+ivec2(i,j); A+=texelFetch(tA,q,0); vec4 t=texelFetch(tN,q,0); n+=t; vec2 s=(t.xy*2.-1.)*gain; v+=dot(s,s); a2+=t.z*t.z*t.z*t.z; }
  A*=.25; n*=.25; vec2 s=(n.xy*2.-1.)*gain; float lost=max(0.,v*.25-dot(s,s)); n.z=sqrt(sqrt(min(1.,a2*.25+.5*lost))); N=n; } // slopes that cancel out become roughness`;
const ENC = `${HEAD}
uniform sampler2D tA, tN; uniform int mode, W; out uvec4 o;
vec3 sr(vec3 c){ return mix(c*12.92, 1.055*pow(c,vec3(1./2.4))-.055, step(.0031308,c)); }
uvec2 bc4(float v[16]){ float a=0., b=1.; for(int i=0;i<16;i++){ a=max(a,v[i]); b=min(b,v[i]); } uint A=uint(a*255.+.5), B=uint(b*255.+.5); if(A==B) return uvec2(A|(B<<8),0u); float hi=float(A)/255., k=7./(float(A)/255.-float(B)/255.); uvec2 r=uvec2(A|(B<<8),0u); for(int i=0;i<16;i++){ int t=int(clamp((v[i]-hi)*k+7.,0.,7.)+.5); uint x=t==7?0u:t==0?1u:uint(8-t); int s=16+i*3; if(s<32) r.x|=x<<s; if(s>=32) r.y|=x<<(s-32); else if(s>29) r.y|=x>>(32-s); } return r; }
uint q565(vec3 c){ uvec3 u=uvec3(clamp(c,0.,1.)*vec3(31.,63.,31.)+.5); return (u.r<<11)|(u.g<<5)|u.b; }
vec3 d565(uint c){ return vec3(float(c>>11)/31., float((c>>5)&63u)/63., float(c&31u)/31.); }
uvec2 bc1(vec3 c[16]){ vec3 m=vec3(0); for(int i=0;i<16;i++) m+=c[i]; m/=16.; vec3 a=vec3(0), b=vec3(0); for(int i=0;i<16;i++){ vec3 d=c[i]-m; a+=d*d; b+=vec3(d.x*d.y,d.y*d.z,d.z*d.x); }
  vec3 ax=vec3(.6,.7,.4); for(int k=0;k<5;k++){ ax=vec3(a.x*ax.x+b.x*ax.y+b.z*ax.z, b.x*ax.x+a.y*ax.y+b.y*ax.z, b.z*ax.x+b.y*ax.y+a.z*ax.z); ax/=max(max(abs(ax.x),max(abs(ax.y),abs(ax.z))),1e-9); } ax/=max(length(ax),1e-9);
  float lo=1e9, hi=-1e9; for(int i=0;i<16;i++){ float d=dot(c[i]-m,ax); lo=min(lo,d); hi=max(hi,d); } float in_=(hi-lo)/16.; vec3 e0=m+ax*(hi-in_), e1=m+ax*(lo+in_);
  for(int pass=0;pass<2;pass++){ vec3 dv=e0-e1; float l=dot(dv,dv); if(l<1e-8) break; float aa=0.,ab=0.,bb=0.; vec3 x=vec3(0), y=vec3(0); for(int i=0;i<16;i++){ float t=floor(clamp(dot(c[i]-e1,dv)/l,0.,1.)*3.+.5)/3., u=1.-t; aa+=t*t; ab+=t*u; bb+=u*u; x+=t*c[i]; y+=u*c[i]; } float det=aa*bb-ab*ab; if(abs(det)<1e-4) break; e0=clamp((x*bb-y*ab)/det,0.,1.); e1=clamp((y*aa-x*ab)/det,0.,1.); }
  uint A=q565(e0), B=q565(e1); if(A==B) return uvec2(A|(B<<16),0u); if(A<B){ uint t=A; A=B; B=t; } e0=d565(A); e1=d565(B); vec3 dv=e0-e1; float l=dot(dv,dv); uint r=0u; for(int i=0;i<16;i++){ int t=int(clamp(dot(c[i]-e1,dv)/l,0.,1.)*3.+.5); r|=(t==3?0u:t==0?1u:t==2?2u:3u)<<(i*2); } return uvec2(A|(B<<16),r); }
void main(){ ivec2 b=ivec2(gl_FragCoord.xy)*4; vec3 c[16]; float x[16], y[16]; for(int i=0;i<16;i++){ ivec2 p=min(b+ivec2(i&3,i>>2),ivec2(W-1)); if(mode==0){ vec4 t=texelFetch(tA,p,0); c[i]=sr(t.rgb); x[i]=t.a; } else { vec4 t=texelFetch(tN,p,0); if(mode==1){ x[i]=t.x; y[i]=t.y; } else { x[i]=t.z; y[i]=t.w; } } } o=mode==0?uvec4(bc4(x),bc1(c)):uvec4(bc4(x),bc4(y)); }`;
class Surfaces {
  constructor(renderer, { size = 1024, dir, bc = 'auto', layers = null, aniso = 8 } = {}) {
    const gl = this.gl = renderer.getContext(); Object.assign(this, { renderer, size, dir, steps: 3, list: layers ?? LIST, time: [] }); const n = this.n = this.list.length, L = this.levels = Math.log2(size) + 1;
    const s3 = gl.getExtension('WEBGL_compressed_texture_s3tc_srgb'), rg = gl.getExtension('EXT_texture_compression_rgtc'); this.bc = bc === 'auto' ? !!(s3 && rg) : bc && !!(s3 && rg); this.F = this.bc ? [s3.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT, rg.COMPRESSED_RED_GREEN_RGTC2_EXT, rg.COMPRESSED_RED_GREEN_RGTC2_EXT] : [gl.SRGB8_ALPHA8, gl.RGBA8];
    const an = gl.getExtension('EXT_texture_filter_anisotropic'), wrap = f => { const g = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, g); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, L, f, size, size, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v); if (an) gl.texParameterf(gl.TEXTURE_2D_ARRAY, an.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); const t = new THREE.DataArrayTexture(null, size, size, n); const p = renderer.properties.get(t); p.__webglTexture = g; p.__webglInit = true; return t; }; // version stays 0: three binds it and never uploads
    this.tex = this.F.map(wrap); [this.albedo, this.normal, this.mat] = this.tex; this.ready = new Float32Array(n);
    this.bytes = (this.bc ? 3 : 8) * n * size * size * 4 / 3;
    // for the main shader: x,y = 1/metres, z = normal gain, w = 1 once the layer is there; second: mean colour and mean roughness
    this.info = this.list.map(l => new THREE.Vector4(1 / l.metres[0], 1 / l.metres[1], l.normalGain, 0)); this.mean = this.list.map(l => new THREE.Vector4(...l.meanAlbedo, l.meanRough));
    const par = gl.getExtension('KHR_parallel_shader_compile'), prog = fs => { const p = gl.createProgram(), hs = [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]].map(([t, s]) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(p, h); return h; }); gl.linkProgram(p); return { p, u: {}, hs }; };
    this.compiled = async () => { const all = [this.pU, this.pM, this.pE].filter(Boolean); if (par) while (all.some(o => !gl.getProgramParameter(o.p, par.COMPLETION_STATUS_KHR))) await new Promise(r => setTimeout(r, 12)); renderer.resetState(); for (const o of all) { if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) throw Error(o.hs.map(h => gl.getShaderInfoLog(h)).join()); gl.useProgram(o.p); const u = k => gl.getUniformLocation(o.p, k); gl.uniform1i(u('tA'), 0); for (const k of ['tS', 'tN']) if (u(k)) gl.uniform1i(u(k), 1); for (const k of ['S', 'gain', 'mode', 'W']) o.u[k] = u(k); } renderer.resetState(); };
    this.pU = prog(UNPACK); this.pM = prog(MIP); if (this.bc) { this.pE = prog(ENC); this.steps = 9; }
    const t2 = (f, w, h, l) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, l, f, w, h); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, l > 1 ? gl.NEAREST_MIPMAP_NEAREST : gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST); return t; };
    this.sA = t2(gl.SRGB8_ALPHA8, size, size, L); this.sN = t2(gl.RGBA8, size, size, L); const F = this.fA = size + 32; this.wS = 2 * F; this.hS = F + size / 2 + 32; this.iA = t2(gl.SRGB8_ALPHA8, F, F, 1); this.iS = t2(gl.R8, this.wS, this.hS, 1); if (this.bc) { this.eT = t2(gl.RGBA32UI, size / 4, size / 4, 1); this.pbo = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.bufferData(gl.PIXEL_PACK_BUFFER, size * size, gl.STREAM_COPY); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); }
    this.fb = gl.createFramebuffer(); this.fbR = gl.createFramebuffer(); this.vao = gl.createVertexArray(); renderer.resetState();
  }
  // wait for the shaders and make the driver do its first-use work (it clears the arrays) while the loading screen is up
  async warm() { await this.compiled(); const j = { i: 0, a: new Uint8Array(this.fA ** 2 * 4).fill(128), s: new Uint8Array(this.wS * this.hS).fill(128), step: 0 }; while (!this.step(j)) await new Promise(r => setTimeout(r, 0)); this.info[0].w = this.ready[0] = 0; }
  fetchLayer(i, w) { const l = this.list[i], u = k => new URL(`${this.dir}/${this.size}/${l.name}_${k}.webp`, location.href).href; return new Promise((ok, no) => { w.onmessage = ({ data: d }) => d.error ? no(Error(d.error)) : (this.decode.push(d.ms), ok({ ...d, step: 0 })); w.postMessage({ i, a: u('a'), s: u('s') }); }); }
  // one small step of work; true when the layer is complete. Steps: 0 upload colour, 1 upload grey, 2 mips and copy (or encode)
  step(j) {
    const { gl, size, sA, sN } = this, L = this.levels, l = this.list[j.i], bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }, lev = (t, a) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, a); };
    this.renderer.resetState(); gl.bindVertexArray(this.vao); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.SCISSOR_TEST); gl.disable(gl.STENCIL_TEST); gl.colorMask(true, true, true, true); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); for (const k of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_SKIP_IMAGES]) gl.pixelStorei(k, 0); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    if (j.step === 0) { bind(0, this.iA); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.fA, this.fA, gl.RGBA, gl.UNSIGNED_BYTE, j.a); j.a = null; }
    else if (j.step === 1) { bind(1, this.iS); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.wS, this.hS, gl.RED, gl.UNSIGNED_BYTE, j.s); j.s = null; }
    else {
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fb); if (j.step === 2) { const at = (a, n, v) => { gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a, v); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, n, v); };
      at(sA, sN, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); bind(0, this.iA); bind(1, this.iS); gl.useProgram(this.pU.p); gl.uniform1i(this.pU.u.S, size); gl.viewport(0, 0, size, size); gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(this.pM.p); gl.uniform1f(this.pM.u.gain, l.normalGain); for (let v = 1; v < L; v++) { bind(0, sA); lev(sA, v - 1); bind(1, sN); lev(sN, v - 1); at(sA, sN, v); gl.viewport(0, 0, size >> v, size >> v); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      if (!this.bc) this.fill(j.i); }
      else this.encode(j.i, j.step - 3);
      if (j.step === this.steps - 1) { this.info[j.i].w = 1; this.ready[j.i] = 1; }
    }
    gl.bindVertexArray(null); gl.bindFramebuffer(gl.FRAMEBUFFER, null); this.renderer.resetState(); return ++j.step === this.steps;
  }
  // plain form: copy every size of the scratch pictures into the layer
  fill(i) { const { gl, size, sA, sN } = this, L = this.levels; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbR); for (const [k, src] of [[0, sA], [1, sN]]) { gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.renderer.properties.get(this.tex[k]).__webglTexture); for (let v = 0; v < L; v++) { gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, src, v); gl.copyTexSubImage3D(gl.TEXTURE_2D_ARRAY, v, 0, 0, i, 0, 0, size >> v, size >> v); } } }
  // compressed form: part 0..2 = the largest size of each array, parts 3..5 = its smaller sizes
  encode(i, part) { const { gl, size, sA, sN } = this, L = this.levels, bind = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); }, lev = (t, a) => { gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, a); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, a); };
      gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, null, 0); gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.eT, 0); gl.drawBuffers([gl.COLOR_ATTACHMENT0]); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb); gl.useProgram(this.pE.p);
        for (let v = part < 3 ? 0 : 1; v < (part < 3 ? 1 : L); v++) { const w = size >> v, b = Math.max(1, w >> 2); bind(0, sA); lev(sA, v); bind(1, sN); lev(sN, v); gl.uniform1i(this.pE.u.W, w); gl.viewport(0, 0, b, b); { const m = part % 3; gl.uniform1i(this.pE.u.mode, m); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, this.pbo); gl.readPixels(0, 0, b, b, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, this.pbo); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.renderer.properties.get(this.tex[m]).__webglTexture); gl.compressedTexSubImage3D(gl.TEXTURE_2D_ARRAY, v, 0, 0, i, w, w, 1, this.F[m], b * b * 16, 0); gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null); } }
  }
  // lets go of everything that was only needed while filling; all: the arrays too
  end(all) { const { gl } = this; for (const t of [this.sA, this.sN, this.iA, this.iS, this.eT]) if (t) gl.deleteTexture(t); if (this.pbo) gl.deleteBuffer(this.pbo); gl.deleteFramebuffer(this.fb); gl.deleteFramebuffer(this.fbR); gl.deleteVertexArray(this.vao); for (const o of [this.pU, this.pM, this.pE]) if (o) gl.deleteProgram(o.p); if (all) for (const t of this.tex) gl.deleteTexture(this.renderer.properties.get(t).__webglTexture); this.queue = null; this.renderer.resetState(); }
  // start(order): fetches 3 at a time and queues them; call tick() once a frame
  start(order = this.list.map((_, i) => i), side = 3) { this.queue = []; let k = 0; this.decode = []; const go = async () => { const w = new Worker(new URL('./surfaces.worker.js', import.meta.url)); while (k < order.length) { const i = order[k++]; while (this.queue.length > 3) await new Promise(r => setTimeout(r, 15)); this.queue.push(await this.fetchLayer(i, w)); } w.terminate(); }; this.done = Promise.all(Array.from({ length: side }, go)); this.left = order.length; return this.done; }
  tick() { const j = this.queue?.[0]; if (!j) return this.left > 0; const t = performance.now(), end = this.step(j); this.time.push([j.i, j.step, performance.now() - t]); if (end) { this.queue.shift(); this.left--; } return this.left > 0; }
}

// Graphics built into the processor, and computers with little memory.
export function modest(renderer) { const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), card = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ''; return (navigator.deviceMemory ?? 8) <= 4 || /Intel\(R\) (U?HD|Iris)|Radeon\(TM\) (\d{3}M|Graphics|Vega)|SwiftShader|Basic Render|Mali|Adreno|PowerVR/i.test(card); }
// Fetches the pictures while the game already runs, does one small step of work a frame, and fades them in when all of them are there.
// If anything fails, the surfaces drawn by the shader simply stay.
export class SurfaceLoader {
  constructor(renderer, { phone = false } = {}) { Object.assign(this, { renderer, phone, done: false, state: 'waiting' }); }
  async begin() {
    if (this.state !== 'waiting') return; this.state = 'loading'; try {
      // Phones and graphics built into the processor get the small set and one reading a surface.
      const small = this.phone || modest(this.renderer);
      const s = this.s = new Surfaces(this.renderer, { size: small ? 512 : 1024, dir: new URL('../art/surf', import.meta.url).href, bc: small ? false : 'auto', aniso: this.phone ? 2 : small ? 4 : 8 });
      await s.warm(); this.small = small; s.start().catch(e => this.fail(e));
    } catch (e) { this.fail(e); }
  }
  // The fine set for what is right in front of the eye: only at the high setting, on a computer with room for it, and only once everything else is there. Without it the pictures above simply stay.
  closer(dt) {
    const want = this.fine; if (this.near === undefined) { if (!want || this.small || !this.s?.bc || (navigator.deviceMemory ?? 8) < 8) return; this.near = 'loading';
      (async () => { const n = this.n = new Surfaces(this.renderer, { size: 2048, dir: this.s.dir, layers: NEAR, aniso: 8 }); await n.warm(); n.start(undefined, 1).catch(e => this.drop(e)); })().catch(e => this.drop(e)); return; }
    if (this.near === 'loading' && this.n?.queue) { if (this.rest = !this.rest) return; try { if (!this.n.tick()) { const n = this.n; surf.uAlbB.value = n.albedo; surf.uNorB.value = n.normal; surf.uMatB.value = n.mat; NEAR.forEach((l, i) => surf.uBig.value[LIST.findIndex(o => o.name === l.name)].set(i, l.normalGain)); n.end(); this.near = 'on'; } } catch (e) { this.drop(e); } }
    else if (this.near === 'on') surf.uNear.value = Math.max(0, Math.min(1, surf.uNear.value + (want ? dt : -dt) * 1.2));
  }
  drop(e) { if (this.near === 'off' || this.near === 'on') return; this.near = 'off'; console.info('The finest surface pictures are not used:', e?.message ?? e); this.n?.end(true); this.n = null; }
  fail(e) { if (this.state === 'failed' || this.state === 'on') return; this.state = 'failed'; this.done = true; console.info('Surface pictures are not used:', e?.message ?? e); this.s?.end(true); this.s = null; }
  tick(dt) {
    if (this.state === 'loading' && this.s?.queue) { if (this.rest = !this.rest) return; try { if (!this.s.tick()) { const s = this.s; Object.assign(surf.uAlb, { value: s.albedo }); surf.uNor.value = s.normal; surf.uMat.value = s.mat ?? s.normal; surf.uBC.value = s.bc ? 1 : 0; surf.uInfo.value = s.info; surf.uMean.value = s.mean; surf.uTwo.value = this.small ? 0 : 1; s.end(); this.state = 'fading'; } } catch (e) { this.fail(e); } }
    else if (this.state === 'fading') { surf.uTex.value = Math.min(1, surf.uTex.value + dt * 1.6); if (surf.uTex.value === 1) { this.state = 'on'; this.done = true; } }
    else if (this.state === 'on') this.closer(dt);
  }
}
