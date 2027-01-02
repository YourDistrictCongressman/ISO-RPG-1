// Run from FreshStart after node tools/build.cjs. Uses the in-game portrait camera.
const fs=require('node:fs'),http=require('node:http'),os=require('node:os'),path=require('node:path');
const {spawn}=require('node:child_process');
const html=fs.readFileSync('mission.html','utf8').replace('document.body.replaceChildren(sheet);return',`
 sheet.toBlob(blob=>fetch('/strip',{method:'POST',body:blob}));return`);
let browser;
const server=http.createServer((req,res)=>{
 if(req.url==='/?mission=range&portrait=1&strip=1'){
  res.setHeader('Content-Type','text/html');res.end(html);return
 }
 if(/^\/models\/[\w-]+\.js$/.test(req.url)){
  res.setHeader('Content-Type','text/javascript');res.end(fs.readFileSync(req.url.slice(1)));return
 }
 if(req.url!=='/strip'||req.method!=='POST'||req.headers.origin!==origin){res.writeHead(404).end();return}
 const data=[];
 req.on('data',b=>data.push(b));req.on('end',()=>{
  const png=Buffer.concat(data);
  if(png.length<1000000||png.readUInt32BE(16)!==4096||png.readUInt32BE(20)!==3072)throw Error('Bad sheet');
  fs.writeFileSync('art/rattler.png',png);console.log('Exported 64 frames',png.length);
  res.end();server.close();browser.kill();clearTimeout(timeout)
 })
});
let origin;
const timeout=setTimeout(()=>{browser?.kill();server.close();process.exitCode=1;console.error('Render timeout')},150000);
server.listen(0,'127.0.0.1',()=>{
 origin='http://127.0.0.1:'+server.address().port;
 browser=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',
 ['--headless=new','--disable-background-networking','--no-first-run','--enable-unsafe-swiftshader',
 '--user-data-dir='+path.join(os.tmpdir(),'orange-alarm-portrait'),origin+'/?mission=range&portrait=1&strip=1'],
 {windowsHide:true,stdio:'ignore'})
});