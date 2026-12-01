import { createApp } from 'vue';
import JoinApp from './JoinApp.vue';
import '../styles/global.css';
import { loadPalette, applyPalette } from '../palette.js';
import { setLocale } from '../kit/i18n.js';
import { loadFonts } from '../fonts.js';

loadFonts(); // the app's own type, as on the board
applyPalette(loadPalette());
// students' own devices: no teacher settings here, so follow the browser's language
setLocale(/^fr\b/i.test(navigator.language || '') ? 'fr-CA' : 'en-CA').finally(() => createApp(JoinApp).mount('#app'));
