import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { getDefaultConfig } from '../../utils/config';
import { logger } from '../../utils/logger';

export function initProject(name: string, cwd: string): void {
  const projectDir = join(cwd, name);
  mkdirSync(projectDir, { recursive: true });
  mkdirSync(join(projectDir, 'src'), { recursive: true });

  writeFileSync(join(projectDir, 'xcode.config.json'), JSON.stringify(getDefaultConfig(name), null, 2), 'utf-8');

  const mainContent = [
    'print("Hello, XCODE!")',
    '',
    'let name = "XCODE User"',
    'print("Welcome, " + name + "!")',
    '',
  ].join('\n');

  writeFileSync(join(projectDir, 'src', 'main.xc'), mainContent, 'utf-8');
  logger.success(`Project "${name}" created successfully!`);
  logger.info(`  cd ${name}`);
  logger.info('  xcode run src/main.xc');
}