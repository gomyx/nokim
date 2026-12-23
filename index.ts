#!/usr/bin/env node
// nokim: Reads crontab lines and reports jobs that restrict both the day-of-month and day-of-week fields, where cron runs on either day, not both.
// Usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]
// Exit status: 0 nothing found, 1 findings, 2 a file could not be read.
// Needs Node.js 22.18 or newer (runs TypeScript directly). MIT License. See LICENSE.
import { readFileSync } from "node:fs";
import { dirname } from "node:path";
import { pathToFileURL } from "node:url";

export type Finding = { line: number; message: string };

export function check(text: string, base = "."): Finding[] {
  const out: Finding[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    const s = raw.trim();
    if (!s || s.startsWith("#") || s.startsWith("@") || /^[A-Za-z_][A-Za-z0-9_]*\s*=/.test(s)) return;
    const f = s.split(/\s+/);
    if (f.length < 6) return;
    const [dom, dow] = [f[2], f[4]];
    const line = i + 1;
    if (dom === "?" || dow === "?") {
      out.push({ line, message: "'?' is Quartz syntax; standard cron does not accept it" });
    } else if (dom !== "*" && dow !== "*") {
      if (dom.startsWith("*") || dow.startsWith("*")) {
        out.push({ line, message: `day-of-month ${dom} with day-of-week ${dow}: Vixie cron and cronie need both, others may need either` });
      } else {
        out.push({ line, message: `day-of-month ${dom} and day-of-week ${dow} are both set; the job runs when either matches` });
      }
    }
  });
  return out;
}

export function main(argv: string[]): number {
  const files: string[] = [];
  let json = false;
  let quiet = false;
  let max = 0;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--json") json = true;
    else if (a === "--quiet") quiet = true;
    else if (a === "--max") max = Number(argv[++i] ?? "0");
    else files.push(a);
  }
  if (files.length === 0 || Number.isNaN(max)) {
    console.error("usage: node index.ts [--json] [--quiet] [--max N] FILE [FILE ...]");
    return 2;
  }
  let total = 0;
  for (const f of files) {
    let text: string;
    try {
      text = readFileSync(f === "-" ? 0 : f, "utf8");
    } catch (e) {
      console.error(`nokim: ${f}: ${(e as Error).message}`);
      return 2;
    }
    const found = check(text, f === "-" ? "." : dirname(f));
    found.sort((x, y) => x.line - y.line || (x.message < y.message ? -1 : x.message > y.message ? 1 : 0));
    for (const x of found) {
      total++;
      if (!quiet) console.log(json ? JSON.stringify({ file: f, line: x.line, message: x.message }) : `${f}:${x.line}: ${x.message}`);
      if (max && total >= max) return 1;
    }
  }
  return total ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = main(process.argv.slice(2));
}
