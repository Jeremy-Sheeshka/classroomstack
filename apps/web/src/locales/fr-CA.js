// Français (Canada). The interface text mirrors en-CA.js key by key (app and widgets), and `phrases`
// translates text that lives with its data (tool names, settings labels) by its English; see tx() in
// kit/i18n.js. To be reviewed by a French-speaking teacher (progress.md, W3-23).
import app from './fr-CA/app.js';
import widgets from './fr-CA/widgets.js';
import phrases from './fr-CA/phrases.js';

export default { ...app, widgets, phrases };
