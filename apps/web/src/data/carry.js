// "Add it to a stack" from a tool on its own: the tool comes along as the teacher left it (the clock's
// time, the letters on the grid, the numbers already called), through this tab's session storage, once.
// The participation tracker starts fresh: its records stay with the class list they were made for.
const KEY = 'classroomstack.carry';
const CARRIED = ['random-number', 'teaching-clock', 'letter-grid'];

export function carryTool(type, data) {
  if (!CARRIED.includes(type) || !data || typeof data !== 'object') return;
  try { sessionStorage.setItem(KEY, JSON.stringify({ type, data })); } catch { /* a private window: start fresh */ }
}

export function takeCarriedTool(type) {
  try {
    const raw = sessionStorage.getItem(KEY);
    sessionStorage.removeItem(KEY);
    const carried = raw ? JSON.parse(raw) : null;
    return carried?.type === type && carried.data && typeof carried.data === 'object' ? carried.data : null;
  } catch {
    return null;
  }
}
