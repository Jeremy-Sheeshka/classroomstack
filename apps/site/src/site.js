// What the site says about the product comes from the same lists the app uses, so they can't drift:
// the tools (packages/catalog) and the plans (packages/catalog/src/plans.js).
import { TOOLS, TOOL_CATEGORIES, PLAN_BY_ID } from '@classroomstack/catalog';
import { icon } from '../../web/src/icons.js';

/** Where the app lives. Free mode and accounts are the same address. */
export const APP = 'https://app.classroomstack.com/';
export const SIGN_IN = APP + '?signin';
/** Where schools and questions go (owner action O16: hello@ still to be set up; until then, GitHub Issues). */
export const CONTACT = 'https://github.com/Jeremy-Sheeshka/classroomstack/issues';
export const CONTACT_LABEL = 'GitHub Issues';

/**
 * What's open (W5-05). The site can launch free-first, with the app in the browser and no accounts, and
 * each part opens when its owner actions are done:
 *   paid  the hosted service: accounts, Pro and School (O03, O04, O06, O12)
 *   code  the code and the Docker image, for a school's own server or a laptop's classroom network (O01, O14)
 * While a part is closed, the site says it's coming and how to hear about it, and nothing offers it (no
 * Sign in, no prices). Change the launch state here, or for one build: OPEN=paid,code (or OPEN=none).
 */
const LAUNCH = { paid: false, code: true };
const asked = typeof process !== 'undefined' && process.env ? process.env.OPEN : undefined;
export const OPEN = asked == null || asked === '' ? LAUNCH : { paid: asked.split(',').includes('paid'), code: asked.split(',').includes('code') };
/** Ask to hear when something opens (an issue on the public repo). */
export const hearWhen = (what) => `${CONTACT}/new?title=${encodeURIComponent(`Tell me when ${what}`)}`;

// The tools on the site. `tools` are free in your browser, and every count and "free" on the site is about
// them; `serverTools` need a Classroom Stack server, because students take part on their own devices (the
// Class quiz): they come with Pro or a school's own server. Both kinds have a page.
const listed = TOOLS.filter((t) => t.status === 'stable' && t.launch !== false && t.category !== 'activity');
export const tools = listed.filter((t) => t.needs !== 'server');
export const serverTools = listed.filter((t) => t.needs === 'server');
/** Where a tool that needs a server can be used, as far as what's open (HTML, ends without a stop). */
export const serverWhere = OPEN.paid && OPEN.code
  ? `<a href="/pricing/">Pro</a>, your school's own, or <a href="/self-host/#classroom-network">classroom network mode</a> on your laptop`
  : OPEN.paid ? `<a href="/pricing/">Pro</a> (your school's own server comes with the public release of the code)`
    : OPEN.code ? `your school's own, or <a href="/self-host/#classroom-network">classroom network mode</a> on your laptop (Pro opens soon)`
      : 'Pro or your school\'s own, both coming soon';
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

export const PLANS = { free: PLAN_BY_ID.free, pro: PLAN_BY_ID.pro, school: PLAN_BY_ID.school };
const cad = (n) => (Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`);
export const price = { monthly: cad(PLANS.pro.monthly), yearly: cad(PLANS.pro.yearly), school: cad(PLANS.school.perTeacherYearly) };
export const gb = (mb) => (mb >= 1024 ? `${Math.round(mb / 1024)} GB` : `${mb} MB`);
