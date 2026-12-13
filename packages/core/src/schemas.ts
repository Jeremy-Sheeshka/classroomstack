// The Classroom Stack data model. Every document the app stores is validated by one of these
// schemas, in the browser and on the server, so both modes agree on what valid data is.
// Written with zod/mini: the same rules as classic zod at a fraction of the size (about 7 KB instead of
// about 60 KB of the app's first download), because every check is imported by name.
import { plain } from './json.ts';
import * as z from 'zod/mini';
import { en } from 'zod/locales';
import { ValidationError } from './errors.ts';

z.config(en()); // readable messages ("Too big: expected string to have <=120 characters")

// Small helpers, so each field reads like its rule.
const text = (max: number) => z.string().check(z.maxLength(max));
const trimmed = (max: number) => z.string().check(z.trim(), z.maxLength(max));
const range = (min: number, max: number) => z.number().check(z.gte(min), z.lte(max));
const whole = (min: number, max?: number) => z.int().check(z.gte(min), ...(max === undefined ? [] : [z.lte(max)]));
const list = <T extends z.core.SomeType>(item: T, max: number) => z.array(item).check(z.maxLength(max));
const or = <T extends z.core.SomeType>(schema: T, value: z.input<T>) => z._default(schema, value as never);
const orNull = <T extends z.core.SomeType>(schema: T) => z._default(z.nullable(schema), null);
const pattern = (re: RegExp, message?: string) => z.string().check(z.regex(re, message));

const id = z.string().check(z.minLength(1), z.maxLength(64));
const iso = z.iso.datetime({ offset: true });
const day = pattern(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD');

const meta = {
  id,
  createdAt: iso,
  updatedAt: iso,
  version: whole(0),
  trashedAt: orNull(iso),
};

const title = (max: number) => z.string().check(z.trim(), z.minLength(1), z.maxLength(max));
const hex = pattern(/^#[0-9a-fA-F]{6}$/);

export const BackgroundSchema = z.object({
  kind: z.enum(['none', 'colour', 'gradient', 'image', 'file']),
  value: text(4000),
});

// What the class can be noticed for (the behaviour log's quick buttons) and the periods of its day
// (the planner's rows). Empty lists mean "use the app's starter set".
export const BehaviourSchema = z.object({
  label: title(60),
  kind: z.enum(['positive', 'concern']),
  points: or(whole(-100, 100), 0),
  emoji: or(text(8), ''),
});
export const PeriodSchema = z.object({ label: title(40), start: or(text(5), ''), end: or(text(5), '') });

export const ClassSchema = z.object({
  ...meta,
  title: title(120),
  colour: hex,
  order: or(z.number(), 0),
  notes: or(text(20000), ''),
  unitNotes: or(z.record(z.string(), text(20000)), {}),
  behaviours: or(list(BehaviourSchema, 40), []),
  periods: or(list(PeriodSchema, 16), []),
  /**
   * Student information (class lists, attendance, behaviour logs) stays on this computer unless the
   * teacher turns this on for the class. Only then does it sync to their account.
   */
  syncStudents: or(z.boolean(), false),
});

/** Collections that hold student information, kept on the device unless their class syncs students. */
export const STUDENT_COLLECTIONS = ['classLists', 'attendance', 'logEntries'] as const;

export const StackSchema = z.object({
  ...meta,
  classId: orNull(id),
  title: title(160),
  unit: orNull(trimmed(120)),
  order: or(z.number(), 0),
  notes: or(text(20000), ''),
  pinned: or(z.boolean(), false),
  lastOpenedAt: orNull(iso),
  // Optional for older backups and local-only lessons. A stale ID after
  // deleting a screen falls back to the first screen when resuming.
  lastScreenId: z.optional(z.nullable(id)),
  // A teaching session is an ordinary stack. Losing the original never loses the lesson.
  lessonId: z.optional(z.nullable(id)),
  background: orNull(BackgroundSchema),
});

export const ScreenSchema = z.object({
  ...meta,
  stackId: id,
  title: title(120),
  order: or(z.number(), 0),
  background: orNull(BackgroundSchema),
  notes: or(text(20000), ''),
});

// Widget types are short slugs ("timer", "hundreds-chart"); position and size live at the top
// level and never inside `data`, so saving a widget's own state can't move it.
export const widgetType = pattern(/^[a-z][a-z0-9-]{1,47}$/, 'widget type must be a short lowercase slug');
const coord = range(-100000, 100000);
const size = range(40, 20000);

export const WidgetSchema = z.object({
  ...meta,
  stackId: id,
  screenId: z.nullable(id),
  type: widgetType,
  x: coord,
  y: coord,
  w: size,
  h: size,
  z: or(z.int(), 0),
  rotation: or(range(-360, 360), 0),
  locked: or(z.boolean(), false),
  title: orNull(text(120)),
  data: or(z.record(z.string(), z.unknown()), {}),
});

export const StudentSchema = z.object({
  id,
  name: title(80),
  group: orNull(text(40)),
  hidden: or(z.boolean(), false),
  // a profile: groups or labels ("Reading group B") and the teacher's own notes. Like the whole
  // class list, this is student information: it stays on the device unless the teacher chooses otherwise.
  tags: or(list(title(40), 20), []),
  notes: or(text(5000), ''),
  birthday: or(pattern(/^$|^\d{2}-\d{2}$/, 'birthday must be MM-DD'), ''), // month and day only, never the year
});

export const ClassListSchema = z.object({
  ...meta,
  classId: orNull(id),
  title: title(120),
  students: or(list(StudentSchema, 500), []),
});

export const FileSchema = z.object({
  ...meta,
  name: z.string().check(z.minLength(1), z.maxLength(255)),
  mime: or(text(255), 'application/octet-stream'),
  size: or(whole(0), 0),
  // stored: the bytes live in this app's storage; linked: inside a linked folder; link: a web address
  source: z.enum(['stored', 'linked', 'link']),
  blobKey: orNull(text(200)),
  rootId: orNull(id),
  path: orNull(text(2000)),
  folder: or(text(1000), '/'),
  url: orNull(text(4000)),
  tags: or(list(text(40), 50), []),
  favourite: or(z.boolean(), false),
  lastUsedAt: orNull(iso),
  modifiedAt: orNull(iso), // linked files: when the file itself last changed
});

export const LinkedRootSchema = z.object({
  ...meta,
  name: z.string().check(z.minLength(1), z.maxLength(255)),
  kind: z.enum(['fs-access', 'server']),
  lastIndexedAt: orNull(iso),
  entryCount: or(whole(0), 0),
});

export const EventSchema = z.object({
  ...meta,
  title: title(200),
  date: day,
  time: orNull(pattern(/^\d{2}:\d{2}$/)),
  classId: orNull(id),
  notes: or(text(5000), ''),
});

export const PrefsSchema = z.object({
  locale: or(z.enum(['en-CA', 'fr-CA']), 'en-CA'),
  sounds: or(z.boolean(), true),
  reducedMotion: or(z.enum(['system', 'on', 'off']), 'system'),
  timeFormat: or(z.enum(['12h', '24h']), '12h'),
  weekStart: or(z.union([z.literal(0), z.literal(1)]), 1),
  tips: or(z.boolean(), true),
  compactTools: or(z.boolean(), false),
  startInStacks: z.optional(z.boolean()),
  favourites: z.optional(list(pattern(/^[a-z0-9-]{1,40}$/), 8)),
  // the tools on the dock, in order (the teacher's own choice); null: the usual everyday ones
  dock: orNull(list(pattern(/^[a-z0-9-]{1,40}$/), 24)),
});

export const SettingsSchema = z.object({
  ...meta,
  palette: or(z.record(z.string(), text(64)), {}),
  prefs: z.prefault(PrefsSchema, {}),
  onboardingDone: or(z.boolean(), false),
  lastBackupAt: orNull(iso),
  backupSnoozedUntil: orNull(iso),
  // automatic daily backups into a folder the teacher chose (its handle lives in the browser)
  autoBackupFolder: orNull(text(255)),
  autoBackupDay: orNull(pattern(/^\d{4}-\d{2}-\d{2}$/)),
  // routines don't run through this day (Pause today, or a break like spring break)
  routinesPausedUntil: orNull(day),
  getReadyHidden: or(z.boolean(), false), // the home screen's setup checklist, put away
});

const TemplateWidgetSchema = z.object({
  type: widgetType,
  x: coord,
  y: coord,
  w: size,
  h: size,
  z: or(z.int(), 0),
  rotation: or(range(-360, 360), 0),
  locked: or(z.boolean(), false),
  title: orNull(text(120)),
  data: or(z.record(z.string(), z.unknown()), {}),
});

export const TemplatePayloadSchema = z.object({
  format: z.literal('classroomstack-template'),
  version: z.literal(1),
  stack: z.object({
    title: title(160),
    notes: or(text(20000), ''),
    background: orNull(BackgroundSchema),
  }),
  screens: list(z.object({
    title: title(120),
    background: orNull(BackgroundSchema),
    notes: or(text(20000), ''),
    widgets: or(list(TemplateWidgetSchema, 200), []),
  }), 100),
  // widgets that show on every screen of the stack
  stackWidgets: or(list(TemplateWidgetSchema, 50), []),
});

export const TemplateSchema = z.object({
  ...meta,
  name: title(120),
  description: or(text(2000), ''),
  category: or(text(40), 'other'),
  payload: TemplatePayloadSchema,
});

// A widget set up once (a checklist of routines, a quiz of questions) and kept by name, to add again
// on any screen. Only what the widget is, not where it was.
export const SavedWidgetSchema = z.object({
  ...meta,
  name: title(120),
  type: widgetType,
  w: size,
  h: size,
  title: orNull(text(120)),
  data: or(z.record(z.string(), z.unknown()), {}),
});

// Attendance: one record per class per day.
export const AttendanceSchema = z.object({
  ...meta,
  classId: id,
  date: day,
  marks: or(z.record(z.string(), z.enum(['present', 'late', 'absent', 'excused'])), {}),
  notes: or(z.record(z.string(), text(500)), {}),
});

// The student log: behaviour noticed (positive or a concern), rewards spent and point adjustments.
// A student's points are the sum of their entries' points.
export const LogEntrySchema = z.object({
  ...meta,
  classId: id,
  studentId: id,
  date: day,
  kind: z.enum(['positive', 'concern', 'reward', 'adjust']),
  label: or(trimmed(120), ''),
  note: or(text(2000), ''),
  points: or(whole(-100000, 100000), 0),
});

// The prize store: what points can buy.
export const RewardSchema = z.object({
  ...meta,
  classId: id,
  name: title(120),
  cost: whole(0, 100000),
  emoji: or(text(8), '🎁'),
  order: or(z.number(), 0),
});

// The planner: a week (by its Monday) of cells keyed "day:period", each with notes and links.
export const PlanCellSchema = z.object({
  text: or(text(4000), ''),
  stackId: orNull(id),
  lessonId: orNull(id),
});
export const PlanSchema = z.object({
  ...meta,
  classId: id,
  week: day,
  cells: or(z.record(z.string(), PlanCellSchema), {}),
});

// Lessons: a plan for one lesson, with materials from the Library and the stacks it uses.
export const LessonSchema = z.object({
  ...meta,
  classId: orNull(id),
  title: title(160),
  subject: or(trimmed(60), ''),
  date: orNull(day),
  objectives: or(text(5000), ''),
  steps: or(text(20000), ''),
  notes: or(text(20000), ''),
  materials: or(list(id, 50), []),
  stackIds: or(list(id, 20), []),
  isTemplate: or(z.boolean(), false),
});

// Routines: steps that run by themselves at set times on chosen weekdays (music, a timer, a message,
// the right stack). A routine starts at a clock time, at the start of one of its class's periods, or
// some minutes before or after a period's start or end; each step comes some minutes after that.
// Timers, messages and music last for their minutes, so what shows at any moment can be worked out
// from the clock alone (a reload or a projector window shows the same thing).
export const ROUTINE_ACTIONS = ['open', 'timer', 'music', 'stop-music', 'message', 'sound', 'next-screen'] as const;
export const RoutineStepSchema = z.object({
  at: or(range(0, 600), 0), // minutes after the routine starts
  action: z.enum(ROUTINE_ACTIONS),
  stackId: orNull(id), // open
  screenId: orNull(id), // open: a screen of that stack (null: the first)
  minutes: or(range(0, 240), 5), // timer, message, music: how long
  text: or(text(300), ''), // the timer's label, or the message
  sound: or(text(20), 'chime'), // sound, and the timer's end
  music: or(text(300), ''), // music: "builtin:calm", "file:<id>", or "files:<id>,<id>" (a playlist)
});
export const RoutineStartSchema = z.object({
  kind: z.enum(['time', 'period-start', 'period-end']),
  time: or(pattern(/^$|^\d{2}:\d{2}$/, 'time must be HH:MM'), ''), // 'time': 24-hour, from a time input
  period: or(whole(0, 15), 0), // which of the class's periods
  periodLabel: or(text(40), ''), // its name when chosen, to find it again if the periods are reordered
  offset: or(range(-120, 120), 0), // minutes after (or, negative, before) the period's start or end
});
export const RoutineSchema = z.object({
  ...meta,
  classId: id,
  title: title(120),
  on: or(z.boolean(), true),
  days: or(list(whole(0, 6), 7), [0, 1, 2, 3, 4]), // Monday is 0
  start: RoutineStartSchema,
  steps: or(list(RoutineStepSchema, 30), []),
  order: or(z.number(), 0),
});

export const COLLECTIONS = {
  classes: ClassSchema,
  stacks: StackSchema,
  screens: ScreenSchema,
  widgets: WidgetSchema,
  classLists: ClassListSchema,
  files: FileSchema,
  linkedRoots: LinkedRootSchema,
  events: EventSchema,
  settings: SettingsSchema,
  templates: TemplateSchema,
  savedWidgets: SavedWidgetSchema,
  attendance: AttendanceSchema,
  logEntries: LogEntrySchema,
  rewards: RewardSchema,
  plans: PlanSchema,
  lessons: LessonSchema,
  routines: RoutineSchema,
} as const;

export type CollectionName = keyof typeof COLLECTIONS;
export type ClassDoc = z.infer<typeof ClassSchema>;
export type StackDoc = z.infer<typeof StackSchema>;
export type ScreenDoc = z.infer<typeof ScreenSchema>;
export type WidgetDoc = z.infer<typeof WidgetSchema>;
export type Student = z.infer<typeof StudentSchema>;
export type ClassListDoc = z.infer<typeof ClassListSchema>;
export type FileDoc = z.infer<typeof FileSchema>;
export type LinkedRootDoc = z.infer<typeof LinkedRootSchema>;
export type EventDoc = z.infer<typeof EventSchema>;
export type SettingsDoc = z.infer<typeof SettingsSchema>;
export type TemplateDoc = z.infer<typeof TemplateSchema>;
export type TemplatePayload = z.infer<typeof TemplatePayloadSchema>;
export type SavedWidgetDoc = z.infer<typeof SavedWidgetSchema>;
export type AttendanceDoc = z.infer<typeof AttendanceSchema>;
export type LogEntryDoc = z.infer<typeof LogEntrySchema>;
export type RewardDoc = z.infer<typeof RewardSchema>;
export type PlanDoc = z.infer<typeof PlanSchema>;
export type PlanCell = z.infer<typeof PlanCellSchema>;
export type LessonDoc = z.infer<typeof LessonSchema>;
export type RoutineDoc = z.infer<typeof RoutineSchema>;
export type RoutineStep = z.infer<typeof RoutineStepSchema>;
export type RoutineStart = z.infer<typeof RoutineStartSchema>;
export type RoutineAction = (typeof ROUTINE_ACTIONS)[number];
export type Behaviour = z.infer<typeof BehaviourSchema>;
export type Period = z.infer<typeof PeriodSchema>;
export type Background = z.infer<typeof BackgroundSchema>;

export interface DocByCollection {
  classes: ClassDoc;
  stacks: StackDoc;
  screens: ScreenDoc;
  widgets: WidgetDoc;
  classLists: ClassListDoc;
  files: FileDoc;
  linkedRoots: LinkedRootDoc;
  events: EventDoc;
  settings: SettingsDoc;
  templates: TemplateDoc;
  savedWidgets: SavedWidgetDoc;
  attendance: AttendanceDoc;
  logEntries: LogEntryDoc;
  rewards: RewardDoc;
  plans: PlanDoc;
  lessons: LessonDoc;
  routines: RoutineDoc;
}

export function isCollection(name: string): name is CollectionName {
  return Object.prototype.hasOwnProperty.call(COLLECTIONS, name);
}

/** Validate a document for a collection; throws ValidationError listing the bad fields. */
export function parseDoc<C extends CollectionName>(coll: C, doc: unknown): DocByCollection[C] {
  const schema = COLLECTIONS[coll];
  const r = schema.safeParse(plain(doc)); // every write passes here, so stored data is always plain
  if (!r.success) {
    throw new ValidationError(
      `invalid ${coll} document`,
      r.error.issues.map((i) => `${i.path.join('.') || '(root)'}: ${i.message}`),
    );
  }
  return r.data as DocByCollection[C];
}
