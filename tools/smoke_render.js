/* Render smoke test: loads app.js in a vm with a fake DOM and renders every
   view (Start, every session × every week, Progress). Catches runtime errors
   in render code that `node --check` cannot see. Run: node tools/smoke_render.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const store = {};
const localStorage = {
  getItem: k => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: k => { delete store[k]; }
};
function fakeCtx() {
  return new Proxy({}, { get: (t, p) => (p in t ? t[p] : () => ({ addColorStop() {} })), set: (t, p, v) => { t[p] = v; return true; } });
}
function fakeEl() {
  return {
    _children: [], style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {}, contains() { return false; } },
    addEventListener() {}, appendChild() {}, append() {}, prepend() {}, replaceChildren() {}, remove() {},
    querySelector() { return fakeEl(); }, querySelectorAll() { return []; },
    setAttribute() {}, removeChild() {}, click() {}, focus() {}, scrollIntoView() {},
    getContext() { return fakeCtx(); }, getBoundingClientRect() { return { width: 300, height: 150 }; },
    width: 300, height: 150, clientWidth: 300,
    set innerHTML(v) {}, get innerHTML() { return ''; }, textContent: '', value: ''
  };
}
const document = {
  getElementById: () => fakeEl(), createElement: () => fakeEl(), querySelector: () => fakeEl(),
  querySelectorAll: () => [], addEventListener: () => {}, body: fakeEl()
};
const window = { addEventListener() {}, scrollTo() {}, devicePixelRatio: 1 };

const code = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const sandbox = { localStorage, document, window, console, setTimeout, clearTimeout, FileReader: function () {}, Blob: function () {}, URL: { createObjectURL() { return ''; }, revokeObjectURL() {} }, Date };
vm.createContext(sandbox);
vm.runInContext(code + '\nthis.__test = { render, PLAN, state, TOTAL_WEEKS };', sandbox);
const T = sandbox.__test;

let n = 0;
try {
  T.state.view = 'start'; T.render(); n++;
  for (const s of T.PLAN) {
    for (let w = 1; w <= T.TOTAL_WEEKS; w++) {
      T.state.view = 'session'; T.state.sessionId = s.id; T.state.week = w; T.render(); n++;
    }
  }
  T.state.view = 'progress'; T.render(); n++;
} catch (e) {
  console.error('✗ render failed after ' + n + ' views (view=' + T.state.view + ', session=' + T.state.sessionId + ', week=' + T.state.week + ')');
  console.error(e);
  process.exit(1);
}
console.log('✓ render OK: ' + n + ' views');
