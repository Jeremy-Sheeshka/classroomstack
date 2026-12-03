<script setup>
import { ref, computed, watch, watchEffect, nextTick, onMounted, onUnmounted, defineAsyncComponent } from 'vue';
import AppRail from './components/AppRail.vue';
import BrandToggle from './components/BrandToggle.vue';
import AppSubNav from './components/AppSubNav.vue';
import BoardView from './components/BoardView.vue';
// The editor loads when a stack opens, so the home screen comes up with less to download.
const StackView = defineAsyncComponent(() => import('./components/StackView.vue'));
const TemplatesView = defineAsyncComponent(() => import('./components/TemplatesView.vue'));
const LibraryView = defineAsyncComponent(() => import('./components/LibraryView.vue'));
const FilePicker = defineAsyncComponent(() => import('./components/FilePicker.vue'));
const ClassView = defineAsyncComponent(() => import('./components/ClassView.vue'));
const SettingsView = defineAsyncComponent(() => import('./components/SettingsView.vue'));
import ToastHost from './components/ToastHost.vue';
import ClassListEditor from './components/ClassListEditor.vue';
const ShortcutsDialog = defineAsyncComponent(() => import('./components/ShortcutsDialog.vue'));
import { account, accountUi, sync, openAccount, api } from './data/account.js';
const AccountDialog = defineAsyncComponent(() => import('./components/AccountDialog.vue'));
const SyncDecision = defineAsyncComponent(() => import('./components/SyncDecision.vue'));
const SharePreview = defineAsyncComponent(() => import('./components/SharePreview.vue'));
const QuickFind = defineAsyncComponent(() => import('./components/QuickFind.vue'));
const RecentlyDeleted = defineAsyncComponent(() => import('./components/RecentlyDeleted.vue'));
// Routines' timers, messages and music, and the number-key quick timer: loaded once there's something to show.
const RoutineLayer = defineAsyncComponent(() => import('./components/RoutineLayer.vue'));
import { TOOL_BY_TYPE } from '@classroomstack/catalog';
import { repo, history } from './data/repo.js';
import { lastScreen, resolveTeachingScreen, showOnScreen } from './data/place.js';
import { useWorkspaceHistory } from './data/workspaceHistory.js';
import { flushPendingSaves, whenSaved } from './data/widgetData.js';
import { act, toast, reportError, setBackupAction } from './data/status.js';
import { useLive } from './data/live.js';
import { ui } from './data/ui.js';
import { downloadBackup } from './data/backups.js';
import { openClassListEditor } from './kit/classList.js';
import { chosenClass, chosenTab } from './data/classroom.js';
import { t, tx } from './kit/i18n.js';
import { localPayload } from './templates.js';
import { presenter, isProjector, projectorParams, onPresenterMessage } from './data/presenter.js';
import { overlays, startQuickTimer, stopQuickTimer } from './data/overlays.js';

setBackupAction(downloadBackup); // the out-of-space message offers a backup

const view = ref('stacks');
const activeStackId = ref(null);
const category = ref('all');
const tcTab = ref('templates');
const presenting = ref(false);
const navState = ref(0); // 0 = full, 1 = sub-nav hidden, 2 = rail hidden
const stackStats = ref({ screens: 0, widgets: 0, types: {} });
const stackViewRef = ref(null);
const stackFocus = ref(null); // where to land when a stack opens from Quick find
let focusCount = 0;
const navigation = useWorkspaceHistory(restoreWorkspace, !isProjector);
const { current: historyPage, libraryVisit } = navigation;

const classesLive = useLive(() => repo.classes.list(), ['classes']);
const stacksLive = useLive(() => repo.stacks.list(), ['stacks']);
const templatesLive = useLive(() => repo.templates.list(), ['templates']);
const placeContext = computed(() => historyPage.value.view === 'materials' ? historyPage.value : lastScreen.value);
const placesLive = useLive(async () => {
  const target = placeContext.value;
  return { visit: target?.index ?? null, place: await resolveTeachingScreen(target) };
}, ['stacks', 'screens'], placeContext);
// A different visit can point to a different lesson even when its files are already on screen.
const lastPlace = computed(() => {
  const result = placesLive.value.value;
  return result?.visit === (placeContext.value?.index ?? null) ? result.place : undefined;
});
const routinesLive = useLive(() => repo.routines.list(), ['routines']);
const hasRoutines = computed(() => (routinesLive.value.value || []).length > 0);
// Students whose birthday is today (month and day in their profile): a note on the board.
const birthdaysLive = useLive(async () => {
  const d = new Date(), md = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return (await repo.classLists.list()).flatMap((l) => l.students.filter((s) => !s.hidden && s.birthday === md).map((s) => s.name));
}, ['classLists']);
watch(() => birthdaysLive.value.value, (names) => { overlays.birthdays = names || []; });
const countsLive = useLive(async () => {
  const m = {};
  for (const s of await repo.store.list('screens')) m[s.stackId] = (m[s.stackId] || 0) + 1;
  return m;
}, ['screens']);
const classes = computed(() => classesLive.value.value || []);
const stacks = computed(() => stacksLive.value.value || []);

// The page's title says where you are (a tab, the history, a screen reader), and moving to another view
// takes the keyboard's focus to its heading, so nobody is left behind in the rail. "Skip to the page" is
// the first stop for the keyboard.
const VIEW_TITLE = { stacks: 'nav.stacks', templates: 'nav.templates', materials: 'nav.library', class: 'nav.myClass', settings: 'nav.settings' };
watchEffect(() => {
  const stack = view.value === 'stack' && stacks.value.find((x) => x.id === activeStackId.value);
  const name = stack ? stack.title : VIEW_TITLE[view.value] ? t(VIEW_TITLE[view.value]) : '';
  document.title = name ? `${name} · Classroom Stack` : 'Classroom Stack';
});
watch(() => view.value, () => nextTick(() => {
  const heading = document.querySelector('.app > main h2');
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}));
function toPage() {
  const page = document.querySelector('.app > main');
  if (page) { page.tabIndex = -1; page.focus(); }
}
const templates = computed(() => templatesLive.value.value || []);
const screenCounts = computed(() => countsLive.value.value || {});

const activeStack = computed(() => stacks.value.find((d) => d.id === activeStackId.value) || null);
const classTitle = (id) => classes.value.find((c) => c.id === id)?.title || '';

// ---- actions (each one saves through the repo; failures show a toast)
const setStackNotes = (notes) => activeStackId.value && act(null, () => repo.stacks.update(activeStackId.value, { notes }));
const createClass = (title) => act(t('undo.addClass'), () => repo.classes.create({ title }));
const renameClass = (cls, title) => act(t('undo.renameClass'), () => repo.classes.update(cls.id, { title }));
const renameStack = (s, title) => act(t('undo.renameStack'), () => repo.stacks.update(s.id, { title }));
const setClassNotes = (cls, notes) => act(t('undo.classNotes'), () => repo.classes.update(cls.id, { notes: notes || '' }));
const moveStackToClass = (stackId, classId) => act(t('undo.moveStack'), () => repo.stacks.update(stackId, { classId: classId || null }));
const setStackUnit = (s, unit) => act(t('undo.setUnit'), () => repo.stacks.update(s.id, { unit: unit || null }));
async function renameUnit(cls, oldUnit, newUnit) {
  const cid = cls ? cls.id : null;
  const targets = stacks.value.filter((d) => (d.classId || null) === cid && (d.unit || '') === oldUnit);
  await act(t('undo.renameUnit'), async () => { for (const d of targets) await repo.stacks.update(d.id, { unit: newUnit }); });
}
function setUnitNotes(cls, unit, notes) {
  const next = { ...(cls.unitNotes || {}) };
  if (notes && notes.trim()) next[unit] = notes.trim(); else delete next[unit];
  return act(t('undo.unitNotes'), () => repo.classes.update(cls.id, { unitNotes: next }));
}
async function createStack(classId) {
  const from = historyPage.value;
  const r = await act(t('undo.newStack'), () => repo.stacks.create({
    classId: classId || null, title: t('home.untitled'), firstScreenTitle: t('stack.screenNumber', { n: 1 }),
  }));
  if (r && historyPage.value === from) openStack(r.stack.id);
}
// Opening a stack folds away the side panel so the board gets the room; leaving brings it back.
let autoCollapsed = false;
function openStack(id, focus = null) {
  const current = historyPage.value;
  const screenId = focus?.screenId ?? (current.view === 'stack' && current.stackId === id ? current.screenId : null);
  navigation.visit({ view: 'stack', stackId: id, screenId });
  stackFocus.value = focus ? { ...focus, n: ++focusCount } : null;
  activeStackId.value = id;
  view.value = 'stack';
  if (navState.value === 0) { navState.value = 1; autoCollapsed = true; }
  if (!isProjector) act(null, () => repo.stacks.markOpened(id));
}
function leaveStack() {
  if (autoCollapsed && navState.value === 1) navState.value = 0;
  autoCollapsed = false;
  fitPanels();
}
function openStackAfterTemplate(id) { openStack(id); }
async function useTemplate(tpl) {
  const from = historyPage.value;
  const stack = await act(t('undo.useTemplate', { name: tx(tpl.name) }), () => repo.templates.apply(localPayload(tpl), { classId: classes.value[0] ? classes.value[0].id : null }));
  if (stack && historyPage.value === from) openStack(stack.id);
}
function presentStack(id, focus = null) { openStack(id, focus); present(); }
async function showLibraryFile(file) {
  const from = historyPage.value;
  if (from.view !== 'materials') return;
  const target = lastPlace.value === undefined ? await resolveTeachingScreen(from) : lastPlace.value;
  if (historyPage.value !== from) return;
  const place = await showOnScreen(file, target);
  if (place && historyPage.value === from) {
    libraryVisit.value.browse.fileId = file.id;
    if (from.stackId !== place.stack.id || from.screenId !== place.screen.id) {
      navigation.replace({ view: 'materials', stackId: place.stack.id, screenId: place.screen.id });
    }
    openStack(place.stack.id, { screenId: place.screen.id });
  }
}

// Routines open stacks and move through screens by themselves (data/routines.js does the timing).
// A stack a routine opens is presented in the page (full screen needs a tap); the toast offers a way back.
async function routineOpen(stackId, screenId, routineTitle) {
  const stack = stacks.value.find((s) => s.id === stackId);
  if (!stack) return;
  const back = view.value === 'stack' ? activeStackId.value : null;
  if (!(view.value === 'stack' && activeStackId.value === stackId && !screenId)) openStack(stackId, screenId ? { screenId } : null);
  presenting.value = true;
  toast(t('routines.opened', { routine: routineTitle, stack: stack.title }), { actionLabel: t('routines.goBack'), action: () => { exitPresent(); if (back) openStack(back); else showHome(); } });
}
function routineNextScreen() { if (view.value === 'stack' && stackViewRef.value) stackViewRef.value.nextScreen(); }
watch(hasRoutines, (on) => {
  if (on && !isProjector) import('./data/routines.js').then((m) => m.setRoutineHandlers({ open: routineOpen, nextScreen: routineNextScreen }));
}, { immediate: true });

// ---- Quick find results
async function runFind(it, { fromLink = false } = {}) {
  ui.find = false;
  const inStack = view.value === 'stack' && stackViewRef.value;
  switch (it.kind) {
    case 'tool': {
      if (inStack) return stackViewRef.value.addTool(it.type);
      const from = historyPage.value;
      const def = TOOL_BY_TYPE[it.type];
      const made = await act(t('undo.newStackWith', { title: it.title }), async () => {
        const r = await repo.stacks.create({ classId: null, title: it.title });
        await repo.widgets.add({ stackId: r.stack.id, screenId: r.screen.id, type: it.type, w: def.w, h: def.h });
        return r;
      });
      if (made && historyPage.value === from) {
        // A "Try it" link already opened this browser entry. Back should reach its referring page.
        if (fromLink) navigation.replace({ view: 'stack', stackId: made.stack.id, screenId: made.screen.id });
        openStack(made.stack.id);
      }
      return;
    }
    case 'stack': case 'recent': return openStack(it.stackId);
    case 'screen': case 'widget': return openStack(it.stackId, { screenId: it.screenId, widgetId: it.widgetId || null });
    case 'template': {
      const tpl = it.template || templates.value.find((x) => x.id === it.templateId);
      if (tpl) await useTemplate(tpl);
      return;
    }
    case 'class': return openClassListEditor(it.classId, it.title);
    case 'file': return inStack ? stackViewRef.value.addFile(it) : undefined;
    case 'action': return runAction(it.action);
  }
}
async function runAction(id) {
  if (id === 'present') return present();
  if (id === 'add-screen') return stackViewRef.value && stackViewRef.value.addScreen();
  if (id === 'undo') return history.undo();
  if (id === 'new-stack') return createStack(null);
  if (id === 'new-class') { showHome(); return createClass(); }
  if (id === 'home') return showHome();
  if (id === 'backup') return downloadBackup();
  if (id === 'deleted') { ui.deleted = true; return; }
  if (id === 'shortcuts') { ui.shortcuts = true; return; }
  return nav(id); // templates, settings
}

function nav(id) {
  if (id === 'shortcuts') { ui.shortcuts = true; return; }
  leaveStack();
  if (id === 'templates' || id === 'customize') { tcTab.value = id === 'customize' ? 'customize' : 'templates'; id = 'templates'; }
  if (id === 'progress') { chosenTab.value = 'progress'; id = 'class'; } // Progress now lives in My class
  if (id.startsWith('class:')) { chosenTab.value = id.slice(6); id = 'class'; }
  view.value = id;
  recordSection();
}
function showHome() { nav('stacks'); exitPresent(); }
function recordSection() {
  if (view.value === 'class') navigation.visit({ view: 'class', tab: chosenTab.value, classId: chosenClass.value });
  else if (view.value === 'templates') navigation.visit({ view: 'templates', tab: tcTab.value, category: category.value });
  else if (view.value === 'materials') {
    if (historyPage.value.view !== 'materials') {
      const stackId = lastScreen.value?.stackId ?? lastPlace.value?.stack.id ?? null;
      const screenId = lastScreen.value?.screenId ?? lastPlace.value?.screen.id ?? null;
      navigation.visit({ view: 'materials', stackId, screenId });
    }
  } else if (view.value !== 'stack') navigation.visit({ view: view.value });
}
watch([chosenClass, chosenTab, category, tcTab], () => {
  if (historyPage.value.view === view.value && ['class', 'templates'].includes(view.value)) recordSection();
});
watch(lastScreen, (screen) => {
  const page = historyPage.value;
  if (page.view === 'stack' && page.stackId === screen?.stackId && page.screenId !== screen.screenId) {
    navigation.replace({ view: 'stack', stackId: screen.stackId, screenId: screen.screenId });
  }
});

async function restoreWorkspace(page) {
  exitPresent();
  ui.find = ui.deleted = ui.shortcuts = false;
  if (ui.picker) { const picker = ui.picker; ui.picker = null; picker.resolve(null); }
  if (page.view === 'stack') {
    await whenSaved();
    const result = await Promise.all([repo.stacks.get(page.stackId), repo.screens.list(page.stackId)])
      .catch((error) => { reportError(error); return null; });
    if (historyPage.value !== page) return; // another Back, Forward or click won the race
    const [stack, screens] = result || [];
    if (stack && !stack.trashedAt && screens.length) {
      const screen = screens.find((s) => s.id === page.screenId) || screens[0];
      openStack(stack.id, { screenId: screen.id });
    } else {
      navigation.replace({ view: 'stacks' });
      showHome();
      if (result) toast(t('home.unavailable'));
    }
    return;
  }
  flushPendingSaves();
  leaveStack();
  if (page.view === 'templates') { tcTab.value = page.tab; category.value = page.category; }
  if (page.view === 'class') { chosenTab.value = page.tab; chosenClass.value = page.classId; }
  view.value = page.view;
}
function toggleSidebar() { autoCollapsed = false; foldedFrom = null; navState.value = (navState.value + 1) % 3; }

// A narrow window (a small laptop at 150%, a page zoomed in, a tablet) folds the panels away by itself so
// the page keeps its room: the side panel below 1000px, the rail too below 700px. Widening brings back what
// was there, unless the teacher has chosen with the logo button since.
let foldedFrom = null; // the panels before a narrow window folded them, or null
function fitPanels() {
  const w = window.innerWidth;
  const least = w < 700 ? 2 : w < 1000 ? 1 : 0;
  if (navState.value < least) { if (foldedFrom === null) foldedFrom = navState.value; navState.value = least; }
  else if (foldedFrom !== null && navState.value > least) {
    navState.value = Math.max(least, foldedFrom);
    if (navState.value === foldedFrom) foldedFrom = null;
  }
}

// ---- presenting: real fullscreen when the browser allows it
async function present() {
  presenting.value = true;
  try { if (!document.fullscreenElement) await document.documentElement.requestFullscreen(); } catch { /* not allowed: stay in-page */ }
}
async function exitPresent() {
  if (isProjector) return; // a projector window always shows the board
  presenting.value = false;
  try { if (document.fullscreenElement) await document.exitFullscreen(); } catch { /* ignore */ }
}
function onFullscreenChange() { if (!document.fullscreenElement && presenting.value && !isProjector) presenting.value = false; }

const railActive = computed(() => (view.value === 'stack' ? 'stacks' : view.value === 'templates' && tcTab.value === 'customize' ? 'customize' : view.value));
const appClass = computed(() => ({
  presenting: presenting.value,
  'subnav-hidden': !presenting.value && navState.value === 1,
  'sidebar-hidden': !presenting.value && navState.value === 2,
}));

// Stacks in teaching order (class, then unit, then order) for previous/next while presenting.
const stackSequence = computed(() => [...stacks.value].sort((a, b) => {
  const fa = a.classId || '', fb = b.classId || '';
  if (fa !== fb) return fa.localeCompare(fb);
  const ua = a.unit || '', ub = b.unit || '';
  if (ua !== ub) return ua.localeCompare(ub);
  return (a.order || 0) - (b.order || 0);
}).map((d) => d.id));
const navContext = computed(() => {
  const i = stackSequence.value.indexOf(activeStackId.value);
  return { prev: i > 0 ? stackSequence.value[i - 1] : null, next: i >= 0 && i < stackSequence.value.length - 1 ? stackSequence.value[i + 1] : null };
});

function onKey(e) {
  if (e.key === 'Escape' && presenting.value) { exitPresent(); return; }
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'k') {
    e.preventDefault(); // browsers use Ctrl+K for their own search box
    if (!presenting.value) ui.find = !ui.find;
    return;
  }
  const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
  if (!typing && e.key === '/' && !presenting.value) { e.preventDefault(); ui.find = true; return; }
  // While presenting, 1–9 start a timer of that many minutes over the board, and 0 stops it.
  if (presenting.value && !typing && /^[0-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey && !e.defaultPrevented && !(e.target.closest && e.target.closest('.widget, [role="dialog"]'))) {
    e.preventDefault();
    if (e.key === '0') stopQuickTimer(); else startQuickTimer(Number(e.key));
    return;
  }
  if (!typing && e.key === '?') { ui.shortcuts = !ui.shortcuts; return; }
  if (typing || !(e.ctrlKey || e.metaKey)) return;
  const k = e.key.toLowerCase();
  if (k === 'z' && !e.shiftKey) { e.preventDefault(); history.undo(); }
  else if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); history.redo(); }
}
// A projector window (presenter view) shows the board and follows the window that opened it.
let offPresenter = () => {};
if (isProjector) {
  const p = projectorParams();
  presenting.value = true;
  openStack(p.stackId, p.screenId ? { screenId: p.screenId } : null);
  offPresenter = onPresenterMessage((m) => {
    if (m.type === 'screen') openStack(m.stackId, { screenId: m.screenId });
    else if (m.type === 'blank') presenter.blank = !!m.on;
    else if (m.type === 'shade') presenter.shade = m.at;
    else if (m.type === 'spot') presenter.spot = m.at;
    else if (m.type === 'close') window.close();
  });
}
// A password reset link (?reset=…) opens its form; a new server asks its owner to set it up.
const resetToken = new URLSearchParams(location.search).get('reset');
// ?signin=<token>: an emailed sign-in link (asks first); ?signin alone: the site's Sign in button.
const signinParam = new URLSearchParams(location.search).get('signin');
// A shared stack (?share=…): preview it, and add a copy to my stacks. No account needed.
ui.shareId = new URLSearchParams(location.search).get('share') || null;
function closeShare() { ui.shareId = null; if (location.search.includes('share=')) window.history.replaceState(window.history.state, '', location.pathname); }
// A team invitation (?team=…): join once signed in (the sign-in form opens if needed).
const teamToken = new URLSearchParams(location.search).get('team');
if (teamToken) {
  window.history.replaceState(window.history.state, '', location.pathname);
  try { sessionStorage.setItem('classroomstack.team', teamToken); } catch { /* private window */ }
}
watch(() => account.status, async (st) => {
  let token = null;
  try { token = sessionStorage.getItem('classroomstack.team'); } catch { /* private window */ }
  if (!token) return;
  if (st === 'signed-out' && !accountUi.open) openAccount('signin');
  if (st !== 'signed-in') return;
  try { sessionStorage.removeItem('classroomstack.team'); } catch { /* private window */ }
  try { const team = await api('POST', '/teams/join', { token }); toast(t('teams.joined', { team: team.name }), { kind: 'success' }); }
  catch (e) { toast(e && e.message ? e.message : t('account.offline'), { kind: 'error' }); }
}, { immediate: true });
if (resetToken) openAccount('reset', resetToken);
// Back from Google with a problem (?google=cancelled|expired|failed|not-allowed): say so, and offer sign-in again.
const googleProblem = new URLSearchParams(location.search).get('google');
if (googleProblem) {
  window.history.replaceState(window.history.state, '', location.pathname);
  const key = { cancelled: 'cancelled', expired: 'expired', 'not-allowed': 'notAllowed', off: 'off' }[googleProblem] || 'failed';
  toast(t('account.google.' + key), key === 'cancelled' ? {} : { kind: 'error' });
  if (key !== 'cancelled' && key !== 'off') openAccount('signin');
}
// ?add=<tool>: the site's "Try it" links. A new stack with that tool on it, like choosing it in Find.
const addParam = new URLSearchParams(location.search).get('add');
if (addParam) {
  window.history.replaceState(window.history.state, '', location.pathname);
  const def = TOOL_BY_TYPE[addParam];
  if (def?.status === 'stable' && !isProjector) {
    onMounted(() => runFind({ kind: 'tool', type: addParam, title: tx(def.name) }, { fromLink: true }));
  }
}
if (signinParam) openAccount('useLink', signinParam);
else if (signinParam === '') {
  window.history.replaceState(window.history.state, '', location.pathname);
  const stop = watch(() => account.status, (st) => {
    if (st === 'checking') return;
    if (st === 'signed-out' && !accountUi.open) openAccount('signin');
    stop();
  }, { immediate: true });
}
watch(() => account.status, (st) => { if (st === 'setup' && !accountUi.open && !isProjector) openAccount('setup'); }, { immediate: true });
onMounted(() => {
  window.addEventListener('keydown', onKey);
  fitPanels();
  window.addEventListener('resize', fitPanels);
  document.addEventListener('fullscreenchange', onFullscreenChange);
  // things deleted more than 30 days ago are removed for good
  repo.trash.purgeOlderThan(30).catch((e) => console.error('[classroomstack] purge', e));
});
onUnmounted(() => { window.removeEventListener('resize', fitPanels); window.removeEventListener('keydown', onKey); document.removeEventListener('fullscreenchange', onFullscreenChange); offPresenter(); });
</script>

<template>
  <div class="app" :class="appClass">
    <a v-if="!presenting" class="skip-link" href="#" @click.prevent="toPage">{{ t('nav.skip') }}</a>
    <BrandToggle v-if="!presenting" :state="navState" @toggle="toggleSidebar" />
    <AppRail :active="railActive" @nav="nav" />
    <AppSubNav
      :view="view === 'stack' ? 'stacks' : view" :stacks="stacks" :classes="classes" :templates="templates"
      :active-stack="activeStack" :stack-stats="stackStats" :class-title="classTitle" :active-stack-id="activeStackId" :category="category"
      @select-stack="openStack" @show-file="showLibraryFile" @new-stack="createStack" @new-class="createClass" @rename-class="renameClass" @rename-stack="renameStack"
      @move-stack="moveStackToClass" @set-notes="setStackNotes" @category="(c) => (category = c)" @nav="nav" />
    <BoardView v-if="view === 'stacks'" :loaded="!stacksLive.loading.value" :stacks="stacks" :classes="classes" :screen-counts="screenCounts" :last-place="lastPlace" @use-template="useTemplate" @present="presentStack"
      @open="openStack" @new="createStack" @new-class="createClass()" @move-stack="moveStackToClass" @set-unit="setStackUnit"
      @set-notes="setClassNotes" @unit-notes="setUnitNotes" @rename-class="renameClass" @rename-stack="renameStack" @rename-unit="renameUnit" @nav="nav" />
    <TemplatesView v-else-if="view === 'templates'" :templates="templates" :classes="classes" :category="category" :tab="tcTab"
      @open="openStackAfterTemplate" @category="(c) => (category = c)" @tab="(t) => (tcTab = t)" />
    <StackView v-else-if="view === 'stack' && activeStackId" ref="stackViewRef" :key="activeStackId" :stack-id="activeStackId" :presenting="presenting"
      :prev-id="navContext.prev" :next-id="navContext.next" :focus="stackFocus"
      :projector="isProjector" @back="showHome" @present="present" @exit-present="exitPresent" @navigate="openStack" @stats="(s) => (stackStats = s)" />
    <LibraryView v-else-if="view === 'materials'" :key="libraryVisit.index" :browse="libraryVisit.browse" :destination="lastPlace" @show-file="showLibraryFile" />
    <ClassView v-else-if="view === 'class'" @open-stack="openStack" />
    <SettingsView v-else-if="view === 'settings'" />
    <ClassListEditor />
    <div v-if="isProjector && presenter.blank" class="blackout" aria-hidden="true"></div>
    <ShortcutsDialog v-if="ui.shortcuts" @close="ui.shortcuts = false" />
    <QuickFind v-if="ui.find" :in-stack="view === 'stack' && !!activeStackId" @close="ui.find = false" @run="runFind" />
    <RecentlyDeleted v-if="ui.deleted" @close="ui.deleted = false" />
    <FilePicker v-if="ui.picker" />
    <AccountDialog v-if="accountUi.open" />
    <SyncDecision v-if="sync.decision && !accountUi.open" />
    <SharePreview v-if="ui.shareId" :key="ui.shareId" :share-id="ui.shareId" @close="closeShare" @open="(id) => { closeShare(); openStack(id); }" />
    <RoutineLayer v-if="hasRoutines || overlays.quick || overlays.music || overlays.birthdays.length" :presenting="presenting" :projector="isProjector" :rail-hidden="navState === 2" @open-routines="nav('class:routines')" />
    <ToastHost />
  </div>
</template>
