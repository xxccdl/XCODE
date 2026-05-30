import { createCLI } from './cli/index';
import { logger } from './utils/logger';

async function main(): Promise<void> {
  // Fix Windows console encoding for Chinese characters (UTF-8 mojibake issue)
  if (process.platform === 'win32') {
    try {
      const { execSync } = await import('child_process');
      // Set console code page to GBK (936) to match our GBK output encoding
      execSync('chcp 936', { stdio: 'ignore' });
    } catch { /* chcp may fail in non-interactive shells, ignore */ }
  }
  const program = createCLI();
  await program.parseAsync(process.argv);
}

main().catch((err) => { logger.error(`Fatal error: ${err instanceof Error ? err.message : String(err)}`); process.exit(1); });