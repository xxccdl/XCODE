export const logger = {
  info(msg: string): void { process.stdout.write(`\x1b[36m[INFO]\x1b[0m ${msg}\n`); },
  warn(msg: string): void { process.stderr.write(`\x1b[33m[WARN]\x1b[0m ${msg}\n`); },
  error(msg: string): void { process.stderr.write(`\x1b[31m[ERROR]\x1b[0m ${msg}\n`); },
  success(msg: string): void { process.stdout.write(`\x1b[32m${msg}\x1b[0m\n`); },
};