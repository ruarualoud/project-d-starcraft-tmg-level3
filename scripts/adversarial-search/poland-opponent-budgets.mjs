import fs from 'node:fs';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {fileURLToPath} from 'node:url';
import {directory} from './poland-budget-root.mjs';

const file=new URL('equipped-match/opponent-budgets.sqlite',directory);
export const hasOpponentBudgets=()=>fs.existsSync(file);
export function opponentBudgets(root){
  if(!fs.existsSync(file))return [];
  const db=new DatabaseSync(fileURLToPath(file),{readOnly:true});
  try{
    db.exec('PRAGMA busy_timeout=4000; BEGIN');
    if(!db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='budget'").get())return [];
    return db.prepare('SELECT * FROM budget WHERE root=? ORDER BY task').all(root);
  }finally{db.close();}
}
export function storeOpponentBudget(root,task,parent,through){
  assert([root,task,parent].every(x=>/^[a-f0-9]{64}$/.test(x)));assert(Number.isSafeInteger(through)&&through>=0);
  const db=new DatabaseSync(fileURLToPath(file));
  try{
    db.exec('PRAGMA busy_timeout=5000; BEGIN IMMEDIATE; CREATE TABLE IF NOT EXISTS budget(root TEXT NOT NULL,task TEXT NOT NULL,parent TEXT NOT NULL,through INTEGER NOT NULL,PRIMARY KEY(root,task))');
    const row=db.prepare('INSERT INTO budget VALUES(?,?,?,?) ON CONFLICT(root,task) DO UPDATE SET through=max(budget.through,excluded.through) RETURNING *').get(root,task,parent,through);
    assert.equal(row.parent,parent);db.exec('COMMIT');return row;
  }finally{db.close();}
}
