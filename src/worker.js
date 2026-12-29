import { pipeline, env } from '@huggingface/transformers';
import wasm from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.wasm?url';
import mjs from '../node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.asyncify.mjs?url';
env.backends.onnx.wasm.wasmPaths = { wasm: new URL(wasm, self.location.href).href, mjs: new URL(mjs, self.location.href).href };
// The speech tool is served with the app, so nothing depends on another site.
env.allowRemoteModels = false;
env.allowLocalModels = true;
env.localModelPath = new URL('../models/', self.location.href).pathname;
env.backends.onnx.wasm.numThreads = 1; // GitHub Pages can't send the headers that threads need
let loaded = null, name = '';
self.onmessage = async ({ data: { audio, model } }) => {
  try {
    if (name !== model) {
      if (loaded) await loaded.dispose();
      loaded = null; name = '';
      const files = {};
      loaded = await pipeline('automatic-speech-recognition', model, {
        device: 'wasm', dtype: 'q8',
        progress_callback: (p) => {
          if (p.status !== 'progress' || !p.total) return;
          files[p.file] = [p.loaded, p.total];
          const [a, b] = Object.values(files).reduce((s, f) => [s[0] + f[0], s[1] + f[1]], [0, 0]);
          self.postMessage({ type: 'load', done: a, total: b });
        },
      });
      name = model;
    }
    self.postMessage({ type: 'listening' });
    const t = performance.now();
    const r = await loaded(audio, { return_timestamps: 'word', chunk_length_s: 30, stride_length_s: 5 });
    self.postMessage({ type: 'done', words: r.chunks, text: r.text, seconds: (performance.now() - t) / 1000 });
  } catch (e) {
    self.postMessage({ type: 'error', message: String(e?.message || e) });
  }
};
