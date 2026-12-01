// A live room for a widget (signed in to a Classroom Stack server): students answer from their own
// devices with its 6-digit code. The code is kept with the widget, so a reload carries on; the room's
// question, answers and counts are fetched every 1.5 seconds (or `every` ms) while the widget is on screen.
import { ref, onMounted, onUnmounted } from 'vue';
import { api } from '../data/account.js';

/** getCode/setCode read and keep the room's code in the widget's own state. */
export function useRoom(widgetId, getCode, setCode, { every = 1500 } = {}) {
  const room = ref(null);
  const error = ref('');
  let poller = null;
  const stop = () => clearInterval(poller);

  async function refresh() {
    try { room.value = await api('GET', '/rooms/' + getCode()); }
    catch (e) { if (e && e.code === 'room_ended') { stop(); room.value = null; setCode(''); } }
  }
  function follow() { stop(); refresh(); poller = setInterval(refresh, every); }

  async function open(body) {
    error.value = '';
    try {
      room.value = await api('POST', '/rooms', { widgetId, ...body });
      setCode(room.value.code);
      follow();
    } catch (e) { error.value = (e && e.message) || ''; }
  }
  async function update(patch) {
    try { room.value = await api('PATCH', '/rooms/' + getCode(), patch); } catch { /* the next refresh shows the truth */ }
  }
  async function end() {
    stop();
    try { await api('DELETE', '/rooms/' + getCode()); } catch { /* it ends by itself after two hours */ }
    room.value = null;
    setCode('');
  }

  onMounted(() => { if (getCode()) follow(); });
  onUnmounted(stop);
  return { room, error, open, update, end };
}
