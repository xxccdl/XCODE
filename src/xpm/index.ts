import { Command } from 'commander';
import { RegistryClient } from './registry';
import { Installer } from './installer';
import { Publisher } from './publisher';

const program = new Command();
program.name('xpm').description('XCODE Package Manager').version('0.1.0');

program
  .command('install <package>')
  .description('Install an XCODE package')
  .option('-g, --global', 'Install globally')
  .action(async (pkg: string, opts: { global?: boolean }) => {
    try {
      const installer = new Installer(!!opts.global);
      const [name, version] = parsePackageSpec(pkg);
      await installer.install(name, version);
      console.log(`Installed ${name}${version ? `@${version}` : ''} successfully.`);
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    }
  });

program
  .command('uninstall <package>')
  .description('Uninstall an XCODE package')
  .option('-g, --global', 'Uninstall globally')
  .action(async (pkg: string, opts: { global?: boolean }) => {
    try {
      const installer = new Installer(!!opts.global);
      await installer.uninstall(pkg);
      console.log(`Uninstalled ${pkg} successfully.`);
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    }
  });

program
  .command('publish')
  .description('Publish current package to registry')
  .action(async () => {
    try {
      const publisher = new Publisher();
      await publisher.publish(process.cwd());
      console.log('Published successfully.');
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    }
  });

program
  .command('search <query>')
  .description('Search for packages')
  .action(async (query: string) => {
    try {
      const client = new RegistryClient();
      const results = await client.search(query);
      if (results.length === 0) {
        console.log(`No packages found matching "${query}".`);
        return;
      }
      console.log(`Found ${results.length} package(s):`);
      for (const pkg of results) {
        console.log(`  ${pkg.name}@${pkg.version} - ${pkg.description || '(no description)'}`);
        if (pkg.author) console.log(`    Author: ${pkg.author}`);
      }
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    }
  });

program
  .command('list')
  .description('List installed packages')
  .option('-g, --global', 'List global packages')
  .action((opts: { global?: boolean }) => {
    try {
      const installer = new Installer(!!opts.global);
      const packages = installer.list();
      if (packages.length === 0) {
        console.log('No packages installed.');
        return;
      }
      console.log(`Installed packages (${packages.length}):`);
      for (const pkg of packages) {
        console.log(`  ${pkg.name}@${pkg.version} - ${pkg.description || '(no description)'}`);
      }
    } catch (err) {
      console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
      process.exit(1);
    }
  });

program.parse();

function parsePackageSpec(spec: string): [string, string | undefined] {
  const atIndex = spec.lastIndexOf('@');
  if (atIndex > 0) {
    return [spec.substring(0, atIndex), spec.substring(atIndex + 1)];
  }
  return [spec, undefined];
}
