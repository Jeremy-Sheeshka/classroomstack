import type { ClassListDoc, Student } from '../schemas.ts';
import { NotFoundError } from '../errors.ts';
import type { Ctx } from './context.ts';
import { mergePatch } from './upsert.ts';

export function classListsRepo(ctx: Ctx) {
  const { store } = ctx;

  async function mustGet(id: string) {
    const l = await store.get('classLists', id);
    if (!l) throw new NotFoundError(`class list ${id} not found`);
    return l;
  }
  const student = (name: string): Student => ({ id: ctx.newId(), name, group: null, hidden: false, tags: [], notes: '', birthday: '' });

  async function list(): Promise<ClassListDoc[]> {
    return (await store.list('classLists')).sort((a, b) => a.title.localeCompare(b.title));
  }

  async function forClass(classId: string): Promise<ClassListDoc | undefined> {
    return (await store.list('classLists', { where: { classId } }))[0];
  }

  async function create(input: { title: string; classId?: string | null; names?: string[] }): Promise<ClassListDoc> {
    return store.insert('classLists', {
      ...ctx.meta(),
      title: input.title,
      classId: input.classId ?? null,
      students: (input.names ?? []).map(student),
    });
  }

  async function update(id: string, patch: Partial<Pick<ClassListDoc, 'title' | 'classId' | 'students'>>) {
    return store.patch('classLists', id, patch, { now: ctx.now() });
  }

  // The student operations below work out a new list from the stored one, so they go through
  // mergePatch (a compare-and-set): two quick edits, or two windows, keep both changes.

  /** Add names that aren't already on the list (case-insensitive). */
  async function addStudents(id: string, names: string[]) {
    return mergePatch(ctx, 'classLists', id, (l) => {
      const have = new Set(l.students.map((s) => s.name.toLocaleLowerCase()));
      const add = names.filter((n) => n.trim() && !have.has(n.trim().toLocaleLowerCase())).map((n) => student(n.trim()));
      return { students: [...l.students, ...add] };
    }, await mustGet(id));
  }

  async function updateStudent(id: string, studentId: string, patch: Partial<Omit<Student, 'id'>>) {
    return mergePatch(ctx, 'classLists', id, (l) => ({ students: l.students.map((s) => (s.id === studentId ? { ...s, ...patch } : s)) }), await mustGet(id));
  }

  /** The class list editor's names, in its order: a name that's still there keeps its student (and
   *  everything about them: groups, notes, birthday, a new spelling), a name that's gone goes, and a new
   *  name is a new student. */
  async function setNames(id: string, names: string[]) {
    return mergePatch(ctx, 'classLists', id, (l) => {
      const byName = new Map(l.students.map((s) => [s.name.toLocaleLowerCase(), s]));
      const used = new Set<string>();
      return {
        students: names.map((n) => {
          const old = byName.get(n.toLocaleLowerCase());
          if (old && !used.has(old.id)) { used.add(old.id); return { ...old, name: n }; }
          return student(n);
        }),
      };
    }, await mustGet(id));
  }

  async function removeStudent(id: string, studentId: string) {
    return mergePatch(ctx, 'classLists', id, (l) => ({ students: l.students.filter((s) => s.id !== studentId) }), await mustGet(id));
  }

  async function trash(id: string) {
    return store.patch('classLists', id, { trashedAt: ctx.now() }, { now: ctx.now() });
  }

  return { list, forClass, get: (id: string) => store.get('classLists', id), create, update, addStudents, updateStudent, setNames, removeStudent, trash };
}
