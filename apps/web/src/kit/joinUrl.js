// Where students join a live room. Usually this site's own /join/; on a classroom network the server
// says where students' devices reach it (the teacher's browser is on localhost, which phones can't use):
// in the page's mark, or (a page from the offline copy has no mark) in its sign-in answer.
import { account } from '../data/account.js';

export function joinUrl() {
  const meta = typeof document !== 'undefined' && document.querySelector('meta[name="classroomstack-join"]');
  const base = (meta && meta.getAttribute('content')) || account.joinUrl || location.origin;
  return base.replace(/\/+$/, '') + '/join/';
}
