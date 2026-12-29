import {createServer} from 'node:http';
import {memoryDB} from '../server/local.mjs';
import worker from '../dist/server/index.js';
const DB=memoryDB();
const port=Number(process.env.PORT||process.argv[process.argv.indexOf('--port')+1])||4173;
createServer(async(incoming,outgoing)=>{
 try{
  const origin='http://'+incoming.headers.host;
  const body=[];
  for await(const bytes of incoming)body.push(bytes);
  const request=new Request(new URL(incoming.url,origin),{headers:incoming.headers,method:incoming.method,body:body.length?Buffer.concat(body):undefined});
  const r=await worker.fetch(request,{DB});
  outgoing.writeHead(r.status,Object.fromEntries(r.headers));
  outgoing.end(Buffer.from(await r.arrayBuffer()));
 }catch{outgoing.writeHead(500);outgoing.end('Local preview request failed')}
}).listen(port,'0.0.0.0',()=>console.log('Local game preview ready',port));
