import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const source = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = source.indexOf('const scoreRequestPending = useRef(false);');
const end = source.indexOf('// #22 FIX:', start);
assert.ok(start >= 0 && end > start);
const snippet = source.slice(start, end);

function fixture({ demo = false, ended = false, host = true, hidden = false, autoSync = true } = {}) {
  const listeners = new Map();
  const timers = [];
  let requests = 0;
  let finish;
  const dataRef = { current: { settings: { autoScoreSync: autoSync } } };
  const document = { hidden, addEventListener: (type, fn) => listeners.set(type, fn), removeEventListener() {} };
  const context = vm.createContext({ DEMO_MODE: demo, GAME_OVER: ended, joined: true, isHost: host, document,
    dataRef, useRef: current => ({ current }), useEffect: fn => fn(),
    setTimeout: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    setInterval: (fn, ms) => { timers.push({ fn, ms }); return timers.length; },
    clearTimeout() {}, clearInterval() {}, toast() {},
    window: { addEventListener: (type, fn) => listeners.set(type, fn), removeEventListener() {} },
    console: { error() {} }, AbortController,
    fetch: async (_url, options) => {
      requests++;
      assert.ok(options.signal instanceof AbortSignal);
      return new Promise(resolve => { finish = () => resolve({ ok: false, status: 503 }); });
    }
  });
  vm.runInContext(snippet + '\nvar runScoreSync=fetchScores;', context);
  return { timers, listeners, document, get requests() { return requests; }, run: (...args) => context.runScoreSync(...args),
    finish: () => finish?.() };
}

test('demo or finished game schedules no score requests', async () => {
  for (const flags of [{ demo: true }, { ended: true }]) {
    const f = fixture(flags);
    assert.equal(f.timers.length, 0);
    await f.run(false);
    assert.equal(f.requests, 0);
  }
});

test('only live host schedules automatic score sync and hidden/disabled sync does no network', async () => {
  const viewer = fixture({ host: false });
  assert.equal(viewer.timers.length, 0);
  await viewer.run(true);
  assert.equal(viewer.requests, 0);
  for (const f of [fixture({ hidden: true }), fixture({ autoSync: false })]) {
    await f.run(true);
    assert.equal(f.requests, 0);
  }
});

test('visibility recovery starts an eligible sync and concurrent score requests are suppressed', async () => {
  const f = fixture();
  assert.equal(f.timers[1].ms, 30000);
  const pending = f.run(true);
  assert.equal(f.requests, 1);
  await f.run(false);
  assert.equal(f.requests, 1);
  const timeout = f.timers.find(t => t.ms === 8000);
  assert.ok(timeout);
  f.finish();
  await pending;
  f.document.hidden = true;
  f.listeners.get('visibilitychange')();
  assert.equal(f.requests, 1);
  f.document.hidden = false;
  f.listeners.get('visibilitychange')();
  assert.equal(f.requests, 2);
  f.finish();
});

test('static packaging permits only the index and deployment metadata', () => {
  const config = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.equal(config.buildCommand, null);
  assert.equal(config.git.deploymentEnabled, false);
  const patterns = readFileSync(new URL('../.vercelignore', import.meta.url), 'utf8').trim().split(/\r?\n/);
  assert.deepEqual(patterns, ['/*', '!/index.html', '!/vercel.json', '!/.vercelignore']);
});

test('the legacy Netlify mirror skips Git-triggered builds', () => {
  const config = readFileSync(new URL('../netlify.toml', import.meta.url), 'utf8');
  assert.match(config, /^\s*ignore\s*=\s*"exit 0"\s*$/m);
});
