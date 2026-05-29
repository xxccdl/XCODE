import { Command } from 'commander';

async function main(): Promise<void> {
  const program = new Command();
  program.name('xcode').description('XCODE Programming Language').version('0.1.0');
  await program.parseAsync(process.argv);
}

main().catch((err) => { console.error('Fatal error:', err); process.exit(1); });