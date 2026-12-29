// Packed assets are produced in tools/build-server.mjs from the browser distribution.
// Only the requested sector's bytes are decoded. No room data enters the asset cache.
function unpack(name){
 const [type,zipped,bytes,tag]=files[name];
 const data=Uint8Array.from(atob(bytes),c=>c.charCodeAt(0));
 return {type,tag,data,body:zipped?new Response(data).body.pipeThrough(new DecompressionStream('gzip')):data};
}
async function readMap(id){
 const {body}=unpack('maps/'+id+'.json');
 return new Response(body).json();
}
async function serve(request,env){
 const url=new URL(request.url);
 if(url.pathname==='/api/room'){
  if(!env.DB)return reject('Game server unavailable.',503);
  try{return await arena(request,env.DB,readMap)}
  catch(error){console.error('Room state unavailable',error.name);return reject('Retrying room sync.',503)}
 }
 const key=url.pathname==='/'?'index.html':url.pathname.slice(1);
 if(!['GET','HEAD'].includes(request.method)||!Object.hasOwn(files,key))return new Response('Not found',{status:404});
 const media=key.endsWith('.mp3'),tag=files[key][3],headers={
  'Content-Type':files[key][0],'Cache-Control':key==='index.html'?'no-cache':'public, max-age=1800, must-revalidate',
  'ETag':tag,'X-Content-Type-Options':'nosniff','Referrer-Policy':'same-origin'
 };
 if(request.headers.get('If-None-Match')===tag)return new Response(null,{status:304,headers});
 if(request.method==='HEAD')return new Response(null,{headers});
 const {data,body}=unpack(key);
 if(media){
  headers['Accept-Ranges']='bytes';
  const range=/^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range')||'');
  if(range){
   const from=Number(range[1]),to=Math.min(data.length-1,Number(range[2]||data.length-1));
   if(from>to)return new Response(null,{status:416,headers:{'Content-Range':'bytes */'+data.length}});
   headers['Content-Range']='bytes '+from+'-'+to+'/'+data.length;
   return new Response(data.slice(from,to+1),{status:206,headers});
  }
 }
 return new Response(body,{headers});
}
export default {fetch:serve};
