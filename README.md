# nokim

nokim is a TypeScript tool that checks crontab files for jobs that set both day-of-month and day-of-week and prints a short report you can diff in CI.

Reads crontab lines and reports jobs that restrict both the day-of-month and day-of-week fields, where cron runs on either day, not both.

## Install

Clone `https://github.com/gomyx/nokim` and run the tool from that folder. It needs Node.js 22.18 or newer, which runs TypeScript directly; the whole tool is `index.ts`.

## Usage

```sh
node index.ts sample.cron
```

Pass several files at once, or `-` to read standard input. To call it from your own code, import `check` from `index.ts`: `check(text)` returns an array of `{ line, message }` objects.

## What it checks

- A job with both day fields set, such as `0 9 1 * 1`, which runs on the 1st and on every Monday.
- A day field that starts with `*`, such as `*/2`, next to a set day field, which Vixie cron and cronie treat as AND.
- A `?` in a day field, which is Quartz scheduler syntax and not standard cron.

## Options

| Option | Effect |
|---|---|
| `--json` | print one JSON object per finding |
| `--quiet` | print nothing; only set the exit status |
| `--max N` | stop after N findings |

## Example

Running it on the `sample.cron` file in this repository prints:

- `sample.cron:4: day-of-month 1 and day-of-week 1 are both set; the job runs when either matches`
- `sample.cron:5: day-of-month */2 with day-of-week 0: Vixie cron and cronie need both, others may need either`

## Exit status

`0` when nothing is found, `1` when there are findings, `2` when a file cannot be read.

## Use in CI

Run `node index.ts <files>` as a build step. The job fails when nokim finds jobs that set both day-of-month and day-of-week in your crontab files, and the log shows each file and line. Add `--json` if another tool reads the output.

## Design

- Findings are sorted by line, so two runs over the same input print the same report.
- Findings go to standard output and errors to standard error.
- No network access, no configuration file and no dependencies; flags only.

## FAQ

**Does it change my files?**
No. nokim only reads its input and never writes to it.

**Can it check many files at once?**
Yes. Pass them all on the command line; the exit status covers the whole run.

## Background

The crontab(5) manual says that when both day fields are restricted, the job runs when either one matches. So 0 9 1 * 1 does not mean the 1st if it is a Monday. A common workaround is to set only day-of-week and test the date inside the command. Environment lines, comments and @ shortcuts are skipped.

## Limitations

It reads standard five-field lines; the user field of /etc/crontab is fine, but other cron dialects are not parsed.

## License

MIT. See [LICENSE](LICENSE).
