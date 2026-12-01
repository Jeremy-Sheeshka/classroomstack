// Starter templates ship with the app (packages/templates, all original content). The first screen
// needs only their ids and categories (TEMPLATE_META); the templates themselves load when something
// shows them (the first-run cards, Templates, Quick find), so a returning teacher's first screen
// doesn't download them.
export { TEMPLATE_META, TEMPLATE_IDS } from '@classroomstack/templates/meta';

let loading = null;

/** The starter templates, loaded once. */
export function loadStarterTemplates() {
  loading ||= import('@classroomstack/templates').then((m) => m.STARTER_TEMPLATES).catch((e) => { loading = null; throw e; });
  return loading;
}

