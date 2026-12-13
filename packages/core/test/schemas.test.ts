import { describe, it, expect } from 'vitest';
import { parseDoc, COLLECTIONS, WidgetSchema, SettingsSchema, TemplatePayloadSchema, ValidationError } from '../src/index.ts';

const meta = { id: 'a1', createdAt: '2026-10-14T08:00:00.000Z', updatedAt: '2026-10-14T08:00:00.000Z', version: 1 };

describe('schemas', () => {
  it('lists every collection the app stores', () => {
    expect(Object.keys(COLLECTIONS).sort()).toEqual(
      ['attendance', 'classLists', 'classes', 'events', 'files', 'lessons', 'linkedRoots', 'logEntries', 'plans', 'rewards', 'routines', 'savedWidgets', 'screens', 'settings', 'stacks', 'templates', 'widgets'].sort(),
    );
  });

  it('fills defaults for a minimal class', () => {
    const c = parseDoc('classes', { ...meta, title: 'Grade 4/5', colour: '#2B5CE6' });
    expect(c).toMatchObject({ title: 'Grade 4/5', notes: '', order: 0, unitNotes: {}, trashedAt: null });
  });

  it('rejects a class without a title', () => {
    expect(() => parseDoc('classes', { ...meta, title: '   ', colour: '#2B5CE6' })).toThrow(ValidationError);
  });

  it('fills defaults for a stack and screen', () => {
    const s = parseDoc('stacks', { ...meta, title: 'Monday morning' });
    expect(s).toMatchObject({ classId: null, unit: null, pinned: false, lastOpenedAt: null, background: null });
    const sc = parseDoc('screens', { ...meta, stackId: 'st1', title: 'Screen 1' });
    expect(sc).toMatchObject({ order: 0, background: null });
  });

  it('accepts a widget with free-form data and keeps position at the top level', () => {
    const w = WidgetSchema.parse({ ...meta, stackId: 's', screenId: 'sc', type: 'timer', x: 40, y: 40, w: 200, h: 140, data: { intervals: [{ title: 'Tidy', milliseconds: 60000 }] } });
    expect(w.data).toEqual({ intervals: [{ title: 'Tidy', milliseconds: 60000 }] });
    expect(w).toMatchObject({ z: 0, rotation: 0, locked: false, title: null });
  });

  it('rejects old-style widget type names and impossible sizes', () => {
    const base = { ...meta, stackId: 's', screenId: null, x: 0, y: 0, w: 200, h: 140 };
    expect(() => parseDoc('widgets', { ...base, type: 'WIDGET_TEXT_V1' })).toThrow(ValidationError);
    expect(() => parseDoc('widgets', { ...base, type: 'text', w: -5 })).toThrow(ValidationError);
    expect(() => parseDoc('widgets', { ...base, type: 'text', x: Number.NaN })).toThrow(ValidationError);
  });

  it('caps class lists at 500 students and trims names', () => {
    const list = parseDoc('classLists', { ...meta, title: 'Div 3', students: [{ id: 'p1', name: '  Ava  ' }] });
    expect(list.students[0]).toMatchObject({ name: 'Ava', group: null, hidden: false });
    const tooMany = Array.from({ length: 501 }, (_, i) => ({ id: 'p' + i, name: 'S' + i }));
    expect(() => parseDoc('classLists', { ...meta, title: 'Big', students: tooMany })).toThrow(ValidationError);
  });

  it('gives settings sensible Canadian defaults', () => {
    const s = SettingsSchema.parse({ ...meta, id: 'settings' });
    expect(s.prefs).toEqual({ locale: 'en-CA', sounds: true, reducedMotion: 'system', timeFormat: '12h', weekStart: 1, tips: true, compactTools: false, dock: null });
    expect(s.backupSnoozedUntil).toBeNull();
    expect(s.onboardingDone).toBe(false);
  });

  it('keeps the teacher\'s own dock: tool types, in order, and nothing else', () => {
    const dock = ['timer', 'participation', 'name-picker'];
    expect(SettingsSchema.parse({ ...meta, id: 'settings', prefs: { dock } }).prefs.dock).toEqual(dock);
    expect(() => SettingsSchema.parse({ ...meta, id: 'settings', prefs: { dock: ['<b>timer</b>'] } })).toThrow();
    expect(() => SettingsSchema.parse({ ...meta, id: 'settings', prefs: { dock: Array(25).fill('timer') } })).toThrow();
  });

  it('validates the template payload format', () => {
    const ok = TemplatePayloadSchema.parse({
      format: 'classroomstack-template', version: 1,
      stack: { title: 'Morning meeting' },
      screens: [{ title: 'Welcome', widgets: [{ type: 'clock', x: 40, y: 40, w: 180, h: 120, data: {} }] }],
    });
    expect(ok.screens[0]!.widgets).toHaveLength(1);
    expect(() => TemplatePayloadSchema.parse({ format: 'something-else', version: 1, stack: { title: 'x' }, screens: [] })).toThrow();
  });

  it('reports which fields failed', () => {
    try {
      parseDoc('events', { ...meta, title: 'Assembly', date: '14/10/2026' });
      throw new Error('should have thrown');
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationError);
      expect((e as ValidationError).issues.join(' ')).toMatch(/date/);
    }
  });
});
