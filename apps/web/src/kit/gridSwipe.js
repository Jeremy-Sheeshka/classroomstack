// Swiping across a square grid of tiles, for the letter grid and the number grid: press on a tile, slide through
// its neighbours (across, up and down, or corner to corner; sliding back the way it came takes a tile off), and
// let go to use the path. On the board or with a mouse. The tiles are the grid's <li> elements, measured when a
// swipe starts. The grid element needs touch-action: none (no scrolling or zooming while a finger moves on it).
import { computed, ref } from 'vue';

/** gridEl: a ref to the grid; done(tiles): called with the tiles swiped, in order (two or more). */
export function useGridSwipe(gridEl, done, { size = 4 } = {}) {
  const path = ref([]); // the tiles swiped so far, in order
  let centres = []; // each tile's centre and size, measured when a swipe starts
  let swiping = null; // the pointer that's swiping
  const neighbours = (a, b) => a !== b && Math.abs(Math.floor(a / size) - Math.floor(b / size)) <= 1 && Math.abs((a % size) - (b % size)) <= 1;
  // The tile under the pointer, once it's well inside it, so a diagonal swipe doesn't catch the tiles beside.
  function tileAt(x, y) {
    let best = -1, bestD = Infinity;
    centres.forEach((c, i) => { const d = Math.hypot(x - c.x, y - c.y); if (d < bestD) { bestD = d; best = i; } });
    return best >= 0 && bestD <= centres[best].size * 0.42 ? best : -1;
  }
  function start(e) {
    if (e.button > 0 || !gridEl.value) return false;
    centres = [...gridEl.value.querySelectorAll('li')].map((li) => {
      const r = li.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: Math.min(r.width, r.height) };
    });
    const first = tileAt(e.clientX, e.clientY);
    if (first < 0) return false;
    swiping = e.pointerId;
    gridEl.value.setPointerCapture?.(e.pointerId);
    path.value = [first];
    e.preventDefault();
    return true;
  }
  function move(e) {
    if (e.pointerId !== swiping) return;
    const i = tileAt(e.clientX, e.clientY);
    const p = path.value;
    if (i < 0 || i === p.at(-1)) return;
    if (i === p.at(-2)) path.value = p.slice(0, -1); // back the way it came
    else if (!p.includes(i) && neighbours(p.at(-1), i)) path.value = [...p, i];
  }
  function end(e) {
    if (e.pointerId !== swiping) return;
    swiping = null;
    const tiles = path.value;
    path.value = [];
    if (tiles.length > 1) done(tiles);
  }
  function cancel(e) { if (e.pointerId === swiping) { swiping = null; path.value = []; } }
  const swiped = (i) => path.value.includes(i);
  // The line joining the swiped tiles' centres, in the grid's own 0–100 space.
  const trail = computed(() => {
    if (path.value.length < 2 || !gridEl.value) return '';
    const r = gridEl.value.getBoundingClientRect();
    return path.value.map((i) => `${(((centres[i].x - r.left) / r.width) * 100).toFixed(2)},${(((centres[i].y - r.top) / r.height) * 100).toFixed(2)}`).join(' ');
  });
  return { path, start, move, end, cancel, swiped, trail, neighbours };
}
