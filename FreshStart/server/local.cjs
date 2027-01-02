// Two-player battles on your own PC and home network, without the internet: node server/local.cjs
// The same job as worker.js, for the game folder it sits in. Open the address it prints.
const http=require('http'),fs=require('fs'),path=require('path'),{createHash}=require('crypto');
const root=path.join(__dirname,'..'),port=+process.env.PORT||8787,rooms=new Map(),MAX=256*1024;
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.webp':'image/webp','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.mp3':'audio/mpeg','.wav':'audio/wav'};
const server=http.createServer((req,res)=>{
 let name;try{name=decodeURIComponent(req.url.split('?')[0]).slice(1)||'index.html'}catch{name=''}
 // Only what the game itself loads: pages and scripts here, and the art, audio, models, vendor and tools folders (the menu's scene is tools/convoy.js).
 const type=types[path.extname(name)];
 if(!type||!/^((art|audio|models|vendor|tools)\/([\w -]+\/)*)?[\w -]+(\.[\w -]+)*$/.test(name))return res.writeHead(404).end();
 fs.readFile(path.join(root,name),(err,data)=>err?res.writeHead(404).end():res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-cache'}).end(data))
});
function frame(text,op=1){
 const b=Buffer.from(text),n=b.length,h=n<126?Buffer.from([128|op,n]):n<65536?Buffer.from([128|op,126,n>>8,n&255]):Buffer.alloc(10);
 if(n>=65536){h[0]=128|op;h[1]=127;h.writeBigUInt64BE(BigInt(n),2)}
 return Buffer.concat([h,b])
}
const shut=(s,code)=>{s.end(frame(Buffer.from([code>>8,code&255]),8))};
server.on('upgrade',(req,s)=>{
 const url=new URL(req.url,'http://x'),m=url.pathname.match(/^\/room\/([\w-]{8,40})$/),seat=url.searchParams.get('seat')==='2'?2:1,key=url.searchParams.get('key');
 if(!m||!key||!req.headers['sec-websocket-key'])return s.destroy();
 s.setNoDelay(true);s.on('error',()=>{});
 s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+createHash('sha1').update(req.headers['sec-websocket-key']+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')+'\r\n\r\n');
 const room=rooms.get(m[1])||rooms.set(m[1],{keys:[],seats:[]}).get(m[1]),other=()=>room.seats[3-seat];
 if(room.keys[seat]&&room.keys[seat]!==key)return shut(s,4001);
 room.keys[seat]=key;if(room.seats[seat])shut(room.seats[seat],4000);room.seats[seat]=s;
 s.write(frame(JSON.stringify({sys:other()?'here':'alone'})));other()?.write(frame('{"sys":"here","fresh":true}'));
 let buf=Buffer.alloc(0),parts=[];
 s.on('data',d=>{
  buf=Buffer.concat([buf,d]);
  while(buf.length>1){
   let n=buf[1]&127,at=2;if(n===126){if(buf.length<4)return;n=buf.readUInt16BE(2);at=4}else if(n===127){if(buf.length<10)return;n=Number(buf.readBigUInt64BE(2));at=10}
   if(n>MAX||!(buf[1]&128))return s.destroy();
   if(buf.length<at+4+n)return;
   const op=buf[0]&15,fin=buf[0]&128,mask=buf.subarray(at,at+4),body=Buffer.from(buf.subarray(at+4,at+4+n));for(let i=0;i<n;i++)body[i]^=mask[i&3];
   buf=buf.subarray(at+4+n);
   if(op===8)return s.end();if(op===9){s.write(frame(body,10));continue}if(op>2)continue;
   parts.push(body);if(!fin)continue;const text=Buffer.concat(parts).toString();parts=[];
   if(!text.startsWith('{"sys"'))other()?.write(frame(text))
  }
 });
 s.on('close',()=>{if(room.seats[seat]!==s)return;room.seats[seat]=null;if(other())other().write(frame('{"sys":"gone"}'));else setTimeout(()=>{if(!room.seats[1]&&!room.seats[2])rooms.delete(m[1])},36e5).unref()})
});
server.listen(port,()=>{
 const nets=Object.values(require('os').networkInterfaces()).flat().filter(a=>a.family==='IPv4'&&!a.internal).map(a=>'http://'+a.address+':'+port);
 console.log('Orange Alarm is at http://localhost:'+port+(nets.length?'\nTo play with someone on your network, both open '+nets.join(' or '):'')+'\nClose this window to stop it.')
});
