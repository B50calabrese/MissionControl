import { auditRepoAssets } from '../tools/audit-assets.js';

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
const result = auditRepoAssets(repoPath);

if (json) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`Asset audit for ${result.repoPath}`);
  for (const d of result.diagnostics) {
    console.log(`  ${d.severity.toUpperCase()} [${d.code}] ${d.message}`);
  }
  if (result.entries.length === 0 && result.assetsFileExists) {
    console.log('  No assets recorded in ASSETS.md.');
  }
  for (const entry of result.entries) {
    const disk = entry.existsOnDisk ? 'EXISTS' : 'MISSING';
    console.log(
      `  [${disk}] ${entry.id}: ${entry.target_path} (status=${entry.status}, placeholder_wired=${entry.placeholder_wired})`,
    );
  }
  console.log(
    `Summary: ${result.entries.length} asset(s), ${result.existingCount} existing, ${result.missingCount} missing`,
  );
}

if (!result.assetsFileExists || !result.parseValid) {
  process.exit(1);
}
