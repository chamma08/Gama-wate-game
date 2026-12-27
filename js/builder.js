// Merges simple shapes into single meshes, and paints them with procedural surface textures.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

// Surface kinds, read by the shaders below.
export const M = { plain: 0, tar: 1, grass: 2, tile: 3, plaster: 4, window: 5, wood: 6, sand: 7, leaf: 8, slab: 9, thatch: 10, lamp: 11, shelf: 12, tin: 13, matte: 20, chrome: 21, glass: 22, light: 23, fur: 24, cloth: 25, skin: 26, hair: 27, hide: 28, paint: 30, rusty: 31, room: 14 };
const kinds = {
  tar: '#5d5a5c #504d50 #3a3231', grass: '#79a84a #8db851 #9dbb58 #84b04e #7fb547 #8fbf5a #a8bf62 #bcc98f #7f9a45', tile: '#b4502f #a3442b #c0623a #93402c',
  plaster: '#f6d9a0 #f2b5a0 #a8d8cf #fbf0d6 #f7c65b #9cc3dd #e98d72 #cfe0a4 #e9b9cf #fffaf0 #f7f7f0 #fff1dc #fbe3e6 #fffdf7 #efe2c4', window: '#2d4a55 #2d5a66',
  wood: '#6a3a22 #9a6238 #7a5c43 #8a6238 #6a4a32 #b9854a #5a4030 #8b6d4c #9a7b58', sand: '#ecd59a #dfc282 #c9ab7c #b98f5e #d9bd86 #8c7a62', leaf: '#4f8f3a #5fa044 #3f7d3a #76ad48 #5d9358 #6da05f #4f8656',
  slab: '#cdbfa5 #a49a8e #c4b8a4 #eadfc4 #b7a78c', thatch: '#9b7a44', shelf: '#33272b', tin: '#2f7d55 #c2386b #17798a #7c1f24',
};
const kindOf = new Map(Object.entries(kinds).flatMap(([k, list]) => list.split(' ').map(c => [c, M[k]])));

export const shared = { time: { value: 0 }, night: { value: 0 }, wet: { value: 0 }, rain: { value: 0 }, sky: { value: new THREE.Color() }, sun: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) } };
const NOISE = `
  float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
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
  vec3 lampLight(vec3 p, vec3 n){ return flood(p,n)+vec3(1.,.67,.36)*40.*(oneLamp(p,n,lampA(p))+oneLamp(p,n,lampB(p))+oneLamp(p,n,lampC(p))); }`;
function dress(mat, world) {
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uTime: shared.time, uNight: shared.night, uWet: shared.wet, uRain: shared.rain, uSky: shared.sky, uSun: shared.sun, uSunDir: shared.sunDir });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float m; varying float vM; varying vec3 vW; varying vec3 vG; varying vec3 vO; uniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vM = m; vO = position; vec3 wn = objectNormal; vec4 wp = vec4(transformed,1.);
        #ifdef USE_INSTANCING
          wp = instanceMatrix*wp; wn = mat3(instanceMatrix)*wn;
        #endif
        wp = modelMatrix*wp; vW = wp.xyz; vG = mat3(modelMatrix)*wn;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vM; varying vec3 vW; varying vec3 vG; varying vec3 vO; uniform float uNight, uWet, uRain; uniform float uTime; uniform vec3 uSky, uSun, uSunDir;${NOISE}${LAMPS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        int k = int(vM+.5); vec3 glowing = vec3(0.);
        int pr = 0; if(k>=33&&k<36){ pr=k-32; k=25; }
        float bumpy = 0.; vec3 lamplit = uNight>.01 ? lampLight(vW,normalize(vG))*uNight : vec3(0.);
        ${world ? `
        vec3 g = normalize(vG); float px = max(length(dFdx(vW)),length(dFdy(vW))), fine = 1.-smoothstep(.02,.16,px), mid = 1.-smoothstep(.12,.7,px);
        vec2 p = vW.xz; vec2 side = abs(g.y)>.7 ? p : vec2(dot(p,normalize(vec2(-g.z,g.x)+1e-4)), vW.y);
        if(k==1){ float n=fbm(p*.22); diffuseColor.rgb*=.66+.34*n; diffuseColor.rgb*=1.-.3*fine*(vn(p*26.)-.4); diffuseColor.rgb*=1.45; float cr=abs(vn(p*vec2(.9,1.3)+vn(p*3.)*.8)-.5), worn=smoothstep(.62,.74,vn(p*.06+3.)); diffuseColor.rgb*=1.-.2*fine*worn*(1.-smoothstep(.0,.022,cr)); diffuseColor.rgb*=1.-.13*mid*step(.72,vn(floor(p*.11)*7.3+vec2(1.7)))*step(.55,h21(floor(p*.11))); diffuseColor.rgb*=1.-.2*smoothstep(.55,.8,fbm(p*.09+11.));
          vec3 v=normalize(cameraPosition-vW), mir=reflect(-v,normalize(vec3((vn(p*41.)-.5)*.13*fine,1.,(vn(p*41.+31.)-.5)*.13*fine))); float fr=pow(1.-max(v.y,0.),5.), sheen=.55+.45*n; glowing=(uSky*fr*.42+uSun*pow(max(dot(mir,uSunDir),0.),26.)*.55*(1.-uNight))*sheen; bumpy=fine*(vn(p*46.)*.0045+vn(p*110.)*.002)-.012*fine*worn*(1.-smoothstep(0.,.03,cr));
          vec2 ax=abs(mod(p+132.,44.)-22.); float u=min(ax.x,ax.y), far=max(ax.x,ax.y);
          if(max(abs(p.x),abs(p.y))<115.5&&u<5.02&&far>5.){ float al=ax.x<ax.y?p.y:p.x, one=(ax.x<ax.y?floor((p.x+132.)/44.)+31.*step(22.,mod(p.x+132.,44.)):9.+floor((p.y+132.)/44.)+31.*step(22.,mod(p.y+132.,44.))), e=vn(p*5.);
            diffuseColor.rgb*=1.+.13*mid*exp(-pow((abs(u-2.5)-.86)/.36,2.))*(.4+vn(vec2(u*2.,al*.13))); diffuseColor.rgb*=1.-.42*mid*exp(-pow((u-2.5)/.34,2.))*smoothstep(.42,.8,vn(vec2(al*.42,u*1.7+one*7.))); // polished by tyres, oil between them
            vec2 c=vec2(al/3.9,u/2.5+one*5.), f=fract(c); float h=h21(floor(c)+one*3.1), in1=step(.88,h)*step(.06,f.x)*step(f.x,.4+.55*fract(h*37.))*step(.1,f.y)*step(f.y,.86), sx=min(f.x-.06,.4+.55*fract(h*37.)-f.x)*3.9, sy=min(f.y-.1,.86-f.y)*2.5; diffuseColor.rgb*=1.-in1*mid*(.3-.05*vn(p*30.)+.28*(1.-smoothstep(.02,.07,min(sx,sy)))); // mended with fresh tar
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.76,.68),mid*(1.-smoothstep(.05,.075,abs(u-4.38)))*step(9.,far)*smoothstep(.2,.42,vn(p*3.1)*.7+e*.4)*.72); // the worn line along the edge
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.44,.36,.25)*(.72+.5*e),smoothstep(3.7,5.15,u+(fbm(p*.8)-.5)*1.5)*.62); } } // sand blown to the side
        else if(k==2){ float n=fbm(p*.13), b=vn(p*vec2(9.,11.)), c=vn(p*2.3), e=vn(mat2(.8,.6,-.6,.8)*p*vec2(31.,23.)); diffuseColor.rgb=mix(vec3(dot(diffuseColor.rgb,vec3(.3,.55,.15))),diffuseColor.rgb,.6)*mix(vec3(.50,.50,.33),vec3(.92,.80,.50),n); diffuseColor.rgb*=1.+mid*(c-.5)*.42+fine*((b-.5)*.36+(e-.5)*.6); diffuseColor.rgb*=.86+.28*vn(p*.031+9.); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.24,.13)*(.8+.4*e),mid*smoothstep(.72,.88,fbm(p*.4+50.))*.55); bumpy=mid*c*.05+fine*(b*.03+e*.016); }
        else if(k==3){ float row=vW.y*3.1, col=side.x*3.6; float r=fract(row), c=abs(fract(col)-.5)*2., one=h21(floor(vec2(col,row))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.4,.2))),.22)*(.62+.42*fbm(side*.7)); diffuseColor.rgb*=mix(1.,(.5+.5*smoothstep(0.,.2,r))*(.74+.26*(1.-c*c)),mid); diffuseColor.rgb*=1.+mid*(one-.5)*.42; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.075,.08,.055),.62*smoothstep(.48,.8,fbm(p*.55+9.)*.8+one*.18*mid)); diffuseColor.rgb*=1.+fine*(vn(side*41.)-.5)*.24; bumpy=mid*(.034*(1.-c*c)-.03*r); }
        else if(k==4){ float n=fbm(side*.8), s=vn(vec2(side.x*7.,3.+g.x*5.)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.16)*(.83+.2*n); float wall=step(abs(g.y),.6);
          diffuseColor.rgb*=1.-wall*.17*smoothstep(.6,.95,s)*smoothstep(.2,.8,vn(vec2(side.x*2.,side.y*.5+7.)));                                   // rain marks
          float flake=smoothstep(.765,.785,fbm(side*1.15+27.)+.05*vn(side*7.)+.03*vn(side*26.)-.03); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.47,.44,.39)*(.75+.4*vn(side*9.)),wall*flake*.5*mid); // paint gone, cement below
          float low=1.-smoothstep(.15,1.15,vW.y+vn(side*2.)*.7+vn(side*9.)*.16); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.44,.43,.31),wall*low*.72); diffuseColor.rgb*=1.+fine*(vn(side*34.)-.5)*.1; float crk=abs(vn(side*vec2(1.7,1.1)+vn(side*4.)*.7)-.5); diffuseColor.rgb*=1.-.15*wall*fine*(1.-smoothstep(0.,.006,crk))*step(.74,vn(side*.33+3.)); bumpy=mid*(fbm(side*3.1)*.012-wall*flake*.006)+fine*vn(side*38.)*.0022; }
        else if(k==5){ float own=diffuseColor.r; vec3 v=normalize(cameraPosition-vW); float f=pow(1.-abs(dot(v,g)),3.); diffuseColor.rgb=mix(vec3(.03,.05,.06),vec3(.35,.47,.55),.18+.6*f+.18*vn(side*.8+v.xz*3.)); float lit=step(.4,own); glowing=vec3(1.,.66,.28)*uNight*lit*1.5; }
        else if(k==6){ float w=vn(vec2(side.x*9.,side.y*1.4)+vn(side*2.)*2.); diffuseColor.rgb*=.66+.42*w; diffuseColor.rgb*=1.+fine*(vn(side*vec2(50.,6.))-.5)*.3;  bumpy=fine*(w*.006+vn(side*vec2(50.,6.))*.0016); }
        else if(k==7){ vec2 u=mat2(.8,.6,-.6,.8)*p, w=mat2(.28,.96,-.96,.28)*p; diffuseColor.rgb*=.8+.24*fbm(u*.3); diffuseColor.rgb*=1.+fine*((vn(u*47.)+vn(w*83.)+h21(floor(u*190.)))*.333-.5)*.34+mid*((fbm(u*2.1+fbm(w*.9)*2.)-.5)*.2+(vn(w*5.3)-.5)*.07);  bumpy=mid*fbm(u*2.1+fbm(w*.9)*2.)*.05+fine*(vn(u*7.)*.012+vn(w*60.)*.0016); }
        else if(k==8){ float n=vn(vW.xz*3.+vW.y*4.); diffuseColor.rgb*=.5+.7*n; diffuseColor.rgb*=1.+fine*(vn(vW.xz*17.+vW.yy*13.)-.5)*.8;  bumpy=mid*n*.05; }
        else if(k==9){ vec2 q=fract(p/1.5); float j=min(min(q.x,1.-q.x),min(q.y,1.-q.y)); diffuseColor.rgb*=.74+.26*fbm(p*.5); diffuseColor.rgb*=mix(1.,.68+.32*smoothstep(.0,.035,j),mid*step(.7,g.y)); diffuseColor.rgb*=1.+fine*(vn(p*30.)-.5)*.16+(h21(floor(p/1.5))-.5)*.08;  bumpy=mid*(smoothstep(0.,.03,j)*.012*step(.7,g.y))+fine*vn(p*30.)*.0022;
          vec2 ax=abs(mod(p+132.,44.)-22.); float u=min(ax.x,ax.y), al=max(ax.x,ax.y); diffuseColor.rgb*=.8+.3*vn(p*.7); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.17,.12),.34*mid*smoothstep(.62,.86,fbm(p*1.3+21.))); // stains
          if(u<5.2&&al<15.&&al>5.&&vW.y>-.05&&max(abs(p.x),abs(p.y))<116.){ float q=step(.5,fract(al*.5)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.09),vec3(.82,.80,.74),q)*(.75+.3*vn(p*7.+vW.y*9.)),mid*.86*smoothstep(.12,.34,vn(p*4.+vW.y*5.))); } } // kerbs painted black and white near the crossings
        else if(k==10){ if(abs(g.y)<.12||abs(g.y)>.95){ float up=step(.95,abs(g.y)); vec2 w=side*mix(vec2(7.,8.5),vec2(17.,21.),up); float row=floor(w.y), dir=mod(row,2.)<1.?1.:-1., f=fract(w.y), s=fract(w.x+dir*f*.9), edge=smoothstep(0.,.14,s)*smoothstep(1.,.8,s)*smoothstep(0.,.1,f)*smoothstep(1.,.86,f); diffuseColor.rgb*=(.82+.42*h21(vec2(floor(w.x+dir*f*.9),row)))*mix(1.,mix(.42,.72,up)+mix(.58,.28,up)*edge,mix(mid,fine,up)); diffuseColor.rgb*=.86+.22*vn(side*vec2(2.,.7)); bumpy=mid*edge*.03*(1.-up*.7); }
          else { float r=fract(vW.y*3.4+vn(side*3.)*.35); diffuseColor.rgb*=(.55+.5*r)*(.7+.5*vn(vec2(side.x*16.,vW.y*3.))); } }
        else if(k==13){ float c=side.x*6.2832*5.2, sheet=step(.965,fract(side.x*.82)), old=smoothstep(.5,.78,fbm(side*vec2(1.3,.5)+4.)+.12*vn(vec2(side.x*9.,side.y*.8))); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.3)*(.8+.3*fbm(side*.6)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.115,.06)*(.7+.6*vn(side*7.)),old*.75); diffuseColor.rgb*=mix(1.,.8+.2*sin(c),mid)*(1.-.35*sheet*mid); bumpy=mid*sin(c)*.011; }
        else if(k==11){ glowing=vec3(1.,.74,.36)*(.25+3.4*uNight); }
        else if(k==12){ vec2 q=vec2(side.x*3.2,vW.y*2.1), f=fract(q); float r=h21(floor(q)), goods=step(.1,f.y)*step(f.y,.4+.45*r)*step(.07,f.x)*step(f.x,.93)*mid; vec3 c=.5+.5*cos(6.283*(floor(r*7.)/7.+vec3(0.,.33,.67))); float lab=step(.3,fract(f.y*2.2))*step(.22,f.x)*step(f.x,.78); c=mix(mix(vec3(dot(c,vec3(.33))),c,.62),vec3(.92,.88,.78),lab*(.35+.5*step(.5,h21(floor(q)+3.)))); diffuseColor.rgb=mix(vec3(.07,.05,.04)+.1*step(f.y,.08)*mid,c*.27*(.7+.3*smoothstep(0.,.25,min(f.x,1.-f.x)*2.)),goods); glowing=(diffuseColor.rgb*.62+vec3(.012,.008,.004))*(vec3(1.,.74,.42)*uNight*1.2+vec3(.42,.40,.38)*(1.-uNight))*(.55+.45*f.y); }
        else if(k==14){ lamplit*=.2; glowing=diffuseColor.rgb*(vec3(.17,.165,.155)*(1.-uNight)+vec3(1.,.82,.56)*uNight*.4); } // inside a shop, under its own lamp
        // Rain darkens what lies open to the sky, and stands in puddles on the roads.
        if(uWet>.01&&k!=14){ float up=smoothstep(.55,.9,g.y)*uWet; diffuseColor.rgb*=1.-up*(k==2?.12:k==7?.3:.34); if(k==1||k==9){ float pool=smoothstep(.52,.62,fbm(p*.23+5.))*up; vec3 e=normalize(cameraPosition-vW); float drop=(vn(p*11.+uTime*vec2(5.,-4.))-.5)*.22*uRain*fine, low=pow(1.-clamp(e.y+drop,0.,1.),3.); diffuseColor.rgb*=1.-.5*pool; glowing+=uSky*(.05+.7*low)*(.3*up+.7*pool); bumpy*=1.-pool; } }
        // Lamps draw long streaks on a smooth or wet road.
        if(uNight>.01&&(k==1||k==9)&&g.y>.7){ vec3 e=normalize(cameraPosition-vW); float ro=(vn(p*19.)-.5)*.1*fine; vec3 m2=reflect(-e,normalize(vec3(ro,1.,ro))); float s=0.; vec3 L[3]; L[0]=lampA(vW); L[1]=lampB(vW); L[2]=lampC(vW); for(int i=0;i<3;i++){ vec3 l=normalize(L[i]-vW); float side=dot(normalize(vec3(m2.z,0.,-m2.x)+1e-5),l), up1=m2.y-l.y; s+=exp(-side*side*(160.-90.*uWet)-up1*up1*(9.-5.*uWet))/(1.+.004*dot(L[i]-vW,L[i]-vW))*step(L[i].y,100.); } glowing+=vec3(1.,.66,.34)*s*uNight*(.10+.75*uWet)*(k==9?.5:1.); }
        ` : `
        if(k==11||k==23){ glowing=diffuseColor.rgb*(k==11?.25+3.4*uNight:.12+3.2*uNight); }
        // Old paint: chalky, scratched, eaten by rust from below and dusty at the foot.
        if(k==31){ vec2 u=vec2(vO.x*.8+vO.z,vO.y+vO.x*.35); float low=1.-smoothstep(.3,1.,vO.y), f=fbm(u*4.6+3.)+.2*(vn(u*29.)-.5)+.1*(vn(u*83.)-.5), r=smoothstep(.585-.13*low,.635-.1*low,f), rim=smoothstep(.5-.13*low,.6-.12*low,f)*(1.-r), l=dot(diffuseColor.rgb,vec3(.3,.5,.2));
          vec3 c=mix(vec3(l),diffuseColor.rgb,.7)*(.72+.42*vn(u*2.1+7.))+.03*vn(u*13.); float cut=step(.988,vn(vec2(u.x*7.+u.y*3.,u.y*210.)))*step(.6,vn(u*3.+20.)); c=mix(c,vec3(.52,.5,.46),cut*.6); c=mix(c,c*vec3(.62,.5,.4),rim); c=mix(c,vec3(.2,.075,.028)*(.55+1.1*vn(u*19.)),r); diffuseColor.rgb=mix(c,vec3(.33,.25,.16),low*.34*(.5+.8*vn(u*8.))); }
        // Living things: fur, cloth with folds, skin and hair. bumpy is the height of the surface, in metres.
        float grainy=0.; if(k>=24&&k<29){ float px=length(fwidth(vO)); grainy=1.-smoothstep(.0015,.009,px); float far=1.-smoothstep(.01,.05,px);
          if(k==24){ float h=vn(vec2(vO.x*150.+vO.y*60.,vO.z*70.-vO.y*38.))+vn(vec2(vO.x*70.-vO.y*150.,vO.z*62.+vO.x*20.)); bumpy=h*.0016*grainy; diffuseColor.rgb*=1.+grainy*(h-1.)*.34+far*(vn(vO.zy*17.+vO.x*9.)-.5)*.16; }
          else if(k==25){ if(pr>0){ vec2 w=vec2(atan(vO.x,vO.z)*.15,vO.y); // printed cotton: flowers, checks or stripes
              if(pr==1){ vec2 g=w/.062, id=floor(g), c=fract(g)-.5-(vec2(h21(id),h21(id+7.))-.5)*.34; float d=length(c), t=atan(c.x,c.y)+h21(id+3.)*6., fl=smoothstep(.05,-.02,d-.3*(.62+.38*cos(5.*t))), lf=smoothstep(.04,-.02,length((fract(g+.5)-.5)*vec2(1.,2.3))-.24); vec3 A=h21(id+11.)>.5?vec3(.9,.86,.72):vec3(.86,.42,.12); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.35,.6,.4)+vec3(.0,.05,.02),lf*far); diffuseColor.rgb=mix(diffuseColor.rgb,mix(A,vec3(.75,.5,.05),smoothstep(.09,.05,d)),fl*far); }
              else if(pr==2){ vec2 q=abs(fract(w/.045)-.5); float l=smoothstep(.36,.4,q.x)*.5+smoothstep(.36,.4,q.y)*.5; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.84,.78),l*.62*far); }
              else { float l=smoothstep(.3,.36,abs(fract(w.x/.028)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.88,.86,.8),l*.6*far); } }
            float a=vO.x*13.+vO.z*11., f=vn(vec2(a+vO.y*2.2,vO.y*3.4-a*.2))+.45*vn(vec2(a*2.3-vO.y*7.,vO.y*6.+a*.4+4.)); bumpy=f*.013*far; diffuseColor.rgb*=(1.+far*(f-.72)*.16)*(1.+grainy*(vn(vec2(vO.x*340.+vO.z*280.,vO.y*420.))-.5)*.12); }
          else if(k==26){ float n=vn(vO.xy*38.+vO.z*21.); diffuseColor.rgb*=1.+grainy*(n-.5)*.1; bumpy=grainy*.00035*vn(vO.xy*420.+vO.z*310.); glowing=diffuseColor.rgb*vec3(.085,.026,.014)*(1.-.6*uNight); }
          else if(k==28){ vec2 u=vec2(vO.z*9.+vO.x*7.,vO.y*13.); vec2 e=vec2(vn(u*.7),vn(u*.7+9.)); float a=abs(vn(u+e*1.6)-.5), d=abs(vn(u*vec2(2.7,2.1)+e.yx*2.)-.5), w=smoothstep(0.,.11,a)*.55+smoothstep(0.,.14,d)*.45; float near=1.-smoothstep(.004,.02,px); bumpy=w*.009*near; diffuseColor.rgb*=(1.+far*(w-.85)*.5)*(1.+far*(fbm(u*.35)-.5)*.35); }
          else { float a=atan(vO.x,vO.z), s=vn(vec2(a*46.,vO.y*22.))+vn(vec2(a*21.+3.,vO.y*9.)); bumpy=grainy*s*.0011; diffuseColor.rgb*=1.+far*(s-1.)*.45; } }`}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        ${world ? 'if(k>0&&k<14)' : 'if(k>=24&&k<29)'}{ vec3 sx=dFdx(-vViewPosition), sy=dFdy(-vViewPosition), r1=cross(sy,normal), r2=cross(normal,sx); float det=dot(sx,r1)*faceDirection; vec3 gr=sign(det)*(dFdx(bumpy)*r1+dFdy(bumpy)*r2); normal=normalize(abs(det)*normal-gr); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += glowing + lamplit * diffuseColor.rgb;');
    if (!world) s.fragmentShader = s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(k==20||k==0) roughnessFactor=.86; if(k==31) roughnessFactor=.88; if(k==21) roughnessFactor=.18; if(k==22) roughnessFactor=.06; if(k==24||k==25) roughnessFactor=.94; if(k==28) roughnessFactor=.84; if(k==26) roughnessFactor=.6; if(k==27) roughnessFactor=.62;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif(k==21) metalnessFactor=.95; if(k>=24&&k<29||k==31) metalnessFactor=0.;');
  };
  mat.customProgramCacheKey = () => world ? 'world' : 'thing';
  return mat;
}
export const paint = dress(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
export const paintTwoSided = dress(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true);
// Vehicles and people: glossy paint, chrome, glass and rubber, told apart by surface kind.
export const gloss = dress(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, metalness: .08 }), false);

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
  at(x, y, z, turn, draw) { const keep = this.base.clone(); this.base.multiply(new THREE.Matrix4().makeRotationY(turn).setPosition(x, y, z)); draw(this); this.base.copy(keep); return this; }
  add(geo, color, x, y, z, sx, sy, sz, { rx = 0, ry = 0, rz = 0, shade = .16, low = 0, high = 1, m, quat } = {}) {
    mat4.compose(pos.set(x, y, z), quat ?? q.setFromEuler(e.set(rx, ry, rz)), scl.set(sx, sy, sz)).premultiply(this.base);
    nm.getNormalMatrix(mat4); col.set(color); const P = geo.attributes.position, N = geo.attributes.normal, kind = m ?? this.wear?.[color] ?? this.kind ?? kindOf.get(color) ?? 0, own = kind === M.window ? Math.abs(Math.sin(mat4.elements[12] * 12.9 + mat4.elements[13] * 7.1 + mat4.elements[14] * 78.2) * 43758.5) % 1 : 0;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i); const k = 1 - shade * (1 - THREE.MathUtils.clamp((v.y - low) / (high - low), 0, 1));
      v.applyMatrix4(mat4); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); own ? this.c.push(own, own, own) : this.c.push(col.r * k, col.g * k, col.b * k); this.k.push(kind); // each window carries its own number, so whole panes light up at night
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
  ring(x, y, z, r, t, color, o = {}) { return this.add(shape(`ring${(t / r).toFixed(2)}`, () => prep(new THREE.TorusGeometry(1, t / r, 8, 26).rotateY(Math.PI / 2))), color, x, y, z, r, r, r, { shade: 0, ...o }); }
  // Side profile (z, y) pushed out to a width, with softened edges: car bodies, cabins, mudguards.
  profile(draw, width, color, { x = 0, bevel = .07, ...o } = {}) {
    const s = new THREE.Shape(); draw(s); const g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 14 }).translate(0, 0, -(width - bevel * 2) / 2).rotateY(-Math.PI / 2);
    return this.add(toCreasedNormals(g, .7), color, x, 0, 0, 1, 1, 1, { low: .2, high: 1.1, shade: .12, ...o });
  }
  tri(a, b, c, color) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c], 3)); g.computeVertexNormals(); return this.add(g, color, 0, 0, 0, 1, 1, 1, { shade: 0 }); }

  geometry() { const g = new THREE.BufferGeometry(); for (const [n, d, s] of [['position', this.p, 3], ['normal', this.n, 3], ['color', this.c, 3], ['m', this.k, 1]]) g.setAttribute(n, new THREE.Float32BufferAttribute(d, s)); return g; }
  mesh({ cast = true, receive = true, material = paint } = {}) { const m = new THREE.Mesh(this.geometry(), material); m.castShadow = cast; m.receiveShadow = receive; return m; }
}

// Flatten a posed group into one mesh, so still figures and traffic cost a single draw.
export function bake(group, material = gloss) {
  group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), list = [];
  group.traverse(o => { if (o.isMesh && o.visible && o.geometry.attributes.m && !o.material.transparent) list.push(o.geometry.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld))); });
  const m = new THREE.Mesh(mergeGeometries(list), material); m.castShadow = m.receiveShadow = true; return m;
}
export function still(o) { o.traverse(c => { c.updateMatrix(); c.matrixAutoUpdate = false; }); return o; }

export function random(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const pick = (list, r = Math.random) => list[Math.floor(r() * list.length)];
