import "./scripts/assemble.mjs";
import http from 'node:http';
const {default:worker}=await import('./worker/index.js');
const server=http.createServer(async (req,res)=>{
 try{
 const request=new Request('http://'+req.headers.host+req.url,{method:req.method,headers:req.headers,...(req.method==='POST'?{body:req,duplex:'half'}:{})});
 const response=await worker.fetch(request);
 res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))
 }catch{res.writeHead(500);res.end('Request error')}
}).listen(Number(process.argv.includes('--port')?process.argv[process.argv.indexOf('--port')+1]:process.env.PORT||4173),'127.0.0.1',()=>console.log('Open http://127.0.0.1:'+server.address().port+' in your browser. Press Ctrl+C to stop.'))
