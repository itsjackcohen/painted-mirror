// The walk-in as a film: every frame rendered in Blender. The picture carries his colours, how solid he is, and his shadow, so he can stand on any page
const VS = `#version 300 es
in vec2 p; out vec2 v; uniform vec4 box; void main(){v=p;gl_Position=vec4(mix(box.xy,box.zw,p),0.,1.);}`;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform float dark,bias; uniform vec2 px;
vec4 at(vec2 u,vec2 a,vec2 b){vec2 q=clamp(u,px*2.,1.-px*2.);return texture(t,mix(a,b,q),bias);}
float n(vec2 c){return fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 u=v;vec3 c=at(u,vec2(0.),vec2(1.,.4)).rgb;float f=smoothstep(.015,.985,at(u,vec2(0.,.4),vec2(1.,.8)).g);float s=at(u,vec2(0.,.8),vec2(.5,1.)).g;s=max(0.,s-.03)/.97;s*=s;
s*=1.-smoothstep(.78,.99,u.x);s*=smoothstep(0.,.05,u.x)*(1.-smoothstep(.93,1.,u.y));s=clamp(s*mix(.74,1.15,dark)+(n(gl_FragCoord.xy)-.5)/255.,0.,.94)*step(.002,s);
float a=f+s*(1.-f);o=vec4(c*f+mix(vec3(.105,.072,.045),vec3(0.),dark)*s*(1.-f),a);}`;
export async function reel(url, stop, told) {             // stop: give up signal. told: how much is here, out of how much
  const v = document.createElement('video'); v.muted = v.defaultMuted = true; v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.disableRemotePlayback = true; v.preload = 'auto';
  const canvas = document.createElement('canvas'); canvas.id = 'reel'; canvas.setAttribute('aria-hidden', 'true'); const g = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false }); if (!g) throw Error('no webgl2');
  const r = await fetch(url, { signal: stop }); if (!r.ok) throw Error('film ' + r.status); const all = +r.headers.get('content-length') || 4e6, parts = [], rd = r.body.getReader(); let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); told(n += value.length, all); }      // all of it at once, so that nothing can stall on stage
  const src = URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
  v.src = src;                                                 // a phone only opens a film once it is told to play, so start it and stop it at once. Where it may not play, say so quickly
  await Promise.all([new Promise((r, j) => { v.onloadeddata = r; v.onerror = () => j(Error('film format')); setTimeout(() => j(Error('film stuck')), 2500); }), v.play().then(() => v.pause())]);
  const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(x)); return x; }, P = g.createProgram(); g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); g.useProgram(P);
  const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); const U = n => g.getUniformLocation(P, n), u = { box: U('box'), dark: U('dark'), bias: U('bias'), px: U('px') };
  const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, x] of [[g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, x); g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL, false); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  const W = v.videoWidth, H = v.videoHeight, c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = 8; c.height = 1; let shown = -1;
  return {
    canvas, video: v,
    seek: s => new Promise(r => { if (Math.abs(v.currentTime - s) < .002 && v.readyState > 1) return r(); const d = () => { v.removeEventListener('seeked', d); r(); }; v.addEventListener('seeked', d); v.currentTime = s; setTimeout(d, 1500); }),
    take() {                                                   // bring over whatever frame the film is showing now, and read its own number off it
      if (v.readyState < 2) return shown; const h2 = W / 2, q = Math.floor(h2 / 9); x.drawImage(v, h2 + Math.floor(q / 2), 2 * W + Math.floor(h2 / 3) + q * .25, q * 8, q * .5, 0, 0, 8, 1); const d = x.getImageData(0, 0, 8, 1).data; let n = 0; for (let i = 0; i < 8; i++) if (d[i * 4] > 127) n |= 1 << i;
      if (n !== shown) { g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, v); g.generateMipmap(g.TEXTURE_2D); shown = n; } return n;
    },
    draw(l, top, size, w, h, dark) {                           // put his square window at l, top on a canvas w by h
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; } g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform4f(u.box, l / w * 2 - 1, 1 - top / h * 2, (l + size) / w * 2 - 1, 1 - (top + size) / h * 2); g.uniform1f(u.dark, +dark); g.uniform1f(u.bias, -.6); g.uniform2f(u.px, 1 / W, 1 / W); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    },
    end() { v.pause(); v.removeAttribute('src'); v.load(); URL.revokeObjectURL(src); canvas.remove(); g.getExtension('WEBGL_lose_context')?.loseContext(); }
  };
}
