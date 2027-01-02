'use strict';
// ============================================================================
//  ENGINE — tiny WebGL2 renderer. Deliberately plain: one lit shader, one
//  billboard shader, vertex-coloured triangle meshes. Every call here maps
//  directly to OpenGL ES 3 / GL 4.6 for the PS5 (Mesa) port.
// ============================================================================

// ---------- math ----------
const M4 = {
  ident() { const m = new Float32Array(16); m[0] = m[5] = m[10] = m[15] = 1; return m; },
  mul(a, b, out = new Float32Array(16)) {
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      out[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return out;
  },
  persp(fovy, aspect, near, far) {
    const f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
    m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
    return m;
  },
  lookAt(e, t, u) {
    let zx = e[0] - t[0], zy = e[1] - t[1], zz = e[2] - t[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = u[1] * zz - u[2] * zy, xy = u[2] * zx - u[0] * zz, xz = u[0] * zy - u[1] * zx;
    l = Math.hypot(xx, xy, xz); xx /= l; xy /= l; xz /= l;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const m = new Float32Array(16);
    m[0] = xx; m[1] = yx; m[2] = zx; m[4] = xy; m[5] = yy; m[6] = zy; m[8] = xz; m[9] = yz; m[10] = zz;
    m[12] = -(xx * e[0] + xy * e[1] + xz * e[2]);
    m[13] = -(yx * e[0] + yy * e[1] + yz * e[2]);
    m[14] = -(zx * e[0] + zy * e[1] + zz * e[2]); m[15] = 1;
    return m;
  },
  // translation, euler (applied Y then X then Z), scale
  trs(x, y, z, rx, ry, rz, sx, sy, sz, out = new Float32Array(16)) {
    const cx = Math.cos(rx), sxr = Math.sin(rx), cy = Math.cos(ry), syr = Math.sin(ry), cz = Math.cos(rz), szr = Math.sin(rz);
    // R = Ry * Rx * Rz
    const m00 = cy * cz + syr * sxr * szr, m01 = -cy * szr + syr * sxr * cz, m02 = syr * cx;
    const m10 = cx * szr, m11 = cx * cz, m12 = -sxr;
    const m20 = -syr * cz + cy * sxr * szr, m21 = syr * szr + cy * sxr * cz, m22 = cy * cx;
    out[0] = m00 * sx; out[1] = m10 * sx; out[2] = m20 * sx; out[3] = 0;
    out[4] = m01 * sy; out[5] = m11 * sy; out[6] = m21 * sy; out[7] = 0;
    out[8] = m02 * sz; out[9] = m12 * sz; out[10] = m22 * sz; out[11] = 0;
    out[12] = x; out[13] = y; out[14] = z; out[15] = 1;
    return out;
  },
  pt(m, x, y, z) {
    return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  },
  invert(m) {
    const inv = new Float32Array(16);
    inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
    inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
    inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
    inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
    inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
    inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
    inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
    inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
    inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
    inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
    inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
    inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
    inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
    inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
    inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
    inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
    let det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
    det = det ? 1 / det : 0;
    for (let i = 0; i < 16; i++) inv[i] *= det;
    return inv;
  },
};
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist2 = (ax, az, bx, bz) => (ax - bx) * (ax - bx) + (az - bz) * (az - bz);
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
function hexRGB(h) { return [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255]; }
function mixRGB(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
function rgbCss(c, a = 1) { return `rgba(${(c[0] * 255) | 0},${(c[1] * 255) | 0},${(c[2] * 255) | 0},${a})`; }

// deterministic RNG
function mulberry(seed) {
  return function () {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function hash2(x, z, s = 0) {
  let h = (x * 374761393 + z * 668265263 + s * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function vnoise(x, z, s = 0) {
  const xi = Math.floor(x), zi = Math.floor(z), xf = x - xi, zf = z - zi;
  const u = xf * xf * (3 - 2 * xf), v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, z, oct, s = 0) {
  let sum = 0, amp = 1, f = 1, norm = 0;
  for (let i = 0; i < oct; i++) { sum += vnoise(x * f, z * f, s + i * 17) * amp; norm += amp; amp *= 0.5; f *= 2.03; }
  return sum / norm;
}

// ---------- GL setup ----------
const canvas = document.getElementById('gl');
const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
if (!gl) {
  document.body.innerHTML = '<div style="color:#fff;padding:40px;font-family:sans-serif">WebGL2 is not available in this browser.</div>';
  throw new Error('no webgl2');
}

// ============================================================================
//  RENDERER v2 — linear HDR, sun shadow map, emissive vertices, wind sway,
//  cloud shadows, detail noise, instanced grass, water shader, bloom + ACES.
// ============================================================================
M4.ortho = (l, r, b, t, n, f) => { const m = new Float32Array(16); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = -2 / (f - n); m[12] = -(r + l) / (r - l); m[13] = -(t + b) / (t - b); m[14] = -(f + n) / (f - n); m[15] = 1; return m; };

const GFX_PRESETS = {
  low: { name: 'Low', shadows: false, bloom: false, grass: false, ssao: false, dof: false, dpr: 1, shadowSize: 1024, grassDist: 0, materials: false },
  medium: { name: 'Medium', shadows: true, bloom: true, grass: true, ssao: false, dof: false, dpr: 1, shadowSize: 2048, grassDist: 46, materials: true },
  high: { name: 'High', shadows: true, bloom: true, grass: true, ssao: true, dof: true, dpr: 1.5, shadowSize: 2048, grassDist: 52, materials: true, rays: true },
  ultra: { name: 'Ultra', shadows: true, bloom: true, grass: true, ssao: true, dof: true, dpr: 2, shadowSize: 4096, grassDist: 64, materials: true, rays: true },
};
const GFX = { preset: (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) ? 'medium' : 'high' }; // phones/tablets start lighter
try { const q = localStorage.getItem('isekai_gfx'); if (GFX_PRESETS[q]) GFX.preset = q; } catch (e) { }
// crash guard: if the last session ended without closing normally (e.g. the browser ran out of memory and reloaded),
// step the graphics down one level so the game fits on this device next time
let CRASH_NOTE = null;
try {
  if (localStorage.getItem('isekai_alive') === '1') {
    const order = ['ultra', 'high', 'medium', 'low'], i = order.indexOf(GFX.preset);
    if (i >= 0 && i < order.length - 1) { CRASH_NOTE = `The game closed unexpectedly last time, so graphics were lowered to ${GFX_PRESETS[order[i + 1]].name}. You can change this in Settings.`; GFX.preset = order[i + 1]; localStorage.setItem('isekai_gfx', GFX.preset); }
  }
  localStorage.setItem('isekai_alive', '1');
  const bye = () => { try { localStorage.setItem('isekai_alive', '0'); } catch (e) { } };
  addEventListener('pagehide', bye); addEventListener('beforeunload', bye);
  document.addEventListener('visibilitychange', () => { try { localStorage.setItem('isekai_alive', document.hidden ? '0' : '1'); } catch (e) { } });
} catch (e) { }
Object.assign(GFX, GFX_PRESETS[GFX.preset]);
GFX.high = GFX.preset !== 'low';
const HDR_OK = !!gl.getExtension('EXT_color_buffer_float');
gl.getExtension('OES_texture_float_linear');
let DEPTH_OK = true; // set false if depth resolve is unsupported

// noise texture (tileable value noise, 256x256, R8) for detail, clouds, water
const noiseTex = (() => {
  const S = 256, d = new Uint8Array(S * S);
  const g = (x, y, f, s) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi; const h = (a, b) => hash2(((a % f) + f) % f, ((b % f) + f) % f, s); const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf); return lerp(lerp(h(xi, yi), h(xi + 1, yi), u), lerp(h(xi, yi + 1), h(xi + 1, yi + 1), u), v); };
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let v = 0, a = 0.5, f = 8; for (let o = 0; o < 5; o++) { v += g(x / S * f, y / S * f, f, o) * a; a *= 0.5; f *= 2; } d[y * S + x] = clamp(v * 255 * 1.03, 0, 255); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, S, S, 0, gl.RED, gl.UNSIGNED_BYTE, d);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  { const af = gl.getExtension('EXT_texture_filter_anisotropic'); if (af) gl.texParameterf(gl.TEXTURE_2D, af.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); } // crisp detail at grazing angles
  return t;
})();

const MAX_PL = 12;
const GL_SWAY = `
uniform float uTime; uniform vec2 uWind;
vec3 sway(vec3 w, float s){ if(s<=0.0) return w; float ph = w.x*0.35 + w.z*0.27;
  w.x += (sin(uTime*1.6+ph)*0.6 + sin(uTime*3.7+ph*2.3)*0.25) * s * 0.12 * (0.6+uWind.x);
  w.z += (cos(uTime*1.3+ph*1.4)*0.5) * s * 0.08 * (0.6+uWind.x); return w; }`;
// hashing / voronoi for procedural materials
const GL_NOISE = `
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
vec2 h22(vec2 p){ float n = h21(p); return vec2(n, h21(p+n*17.13)); }
vec3 voro(vec2 x){
  vec2 n = floor(x), f = fract(x), mg = vec2(0.0), mr = vec2(0.0); float md = 8.0, id = 0.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(float(i),float(j)); vec2 r = g + h22(n+g)*0.85 - f; float d = dot(r,r); if(d<md){ md=d; mr=r; mg=g; id=h21(n+g); } }
  float ed = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = mg + vec2(float(i),float(j)); vec2 r = g + h22(n+g)*0.85 - f; vec2 dd = r - mr; if(dot(dd,dd)>0.00001) ed = min(ed, dot(0.5*(mr+r), normalize(dd))); }
  return vec3(ed, id, sqrt(md));
}`;
const GL_LIGHT = `
uniform vec3 uSunDir, uSunCol, uSky, uGround, uFog, uCam;
uniform float uFogNear, uFogFar, uShadowStr, uClouds, uShadowTexel, uMist, uMistH;
uniform mat4 uLightVP; uniform highp sampler2DShadow uShadow; uniform sampler2D uNoise; uniform int uUseShadow;
uniform vec4 uPL[${MAX_PL}]; uniform vec3 uPLC[${MAX_PL}]; uniform int uNPL;
const vec2 PD[8] = vec2[8](vec2(-0.613,0.617), vec2(0.170,-0.040), vec2(-0.299,-0.791), vec2(0.645,0.493), vec2(-0.651,-0.012), vec2(0.421,-0.698), vec2(-0.082,0.966), vec2(0.951,-0.211));
float shadowAt(vec3 w, vec3 n){
  if(uUseShadow==0) return 1.0;
  vec4 p = uLightVP * vec4(w + n*0.07, 1.0); vec3 c = p.xyz/p.w*0.5+0.5;
  if(c.x<0.0||c.x>1.0||c.y<0.0||c.y>1.0||c.z>1.0) return 1.0;
  float ang = texture(uNoise, gl_FragCoord.xy*0.0731).r*6.283; mat2 rot = mat2(cos(ang), sin(ang), -sin(ang), cos(ang));
  float b = 0.0011, s = 0.0; float r = uShadowTexel*1.9;
  for(int i=0;i<8;i++) s += texture(uShadow, vec3(c.xy + rot*PD[i]*r, c.z-b));
  float edge = smoothstep(0.0,0.06,min(min(c.x,1.0-c.x),min(c.y,1.0-c.y)));
  return mix(1.0, s*0.125, edge);
}
float cloudAt(vec3 w){ if(uClouds<=0.0) return 1.0; float n = texture(uNoise, w.xz*0.0035 + vec2(uTime*0.004, uTime*0.0025)).r; return 1.0 - uClouds*smoothstep(0.48,0.72,n); }
// fol: foliage amount (wrap lighting + translucency); met: metallic reflection amount
vec3 lightAt(vec3 w, vec3 n, vec3 base, float spec, float specPow, float rim, float fol, float met){
  float nd = dot(n, uSunDir);
  float ndl = mix(max(nd, 0.0), nd*0.45+0.55, fol);
  float sh = mix(1.0, shadowAt(w, n), uShadowStr) * cloudAt(w);
  vec3 amb = mix(uGround, uSky, n.y*0.5+0.5);
  vec3 L = amb + uSunCol * ndl * sh;
  vec3 v = normalize(uCam - w);
  vec3 col = base * L;
  if(fol>0.0) col += base * uSunCol * pow(clamp(-nd*0.5+0.5, 0.0, 1.0), 2.0) * 0.32 * fol * sh;
  if(spec>0.0){ vec3 hv = normalize(uSunDir + v); col += uSunCol * pow(max(dot(n,hv),0.0), specPow) * spec * sh; }
  if(met>0.0){ float fr = pow(1.0-max(dot(n,v),0.0), 3.0); vec3 env = mix(uGround, uSky*1.3, reflect(-v,n).y*0.5+0.5); col = mix(col, base*L*0.55 + base*env*(0.7+fr*1.2), met*0.5); }
  for(int i=0;i<${MAX_PL};i++){ if(i>=uNPL) break;
    vec3 d = uPL[i].xyz - w; float l = length(d);
    float att = clamp(1.0 - l/uPL[i].w, 0.0, 1.0); att*=att;
    col += base * uPLC[i] * att * (0.3 + 0.7*max(dot(n, d/l),0.0));
    if(spec>0.0 || met>0.0){ vec3 hv2 = normalize(d/l + v); col += uPLC[i] * att * pow(max(dot(n,hv2),0.0), 40.0) * (spec + met) * 0.6; }
  }
  if(rim>0.0) col += uSky * pow(1.0-max(dot(n,v),0.0), 3.0) * rim;
  return col;
}
vec3 applyFog(vec3 c, vec3 w){
  float dist = length(uCam - w);
  float f = clamp((dist - uFogNear)/(uFogFar-uFogNear), 0.0, 1.0); c = mix(c, uFog, f*f*(3.0-2.0*f));
  if(uMist>0.0){ float m = uMist * exp(-max(w.y - uMistH, 0.0)*0.75) * smoothstep(6.0, 30.0, dist) * (0.75 + 0.5*texture(uNoise, w.xz*0.02 + uTime*0.006).r); c = mix(c, uFog*1.15, clamp(m, 0.0, 0.85)); }
  return c; }`;
const GL_DEPTH = `
uniform sampler2D uDepth; uniform vec2 uRes, uNF; uniform int uUseDepth;
float linZ(float d){ float z = d*2.0-1.0; return 2.0*uNF.x*uNF.y/(uNF.y+uNF.x - z*(uNF.y-uNF.x)); }
float sceneLin(){ return linZ(texture(uDepth, gl_FragCoord.xy/uRes).r); }`;

function compile(vs, fs, attribs = ['aPos', 'aCol', 'aUV']) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) + '\n' + src.split('\n').map((l, i) => (i + 1) + ': ' + l).join('\n'));
    gl.attachShader(p, s);
  }
  attribs.forEach((a, i) => gl.bindAttribLocation(p, i, a));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const name = info.name.replace('[0]', ''); u[name] = gl.getUniformLocation(p, info.name); }
  return { p, u };
}

// main lit shader — vertex: pos3 col3 emis1 sway1. emis < 0 encodes a procedural material id.
const LIT = compile(`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aCol; layout(location=2) in vec2 aES; layout(location=3) in vec3 aNrm;
uniform mat4 uModel, uVP; uniform float uWave; ${GL_SWAY}
out vec3 vW; out vec3 vC; out float vE; out float vS; out vec3 vN; out vec3 vL;
void main(){
  vec4 w = uModel * vec4(aPos,1.0);
  vN = mat3(uModel) * aNrm; vL = aPos;
  w.xyz = sway(w.xyz, aES.y);
  if(uWave>0.0){ w.y += (sin(w.x*0.6+uTime*1.7)*0.08 + cos(w.z*0.5+uTime*1.3)*0.08)*uWave; }
  vW = w.xyz; vC = aCol; vE = aES.x; vS = aES.y; gl_Position = uVP * w;
}`, `#version 300 es
precision highp float;
in vec3 vW; in vec3 vC; in float vE; in float vS; in vec3 vN; in vec3 vL; out vec4 o;
uniform mat4 uModel;
uniform vec4 uTint; uniform vec3 uEmis; uniform float uAlpha, uDetail, uSpec, uRim, uNight, uCullR; uniform vec2 uCullC; uniform int uMats;
uniform float uActor; uniform vec4 uSeason, uSeason2; // seasonal foliage tint (rgb, amount) + second tint (rgb, snow cover)
${GL_SWAY}
${GL_NOISE}
${GL_LIGHT}
void main(){
  if(uCullR > 0.0 && distance(vW.xz, uCullC) < uCullR) discard; // far-LOD terrain hidden where detailed chunks exist
  vec3 n = cross(dFdx(vW), dFdy(vW)); float nl = length(n);
  n = nl > 1e-12 ? n / nl : vec3(0.0, 1.0, 0.0); // tiny/edge-on triangles: avoid NaN (it smears into glowing boxes)
  if (dot(n, uCam - vW) < 0.0) n = -n;
  if (dot(vN, vN) > 0.01) { vec3 sn = normalize(vN); if (dot(sn, n) < 0.0) sn = -sn; n = normalize(mix(n, sn, 0.92)); } // smooth-shaded characters
  vec3 base = pow(mix(vC, uTint.rgb, uTint.a), vec3(2.2));
  float mat = vE < -0.5 ? floor(-vE + 0.5) : 0.0;
  float spec = uSpec, sp = 24.0, met = 0.0, glint = 0.0;
  vec3 an = abs(n); bool horiz = an.y > 0.6;
  vec2 uv = horiz ? vW.xz : vec2(an.x > an.z ? vW.z : vW.x, vW.y);
  if(uDetail>0.0 && mat < 0.5){
    vec2 uv2 = vW.xz + vec2(vW.y*0.7, -vW.y*0.4);
    float d1 = texture(uNoise, uv2*0.31).r, d2 = texture(uNoise, uv2*1.37).r;
    base *= mix(1.0, 0.72 + d1*0.38 + (d2-0.5)*0.22, uDetail);
  }
  float camD = length(uCam - vW), dlod = 1.0 - smoothstep(22.0, 75.0, camD), fine = 1.0 - smoothstep(8.0, 30.0, camD);
  if(mat > 0.5 && uMats == 1){
    float nz = texture(uNoise, vW.xz*0.07).r;
    if(mat < 1.5){ // cobblestones
      vec3 v = voro(uv*1.6); float e = smoothstep(0.015, 0.1, v.x);
      base *= mix(0.38, 1.0, e) * (0.8 + v.y*0.38) * (0.9 + nz*0.2);
      if(horiz){ vec3 vx = voro((uv+vec2(0.04,0.0))*1.6), vz = voro((uv+vec2(0.0,0.04))*1.6);
        float hh = smoothstep(0.0,0.16,v.x), hx = smoothstep(0.0,0.16,vx.x), hz = smoothstep(0.0,0.16,vz.x);
        n = normalize(n + vec3(hh-hx, 0.0, hh-hz)*2.2); }
      spec = 0.12; sp = 30.0;
    } else if(mat < 2.5){ // sand ripples + glints
      float ph = vW.x*2.6 + vW.z*1.1 + nz*12.0; float r = sin(ph);
      float ph2 = vW.x*7.3 - vW.z*3.1 + texture(uNoise, vW.xz*0.21).r*9.0; float r2 = sin(ph2);
      float gA = texture(uNoise, vW.xz*4.7).r, gB = texture(uNoise, vW.xz*13.1 + 0.5).r;
      float streak = texture(uNoise, vec2(vW.x*0.05 + vW.z*0.02, vW.z*0.6)).r;
      base *= (0.93 + r*0.07*dlod) * (1.0 + r2*0.035*fine) * (0.9 + gA*0.16*dlod + (gB-0.5)*0.14*fine) * (0.94 + streak*0.1);
      n = normalize(n + (vec3(cos(ph)*0.16, 0.0, cos(ph)*0.07) + vec3(cos(ph2)*0.06, 0.0, -cos(ph2)*0.03)*fine + vec3(gB-0.5, 0.0, gA-0.5)*0.12*fine) * dlod);
      glint = smoothstep(0.86, 0.9, texture(uNoise, vW.xz*0.83).r) * smoothstep(0.55, 0.8, texture(uNoise, vW.xz*0.61 + vec2(uTime*0.05, -uTime*0.03)).r) * 0.8;
    } else if(mat < 3.5){ // snow: soft bumps + sparkle
      float b1 = texture(uNoise, vW.xz*0.45).r; n = normalize(n + vec3(b1-0.5, 0.0, texture(uNoise, vW.xz*0.45+0.3).r-0.5)*0.35);
      base *= 0.94 + b1*0.1;
      glint = smoothstep(0.84, 0.88, texture(uNoise, vW.xz*0.97).r) * smoothstep(0.5, 0.8, texture(uNoise, vW.xz*0.71 + vec2(-uTime*0.04, uTime*0.05)).r) * 1.4;
      spec = 0.25; sp = 18.0;
    } else if(mat < 4.5){ // rock: strata + cracks
      float s = sin(vW.y*5.0 + texture(uNoise, uv*0.09).r*9.0);
      base *= 0.82 + 0.18*s; vec3 v = voro(uv*0.9); base *= mix(0.55, 1.0, smoothstep(0.0, 0.035, v.x)) * (0.9 + v.y*0.2);
      n = normalize(n + vec3(s*0.12, 0.0, -s*0.08));
      if(fine > 0.0){ float gr = texture(uNoise, uv*5.3).r; base *= mix(1.0, 0.85 + gr*0.3, fine); n = normalize(n + vec3(gr-0.5)*0.25*fine); }
    } else if(mat < 5.5){ // dirt / path with pebbles
      vec3 v = voro(vW.xz*3.2); float peb = (1.0 - smoothstep(0.12, 0.3, v.z)) * step(0.55, v.y);
      base *= (0.84 + texture(uNoise, vW.xz*0.6).r*0.3) * mix(1.0, 0.75 + v.y*0.6, peb);
      if(peb > 0.0) n = normalize(n + vec3(-v.z, 0.0, -v.z)*0.4*peb);
      if(fine > 0.0){ vec2 pg = vW.xz*9.0, pc = floor(pg); float pid = h21(pc), sp = (1.0 - smoothstep(0.1, 0.28, length(fract(pg) - 0.5 - (h22(pc) - 0.5)*0.4))) * step(0.6, pid); base *= mix(1.0, 0.8 + pid*0.45, sp*fine);
        n = normalize(n + vec3(texture(uNoise, vW.xz*5.0).r-0.5, 0.0, texture(uNoise, vW.xz*5.0+0.4).r-0.5)*0.3*fine); }
    } else if(mat < 6.5){ // meadow ground
      float g1 = texture(uNoise, vW.xz*0.9).r, g2 = texture(uNoise, vW.xz*3.1).r;
      base *= 0.82 + g1*0.28 + (g2-0.5)*0.15;
      vec3 v = voro(vW.xz*0.8); base *= mix(1.0, 0.85, (1.0-smoothstep(0.0, 0.25, v.z))*step(0.8, v.y));
      if(fine > 0.0){ // close up: tiny blades, clover patches and bare soil specks
        float b1 = texture(uNoise, vec2(vW.x*9.0, vW.z*2.2)).r, b2 = texture(uNoise, vec2(vW.x*2.4 + 0.3, vW.z*9.5)).r;
        float blades = max(b1, b2); base *= mix(1.0, 0.8 + blades*0.4, fine);
        vec2 cg = vW.xz*5.5, cc = floor(cg); float clover = (1.0 - smoothstep(0.18, 0.32, length(fract(cg) - 0.5 - (h22(cc) - 0.5)*0.4))) * step(0.82, h21(cc)) * smoothstep(0.45, 0.6, g1);
        base = mix(base, base*vec3(0.9, 1.18, 0.85), clover*fine);
        float soil = smoothstep(0.72, 0.8, texture(uNoise, vW.xz*6.1 + 0.7).r) * (1.0 - smoothstep(0.4, 0.7, g1));
        base = mix(base, base*vec3(1.25, 0.95, 0.7)*0.8, soil*fine*0.7);
        n = normalize(n + vec3(b1-0.5, 0.0, b2-0.5)*0.22*fine);
      }
    } else if(mat < 7.5){ // plaster / stucco
      float s1 = texture(uNoise, uv*2.3).r, s2 = texture(uNoise, uv*7.0).r;
      base *= 0.9 + s1*0.12 + (s2-0.5)*0.06; n = normalize(n + (vec3(s2, s1, s2)-0.5)*0.08);
    } else if(mat < 8.5){ // wood grain + plank seams
      vec2 g = horiz ? vec2(vW.x*0.22, vW.z*3.2) : vec2(uv.x*3.2, uv.y*0.22);
      float gr = texture(uNoise, g).r; float rings = sin(gr*40.0)*0.5+0.5;
      base *= 0.78 + gr*0.25 + rings*0.08;
      float seam = horiz ? fract(vW.z*2.0) : fract(uv.x*2.0);
      base *= mix(0.6, 1.0, smoothstep(0.0, 0.05, seam) * smoothstep(1.0, 0.95, seam));
      spec = 0.08; sp = 16.0;
    } else if(mat < 9.5){ // stone blocks / brick
      vec2 b = horiz ? vW.xz/vec2(0.95,0.95) : vec2(uv.x/0.9, uv.y/0.45);
      float row = floor(b.y); b.x += mod(row, 2.0)*0.5;
      vec2 f = fract(b), id = floor(b);
      float edge = min(min(f.x, 1.0-f.x)*(horiz?0.95:0.9), min(f.y, 1.0-f.y)*(horiz?0.95:0.45));
      base *= mix(0.5, 1.0, smoothstep(0.015, 0.05, edge)) * (0.82 + h21(id)*0.3) * (0.92 + texture(uNoise, uv*1.5).r*0.16);
      n = normalize(n + (horiz ? vec3(0.5-f.x, 0.0, 0.5-f.y) : vec3(0.0, 0.5-f.y, 0.0))*0.12*smoothstep(0.08,0.0,edge));
    } else if(mat < 10.5){ // polished metal
      met = 1.0; spec = 1.2; sp = 70.0;
      base *= 0.9 + texture(uNoise, uv*vec2(6.0, 0.4)).r*0.15;
    } else if(mat < 11.5){ // bark: vertical fissures around the limb, moss on top
      vec2 t2 = normalize(vec2(-n.z, n.x) + vec2(1e-4)); float u = dot(vW.xz, t2);
      vec2 bu = vec2(u*4.5, vW.y*0.55 + u*0.3);
      float r1 = texture(uNoise, bu*vec2(1.0, 0.45)).r, rid = abs(r1 - 0.5)*2.0, fis = smoothstep(0.04, 0.3, rid);
      float r2 = texture(uNoise, bu*vec2(3.1, 1.2) + 0.37).r, r3 = texture(uNoise, bu*vec2(9.0, 2.5) + 0.71).r;
      base *= mix(0.5, 1.18, fis) * (0.85 + r2*0.35) * mix(1.0, 0.85 + r3*0.3, fine) * 1.15;
      float moss = smoothstep(0.25, 0.75, n.y) * smoothstep(0.45, 0.65, texture(uNoise, vW.xz*0.8 + vW.y*0.3).r);
      base = mix(base, vec3(0.06, 0.12, 0.03) * (0.7 + r2*0.6), moss*0.65);
      n = normalize(n + vec3(t2.x, 0.0, t2.y)*(fis - 0.5)*0.45*dlod + vec3(0.0, (r3-0.5)*0.2, 0.0)*fine);
      spec = 0.03; sp = 10.0;
    } else if(mat < 13.5){ // leaves (12) / needles (13): carve the card into separate leaves
      bool ndl = mat > 12.5;
      // cheap: two offset jittered grids of round (or needle-thin) leaves, one hash per layer
      vec2 lu = uv * (ndl ? vec2(13.0, 4.5) : vec2(7.0));
      float foot = length(fwidth(lu)), keepAll = clamp(1.4 - foot, 0.0, 1.0);
      vec2 s = ndl ? vec2(1.0, 0.32) : vec2(1.0);
      float bestD = 9.0, bestId = 0.0; vec2 bestJ = vec2(0.0);
      for(int L = 0; L < 3; L++){ // three rotated, rescaled jittered grids = irregular overlapping leaves
        float fl = float(L), ang = fl*1.13, sc = 1.0 + fl*0.27;
        vec2 q = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * lu * sc + fl*vec2(0.37, 0.71);
        vec2 ce = floor(q), j = h22(ce + fl*13.0) - 0.5;
        float id = h21(ce + 3.1 + fl*5.7), R = 0.3 + id*0.08;
        float d = length((fract(q) - 0.5 - j*0.32) / s) / R;
        if(d < 1.0 && d < bestD && id > 0.08*keepAll){ bestD = d; bestId = id; bestJ = j; }
      }
      if(foot < 1.4 && bestD > 1.0) discard;
      base *= (0.72 + bestId*0.5) * mix(1.0, 1.06 - bestD*bestD*0.32, keepAll);
      n = normalize(n + vec3(bestJ.x, 0.25, bestJ.y)*0.7);
      spec = 0.18; sp = 22.0;
    }
  }
  float silkGlow = 0.0;
  bool grow = (mat > 15.5 && mat < 16.5) || (mat > 21.5 && mat < 22.5);
  if((mat > 13.5 && mat < 14.5) || grow){ // spider silk (14) and tangled growth: roots, vines, mycelium (16, glowing 22): threads, torn netting and fine fibres; everything between them is open
    float den = grow ? clamp((-vE - mat + 0.4)*1.25, 0.0, 1.0) : clamp(vC.g, 0.0, 1.0), ft = max(length(fwidth(uv)), 1e-4), th = 0.0;
    vec2 wp = vec2(texture(uNoise, uv*0.19).r, texture(uNoise, uv*0.19 + 0.43).r) - 0.5, q0 = uv + wp*0.55;
    float w1 = grow ? 0.016 : 0.0055, w0 = max(w1, ft*0.55), dim = mix(1.0, w1/w0, 0.55);
    for(int L = 0; L < 5; L++){ if(uMats == 0 && L > 2) break; float fl = float(L), an2 = 1.45 + (fl - 2.0)*0.42 + (mod(fl, 2.0) > 0.5 ? 1.2 : 0.0);
      vec2 q = mat2(cos(an2), -sin(an2), sin(an2), cos(an2)) * q0; q.x += (texture(uNoise, q*vec2(0.13, 0.05) + fl*0.17).r - 0.5)*0.9;
      float fr = 3.1 + fl*0.9, id = h21(vec2(floor(q.x*fr), fl*7.0 + 1.0)), dd = abs(fract(q.x*fr) - 0.2 - id*0.6)/fr;
      float on = step(texture(uNoise, vec2(id*3.7, q.y*0.16 + id)).r, 0.18 + den*0.62); th = max(th, on * (1.0 - smoothstep(w0*0.5, w0*1.3 + 0.002, dd)) * (0.6 + id*0.4)); }
    vec3 v1 = voro(q0*vec2(3.4, 2.5) + wp*2.0); float m1 = texture(uNoise, uv*0.33 + 0.2).r;
    th = max(th, (1.0 - smoothstep(0.012, 0.034 + ft*1.6, v1.x)) * step(m1, den*0.95 - (horiz ? 0.16 : 0.02)) * 0.8);
    float fib = texture(uNoise, mat2(0.8, -0.6, 0.6, 0.8)*q0*vec2(5.5, 0.45)).r, fib2 = texture(uNoise, mat2(0.6, 0.8, -0.8, 0.6)*q0*vec2(7.5, 0.6) + 0.3).r;
    float gz = smoothstep(0.62, 0.78, max(fib, fib2) + (den - 0.62)*0.55 + (m1 - 0.5)*0.35); th = max(th, gz*(0.22 + den*0.3));
    if(th*mix(1.0, dim, 0.4) < 0.17) discard;
    base = pow(vec3(0.80, 0.80, 0.84) * vC.r * (0.34 + 0.66*th), vec3(2.2)) * dim; spec = 0.25; sp = 20.0; silkGlow = vC.b;
    if(grow){ silkGlow = mat > 20.0 ? 0.75 : 0.0; base = pow(vC, vec3(2.2)) * (0.3 + 0.8*th) * (0.75 + m1*0.5); }
  } else if(mat > 14.5 && mat < 15.5 && uMats == 1){ // slick old masonry: rounded cobbles underfoot, worn uneven blocks on the walls
    vec2 sc = horiz ? vec2(2.3) : vec2(1.75, 3.1), sk = uv*sc + (texture(uNoise, uv*0.4).r - 0.5)*0.25;
    vec3 v = voro(sk); float dA = 0.05, hh = smoothstep(0.0, 0.2, v.x), hx = smoothstep(0.0, 0.2, voro(sk + vec2(dA, 0.0)).x), hy = smoothstep(0.0, 0.2, voro(sk + vec2(0.0, dA)).x);
    float gr = texture(uNoise, uv*3.7).r, big = texture(uNoise, uv*0.23).r; vec2 g2 = vec2(hh - hx, hh - hy)*1.9*dlod + (vec2(gr, texture(uNoise, uv*3.7 + 0.5).r) - 0.5)*0.5*fine;
    base *= mix(0.16, 1.0, smoothstep(0.0, 0.11, v.x)) * (0.62 + v.y*0.7) * (0.72 + gr*0.55);
    float kind = floor((-vE - 15.0)*10.0 + 0.5), st = smoothstep(0.5, 0.72, big), seam = 1.0 - smoothstep(0.0, 0.085, v.x);
    if(kind < -3.5 || (kind < -2.5 && kind > -3.5)){ // light burning up through the joints: ember orange or abyssal violet
      float pulse = 0.65 + 0.35*sin(uTime*1.3 + big*18.0), m2 = smoothstep(0.52, 0.66, texture(uNoise, uv*0.13 + 0.31).r); vec3 hot = kind < -3.5 ? vec3(1.0, 0.16, 0.015) : vec3(0.32, 0.06, 0.95);
      silkGlow = seam*m2*pulse*1.5; base = mix(base, hot, clamp(seam*m2*1.4, 0.0, 1.0)); }
    else if(kind < -1.5) base = mix(base, vec3(0.62, 0.42, 0.2), st*0.55*(horiz ? 1.0 : 0.45)); // drifted sand
    else if(kind < 1.5) base = mix(base, base*vec3(0.62, 0.95, 0.5), st*0.75); // moss
    else if(kind < 3.0) base *= 1.0 - st*0.4; // soot and damp
    else { base = mix(base, vec3(0.62, 0.78, 0.95), clamp(st*0.7 + seam*0.45, 0.0, 0.85)); } // rime
    n = normalize(n + (horiz ? vec3(g2.x, 0.0, g2.y) : an.x > an.z ? vec3(0.0, g2.y, g2.x) : vec3(g2.x, g2.y, 0.0)));
    spec = 0.5 + 0.7*smoothstep(0.45, 0.65, texture(uNoise, uv*0.5 + 0.7).r); sp = 34.0; if(kind < -1.5 && kind > -2.5) spec *= 0.15;
  } else if(mat > 16.5 && mat < 17.5 && uMats == 1){ // ice: deep blue body, white fractures at two depths, glassy skin
    vec3 V = normalize(uCam - vW); vec2 par = vec2(dot(V, vec3(1.0, 0.0, 0.3)), V.y)*0.22; vec3 v1 = voro(uv*0.8), v2 = voro((uv - par)*1.7 + 4.3);
    float cr = (1.0 - smoothstep(0.0, 0.03, v1.x))*0.9 + (1.0 - smoothstep(0.0, 0.05, v2.x))*0.35, cl = texture(uNoise, (uv - par)*0.5).r, fr = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
    base = mix(base*(0.35 + cl*0.6), vec3(0.75, 0.9, 1.0), clamp(cr*0.6 + fr*0.5, 0.0, 0.9)); n = normalize(n + (vec3(texture(uNoise, uv*0.9).r, 0.5, texture(uNoise, uv*0.9 + 0.4).r) - 0.5)*0.35);
    spec = 1.6; sp = 90.0; silkGlow = 0.06 + cl*0.07;
  } else if(mat > 17.5 && mat < 18.5 && uMats == 1){ // liquids: water, slime, lava (the glow is carried beside the id)
    float gl = clamp((-vE - 18.0 + 0.4)*1.25, 0.0, 1.0), t = uTime*0.12; vec2 q = horiz ? uv : uv*vec2(1.0, 0.45) + vec2(0.0, uTime*0.35);
    vec2 fw = vec2(texture(uNoise, q*0.31 + t*0.21).r, texture(uNoise, q*0.31 + 0.5 - t*0.17).r) - 0.5; float a1 = texture(uNoise, q*0.6 + fw*0.8 + t*0.3).r, a2 = texture(uNoise, q*1.1 - fw*0.7 - t*0.24).r;
    float vein = pow(clamp(1.0 - abs(a1 - a2)*3.2, 0.0, 1.0), 3.0);
    if(gl > 0.7){ vec3 cv = voro(q*1.15 + fw*0.9); float crust = smoothstep(0.03, 0.24, cv.x)*smoothstep(0.35, 0.6, a1 + 0.12); base = mix(base*(0.75 + vein*0.6), vec3(0.018, 0.012, 0.01)*(1.0 + cv.y), crust*0.93); silkGlow = gl*(1.0 - crust)*(0.8 + 0.3*sin(uTime + a1*9.0)); spec = 0.3; }
    else { base *= 0.35 + a1*0.45 + vein*0.9; silkGlow = gl*(0.25 + vein*0.9); spec = 2.2; sp = 120.0; }
    n = normalize(n + (horiz ? vec3(a1 - 0.5, 0.0, a2 - 0.5) : vec3(a1 - 0.5, a2 - 0.5, 0.0))*0.55);
  } else if(mat > 18.5 && mat < 19.5 && uMats == 1){ // polished marble slabs with veins
    vec2 w2 = vec2(texture(uNoise, uv*0.17).r, texture(uNoise, uv*0.17 + 0.6).r); float v0 = abs(texture(uNoise, uv*0.24 + w2*0.9).r - 0.5), v3 = abs(texture(uNoise, uv*0.7 + w2*1.4).r - 0.5);
    base *= 0.92 + texture(uNoise, uv*0.6).r*0.14; base = mix(base, base*vec3(0.42, 0.38, 0.36), (1.0 - smoothstep(0.0, 0.035, v0))*0.75 + (1.0 - smoothstep(0.0, 0.03, v3))*0.3);
    spec = 1.1; sp = 80.0;
  } else if(mat > 19.5 && mat < 20.5 && uMats == 1){ // riveted iron plate, scuffed and rusted
    vec2 pc = uv/vec2(1.5, 1.5), f2 = fract(pc), e2 = min(f2, 1.0 - f2)*1.5; float edge = min(e2.x, e2.y), ru = texture(uNoise, uv*0.37).r, sc = texture(uNoise, uv*vec2(5.0, 0.6)).r; vec2 rv = abs(e2 - 0.13); float along = min(abs(fract(uv.x*4.0) - 0.5), 1.0), al2 = abs(fract(uv.y*4.0) - 0.5);
    float riv = max((1.0 - smoothstep(0.1, 0.17, length(vec2(along, rv.y*4.0)))), (1.0 - smoothstep(0.1, 0.17, length(vec2(rv.x*4.0, al2)))));
    base *= mix(0.25, 1.0, smoothstep(0.012, 0.035, edge))*(0.75 + sc*0.35)*(0.85 + h21(floor(pc))*0.3) + riv*0.5; base = mix(base, vec3(0.2, 0.07, 0.025)*(0.6 + sc*0.6), smoothstep(0.55, 0.72, ru)*0.7);
    met = 0.7; spec = 1.0; sp = 40.0;
  } else if(mat > 22.5 && uMats == 1){ // living surfaces, drawn in the creature's own space so they move with it
    vec3 ln = cross(dFdx(vL), dFdy(vL)), la = abs(ln), V = normalize(uCam - vW), bv = vec3(0.0); float fr = pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 3.0);
    vec2 lu = la.x > la.y && la.x > la.z ? vec2(vL.z*0.8 + vL.y*0.6, vL.y*0.8 - vL.z*0.6) : la.y > la.z ? vec2(vL.z, vL.x) : vec2(vL.y, vL.x); // x runs with the lie of the coat
    vec3 tU = la.x > la.y && la.x > la.z ? vec3(0.0, 0.6, 0.8) : la.y > la.z ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0), tV = la.x > la.y && la.x > la.z ? vec3(0.0, 0.8, -0.6) : vec3(1.0, 0.0, 0.0);
    float mott = texture(uNoise, lu*0.45 + 0.13).r;
    if(mat < 23.5){ // fur
      float a = texture(uNoise, lu*vec2(0.55, 3.9)).r, b = texture(uNoise, lu*vec2(1.7, 11.0) + 0.3).r, a2 = texture(uNoise, (lu + vec2(0.0, 0.012))*vec2(0.55, 3.9)).r;
      base *= (0.42 + a*0.62 + (b - 0.5)*0.65*fine)*(0.8 + mott*0.45); bv = tV*((a - a2)*4.0 + (b - 0.5)*0.55*fine); spec = 0.1 + b*0.12; sp = 14.0; base += base*fr*0.6;
    } else if(mat < 24.5){ // scales
      vec2 q = lu*vec2(11.0, 13.0); q.y += mod(floor(q.x), 2.0)*0.5; vec2 f = fract(q) - 0.5, id = floor(q); float d = length(vec2(f.x*0.95 + 0.12, f.y)), sc = 1.0 - smoothstep(0.36, 0.56, d), h = h21(id);
      base *= mix(0.32, 0.85 + h*0.35, sc)*(0.8 + mott*0.4); bv = (tU*f.x + tV*f.y)*1.5*sc*dlod; spec = 0.22 + 0.3*sc; sp = 26.0; base = mix(base, base*vec3(1.25, 1.2, 0.9), smoothstep(0.55, 0.7, mott)*0.6);
    } else if(mat < 25.5){ // chitin
      float a = texture(uNoise, lu*2.6).r, b = texture(uNoise, lu*9.0 + 0.4).r; base *= (0.55 + a*0.6)*(0.86 + b*0.28); bv = tU*(a - 0.5)*0.5 + tV*(b - 0.5)*0.4; spec = 0.95; sp = 46.0; base = mix(base, base.gbr*1.5 + 0.015, fr*0.55);
    } else if(mat < 26.5){ // bare hide, wings and wet skin
      vec3 v1 = voro(lu*13.0); float a = texture(uNoise, lu*1.7).r; base *= mix(0.62, 1.0, smoothstep(0.02, 0.2, v1.x))*(0.72 + a*0.5); bv = tU*(a - 0.5)*0.7 + tV*(v1.y - 0.5)*0.25; spec = 0.45; sp = 28.0;
    } else if(mat < 27.5){ // feathers
      vec2 q = lu*vec2(7.0, 12.0); q.y += mod(floor(q.x), 2.0)*0.5; vec2 f = fract(q) - vec2(0.0, 0.5), id = floor(q); float w = 0.5*sqrt(clamp(1.0 - f.x*f.x*0.8, 0.0, 1.0)), e2 = 1.0 - smoothstep(w - 0.13, w, abs(f.y)), shaft = 1.0 - smoothstep(0.02, 0.07, abs(f.y)), barb = texture(uNoise, vec2(q.x*2.0 + abs(f.y)*3.0, id.y*0.37)).r;
      base *= mix(0.45, 0.85 + h21(id)*0.3, e2)*(0.75 + barb*0.4*fine + f.x*0.25) + shaft*0.05; bv = tV*f.y*0.8 - tU*f.x*0.3; spec = 0.2; sp = 22.0;
    } else if(mat < 28.5){ // slime: a lit gel with a dark heart, bubbles and a wet skin
      vec2 pr = lu + vec2(dot(V, tU), dot(V, tV))*0.12; vec3 bb = voro(pr*4.0 + vec2(0.0, uTime*0.12)); float bub = smoothstep(0.17, 0.12, bb.z)*step(0.6, bb.y), a = texture(uNoise, lu*0.8 + uTime*0.03).r;
      base = base*(0.45 + a*0.5) + base*fr*1.5 + bub*0.12; silkGlow = 0.12 + fr*0.4 + bub*0.35; bv = tU*(a - 0.5)*0.5; spec = 2.0; sp = 90.0;
    } else { // living rock
      vec3 v1 = voro(lu*2.1); float a = texture(uNoise, lu*1.3).r, b = texture(uNoise, lu*5.0).r; base *= mix(0.25, 1.0, smoothstep(0.0, 0.07, v1.x))*(0.55 + a*0.5 + b*0.3); bv = tU*(a - 0.5)*1.1 + tV*(b - 0.5)*0.9; spec = 0.25; sp = 20.0; base = mix(base, base*vec3(0.55, 0.85, 0.4), smoothstep(0.45, 0.8, n.y)*smoothstep(0.45, 0.6, mott)*0.8);
    }
    vec3 wb = mat3(uModel)*bv; float bl = length(bv); if(bl > 1e-4) n = normalize(n + wb/max(length(wb), 1e-5)*bl);
  } else if(mat > 20.5 && mat < 21.5 && uMats == 1){ // natural cave rock: folded, pitted, damp
    vec2 dd = vec2(0.06, 0.0); vec2 uw = uv + (texture(uNoise, uv*0.11).r - 0.5)*1.6;
    float h0 = texture(uNoise, uw*0.24).r*1.4 + texture(uNoise, uw*0.8).r*0.6 + texture(uNoise, uw*2.7).r*0.2, h1 = texture(uNoise, (uw + dd.xy)*0.24).r*1.4 + texture(uNoise, (uw + dd.xy)*0.8).r*0.6 + texture(uNoise, (uw + dd.xy)*2.7).r*0.2, h2 = texture(uNoise, (uw + dd.yx)*0.24).r*1.4 + texture(uNoise, (uw + dd.yx)*0.8).r*0.6 + texture(uNoise, (uw + dd.yx)*2.7).r*0.2;
    vec2 g3 = vec2(h0 - h1, h0 - h2)*5.5*dlod; vec3 cv = voro(uw*0.55);
    base *= (0.35 + smoothstep(0.7, 1.45, h0)*0.95)*mix(0.35, 1.0, smoothstep(0.0, 0.05, cv.x))*(0.9 + cv.y*0.25);
    n = normalize(n + (horiz ? vec3(g3.x, 0.0, g3.y) : an.x > an.z ? vec3(0.0, g3.y, g3.x) : vec3(g3.x, g3.y, 0.0))); spec = 0.12 + smoothstep(0.58, 0.72, texture(uNoise, uv*0.3 + 0.2).r)*0.55; sp = 30.0;
  }
  if((uSeason.a > 0.0 || uSeason2.a > 0.0) && uTint.a < 0.5){
    bool leaf = mat > 11.5 && mat < 13.5;
    if(uActor < 0.5){
      float gr = vC.g - max(vC.r, vC.b), fol = leaf ? 1.0 : vS > 0.02 ? smoothstep(0.0, 0.06, gr + 0.03) : smoothstep(0.03, 0.15, gr) * 0.45;
      if(fol > 0.0 && uSeason.a > 0.0){ vec3 tc = pow(mix(uSeason.rgb, uSeason2.rgb, texture(uNoise, vW.xz*0.045 + vW.y*0.02).r), vec3(2.2)); float lb = dot(base, vec3(0.3,0.59,0.11)), lt = max(0.02, dot(tc, vec3(0.3,0.59,0.11))); base = mix(base, tc * (lb / lt), fol * uSeason.a); }
      if(uSeason2.a > 0.0 && n.y > 0.55) base = mix(base, vec3(0.80, 0.84, 0.90), uSeason2.a * smoothstep(0.55, 0.85, n.y) * (leaf ? 0.6 : 1.0) * (0.7 + 0.3*texture(uNoise, vW.xz*0.2).r));
    }
  }
  // wet + caustics below the water line
  if(vW.y < -0.08 && uMats == 1 && horiz){
    base *= 0.72;
    float c1 = texture(uNoise, vW.xz*0.22 + vec2(uTime*0.05, uTime*0.03)).r, c2 = texture(uNoise, vW.xz*0.27 - vec2(uTime*0.04, -uTime*0.02)).r;
    float cau = pow(clamp(1.0 - abs(c1 - c2)*4.0, 0.0, 1.0), 6.0);
    base += pow(base, vec3(0.5)) * cau * 0.5 * smoothstep(-2.5, -0.1, vW.y);
  }
  float fol = (mat > 11.5 && mat < 13.5) ? 0.9 : (vS > 0.05 && mat < 0.5) ? clamp(vS*1.6, 0.0, 1.0) : 0.0;
  vec3 c = lightAt(vW, n, base, spec, sp, uRim, fol, met);
  c += uSunCol * glint * max(uSunDir.y, 0.0) * 1.4;
  float e = vE <= 1.0 ? max(vE, 0.0) + silkGlow : (vE-1.0)*uNight;
  c += base * e * 3.2 + uEmis;
  c = applyFog(c, vW); if(any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(max(c, vec3(0.0)), uAlpha);
}`, ['aPos', 'aCol', 'aES']);

// depth-only shadow shader
const SHD = compile(`#version 300 es
layout(location=0) in vec3 aPos; layout(location=2) in vec2 aES;
uniform mat4 uModel, uVP; ${GL_SWAY}
out vec3 vW; flat out float vM;
void main(){ vec4 w = uModel*vec4(aPos,1.0); w.xyz = sway(w.xyz, aES.y); vW = w.xyz; vM = aES.x < -0.5 ? floor(-aES.x + 0.5) : 0.0; gl_Position = uVP*w; }`,
  `#version 300 es
precision highp float; in vec3 vW; flat in float vM; out vec4 o;
float hh(vec3 p){ p = fract(p*0.3183 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
void main(){
  if(vM > 11.5 && vM < 13.5){ vec3 c = floor(vW*(vM > 12.5 ? 5.0 : 3.2)); if(hh(c) < 0.38) discard; } // dappled light through leaves
  if((vM > 13.5 && vM < 14.5) || (vM > 15.5 && vM < 16.5) || vM > 21.5){ if(hh(floor(vW*9.0)) < 0.7) discard; } // gauze barely casts a shadow
  o = vec4(1.0); }`, ['aPos', 'aCol', 'aES']);

// instanced grass
const GRASS = compile(`#version 300 es
layout(location=0) in vec3 aPos; layout(location=3) in vec4 aI0; layout(location=4) in vec4 aI1; layout(location=5) in vec4 aI2;
uniform mat4 uVP; uniform vec3 uPlayer; uniform vec3 uFadeC; uniform float uFadeR; ${GL_SWAY}
out vec3 vW; out vec3 vC; out float vH; out float vBend;
void main(){
  float c = cos(aI0.w), s = sin(aI0.w);
  float h = aI1.x, wd = aI1.y;
  float fade = clamp((uFadeR - distance(aI0.xz, uFadeC.xz))/8.0, 0.0, 1.0);
  vec3 p = vec3(aPos.x*wd, aPos.y*h*fade, aPos.z*wd);
  p = vec3(p.x*c - p.z*s, p.y, p.x*s + p.z*c);
  vec3 w = aI0.xyz + p;
  float t = aPos.y*aPos.y;
  float ph = aI1.z*6.28 + aI0.x*0.21 + aI0.z*0.17;
  float gust = sin(uTime*0.7 + aI0.x*0.05 + aI0.z*0.03)*0.5+0.5;
  // rolling gusts: bands of wind sweep across the field
  float wave = sin(dot(aI0.xz, vec2(0.11, 0.07)) - uTime*1.7) * 0.5 + 0.5; wave = wave*wave*wave;
  float push = (sin(uTime*1.9+ph)*0.13 + sin(uTime*4.3+ph*1.7)*0.04 + gust*0.1 + wave*0.38) * t * h * (0.7+uWind.x);
  w.x += push; w.z += (cos(uTime*1.5+ph*1.3)*0.08 + gust*0.04 + wave*0.22) * t * h * (0.7+uWind.x);
  w.y -= wave * 0.12 * t * h;
  vBend = wave * t;
  vec2 away = w.xz - uPlayer.xz; float dd = length(away);
  if(dd < 1.4 && dd > 0.001){ w.xz += away/dd * (1.4-dd) * 0.7 * t; w.y -= (1.4-dd)*0.3*t*h; }
  vW = w; vC = aI2.rgb; vH = aPos.y; gl_Position = uVP*vec4(w,1.0);
}`, `#version 300 es
precision highp float; in vec3 vW; in vec3 vC; in float vH; in float vBend; out vec4 o; uniform float uNight; uniform vec4 uSeason, uSeason2;
${GL_SWAY}
${GL_LIGHT}
void main(){
  vec3 base = pow(vC, vec3(2.2)) * mix(0.55, 1.15, vH);
  if(uSeason.a > 0.0){ vec3 tc = pow(mix(uSeason.rgb, uSeason2.rgb, fract(vW.x*0.137 + vW.z*0.071)), vec3(2.2)); float lb = dot(base, vec3(0.3,0.59,0.11)), lt = max(0.02, dot(tc, vec3(0.3,0.59,0.11))); base = mix(base, tc * (lb / lt), uSeason.a); }
  if(uSeason2.a > 0.0) base = mix(base, vec3(0.80, 0.84, 0.90) * mix(0.8, 1.05, vH), uSeason2.a * 0.85);
  vec3 n = normalize(vec3(0.0, 1.0, 0.0) + (uCam - vW)*0.02);
  vec3 c = lightAt(vW, n, base, 0.0, 1.0, 0.0, 0.6, 0.0);
  c += uSunCol * base * pow(vH, 3.0) * 0.3 * shadowAt(vW, n);
  c += uSunCol * vec3(0.9, 1.0, 0.7) * vBend * 0.09 * max(uSunDir.y, 0.0); // silvery sheen where gusts bend the blades
  c = applyFog(c, vW); if(any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(max(c, vec3(0.0)), 1.0);
}`, ['aPos', 'aCol', 'aES', 'aI0', 'aI1', 'aI2']);

// water — uses resolved scene depth for shoreline foam, depth colour and transparency
const WATER = compile(`#version 300 es
layout(location=0) in vec3 aPos; uniform mat4 uModel, uVP; ${GL_SWAY}
out vec3 vW;
void main(){ vec4 w = uModel*vec4(aPos,1.0);
  w.y += sin(w.x*0.45+uTime*1.3)*0.06 + cos(w.z*0.38+uTime*1.1)*0.06 + sin((w.x+w.z)*0.9+uTime*2.1)*0.025;
  vW = w.xyz; gl_Position = uVP*w; }`, `#version 300 es
precision highp float; in vec3 vW; out vec4 o; uniform float uNight; uniform vec3 uDeep, uShallow; uniform vec4 uSeason, uSeason2; uniform float uIceR;
${GL_SWAY}
${GL_LIGHT}
${GL_DEPTH}
void main(){
  vec2 uv = vW.xz;
  float a = texture(uNoise, uv*0.06 + vec2(uTime*0.02, uTime*0.013)).r, b = texture(uNoise, uv*0.11 - vec2(uTime*0.017, -uTime*0.021)).r;
  float a2 = texture(uNoise, uv*0.06 + vec2(uTime*0.02+0.01, uTime*0.013)).r, b2 = texture(uNoise, uv*0.11 - vec2(uTime*0.017, -uTime*0.021) + vec2(0.0,0.01)).r;
  float c3 = texture(uNoise, uv*0.5 + vec2(uTime*0.05, -uTime*0.04)).r, c4 = texture(uNoise, uv*0.5 + vec2(uTime*0.05+0.006, -uTime*0.04)).r;
  vec3 n = normalize(vec3((a-a2)*14.0 + (b-b2)*3.0 + (c3-c4)*4.0, 1.0, (b-b2)*14.0 + (a-a2)*3.0 + (c3-c4)*2.0));
  vec3 v = normalize(uCam - vW);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 4.0);
  float th = 2.5;
  if(uUseDepth==1){ float sl = sceneLin(), wl = linZ(gl_FragCoord.z); if(sl < wl - 0.02) discard; th = max(sl - wl, 0.0); } // never draw over nearer scenery
  float deep = 1.0 - exp(-th*0.5);
  vec3 base = mix(pow(uShallow, vec3(2.2)), pow(uDeep, vec3(2.2)), clamp(deep*1.1 - a*0.15, 0.0, 1.0));
  float sh = mix(1.0, shadowAt(vW, vec3(0.0,1.0,0.0)), uShadowStr) * cloudAt(vW);
  vec3 amb = mix(uGround, uSky, 0.8);
  vec3 c = base * (amb + uSunCol * max(uSunDir.y,0.0) * 0.6 * sh);
  vec3 rd = reflect(-v, n); vec3 skyR = mix(uFog * 1.05, uSky * 1.5, clamp(rd.y * 2.5, 0.0, 1.0));
  c = mix(c, skyR, clamp(fres * 0.85 + 0.08, 0.0, 0.9));   // sky reflected in the surface
  vec3 hv = normalize(uSunDir + v);
  c += uSunCol * pow(max(dot(n, hv), 0.0), 220.0) * 5.0 * sh;
  for(int i=0;i<${MAX_PL};i++){ if(i>=uNPL) break; vec3 d = uPL[i].xyz - vW; float l = length(d); float att = clamp(1.0 - l/uPL[i].w, 0.0, 1.0);
    c += uPLC[i] * att*att * 0.25 + uPLC[i] * pow(max(dot(n, normalize(normalize(d)+v)),0.0), 80.0) * att * 2.0; }
  float sparkle = smoothstep(0.82, 0.9, b) * smoothstep(0.6, 0.7, a);
  c += uSunCol * sparkle * 0.4 * sh;
  // shoreline foam bands
  float fn = texture(uNoise, uv*0.35 + vec2(uTime*0.03, uTime*0.02)).r;
  float band = 0.5 + 0.5*sin(th*9.0 - uTime*2.2 + fn*4.0);
  float foam = (1.0 - smoothstep(0.0, 0.7, th)) * smoothstep(0.35, 0.75, fn + 0.25) + (1.0 - smoothstep(0.2, 1.4, th)) * band * smoothstep(0.5, 0.8, fn) * 0.6;
  foam = clamp(foam, 0.0, 1.0);
  c = mix(c, vec3(0.92) * (amb + uSunCol * 0.7 * sh), foam * 0.85);
  float alpha = mix(0.28, 0.93, deep) + fres*0.1;
  if(uSeason2.a > 0.5 && length(vW.xz) < uIceR){ float ice = smoothstep(0.5, 0.75, uSeason2.a) * (0.85 + 0.15*texture(uNoise, uv*0.4).r);
    vec3 ic = vec3(0.62, 0.76, 0.86) * (amb + uSunCol * 0.75 * sh) + uSunCol * pow(max(dot(n, hv), 0.0), 40.0) * 0.4 * sh;
    float cr = smoothstep(0.03, 0.0, abs(texture(uNoise, uv*0.09).r - 0.5)) * 0.25; c = mix(c, ic * (1.0 - cr), ice); alpha = mix(alpha, 0.96, ice); foam *= 1.0 - ice; }
  c = applyFog(c, vW); if(any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(max(c, vec3(0.0)), clamp(max(alpha, foam*0.95), 0.0, 1.0));
}`, ['aPos', 'aCol', 'aES']);

// billboards (particles, decals, rings) — soft particles fade where they meet geometry
const BB = compile(`#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec4 aCol; layout(location=2) in vec2 aUV;
uniform mat4 uVP; out vec4 vC; out vec2 vUV;
void main(){ vC=aCol; vUV=aUV; gl_Position = uVP*vec4(aPos,1.0); }`, `#version 300 es
precision highp float; in vec4 vC; in vec2 vUV; out vec4 o; uniform int uRing, uSoftP; uniform float uBoost;
${GL_DEPTH}
void main(){ float d = length(vUV*2.0-1.0); float a;
  if(uRing==1){ a = smoothstep(1.0,0.85,d)*smoothstep(0.55,0.8,d); } else if(uRing==2){ a = smoothstep(1.0,0.2,d); a*=a; } else { a = smoothstep(1.0,0.0,d); a = a*a*(1.4-0.4*a); }
  if(uSoftP==1 && uUseDepth==1){ a *= clamp((sceneLin() - linZ(gl_FragCoord.z))/0.7, 0.0, 1.0); }
  if(a<=0.003) discard; o = vec4(pow(vC.rgb, vec3(2.2))*uBoost, vC.a*a); }`);

// post
const FSQ_VS = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0,-1.0), vec2(3.0,-1.0), vec2(-1.0,3.0));
out vec2 vUV; void main(){ vec2 p = P[gl_VertexID]; vUV = p*0.5+0.5; gl_Position = vec4(p,0.0,1.0); }`;
const BRIGHT = compile(FSQ_VS, `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uExposure;
void main(){ vec3 c = vec3(0.0);
  c += texture(uTex, vUV + uTexel*vec2(-1.0,-1.0)).rgb; c += texture(uTex, vUV + uTexel*vec2(1.0,-1.0)).rgb;
  c += texture(uTex, vUV + uTexel*vec2(-1.0,1.0)).rgb; c += texture(uTex, vUV + uTexel*vec2(1.0,1.0)).rgb; c *= 0.25;
  if(any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  float l = max(c.r, max(c.g, c.b)) * uExposure; float k = smoothstep(0.9, 2.4, l);
  o = vec4(clamp(c * k, vec3(0.0), vec3(30.0)), 1.0); }`);
const BLUR = compile(FSQ_VS, `#version 300 es
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uDir;
void main(){ vec3 c = texture(uTex, vUV).rgb*0.227;
  c += texture(uTex, vUV + uDir*1.385).rgb*0.316; c += texture(uTex, vUV - uDir*1.385).rgb*0.316;
  c += texture(uTex, vUV + uDir*3.231).rgb*0.07; c += texture(uTex, vUV - uDir*3.231).rgb*0.07;
  if(any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(c, 1.0); }`);
// screen-space ambient occlusion (half resolution)
const SSAO = compile(FSQ_VS, `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uDepth, uNoise; uniform mat4 uProj, uInvProj; uniform vec2 uTexel; uniform float uRadius;
vec3 vpos(vec2 uv){ float d = texture(uDepth, uv).r; vec4 p = uInvProj * vec4(uv*2.0-1.0, d*2.0-1.0, 1.0); return p.xyz/p.w; }
const vec3 K[12] = vec3[12](vec3(0.53,0.17,0.31), vec3(-0.41,0.33,0.22), vec3(0.15,-0.52,0.4), vec3(-0.2,-0.13,0.62), vec3(0.72,-0.3,0.12), vec3(-0.66,0.5,0.35),
  vec3(0.05,0.82,0.31), vec3(-0.12,-0.86,0.18), vec3(0.35,0.36,0.75), vec3(-0.8,-0.2,0.45), vec3(0.6,0.62,0.4), vec3(-0.3,0.1,0.92));
void main(){
  float d0 = texture(uDepth, vUV).r; if(d0 >= 0.9999){ o = vec4(1.0); return; }
  vec3 P = vpos(vUV);
  vec3 N = normalize(cross(vpos(vUV + vec2(uTexel.x, 0.0)) - P, vpos(vUV + vec2(0.0, uTexel.y)) - P));
  if(dot(N, -P) < 0.0) N = -N;
  float ang = texture(uNoise, vUV/uTexel*0.0731).r*6.283;
  vec3 rv = vec3(cos(ang), sin(ang), 0.0);
  vec3 T = normalize(rv - N*dot(rv, N)), B = cross(N, T);
  float occ = 0.0;
  for(int i=0;i<12;i++){
    vec3 k = K[i] * mix(0.3, 1.0, float(i)/11.0);
    vec3 s = P + (T*k.x + B*k.y + N*k.z) * uRadius;
    vec4 q = uProj * vec4(s, 1.0); vec2 suv = q.xy/q.w*0.5+0.5;
    if(suv.x<0.0||suv.x>1.0||suv.y<0.0||suv.y>1.0) continue;
    float sz = vpos(suv).z;
    float range = smoothstep(0.0, 1.0, uRadius / max(abs(P.z - sz), 0.0001));
    occ += (sz >= s.z + 0.04 ? 1.0 : 0.0) * range;
  }
  float ao = 1.0 - occ/12.0;
  o = vec4(vec3(ao), 1.0); }`);
const COMP = compile(FSQ_VS, `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uTex, uBloom1, uBloom2, uAO, uBlurScene, uDepth;
uniform float uExposure, uBloomStr, uSat, uVig, uHurt, uAOStr, uDOF, uFocus, uFocusR, uTime, uTilt, uRays; uniform vec2 uSunUV; uniform vec3 uGrade, uRayCol; uniform int uHasBloom, uHasAO, uHasDOF; uniform vec2 uNF, uRes;
vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14), 0.0, 1.0); }
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float linZ(float d){ float z = d*2.0-1.0; return 2.0*uNF.x*uNF.y/(uNF.y+uNF.x - z*(uNF.y-uNF.x)); }
void main(){
  vec2 q = vUV - 0.5;
  vec2 ca = q * 0.0008 * dot(q,q) * 4.0;
  vec3 c = vec3(texture(uTex, vUV + ca).r, texture(uTex, vUV).g, texture(uTex, vUV - ca).b);
  if(any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  if(uHasDOF==1){ float z = linZ(texture(uDepth, vUV).r); float coc = clamp((abs(z - uFocus) - uFocusR) / (uFocusR*2.2), 0.0, 1.0) * uDOF;
    coc = max(coc, smoothstep(0.32, 0.5, abs(vUV.y-0.5)) * 0.35 * uDOF * uTilt);
    c = mix(c, texture(uBlurScene, vUV).rgb, coc); }
  if(uHasAO==1){ float ao = texture(uAO, vUV).r; c *= mix(1.0, ao, uAOStr); }
  if(uHasBloom==1) c += (texture(uBloom1, vUV).rgb*0.6 + texture(uBloom2, vUV).rgb*0.9) * uBloomStr;
  if(uRays > 0.0){ // crepuscular rays: march toward the sun, counting open sky
    vec2 dd = (uSunUV - vUV) / 48.0 * 0.95; vec2 p = vUV + dd * h21(vUV*uRes + uTime);
    float acc = 0.0, wt = 1.0;
    for(int i=0;i<48;i++){ vec2 pc = clamp(p, 0.0, 1.0); acc += step(0.999999, texture(uDepth, pc).r) * wt * step(abs(p.x-pc.x)+abs(p.y-pc.y), 0.0001); wt *= 0.97; p += dd; }
    float fall = 1.0 - smoothstep(0.0, 1.1, length((vUV - uSunUV) * vec2(uRes.x/uRes.y, 1.0)));
    c += uRayCol * (acc / 48.0) * fall * fall * fall * uRays; }
  c *= uExposure * uGrade;
  c = aces(c);
  c = pow(c, vec3(1.0/2.2));
  float l = dot(c, vec3(0.299,0.587,0.114)); c = mix(vec3(l), c, uSat);
  c = mix(c, c*c*(3.0-2.0*c), 0.18);   // gentle S-curve contrast
  float v = 1.0 - dot(q,q)*uVig; c *= v;
  c = mix(c, vec3(0.7,0.0,0.0), uHurt * smoothstep(0.2, 0.75, length(q)));
  c += (h21(vUV*uRes + fract(uTime)*100.0) - 0.5) * 0.022;   // film grain (also kills banding)
  if(any(isnan(c)) || any(isinf(c))) c = vec3(0.0);
  o = vec4(c, 1.0); }`);


// sky: gradient, sun, moon, stars and drifting clouds — drawn behind everything
const SKY = compile(FSQ_VS, `#version 300 es
precision highp float; in vec2 vUV; out vec4 o;
uniform mat4 uInvVP; uniform vec3 uCam, uHorizon, uZenith, uSunD, uMoonD, uSunC; uniform float uNightF, uTime, uCloud; uniform sampler2D uNoise;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
void main(){
  vec4 a = uInvVP * vec4(vUV*2.0-1.0, -1.0, 1.0), b = uInvVP * vec4(vUV*2.0-1.0, 1.0, 1.0);
  vec3 d = normalize(b.xyz/b.w - a.xyz/a.w);
  float y = d.y;
  vec3 col = mix(uHorizon, uZenith, pow(clamp(y, 0.0, 1.0), 0.55));
  col = mix(col, uHorizon * 0.9, clamp(-y * 4.0, 0.0, 1.0));
  // sun & glow
  float sd = max(dot(d, uSunD), 0.0);
  col += uSunC * (pow(sd, 900.0) * 40.0 + pow(sd, 18.0) * 0.35 + pow(sd, 3.0) * 0.12) * (1.0 - uNightF) * step(-0.05, uSunD.y);
  // moon & stars
  float md = max(dot(d, uMoonD), 0.0);
  col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.9993, 0.9996, md) * 3.0 + pow(md, 60.0) * 0.15) * uNightF;
  if(uNightF > 0.0 && y > 0.0){ vec2 sp = d.xz / (y + 0.35) * 260.0; vec2 cell = floor(sp); float s = h21(cell); vec2 f = fract(sp) - 0.5;
    float star = step(0.985, s) * smoothstep(0.12, 0.0, length(f)) * (0.6 + 0.4*sin(uTime*2.0 + s*90.0));
    col += vec3(0.9, 0.95, 1.0) * star * 2.5 * uNightF * smoothstep(0.0, 0.25, y); }
  // clouds on a high plane
  if(y > 0.0){
    vec2 cp = d.xz / (y + 0.08) * 0.09 + vec2(uTime*0.004, uTime*0.0025);
    float c1 = texture(uNoise, cp).r, c2 = texture(uNoise, cp*2.7 + 0.3).r;
    float cloud = smoothstep(0.42, 0.75, c1*0.7 + c2*0.35) * uCloud * smoothstep(0.0, 0.18, y);
    vec3 lit = mix(uHorizon*1.1, uSunC*0.9 + uZenith*0.5, clamp(dot(d, uSunD)*0.5+0.6, 0.0, 1.0));
    lit = mix(lit, vec3(0.04, 0.05, 0.08) + uZenith*0.6, uNightF*0.85);
    col = mix(col, lit * (0.85 + c2*0.3), min(cloud * 0.9, 0.985));
  }
  o = vec4(col, 1.0);
}`);
function drawSky() {
  const e = R.env, u = SKY.u;
  gl.disable(gl.DEPTH_TEST); gl.depthMask(false);
  gl.useProgram(SKY.p); gl.bindVertexArray(fsqVAO);
  gl.uniformMatrix4fv(u.uInvVP, false, R.invVP); gl.uniform3fv(u.uCam, R.cam);
  const lin = c => c.map(v => Math.pow(v, 2.2));
  gl.uniform3fv(u.uHorizon, lin(e.fog)); gl.uniform3fv(u.uZenith, lin(e.zenith || [0.3, 0.5, 0.9]));
  gl.uniform3fv(u.uSunD, e.sunTrue || e.sunDir); gl.uniform3fv(u.uMoonD, e.moonTrue || [-0.3, 0.8, -0.5]); gl.uniform3fv(u.uSunC, lin(e.sunCol).map(v => v * 2.4));
  gl.uniform1f(u.uNightF, e.night || 0); gl.uniform1f(u.uTime, R.time); gl.uniform1f(u.uCloud, 0.5 + (e.clouds || 0));
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.uniform1i(u.uNoise, 1); gl.activeTexture(gl.TEXTURE0);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.bindVertexArray(null);
  R.useLit();
}
// ---------- mesh building ----------
class MB {
  static autoSmooth = false;
  constructor() { this.v = []; this.m = null; this.e = 0; this.sw = 0; }
  setM(m) { this.m = m; return this; }
  glow(e) { this.e = e; return this; }
  mat(id, k) { this.e = id ? -(k === undefined ? id : id - 0.4 + Math.max(0, Math.min(1, k)) * 0.8) : 0; return this; } // procedural surface material (see LIT shader)     // 0 none, 0..1 always, >1 night-only (1+strength)
  swayW(s) { this.sw = s; return this; }   // wind sway weight for following verts
  _p(p) { return this.m ? M4.pt(this.m, p[0], p[1], p[2]) : p; }
  tri(a, b, c, col, sa, sb, sc) {
    a = this._p(a); b = this._p(b); c = this._p(c);
    const e = this.e, s = this.sw;
    this.v.push(a[0], a[1], a[2], col[0], col[1], col[2], e, sa ?? s, b[0], b[1], b[2], col[0], col[1], col[2], e, sb ?? s, c[0], c[1], c[2], col[0], col[1], col[2], e, sc ?? s);
  }
  triC(a, b, c, ca, cb, cc) { // per-vertex colours (smooth blends, used by terrain)
    a = this._p(a); b = this._p(b); c = this._p(c);
    const e = this.e, s = this.sw;
    this.v.push(a[0], a[1], a[2], ca[0], ca[1], ca[2], e, s, b[0], b[1], b[2], cb[0], cb[1], cb[2], e, s, c[0], c[1], c[2], cc[0], cc[1], cc[2], e, s);
  }
  quad(a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); }
  box(x, y, z, sx, sy, sz, col, shade = true) {
    const x0 = x - sx / 2, x1 = x + sx / 2, y0 = y, y1 = y + sy, z0 = z - sz / 2, z1 = z + sz / 2;
    const top = col, side = shade ? col.map(c => c * 0.92) : col, bot = col.map(c => c * 0.8);
    this.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], top);
    this.quad([x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], bot);
    this.quad([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1], side);
    this.quad([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0], side);
    this.quad([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1], side);
    this.quad([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0], side);
    return this;
  }
  // bevelled box: chamfered top edges for a softer, more detailed look
  bbox(x, y, z, sx, sy, sz, col, b = 0.06) {
    b = Math.min(b, sx / 3, sy / 3, sz / 3);
    this.box(x, y, z, sx, sy - b, sz, col);
    const x0 = x - sx / 2, x1 = x + sx / 2, z0 = z - sz / 2, z1 = z + sz / 2, yt = y + sy - b, yy = y + sy;
    const t = col.map(c => Math.min(1, c * 1.04)), s = col.map(c => c * 0.97);
    this.quad([x0 + b, yy, z0 + b], [x1 - b, yy, z0 + b], [x1 - b, yy, z1 - b], [x0 + b, yy, z1 - b], t);
    this.quad([x0, yt, z1], [x0 + b, yy, z1 - b], [x1 - b, yy, z1 - b], [x1, yt, z1], s);
    this.quad([x1, yt, z0], [x1 - b, yy, z0 + b], [x0 + b, yy, z0 + b], [x0, yt, z0], s);
    this.quad([x0, yt, z0], [x0 + b, yy, z0 + b], [x0 + b, yy, z1 - b], [x0, yt, z1], s);
    this.quad([x1, yt, z1], [x1 - b, yy, z1 - b], [x1 - b, yy, z0 + b], [x1, yt, z0], s);
    return this;
  }
  cyl(x, y, z, r0, r1, h, seg, col, capTop = true) {
    for (let i = 0; i < seg; i++) {
      const a0 = i / seg * Math.PI * 2, a1 = (i + 1) / seg * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const p0 = [x + c0 * r0, y, z + s0 * r0], p1 = [x + c1 * r0, y, z + s1 * r0];
      const q0 = [x + c0 * r1, y + h, z + s0 * r1], q1 = [x + c1 * r1, y + h, z + s1 * r1];
      if (r1 > 0.0001) this.quad(p0, q0, q1, p1, col); else this.tri(p0, [x, y + h, z], p1, col);
      if (capTop && r1 > 0.0001) this.tri(q0, [x, y + h, z], q1, col);
      this.tri(p1, [x, y, z], p0, col.map(c => c * 0.8));
    }
    return this;
  }
  sphere(x, y, z, rx, ry, rz, seg, col, jitter = 0, rnd = Math.random, swayTop = 0) {
    const rings = Math.max(3, seg >> 1), pts = [];
    for (let r = 0; r <= rings; r++) {
      const row = [], phi = r / rings * Math.PI;
      for (let s = 0; s < seg; s++) {
        const th = s / seg * Math.PI * 2;
        const j = (r === 0 || r === rings) ? 1 : 1 + (rnd() - 0.5) * jitter;
        row.push([x + Math.sin(phi) * Math.cos(th) * rx * j, y + Math.cos(phi) * ry * j, z + Math.sin(phi) * Math.sin(th) * rz * j]);
      }
      pts.push(row);
    }
    const sw = (r) => swayTop ? swayTop * (1 - r / rings * 0.6) : undefined;
    for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
      const a = pts[r][s], b = pts[r][(s + 1) % seg], c = pts[r + 1][(s + 1) % seg], d = pts[r + 1][s];
      const shade = 1 - r / rings * 0.3, cc = col.map(v => v * shade);
      const sa = sw(r), sd = sw(r + 1);
      if (r === 0) this.tri(a, c, d, cc, sa, sd, sd); else if (r === rings - 1) this.tri(a, b, d, cc, sa, sa, sd);
      else { this.tri(a, b, c, cc, sa, sa, sd); this.tri(a, c, d, cc, sa, sd, sd); }
    }
    return this;
  }
  roof(x, y, z, sx, sz, h, col) {
    const x0 = x - sx / 2, x1 = x + sx / 2, z0 = z - sz / 2, z1 = z + sz / 2;
    const r0 = [x0, y + h, z], r1 = [x1, y + h, z];
    this.quad([x0, y, z0], r0, r1, [x1, y, z0], col);
    this.quad([x1, y, z1], r1, r0, [x0, y, z1], col.map(c => c * 0.9));
    const g = col.map(c => c * 0.75);
    this.tri([x0, y, z0], [x0, y, z1], r0, g); this.tri([x1, y, z1], [x1, y, z0], r1, g);
    return this;
  }
  // tiled roof: rows of overlapping shingles on both slopes
  tiledRoof(x, y, z, sx, sz, h, col, rows = 5) {
    const hz = sz / 2;
    for (const side of [-1, 1]) for (let r = 0; r < rows; r++) {
      const t0 = r / rows, t1 = (r + 1) / rows;
      const za = z + side * hz * (1 - t0), zb = z + side * hz * (1 - t1) - side * 0.04;
      const ya = y + h * t0 - 0.05, yb = y + h * t1;
      const c = col.map(v => v * (side < 0 ? 1 : 0.88) * (0.9 + (r % 2) * 0.1));
      const lip = side * 0.06;
      if (side < 0) { this.quad([x - sx / 2, ya, za], [x - sx / 2, yb, zb], [x + sx / 2, yb, zb], [x + sx / 2, ya, za], c); this.quad([x - sx / 2, ya - 0.07, za + lip], [x - sx / 2, ya, za], [x + sx / 2, ya, za], [x + sx / 2, ya - 0.07, za + lip], c.map(v => v * 0.7)); }
      else { this.quad([x + sx / 2, ya, za], [x + sx / 2, yb, zb], [x - sx / 2, yb, zb], [x - sx / 2, ya, za], c); this.quad([x + sx / 2, ya - 0.07, za + lip], [x + sx / 2, ya, za], [x - sx / 2, ya, za], [x - sx / 2, ya - 0.07, za + lip], c.map(v => v * 0.7)); }
    }
    const g = col.map(c => c * 0.7);
    this.box(x, y + h - 0.05, z, sx + 0.1, 0.16, 0.22, g);
    return this;
  }
  // rounded box (base at y): flat faces with smoothly rounded edges and corners, r = rounding in unit space
  rbox(x, y, z, sx, sy, sz, col, r = 0.4, seg = 4) {
    const hx = sx / 2, hy = sy / 2, hz = sz / 2, cy = y + hy, lo = -1 + r, hi = 1 - r;
    const P = (u, v, w) => { const q = [clamp(u, lo, hi), clamp(v, lo, hi), clamp(w, lo, hi)]; const d = [u - q[0], v - q[1], w - q[2]], l = Math.hypot(d[0], d[1], d[2]) || 1;
      return [x + (q[0] + d[0] / l * r) * hx, cy + (q[1] + d[1] / l * r) * hy, z + (q[2] + d[2] / l * r) * hz]; };
    const faces = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
    for (const [ia, ib, ic, sgn] of faces) {
      const sh = ic === 1 ? (sgn > 0 ? 1.03 : 0.82) : 0.95, c = col.map(v => Math.min(1, v * sh));
      for (let j = 0; j < seg; j++) for (let i = 0; i < seg; i++) {
        const g = (ii, jj) => { const p = [0, 0, 0]; p[ia] = -1 + 2 * ii / seg; p[ib] = -1 + 2 * jj / seg; p[ic] = sgn; return P(p[0], p[1], p[2]); };
        this.quad(g(i, j), g(i + 1, j), g(i + 1, j + 1), g(i, j + 1), c);
      }
    }
    return this;
  }
  rbx(x, y, z, sx, sy, sz, col) { return this.rbox(x, y, z, sx, sy, sz, col, 0.65); }
  // move everything built so far (used to re-pivot a part around a joint)
  shift(dx, dy, dz, from = 0) { for (let i = from; i < this.v.length; i += 8) { this.v[i] += dx; this.v[i + 1] += dy; this.v[i + 2] += dz; } return this; }
  build() { const d = new Float32Array(this.v); return uploadMesh(d, (this.smooth ?? MB.autoSmooth) && d.length ? smoothNormals(d) : null); }
  // split a huge static mesh into square tiles so far/off-screen parts can be skipped
  buildTiles(tile = 32) {
    // two passes straight into typed arrays (no doubled JS arrays): keeps the memory spike small on phones
    const v = this.v, nT = Math.floor(v.length / 24), key = new Int32Array(nT), cnt = new Map(), sm = (this.smooth ?? MB.autoSmooth);
    for (let t = 0, i = 0; t < nT; t++, i += 24) { const cx = (v[i] + v[i + 8] + v[i + 16]) / 3, cz = (v[i + 2] + v[i + 10] + v[i + 18]) / 3, k = Math.floor(cx / tile) * 8192 + Math.floor(cz / tile); key[t] = k; cnt.set(k, (cnt.get(k) || 0) + 1); }
    const T = new Map(); for (const [k, n] of cnt) T.set(k, { d: new Float32Array(n * 24), o: 0, x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9 });
    for (let t = 0, i = 0; t < nT; t++, i += 24) {
      const L = T.get(key[t]); for (let j = 0; j < 24; j++) L.d[L.o + j] = v[i + j]; L.o += 24;
      for (let q = 0; q < 3; q++) { const x = v[i + q * 8], z = v[i + q * 8 + 2]; if (x < L.x0) L.x0 = x; if (x > L.x1) L.x1 = x; if (z < L.z0) L.z0 = z; if (z > L.z1) L.z1 = z; }
    }
    this.v = [];
    const out = [];
    for (const L of T.values()) out.push({ mesh: uploadMesh(L.d, sm && L.d.length ? smoothNormals(L.d) : null), cx: (L.x0 + L.x1) / 2, cz: (L.z0 + L.z1) / 2, r: Math.hypot(L.x1 - L.x0, L.z1 - L.z0) / 2 + 1 });
    return out;
  }
}
const VSTRIDE = 8;
function uploadMesh(data, nrm = null) {
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
  let nbuf = null;
  if (nrm) { nbuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nbuf); gl.bufferData(gl.ARRAY_BUFFER, nrm, gl.STATIC_DRAW); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 12, 0); }
  gl.bindVertexArray(null);
  return { vao, buf, nbuf, count: data.length / VSTRIDE };
}
// smooth vertex normals: average the normals of faces sharing a position, but keep creases sharper than ~70°
function smoothNormals(v) {
  const n = v.length / 8, tris = n / 3, fn = new Float32Array(tris * 3), out = new Float32Array(n * 3), map = new Map();
  const keys = new Array(n); for (let i = 0; i < n; i++) keys[i] = Math.round(v[i * 8] * 2000) * 1e8 + Math.round(v[i * 8 + 1] * 2000) * 1e4 + Math.round(v[i * 8 + 2] * 2000) + 0.5 * ((Math.round(v[i * 8] * 2000) ^ Math.round(v[i * 8 + 2] * 7000)) & 1023) * 1e-3;
  const key = i => keys[i];
  for (let t = 0; t < tris; t++) {
    const a = t * 24, ax = v[a], ay = v[a + 1], az = v[a + 2];
    const ux = v[a + 8] - ax, uy = v[a + 9] - ay, uz = v[a + 10] - az, wx = v[a + 16] - ax, wy = v[a + 17] - ay, wz = v[a + 18] - az;
    fn[t * 3] = uy * wz - uz * wy; fn[t * 3 + 1] = uz * wx - ux * wz; fn[t * 3 + 2] = ux * wy - uy * wx; // area-weighted
    for (let k = 0; k < 3; k++) { const kk = key(t * 3 + k); let l = map.get(kk); if (!l) map.set(kk, l = []); l.push(t); }
  }
  for (let i = 0; i < n; i++) {
    const t = (i / 3) | 0, fx = fn[t * 3], fy = fn[t * 3 + 1], fz = fn[t * 3 + 2], fl = Math.hypot(fx, fy, fz) || 1;
    let sx = 0, sy = 0, sz = 0;
    for (const o of map.get(key(i))) {
      let ox = fn[o * 3], oy = fn[o * 3 + 1], oz = fn[o * 3 + 2]; const ol = Math.hypot(ox, oy, oz) || 1;
      let d = (ox * fx + oy * fy + oz * fz) / (ol * fl);
      if (d < 0) { d = -d; ox = -ox; oy = -oy; oz = -oz; } // winding is not consistent across builders
      if (d > 0.34) { sx += ox; sy += oy; sz += oz; }
    }
    const l = Math.hypot(sx, sy, sz) || 1; out[i * 3] = sx / l; out[i * 3 + 1] = sy / l; out[i * 3 + 2] = sz / l;
  }
  return out;
}
function freeMesh(m) { if (!m) return; gl.deleteBuffer(m.buf); if (m.nbuf) gl.deleteBuffer(m.nbuf); gl.deleteVertexArray(m.vao); if (m.ibuf) gl.deleteBuffer(m.ibuf); }

// grass clump mesh (5 crossed tapered blades of varied height)
const grassBlade = (() => { // 8 thin curved blades per clump, 3 segments each
  const v = [];
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2.1 + 0.3, c = Math.cos(a), s = Math.sin(a), rr = 0.05 + ((k * 7) % 5) * 0.045, ox = Math.cos(k * 2.3) * rr, oz = Math.sin(k * 1.7) * rr, hh = 0.55 + ((k * 37) % 10) / 20;
    const lean = ((k * 13) % 7 - 3) * 0.09, bend = 0.12 + ((k * 5) % 4) * 0.05, ca = Math.cos(a + 1.57), sa = Math.sin(a + 1.57);
    const P = (x, y) => [ox + c * x + (lean + ca * bend * y) * y, y * hh, oz + s * x + (lean * 0.6 + sa * bend * y) * y];
    const W = [0.5, 0.38, 0.22];
    const p = [P(-W[0], 0), P(W[0], 0), P(-W[1], 0.4), P(W[1], 0.4), P(-W[2], 0.75), P(W[2], 0.75), P(0.02, 1)];
    for (const t of [[p[0], p[1], p[3]], [p[0], p[3], p[2]], [p[2], p[3], p[5]], [p[2], p[5], p[4]], [p[4], p[5], p[6]]]) for (const q of t) v.push(...q);
  }
  return new Float32Array(v);
})();
const grassBladeBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, grassBladeBuf); gl.bufferData(gl.ARRAY_BUFFER, grassBlade, gl.STATIC_DRAW);
function uploadGrass(inst) { // inst: Float32Array of 12 floats per clump
  if (!inst.length) return null;
  const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, grassBladeBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 12, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, ib); gl.bufferData(gl.ARRAY_BUFFER, inst, gl.STATIC_DRAW);
  for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(3 + i); gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(3 + i, 1); }
  gl.bindVertexArray(null);
  return { vao, buf: ib, count: inst.length / 12 };
}

// ---------- scene node ----------
class Node {
  constructor(mesh = null) {
    this.mesh = mesh; this.pos = [0, 0, 0]; this.rot = [0, 0, 0]; this.scl = [1, 1, 1];
    this.children = []; this.visible = true; this.tint = null; this.emis = null; this.alpha = 1; this.wave = 0; this.spec = 0; this.rim = 0;
    this._m = new Float32Array(16);
  }
  add(n) { this.children.push(n); return n; }
}
const _tmpM = new Float32Array(16);

// ---------- framebuffers ----------
function makeTex(w, h, internal, format, type, filter = gl.LINEAR) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return t;
}
function makeFB(tex) { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); return f; }
const FB = { w: 0, h: 0 };
function setupFramebuffers() {
  const w = canvas.width, h = canvas.height; if (FB.w === w && FB.h === h) return;
  FB.w = w; FB.h = h;
  for (const k of ['msFB', 'resFB', 'b1FB', 'b2FB', 'b3FB', 'b4FB', 'b5FB', 'depthFB', 'aoFB', 'ao2FB']) if (FB[k]) gl.deleteFramebuffer(FB[k]);
  for (const k of ['msColor', 'msDepth']) if (FB[k]) gl.deleteRenderbuffer(FB[k]);
  for (const k of ['resTex', 'b1', 'b2', 'b3', 'b4', 'b5', 'depthTex', 'ao', 'ao2']) if (FB[k]) gl.deleteTexture(FB[k]);
  const fmt = HDR_OK ? gl.RGBA16F : gl.RGBA8, type = HDR_OK ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE;
  const samples = Math.min(4, gl.getParameter(gl.MAX_SAMPLES) || 0);
  FB.msFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, FB.msFB);
  FB.msColor = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, FB.msColor); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, FB.msColor);
  FB.msDepth = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, FB.msDepth); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, gl.DEPTH_COMPONENT24, w, h);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, FB.msDepth);
  FB.resTex = makeTex(w, h, fmt, gl.RGBA, type); FB.resFB = makeFB(FB.resTex);
  FB.depthTex = makeTex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
  FB.depthFB = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, FB.depthFB); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, FB.depthTex, 0);
  const bw = Math.max(1, w >> 1), bh = Math.max(1, h >> 1), qw = Math.max(1, w >> 2), qh = Math.max(1, h >> 2);
  FB.b1 = makeTex(bw, bh, fmt, gl.RGBA, type); FB.b1FB = makeFB(FB.b1); FB.b1w = bw; FB.b1h = bh;
  FB.b2 = makeTex(qw, qh, fmt, gl.RGBA, type); FB.b2FB = makeFB(FB.b2);
  FB.b3 = makeTex(qw, qh, fmt, gl.RGBA, type); FB.b3FB = makeFB(FB.b3); FB.qw = qw; FB.qh = qh;
  FB.b4 = makeTex(qw, qh, fmt, gl.RGBA, type); FB.b4FB = makeFB(FB.b4);
  FB.b5 = makeTex(qw, qh, fmt, gl.RGBA, type); FB.b5FB = makeFB(FB.b5);
  FB.ao = makeTex(bw, bh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); FB.aoFB = makeFB(FB.ao);
  FB.ao2 = makeTex(bw, bh, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); FB.ao2FB = makeFB(FB.ao2);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}
const SHADOW = { tex: null, fb: null, size: 0, vp: M4.ident() };
function setupShadow() {
  const S = GFX.shadowSize; if (SHADOW.size === S) return;
  if (SHADOW.tex) { gl.deleteTexture(SHADOW.tex); gl.deleteFramebuffer(SHADOW.fb); }
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, S, S, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
  const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  Object.assign(SHADOW, { tex: t, fb, size: S });
}
setupShadow();
const fsqVAO = gl.createVertexArray();

// ---------- renderer ----------
const R = {
  vp: M4.ident(), invVP: M4.ident(), cam: [0, 10, 10], camTarget: [0, 0, 0], view: null,
  env: { sunDir: [0.4, 0.8, 0.3], sunCol: [1, 0.95, 0.85], sky: [0.5, 0.6, 0.75], ground: [0.25, 0.22, 0.2], fog: [0.6, 0.75, 0.9], fogNear: 40, fogFar: 110, shadowStr: 1, clouds: 0.35, night: 0, exposure: 1, grade: [1, 1, 1], sat: 1.1, wind: 0.3, water: [hexRGB(0x0f3a5a), hexRGB(0x3a9ab0)] },
  lights: [], time: 0, pass: 'main', hurt: 0, near: 0.3, far: 260, tilt: 1,
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, GFX.dpr || 1);
    canvas.width = Math.floor(innerWidth * dpr); canvas.height = Math.floor(innerHeight * dpr);
    canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
  },
  setCamera(eye, target, fov = 0.75) {
    this.cam = eye; this.camTarget = target;
    const proj = M4.persp(fov, canvas.width / canvas.height, this.near, this.far); this.proj = proj; this.invProj = M4.invert(proj);
    this.view = M4.lookAt(eye, target, [0, 1, 0]);
    this.vp = M4.mul(proj, this.view); this.invVP = M4.invert(this.vp);
  },
  // ---- shadow pass ----
  beginShadow(center, half) {
    this.pass = 'shadow'; setupShadow();
    const d = this.env.sunDir, up = Math.abs(d[1]) > 0.97 ? [0, 0, 1] : [0, 1, 0];
    const view = M4.lookAt([d[0], d[1], d[2]], [0, 0, 0], up);
    const c = M4.pt(view, center[0], center[1], center[2]);
    const texel = half * 2 / SHADOW.size;
    const cx = Math.round(c[0] / texel) * texel, cy = Math.round(c[1] / texel) * texel;
    const proj = M4.ortho(cx - half, cx + half, cy - half, cy + half, -c[2] - 120, -c[2] + 120);
    SHADOW.vp = M4.mul(proj, view);
    gl.bindFramebuffer(gl.FRAMEBUFFER, SHADOW.fb); gl.viewport(0, 0, SHADOW.size, SHADOW.size);
    gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND);
    gl.colorMask(false, false, false, false);
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3.0);
    gl.useProgram(SHD.p); gl.uniformMatrix4fv(SHD.u.uVP, false, SHADOW.vp); gl.uniform1f(SHD.u.uTime, this.time); gl.uniform2f(SHD.u.uWind, this.env.wind, 0);
  },
  endShadow() { gl.disable(gl.POLYGON_OFFSET_FILL); gl.colorMask(true, true, true, true); this.pass = 'main'; },
  // common lighting uniforms for a program
  _lightUniforms(P) {
    const e = this.env, u = P.u;
    gl.uniformMatrix4fv(u.uVP, false, this.vp);
    gl.uniform3fv(u.uSunDir, e.sunDir); gl.uniform3fv(u.uSunCol, e.sunCol.map(v => v * 2.7)); gl.uniform3fv(u.uSky, e.sky.map(v => v * 0.72)); gl.uniform3fv(u.uGround, e.ground.map(v => v * 0.7));
    gl.uniform3fv(u.uFog, e.fog.map(v => Math.pow(v, 2.2))); gl.uniform1f(u.uFogNear, e.fogNear); gl.uniform1f(u.uFogFar, e.fogFar);
    gl.uniform3fv(u.uCam, this.cam); gl.uniform1f(u.uTime, this.time); gl.uniform2f(u.uWind, e.wind, 0);
    gl.uniform1f(u.uShadowStr, e.shadowStr); gl.uniform1f(u.uClouds, e.clouds); gl.uniform1f(u.uShadowTexel, 1 / SHADOW.size);
    gl.uniform1f(u.uMist, e.mist || 0); gl.uniform1f(u.uMistH, e.mistH ?? -99);
    if (u.uMats) gl.uniform1i(u.uMats, GFX.materials ? 1 : 0);
    if (u.uDepth) this._depthUniforms(u);
    gl.uniformMatrix4fv(u.uLightVP, false, SHADOW.vp); gl.uniform1i(u.uUseShadow, GFX.shadows ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, SHADOW.tex); gl.uniform1i(u.uShadow, 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.uniform1i(u.uNoise, 1);
    gl.uniform4fv(u.uPL, this._pl); gl.uniform3fv(u.uPLC, this._pc); gl.uniform1i(u.uNPL, this._npl);
    if (u.uNight) gl.uniform1f(u.uNight, e.night);
    if (u.uSeason) { gl.uniform4fv(u.uSeason, e.season || [0, 0, 0, 0]); gl.uniform4fv(u.uSeason2, e.season2 || [0, 0, 0, 0]); }
    if (u.uIceR) gl.uniform1f(u.uIceR, e.iceR || 0);
  },
  _depthUniforms(u) {
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, FB.depthTex); gl.uniform1i(u.uDepth, 2);
    gl.uniform2f(u.uRes, canvas.width, canvas.height); gl.uniform2f(u.uNF, this.near, this.far); gl.uniform1i(u.uUseDepth, this.depthReady ? 1 : 0);
    gl.activeTexture(gl.TEXTURE0);
  },
  // copy the multisampled depth buffer into a texture (for water depth, soft particles, SSAO, DOF)
  resolveDepth() {
    this.depthReady = false;
    if (!DEPTH_OK) return;
    const w = canvas.width, h = canvas.height;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.msFB); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FB.depthFB);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    if (!this._depthChecked) { this._depthChecked = true; if (gl.getError() !== gl.NO_ERROR) { DEPTH_OK = false; console.warn('depth resolve unsupported; depth effects off'); } }
    gl.bindFramebuffer(gl.FRAMEBUFFER, FB.msFB);
    this.depthReady = DEPTH_OK;
  },
  begin() {
    setupFramebuffers(); this.depthReady = false;
    const e = this.env;
    gl.bindFramebuffer(gl.FRAMEBUFFER, FB.msFB); gl.viewport(0, 0, canvas.width, canvas.height);
    const f = e.fog.map(v => Math.pow(v, 2.2));
    gl.clearColor(f[0], f[1], f[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);
    const tx = this.camTarget[0], tz = this.camTarget[2];
    const ls = this.lights.filter(l => (l.i ?? 1) > 0).sort((a, b) => dist2(a.x, a.z, tx, tz) - dist2(b.x, b.z, tx, tz)).slice(0, MAX_PL);
    this._pl = new Float32Array(MAX_PL * 4); this._pc = new Float32Array(MAX_PL * 3); this._npl = ls.length;
    ls.forEach((l, i) => { this._pl.set([l.x, l.y, l.z, l.r], i * 4); this._pc.set(l.c.map(v => Math.pow(v, 2.2) * (l.i ?? 1) * 2.2), i * 3); });
    this.useLit();
  },
  useLit() { gl.useProgram(LIT.p); this._lightUniforms(LIT); this._resetMat(); },
  _resetMat() { const u = LIT.u; gl.uniform1f(u.uCullR, 0); gl.uniform4f(u.uTint, 0, 0, 0, 0); gl.uniform3f(u.uEmis, 0, 0, 0); gl.uniform1f(u.uAlpha, 1); gl.uniform1f(u.uWave, 0); gl.uniform1f(u.uDetail, 0.3); gl.uniform1f(u.uSpec, 0); gl.uniform1f(u.uRim, 0); },
  detail: 0.3, spec: 0, rim: 0,
  drawMesh(mesh, model, tint, emis, alpha = 1, wave = 0) {
    if (this.pass === 'shadow') {
      if (alpha < 0.99) return;
      gl.uniformMatrix4fv(SHD.u.uModel, false, model); gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count); return;
    }
    const u = LIT.u;
    gl.uniformMatrix4fv(u.uModel, false, model);
    if (tint) gl.uniform4fv(u.uTint, tint); else gl.uniform4f(u.uTint, 0, 0, 0, 0);
    if (emis) gl.uniform3fv(u.uEmis, emis.map(v => v * 2)); else gl.uniform3f(u.uEmis, 0, 0, 0);
    gl.uniform1f(u.uAlpha, alpha); gl.uniform1f(u.uWave, wave);
    gl.uniform1f(u.uDetail, this.detail); gl.uniform1f(u.uSpec, this.spec); gl.uniform1f(u.uRim, this.rim); gl.uniform1f(u.uActor, this.actor ? 1 : 0);
    gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  },
  drawNode(n, parentM, inhTint, inhEmis, inhSpec) {
    if (!n.visible) return;
    if (!parentM) { const a0 = this.actor; this.actor = 1; try { return this._drawNode(n, parentM, inhTint, inhEmis, inhSpec); } finally { this.actor = a0; } }
    return this._drawNode(n, parentM, inhTint, inhEmis, inhSpec);
  },
  _drawNode(n, parentM, inhTint, inhEmis, inhSpec) {
    if (!n.visible) return;
    M4.trs(n.pos[0], n.pos[1], n.pos[2], n.rot[0], n.rot[1], n.rot[2], n.scl[0], n.scl[1], n.scl[2], _tmpM);
    if (parentM) M4.mul(parentM, _tmpM, n._m); else n._m.set(_tmpM);
    const t = n.tint || inhTint, e = n.emis || inhEmis, sp = n.spec || inhSpec || 0;
    if (n.mesh) { const s0 = this.spec; if (sp) this.spec = sp; this.drawMesh(n.mesh, n._m, t, e, n.alpha, n.wave); this.spec = s0; }
    for (const c of n.children) this._drawNode(c, n._m, t, e, sp);
  },
  drawGrass(list, player, fadeC, fadeR) {
    if (!GFX.grass || !list.length) return;
    gl.useProgram(GRASS.p); this._lightUniforms(GRASS);
    gl.uniform3fv(GRASS.u.uPlayer, player); gl.uniform3fv(GRASS.u.uFadeC, fadeC); gl.uniform1f(GRASS.u.uFadeR, fadeR);
    for (const g of list) { gl.bindVertexArray(g.vao); gl.drawArraysInstanced(gl.TRIANGLES, 0, grassBlade.length / 3, g.count); }
    gl.bindVertexArray(null); this.useLit();
  },
  drawWater(mesh, model) {
    gl.useProgram(WATER.p); this._lightUniforms(WATER);
    gl.uniformMatrix4fv(WATER.u.uModel, false, model); gl.uniform3fv(WATER.u.uDeep, this.env.water[0]); gl.uniform3fv(WATER.u.uShallow, this.env.water[1]);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
    gl.disable(gl.BLEND); this.useLit();
  },
  // resolve MSAA, SSAO, bloom, depth of field, tonemap to screen
  finish() {
    const w = canvas.width, h = canvas.height;
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, FB.msFB); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, FB.resFB);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.bindVertexArray(fsqVAO);
    const pass = (prog, srcTex, dstFB, dx, dy) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dstFB); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, srcTex); gl.uniform2f(prog.u.uDir, dx, dy); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const bloom = GFX.bloom && HDR_OK;
    if (bloom) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, FB.b1FB); gl.viewport(0, 0, FB.b1w, FB.b1h);
      gl.useProgram(BRIGHT.p); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FB.resTex); gl.uniform1i(BRIGHT.u.uTex, 0); gl.uniform2f(BRIGHT.u.uTexel, 1 / w, 1 / h); gl.uniform1f(BRIGHT.u.uExposure, this.env.exposure);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(BLUR.p); gl.uniform1i(BLUR.u.uTex, 0);
      gl.viewport(0, 0, FB.qw, FB.qh);
      pass(BLUR, FB.b1, FB.b2FB, 1 / FB.qw, 0); pass(BLUR, FB.b2, FB.b3FB, 0, 1 / FB.qh);
      pass(BLUR, FB.b3, FB.b2FB, 2 / FB.qw, 0); pass(BLUR, FB.b2, FB.b3FB, 0, 2 / FB.qh);
    }
    const ssao = GFX.ssao && this.depthReady && this.useSSAO !== false;
    if (ssao) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, FB.aoFB); gl.viewport(0, 0, FB.b1w, FB.b1h);
      gl.useProgram(SSAO.p); const u = SSAO.u;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, FB.depthTex); gl.uniform1i(u.uDepth, 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, noiseTex); gl.uniform1i(u.uNoise, 1);
      gl.uniformMatrix4fv(u.uProj, false, this.proj); gl.uniformMatrix4fv(u.uInvProj, false, this.invProj);
      gl.uniform2f(u.uTexel, 1 / FB.b1w, 1 / FB.b1h); gl.uniform1f(u.uRadius, this.aoRadius || 0.9);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.useProgram(BLUR.p); gl.uniform1i(BLUR.u.uTex, 0);
      pass(BLUR, FB.ao, FB.ao2FB, 1 / FB.b1w, 0); pass(BLUR, FB.ao2, FB.aoFB, 0, 1 / FB.b1h);
    }
    const dof = GFX.dof && this.depthReady && this.useDOF !== false;
    if (dof) {
      gl.useProgram(BLUR.p); gl.uniform1i(BLUR.u.uTex, 0); gl.viewport(0, 0, FB.qw, FB.qh);
      pass(BLUR, FB.resTex, FB.b4FB, 2 / w, 0); pass(BLUR, FB.b4, FB.b5FB, 0, 1 / FB.qh);
      pass(BLUR, FB.b5, FB.b4FB, 1.5 / FB.qw, 0); pass(BLUR, FB.b4, FB.b5FB, 0, 1.5 / FB.qh);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h);
    gl.useProgram(COMP.p); const u = COMP.u, e = this.env;
    const bind = (unit, tex, name) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(u[name], unit); };
    bind(0, FB.resTex, 'uTex'); bind(1, FB.b1, 'uBloom1'); bind(2, FB.b3, 'uBloom2'); bind(3, FB.ao, 'uAO'); bind(4, FB.b5, 'uBlurScene'); bind(5, FB.depthTex, 'uDepth');
    gl.uniform1i(u.uHasBloom, bloom ? 1 : 0); gl.uniform1f(u.uBloomStr, 0.55);
    gl.uniform1i(u.uHasAO, ssao ? 1 : 0); gl.uniform1f(u.uAOStr, this.aoStr ?? 0.85);
    gl.uniform1i(u.uHasDOF, dof ? 1 : 0); gl.uniform1f(u.uDOF, this.dofStr ?? 0.75); gl.uniform1f(u.uFocus, this.focus || 20); gl.uniform1f(u.uFocusR, this.focusR || 6);
    gl.uniform2f(u.uNF, this.near, this.far); gl.uniform2f(u.uRes, w, h); gl.uniform1f(u.uTime, this.time); gl.uniform1f(u.uTilt, this.tilt ?? 1);
    gl.uniform1f(u.uExposure, e.exposure); gl.uniform3fv(u.uGrade, e.grade);
    { // sun position on screen for light shafts
      let rays = 0; const sd = e.sunTrue;
      if (GFX.rays && sd && this.pass !== 'shadow' && sd[1] > -0.05 && (e.night || 0) < 0.9 && this.far > 300) {
        const m = this.vp, X = this.cam[0] + sd[0] * 1000, Y = this.cam[1] + sd[1] * 1000, Z = this.cam[2] + sd[2] * 1000;
        const cw = m[3] * X + m[7] * Y + m[11] * Z + m[15];
        if (cw > 0) { const sx = (m[0] * X + m[4] * Y + m[8] * Z + m[12]) / cw * 0.5 + 0.5, sy = (m[1] * X + m[5] * Y + m[9] * Z + m[13]) / cw * 0.5 + 0.5; gl.uniform2f(u.uSunUV, sx, sy);
          rays = (1 - (e.night || 0)) * clamp(1.6 - Math.hypot(sx - 0.5, sy - 0.5) * 1.6, 0, 1) * 0.2; }
      }
      gl.uniform1f(u.uRays, rays); gl.uniform3fv(u.uRayCol, e.sunCol.map(v => Math.pow(v, 2.2) * 1.4));
    } gl.uniform1f(u.uSat, e.sat); gl.uniform1f(u.uVig, 0.9); gl.uniform1f(u.uHurt, this.hurt);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
  },
  screenToGround(sx, sy, h) {
    const nx = sx / innerWidth * 2 - 1, ny = 1 - sy / innerHeight * 2;
    const unp = (z) => { const m = this.invVP; const x = nx, y = ny; const w = m[3] * x + m[7] * y + m[11] * z + m[15];
      return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w]; };
    const a = unp(-1), b = unp(1);
    const t = (h - a[1]) / (b[1] - a[1]);
    return [a[0] + (b[0] - a[0]) * t, h, a[2] + (b[2] - a[2]) * t];
  },
  worldToScreen(x, y, z) {
    const m = this.vp;
    const cx = m[0] * x + m[4] * y + m[8] * z + m[12], cy = m[1] * x + m[5] * y + m[9] * z + m[13], cw = m[3] * x + m[7] * y + m[11] * z + m[15];
    if (cw <= 0) return null;
    return [(cx / cw * 0.5 + 0.5) * innerWidth, (1 - (cy / cw * 0.5 + 0.5)) * innerHeight];
  },
};

// ---------- billboards ----------
class BillboardBatch {
  constructor(max) {
    this.max = max; this.data = new Float32Array(max * 6 * 9); this.n = 0;
    this.vao = gl.createVertexArray(); gl.bindVertexArray(this.vao);
    this.buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf); gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 36, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 36, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 36, 28);
    gl.bindVertexArray(null);
  }
  _v(o, p, c, u, v) { const d = this.data; d[o] = p[0]; d[o + 1] = p[1]; d[o + 2] = p[2]; d[o + 3] = c[0]; d[o + 4] = c[1]; d[o + 5] = c[2]; d[o + 6] = c[3]; d[o + 7] = u; d[o + 8] = v; }
  quad(p0, p1, p2, p3, c) {
    if (this.n >= this.max) return;
    let o = this.n * 54;
    this._v(o, p0, c, 0, 0); this._v(o + 9, p1, c, 1, 0); this._v(o + 18, p2, c, 1, 1);
    this._v(o + 27, p0, c, 0, 0); this._v(o + 36, p2, c, 1, 1); this._v(o + 45, p3, c, 0, 1);
    this.n++;
  }
  sprite(x, y, z, s, c, rot = 0, sx = 1) {
    const v = R.view; let rx = v[0] * s * sx, ry = v[4] * s * sx, rz = v[8] * s * sx, ux = v[1] * s, uy = v[5] * s, uz = v[9] * s;
    if (rot) { const cr = Math.cos(rot), sr = Math.sin(rot); const ax = rx * cr + ux * sr, ay = ry * cr + uy * sr, az = rz * cr + uz * sr; ux = ux * cr - rx * sr; uy = uy * cr - ry * sr; uz = uz * cr - rz * sr; rx = ax; ry = ay; rz = az; }
    this.quad([x - rx - ux, y - ry - uy, z - rz - uz], [x + rx - ux, y + ry - uy, z + rz - uz], [x + rx + ux, y + ry + uy, z + rz + uz], [x - rx + ux, y - ry + uy, z - rz + uz], c);
  }
  flat(x, y, z, s, c) { this.quad([x - s, y, z - s], [x + s, y, z - s], [x + s, y, z + s], [x - s, y, z + s], c); }
  flush(additive, ring = 0, boost = 1, soft = 0) {
    if (!this.n) return;
    gl.useProgram(BB.p); gl.uniformMatrix4fv(BB.u.uVP, false, R.vp); gl.uniform1i(BB.u.uRing, ring === true ? 1 : ring || 0); gl.uniform1f(BB.u.uBoost, boost);
    gl.uniform1i(BB.u.uSoftP, soft ? 1 : 0); R._depthUniforms(BB.u);
    gl.enable(gl.BLEND); gl.depthMask(false);
    if (additive) gl.blendFunc(gl.SRC_ALPHA, gl.ONE); else gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.vao); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, 0, this.n * 54);
    gl.drawArrays(gl.TRIANGLES, 0, this.n * 6);
    gl.depthMask(true); gl.disable(gl.BLEND);
    this.n = 0;
  }
}
const decals = new BillboardBatch(800);
const rings = new BillboardBatch(600);
const sprites = new BillboardBatch(4000);   // additive glowing particles
const softs = new BillboardBatch(2500);     // alpha-blended particles: smoke, leaves, snow, dust

// particle system — opt.soft for alpha-blended, opt.grow for expanding smoke, opt.spin for leaves
const particles = [];
function emit(x, y, z, n, col, opt = {}) {
  for (let i = 0; i < n; i++) {
    if (particles.length > 3500) particles.shift();
    const sp = opt.speed ?? 3, up = opt.up ?? 2;
    const a = Math.random() * Math.PI * 2, r = Math.random();
    const p = {
      x: x + (Math.random() - 0.5) * (opt.spread ?? 0.3), y: y + (Math.random() - 0.5) * (opt.spreadY ?? 0), z: z + (Math.random() - 0.5) * (opt.spread ?? 0.3),
      vx: Math.cos(a) * sp * r + (opt.vx || 0), vy: up * (0.5 + Math.random()) + (opt.vy || 0), vz: Math.sin(a) * sp * r + (opt.vz || 0),
      life: (opt.life ?? 0.7) * (0.6 + Math.random() * 0.6), max: 0, size: (opt.size ?? 0.18) * (0.6 + Math.random() * 0.8),
      col, grav: opt.grav ?? 4, drag: opt.drag ?? 1.5, soft: !!opt.soft, grow: opt.grow || 0, spin: opt.spin ? (Math.random() - 0.5) * opt.spin : 0, rot: Math.random() * 6, flutter: opt.flutter || 0, alpha: opt.alpha ?? 1, boost: opt.boost ?? 1, fadeIn: opt.fadeIn || 0,
    };
    p.max = p.life; particles.push(p);
  }
}
function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i]; p.life -= dt;
    if (p.life <= 0) { particles.splice(i, 1); continue; }
    p.vy -= p.grav * dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vz *= d; p.vy *= d;
    if (p.flutter) { p.vx += Math.sin(R.time * 3 + p.rot * 5) * p.flutter * dt; p.vz += Math.cos(R.time * 2.3 + p.rot * 3) * p.flutter * dt; }
    p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
    const t = p.life / p.max, fi = p.fadeIn ? Math.min(1, (1 - t) / p.fadeIn) : 1;
    const size = p.size * (p.grow ? 1 + (1 - t) * p.grow : (0.4 + t * 0.6));
    const a = (p.soft ? Math.min(1, t * 1.5) : t) * p.alpha * fi;
    const c = p.boost !== 1 ? [p.col[0] * p.boost, p.col[1] * p.boost, p.col[2] * p.boost, a] : [p.col[0], p.col[1], p.col[2], a];
    if (p.soft) softs.sprite(p.x, p.y, p.z, size, c, p.rot, p.spin ? 0.55 : 1); else sprites.sprite(p.x, p.y, p.z, size, c);
  }
}
