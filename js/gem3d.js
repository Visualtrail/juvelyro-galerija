// Trimatis briliantas: spinduliai lūžta ir atsispindi tikros briliantinio šlifavimo geometrijos viduje.
import { theme, rgb } from './themes.js';

function planes() {
  const out = [], D = Math.PI / 180, g = .02;
  const ring = (n, off, ang, r, y, sign) => {
    for (let k = 0; k < n; k++) {
      const f = (off + k * 360 / n) * D, s = Math.sin(ang * D), c = Math.cos(ang * D);
      out.push(s * Math.cos(f), sign * c, s * Math.sin(f), s * r + c * y);
    }
  };
  const top = g + .44 * Math.tan(34 * D), e = Math.cos(11.25 * D);
  out.push(0, 1, 0, top);
  ring(8, 0, 34, 1, g, 1);
  ring(8, 22.5, 21, .56 * Math.cos(22.5 * D), top, 1);
  ring(16, 11.25, 41.5, e, g, 1);
  ring(16, 11.25, 90, e, 0, 1);
  ring(8, 0, 40.8, 1, g, -1);
  ring(16, 11.25, 42.3, e, g, -1);
  return new Float32Array(out);
}
const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}';
const FS = N => `precision highp float;
varying vec2 v;uniform vec4 P[${N}];uniform mat3 R;uniform vec3 cDeep,cSoft,cAcc,cGlow;uniform float L;
float box(vec3 d,vec3 a,float w,float s){return smoothstep(w,w+s,dot(d,normalize(a)));}
vec3 env(vec3 d){
  float c=cos(L),s=sin(L);d.xz=mat2(c,-s,s,c)*d.xz;
  vec3 k=mix(mix(cDeep,cAcc,.45),mix(cSoft,vec3(1.),.35),smoothstep(-.75,.35,d.y));
  k=mix(k,cDeep,.85*box(d,vec3(.1,.25,1.),.86,.05));
  k=mix(k,cAcc,.7*box(d,vec3(-1.,.35,.2),.8,.12));
  k=mix(k,cDeep,.6*box(d,vec3(.9,-.1,-.5),.84,.06));
  k+=vec3(1.9)*box(d,vec3(.7,1.,.35),.93,.03);
  k+=vec3(1.5)*box(d,vec3(-.6,.9,.7),.95,.02);
  k+=cGlow*1.5*box(d,vec3(-.3,.5,-1.),.9,.05);
  k+=vec3(1.2)*box(d,vec3(1.,.15,.6),.965,.015);
  return k;}
float inside(vec3 o,vec3 d,out vec3 n){float t=1e3;n=vec3(0.);
  for(int i=0;i<${N};i++){float b=dot(d,P[i].xyz);if(b>1e-4){float x=(P[i].w-dot(o,P[i].xyz))/b;if(x<t){t=x;n=P[i].xyz;}}}return max(t,0.);}
float fres(float c,float i){float r=(i-1.)/(i+1.);r*=r;return r+(1.-r)*pow(1.-clamp(c,0.,1.),5.);}
void main(){
  vec3 o=R*vec3(v*1.12,4.),d=R*normalize(vec3(v*.06,-1.));
  float a=-1e3,b=1e3,b2=1e3;vec3 n=vec3(0.);
  for(int i=0;i<${N};i++){float q=dot(d,P[i].xyz),h=P[i].w-dot(o,P[i].xyz);
    if(q<-1e-5){float x=h/q;if(x>a){a=x;n=P[i].xyz;}}else if(q>1e-5)b=min(b,h/q);else if(h<0.)b=-1e3;}
  float cov=smoothstep(0.,.022,b-a);
  if(cov<=0.){gl_FragColor=vec4(0.);return;}
  mat3 I=mat3(R[0][0],R[1][0],R[2][0],R[0][1],R[1][1],R[2][1],R[0][2],R[1][2],R[2][2]);
  float f=fres(-dot(d,n),2.2);
  vec3 col=env(I*reflect(d,n))*f*1.15,thr=vec3(1.-f);
  vec3 x=o+d*a,r=refract(d,n,1./2.2);
  vec3 tint=mix(vec3(1.),cAcc,.2);
  for(int j=0;j<7;j++){
    vec3 m;float t=inside(x,r,m);x+=r*t;thr*=pow(tint,vec3(t*.55));
    vec3 e=refract(r,-m,2.2);
    if(dot(e,e)>.01){
      float k=fres(dot(e,m),2.2);
      vec3 e1=refract(r,-m,2.13),e2=refract(r,-m,2.29);
      if(dot(e1,e1)<.01)e1=e;if(dot(e2,e2)<.01)e2=e;
      col+=thr*(1.-k)*vec3(env(I*e1).r,env(I*e).g,env(I*e2).b);thr*=k;
    }
    r=reflect(r,m);x-=m*1e-4;
    if(max(thr.r,max(thr.g,thr.b))<.02)break;
  }
  col+=thr*mix(cDeep,cSoft,.5);
  col=col/(1.+col*.32)*1.22;
  gl_FragColor=vec4(clamp(col,0.,1.)*cov,cov);
}`;

export function gem3d(box) {
  const cv = document.createElement('canvas');
  const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
  if (!gl) return false;
  const P = planes(), pr = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS(P.length / 4)]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return false; }
    gl.attachShader(pr, s);
  }
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(pr, n);
  gl.uniform4fv(u('P'), P);
  const c = theme();
  gl.uniform3fv(u('cDeep'), rgb(c.deep)); gl.uniform3fv(u('cSoft'), rgb(c.soft)); gl.uniform3fv(u('cAcc'), rgb(c.accent)); gl.uniform3fv(u('cGlow'), rgb(c.glow));
  const uR = u('R'), uL = u('L');
  cv.setAttribute('aria-hidden', 'true');
  box.append(cv);
  let scale = Math.max(1.6, Math.min(devicePixelRatio || 1, 2)), tx = 0, ty = 0, px = 0, py = 0, spin = .35, vel = .0042, last = 0, grab = null, slow = 0, seen = true;
  const size = () => { const s = Math.min(1100, Math.max(64, Math.round(cv.clientWidth * scale))); if (cv.width !== s) { cv.width = cv.height = s; gl.viewport(0, 0, s, s); } };
  const draw = () => {
    size();
    // Pasvirimas į žiūrovą ir sukimas apie akmens ašį
    const A = .98 + py * .16, B = spin, Z = -.3 + px * .1;
    const ca = Math.cos(A), sa = Math.sin(A), cb = Math.cos(B), sb = Math.sin(B), cz = Math.cos(Z), sz = Math.sin(Z);
    const mul = (m, n) => { const o = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = m[i * 3] * n[j] + m[i * 3 + 1] * n[3 + j] + m[i * 3 + 2] * n[6 + j]; return o; };
    const M = mul([cz, -sz, 0, sz, cz, 0, 0, 0, 1], mul([1, 0, 0, 0, ca, -sa, 0, sa, ca], [cb, 0, sb, 0, 1, 0, -sb, 0, cb]));
    // GLSL laiko stulpelius, todėl eilutėmis surašyta M ten tampa M⁻¹: pasaulis → akmuo
    gl.uniformMatrix3fv(uR, false, new Float32Array(M));
    gl.uniform1f(uL, px * .5);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  draw();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { addEventListener('resize', draw); return true; }
  const move = e => { tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; };
  addEventListener('pointermove', move, { passive: true });
  // Akmenį galima pasukti pirštu; slenkant puslapį jis irgi pasisuka.
  cv.style.touchAction = 'pan-y'; cv.style.cursor = 'grab';
  cv.addEventListener('pointerdown', e => { grab = { x: e.clientX, t: e.timeStamp }; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; });
  cv.addEventListener('pointermove', e => { if (!grab) return; const dx = e.clientX - grab.x, k = 3.2 / cv.clientWidth; spin += dx * k; vel = Math.max(-.012, Math.min(.012, dx * k / Math.max(8, e.timeStamp - grab.t))); grab = { x: e.clientX, t: e.timeStamp }; });
  const drop = () => { grab = null; cv.style.cursor = 'grab'; };
  cv.addEventListener('pointerup', drop); cv.addEventListener('pointercancel', drop);
  let sy = scrollY;
  const scr = () => { vel += Math.max(-.002, Math.min(.002, (scrollY - sy) * .00002)); sy = scrollY; };
  addEventListener('scroll', scr, { passive: true });
  new IntersectionObserver(es => { seen = es.at(-1).isIntersecting; }).observe(cv);
  (function tick(now) {
    if (!cv.isConnected) { removeEventListener('pointermove', move); removeEventListener('scroll', scr); gl.getExtension('WEBGL_lose_context')?.loseContext(); return; }
    requestAnimationFrame(tick);
    const dt = now - last;
    if (!seen || document.hidden || dt < 30) return;
    last = now;
    // Lėtesniame įrenginyje mažiname raišką, kad judesys liktų tolygus.
    if (dt < 1000) { slow = dt > 60 ? slow + 1 : 0; if (slow > 8 && scale > .6) { scale *= .75; slow = 0; } if (!grab) { const base = vel < 0 ? -.00018 : .00018; vel += (base - vel) * Math.min(1, dt * .0016); spin += dt * vel; } }
    px += (tx - px) * .06; py += (ty - py) * .06;
    draw();
  })(performance.now());
  return true;
}
