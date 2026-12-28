import { work } from './weave.js';
onmessage = ({ data }) => { try { const r = work(data); postMessage(r, [r.index.buffer, ...Object.values(r.attributes ?? {}).map(a => a.buffer)]); } catch (e) { postMessage({ error: String(e) }); } };
