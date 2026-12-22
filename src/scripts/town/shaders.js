export const COMMON = /* glsl */ `
precision highp float;
uniform float uDay, uTime; uniform vec3 uBg, uSun, uGreen; uniform vec2 uFog;
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec3 fog(vec3 c, float d){ return mix(c, uBg, smoothstep(uFog.x, uFog.y, d)); }
`;
export const TOWN_VS = /* glsl */ `
uniform float uRise, uHover, uFlip, uTime; uniform vec2 uFrom; attribute vec4 a; varying vec3 vP; varying float vD; flat varying vec4 vA; varying float vHot;
float hsh(float n){ return fract(sin(n)*43758.5453); }
void main(){
  vec3 p = position; float V = ${"0.62"}; vA = a; vP = p;
  float r = clamp(uRise*2.6 - distance(p.xz, uFrom)*.0068 - hsh(a.z*1.7)*.28, 0., 1.); r = 1. - pow(1.-r, 4.);
  float hot = (a.z > .5 && abs(a.z-uHover) < .5) ? 1. : 0.; vHot = hot;
  p.y *= r; if (hot > .5 && position.y > a.y*V + .01 || (hot > .5 && a.x < .5)) p.y += 1.1;
  p.y -= (1.-r)*.4; if (uFlip > .5) p.y = -p.y;
  vec4 mv = modelViewMatrix*vec4(p,1.); vD = -mv.z; gl_Position = projectionMatrix*mv;
}`;
export const TOWN_FS = COMMON + /* glsl */ `
uniform sampler2D tShade, tH; uniform vec2 uGrid; uniform float uFlip; varying vec3 vP; varying float vD; flat varying vec4 vA; varying float vHot;
const float V = ${"0.62"};
float H(ivec2 c){ if(c.x<0||c.y<0||c.x>=int(uGrid.x)||c.y>=int(uGrid.y)) return 0.; return texelFetch(tH, c, 0).r*255.*V; }
float line(float v, float w){ float d = abs(fract(v-.5)-.5), f = fwidth(v); return (1.-smoothstep(w*.5, w*.5+f*1.2, d))*clamp(1.4-f*7., 0., 1.); }
void main(){
  int dir = int(vA.x+.5), mat = int(vA.w+.5); float id = vA.z;
  vec3 N = dir==0?vec3(0,1,0):dir==1?vec3(1,0,0):dir==2?vec3(-1,0,0):dir==3?vec3(0,0,1):vec3(0,0,-1);
  vec3 P = vP + N*.02;
  // light
  float sh = texture2D(tShade, (P.xz + (dir==0?vec2(0.):N.xz*.5))/uGrid).r, ndl = max(0., dot(N, uSun));
  float lit = smoothstep(-.12, .3, P.y - sh)*smoothstep(0., .12, ndl);
  float ao = 1.;
  if (dir==0) {
    ivec2 c = ivec2(floor(P.xz)); vec2 f = fract(P.xz); float o = 0.;
    vec4 e = clamp((vec4(H(c+ivec2(-1,0)), H(c+ivec2(1,0)), H(c+ivec2(0,-1)), H(c+ivec2(0,1))) - P.y)*.55, 0., 1.);
    vec4 w = pow(vec4(1.-f.x, f.x, 1.-f.y, f.y), vec4(1.7)); o = dot(e, w);
    vec4 k = clamp((vec4(H(c+ivec2(-1,-1)), H(c+ivec2(1,-1)), H(c+ivec2(-1,1)), H(c+ivec2(1,1))) - P.y)*.55, 0., 1.);
    o = max(o, dot(k, vec4(w.x*w.z, w.y*w.z, w.x*w.w, w.y*w.w)));
    ao = 1. - .5*min(1., o);
  } else ao = mix(.6, 1., smoothstep(0., 2.4, P.y - vA.y*V));
  // materials: 1 land 2 road 3 park 4 building 5 castle 6 rock 7 lighthouse 8 tree
  bool built = mat==4||mat==5||mat==7;
  float jit = hash(vec2(id*.37, id*.11+.3))-.5;
  vec3 dayA = built ? vec3(1.) : mat==2 ? vec3(.86,.872,.862) : mat==3 ? vec3(.82,.84,.822) : mat==8 ? vec3(.715,.75,.72) : mat==6 ? vec3(.76,.775,.762) : vec3(.905,.916,.904);
  if (built) dayA *= 1. + jit*.05;
  vec3 nightA = built ? vec3(.50,.54,.515)*(1.+jit*.35) : mat==2 ? vec3(.15,.165,.155) : mat==3 ? vec3(.105,.13,.112) : mat==8 ? vec3(.085,.115,.093) : vec3(.165,.185,.17);
  float g = dir==0 ? max(line(P.x,.0), line(P.z,.0)) : max(line(dir<3?P.z:P.x,.0), line(P.y/(2.*V),.0));
  float face = dir==0?1.:dir==1?.93:dir==3?.86:dir==4?.8:.74;
  vec3 day = dayA*ao*(mix(vec3(.615,.65,.63), vec3(.71,.735,.72), face) + lit*(.17+.17*ndl+.0)*vec3(1.02,1.,.97));
  day *= 1. - g*.07;
  vec3 night = nightA*(.4+.6*ao)*((dir==0?.62:face*.42) + lit*.6*(.25+.75*ndl)); night *= 1. + g*.35;
  // windows
  if (built && dir>0 && mat!=5) {
    vec2 q = vec2(dir<3?P.z:P.x, P.y/V), uv = q*vec2(2.,1.), c = floor(uv), f = fract(uv); float fw = max(fwidth(uv.x), fwidth(uv.y));
    float in_ = step(.26,f.x)*step(f.x,.74)*step(.26,f.y)*step(f.y,.8)*step(vA.y+.4, q.y)*clamp(1.5-fw*1.1, .35, 1.);
    float r = hash(c + vec2(id*1.31+float(dir)*7., id*.73)), on = step(.62, r)*step(.02, fract(r*91.+uTime*.004));
    day = mix(day, day*vec3(.62,.665,.64), in_*.8); night = mix(night, mix(night*.42, vec3(1.,1.,.94)*(.62+.38*fract(r*17.)), on), in_);
  }
  if (mat==7) night += step(vA.y, 4.)*step(7.6, P.y)*.9;
  if (mat==2 && dir==0) { vec2 c = floor(P.xz), f = abs(fract(P.xz)-.5); night += step(.93, hash(c+3.))*step(max(f.x,f.y), .13)*vec3(.85,.92,.86); }
  vec3 col = mix(night, day, uDay);
  col = mix(col, uGreen*(dir==0?1.12:dir==1?.96:.72), vHot);
  if (uFlip > .5) col = mix(uBg, col, mix(.8,.34,uDay)*exp(-P.y*.05));
  gl_FragColor = vec4(fog(col, vD), 1.);
}`;
export const SEA_VS = `varying vec2 vS; varying float vD; void main(){ vec4 w = modelMatrix*vec4(position,1.); vS = w.xz; vec4 mv = viewMatrix*w; vD = -mv.z; gl_Position = projectionMatrix*mv; }`;
export const SEA_FS = COMMON + /* glsl */ `varying vec2 vS; varying float vD;
void main(){ // flat water. Little blocks of it break up the reflection.
  vec2 q = vS*vec2(1.6,.55), c = floor(q); float n = hash(c), t = sin(uTime*(.5+n*.9)+n*40.)*.5+.5;
  float far = clamp(1.6 - max(fwidth(q.x), fwidth(q.y))*1.3, 0., 1.);
  float a = mix(.4, .12 + .62*step(.45, t), far);
  gl_FragColor = vec4(uBg, a);
}`;
export const BOAT_VS = `uniform float uTime; attribute vec4 inst; attribute float sz; varying vec3 vN; varying float vD; varying float vY; flat varying float vK;
void main(){ vec3 p = position*sz; float c = cos(inst.z), s = sin(inst.z), b = sin(uTime*.9+inst.w*6.28); p.y += .05*b; p.x += p.y*.05*b; vY = position.y; vK = inst.w;
  p.xz = mat2(c,s,-s,c)*p.xz; vN = normal; vN.xz = mat2(c,s,-s,c)*vN.xz; vec4 mv = modelViewMatrix*vec4(p + vec3(inst.x,0.,inst.y),1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`;
export const BOAT_FS = COMMON + `varying vec3 vN; varying float vD; varying float vY; flat varying float vK;
void main(){ float f = vN.y>.5?1.:abs(vN.x)>.7?.84:.74; float l = max(0.,dot(vN,uSun)); vec3 day = vec3(1.)*(.74*f+.0+.26*l), night = vec3(.42,.455,.43)*(f*.8+l*.6);
  if (vY < .17) { day *= .9; night *= .8; } night += step(.55,vK)*step(1.56,vY)*.9; gl_FragColor = vec4(fog(mix(night,day,uDay), vD),1.); }`;
export const SHOP_VS = `uniform float uBuild; attribute vec2 c; attribute vec4 cen; varying vec3 vN; varying vec2 vC; varying float vD; varying vec3 vL;
void main(){ float t = clamp(uBuild*2.1 - cen.w*1.1, 0., 1.), e = 1.-pow(1.-t, 3.); vec3 d = position - cen.xyz; float r = fract(cen.w*91.7), an = (1.-e)*(r-.5)*7.;
  mat2 m = mat2(cos(an), sin(an), -sin(an), cos(an)); d.xz = m*d.xz; d.xy = m*d.xy; vN = normal; vN.xz = m*vN.xz;
  vec3 p = cen.xyz + d*smoothstep(0.,.22,t) + (1.-e)*vec3((r-.5)*6., 5.+fract(r*7.3)*6., (fract(r*3.1)-.5)*8.); vC = c; vL = position;
  vec4 mv = modelViewMatrix*vec4(p,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; if (t <= 0.) gl_Position = vec4(2.,2.,2.,1.); }`;
export const SHOP_FS = COMMON + `uniform float uOpen; varying vec3 vN; varying vec2 vC; varying float vD; varying vec3 vL;
void main(){ int k = int(vC.x+.5); vec3 N = normalize(vN); float ao = mix(.62,1.,vC.y), l = max(0.,dot(N,uSun)), f = N.y>.5?1.:abs(N.x)>.6?.92:.8;
  vec3 a = k==1?uGreen:k==2?vec3(.97,.985,.965):k==3?vec3(.055,.065,.058):k==4?vec3(.13,.16,.145):vec3(.17,.19,.178);
  vec3 day = a*ao*(.74*f+.34*l), night = a*ao*(.40*f+.2*l)*(k==1?1.25:1.);
  if (k==4) { vec3 glow = vec3(1.,1.,.94); night = glow*(.86+.14*ao); day = mix(day, glow, uOpen*.0) + .05; }
  vec3 q = vL/.16; vec2 w = abs(N.y)>.5?q.xz:abs(N.x)>.5?q.yz:q.xy; vec2 e = abs(fract(w-.5)-.5), fw = fwidth(w); float g = max(1.-smoothstep(0.,fw.x*1.2,e.x), 1.-smoothstep(0.,fw.y*1.2,e.y))*clamp(1.3-max(fw.x,fw.y)*3.,0.,1.);
  vec3 c = mix(night, day, uDay); c *= k==4 ? 1.-g*.05 : 1.-g*.1; gl_FragColor = vec4(fog(c, vD),1.); }`;
