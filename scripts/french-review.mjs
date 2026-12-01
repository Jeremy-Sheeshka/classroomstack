#!/usr/bin/env node
// The French review sheet (W5-03), for a French-speaking teacher who doesn't use the code:
//   npm run french-review -- export [file.csv]   every French phrase beside its English (default french-review.csv);
//                                                 open it in LibreOffice, Excel or Google Sheets, and fill in
//                                                 the Correction column where the French should change
//   npm run french-review -- import file.csv      puts the corrections into apps/web/src/locales/fr-CA/
// Corrections that would drop a placeholder like {n} are refused and listed. Run npm test afterwards.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const LOC = join(ROOT, 'apps/web/src/locales');
const { rows, toCsv, fromCsv, applyCorrections } = await import(join(LOC, 'sheet.js'));
const load = async (f) => (await import(join(LOC, f))).default;
const [enBase, enWidgets, frApp, frWidgets, phrases] = await Promise.all(['en-CA.js', 'en-CA/widgets.js', 'fr-CA/app.js', 'fr-CA/widgets.js', 'fr-CA/phrases.js'].map(load));
const en = { ...enBase, widgets: { ...enBase.widgets, ...enWidgets } };
const fr = { ...frApp, widgets: frWidgets, phrases };

const [command, file] = process.argv.slice(2);
if (command === 'export') {
  const out = file || 'french-review.csv';
  const rs = rows(en, fr);
  writeFileSync(out, toCsv(rs));
  console.log(`${out}: ${rs.length} rows. Fill in the Correction column where the French should change, then: npm run french-review -- import ${out}`);
} else if (command === 'import' && file) {
  const { fr: next, applied, refused } = applyCorrections(fr, fromCsv(readFileSync(file, 'utf8')));
  // write each French file back in its own layout (the comment at its top, then the object as JSON)
  const write = (name, obj) => {
    const path = join(LOC, name);
    const head = readFileSync(path, 'utf8').split('export default')[0];
    writeFileSync(path, `${head}export default ${JSON.stringify(obj, null, 1)};\n`);
  };
  const { widgets, phrases: ph, ...app } = next;
  write('fr-CA/app.js', app);
  write('fr-CA/widgets.js', widgets);
  write('fr-CA/phrases.js', ph);
  console.log(`Applied ${applied.length} correction(s).`);
  for (const r of refused) console.log(`  not applied: ${r.key} (${r.why})`);
  console.log('Now run: npm test -w apps/web (the locale tests), then look at the app in French.');
} else {
  console.log('usage: npm run french-review -- export [file.csv] | import file.csv');
  process.exitCode = 1;
}
