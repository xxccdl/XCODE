import { createCLI } from './cli/index';

async function main(): Promise<void> {
  const program = createCLI();
  await program.parseAsync(process.argv);
}

main().catch((err) => { console.error('Fatal error:', err); process.exit(1); });