// Development only. Match the hosted prepared-statement interface without a remote DB.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
export function memoryDB(){
 const db=new DatabaseSync(':memory:');
 for(const migration of readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())
  db.exec(readFileSync('drizzle/'+migration,'utf8'));
 return {prepare(query){
  const stmt=db.prepare(query);
  return {bind(...args){return {async first(){return stmt.get(...args)},async run(){return {meta:stmt.run(...args)}}}}};
 }};
}
