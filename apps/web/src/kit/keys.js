// How to write a keyboard shortcut on this computer (⌘ on Apple devices, Ctrl elsewhere).
export const isApple = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
export const MOD = isApple ? '⌘' : 'Ctrl';
export const findKeys = isApple ? '⌘K' : 'Ctrl K';
