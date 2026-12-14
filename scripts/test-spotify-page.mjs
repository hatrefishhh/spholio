import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const source = readFileSync(new URL('../sites/spholio-connect/status.js', import.meta.url), 'utf8');
for (const status of ['success', 'cancelled', 'invalid', 'failed', 'already-linked', '', '__proto__', '<script>alert(1)</script>']) {
  const nodes = { title: { textContent: 'default' }, message: { textContent: 'default' } };
  let cleaned = false;
  vm.runInNewContext(source, { URLSearchParams, location: { search: `?status=${encodeURIComponent(status)}`, pathname: '/spholio-connect/' },
    document: { getElementById: id => nodes[id] }, history: { replaceState: (_state, _title, path) => { cleaned = path === '/spholio-connect/'; } } });
  assert.equal(cleaned, true);
  if (['success', 'cancelled', 'invalid', 'failed', 'already-linked'].includes(status)) assert.notEqual(nodes.title.textContent, 'default');
  else assert.equal(nodes.title.textContent, 'default');
  if (status === 'success') assert.match(nodes.title.textContent, /連接成功/);
}
console.log('PASS: all return-page states, unknown input, query cleanup');
