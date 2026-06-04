#!/usr/bin/env node

import { runCli } from "../src/doctor.js";

runCli(process.argv.slice(2)).catch((error) => {
  console.error(error.message || String(error));
  process.exit(1);
});
