// One music player for the whole app. The Music tool and routines play through it, so only one thing
// plays at a time. It plays built-in music (made in the browser: calm, focus, upbeat) or the teacher's
// own songs from the Library, one after another (a playlist), and fades in and out. Loaded on demand.
//
// Sources are strings, so a routine step or a widget can keep them:
//   builtin:calm | builtin:focus | builtin:upbeat
//   file:<fileId>
//   files:<fileId>,<fileId>,...   (a playlist; plays in order, then from the top)
import { reactive } from 'vue';
import { audioContext } from '../kit/audio.js';
import { startBuiltIn } from '../kit/music/engine.js';
import { STYLE_IDS } from '../kit/music/generate.js';
import { repo } from './repo.js';
import { fileBytes } from './library.js';
import { t } from '../kit/i18n.js';
import { overlays } from './overlays.js';

const VOLUME_KEY = 'cs.music.volume';
function readVolume() {
  try { const v = Number(localStorage.getItem(VOLUME_KEY)); return Number.isFinite(v) && v > 0 && v <= 1 ? v : 0.6; } catch { return 0.6; }
}

/**
 * What's playing. owner: who started it ('routine' or a widget's id), so a routine only stops its own
 * music and a Music tool shows its own state. blocked: the browser wants a tap before sound can start.
 */
export const music = reactive({ playing: false, source: '', title: '', key: null, owner: null, until: null, blocked: false, problem: '', volume: readVolume() });

export const BUILT_IN = STYLE_IDS.map((id) => ({ source: 'builtin:' + id, id }));
export const builtInTitle = (id) => t('music.builtin.' + id);

let session = null; // { setVolume(v), stop(fadeSeconds) }
let endTimer = null;
let token = 0;

const idsOf = (source) => (source.startsWith('files:') ? source.slice(6) : source.slice(5)).split(',').map((x) => x.trim()).filter(Boolean);
const nameOf = (f) => (f ? f.name.replace(/\.[^.]+$/, '') : '');

/** A title for a source: "Calm (built in)", a song's name, or "First song + 3 more". */
export async function titleOf(source) {
  if (!source) return '';
  if (source.startsWith('builtin:')) return builtInTitle(source.slice(8));
  const ids = idsOf(source);
  const first = nameOf(await repo.files.get(ids[0]));
  return ids.length > 1 ? t('music.playlistTitle', { first, n: ids.length - 1 }) : first;
}

function mark() {
  const el = document.documentElement;
  if (music.playing) el.dataset.music = music.source; else delete el.dataset.music; // for tests, like data-save-state
  overlays.music = music.playing || music.blocked || !!music.problem;
}

/** The browser blocks sound until the page has had a tap or a key press; play on the next one. */
function waitForTap(resume) {
  music.blocked = true;
  const go = () => { window.removeEventListener('pointerdown', go, true); window.removeEventListener('keydown', go, true); music.blocked = false; resume(); };
  window.addEventListener('pointerdown', go, true);
  window.addEventListener('keydown', go, true);
}

function builtInSession(style, fadeIn) {
  const ac = audioContext();
  if (!ac) throw new Error(t('music.noAudio'));
  const out = ac.createGain();
  out.gain.setValueAtTime(0.0001, ac.currentTime);
  out.gain.exponentialRampToValueAtTime(Math.max(0.0002, music.volume), ac.currentTime + Math.max(0.05, fadeIn));
  out.connect(ac.destination);
  const engine = startBuiltIn(style, { ac, out });
  setTimeout(() => { if (ac.state !== 'running' && engine) waitForTap(() => ac.resume()); }, 400);
  return {
    setVolume(v) { out.gain.setTargetAtTime(Math.max(0.0002, v), ac.currentTime, 0.1); },
    stop(fade) {
      engine.stop();
      const now = ac.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(Math.max(0.0002, out.gain.value), now);
      out.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.05, fade));
      setTimeout(() => out.disconnect(), (Math.max(0.05, fade) + 1.8) * 1000); // notes already scheduled fade with it
    },
  };
}

/** Fade an <audio> element's volume to a level over some seconds. */
function fadeTo(audio, level, seconds, done) {
  clearInterval(audio._fade);
  const from = audio.volume, start = performance.now(), ms = Math.max(1, seconds * 1000);
  audio._fade = setInterval(() => {
    const k = Math.min(1, (performance.now() - start) / ms);
    audio.volume = Math.max(0, Math.min(1, from + (level - from) * k));
    if (k >= 1) { clearInterval(audio._fade); if (done) done(); }
  }, 50);
}

async function filesSession(ids, fadeIn, mine, { loop = true, shuffle = false } = {}) {
  const docs = (await Promise.all(ids.map((id) => repo.files.get(id)))).filter((f) => f && !f.trashedAt);
  if (!docs.length) throw new Error(t('music.missing'));
  if (shuffle) for (let i = docs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [docs[i], docs[j]] = [docs[j], docs[i]]; }
  const audio = new Audio();
  audio.preload = 'auto';
  audio.volume = 0;
  let index = 0;
  let url = null;
  let stopped = false;
  async function load(i) {
    const f = docs[i];
    if (url) URL.revokeObjectURL(url);
    url = null;
    if (f.source === 'link') audio.src = f.url;
    else {
      const bytes = await fileBytes(f); // a linked folder that needs reconnecting throws ReconnectNeeded
      url = URL.createObjectURL(new Blob([bytes], { type: f.mime }));
      audio.src = url;
    }
  }
  async function play() {
    try { await audio.play(); } catch (e) { if (e && e.name === 'NotAllowedError' && !stopped) waitForTap(() => audio.play().catch(() => {})); else throw e; }
  }
  audio.addEventListener('ended', async () => {
    if (stopped) return;
    if (!loop && index === docs.length - 1) { if (mine === token) stopMusic({ fade: 0.2 }); return; }
    index = (index + 1) % docs.length;
    try { await load(index); await play(); } catch { /* a song that won't play: the rest of the list is skipped quietly */ }
  });
  await load(0);
  if (mine !== token) { if (url) URL.revokeObjectURL(url); return { setVolume() {}, stop() {} }; }
  await play();
  fadeTo(audio, music.volume, fadeIn);
  return {
    setVolume(v) { fadeTo(audio, v, 0.2); },
    stop(fade) {
      stopped = true;
      fadeTo(audio, 0, fade, () => { audio.pause(); audio.removeAttribute('src'); audio.load(); if (url) URL.revokeObjectURL(url); });
    },
  };
}

function stopSession(fade) {
  clearTimeout(endTimer);
  endTimer = null;
  if (session) { try { session.stop(fade); } catch { /* already gone */ } }
  session = null;
}

/**
 * Play a source. until: a time (ms) to fade out by. Resolves to true when it started, false when
 * something newer took over or it couldn't play (music.problem says why, in the teacher's words).
 */
export async function playMusic(source, { key = null, owner = null, until = null, fadeIn = 1.5, loop = true, shuffle = false } = {}) {
  const mine = ++token;
  stopSession(0.4);
  music.problem = '';
  music.blocked = false;
  let s;
  try {
    if (source.startsWith('builtin:')) s = builtInSession(source.slice(8), fadeIn);
    else if (source.startsWith('file:') || source.startsWith('files:')) s = await filesSession(idsOf(source), fadeIn, mine, { loop, shuffle });
    else throw new Error(t('music.missing'));
  } catch (e) {
    if (mine === token) {
      music.problem = e && e.name === 'ReconnectNeeded' ? t('music.reconnect') : (e && e.message) || t('music.missing');
      Object.assign(music, { playing: false, source: '', key: null, owner: null, until: null, title: '' });
      mark();
    }
    return false;
  }
  if (mine !== token) { s.stop(0.2); return false; }
  session = s;
  Object.assign(music, { playing: true, source, key, owner, until, title: '' });
  mark();
  titleOf(source).then((title) => { if (mine === token) music.title = title; });
  if (until) endTimer = setTimeout(() => { if (mine === token) stopMusic({ fade: 3 }); }, Math.max(0, until - Date.now() - 3000));
  return true;
}

/** Stop whatever is playing, fading out over `fade` seconds. */
export function stopMusic({ fade = 2 } = {}) {
  token++;
  stopSession(fade);
  Object.assign(music, { playing: false, source: '', key: null, owner: null, until: null, title: '', blocked: false });
  mark();
}

/** Hide a problem message (a missing song, say). */
export function clearMusicProblem() {
  music.problem = '';
  mark();
}

export function setMusicVolume(v) {
  music.volume = Math.max(0.05, Math.min(1, Number(v) || 0.6));
  if (session) session.setVolume(music.volume);
  try { localStorage.setItem(VOLUME_KEY, String(music.volume)); } catch { /* private window */ }
}
