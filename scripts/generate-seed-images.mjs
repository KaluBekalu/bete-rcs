// Generates illustrated placeholder photos for seed listings into public/seed/.
// Flat, cohesive SVG scenes (facade / living room / bedroom / compound house)
// in a few palettes so demo data looks intentional without fake stock photos.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'seed');
mkdirSync(outDir, { recursive: true });

const palettes = [
  { sky: '#dbe7dd', wall: '#e8e0d0', accent: '#0e7a4a', deep: '#1f2a24', soft: '#c9d8cc', warm: '#d9a441' },
  { sky: '#e3e0d5', wall: '#ddd3c2', accent: '#b3562e', deep: '#2b2620', soft: '#cfc4ae', warm: '#e0b25a' },
  { sky: '#d8e2e8', wall: '#e6ddcd', accent: '#2e6474', deep: '#22292d', soft: '#c2d2da', warm: '#d9a441' },
  { sky: '#e7e2d8', wall: '#e0d3bd', accent: '#6d5aa8', deep: '#28242f', soft: '#d4cdbf', warm: '#cf9a3d' },
];

const W = 800, H = 600;
const wrap = (p, inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">
<rect width="${W}" height="${H}" fill="${p.sky}"/>
${inner}
</svg>`;

// Apartment block facade
function facade(p) {
  let windows = '';
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 4; c++) {
      const lit = (r * 4 + c) % 3 === 0;
      windows += `<rect x="${180 + c * 115}" y="${130 + r * 82}" width="70" height="52" rx="6" fill="${lit ? p.warm : p.deep}" opacity="${lit ? 0.85 : 0.55}"/>`;
    }
  return wrap(p, `
<circle cx="660" cy="100" r="46" fill="${p.warm}" opacity="0.6"/>
<rect x="140" y="90" width="520" height="470" rx="14" fill="${p.wall}"/>
<rect x="140" y="90" width="520" height="26" rx="13" fill="${p.accent}" opacity="0.9"/>
${windows}
<rect x="0" y="540" width="${W}" height="60" fill="${p.soft}"/>
<rect x="360" y="470" width="90" height="90" rx="8" fill="${p.accent}"/>
<circle cx="105" cy="520" r="52" fill="${p.accent}" opacity="0.35"/>
<rect x="98" y="520" width="14" height="60" fill="${p.deep}" opacity="0.5"/>`);
}

// Living room
function living(p) {
  return wrap(p, `
<rect x="0" y="380" width="${W}" height="220" fill="${p.wall}"/>
<rect x="90" y="90" width="240" height="220" rx="10" fill="${p.soft}" stroke="${p.deep}" stroke-opacity="0.3" stroke-width="8"/>
<line x1="210" y1="90" x2="210" y2="310" stroke="${p.deep}" stroke-opacity="0.3" stroke-width="8"/>
<line x1="90" y1="200" x2="330" y2="200" stroke="${p.deep}" stroke-opacity="0.3" stroke-width="8"/>
<rect x="420" y="270" width="300" height="130" rx="24" fill="${p.accent}"/>
<rect x="400" y="250" width="60" height="150" rx="20" fill="${p.accent}" opacity="0.8"/>
<rect x="700" y="250" width="60" height="150" rx="20" fill="${p.accent}" opacity="0.8"/>
<rect x="440" y="290" width="120" height="50" rx="14" fill="#ffffff" opacity="0.35"/>
<ellipse cx="560" cy="470" rx="230" ry="36" fill="${p.warm}" opacity="0.45"/>
<rect x="150" y="360" width="16" height="90" fill="${p.deep}" opacity="0.6"/>
<circle cx="158" cy="330" r="52" fill="${p.accent}" opacity="0.55"/>
<circle cx="128" cy="352" r="34" fill="${p.accent}" opacity="0.45"/>
<rect x="120" y="445" width="76" height="46" rx="8" fill="${p.warm}"/>`);
}

// Bedroom
function bedroom(p) {
  return wrap(p, `
<rect x="0" y="360" width="${W}" height="240" fill="${p.wall}"/>
<rect x="480" y="100" width="200" height="180" rx="10" fill="${p.soft}" stroke="${p.deep}" stroke-opacity="0.3" stroke-width="8"/>
<line x1="580" y1="100" x2="580" y2="280" stroke="${p.deep}" stroke-opacity="0.3" stroke-width="8"/>
<rect x="120" y="250" width="26" height="180" rx="8" fill="${p.deep}" opacity="0.7"/>
<rect x="120" y="250" width="380" height="60" rx="14" fill="${p.deep}" opacity="0.7"/>
<rect x="130" y="300" width="370" height="110" rx="12" fill="${p.accent}"/>
<rect x="150" y="280" width="130" height="52" rx="16" fill="#ffffff" opacity="0.75"/>
<rect x="130" y="410" width="370" height="40" rx="10" fill="${p.deep}" opacity="0.5"/>
<rect x="560" y="360" width="90" height="80" rx="8" fill="${p.warm}" opacity="0.8"/>
<rect x="585" y="310" width="14" height="50" fill="${p.deep}" opacity="0.5"/>
<circle cx="592" cy="300" r="26" fill="${p.warm}"/>`);
}

// Compound house with fence and tree
function compound(p) {
  return wrap(p, `
<rect x="0" y="470" width="${W}" height="130" fill="${p.soft}"/>
<rect x="160" y="230" width="380" height="240" rx="10" fill="${p.wall}"/>
<polygon points="140,240 350,120 560,240" fill="${p.accent}"/>
<rect x="230" y="310" width="80" height="70" rx="6" fill="${p.deep}" opacity="0.55"/>
<rect x="400" y="300" width="90" height="170" rx="6" fill="${p.accent}"/>
<circle cx="475" cy="390" r="7" fill="${p.warm}"/>
<circle cx="660" cy="330" r="80" fill="${p.accent}" opacity="0.45"/>
<circle cx="620" cy="380" r="56" fill="${p.accent}" opacity="0.35"/>
<rect x="648" y="380" width="20" height="100" fill="${p.deep}" opacity="0.5"/>
${Array.from({ length: 16 }, (_, i) => `<rect x="${20 + i * 50}" y="440" width="14" height="60" rx="4" fill="${p.deep}" opacity="0.35"/>`).join('')}
<rect x="0" y="432" width="${W}" height="14" rx="7" fill="${p.deep}" opacity="0.35"/>`);
}

const templates = { facade, living, bedroom, compound };
let count = 0;
for (const [name, fn] of Object.entries(templates)) {
  palettes.forEach((p, i) => {
    writeFileSync(join(outDir, `${name}-${i}.svg`), fn(p));
    count++;
  });
}
console.log(`wrote ${count} seed images to public/seed/`);
