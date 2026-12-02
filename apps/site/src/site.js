import { TOOLS, TOOL_CATEGORIES } from '@classroomstack/catalog';
import { icon } from '../../web/src/icons.js';

/** Where the app lives. The public browser app can be used without an account. */
export const APP = 'https://app.classroomstack.com/';
export const SIGN_IN = APP + '?signin';
/** Where schools and questions go (owner action O16: hello@ still to be set up; until then, GitHub Issues). */
export const CONTACT = 'https://github.com/Jeremy-Sheeshka/classroomstack/issues';
export const CONTACT_LABEL = 'GitHub Issues';

export const SOURCE = 'https://github.com/Jeremy-Sheeshka/classroomstack';
/** Set only when the linked public installation actually offers accounts. */
export const HOSTED_ACCOUNTS = typeof process !== 'undefined' && process.env.HOSTED_ACCOUNTS === 'on';

const listed = TOOLS.filter((t) => t.status === 'stable' && t.launch !== false && t.category !== 'activity');
export const tools = listed.filter((t) => t.needs !== 'server');
export const serverTools = listed.filter((t) => t.needs === 'server');
export const serverWhere = "a school server or <a href='/self-host/#classroom-network'>a laptop on the classroom network</a>";
export const categories = TOOL_CATEGORIES.filter((c) => tools.some((t) => t.category === c.id))
  .map((c) => ({ ...c, tools: tools.filter((t) => t.category === c.id) }));
export const toolIcon = (t, size = 40) => icon(t.icon, size);
/** Each tool's picture for its page (npm run shots -- site-tools). Tools that show the teacher's own
 *  camera, files or web pages have none (a picture of an empty "Choose a picture" says little), so their
 *  pages show their icon. */
const NO_PICTURE = new Set(['webcam', 'image', 'gallery', 'video', 'pdf', 'music', 'embed']);
export const toolPicture = (t) => (NO_PICTURE.has(t.type) ? null : `/tools/${t.type}.webp`);
/** Opens one tool on its own, full screen, without touching the teacher's saved stacks. */
export const openTool = (t) => `${APP}?solo=${t.type}`;
