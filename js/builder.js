// Merges simple shapes into single meshes, and paints them with procedural surface textures.
import * as THREE from 'three';
import { air } from './light.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { PHONE, forget, lighter, loose, thrift, tiled, weave } from './lod.js';

// Surface kinds, read by the shaders below.
export const M = { plain: 0, tar: 1, grass: 2, tile: 3, plaster: 4, window: 5, wood: 6, sand: 7, leaf: 8, slab: 9, thatch: 10, lamp: 11, shelf: 12, tin: 13, matte: 20, chrome: 21, glass: 22, light: 23, fur: 24, cloth: 25, skin: 26, hair: 27, hide: 28, leather: 29, paint: 30, rusty: 31, tyre: 32, room: 14, bark: 15, palm: 16, rock: 17, hole: 18, line: 19 };
const kinds = {
  tar: '#5d5a5c #504d50 #3a3231', grass: '#79a84a #8db851 #9dbb58 #84b04e #7fb547 #8fbf5a #a8bf62 #bcc98f #7f9a45', tile: '#b4502f #a3442b #c0623a #93402c',
  plaster: '#f6d9a0 #f2b5a0 #a8d8cf #fbf0d6 #f7c65b #9cc3dd #e98d72 #cfe0a4 #e9b9cf #fffaf0 #f7f7f0 #fff1dc #fbe3e6 #fffdf7 #efe2c4', window: '#2d4a55 #2d5a66',
  wood: '#6a3a22 #9a6238 #7a5c43 #8a6238 #6a4a32 #b9854a #5a4030 #8b6d4c #9a7b58', sand: '#ecd59a #dfc282 #c9ab7c #b98f5e #d9bd86 #8c7a62', leaf: '#4f8f3a #5fa044 #3f7d3a #76ad48 #5d9358 #6da05f #4f8656',
  slab: '#cdbfa5 #a49a8e #c4b8a4 #eadfc4 #b7a78c', thatch: '#9b7a44', shelf: '#33272b', tin: '#2f7d55 #c2386b #17798a #7c1f24',
};
const kindOf = new Map(Object.entries(kinds).flatMap(([k, list]) => list.split(' ').map(c => [c, M[k]])));

// The scanned pictures (surfaces.js fills these in later; until then uTex is 0 and the shader draws everything itself).
const blank = srgb => { const t = new THREE.DataArrayTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, 1); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
// For every kind: picture, second picture mixed in by patches (or -1), how much of the picture's own colour replaces the village's, and how it is laid on: 0 flat on the nearest wall or floor, 1 down the slope of a roof, 2 along the grain.
const KIND = { [M.plain]: [7, -1, 0, 0], [M.tar]: [0, 1, .75, 0], [M.hole]: [0, 1, .75, 0], [M.line]: [0, 1, 0, 0], [M.grass]: [2, 3, .45, 0], [M.tile]: [11, -1, .34, 1], [M.plaster]: [7, 8, 0, 0], [M.wood]: [16, -1, 0, 2], [M.sand]: [5, 6, .25, 0], [M.slab]: [9, 10, .3, 0], [M.thatch]: [14, -1, .25, 1], [M.tin]: [12, 13, 0, 1], [M.bark]: [18, -1, .55, 2], [M.palm]: [19, -1, .6, 2], [M.rock]: [20, -1, .5, 0], [M.cloth]: [21, -1, 0, 0], [M.leather]: [22, -1, 0, 0] };
const LAYERS = 25;
export const surf = { uAlb: { value: blank(true) }, uNor: { value: blank(false) }, uMat: { value: blank(false) }, uTex: { value: 0 }, uTwo: { value: 0 }, uBC: { value: 0 }, uKind: { value: Array.from({ length: 36 }, (_, k) => new THREE.Vector4(...(KIND[k > 32 ? M.cloth : k] ?? [-1, -1, 0, 0]))) }, uAlbB: { value: blank(true) }, uNorB: { value: blank(false) }, uMatB: { value: blank(false) }, uNear: { value: 0 }, uBig: { value: Array.from({ length: LAYERS }, () => new THREE.Vector2(-1, 1)) }, uInfo: { value: Array.from({ length: LAYERS }, () => new THREE.Vector4(1, 1, 0, 0)) }, uMean: { value: Array.from({ length: LAYERS }, () => new THREE.Vector4(1, 1, 1, 1)) } };

export const shared = { time: { value: 0 }, night: { value: 0 }, wet: { value: 0 }, rain: { value: 0 }, sky: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, ground: { value: new THREE.Color('#6b5e48') } };
export const NOISE = `
  float h21(vec2 p){ vec3 q=fract(p.xyx*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
  float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
  float fbm(vec2 p){ return vn(p)*.5+vn(p*2.03+7.)*.3+vn(p*4.1+3.)*.2; }`;

// The street lamps, worked out from where a point is: along the roads that run east and west, along the others, and by the beach.
export const LAMPS = `
  float oneLamp(vec3 p, vec3 n, vec3 L){ vec3 d=L-p; float q=dot(d,d); d*=inversesqrt(q); return (max(dot(n,d),0.)*.86+.14)*smoothstep(-.25,.4,d.y)/(q+5.); }
  vec3 lampA(vec3 p){ return vec3(clamp(floor((p.x+99.)/22.+.5)*22.-99.,-99.,99.),5.95,clamp(floor((p.z-4.3+66.)/44.+.5)*44.-66.,-66.,66.)+4.3); }
  vec3 lampB(vec3 p){ vec3 l=vec3(clamp(floor((p.x-4.3+110.)/44.+.5)*44.-110.,-110.,110.)+4.3,6.05,clamp(floor((p.z+88.)/44.+.5)*44.-88.,-88.,88.)); if((abs(l.x+61.7)<1.&&abs(l.z+44.)<1.)||(abs(l.x-70.3)<1.&&abs(l.z)<1.)) l.y=900.; return l; }
  vec3 lampC(vec3 p){ return vec3(clamp(floor((p.x+80.)/44.+.5)*44.-80.,-80.,96.),6.05,114.4); }
  // The four floodlights of the cricket ground (PITCH in town.js).
  vec3 flood(vec3 p, vec3 n){ vec2 q=(p.xz-vec2(176.,-76.))/vec2(58.,46.); float k=1.-smoothstep(.5,1.,length(q)); if(k<=0.) return vec3(0.); return vec3(1.,.95,.84)*k*.8*(.24+.38*max(dot(n,vec3(-.5,.7,.51)),0.)+.38*max(dot(n,vec3(.5,.7,.51)),0.)+.2*max(dot(n,vec3(0.,.6,-.8)),0.)); }
  vec3 lampLight(vec3 p, vec3 n){ return flood(p,n)+vec3(1.,.67,.36)*42.*(oneLamp(p,n,lampA(p))+oneLamp(p,n,lampB(p))+oneLamp(p,n,lampC(p))); }`;
const SURF = `
  uniform highp sampler2DArray uAlb, uNor, uMat, uAlbB, uNorB, uMatB; uniform float uTex, uTwo, uBC, uNear; uniform vec2 uBig[${LAYERS}]; uniform vec4 uKind[36], uInfo[${LAYERS}], uMean[${LAYERS}];
  // One flat projection a pixel: T and B are the directions across and up the picture.
  void lay(vec3 n, float mode, int along, out vec3 T, out vec3 B){ vec3 a=abs(n);
    if(mode>1.5&&along>0){ vec3 G=vec3(along==1,along==2,along==3); if(dot(G,a)<.75){ a*=1.-G; vec3 N=a.x>a.y&&a.x>a.z?vec3(sign(n.x),0.,0.):a.y>a.z?vec3(0.,sign(n.y),0.):vec3(0.,0.,sign(n.z)); B=G; T=cross(G,N); return; } }
    if(mode>.5&&mode<1.5){ float l=length(n.xz); T=l>.05?vec3(n.z,0.,-n.x)/l:vec3(1.,0.,0.); B=normalize(cross(n,T)); }
    else if(a.y>.7){ T=vec3(1.,0.,0.); B=vec3(0.,0.,-sign(n.y)); }
    else if(a.x>a.z){ T=vec3(0.,0.,-sign(n.x)); B=vec3(0.,1.,0.); }
    else { T=vec3(sign(n.z),0.,0.); B=vec3(0.,1.,0.); } }
  // c: colour and height, r: slope across and up, roughness, shade in the hollows. Read outside every branch that depends on the pixel, so the sizes are chosen right.
  // Right in front of the eye, where one point of a picture would cover more than one on the screen, the same scan is there with twice as many points (only on strong computers).
  void look(vec2 uv, int L, out vec4 c, out vec4 r){ vec3 q=vec3(uv,float(L)); vec2 dx=dFdx(uv), dy=dFdy(uv); c=texture(uAlb,q); r=texture(uNor,q); if(uBC>.5) r.zw=texture(uMat,q).xy; r.xy=(r.xy*2.-1.)*uInfo[L].z;
    if(uNear>0.&&uBig[L].x>-.5){ float w=uNear*(1.-smoothstep(.6,1.4,max(length(dx),length(dy))*1024.)); if(w>.01){ q.z=uBig[L].x; vec4 c2=textureGrad(uAlbB,q,dx,dy), r2=textureGrad(uNorB,q,dx,dy); if(uBC>.5) r2.zw=textureGrad(uMatB,q,dx,dy).xy; r2.xy=(r2.xy*2.-1.)*uBig[L].y; c=mix(c,c2,w); r=mix(r,r2,w); } } }`;
function dress(mat, world) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, air, { uTime: shared.time, uNight: shared.night, uWet: shared.wet, uRain: shared.rain, uSky: shared.sky, uSun: shared.sun, uSunDir: shared.sunDir, uGround: shared.ground }, surf);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float m; varying float vM; varying vec3 vW; varying vec3 vG; varying vec3 vO; varying vec3 vON; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vM = m; vO = position; vON = objectNormal; vec3 wn = objectNormal; vec4 wp = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix*wp; wn = mat3(instanceMatrix)*wn;
        #endif
        wp = modelMatrix*wp; vW = wp.xyz; vG = mat3(modelMatrix)*wn;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vM; varying vec3 vW; varying vec3 vG; varying vec3 vO; varying vec3 vON; uniform float uNight, uWet, uRain; uniform float uTime; uniform vec3 uSky, uSun, uSunDir, uGround;${NOISE}${LAMPS}${SURF}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int mk = int(vM+.5), k = mk&63; vec3 glowing = vec3(0.);
        int pr = 0; if(k>=33&&k<36){ pr=k-32; k=25; }
        float bumpy = 0.; float matRough = .84; float matMetal = .02; float cavity = 1.;
        vec3 wnrm = normalize(vG);
        float openSky=skyShare(vW,wnrm); vec3 lamplit = uNight>.01 ? lampLight(vW,wnrm)*uNight*mix(.10,1.,openSky) : vec3(0.);
        ${world ? `
        // The low edge of a yard or a lawn is ground, not a wall.
        if((k==7||k==2)&&abs(wnrm.y)<.5&&vW.y<.22&&max(abs(vW.x),abs(vW.z))<115.) wnrm=vec3(0.,1.,0.);
        vec3 g = wnrm; float px = max(length(dFdx(vW)),length(dFdy(vW))), fine = 1.-smoothstep(.02,.2,px), mid = 1.-smoothstep(.12,.8,px);
        vec2 p = vW.xz; vec2 side = abs(g.y)>.7 ? p : vec2(dot(p,normalize(vec2(-g.z,g.x)+1e-4)), vW.y);
        // Where a yard or a lawn meets the pavement: the distance to that edge, none along the two roads that were never built. rim: earth and sand trodden over it. soil: red earth in the sand of a yard.
        vec2 rx=abs(mod(p+132.,44.)-22.); float rim=0., soil=0., edgeIn=min(rx.x,rx.y)-6.7; bool town=max(abs(p.x),abs(p.y))<115.;
        if(town&&g.y>.7&&(k==2||k==9)&&abs(edgeIn)<1.7&&!(rx.x<rx.y&&((abs(p.x+66.)<22.&&abs(p.y+44.)<22.)||(abs(p.x-66.)<22.&&abs(p.y)<22.)))) rim=1.-smoothstep(.05,.95,abs(edgeIn)+(fbm(p*1.1)-.42)*1.5+(vn(p*6.3)-.5)*.25);
        if(k==7&&vW.z<112.) soil=.80*smoothstep(.44,.66,fbm(p*.19+23.)*.8+vn(p*1.3)*.2);
        // Which picture, and where on it. old: how much of the drawn pattern is still needed.
        vec4 K=uKind[min(k,35)]; float tx=K.x>-.5?uTex:0., old1=1.-tx, tw=0.; vec3 tNw=vec3(0.); vec4 tA=vec4(1.), tR=vec4(0.,0.,.85,1.), tA2=vec4(1.), tR2=tR; int L1=int(max(K.x,0.)+.1), L2=int(max(K.y,0.)+.1);
        if(uTex>0.){ vec3 T, B; if(k==10&&abs(g.y)<.12) L1=15; lay(g,K.w,mk>>6,T,B); vec2 q=vec2(dot(vW,T),dot(vW,B)), uv=q*uInfo[L1].xy; look(uv,L1,tA,tR);
          if(uTwo>.5){ bool turn=k==1||k==2||k==7||k==9||k==18||k==19; const mat2 R=mat2(.7986,.6018,-.6018,.7986);
            // The second picture breaks up the repeat of the first: cracked tar, bare earth, wet sand, damp and rust.
            if(k==7&&vW.z<112.) L2=4; if(k==4&&g.y>.6) L2=L1;
            vec2 u2=(turn?R*q:q)*uInfo[L2].xy*(L1==L2?.87:1.)+vec2(.37,.61); look(u2,L2,tA2,tR2); if(turn) tR2.xy=tR2.xy*R;
            float big=fbm(p*.045+vec2(3.,17.)), m2=0.;
            if(k==1||k==18||k==19) m2=smoothstep(.55,.66,big);
            else if(k==2) m2=max(.92*smoothstep(.60,.74,fbm(p*.21+50.)*.8+big*.25),.95*rim);
            else if(k==4) m2=.62*smoothstep(.60,.84,fbm(side*vec2(.42,.17)+9.)+.30*(1.-smoothstep(.1,1.3,vW.y)));
            else if(k==7) m2=vW.z<112.?soil:smoothstep(124.,136.,vW.z+(big-.5)*16.+(vn(p*.9)-.5)*2.5);
            else if(k==9) m2=smoothstep(.56,.74,fbm(p*.13+5.))*.55;
            else if(k==13) m2=smoothstep(.5,.72,fbm(side*vec2(.9,.3)+4.)+.12*vn(vec2(side.x*9.,side.y*.8)));
            tw=K.y<-.5?0.:smoothstep(.36,.64,m2*1.28-.14+(tA2.a-tA.a)*.35*step(.02,m2)*step(m2,.98)); if(k==7) tw=clamp(m2+(tA2.a-tA.a)*.5*m2*(1.-m2)*4.,0.,1.); tR=mix(tR,tR2,tw); }
          tNw=(T*tR.x+B*tR.y)*tx*(k==0?.35:1.); fine*=old1; }
        // Pits in the road: 0 in the middle, 1 at the rim, carried in the colour. The rim is the road itself, so it has no edge.
        float pit=0.; if(k==18){ pit=1.-smoothstep(.42,.68,diffuseColor.r+(vn(p*3.1)-.5)*.5+(vn(p*13.)-.5)*.14); diffuseColor.rgb=vec3(.109,.102,.107); k=1; }
        float worn=0.; if(k==19){ worn=.9*smoothstep(.60,.80,vn(p*1.9)*.45+vn(p*7.)*.22+vn(p*23.)*.15+(1.-tA.a)*.30*tx); }
        // UE5-style subtle ground-contact AO grounding walls, porches and structures into the earth
        if(abs(g.y)<.55&&k!=5&&k!=7&&k!=11&&k!=14&&k!=1&&k!=19){ cavity *= mix(.76, 1., smoothstep(.02, .52, vW.y)); }
        if(k==1||k==19){
          // Weathered tropical asphalt: tyre-polished lanes, oil, dust at the sides. The stones and cracks come from the scans.
          vec3 mark=diffuseColor.rgb; if(k==19) diffuseColor.rgb=vec3(.109,.102,.107);
          float n=fbm(p*.22), agg=.46; if(uTex<1.) agg=vn(p*28.)*.6+vn(p*78.+19.)*.4;
          diffuseColor.rgb*=(.62+.38*n)*1.40*(1.-.28*fine*(agg-.46));
          diffuseColor.rgb=mix(diffuseColor.rgb,uMean[0].rgb*(.62+.42*n),K.z*tx);
          diffuseColor.rgb*=1.-.18*smoothstep(.55,.8,vn(p*.09+11.));
          matRough = mix(.86, .72, n);
          if(uTex<1.) bumpy=fine*vn(p*48.)*.0065;
          vec2 ax=abs(mod(p+132.,44.)-22.); float u=min(ax.x,ax.y), far=max(ax.x,ax.y);
          if(max(abs(p.x),abs(p.y))<115.5&&u<5.02&&far>5.){
            float al=ax.x<ax.y?p.y:p.x, one=(ax.x<ax.y?floor((p.x+132.)/44.)+31.*step(22.,mod(p.x+132.,44.)):9.+floor((p.y+132.)/44.)+31.*step(22.,mod(p.y+132.,44.))), e=vn(p*5.);
            float track=exp(-pow((abs(u-2.5)-.86)/.36,2.));
            diffuseColor.rgb*=1.-.10*mid*track*(.4+vn(vec2(u*2.,al*.13)));
            matRough -= track*.14*mid;
            diffuseColor.rgb*=1.-(.24+.3*(.5-tA.a)*tx)*mid*exp(-pow((u-2.5)/.34,2.))*smoothstep(.42,.8,vn(vec2(al*.42,u*1.7+one*7.)));
            float left=smoothstep(.24,.46,vn(p*3.1)*.55+e*.35+(tA.a-.5)*.7*tx);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.64,.57),mid*(1.-smoothstep(.05,.075,abs(u-4.38)))*step(9.,far)*left*.80*step(pit,.01));
            // Rubber left where everyone brakes for the crossing.
            diffuseColor.rgb*=1.-.22*mid*smoothstep(19.,10.,far)*smoothstep(5.,8.5,far)*exp(-pow((abs(u-2.5)-.78)/.13,2.))*smoothstep(.45,.7,vn(vec2(al*.16+one*3.,u*.8+one)));
            float sandEdge=smoothstep(3.7,5.15,u+(fbm(p*.8)-.5)*1.5+(.5-tA.a)*1.1*tx)*.62*smoothstep(5.,9.,far+(fbm(p*.7+4.)-.5)*3.);
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.40,.31,.20)*(.72+.5*e),sandEdge);
            matRough = mix(matRough, .95, sandEdge);
          }
          if(k==19){ diffuseColor.rgb=mix(mark*(.80+.12*n),diffuseColor.rgb,worn*mid); matRough=mix(.62,matRough,worn); tNw*=.45+.55*worn; }
          if(pit>0.){ float deep=smoothstep(.35,1.,pit); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.125,.088,.060)*(.5+.75*vn(p*9.))*(.8+.4*vn(p*31.)),smoothstep(.1,.55,pit)); cavity*=1.-.42*smoothstep(0.,.3,pit)*(1.-deep*.45); bumpy-=pit*.055; matRough=mix(matRough,.96,pit); }
        }
        else if(k==2){
          // Natural botanical tropical grass, muted realistic palette, damp earth showing through
          float n=fbm(p*.13), c=vn(p*2.3);
          diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.58)*mix(vec3(.45,.48,.29),vec3(.88,.79,.46),n);
          diffuseColor.rgb=mix(diffuseColor.rgb,uMean[2].rgb*mix(vec3(.80,.80,.80),vec3(1.30,1.12,1.1),n),K.z*tx);
          diffuseColor.rgb*=1.+mid*(c-.5)*mix(.44,.20,tx);
          if(uTex<1.){ float b=vn(p*vec2(9.,11.)), e=vn(mat2(.8,.6,-.6,.8)*p*vec2(31.,23.)), micro=vn(p*68.); diffuseColor.rgb*=1.+fine*((b-.5)*.40+(e-.5)*.58+(micro-.5)*.25); bumpy=old1*mid*c*.06+fine*(b*.038+e*.022+micro*.008); }
          diffuseColor.rgb*=.84+.32*vn(p*.031+9.);
          float dirt=mid*smoothstep(.70,.88,fbm(p*.4+50.))*.60*(1.-tx*uTwo);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.31,.21,.12)*(.8+.4*c),dirt);
          cavity*=mix(.86,1.,c*.5+.5);
          matRough=.93;
        }
        else if(k==3){
          // Sri Lankan Calicut terracotta roof tiles with tropical moss
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.42,.38,.2))),.22)*(.60+.44*fbm(side*.7));
          diffuseColor.rgb=mix(diffuseColor.rgb,uMean[11].rgb,K.z*tx);
          float one=.5, r=1.; if(uTex<1.){ float row=vW.y*3.2, col=side.x*3.8; r=fract(row); float c=abs(fract(col)-.5)*2., wave=cos(fract(col)*6.2832)*.5+.5; one=h21(floor(vec2(col,row)));
            float lip=smoothstep(0.,.24,r), trough=.68+.32*(1.-c*c);
            diffuseColor.rgb*=mix(1.,(.46+.54*lip)*trough*(1.+(one-.5)*.45),mid*old1);
            cavity*=mix(1.,.74+.26*lip*trough,mid*old1);
            bumpy=old1*mid*(.048*wave-.04*r); }
          float moss=mix(.66,.5,tx)*smoothstep(.47,.80,fbm(p*.55+9.)*.8+(one*.18*mid+(1.-r)*.14)*old1+(.5-tA.a)*.5*tx);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.065,.082,.048),moss);
          matRough=mix(.54, .92, moss);
        }
        else if(k==4){
          // Weathered lime-plaster stucco: rising tropical damp, rain streaks
          float n=fbm(side*.8), s=vn(vec2(side.x*7.,3.+g.x*5.));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.16)*(.83+.21*n);
          float wall=step(abs(g.y),.6);
          diffuseColor.rgb*=1.-wall*mix(.20,.15,tx)*smoothstep(.58,.95,s)*smoothstep(.2,.8,vn(vec2(side.x*2.,side.y*.5+7.)));
          float low=1.-smoothstep(.10,1.25,vW.y+vn(side*2.)*.7+vn(side*9.)*.16+(tA.a-.5)*.5*tx);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.42,.41,.30),wall*low*mix(.74,.62,tx));
          // Red earth thrown up by the rain.
          float mud=wall*(1.-smoothstep(.12,.62,vW.y+(vn(side*vec2(3.,5.))-.5)*.42+(vn(side*17.)-.5)*.16)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.145,.075),mud*.50);
          if(uTex<1.) bumpy=old1*mid*fbm(side*3.1)*.016;
          matRough=mix(.86, .95, low*.3);
        }
        else if(k==5){
          // UE5 Architectural window glass: crisp Fresnel reflection, interior parallax depth, multi-temperature warm rooms at night
          float own=diffuseColor.r; vec3 v=normalize(cameraPosition-vW); float f=pow(1.-abs(dot(v,g)),3.6);
          float interior=vn(side*1.8+v.xz*1.1);
          vec3 skyRef=mix(vec3(.02,.038,.052), uSky*.85+vec3(.12,.16,.20), .18+.72*f);
          diffuseColor.rgb=mix(skyRef, vec3(.28,.40,.50), .12*interior);
          float lit=step(.4,own); vec3 bulb=mix(vec3(1.,.74,.38),vec3(1.,.56,.22),fract(own*13.7));
          glowing=bulb*uNight*lit*(1.55+.40*interior);
          matRough=.06; matMetal=.18;
        }
        else if(k==6){
          // Weathered tropical timber & planks with deep groove cavity
          if(uTex<1.){ float grain=vn(vec2(side.x*9.,side.y*1.4)+vn(side*2.2)*2.1), plank=smoothstep(.0,.038,abs(fract(side.x*2.4)-.5));
            diffuseColor.rgb*=mix(1.,(.65+.44*grain)*mix(.72,1.,plank),old1);
            cavity*=mix(1.,mix(.74,1.,plank),old1);
            bumpy=fine*(grain*.009-(1.-plank)*.010); }
          diffuseColor.rgb*=mix(1.,.80+.32*vn(side*.9),tx);
          matRough=.80;
        }
        else if(k==7){
          // Coastal Sri Lankan beach sand, animated wet tide wash near shore
          vec2 u=mat2(.8,.6,-.6,.8)*p;
          diffuseColor.rgb=mix(diffuseColor.rgb,uMean[5].rgb,K.z*tx*step(.4,diffuseColor.r));
          diffuseColor.rgb*=.79+.25*fbm(u*.3); if(soil>0.) diffuseColor.rgb=mix(diffuseColor.rgb,uMean[4].rgb*1.5*step(.5,tx)+vec3(.36,.17,.08)*step(tx,.5),soil*(.55-.35*tx*uTwo));
          if(uTex<1.){ vec2 w=mat2(.28,.96,-.96,.28)*p; float ripple=fbm(u*2.1+fbm(w*.9)*2.), grit=vn(u*48.)*.5+vn(w*92.)*.5;
            diffuseColor.rgb*=1.+fine*(grit-.5)*.38+old1*mid*((ripple-.5)*.24+(vn(w*5.3)-.5)*.09); bumpy=old1*mid*ripple*.062+fine*vn(u*8.)*.016; }
          float tideWash=sin(uTime*.72+vW.x*.05)*1.4;
          float shore=smoothstep(127.0,137.5,vW.z+fbm(p*.25)*2.4+tideWash*.6);
          diffuseColor.rgb*=1.-shore*mix(.42,.22,tx*uTwo);
          bumpy*=1.-shore*.6; tNw*=1.-shore*.7;
          matRough=mix(.92, .14, shore);
        }
        else if(k==8){
          float n=vn(vW.xz*3.+vW.y*4.); diffuseColor.rgb*=.50+.70*n; diffuseColor.rgb*=1.+fine*(vn(vW.xz*18.+vW.yy*14.)-.5)*.80;
          bumpy=mid*n*.06; matRough=.58;
        }
        else if(k==9){
          // Concrete sidewalk slabs & kerbs: joints, tropical stains, chipped painted kerbs
          diffuseColor.rgb*=.73+.27*fbm(p*.5);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33)))*vec3(1.06,1.,.90),K.z*tx);
          if(uTex<1.){ vec2 q=fract(p/1.5); float j=min(min(q.x,1.-q.x),min(q.y,1.-q.y)), joint=smoothstep(.0,.038,j), flat1=old1*mid*step(.7,g.y);
            diffuseColor.rgb*=mix(1.,.62+.38*joint,flat1); cavity*=mix(1.,.74+.26*joint,flat1);
            bumpy=flat1*smoothstep(0.,.032,j)*.018; }
          vec2 ax=abs(mod(p+132.,44.)-22.); float u=min(ax.x,ax.y), al=max(ax.x,ax.y);
          diffuseColor.rgb*=.8+.3*vn(p*.7); float blown=smoothstep(0.,.75,rim)*(.80+.20*smoothstep(.3,.7,vn(p*.33+3.)));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.17,.12),.36*mid*smoothstep(.62,.86,fbm(p*1.3+21.)));
          if(u<5.2&&al<15.&&al>5.&&vW.y>-.05&&max(abs(p.x),abs(p.y))<116.){
            float q2=step(.5,fract(al*.5));
            diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085),vec3(.84,.82,.76),q2)*(.75+.3*vn(p*7.+vW.y*9.)),mid*.86*smoothstep(.12,.34,vn(p*4.+vW.y*5.)));
          }
          // Sand carried out of the yards, thickest in the joints.
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.33,.205,.10)*(.72+.35*vn(p*9.)+.2*vn(p*31.)),blown*(.95-.30*smoothstep(.5,1.,tA.a)*tx)); matRough=mix(.88,.96,blown);
        }
        else if(k==10&&uTex==1.){ diffuseColor.rgb*=.80+.34*vn(side*vec2(2.,.7)); matRough=.95;
          // Plaited palm leaves laid in rows from the eaves up, each row over the one below, gone grey where the weather gets at them.
          float ln=length(g.xz); if(ln>.12&&abs(g.y)>.12){
            float al=dot(vW.xz,vec2(-g.z,g.x)/ln), up=vW.y/ln, r=up/.27+(vn(vec2(al*1.7,floor(up*.7)))-.5)*.22+(vn(vec2(al*15.,floor(up*2.)))-.5)*.34+(vn(vec2(al*41.,3.))-.5)*.30*fine, row=floor(r), f=r-row;
            float lap=al/1.15+h21(vec2(row,7.)), leaf=floor(lap), one=h21(vec2(leaf,row)), rib=abs(fract((al+f*.16*(mod(row,2.)<1.?1.:-1.))*17.)-.5)*2.;
            float under=smoothstep(.55,1.,f), lit=1.-smoothstep(0.,.16,f);
            diffuseColor.rgb*=mix(1.,(.80+.42*one)*(1.-.50*under)*(1.+.14*lit)*mix(1.,.62+.46*rib,fine),mid);
            float grey=smoothstep(.36,.68,fbm(vec2(al,up)*.55+5.)*.8+one*.22)*step(0.,g.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.36,.46,.18)))*vec3(1.05,.98,.86),grey*.72);
            cavity*=1.-.25*under*mid; tNw+=(vec3(g.x,0.,g.z)/ln)*mid*(lit*.35-under*.20)*tx; } }
        else if(k==10){
          // Woven cadjan palm thatch
          if(abs(g.y)<.12||abs(g.y)>.95){
            float up=step(.95,abs(g.y)); vec2 w=side*mix(vec2(7.,8.5),vec2(17.,21.),up);
            float row=floor(w.y), dir=mod(row,2.)<1.?1.:-1., f=fract(w.y), s=fract(w.x+dir*f*.9), edge=smoothstep(0.,.14,s)*smoothstep(1.,.8,s)*smoothstep(0.,.1,f)*smoothstep(1.,.86,f);
            diffuseColor.rgb*=(.82+.42*h21(vec2(floor(w.x+dir*f*.9),row)))*mix(1.,mix(.40,.70,up)+mix(.60,.30,up)*edge,mix(mid,fine,up));
            diffuseColor.rgb*=.86+.22*vn(side*vec2(2.,.7)); bumpy=mid*edge*.042*(1.-up*.7);
            cavity*=mix(.82,1.,edge);
          } else {
            float r=fract(vW.y*3.4+vn(side*3.)*.35);
            diffuseColor.rgb*=(.55+.5*r)*(.7+.5*vn(vec2(side.x*16.,vW.y*3.)));
            bumpy=fine*r*.014;
          }
          matRough=.95;
        }
        else if(k==13){
          // Corrugated galvanized zinc roofs with crisp metallic sheen vs matte oxidized rust
          float old=smoothstep(.5,.78,fbm(side*vec2(1.3,.5)+4.)+.12*vn(vec2(side.x*9.,side.y*.8)))*(1.-tx*uTwo);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.28)*(.82+.28*fbm(side*.6));
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.105,.05)*(.7+.6*vn(side*7.)),old*.80);
          if(uTex<1.){ float c=side.x*6.2832*5.2, sheet=step(.965,fract(side.x*.82)); diffuseColor.rgb*=mix(1.,mix(1.,.78+.22*sin(c),mid)*(1.-.36*sheet*mid),old1); bumpy=old1*mid*sin(c)*.020; }
          old=max(old,tw); matMetal=mix(.55, .04, old); matRough=mix(.42, .91, old);
        }
        else if(k==15||k==16||k==17){ diffuseColor.rgb=mix(diffuseColor.rgb,uMean[L1].rgb*(k==17?1.25:.92),K.z*tx)*(.74+.44*vn(vec2(side.x+p.x*.3,side.y)*(k==17?.7:1.3))); if(k==16&&uTex<1.){ float r=fract(vW.y*5.5+vn(side*4.)*.25); diffuseColor.rgb*=mix(1.,.74+.3*r,old1*mid); bumpy=old1*mid*r*.012; } matRough=.92; }
        else if(k==21){ // iron with old paint: bars, rails, locks
          float chip=smoothstep(.62,.70,vn(vec2(p.x*9.+p.y*9.,vW.y*14.))*.6+vn(vec2(p.x*31.+p.y*31.,vW.y*37.))*.3+.16*(1.-smoothstep(.2,.6,vW.y))); diffuseColor.rgb*=.80+.3*vn(vec2(p.x*3.+p.y*3.,vW.y*2.)); diffuseColor.rgb=mix(diffuseColor.rgb*.8,vec3(.17,.075,.035),chip*.85); matRough=mix(.44,.88,chip); matMetal=mix(.45,.08,chip); }
        else if(k==11){ glowing=vec3(1.,.74,.36)*(.28+3.8*uNight); matRough=.16; }
        else if(k==12){
          vec2 q=vec2(side.x*3.2,vW.y*2.1), f=fract(q); float r=h21(floor(q)), goods=step(.1,f.y)*step(f.y,.4+.45*r)*step(.07,f.x)*step(f.x,.93)*mid;
          vec3 c=.5+.5*cos(6.283*(floor(r*7.)/7.+vec3(0.,.33,.67))); float lab=step(.3,fract(f.y*2.2))*step(.22,f.x)*step(f.x,.78);
          c=mix(mix(vec3(dot(c,vec3(.33))),c,.62),vec3(.92,.88,.78),lab*(.35+.5*step(.5,h21(floor(q)+3.))));
          diffuseColor.rgb=mix(vec3(.07,.05,.04)+.1*step(f.y,.08)*mid,c*.27*(.7+.3*smoothstep(0.,.25,min(f.x,1.-f.x)*2.)),goods);
          glowing=(diffuseColor.rgb*.62+vec3(.012,.008,.004))*(vec3(1.,.74,.42)*uNight*1.25+vec3(.42,.40,.38)*(1.-uNight))*(.55+.45*f.y);
          matRough=.70;
        }
        else if(k==14){ lamplit*=.2; glowing=diffuseColor.rgb*(vec3(.17,.165,.155)*(1.-uNight)+vec3(1.,.82,.56)*uNight*.44); matRough=.82; }
        // Painted posts, boards and beams: grime that ran down, hands and splashed earth near the ground.
        if((k==0||k==6)&&abs(g.y)<.6){ float w1=(p.x+p.y)*1.3; diffuseColor.rgb*=1.-.20*mid*smoothstep(.48,.80,vn(vec2(w1*8.,vW.y*.8))*.7+vn(vec2(w1*2.,vW.y*2.2))*.3);
          float foot=1.-smoothstep(.10,.75,vW.y+(vn(vec2(w1*4.,vW.y*5.))-.5)*.5); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.25,.15,.085)*(.6+.5*dot(diffuseColor.rgb,vec3(.33))),foot*.46); }
        // The scan goes over the colour before the rain makes things wet. The second picture keeps its own colours where it is earth, moss or rust.
        if(tx>0.){ vec3 c1=diffuseColor.rgb*min(tA.rgb/uMean[L1].rgb,vec3(3.)); if(k==3) c1*=.55+.45*tA.rgb/uMean[L1].rgb; if(k==0) c1=mix(diffuseColor.rgb,c1,.5);
          if(tw>0.){ vec3 r2=min(tA2.rgb/uMean[L2].rgb,vec3(3.)); c1=mix(c1, k==2||k==13?tA2.rgb*(k==2?1.35:1.5):k==4?mix(diffuseColor.rgb*r2,tA2.rgb,.22):k==7&&L1!=L2?mix(diffuseColor.rgb*r2,tA2.rgb,.6):diffuseColor.rgb*r2, tw); }
          if(pit>0.) c1=mix(c1,diffuseColor.rgb*(.6+.8*tA.a),pit*tx);
          diffuseColor.rgb=mix(diffuseColor.rgb,c1,tx); matRough=mix(matRough,mix(matRough,tR.z,k==7||k==13?.4:.8),tx); cavity*=mix(1.,tR.w,tx*(k==0?.35:.75)); }
        // Rain darkens exposed surfaces, creates glossy wet sheen & concentric rippling mirror puddles.
        if(uWet>.01&&k!=14){
          float up=smoothstep(.55,.9,g.y)*uWet;
          diffuseColor.rgb*=1.-up*(k==2?.12:k==7?.34:.36);
          matRough = mix(matRough, max(.10, matRough*.32), up*(k==2?.25:1.));
          if(k==1||k==9||k==19){
            float pool=max(smoothstep(.48,.61,fbm(p*.23+5.)+(.5-tA.a)*.10*tx),smoothstep(.12,.45,pit))*up; tNw*=1.-pool*.94;
            vec3 e=normalize(cameraPosition-vW);
            float rip=0.;
            if(uRain>.02&&pool>.05&&fine>.05){
              vec2 rc=p*2.6, ri=floor(rc), rf=fract(rc)-.5;
              float rh=h21(ri), rt=fract(uTime*1.35+rh*6.283);
              float rd=length(rf-(vec2(rh,fract(rh*17.3))-.5)*.45);
              rip=sin((rd-rt*.52)*54.)*exp(-rd*9.)*(1.-rt)*smoothstep(.0,.08,rt)*uRain*fine*pool;
            }
            float drop=(vn(p*11.+uTime*vec2(5.,-4.))-.5)*.16*uRain*fine+rip*.38;
            float low=pow(1.-clamp(e.y+drop,0.,1.),3.);
            diffuseColor.rgb*=1.-.54*pool;
            matRough = mix(matRough, .035, pool);
            glowing+=uSky*(.06+.6*low)*(.28*up+.72*pool);
            bumpy = mix(bumpy, rip*.0045, pool);
          }
        }
        // Street lamps draw glistening reflections on smooth & wet roads.
        if(uNight>.01&&(k==1||k==9||k==19)&&g.y>.7){
          vec3 e=normalize(cameraPosition-vW); float ro=(vn(p*19.)-.5)*.1*fine; vec3 m2=reflect(-e,normalize(vec3(ro,1.,ro))); float s=0.;
          vec3 L[3]; L[0]=lampA(vW); L[1]=lampB(vW); L[2]=lampC(vW);
          vec3 edge=vec3(1.-smoothstep(6.5,11.,abs(L[0].x-vW.x)),1.-smoothstep(14.,22.,abs(L[1].z-vW.z)),1.-smoothstep(14.,22.,abs(L[2].x-vW.x)));
          for(int i=0;i<3;i++){ vec3 l=normalize(L[i]-vW); float side2=dot(normalize(vec3(m2.z,0.,-m2.x)+1e-5),l), up1=m2.y-l.y; s+=exp(-side2*side2*(165.-95.*uWet)-up1*up1*(9.-5.*uWet))/(1.+.004*dot(L[i]-vW,L[i]-vW))*step(L[i].y,100.)*edge[i]; }
          glowing+=vec3(1.,.66,.34)*s*uNight*(.045+.97*uWet)*(k==9?.5:1.);
        }
        ` : `
        // The same scans on things that move, laid on in their own space.
        vec4 K=uKind[min(k,35)]; float tx=K.x>-.5?uTex:0.; vec3 tT, tB; vec4 tA, tR=vec4(0.,0.,.85,1.); vec3 oX=dFdx(vO), oY=dFdy(vO); int L1=int(max(K.x,0.)+.1); lay(normalize(vON+1e-5),K.w,mk>>6,tT,tB); vec2 oP=vec2(dot(vO,tT),dot(vO,tB));
        if(uTex>0.){ look(oP*uInfo[L1].xy,L1,tA,tR); if(tx>0.){ diffuseColor.rgb*=mix(vec3(1.),min(tA.rgb/uMean[L1].rgb,vec3(3.)),tx*(k==0?.4:.9)); cavity*=mix(1.,tR.w,tx*.6); } }
        float rustAmt = 0.; float paintDust = 0.; float tyreDust = 0.; float hideRidge = 0.;
        vec3 ev = normalize(cameraPosition - vW);
        if(k==11){ glowing=diffuseColor.rgb*(.28+3.8*uNight); }
        else if(k==23){
          // Prismatic Fresnel headlamp / tail-lamp reflector glass with bright filament core & daytime glint
          float rib = (.65 + .35 * sin((vO.x + vO.z) * 190.) * sin(vO.y * 230.));
          float core = pow(max(0., abs(dot(ev, wnrm))), 2.2);
          float fresL = pow(max(0., 1. - abs(dot(ev, wnrm))), 3.5);
          diffuseColor.rgb *= .84 + .26 * rib;
          glowing = diffuseColor.rgb * (.16 + 3.65 * uNight) * (.68 + .58 * core) * (.85 + .15 * rib) + uSky * fresL * .22 * (1. - uNight * .7);
        }
        // Undercarriage / wheel-arch contact AO on vehicles & props
        if(k==20||k==29||k==30||k==31||k==32){ cavity *= mix(.78, 1., smoothstep(.05, .55, vO.y)); }
        // Old paint: chalky, scratched, eaten by rust from below with tactile blistered bump relief and dusty foot.
        if(k==31){
          vec2 u=vec2(vO.x*.8+vO.z,vO.y+vO.x*.35); float low=1.-smoothstep(.3,1.,vO.y), f=fbm(u*4.6+3.)+.2*(vn(u*29.)-.5)+.1*(vn(u*83.)-.5), r=smoothstep(.585-.13*low,.635-.1*low,f), rim=smoothstep(.5-.13*low,.6-.12*low,f)*(1.-r), l=dot(diffuseColor.rgb,vec3(.3,.5,.2));
          vec3 c=mix(vec3(l),diffuseColor.rgb,.7)*(.72+.42*vn(u*2.1+7.))+.03*vn(u*13.);
          float cut=step(.988,vn(vec2(u.x*7.+u.y*3.,u.y*210.)))*step(.6,vn(u*3.+20.));
          c=mix(c,vec3(.56,.54,.50),cut*.65); c=mix(c,c*vec3(.62,.5,.4),rim);
          c=mix(c,vec3(.21,.075,.028)*(.55+1.1*vn(u*19.)),r);
          diffuseColor.rgb=mix(c,vec3(.33,.25,.16),low*.34*(.5+.8*vn(u*8.)));
          rustAmt = r; bumpy = (rim*.0038 - r*.0048 + vn(u*64.)*.002*r);
        }
        // UE5 Automotive Clearcoat dual-lobe Fresnel sheen, metallic micro-flake, subtle orange-peel normal & coastal lower-body road dust (k==30)
        if(k==30){
          float px=length(fwidth(vO)), nearP=1.-smoothstep(.002,.02,px);
          // Solid colour, bleached a little by sun and salt; red dust that lies on top and climbs up from the road, thrown up in splashes behind the wheels.
          vec2 u=vec2(vO.x*.7+vO.z,vO.y+vO.x*.3); float low=1.-smoothstep(.22,.82,vO.y), up=smoothstep(.55,.95,vON.y), worn=fbm(u*2.3+5.), spl=smoothstep(.70,.80,vn(u*85.)*.6+vn(u*190.)*.25+low*.16);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.3,.5,.2))),.02+.08*worn)*(.95+.09*worn);
          paintDust=clamp(low*low*(.16+.16*fbm(u*3.1+11.))+up*.05*(.4+worn)+nearP*spl*low*.42,0.,.6)*(1.-uWet*.55);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.125,.07),paintDust);
          bumpy=nearP*(vn(oP*17.)-.5)*.00035;
          vec3 halfV=normalize(ev+uSunDir);
          float ccFres=pow(max(0.,1.-max(dot(ev,wnrm),0.)),4.5);
          float ccSpec=pow(max(dot(wnrm,halfV),0.),150.)*.82*(1.-uNight*.85)*(1.-paintDust*1.6);
          float wetTop=uWet*smoothstep(.45,.88,wnrm.y);
          glowing += (uSky*ccFres*(.24+.20*wetTop)*(1.-uNight*.65) + uSun*ccSpec)*cavity;
        }
        // Vulcanized rubber tyres: sculpted chevron tread blocks, drainage grooves, molded sidewall bead rings & road dust (k==32)
        if(k==32){
          float px=length(fwidth(vO)), nearT=1.-smoothstep(.002,.025,px);
          vec3 on=normalize(vON + vec3(1e-5));
          float ang=atan(vO.y,vO.z + 1e-6), rad=length(vO.yz);
          float tread=smoothstep(.35,.72,1.-abs(on.x));
          float chev=sin(ang*26.+abs(vO.x)*52.)*.5+.5;
          float chan=smoothstep(.14,.32,abs(fract(vO.x*22.)-.5));
          float block=smoothstep(.25,.65,chev)*chan;
          float sideRing=sin(rad*155.)*.5+.5;
          float sideRib=sin(ang*44.)*.5+.5;
          float pat=mix(sideRing*.55+sideRib*.25, block, tread);
          float grit=vn(vec2(ang*14.,vO.x*45.+rad*30.));
          tyreDust=clamp((1.-block)*tread*.55 + (1.-tread)*smoothstep(.55,.85,rad*2.5)*.22 + grit*.22, 0., 1.);
          diffuseColor.rgb=mix(diffuseColor.rgb*(.74+.32*pat), vec3(.34,.30,.24), tyreDust*.34);
          cavity*=mix(.72, 1., pat*.7+.3);
          bumpy=nearT*(tread*(block-.5)*.0048 + (1.-tread)*(sideRing*.0014+sideRib*.0006));
        }
        // Pebbled satin leather: seats, motorbike/bicycle saddles, shoes, grips (k==29)
        if(k==29){
          float px=length(fwidth(vO)), nearL=1.-smoothstep(.0015,.014,px);
          float grain=mix(vn(oP*250.)*.65+vn(oP*105.)*.35,.5,tx);
          float crease=vn(oP*24.);
          diffuseColor.rgb*=1.+nearL*(grain-.5)*.14+(crease-.5)*.10;
          bumpy=nearL*grain*.00085;
          float lFres=pow(max(0.,1.-max(dot(ev,wnrm),0.)),3.5);
          glowing+=diffuseColor.rgb*uSky*lFres*.08*(1.-uNight*.7);
        }
        // Living things: fur, cloth with folds, skin, hair and thick hide. bumpy is the height of the surface, in metres.
        float grainy=0.; if(k>=24&&k<29){ float px=length(fwidth(vO)); grainy=1.-smoothstep(.0015,.012,px); float far=1.-smoothstep(.01,.06,px);
          if(k==24){
            // A short coat that lies back and down: fine hairs in little locks, side by side with a second set where the body faces forwards or up.
            vec3 fn=abs(normalize(vON+1e-5)); float al=vO.y+vO.z, cr=vO.y-vO.z, lie=smoothstep(.35,.75,fn.x), lock=vn(vec2(cr*46.+vO.x*30.,al*21.)), sw=(lock-.5)*.010;
            float hs=vn(vec2((cr+sw)*430.,al*46.))*.6+vn(vec2((cr+sw)*190.,al*30.+7.))*.4, hx=vn(vec2((vO.x+sw)*600.,al*46.))*.6+vn(vec2((vO.x+sw)*260.,al*30.+7.))*.4, h=mix(hx,hs,lie);
            bumpy=(h*.0008+lock*.0006)*grainy;
            diffuseColor.rgb*=1.+grainy*(h-.5)*.46+far*(lock-.5)*.20+far*(vn(vO.zy*9.+vO.x*5.)-.5)*.12;
            float furRim=pow(max(0.,1.-abs(dot(ev,wnrm))),3.1);
            float backSun=.35+.65*max(0.,dot(-ev,uSunDir));
            glowing+=diffuseColor.rgb*(uSun*.26*backSun+uSky*.12)*furRim*(1.-uNight*.8);
          }
          else if(k==25){ if(pr>0){ vec2 w=vec2(atan(vO.x,vO.z)*.15,vO.y);
              if(pr==1){ vec2 g=w/.062, id=floor(g), c=fract(g)-.5-(vec2(h21(id),h21(id+7.))-.5)*.34; float d=length(c), t=atan(c.x,c.y)+h21(id+3.)*6., fl=smoothstep(.05,-.02,d-.3*(.62+.38*cos(5.*t))), lf=smoothstep(.04,-.02,length((fract(g+.5)-.5)*vec2(1.,2.3))-.24); vec3 A=h21(id+11.)>.5?vec3(.9,.86,.72):vec3(.86,.42,.12); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.35,.6,.4)+vec3(.0,.05,.02),lf*far); diffuseColor.rgb=mix(diffuseColor.rgb,mix(A,vec3(.75,.5,.05),smoothstep(.09,.05,d)),fl*far); }
              else if(pr==2){ vec2 q=abs(fract(w/.045)-.5); float l=smoothstep(.36,.4,q.x)*.5+smoothstep(.36,.4,q.y)*.5; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.78),l*.62*far); }
              else { float l=smoothstep(.3,.36,abs(fract(w.x/.028)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.86,.8),l*.6*far); } }
            float a=vO.x*13.+vO.z*11., f=vn(vec2(a+vO.y*2.2,vO.y*3.4-a*.2))+.45*vn(vec2(a*2.3-vO.y*7.,vO.y*6.+a*.4+4.));
            float weave=tx<1.?mix(vn(oP*vec2(400.,440.)),.5,tx):.5;
            bumpy=(f*.016*far)+(weave*.00085*grainy);
            diffuseColor.rgb*=(1.+far*(f-.72)*.20)*(1.+grainy*(weave-.5)*.16);
            if(uWet>.01){ float wCloth=smoothstep(.35,.85,wnrm.y)*uWet; diffuseColor.rgb*=1.-wCloth*.28; }
            float rimC=pow(max(0.,1.-abs(dot(ev,wnrm))),3.4);
            glowing+=diffuseColor.rgb*uSky*rimC*.09*(1.-uNight*.72);
          }
          else if(k==26){
            // UE5 Pre-Integrated Skin: melanin micro-variation, micro-pore relief, dual-lobe warm SSS terminator wrap & backlit ear/cheek glow
            float n=vn(oP*38.), pore=vn(oP*430.)*.65+vn(oP*170.+7.)*.35;
            diffuseColor.rgb*=1.+grainy*(n-.5)*.11;
            bumpy=grainy*.0005*pore;
            float ndl=dot(wnrm,uSunDir);
            float sss=smoothstep(-.52,.34,ndl)*(1.-smoothstep(.20,.92,ndl));
            float rimS=pow(max(0.,1.-abs(dot(ev,wnrm))),3.6)*(.4+.6*max(0.,dot(-ev,uSunDir)));
            // sunlight that comes back out of the skin: only as much as the place has sky
            glowing=diffuseColor.rgb*mix(vec3(.022,.012,.009),vec3(.11,.040,.021),openSky)*(1.-.65*uNight)*(1.+(1.25*sss+rimS*.9)*openSky);
          }
          else if(k==28){
            // Elephant / thick hide: deep leather wrinkles with dusty earth crevice fill & waxy ridge relief
            vec2 u=vec2(vO.z*9.+vO.x*7.,vO.y*13.); vec2 e=vec2(vn(u*.7),vn(u*.7+9.));
            float a=abs(vn(u+e*1.6)-.5), d=abs(vn(u*vec2(2.7,2.1)+e.yx*2.)-.5), w=smoothstep(0.,.2,a)*.5+smoothstep(0.,.24,d)*.5;
            float near=1.-smoothstep(.004,.022,px); float fine=vn(u*7.)*.6+vn(u*17.)*.4; bumpy=(w*.0055+fine*.0022)*near; hideRidge=w;
            diffuseColor.rgb*=(1.+far*(w-.8)*.36+near*(fine-.5)*.16)*(1.+far*(fbm(u*.35)-.5)*.38);
            diffuseColor.rgb=mix(diffuseColor.rgb, vec3(.40,.33,.25), (1.-w)*.24*far);
          }
          else {
            // Human hair (k==27): sculpted combed strands + Kajiya-Kay shifted anisotropic crown highlight band
            float a=atan(vO.x,vO.z), s=vn(vec2(a*48.,vO.y*24.))+vn(vec2(a*22.+3.,vO.y*10.));
            bumpy=grainy*s*.0020;
            diffuseColor.rgb*=1.+far*(s-1.)*.48;
            vec3 hairUp=abs(wnrm.y)>.95?vec3(0.,0.,1.):vec3(0.,1.,0.);
            vec3 tHair=normalize(cross(wnrm, hairUp));
            vec3 bHair=normalize(cross(tHair, wnrm));
            vec3 hHair=normalize(ev+uSunDir);
            float tdh=dot(normalize(bHair + wnrm*(.18 + (s-1.)*.12)), hHair);
            float kajiya=pow(max(0., sqrt(max(0., 1.-tdh*tdh))), 26.) * max(0., dot(wnrm, uSunDir)*.65+.35);
            glowing += (diffuseColor.rgb*1.6 + vec3(.14,.11,.09)) * uSun * kajiya * .42 * (1.-uNight*.82);
            // Black hair is not a hole: the sky and the lamps slide along its strands.
            float rimH=pow(max(0.,1.-abs(dot(ev,wnrm))),2.5), lie=.35+.65*clamp(wnrm.y*.8+.35,0.,1.);
            glowing += (uSky*.008*(1.-uNight*.8)+lamplit*.016)*(lie+rimH)*(.35+.65*s);
          } }`}
        // UE5 Lumen-style indirect GI multi-bounce: warm sunlit ground bounce into eaves & shadow sides, cool sky fill on top
        if(k!=5&&k!=11&&k!=23&&k!=14){
          float gBounce=clamp(.55-wnrm.y*.65,0.,1.)*smoothstep(-.2,1.,uSunDir.y)*(1.-uNight*.88);
          float sFill=clamp(.5+wnrm.y*.5,0.,1.)*(1.-uNight*.72);
          glowing += diffuseColor.rgb*(uGround*uSun*.16*gBounce + uSky*.045*sFill)*cavity*openSky;
        }
        diffuseColor.rgb *= cavity;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${world ? 'if(tx>0.) normal=normalize((viewMatrix*vec4(normalize(wnrm)*faceDirection*sqrt(max(.05,1.-dot(tNw,tNw)))+tNw,0.)).xyz);' : `if(tx>0.&&uInfo[L1].z>0.){ vec3 vx=dFdx(-vViewPosition), vy=dFdy(-vViewPosition); float a=dot(oX,oX), b=dot(oX,oY), d=dot(oY,oY), q=1./max(a*d-b*b,1e-16); vec3 D=tT*tR.x+tB*tR.y; vec2 e=vec2(dot(D,oX),dot(D,oY)); vec3 bend=((d*e.x-b*e.y)*vx+(a*e.y-b*e.x)*vy)*q*tx*(k==0?.3:1.); float bl=dot(bend,bend); if(bl<4.) normal=normalize(normal+bend); }`}
        ${world ? 'if(k>0&&k<20&&k!=14&&(uTex<1.||uWet>.01||pit>0.))' : 'if(k>=24&&k<=32)'}{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; vec3 gr=sign(det)*(dFdx(bumpy)*r1+dFdy(bumpy)*r2); normal=normalize(abs(det)*normal-gr); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glowing + lamplit * diffuseColor.rgb;')
      .replace('#include <fog_fragment>', `
        #ifdef USE_FOG
          float ueDist = vFogDepth;
          float ueFog = smoothstep(fogNear, fogFar, ueDist);
          // UE5 Exponential Height Fog + Directional Mie Sun Inscattering
          float hFall = exp(-max(0., vW.y - 1.5) * .018);
          ueFog = clamp(ueFog * (.72 + .28 * hFall), 0., 1.);
          vec3 vRay = normalize(vW - cameraPosition);
          float sunScat = pow(max(dot(vRay, uSunDir), 0.), 6.) * (1. - uNight) * (1. - uWet * .65);
          vec3 ueFogCol = fogColor + uSun * vec3(1., .84, .62) * sunScat * .26;
          gl_FragColor.rgb = mix(gl_FragColor.rgb, ueFogCol, ueFog);
        #endif`);
    if (world) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(matRough, .035, 1.);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = clamp(matMetal, 0., 1.);');
    if (!world) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(k==20||k==0) roughnessFactor=.86; if(k==6) roughnessFactor=.58; if(k==9) roughnessFactor=.45; if(k==4||k==10||k==15) roughnessFactor=.9; if(k==30) roughnessFactor=mix(.19,.95,paintDust); if(k==31) roughnessFactor=mix(.50,.94,rustAmt); if(k==32) roughnessFactor=mix(.74,.95,tyreDust); if(k==29) roughnessFactor=.42; if(k==21) roughnessFactor=.07; if(k==22) roughnessFactor=.04; if(k==23) roughnessFactor=.08; if(k==24||k==25) roughnessFactor=mix(.92,.62,uWet*smoothstep(.35,.85,wnrm.y)); if(k==28) roughnessFactor=mix(.88,.66,hideRidge); if(k==26) roughnessFactor=.49; if(k==27) roughnessFactor=.40;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(k==30) metalnessFactor=mix(.10,.0,paintDust); if(k==21) metalnessFactor=.98; if(k==22) metalnessFactor=.15; if(k==23) metalnessFactor=.12; if(k==29) metalnessFactor=.04; if(k==27) metalnessFactor=.04; if((k>=24&&k<=26)||k==28||k==31||k==32) metalnessFactor=0.;');
  };
  mat.customProgramCacheKey = () => world ? 'world9' : 'thing9';
  return mat;
}
export const paint = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: .02, envMapIntensity: .54 }), true);
export const paintTwoSided = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .84, metalness: .02, envMapIntensity: .54, side: THREE.DoubleSide }), true);
// Vehicles and people: glossy automotive clearcoat, chrome, glass, fabric, skin and rubber, told apart by surface kind.
export const gloss = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .14, envMapIntensity: 1.25 }), false);

// The same materials again for whatever stands many times or has bones: each keeps its own program.
const twins = new Map([paint, paintTwoSided, gloss].map(m => [m, {}])), like = m => { const c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; for (const k of ['envMap', 'envMapIntensity']) Object.defineProperty(c, k, { get: () => m[k], set() {}, enumerable: true }); return c; };
export const twin = (m, how) => { const t = twins.get(m); return t ? t[how] ??= like(m) : m; };

const cache = new Map();
const prep = g => { const n = g.index ? g.toNonIndexed() : g; return n; };
const flat = g => { const n = prep(g); n.computeVertexNormals(); return n; };
const shape = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const prism = () => {
  const A = [-.5, 0, .5], B = [.5, 0, .5], C = [0, 1, .5], a = [-.5, 0, -.5], b = [.5, 0, -.5], c = [0, 1, -.5], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([A, B, C, b, a, c, a, A, C, a, C, c, B, b, c, B, c, C, a, b, B, a, B, A].flat(), 3)); return g;
};
const mat4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(), col = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3();

export class Builder {
  // kind: surface for everything drawn here, unless a shape says otherwise. Without it the colour decides.
  constructor(kind = null) { this.p = []; this.n = []; this.c = []; this.k = []; this.kind = kind; this.base = new THREE.Matrix4(); }
  // Plain lists take four times the room of packed ones, so what is ready of a large shape is packed on the way. Figures (wear) are still painted over after they are drawn.
  stow() { (this.done ??= []).push(this.whole()); this.p = []; this.n = []; this.c = []; this.k = []; }
  whole() { return packed({ position: this.p, normal: this.n, color: this.c, m: this.k }); }
  at(x, y, z, turn, draw) { const keep = this.base.clone(); this.base.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); draw(this); this.base.copy(keep); return this; }
  add(geo, color, x, y, z, sx, sy, sz, { rx = 0, ry = 0, rz = 0, shade = .16, low = 0, high = 1, m, quat } = {}) {
    if (this.k.length > 24000 && !this.wear) this.stow();
    mat4.compose(pos.set(x, y, z), quat ?? q.setFromEuler(e.set(rx, ry, rz)), scl.set(sx, sy, sz)).premultiply(this.base);
    nm.getNormalMatrix(mat4); col.set(color); const P = geo.attributes.position, N = geo.attributes.normal, kind = m ?? this.wear?.[color] ?? this.kind ?? kindOf.get(color) ?? 0, own = kind === M.window ? Math.abs(Math.sin(mat4.elements[12] * 12.9 + mat4.elements[13] * 7.1 + mat4.elements[14] * 78.2) * 43758.5) % 1 : 0;
    if ((kind === M.tin || kind === M.tile) && (m ?? this.wear?.[color] ?? this.kind) == null && geo === cache.get('box')) (this.guess ??= []).push(this.done?.length ?? 0, this.k.length, P.count);
    let grain = 0; if (kind === M.wood || kind === M.bark || kind === M.palm) { geo.boundingBox ?? geo.computeBoundingBox(); geo.boundingBox.getSize(v); const s = [v.x * Math.abs(sx), v.y * Math.abs(sy), v.z * Math.abs(sz)], q = s.indexOf(Math.max(...s)) * 4, t = [0, 1, 2].map(i => Math.abs(mat4.elements[q + i])); grain = 64 * (1 + t.indexOf(Math.max(...t))); } // the long side of every board and trunk, for the way the grain runs
    // Written out in plain numbers: this runs for every corner in the village.
    const a = mat4.elements, b = nm.elements, plain = !P.normalized && !N.normalized && P.array && !P.isInterleavedBufferAttribute, X = P.array, Y = N.array, step = N.itemSize, { p, n, c } = this, R = col.r, G = col.g, B = col.b, span = high - low;
    for (let i = 0; i < P.count; i++) {
      const g = i * 3, h = i * step, x = plain ? X[g] : P.getX(i), y = plain ? X[g + 1] : P.getY(i), z = plain ? X[g + 2] : P.getZ(i), s = plain ? Y[h] : N.getX(i), t = plain ? Y[h + 1] : N.getY(i), u = plain ? Y[h + 2] : N.getZ(i), f = (y - low) / span, k = 1 - shade * (1 - (f > 0 ? f < 1 ? f : 1 : 0));
      p.push(a[0] * x + a[4] * y + a[8] * z + a[12], a[1] * x + a[5] * y + a[9] * z + a[13], a[2] * x + a[6] * y + a[10] * z + a[14]);
      const nx = b[0] * s + b[3] * t + b[6] * u, ny = b[1] * s + b[4] * t + b[7] * u, nz = b[2] * s + b[5] * t + b[8] * u, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; n.push(nx / l, ny / l, nz / l);
      own ? c.push(own, own, own) : c.push(R * k, G * k, B * k); this.k.push(kind + grain); // each window carries its own number, so whole panes light up at night
    }
    return this;
  }
  box(x, y, z, w, h, d, color, o) { return this.add(shape('box', () => flat(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0))), color, x, y, z, w, h, d, o); }
  round(x, y, z, w, h, d, r, color, o) { return this.add(shape(`r${w},${h},${d},${r}${!!this.low}`, () => prep(new RoundedBoxGeometry(w, h, d, this.low ? 1 : 3, r).translate(0, h / 2, 0))), color, x, y, z, 1, 1, 1, { low: 0, high: h, ...o }); }
  gable(x, y, z, w, h, d, color, o) { return this.add(shape('prism', () => flat(prism())), color, x, y, z, w, h, d, o); }
  hip(x, y, z, w, h, d, color, o) { return this.add(shape('hip', () => flat(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4).translate(0, .5, 0))), color, x, y, z, w, h, d, o); }
  cyl(x, y, z, r, h, color, o = {}) { const top = +(o.top ?? 1).toFixed(2), seg = o.seg ?? 14; return this.add(shape(`cyl${top}:${seg}`, () => { const g = prep(new THREE.CylinderGeometry(top, 1, 1, seg).translate(0, .5, 0)); return seg < 7 ? flat(g) : g; }), color, x, y, z, r, h, o.rz2 ?? r, o); }
  ball(x, y, z, rx, ry, rz, color, o = {}) { return this.add(this.low ? shape('bead', () => prep(new THREE.SphereGeometry(1, 9, 7))) : shape('ball', () => prep(new THREE.SphereGeometry(1, 16, 12))), color, x, y, z, rx, ry, rz, { shade: .18, low: -1, high: 1, ...o }); }
  blob(x, y, z, rx, ry, rz, color, o = {}) { const d = o.detail ?? 1; return this.add(shape(`blob${d}`, () => { const g = new THREE.IcosahedronGeometry(1, d + 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); const s = 1 + .13 * Math.sin(v.x * 5 + v.y * 3) * Math.cos(v.z * 4 + v.y * 2); P.setXYZ(i, v.x * s, v.y * s, v.z * s); } return toCreasedNormals(g, 1.2); }), color, x, y, z, rx, ry, rz, { shade: .4, low: -1, high: 1, ...o }); }
  dome(x, y, z, r, h, color, o) { return this.add(shape('dome', () => prep(new THREE.SphereGeometry(1, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2))), color, x, y, z, r, h, r, o); }
  // Solid of revolution from [radius, height] pairs.
  lathe(x, y, z, pts, color, o = {}) { return this.add(shape(`l${pts}${!!this.low}`, () => prep(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), this.low ? 12 : 18))), color, x, y, z, o.sx ?? 1, 1, o.sz ?? 1, { low: pts[0][1], high: pts.at(-1)[1], ...o }); }
  // Rounded bar between two points.
  rod(a, b, r, color, o = {}) {
    const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), l = d.length(), quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return this.add(shape(`rod${(l / r).toFixed(1)}${!!this.low}`, () => prep(new THREE.CapsuleGeometry(1, l / r, this.low ? 1 : 3, this.low ? 6 : 9).translate(0, l / r / 2, 0))), color, ...a, r, r, r, { shade: 0, ...o, quat });
  }
  ring(x, y, z, r, t, color, o = {}) { return this.add(shape(`ring${(t / r).toFixed(2)}`, () => prep(new THREE.TorusGeometry(1, t / r, PHONE ? 6 : 8, PHONE ? 20 : 26).rotateY(Math.PI / 2))), color, x, y, z, r, r, r, { shade: 0, ...o }); }
  // Side profile (z, y) pushed out to a width, with softened edges: car bodies, cabins, mudguards.
  profile(draw, width, color, { x = 0, bevel = .07, ...o } = {}) {
    const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2);
    return this.add(toCreasedNormals(g, .7), color, x, 0, 0, 1, 1, 1, { low: .2, high: 1.1, shade: .12, ...o });
  }
  tri(a, b, c, color) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return this.add(g, color, 0, 0, 0, 1, 1, 1, { shade: 0 }); }

  // A pit in the road: a flat round patch whose colour says how far from the middle a point is; the shader does the rest.
  pit(x, y, z, r) { for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, c = (i + 1) / 16 * 6.2832; for (const [R, t] of [[0, 0], [r, a], [r, c]]) { this.p.push(x + Math.sin(t) * R, y + (R ? -.0065 : .008), z + Math.cos(t) * R); this.n.push(0, 1, 0); const d = R ? 1 : 0; this.c.push(d, d, d); this.k.push(M.hole); } } return this; }
  geometry() { if (!this.done) return this.whole(); if (this.k.length) this.stow(); const g = this.done.length > 1 ? mergeGeometries(this.done) : this.done[0]; this.done = [g]; return g; }
  // Takes over everything drawn on another one.
  join(o) { if (o.guess) throw new Error('guessed surfaces cannot be moved'); if (this.k.length) this.stow(); if (o.k.length) o.stow(); (this.done ??= []).push(...(o.done ?? [])); return this; }
  // Iron and roof tiles were only guessed from the colour: the upright sides of such a box are painted boards.
  mesh({ cast = true, receive = true, material = paint } = {}) {
    if (this.guess && (material === paint || material === paintTwoSided)) { for (let i = 0; i < this.guess.length; i += 3) { const g = this.done?.[this.guess[i]], n = g ? g.attributes.normal.array : this.n, m = g ? g.attributes.m.array : this.k, least = g ? .3 * 32767 : .3; for (let k = this.guess[i + 1], end = k + this.guess[i + 2]; k < end; k++) if (Math.abs(n[k * 3 + 1]) < least) m[k] = M.plain; } this.guess = null; }
    const m = new THREE.Mesh(this.geometry(), material); m.castShadow = cast; m.receiveShadow = receive; return material === paint || material === paintTwoSided ? tiled(m) : m; }
}

// Flatten a posed group into one mesh, so still figures and traffic cost a single draw.
// Shapes in a little over half the room: whole numbers for normals, colours and kinds. Read them with getX, not from the array.
const ROOM = { normal: [3, Int16Array, 32767], color: [3, Uint16Array, 65535], m: [1, Uint8Array, 0] };
export function packed(lists) {
  const g = new THREE.BufferGeometry(); for (const n in lists) { const l = lists[n], [size, Kind, top] = ROOM[n] ?? [n === 'uv' ? 2 : 3, Float32Array, 0], a = new Kind(l.length), least = top === 32767 ? -1 : 0; if (!top) a.set(l); else for (let i = 0; i < l.length; i++) { const x = l[i]; a[i] = Math.round((x > 1 ? 1 : x > least ? x : least) * top); } g.setAttribute(n, new THREE.BufferAttribute(a, size, !!top)); } return g;
}
export function pack(g) {
  for (const n in ROOM) { const a = g.attributes[n], [size, Kind, top] = ROOM[n]; if (!a || a.array instanceof Kind && a.itemSize === size) continue; const l = new Array(a.count * size); for (let i = 0; i < a.count; i++) for (let q = 0; q < size; q++) l[i * size + q] = a.getComponent(i, q); g.setAttribute(n, packed({ [n]: l }).attributes[n]); } return g;
}
// Scenery that nothing reads or changes after it is made: on phones only the graphics card keeps its shape.
export const settled = o => { o.traverse(c => { if (c.isMesh && !c.isSkinnedMesh && !c.isInstancedMesh) c.geometry.userData.fixed = true; }); return o; };
export function shed(scene) { if (PHONE) scene.traverse(o => { if (o.geometry?.userData.fixed && !o.geometry.userData.shed) { o.geometry.userData.shed = true; forget(o.geometry); } }); shed_(scene); }
function shed_(scene) { for (const o of scene.children.flatMap(o => o.isMesh ? [o, ...o.children.filter(c => c.userData.tile)] : [])) if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.geometry.attributes.m?.count > 3000) forget(o.geometry); }
// cell: how fine the lighter form for phones is, in metres.
export function bake(group, material = gloss, cell = .012) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), list = [];
  group.traverse(o => { if (o.isMesh && o.visible && o.geometry.attributes.m && !o.material.transparent) list.push(pack(o.posed?.(o, inv) ?? (o.geometry.userData.levels ? loose(o.geometry) : o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld)))); });
  const all = mergeGeometries(list), m = new THREE.Mesh(all && lighter(all, cell), material); m.castShadow = m.receiveShadow = true; if (m.geometry && weave(m.geometry)) thrift(m); return m;
}
export function still(o) { o.traverse(c => { c.updateMatrix(); c.matrixAutoUpdate = false; }); return o; }

export function random(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const pick = (list, r = Math.random) => list[Math.floor(r() * list.length)];
