// The app's two typefaces, self-hosted so nothing is fetched from a font service: Inter for text and
// Plus Jakarta Sans for headings, both under the SIL Open Font License 1.1 (via Fontsource; see
// THIRD_PARTY_NOTICES.md). Only Latin and Latin Extended: English, French and most students' names.
import interLatin from '@fontsource-variable/inter/files/inter-latin-wght-normal.woff2?url';
import interLatinExt from '@fontsource-variable/inter/files/inter-latin-ext-wght-normal.woff2?url';
import jakartaLatin from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-wght-normal.woff2?url';
import jakartaLatinExt from '@fontsource-variable/plus-jakarta-sans/files/plus-jakarta-sans-latin-ext-wght-normal.woff2?url';

const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD';
const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF';

const FACES = [
  ['Inter', interLatin, '100 900', LATIN],
  ['Inter', interLatinExt, '100 900', LATIN_EXT],
  ['Plus Jakarta Sans', jakartaLatin, '200 800', LATIN],
  ['Plus Jakarta Sans', jakartaLatinExt, '200 800', LATIN_EXT],
];

/** The same faces as CSS, for a print window (it has none of the app's styles or fonts). */
export function fontFaceCss() {
  return FACES.map(([family, url, weight, unicodeRange]) => `@font-face{font-family:'${family}';src:url(${new URL(url, location.href).href}) format('woff2');font-weight:${weight};unicode-range:${unicodeRange};font-display:block}`).join('');
}

export function loadFonts() {
  if (typeof FontFace === 'undefined' || !document.fonts) return;
  for (const [family, url, weight, unicodeRange] of FACES) {
    // Registering is enough: the browser downloads a file only when text on screen needs it.
    document.fonts.add(new FontFace(family, `url(${url}) format('woff2')`, { weight, unicodeRange, display: 'swap' }));
  }
}
