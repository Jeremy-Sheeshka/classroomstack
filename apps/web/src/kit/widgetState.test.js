// useWidgetState: local changes save; echoes of our own saves coming back from storage must not undo
// newer taps; real outside changes (the settings panel, another tab) still come in.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { reactive, nextTick, effectScope } from 'vue';

const saved = [];
let pendingIds = new Set();
const waiting = {};
vi.mock('../data/widgetData.js', () => ({
  saveWidgetDataSoon: (widget, patch) => { saved.push(JSON.parse(JSON.stringify(patch))); waiting[widget.id] = { ...(waiting[widget.id] || {}), ...patch }; },
  isPending: (id) => pendingIds.has(id),
  pendingPatch: (id) => (pendingIds.has(id) ? waiting[id] : undefined),
}));
const { useWidgetState } = await import('./widgetState.js');

function setup(data) {
  const props = reactive({ widget: { id: 'w1', data } });
  let s;
  effectScope().run(() => { s = useWidgetState(props, { n: 0, label: '' }); });
  return { props, s };
}
const tick = async () => { await nextTick(); await nextTick(); };

beforeEach(() => { saved.length = 0; pendingIds = new Set(); for (const k of Object.keys(waiting)) delete waiting[k]; });

describe('useWidgetState', () => {
  it('starts from saved data and saves local changes', async () => {
    const { s } = setup({ n: 3 });
    expect(s.n).toBe(3);
    s.n = 4;
    await tick();
    expect(saved.at(-1)).toEqual({ n: 4 }); // only what changed
  });

  it('keeps a change made elsewhere while its own, different change waits to be saved (a lost update)', async () => {
    const { props, s } = setup({ n: 0, label: '' });
    s.n = 1; await tick(); // typing: waiting to be saved
    pendingIds.add('w1');
    props.widget = { id: 'w1', data: { n: 0, label: 'From settings' } }; // the settings panel saved first
    await tick();
    expect(s.label).toBe('From settings'); // the other key comes in
    expect(s.n).toBe(1); // the waiting change stays
    s.n = 2; await tick();
    expect(saved.at(-1)).toEqual({ n: 2 }); // and the save doesn't carry the old label back
  });

  it('ignores a late echo of an earlier save (fast taps are never lost)', async () => {
    const { props, s } = setup({ n: 0 });
    s.n = 1; await tick();
    s.n = 2; await tick();
    props.widget = { id: 'w1', data: { n: 1, label: '' } }; // storage catches up with the first save
    await tick();
    expect(s.n).toBe(2);
    s.n = s.n + 1; await tick();
    expect(s.n).toBe(3);
  });

  it('ignores a late echo that holds only the keys saved so far (a new widget: storage has just those)', async () => {
    const { props, s } = setup({});
    s.n = 1; await tick();
    s.n = 2; await tick();
    props.widget = { id: 'w1', data: { n: 1 } }; // the first save's echo, after the second save
    await tick();
    expect(s.n).toBe(2); // (the thermometer lost key presses this way, 2026-10-27)
  });

  it('still saves a change back to the value a late echo carried', async () => {
    const { props, s } = setup({});
    s.n = 1; await tick();
    s.n = 2; await tick();
    props.widget = { id: 'w1', data: { n: 1 } }; // late: storage has 2 by now
    await tick();
    saved.length = 0;
    s.n = 1; await tick();
    expect(saved.at(-1)).toEqual({ n: 1 });
  });

  it("never brings back a late echo's other keys when a local change is written over it (a team that goes again keeps its turn)", async () => {
    const props = reactive({ widget: { id: 'w1', data: { lines: 0, turn: 0 } } });
    let s;
    effectScope().run(() => { s = useWidgetState(props, { lines: 0, turn: 0 }); });
    s.lines = 1; s.turn = 1; await tick();
    s.lines = 2; s.turn = 0; await tick();
    s.lines = 3; s.turn = 1; await tick(); // saved: no longer waiting
    props.widget.data = { lines: 2, turn: 0 }; // the second save lands late: an echo
    await tick();
    expect(s.turn).toBe(1);
    // a box closed, so the same team goes again: only lines changes, and the save writes its patch over
    // that late copy (as saveWidgetDataSoon does), leaving its old turn beside the new lines
    s.lines = 4; await tick();
    for (const k of Object.keys(waiting)) delete waiting[k];
    waiting.w1 = { lines: 4 };
    pendingIds.add('w1');
    props.widget.data = { ...props.widget.data, lines: 4 };
    await tick();
    expect(s.turn).toBe(1);
    expect(s.lines).toBe(4);
  });

  it('takes real outside changes, but not while a newer local change is waiting', async () => {
    const { props, s } = setup({ n: 0 });
    props.widget = { id: 'w1', data: { n: 7, label: 'From settings' } };
    await tick();
    expect(s.n).toBe(7);
    expect(s.label).toBe('From settings');
    s.n = 8; await tick();
    pendingIds.add('w1');
    props.widget = { id: 'w1', data: { n: 99, label: 'From settings' } };
    await tick();
    expect(s.n).toBe(8);
  });
});

// K06: a widget can change the shape of what it saves. It says which version it saves now and how to
// bring each older version up; what's saved carries its version (_v), so each step runs once.
describe('useWidgetState: versions and migrations', () => {
  const defaults = { files: [], source: '', fileId: null };
  // the Music tool's: one song (fileId) became a list of songs
  const migrate = { 2: (d) => (d.fileId && !(d.files && d.files.length) ? { ...d, files: [d.fileId], source: 'files', fileId: null } : d) };
  const mount = (data, id = 'w1', opts = { version: 2, migrate }, defs = defaults) => {
    const props = reactive({ widget: { id, data } });
    let s;
    effectScope().run(() => { s = useWidgetState(props, defs, opts); });
    return { props, s };
  };

  it('brings data saved by an older version up to date, and saves it with its version', async () => {
    const { s } = mount({ fileId: 'f1', loop: true });
    expect(s.files).toEqual(['f1']);
    expect(s.source).toBe('files');
    expect(s.fileId).toBe(null);
    await tick();
    expect(saved).toEqual([{ files: ['f1'], source: 'files', fileId: null, _v: 2 }]);
  });

  it('leaves data that needs nothing alone: no save, with or without a version mark', async () => {
    mount({ files: ['a'], source: 'files', fileId: null }, 'w1');
    mount({ files: [], source: '', fileId: null, _v: 2 }, 'w2');
    mount({}, 'w3');
    mount(undefined, 'w4');
    await tick();
    expect(saved).toEqual([]);
  });

  it('runs the steps from the saved version, in order, and none twice', () => {
    const steps = [];
    const m = { 2: (d) => { steps.push(2); return { ...d, label: (d.label || '') + 'b' }; }, 3: (d) => { steps.push(3); return { ...d, label: d.label + 'c' }; } };
    const opts = { version: 3, migrate: m };
    expect(mount({ label: 'a' }, 'w1', opts, { label: '' }).s.label).toBe('abc');
    expect(steps).toEqual([2, 3]);
    steps.length = 0;
    expect(mount({ label: 'abc', _v: 3 }, 'w2', opts, { label: '' }).s.label).toBe('abc');
    expect(mount({ label: 'ab', _v: 2 }, 'w3', opts, { label: '' }).s.label).toBe('abc');
    expect(steps).toEqual([3]);
  });

  it('keeps data from a newer version as it is', () => {
    const { s } = mount({ files: ['x'], source: 'files', fileId: 'old', _v: 5 });
    expect(s.fileId).toBe('old'); // no step runs backwards, and none runs again
  });

  it('brings older data that arrives later (an undo, another computer) up to date too', async () => {
    const { props, s } = mount({ files: [], source: '', fileId: null, _v: 2 });
    props.widget = { id: 'w1', data: { fileId: 'f9' } };
    await tick();
    expect(s.files).toEqual(['f9']);
    expect(s.source).toBe('files');
  });
});
