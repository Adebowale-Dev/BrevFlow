import chalk from 'chalk';
import boxen from 'boxen';
import ora from 'ora';
import Table from 'cli-table3';
import { logger } from './logger.js';

const interactive = Boolean(process.stdout.isTTY);
const spinner = ora({ stream: process.stdout, isEnabled: interactive });

export function connecting() {
  if (interactive) spinner.start('Connecting to MongoDB...');
}

export function listening({ PORT, NODE_ENV }) {
  if (!interactive) return logger.info({ port: PORT }, 'BevFlow API listening');
  spinner.stop();
  const base = `http://localhost:${PORT}/api/v1`;
  const table = new Table({ style: { border: ['gray'] } });
  table.push(
    ['Environment', NODE_ENV],
    ['MongoDB', chalk.green('Connected')],
    ['API', base],
    ['Swagger', base + '/docs'],
    ['Readiness', base + '/ready'],
  );
  const title = chalk.bold.cyan('BevFlow') + '  /  API     ' + chalk.green.bold('ONLINE');
  console.log(boxen([title, table.toString(), chalk.dim('Ctrl+C to stop')].join('\n'), {
    borderStyle: 'round',
    borderColor: 'cyan',
    padding: { left: 2, right: 2, top: 1, bottom: 1 },
  }));
}

export function failed(error) {
  const message = error.code === 'EADDRINUSE'
    ? 'API port already in use. Stop the existing server or change PORT.'
    : 'Startup failed. Check environment variables and replica-set database connectivity.';
  if (interactive) spinner.fail(message);
  else logger.fatal(message);
}
