// يحوّل المجسمات المختارة (CC0) إلى ملف واحد خفيف: ألوان على الرؤوس بلا خامات.
// Usage: node tools/build-models.mjs <assets-3d-games/package/files> <kaykit-furniture gltf dir> assets/models.js
// Needs: npm i @gltf-transform/core@4 @gltf-transform/extensions@4 pngjs  (run from a folder that has them)
import {createRequire} from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(path.join(process.cwd(), 'x.js'));
const {NodeIO} = require('@gltf-transform/core');
const {ALL_EXTENSIONS} = require('@gltf-transform/extensions');
const {PNG} = require('pngjs');
const [,, packs, furniture, output] = process.argv;
const wanted = {
  'kaykit-forest': 'tree-1-a tree-1-b tree-1-c tree-3-a tree-3-c tree-4-a tree-5-a tree-6-a tree-7-a tree-bare-1-a bush-1-a bush-1-c bush-3-a bush-3-c rock-1-a rock-3-a rock-3-e rock-5-a rock-6-a rock-6-c rock-4-a',
  'kaykit-hexagon': 'barrel boat boatrack anchor bucket-water building-docks building-home-a building-home-b building-market building-tavern building-workshop building-blacksmith building-windmill building-tower-a building-well building-watermill building-townhall building-mine cart-merchant cloud-big cloud-small crate-a-big crate-b-small crate-long-a crate-long-b crate-long-c crate-open fence-wood-straight flag haybale ladder mountain-a-grass-trees mountain-b-grass mountain-c-grass-trees mountain-b pallet resource-lumber sack ship tent trees-b-medium trees-a-medium waterlily-a waterplant-c wheelbarrow wall-straight',
  'kenney-trains': 'track-single train-locomotive-c train-carriage-flatbed-wood train-locomotive-passenger-a train-carriage-lumber',
  'kenney-nature': 'flower-purple-a flower-red-c flower-yellow-c mushroom-red-group mushroom-red lily-large sign log stump-round bridge-wood-round path-stone path-stone-circle statue-column',
  'kaykit-dungeon': 'torch-lit chest-gold column pillar candle-triple bookcase-double',
  'kaykit-resources': 'gem-large gem-medium food-basket-a-berries food-crate-large-apples food-apple-red textiles-stack-large-colored',
  'kaykit-props': 'bell',
};
const furnitureWanted = 'book_set book_single shelf_B_large_decorated rug_oval_A lamp_standing table_medium_long armchair_pillows';
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const mul = (m, [x, y, z], w = 1) => [m[0]*x+m[4]*y+m[8]*z+m[12]*w, m[1]*x+m[5]*y+m[9]*z+m[13]*w, m[2]*x+m[6]*y+m[10]*z+m[14]*w];
const textures = new Map();
function pixels(texture) {
  if (!textures.has(texture)) textures.set(texture, PNG.sync.read(Buffer.from(texture.getImage())));
  return textures.get(texture);
}
const toSrgb = v => Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1/2.4) - .055));
const chunks = []; const index = {}; let offset = 0, triangles = 0;
async function convert(name, file) {
  const doc = await io.read(file);
  const vertices = new Map(), points = [], faces = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const matrix = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION'), nor = prim.getAttribute('NORMAL'), uv = prim.getAttribute('TEXCOORD_0');
      const material = prim.getMaterial(), texture = material?.getBaseColorTexture(), base = material?.getBaseColorFactor() || [1,1,1,1];
      const image = texture && pixels(texture), order = prim.getIndices()?.getArray() || Array.from({length: pos.getCount()}, (_, i) => i);
      const remap = [];
      for (let i = 0; i < pos.getCount(); i++) {
        const p = mul(matrix, pos.getElement(i, [])), n = mul(matrix, nor.getElement(i, []), 0), len = Math.hypot(...n) || 1;
        let color = base.slice(0, 3).map(toSrgb);
        if (image) {
          const [u, v] = uv.getElement(i, []);
          const x = Math.min(image.width-1, Math.max(0, Math.floor((u - Math.floor(u)) * image.width)));
          const y = Math.min(image.height-1, Math.max(0, Math.floor((v - Math.floor(v)) * image.height)));
          color = [0,1,2].map(k => image.data[(y*image.width+x)*4+k]);
        }
        const row = [...p.map(a => Math.round(a*1000)), ...n.map(a => Math.round(a/len*127)), ...color.map(c => c >> 1 << 1)];
        const key = row.join();
        if (!vertices.has(key)) { vertices.set(key, points.length); points.push(row); }
        remap.push(vertices.get(key));
      }
      for (let i = 0; i < order.length; i += 3) {
        const f = [remap[order[i]], remap[order[i+1]], remap[order[i+2]]];
        if (new Set(f).size === 3) faces.push(f);
      }
    }
  }
  const lo = [0,1,2].map(k => points.reduce((m, p) => Math.min(m, p[k]), 1e9)), hi = [0,1,2].map(k => points.reduce((m, p) => Math.max(m, p[k]), -1e9));
  const scale = Math.max(1, ...lo.map(Math.abs), ...hi.map(Math.abs)) / 32767;
  const n = points.length, size = n * 12 + faces.length * 6, buffer = Buffer.alloc(size + size % 2);
  points.forEach((p, i) => {
    for (let k = 0; k < 3; k++) { buffer.writeInt16LE(Math.round(p[k]/scale), i*6+k*2); buffer.writeInt8(p[k+3], n*6+i*3+k); buffer.writeUInt8(p[k+6], n*9+i*3+k); }
  });
  faces.flat().forEach((v, i) => buffer.writeUInt16LE(v, n*12+i*2));
  index[name] = [offset, n, faces.length, +(scale/1000).toPrecision(6), ...lo.map(v => v/1000), ...hi.map(v => v/1000)];
  chunks.push(buffer); offset += buffer.length; triangles += faces.length;
}
for (const [pack, names] of Object.entries(wanted)) for (const name of names.split(' ')) await convert(name, path.join(packs, pack, name + '.glb'));
for (const name of furnitureWanted.split(' ')) await convert(name.replaceAll('_', '-').toLowerCase(), path.join(furniture, name + '.gltf'));
const data = Buffer.concat(chunks).toString('base64');
fs.writeFileSync(output, '// Generated by tools/build-models.mjs. CC0 models by Kay Lousberg and Kenney; see licenses/credits.txt.\nwindow.lughatiModels={index:' + JSON.stringify(index) + ',data:"' + data + '"};\n');
console.log(Object.keys(index).length, 'models', triangles, 'triangles', (fs.statSync(output).size/1024|0) + 'KB');
for (const [k, v] of Object.entries(index)) console.log(k, 't' + v[2], v.slice(4).map(a => +a.toFixed(1)).join(' '));
