// The domain API the app talks to. Components call these, never a Store directly.
import type { Store } from '../store.ts';
import { makeCtx, type RepoOptions } from './context.ts';
import { classesRepo } from './classes.ts';
import { stacksRepo } from './stacks.ts';
import { screensRepo } from './screens.ts';
import { widgetsRepo } from './widgets.ts';
import { trashRepo } from './trash.ts';
import { classListsRepo } from './classLists.ts';
import { settingsRepo } from './settings.ts';
import { templatesRepo } from './templates.ts';
import { eventsRepo } from './events.ts';
import { filesRepo } from './files.ts';
import { savedWidgetsRepo } from './savedWidgets.ts';
import { attendanceRepo } from './attendance.ts';
import { studentLogRepo } from './studentLog.ts';
import { rewardsRepo } from './rewards.ts';
import { plansRepo } from './plans.ts';
import { lessonsRepo } from './lessons.ts';
import { routinesRepo } from './routines.ts';

export function createRepo(store: Store, opts: RepoOptions = {}) {
  const ctx = makeCtx(store, opts);
  return {
    store,
    now: ctx.now,
    newId: ctx.newId,
    classes: classesRepo(ctx),
    stacks: stacksRepo(ctx),
    screens: screensRepo(ctx),
    widgets: widgetsRepo(ctx),
    trash: trashRepo(ctx),
    classLists: classListsRepo(ctx),
    settings: settingsRepo(ctx),
    templates: templatesRepo(ctx),
    events: eventsRepo(ctx),
    files: filesRepo(ctx),
    savedWidgets: savedWidgetsRepo(ctx),
    attendance: attendanceRepo(ctx),
    log: studentLogRepo(ctx),
    rewards: rewardsRepo(ctx),
    plans: plansRepo(ctx),
    lessons: lessonsRepo(ctx),
    routines: routinesRepo(ctx),
  };
}

export type Repo = ReturnType<typeof createRepo>;
export type { RepoOptions } from './context.ts';
export { CLASS_COLOURS } from './classes.ts';
export { findFreeSpot, BOARD } from './placement.ts';
export type { AddWidgetInput } from './widgets.ts';
export { SETTINGS_ID } from './settings.ts';
export { kindOf, type FileKind } from './files.ts';
export { mondayOf } from './plans.ts';
export type { Mark } from './attendance.ts';
