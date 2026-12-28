// The two readers, one worker each, so that the page never waits for them. They run on the processor: the graphics card would be a little quicker per
// picture, but first spends many seconds compiling, and that used to freeze the whole page
let body = {}, V = null, files = null, mesh = null, got = null, queue = Promise.resolve();
const kind = /\/face\/[^/]*$/.test(self.location.pathname) ? 'face' : 'body', HERE = self.location.href.replace(kind === 'face' ? /face\/[^/]*$/ : /[^/]*$/, ''), tell = (m, t) => postMessage(m, t || []);
async function bytes(u, key, total) { const r = await fetch(u); if (!r.ok) throw Error('load ' + u); const rd = r.body.getReader(), parts = []; let n = 0; for (; ;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; tell({ load: key, f: Math.min(1, n / total) }); } return new Uint8Array(await new Blob(parts).arrayBuffer()); }
const surface = () => { try { const c = new OffscreenCanvas(1, 1); if (c.getContext('webgl2')) return new OffscreenCanvas(1, 1); } catch { } throw Error('no surface'); };
const jobs = {
  async start() {                                              // fetch, build, and look at one blank picture, so that the first real one is quick
    const blank = new OffscreenCanvas(64, 64); blank.getContext('2d').fillRect(0, 0, 64, 64); surface();
    if (kind === 'body') { const model = bytes(HERE + 'track/pose.task', 'pose', 5777746), wasm = bytes(HERE + 'track/vision_wasm_internal.wasm', 'wasm', 9437184); V = await import(HERE + 'track/vision.mjs'); files = { model: await model, wasm: URL.createObjectURL(new Blob([await wasm], { type: 'application/wasm' })) }; (await make('solo', 'VIDEO', 1)).detectForVideo(blank, 1); return true; }
    // this reader only knows web pages, so give it the few things of a page that it asks for
    self.window = self; self.document = { currentScript: null, createEvent: () => ({ initCustomEvent() { } }), createElement(t) { if (t === 'canvas') return surface(); const on = {}; return { on, setAttribute(k, v) { this[k] = v; }, addEventListener(k, f) { on[k] = f; } }; }, body: { appendChild(s) { let ok = 'load'; try { importScripts(s.src); } catch (e) { console.warn(e); ok = 'error'; } setTimeout(() => s.on[ok]?.(), 0); } } };
    importScripts(HERE + 'face/face_mesh.js'); mesh = new FaceMesh({ locateFile: f => f }); mesh.setOptions({ maxNumFaces: 1, refineLandmarks: true, minDetectionConfidence: .5, minTrackingConfidence: .5, useCpuInference: true }); mesh.onResults(r => { got = r.multiFaceLandmarks?.[0] || null; }); await mesh.initialize(); await mesh.send({ image: blank }); tell({ load: 'face', f: 1 }); return true;
  },
  async body({ which, image, t }) { const l = await make(which, which === 'photo' ? 'IMAGE' : 'VIDEO', which === 'solo' ? 1 : 4), r = which === 'photo' ? l.detect(image) : l.detectForVideo(image, t); image.close?.(); return r.landmarks.map(p => p.map(a => ({ x: a.x, y: a.y, z: a.z, visibility: a.visibility }))); },
  async warm({ which }) { await make(which, which === 'photo' ? 'IMAGE' : 'VIDEO', which === 'solo' ? 1 : 4); return true; },
  async face({ image, fresh }) { if (fresh) mesh.reset(); got = null; await mesh.send({ image }); image.close?.(); return got && got.map(p => [p.x, p.y, p.z]); }
};
async function make(which, run, num) { return body[which] ??= await V.PoseLandmarker.createFromOptions({ wasmLoaderPath: HERE + 'track/vision_wasm_internal.js', wasmBinaryPath: files.wasm }, { canvas: surface(), baseOptions: { modelAssetBuffer: files.model.slice(), delegate: 'CPU' }, runningMode: run, numPoses: num, minPoseDetectionConfidence: num > 1 ? .4 : .5 }); }
onmessage = e => { const { id, job, ...d } = e.data; queue = queue.then(() => jobs[job](d)).then(r => tell({ id, r }), x => tell({ id, bad: String(x && x.message || x) })); };
