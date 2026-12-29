// How light reaches things, for every material at once: a sharp sun shadow near the eye and a wide one behind it, and how much of the sky is seen
// from a place, so that rooms, porches and the ground under trees are darker than the open street. Import this before anything is drawn.
import * as THREE from 'three';

const V = value => ({ value }), blank = new THREE.DataTexture(new Float32Array([0, 0, 0, 1]), 1, 1, THREE.RGBAFormat, THREE.FloatType); blank.needsUpdate = true;
const HALF = 140, SIZE = 1024;
// uRoofs: mean height and mean squared height of roofs and crowns, seen from above. uBounce: light thrown back by the ground outside. uSpan: width of both shadow maps in metres.
export const air = { uRoofs: V(blank), uBounce: V(new THREE.Color()), uSpan: V(new THREE.Vector2(32, 180)), uShade: V(1) };
export const lit = s => Object.assign(s.uniforms, air);
THREE.Material.prototype.onBeforeCompile = lit;

const C = THREE.ShaderChunk, HEAD = `
  uniform sampler2D uRoofs; uniform vec3 uBounce; uniform vec2 uSpan; uniform float uShade;
  // 1 under the open sky, 0 deep inside a house. The two means say how likely something is above this point.
  float skyShare(vec3 p, vec3 n){ vec2 q=(p.xz+n.xz*.8)*vec2(1.,-1.)/${(HALF * 2).toFixed(1)}+.5; if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.)))) return 1.;
    vec2 m=texture2D(uRoofs,q).rg; float d=m.x-(p.y+.4+max(n.y,0.)*.25); if(d<=0.) return 1.; float s=max(m.y-m.x*m.x,.05); return mix(1.,clamp((s/(s+d*d)-.06)/.94,0.,1.),uShade); }
`;
C.lights_pars_begin = HEAD + C.lights_pars_begin;
C.lights_fragment_end = `
  #if defined(RE_IndirectDiffuse)
  { vec3 wn=inverseTransformDirection(normal,viewMatrix), wp=(vec4(-vViewPosition,0.)*viewMatrix).xyz+cameraPosition; float open=skyShare(wp,wn);
    irradiance=irradiance*mix(.20,1.,open)+uBounce*(1.-open)*(.60-.34*wn.y);
    #if defined(RE_IndirectSpecular)
      iblIrradiance*=mix(.20,1.,open); radiance*=mix(.14,1.,open);
    #endif
  }
  #endif
` + C.lights_fragment_end;

// Light 0 is the sun and has the near map. Light 1 gives no light, it only brings the wide map.
C.shadowmap_pars_fragment += `
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
  #define TWO_MAPS
  float depthAt(sampler2D m, vec2 q){ return unpackRGBAToDepth(textureLod(m,q,0.)); }
  vec2 spiral(int i, float n, float a){ float r=sqrt((float(i)+.5)/n), t=float(i)*2.39996323+a; return r*vec2(cos(t),sin(t)); }
  // Between four points of the map, so that a step from light to dark is never a staircase.
  float four(sampler2D m, vec2 q, float z, float size){ vec2 p=q*size-.5, f=fract(p); q=(floor(p)+.5)/size; float e=1./size; return mix(mix(step(z,depthAt(m,q)),step(z,depthAt(m,q+vec2(e,0.))),f.x),mix(step(z,depthAt(m,q+vec2(0.,e))),step(z,depthAt(m,q+vec2(e))),f.x),f.y); }
  float sunSeen(float nl){ float slope=min(sqrt(max(0.,1.-nl*nl))/max(nl,.05),4.); vec3 a=vDirectionalShadowCoord[0].xyz, b=vDirectionalShadowCoord[1].xyz;
    vec2 e=abs(a.xy-.5); float near=1.-smoothstep(.42,.495,max(e.x,e.y)); e=abs(b.xy-.5); float wide=1.-smoothstep(.43,.498,max(e.x,e.y)), sn=1., sf=1.;
    if(near>0.){ float z=a.z-(.004+.010*slope)/230.;
      #ifdef SOFT_SUN
        // The further away what stands in the light, the softer its edge.
        float turn=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2831853, sum=0., k=0.; for(int i=0;i<9;i++){ float d=depthAt(directionalShadowMap[0],a.xy+(i<8?spiral(i,8.,turn)*(.20/uSpan.x):vec2(0.))); if(d<z){ sum+=d; k++; } }
        if(k>8.5) sn=0.; else if(k>.5){ float pen=clamp((z-sum/k)*230.*.016,.020,.20)/uSpan.x; sn=0.; for(int i=0;i<14;i++) sn+=step(z-pen*uSpan.x*.55*slope/230.,depthAt(directionalShadowMap[0],a.xy+spiral(i,14.,turn)*pen)); sn/=14.; }
      #else
        float s=directionalLightShadows[0].shadowMapSize.x, o=.75/s; sn=(four(directionalShadowMap[0],a.xy+vec2(o,o*.4),z,s)+four(directionalShadowMap[0],a.xy-vec2(o,o*.4),z,s))*.5;
      #endif
    }
    if(near<1.&&wide>0.){ float z=b.z-(.05+.10*slope)/230., s=directionalLightShadows[1].shadowMapSize.x; sf=mix(1.,four(directionalShadowMap[1],b.xy,z,s),wide); }
    return mix(sf,sn,near); }
#endif`;
{
  const s = C.lights_fragment_begin, i = s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), j = s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (i > 0 && j > i) C.lights_fragment_begin = `${s.slice(0, i)}#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  { getDirectionalLightInfo(directionalLights[0],directLight);
    #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
      if(receiveShadow&&directLight.visible){
      #ifdef TWO_MAPS
        // The smooth normal, not the one with the grain of the surface in it, or low sun draws dots.
        #ifdef FLAT_SHADED
          float nl=dot(geometryNormal,directLight.direction);
        #else
          float nl=abs(dot(normalize(vNormal),directLight.direction));
        #endif
        if(dot(geometryNormal,directLight.direction)>0.) directLight.color*=sunSeen(nl);
      #else
        directLight.color*=getShadow(directionalShadowMap[0],directionalLightShadows[0].shadowMapSize,directionalLightShadows[0].shadowIntensity,directionalLightShadows[0].shadowBias,directionalLightShadows[0].shadowRadius,vDirectionalShadowCoord[0]);
      #endif
      }
    #endif
    RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); }
#endif
${s.slice(j)}`;
}
// Soft edges take more reading. Decided once, before the first program is made.
export const softSun = on => { if (on && !C.shadowmap_pars_fragment.startsWith('#define SOFT_SUN')) C.shadowmap_pars_fragment = `#define SOFT_SUN\n${C.shadowmap_pars_fragment}`; };

const triangle = new THREE.BufferGeometry(); triangle.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
let kept;
// Looks at the village once from above. keep(o): does this stand still and shade others? Crowns of leaves let half the light through.
export function lookDown(renderer, scene, keep) {
  const map = (depthBuffer, filter) => new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, depthBuffer, minFilter: filter, magFilter: filter }), A = map(true, THREE.NearestFilter), B = map(false, THREE.NearestFilter), D = kept ?? (kept = map(false, THREE.LinearFilter));
  const cam = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 120); cam.position.set(0, 60, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const seen = leaf => new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'varying float y; void main(){ vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p; y=p.y; gl_Position=projectionMatrix*viewMatrix*p; }', fragmentShader: `varying float y; void main(){ ${leaf ? 'if(fract(52.98*fract(dot(floor(gl_FragCoord.xy),vec2(.0671,.00584))))>.5) discard;' : ''} float h=clamp(y,0.,30.); gl_FragColor=vec4(h,h*h,0.,1.); }` });
  const was = { over: scene.overrideMaterial, back: scene.background, shadows: renderer.shadowMap.enabled, clear: renderer.autoClear, alpha: renderer.getClearAlpha(), color: renderer.getClearColor(new THREE.Color()), target: renderer.getRenderTarget() }, all = []; scene.traverse(o => { if (o.isMesh || o.isPoints || o.isLine || o.isSprite) all.push([o, o.layers.mask, keep(o)]); });
  scene.background = null; renderer.shadowMap.enabled = false; renderer.autoClear = false; renderer.setClearColor(0, 1); renderer.setRenderTarget(A); renderer.clear();
  for (const leaf of [0, 1]) { for (const [o, , k] of all) o.layers.mask = k && +!!o.material.alphaTest === leaf ? 1 : 0; const m = scene.overrideMaterial = seen(leaf); renderer.render(scene, cam); m.dispose(); }
  for (const [o, l] of all) o.layers.mask = l; Object.assign(scene, { overrideMaterial: was.over, background: was.back });
  const blur = new THREE.ShaderMaterial({ vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `uniform sampler2D t; uniform ivec2 d; void main(){ vec2 s=vec2(0.); float w=0.; for(int i=-14;i<=14;i++){ float k=exp(-float(i*i)/70.); s+=texelFetch(t,clamp(ivec2(gl_FragCoord.xy)+d*i,ivec2(0),ivec2(${SIZE - 1})),0).rg*k; w+=k; } gl_FragColor=vec4(s/w,0.,1.); }`, uniforms: { t: V(A.texture), d: V(new THREE.Vector2(1, 0)) }, depthTest: false, depthWrite: false, toneMapped: false });
  const quad = new THREE.Mesh(triangle, blur), flat = new THREE.Scene(), eye = new THREE.Camera(); quad.frustumCulled = false; flat.add(quad); renderer.setRenderTarget(B); renderer.render(flat, eye); blur.uniforms.t.value = B.texture; blur.uniforms.d.value.set(0, 1); renderer.setRenderTarget(D); renderer.render(flat, eye);
  renderer.setRenderTarget(was.target); renderer.setClearColor(was.color, was.alpha); renderer.autoClear = was.clear; renderer.shadowMap.enabled = was.shadows; blur.dispose(); A.dispose(); B.dispose(); air.uRoofs.value = D.texture;
}
