// Self-check: run each example in the simulator and, where marked `real`,
// in real Node.js; console output order must match.  Run: node test.js
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert');
const { simulate, MAX_STEPS } = require('./engine.js');
const EX = require('./examples.js');

const prelude = 'const blockFor = (ms) => { const e = Date.now() + ms; while (Date.now() < e); };\n';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'el-'));
let fail = 0;

for (const [tab, list] of Object.entries(EX)) {
  list.forEach((ex, i) => {
    const r = simulate(ex.code, tab === 'node' ? 'node' : 'browser');
    const last = r.trace[r.trace.length - 1];
    const sim = last ? last.console.map((c) => c.text) : [];
    let status = r.error ? 'ERROR ' + r.error : `ok (${r.trace.length} шагов)`;
    if (!r.error && ex.real) {
      const file = path.join(tmp, `ex${i}.js`);
      fs.writeFileSync(file, prelude + ex.code);
      const real = execFileSync(process.execPath, [file], { encoding: 'utf8' }).trim().split('\n');
      try { assert.deepStrictEqual(sim, real); status += ', совпадает с Node'; }
      catch (e) { status = `MISMATCH\n   sim:  ${sim.join(' | ')}\n   node: ${real.join(' | ')}`; }
    }
    if (/ERROR|MISMATCH/.test(status)) fail++;
    console.log(`[${tab}] ${ex.title}: ${status}\n   → ${sim.join(' | ')}${last ? '\n   last: ' + last.msg.slice(0, 90) : ''}`);
  });
}
// starvation must stop at the step cap, not hang
assert.ok(simulate(EX.node[6].code, 'node').trace.length > MAX_STEPS);
console.log(fail ? `\n${fail} FAILED` : '\nall good');
process.exit(fail ? 1 : 0);
