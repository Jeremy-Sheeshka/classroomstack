// Widget state that saves itself. Give it the keys (with defaults) your widget keeps in its data;
// edit the returned reactive object and it is saved shortly after. Changes made elsewhere (the
// settings panel, undo, another tab) flow back in. A save writes only the keys this widget changed,
// so a change made elsewhere to other keys in the meantime is kept (it isn't overwritten by an old copy).
//   const s = useWidgetState(props, { minutes: 5, sound: 'chime' });
// When a widget changes the shape of what it saves, it says which version it saves now, and how to bring
// each older one up: migrate[n] takes the data as version n-1 saved it and returns it as version n. Saved
// data carries its version (_v); data with none counts as version 1, so a step must leave data that's
// already in the new shape as it is. What a step changes is saved straight away, with the version.
//   useWidgetState(props, { files: [], source: '' }, { version: 2, migrate: { 2: (d) => ({ ...d, files: … }) } })
import { plain } from '@classroomstack/core'; // a JSON copy: works on Vue's reactive proxies
import { reactive, watch, toRaw } from 'vue';
import { saveWidgetDataSoon, isPending, pendingPatch } from '../data/widgetData.js';
import { conform } from './conform.js';

function pick(src, keys) {
  const o = {};
  if (src) for (const k of keys) if (src[k] !== undefined) o[k] = src[k];
  return o;
}

export function useWidgetState(props, defaults, { wait = 120, version = 1, migrate = {} } = {}) {
  const upgrade = (d) => {
    if (!d || typeof d !== 'object') return d;
    let out = d;
    for (let v = (Number(d._v) || 1) + 1; v <= version; v++) if (migrate[v]) out = migrate[v](plain(out)) || out;
    return out;
  };
  // Saved values of the wrong kind (old versions, damaged imports) fall back to the defaults.
  const saved = props.widget && props.widget.data;
  const loaded = upgrade(saved);
  const initial = { ...plain(defaults), ...plain(conform(defaults, loaded)) };
  const state = reactive(initial);
  // What storage holds for each key, as far as this widget knows: a save sends only the keys that differ.
  let stored = plain(initial);
  let applying = false;
  // What we've recently sent to storage, key by key (as JSON). A save's echo can arrive after newer local
  // changes; it must not roll them back (fast taps on a counter, or key presses, would get lost). Storage
  // holds only the keys a widget has saved, so an echo is matched on the keys it has.
  const sent = [];
  const isEcho = (incoming) => sent.some((snap) => Object.keys(incoming).every((k) => snap[k] === JSON.stringify(incoming[k])));
  // The data as it was last seen here: only keys that change in it from one look to the next are news.
  // A save writes its patch into widget.data straight away (data/widgetData.js), on top of whatever copy
  // the board last merged in, and that can be a late echo; its other keys didn't change, so they can't
  // come in as an outside change (Dots and boxes lost a team's second go this way, under load).
  let seen = plain(conform(defaults, loaded) || {});

  // What a migration changed is saved now, with the version, so it runs once.
  if (props.widget && loaded !== saved) {
    const before = conform(defaults, saved);
    const after = conform(defaults, loaded);
    const patch = {};
    for (const k of Object.keys(after)) if (JSON.stringify(after[k]) !== JSON.stringify(before[k])) patch[k] = after[k];
    if (Object.keys(patch).length) saveWidgetDataSoon(props.widget, { ...plain(patch), _v: version }, wait);
  }

  watch(() => props.widget && props.widget.data, (d) => {
    if (!d) return;
    const incoming = conform(defaults, upgrade(d));
    const before = seen;
    seen = plain(incoming);
    if (JSON.stringify(incoming) === JSON.stringify(pick(toRaw(state), Object.keys(incoming)))) { stored = { ...stored, ...plain(incoming) }; return; }
    // An echo of one of our own earlier saves: storage has our newer ones by now, or soon will, so what we
    // think it holds stays as it is (or a change back to the echoed value would never be saved).
    if (isEcho(incoming)) return;
    const changed = Object.keys(incoming).filter((k) => JSON.stringify(incoming[k]) !== JSON.stringify(before[k]));
    stored = { ...stored, ...pick(plain(incoming), changed) };
    // A local change waiting to be saved keeps its keys; anything changed elsewhere comes in.
    const waiting = props.widget && isPending(props.widget.id) ? Object.keys(pendingPatch(props.widget.id) || {}) : [];
    const now = toRaw(state);
    const apply = {};
    for (const k of changed) if (!waiting.includes(k) && JSON.stringify(incoming[k]) !== JSON.stringify(now[k])) apply[k] = incoming[k];
    if (!Object.keys(apply).length) return;
    applying = true;
    Object.assign(state, plain(apply));
    Promise.resolve().then(() => { applying = false; });
  }, { deep: true });

  watch(state, () => {
    if (applying || !props.widget) return;
    const snapshot = plain(toRaw(state));
    const patch = {};
    for (const k of Object.keys(snapshot)) if (JSON.stringify(snapshot[k]) !== JSON.stringify(stored[k])) patch[k] = snapshot[k];
    if (!Object.keys(patch).length) return;
    stored = { ...stored, ...patch };
    sent.push(Object.fromEntries(Object.entries(snapshot).map(([k, v]) => [k, JSON.stringify(v)])));
    if (sent.length > 32) sent.shift();
    saveWidgetDataSoon(props.widget, patch, wait);
  }, { deep: true });

  return state;
}
