import {qualify} from './evaluate-board.mjs';
export async function run(c){for(const tag of ['Gate','Far']) await qualify(c,tag);return 'done';}
