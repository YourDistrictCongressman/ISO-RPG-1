// The line between two players (net.js). It serves the game's files and passes messages inside a match.
// It knows nothing about the game. One Match object per room, two seats, and nothing is stored but each seat's key.
const MAX=256*1024,RATE=60;
export default {
 async fetch(req,env){
  const url=new URL(req.url),m=url.pathname.match(/^\/room\/([\w-]{8,40})$/);
  if(!m)return env.ASSETS?env.ASSETS.fetch(req):new Response('Orange Alarm relay');
  if(req.headers.get('Upgrade')!=='websocket')return new Response('This address is for the game.',{status:426});
  return env.MATCH.get(env.MATCH.idFromName(m[1])).fetch(req)
 }
};
export class Match{
 constructor(state){this.state=state;this.counts=new Map()}
 async fetch(req){
  const q=new URL(req.url).searchParams,seat=q.get('seat')==='2'?'2':'1',key=(q.get('key')||'').slice(0,80),[client,server]=Object.values(new WebSocketPair());
  const held=await this.state.storage.get('seat'+seat);
  if(!key||held&&held!==key){server.accept();server.close(4001,'full');return new Response(null,{status:101,webSocket:client})}
  if(!held)await this.state.storage.put('seat'+seat,key);
  // The same player again, from a reload or a dropped line.
  for(const old of this.state.getWebSockets(seat))old.close(4000,'replaced');
  this.state.acceptWebSocket(server,[seat]);
  await this.state.storage.setAlarm(Date.now()+864e5);
  const other=this.other(seat);
  server.send(JSON.stringify({sys:other?'here':'alone'}));other?.send(JSON.stringify({sys:'here',fresh:true}));
  return new Response(null,{status:101,webSocket:client})
 }
 other(seat){return this.state.getWebSockets(seat==='1'?'2':'1').find(s=>s.readyState===1)}
 webSocketMessage(ws,text){
  if(typeof text!=='string'||text.length>MAX)return ws.close(1009,'too big');
  const now=Math.floor(Date.now()/1000),c=this.counts.get(ws);
  if(c?.at===now){if(++c.n>RATE)return ws.close(1008,'too many')}else this.counts.set(ws,{at:now,n:1});
  // Only this server speaks in its own name.
  if(text.startsWith('{"sys"'))return;
  this.other(this.state.getTags(ws)[0])?.send(text)
 }
 webSocketClose(ws){this.gone(ws)}
 webSocketError(ws){this.gone(ws)}
 gone(ws){
  this.counts.delete(ws);const [seat]=this.state.getTags(ws);
  if(!this.state.getWebSockets(seat).some(s=>s!==ws&&s.readyState===1))this.other(seat)?.send(JSON.stringify({sys:'gone'}))
 }
 // A day after the last time anyone joined, the room is forgotten.
 async alarm(){if(this.state.getWebSockets().length)await this.state.storage.setAlarm(Date.now()+864e5);else await this.state.storage.deleteAll()}
}
