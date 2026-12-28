// Called by packet.py. Preserve the source triangles, colours, normals and
// animation samples. The decoder ships with this project's Three.js release.
import { readFileSync, writeFileSync } from 'node:fs';
import meshoptimizer from 'meshoptimizer';

const { MeshoptEncoder } = meshoptimizer;
await MeshoptEncoder.ready;
const extension = 'EXT_meshopt_compression';
const message = readFileSync(0);
const start = 4 + message.readUInt32LE(0);
const [document, strides] = JSON.parse(message.toString('utf8', 4, start));
const binary = [];
let source = start;
let fallback = 0;
let stored = 0;

function append(payload) {
  const pad = (4 - (payload.length % 4)) % 4;
  binary.push(payload, Buffer.alloc(pad));
  stored += payload.length + pad;
}

for (const [i, view] of document.bufferViews.entries()) {
  const bytes = message.subarray(source, source + view.byteLength);
  const byteStride = strides[i];
  const count = bytes.length / byteStride;
  const mode = view.target === 34963 ? 'TRIANGLES' : 'ATTRIBUTES';
  const data = MeshoptEncoder.encodeGltfBuffer(bytes, count, byteStride, mode);
  source += bytes.length;
  if (data.length >= bytes.length) {
    view.buffer = 0;
    view.byteOffset = stored;
    append(bytes);
    continue;
  }
  view.buffer = 1;
  view.byteOffset = fallback;
  fallback += bytes.length;
  view.extensions = {
    [extension]: { buffer: 0, byteOffset: stored, byteLength: data.length, byteStride, count, mode },
  };
  append(data);
}
if (source !== message.length) throw new Error('Mismatched packet');
document.extensionsRequired = document.extensionsUsed = [extension];
document.buffers = [
  { byteLength: stored },
  { byteLength: fallback, extensions: { [extension]: { fallback: true } } },
];

const text = Buffer.from(JSON.stringify(document));
const json = Buffer.concat([text, Buffer.alloc((4 - (text.length % 4)) % 4, 32)]);
function words(...values) {
  const block = Buffer.alloc(values.length * 4);
  values.forEach((value, i) => block.writeUInt32LE(value, i * 4));
  return block;
}
const header = words(0x46546c67, 2, 28 + json.length + stored);
writeFileSync(1, Buffer.concat([
  header, words(json.length, 0x4e4f534a), json, words(stored, 0x004e4942), ...binary,
]));
