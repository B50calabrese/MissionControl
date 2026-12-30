import { equipRepo } from '../tools/equip.js';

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

try {
  const result = equipRepo(repoPath);
  if (json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`Equipped Mission Control in ${result.repoPath}`);
    if (result.created.length > 0) {
      console.log(`Created (${result.created.length}):`);
      for (const item of result.created) console.log(`  + ${item}`);
    }
    if (result.updated.length > 0) {
      console.log(`Updated (${result.updated.length}):`);
      for (const item of result.updated) console.log(`  ~ ${item}`);
    }
    if (result.skipped.length > 0) {
      console.log(`Skipped (${result.skipped.length}):`);
      for (const item of result.skipped) console.log(`  = ${item}`);
    }
  }
} catch (err) {
  const message = err instanceof Error ? err.message : String(err);
  if (json) {
    console.error(JSON.stringify({ error: message }));
  } else {
    console.error(`Error: ${message}`);
  }
  process.exit(1);
}
