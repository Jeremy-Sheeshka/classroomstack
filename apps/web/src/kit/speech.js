// Read words aloud with voices built into this computer. Online voices (which send the text to a
// speech service) are never used: nothing leaves the classroom. Speaks the interface language (Canadian
// English or French) unless a widget asks for another, as French words does.
import { currentLocale } from './i18n.js';

export function localVoice(lang = currentLocale()) {
  if (typeof speechSynthesis === 'undefined') return null;
  const voices = speechSynthesis.getVoices().filter((v) => v.localService);
  const base = lang.slice(0, 2);
  return voices.find((v) => v.lang === lang) || voices.find((v) => v.lang.replace('_', '-').startsWith(base)) || null;
}
export const canSpeak = (lang = currentLocale()) => !!localVoice(lang);

export function speak(text, { lang = currentLocale(), rate = 0.85 } = {}) {
  const voice = localVoice(lang);
  if (!voice || !text) return false;
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice;
  u.lang = voice.lang;
  u.rate = rate;
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
  return true;
}
