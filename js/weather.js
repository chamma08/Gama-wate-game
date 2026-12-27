// Rain: streaks that fall in a box round the camera, so a few hundred are enough everywhere.
import * as THREE from 'three';
const BOX = [30, 15, 30];
export class Rain {
  constructor(scene, n = 2400) {
    const P = new Float32Array(n * 6), E = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const p = BOX.map(b => Math.random() * b); P.set([...p, ...p], i * 6); E[i * 2 + 1] = 1; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('e', new THREE.BufferAttribute(E, 1));
    this.m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, eye: { value: new THREE.Vector3() }, k: { value: 0 }, tint: { value: new THREE.Color('#d2e0ec') }, roof: { value: new THREE.Vector4(0, 0, 0, 0) } },
      vertexShader: `attribute float e; uniform float t; uniform vec3 eye; uniform vec4 roof; varying float a; varying float streak; void main(){ vec3 b=vec3(${BOX.map(x => x.toFixed(1)).join()}); vec3 fall=vec3(2.8,-24.,1.3); vec3 q=mod(position+fall*t-eye,b)-b*.5; a=1.-smoothstep(.50,1.,length(q.xz)/(b.x*.5)); a*=smoothstep(.7,2.4,length(q)); float varLen=.024+.018*fract(sin(dot(position.xz,vec2(12.9,78.2)))*43758.5); q+=eye-fall*e*varLen; if(q.y<roof.w&&distance(q.xz,roof.xy)<roof.z) a=0.; streak=e; gl_Position=projectionMatrix*viewMatrix*vec4(q,1.); }`,
      fragmentShader: 'uniform float k; uniform vec3 tint; varying float a; varying float streak; void main(){ gl_FragColor=vec4(tint*(.85+.3*streak),a*k*(.18+.32*streak)); }' })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 7; scene.add(this.m); this.flash = 0; this.next = 4;
  }
  // wet: 0 dry to 1 a storm. boom is called when lightning strikes.
  update(dt, wet, eye, boom) { const u = this.m.material.uniforms; this.m.visible = wet > .02; this.flash = Math.max(0, this.flash - dt * 3.2); if (!this.m.visible) return; u.t.value += dt; u.eye.value.copy(eye); u.k.value = wet; if (wet > .7 && (this.next -= dt) < 0) { this.next = 5 + Math.random() * 8; this.flash = 1; boom(); } }
}
