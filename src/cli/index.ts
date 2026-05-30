import { Command } from 'commander';
import { initProject } from './commands/init';
import { compileFile } from './commands/compile';
import { runFile } from './commands/run';
import { startRepl } from './commands/repl';
import { installPackage } from './commands/install';

export function createCLI(): Command {
  const program = new Command();
  program.name('xcode').description('XCODE Programming Language').version('0.1.0');
  program.command('init <name>').description('Create a new XCODE project')
    .action((name: string) => initProject(name, process.cwd()));
  program.command('compile <file>').description('Compile an XCODE source file')
    .option('--bytecode', 'Output compiled bytecode as JSON')
    .action((file: string, options: { bytecode?: boolean }) => compileFile(file, process.cwd(), options));
  program.command('run <file>').description('Run an XCODE source file')
    .option('--vm', 'Use bytecode VM instead of tree-walking interpreter')
    .action((file: string, options: { vm?: boolean }) => runFile(file, process.cwd(), options));
  program.command('repl').description('Start interactive REPL shell')
    .action(() => startRepl());
  program.command('install <package>').description('Install a package')
    .action((pkg: string) => installPackage(pkg, process.cwd()));
  return program;
}