import {spawnSync} from 'node:child_process';
const result=spawnSync(process.execPath,['node_modules/typescript/bin/tsc','-p','tsconfig.shared.json'],{stdio:'inherit'});
process.exit(result.status??1);
