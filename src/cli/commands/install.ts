import { execSync } from 'child_process';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export function installPackage(pkg: string, cwd: string): void {
  const xpmPath = resolve(__dirname, '..', '..', '..', 'dist', 'xpm.js');
  execSync(`node "${xpmPath}" install ${pkg}`, {
    cwd,
    stdio: 'inherit',
  });
}
