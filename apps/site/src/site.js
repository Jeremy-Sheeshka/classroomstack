import { CLASSROOM_TOOLS, CLASSROOM_GROUPS, TOOL_CATEGORIES } from '@classroomstack/catalog';
import { icon } from '../../web/src/icons.js';

/** Where the app lives. The public browser app can be used without an account. */
export const APP = 'https://app.classroomstack.com/';
export const SIGN_IN = APP + '?signin';
/** The two ways into the app, with the same words wherever the site offers them: the tools, for someone new,
 *  is the main button; a teacher's own lessons are at the top right. */
export const OPEN_TOOLS = { href: APP, label: 'Open classroom tools' };
export const OPEN_STACKS = { href: APP + '?workspace', label: 'Open my stacks' };
/** Where schools and questions go (owner action O16: hello@ still to be set up; until then, GitHub Issues). */
export const CONTACT = 'https://github.com/Jeremy-Sheeshka/classroomstack/issues';
export const CONTACT_LABEL = 'GitHub Issues';

export const SOURCE = 'https://github.com/Jeremy-Sheeshka/classroomstack';
/** Set only when the linked public installation actually offers accounts. */
export const HOSTED_ACCOUNTS = typeof process !== 'undefined' && process.env.HOSTED_ACCOUNTS === 'on';

export const tools = CLASSROOM_TOOLS;
export const categories = TOOL_CATEGORIES.filter(c => tools.some(t => t.category === c.id))
  .map(c => ({ ...c, tools: tools.filter(t => t.category === c.id) }));
export const toolIcon = (t, size = 40) => icon(t.icon, size);
/** The icon the app's Library gives a kind of file, such as 'PDF'. */
export const fileIcon = (name, size = 40) => icon(name, size);
export const toolPicture = t => `/tools/${t.type}.webp`;
/** Tools that work beside other tools (the lock, a background): they open on a new stack, not on their own. */
const ON_STACK = new Set(CLASSROOM_GROUPS.filter((g) => g.onStack).flatMap((g) => g.types));
export const opensOnStack = (t) => ON_STACK.has(t.type);
/** Opens one tool on its own, full screen, without touching the teacher's saved stacks (or on a new stack). */
export const openTool = (t) => (opensOnStack(t) ? `${APP}?add=${t.type}` : `${APP}?solo=${t.type}`);
/** The dozen the home page shows; the Tools page has every one. */
export const FEATURED = ['timer', 'name-picker', 'participation', 'grow-tree', 'math-champion', 'number-grid', 'letter-grid', 'problem-generator', 'teaching-clock', 'money', 'xylophone', 'canada-map']
  .map((type) => tools.find((t) => t.type === type));
