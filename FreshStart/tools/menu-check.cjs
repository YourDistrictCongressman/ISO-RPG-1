const assert=require('node:assert/strict');
const fs=require('node:fs');
const elements={showAllUnits:{type:"checkbox"},clearFog:{type:'checkbox'},autoContact:{type:'checkbox'},godMode:{type:'checkbox'},hideCheats:{},enemyVision:{type:'checkbox'},bonusOpen:{type:'checkbox'},fps:{type:"checkbox"},kids:{type:'checkbox'},speed:{},volume:{},page:{},art:{append(frame){this.frame=frame}},foot:{}};
global.window={matchMedia:()=>({matches:true,addEventListener(){}}),addEventListener(){}};
const document={createElement:()=>({classList:{contains:()=>false},setAttribute(){},getAttribute(k){return this[k]},remove(){}}),body:{classList:{toggle(){}}},getElementById:id=>elements[id]};
const location={hash:''};
let pending;
global.setTimeout=fn=>pending=fn;
global.clearTimeout=()=>pending=null;
const localStorage={getItem(){return null},setItem(){}};
const first=new Function('document','location','localStorage','let onhashchange,onkeydown;'+fs.readFileSync('quality.js','utf8')+fs.readFileSync('menu.js','utf8')+';return menu')(document,location,localStorage);
assert(elements.page.innerHTML.includes('Tutorial')&&!elements.art.frame);
const start=pending;
location.hash='#settings';first();assert.equal(pending,start);
pending();
const frame=elements.art.frame;
location.hash='#campaign';first();assert.equal(elements.art.frame,frame);
location.hash='#settings';first();
assert(elements.art.frame.src.includes('live=1')&&elements.art.frame.src.includes('freeze=1'));
assert(!fs.readFileSync('index.html','utf8').includes('dry-creek.png'));
elements.kids.checked=true;elements.kids.oninput();
elements.fps.checked=true;elements.fps.oninput();
// Five switches of the FPS counter bring out the cheats.
assert(!elements.page.innerHTML.includes('God mode'));
for(let i=0;i<4;i++)elements.fps.oninput();
assert(elements.page.innerHTML.includes('God mode'));
elements.enemyVision.checked=true;elements.enemyVision.oninput();
elements.bonusOpen.checked=true;elements.bonusOpen.oninput();
location.hash='';first();assert(elements.page.innerHTML.includes('Bonus Content'));location.hash='#settings';first();
elements.hideCheats.onclick();location.hash='';first();assert(!elements.page.innerHTML.includes('Bonus Content'));location.hash='#settings';first();assert(!elements.page.innerHTML.includes('God mode'));
localStorage.getItem=()=>JSON.stringify({cheats:true,kids:true,fps:true,enemyVision:true,clearFog:true,autoContact:true});
const render=new Function('document','location','localStorage','let onhashchange,onkeydown;'+fs.readFileSync('quality.js','utf8')+fs.readFileSync('menu.js','utf8')+';return menu')(document,location,localStorage);
for(const view of ['campaign','select'])for(const team of ['Texans','Blue','Green']){
 location.hash='#'+view+'/'+team;render();
 const html=elements.page.innerHTML;
 if(view==='campaign'){
  assert.equal(html.includes('New campaign'),team==='Texans');
  assert.equal(html.includes('coming soon'),team!=='Texans');
  assert(!html.includes('battle=true')&&!html.includes('mission=range'));continue
 }
 assert(html.includes('UNIVERSAL MAPS'));
 const ids=[...html.matchAll(/&mission=([a-z]+)"><b>/g)].map(m=>m[1]);
 assert.deepEqual(ids,team==='Texans'?['dry','ambush','ranch','rail','base','locks','porch','airfield','radar','harbor']:[]);
 if(team==='Texans')assert(html.includes('fps=true&kids=true')&&html.includes('enemyVision=true')&&html.includes('clearFog=true')&&html.includes('autoContact=true'));
 assert(!html.includes('battle=true'));
 if(team==='Texans')assert(html.includes('reachLine=true'));
 assert.equal((html.match(/<b>/g)||[]).length,10);
 assert.equal(html.includes('>Dry Creekbed</a>')||html.includes('</b>Dry Creekbed</a>'),team==='Texans')
}
localStorage.getItem=()=>'rail';location.hash='#campaign';render();assert(elements.page.innerHTML.includes('Continue · Dead Freight'));
location.hash='#tutorial';render();assert(elements.page.innerHTML.includes('mission=range&tutorial=1'));
location.hash='';render();assert(elements.page.innerHTML.includes('&mission=range"><b>04</b>Test Range</a>'));
// Bonus Content appears once the campaign has been won.
const plain=won=>{localStorage.getItem=k=>k==='oa.bonus'&&won?'1':null;return new Function('document','location','localStorage','let onhashchange,onkeydown;'+fs.readFileSync('quality.js','utf8')+fs.readFileSync('menu.js','utf8')+';return menu')(document,location,localStorage)};
plain(false)();assert(!elements.page.innerHTML.includes('Bonus Content')&&elements.page.innerHTML.includes('<b>04</b>Test Range'));
location.hash='#bonus';plain(false)();assert(!elements.page.innerHTML.includes('mission=bigfoot'));
location.hash='';plain(true)();assert(elements.page.innerHTML.includes('<b>04</b>Bonus Content')&&elements.page.innerHTML.includes('<b>05</b>Test Range'));
location.hash='#bonus';plain(true)();assert(elements.page.innerHTML.includes('&mission=bigfoot"'));
// Browsers keep an old copy of the game unless every build number moves with the version.
{const text=fs.readFileSync('menu.js','utf8'),version=text.match(/OA  \/  ([\d.]+)/)[1],builds=[...text.matchAll(/build=(\d+)/g)].map(m=>m[1]);
 assert(builds.length>1&&builds.every(b=>b===version.replace(/\./g,'')),'build= must match '+version+' in menu.js: '+builds);
 assert(fs.readFileSync('README.md','utf8').split('\n')[0].endsWith('v'+version),'README.md has another version')}
console.log('Menu checks passed')
