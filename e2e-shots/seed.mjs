// A made-up classroom for a picture or a clip: built as a Classroom Stack backup, then restored in the app.

/** A backup of whatever `prepare(repo)` makes. */
export async function backup(prepare) {
  const { createMemoryStore, createRepo } = await import('@classroomstack/core');
  const { exportBackup } = await import('@classroomstack/core/backup');
  const store = createMemoryStore();
  await prepare(createRepo(store));
  return Buffer.from(await exportBackup(store));
}

/** Restore it, and go to the stacks. */
export async function restore(page, zip, app = '') {
  await page.goto(app + '/?workspace&lang=en-CA');
  await page.getByRole('button', { name: 'Settings', exact: true }).first().click();
  await page.getByLabel('Backup file', { exact: true }).setInputFiles({ name: 'demo.zip', mimeType: 'application/zip', buffer: zip });
  await page.getByText(/Added \d+ and updated \d+ items from the backup/).waitFor();
  await page.goto(app + '/?workspace&lang=en-CA');
}
