#!/usr/bin/env node
// Thin repo-root wrapper around the canonical self-contained skill validator.
// Keeping the canonical script inside skills/bridge-build/scripts/ ensures standalone
// `npx skills add` installs work without depending on files outside skills/bridge-build/.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runCli } from '../skills/bridge-build/scripts/validate-plan.mjs';

export * from '../skills/bridge-build/scripts/validate-plan.mjs';

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  runCli();
}
