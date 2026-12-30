import { validateMissionControlRepo } from '../tools/validate.js';

function parseArgs(argv: string[]): { repoPath: string; json: boolean } {
  let json = false;
  let repoPath: string | undefined;
  for (const arg of argv) {
    if (arg === '--json') {
      json = true;
    } else if (!repoPath) {
      repoPath = arg;
    }
  }
  return { repoPath: repoPath ?? process.cwd(), json };
}

const { repoPath, json } = parseArgs(process.argv.slice(2));
const result = validateMissionControlRepo(repoPath);

if (json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Validation for ${result.repoPath}`);
  for (const file of result.files) {
    const status = file.valid ? 'OK' : 'FAIL';
    console.log(`  [${status}] ${file.file}`);
    for (const d of file.diagnostics) {
      const location = [
        d.field ? `field=${d.field}` : undefined,
        d.line !== undefined ? `line=${d.line}` : undefined,
      ]
        .filter(Boolean)
        .join(', ');
      const suffix = location ? ` (${location})` : '';
      console.log(`    ${d.severity.toUpperCase()} [${d.code}] ${d.message}${suffix}`);
    }
  }
  console.log(
    `Summary: ${result.files.length} file(s), ${result.errorCount} error(s), ${result.warningCount} warning(s)`,
  );
}

if (!result.valid) {
  process.exit(1);
}
