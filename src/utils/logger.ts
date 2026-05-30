import * as iconv from 'iconv-lite';

/**
 * Safely write a string to a stream, handling Windows UTF-8 encoding issues.
 * On Chinese Windows, consoles default to GBK/CP936. We encode to GBK so the
 * terminal interprets the bytes correctly without garbled text (mojibake).
 */
export function safeWrite(stream: NodeJS.WriteStream, msg: string): void {
  if (process.platform === 'win32') {
    stream.write(iconv.encode(msg, 'gb2312'));
  } else {
    stream.write(msg);
  }
}

export const logger = {
  info(msg: string): void { safeWrite(process.stdout, `\x1b[36m[INFO]\x1b[0m ${msg}\n`); },
  warn(msg: string): void { safeWrite(process.stderr, `\x1b[33m[WARN]\x1b[0m ${msg}\n`); },
  error(msg: string): void { safeWrite(process.stderr, `\x1b[31m[ERROR]\x1b[0m ${msg}\n`); },
  success(msg: string): void { safeWrite(process.stdout, `\x1b[32m${msg}\x1b[0m\n`); },
};