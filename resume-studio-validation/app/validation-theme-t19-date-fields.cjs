// T18 synthetic native secret and number skin verification. Never serialize password values.
const {app,session,ipcMain}=require('electron'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.env.RESUME_STUDIO_DATA_DIR,out=process.env.RESUME_STUDIO_EVIDENCE_OUT,theme=process.env.T19_THEME;
const variants=['frame','calendar','segmented','soft','compact','double'];
assert(root&&out&&path.basename(root).startsWith('synthetic-t19-date-')&&['classic','light','dark','highContrast'].includes(theme));assert(!fs.existsSync(root));fs.mkdirSync(root,{recursive:true});fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(root,'profile'));app.disableHardwareAcceleration();
const main=require('./dist-electron/main.cjs'),fixture=require('./runner-fixture.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const report={sourceSha:process.env.T19_EXPECTED_SHA,platform:process.platform,theme,rows:[],screenshots:[],checks:{},external:0};const write=()=>fs.writeFileSync(path.join(out,'date-fields.json'),JSON.stringify(report,null,2));
const watchdog=setTimeout(()=>{report.error='global watchdog';write();app.exit(2)},360000);
let win;const js=(fn,...args)=>win.webContents.executeJavaScript('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')');
async function until(label,fn,ms=12000){const end=Date.now()+ms;while(Date.now()<end){if(await fn())return;await sleep(80)}throw Error('timeout '+label)}
const dialog='dialog[aria-label="组件外观工坊"]',field='#basic-field-name',area='textarea[data-studio-control="true"]',key='resume-studio-ui-component-skins-v1';
const prefs=()=>js(k=>localStorage.getItem(k),key),modal=()=>js(s=>document.querySelector(s)?.matches(':modal')||false,dialog);
async function hit(p){assert(p,'native hit test');win.webContents.sendInputEvent({type:'mouseMove',...p});win.webContents.sendInputEvent({type:'mouseDown',button:'left',clickCount:1,...p});await sleep(45);win.webContents.sendInputEvent({type:'mouseUp',button:'left',clickCount:1,...p});await sleep(80)}
const point=s=>js(s=>{const e=document.querySelector(s);if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return e.contains(document.elementFromPoint(x,y))?{x,y}:null},s);
async function click(label,scope='body'){const p=await js((l,s)=>{const e=[...document.querySelectorAll(s+' button')].find(e=>e.innerText.trim()===l&&!e.disabled&&e.getClientRects().length);if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return e.contains(document.elementFromPoint(x,y))?{x,y}:null},label,scope);await hit(p)}
const open=async()=>{await click('组件外观');await until('modal',modal)},close=async()=>until('close',async()=>!(await modal()));
async function select(s,v){assert(await js((s,v)=>{const e=document.querySelector(s);if(!e||!Array.from(e.options).some(o=>o.value===v))return false;Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value').set.call(e,v);e.dispatchEvent(new Event('change',{bubbles:true}));return true},s,v));await until('selection',()=>js((s,v)=>document.querySelector(s)?.value===v,s,v))}
async function press(keyCode){win.webContents.sendInputEvent({type:'keyDown',keyCode});await sleep(40);win.webContents.sendInputEvent({type:'keyUp',keyCode});await sleep(90)}
async function capture(name,selector){if(selector)await js(s=>document.querySelector(s)?.scrollIntoView({block:'center',behavior:'instant'}),selector);await js(()=>document.fonts.ready.then(()=>true));await sleep(200);const img=await win.webContents.capturePage();assert(!img.isEmpty());const png=img.toPNG(),filename=name+'.png';assert(!report.screenshots.some(s=>s.filename===filename),'duplicate screenshot '+filename);assert(png.length>10000);fs.writeFileSync(path.join(out,filename),png);report.screenshots.push({filename,width:img.getSize().width,height:img.getSize().height,sha256:sha(png)});write()}
const sample=(label)=>dialog+' [aria-label='+JSON.stringify(label)+']';
const state=s=>js(s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e),r=e.getBoundingClientRect();return {tag:e.tagName,type:e.type,variant:e.dataset.studioSkin||null,family:e.dataset.studioSkinFamily||null,...(e.type==='password'?{}:{value:e.value}),min:e.min,max:e.max,step:e.step,disabled:e.disabled,readOnly:e.readOnly,focus:e.matches(':focus-visible'),radius:c.borderRadius,border:c.borderColor,shadow:c.boxShadow,bg:c.backgroundColor,fg:c.color,image:c.backgroundImage,outline:c.outline,cursor:c.cursor,width:r.width,height:r.height,protected:!!e.closest('.a4-sheet,[data-studio-paper]'),scope:e.closest('[data-studio-surface][data-studio-theme]')?.dataset.studioTheme||null}},s);
const lum=s=>{const a=s.match(/[\d.]+/g)?.map(Number);assert(a&&a.length>=3);return a.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((t,x,i)=>t+x*[.2126,.7152,.0722][i],0)};
function check(x,f,v){assert(x&&!x.protected&&x.scope===theme&&x.variant===v&&x.family===f&&x.width>0&&x.height>0);assert.equal(x.tag,'INPUT');assert(['text','date','datetime-local','time','month','week'].includes(x.type));if(x.disabled)assert.equal(x.cursor,'not-allowed');else {x.contrast=(Math.max(lum(x.fg),lum(x.bg))+.05)/(Math.min(lum(x.fg),lum(x.bg))+.05);assert(x.contrast>=4.5,JSON.stringify(x))}return x}
const signature=x=>JSON.stringify([x.radius,x.border,x.shadow,x.bg,x.image]);
const paper=()=>js(()=>{const e=document.querySelector('.a4-sheet');if(!e)throw Error('paper missing');const b=e.getBoundingClientRect(),r=n=>Math.round(n*1000)/1000;return JSON.stringify([e.innerText,...[e,...e.querySelectorAll('*')].map(x=>{const s=getComputedStyle(x),p=x.getBoundingClientRect();return [x.tagName,x.className?.baseVal??x.className,r(p.x-b.x),r(p.y-b.y),r(p.width),r(p.height),s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.lineHeight,s.border,s.transform]})])});
const source=async()=>JSON.stringify({doc:await main.store.getResume('runner-fixture'),master:await main.store.getResume('master'),ledger:await main.store.getApplications(),snapshots:await main.store.listSnapshots('runner-fixture')});




const nav=label=>click(label,'nav[aria-label="主导航"]');
const dateSample=sample('自由日期样例'),nativeDate=sample('原生日期样例'),nativeTime=sample('原生时间样例'),nativeDT=sample('原生日期时间样例'),disabled=sample('不可用日期样例'),readonly=sample('只读日期样例');
const birth='#basic-field-birthDate',interview='[aria-label="合成单位 面试时间"]',period='[aria-label="时间范围（可选）"]',importRegion='[data-studio-region="resume-import-dialog"]';
async function ready(){await until('editor ready',()=>js(()=>document.querySelector('#basic-field-name')?.value==='演示候选人'&&document.querySelector('.studio-shell')?.getAttribute('aria-busy')==='false'))}
async function read(s,v,type){
 await until('date '+s,async()=>{const x=await state(s);return x&&x.width>0&&x.height>0&&x.variant===v});
 const x=check(await state(s),'date',v);assert.equal(x.type,type);return x;
}
async function nativeText(selector,typed){
 await hit(await point(selector));await until('text focus',()=>js(s=>document.activeElement===document.querySelector(s),selector));
 win.webContents.sendInputEvent({type:'keyDown',keyCode:'A',modifiers:['control']});
 win.webContents.sendInputEvent({type:'keyUp',keyCode:'A',modifiers:['control']});
 await sleep(60);win.webContents.insertText(typed);await until('text entered',async()=>(await state(selector))?.value===typed);
}

async function nativeArrow(selector){
 const old=await state(selector);
 const hitPoint=await js(s=>{const e=document.querySelector(s);e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect(),x=Math.round(r.left+Math.min(20,r.width/4)),y=Math.round(r.top+r.height/2);return e.contains(document.elementFromPoint(x,y))?{x,y}:null},selector);
 await hit(hitPoint);await until('native segmented input focus',()=>js(s=>document.activeElement===document.querySelector(s),selector));
 await press('Up');await until('native arrow changes segment',()=>js((s,v)=>{const e=document.querySelector(s);return e.value!==v&&e.validity.valid},selector,old.value));
 const changed=(await state(selector)).value;
 await press('Down');await until('native arrow returns exact value',()=>js((s,v)=>document.querySelector(s)?.value===v,selector,old.value));
 return {type:old.type,before:old.value,afterUp:changed,afterDown:(await state(selector)).value};
}
async function stableOpen(){
 await until('editor saved status',()=>js(()=>document.body.innerText.includes('已保存至本地硬盘')),20000);
 let previous=null,stable=0;
 await until('toolbar anchor stable',async()=>{
  const x=await js(()=>{const e=[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='组件外观'&&!b.disabled);if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});
  const now=JSON.stringify(x);if(x&&now===previous)stable++;else stable=0;previous=now;return stable>=4;
 },12000);
 await open();
}
async function forcedDate(){
 const dbg=win.webContents.debugger;
 try{
  dbg.attach('1.3');await dbg.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});
  await until('forced colors active',()=>js(()=>matchMedia('(forced-colors: active)').matches));
  const data=await js((n,f)=>{const e=document.querySelector(n),free=document.querySelector(f);e.value='2031-01-01';const c=getComputedStyle(e),fc=getComputedStyle(free);return {invalid:!e.validity.valid,border:c.borderTopStyle,shadow:c.boxShadow,image:c.backgroundImage,freeImage:fc.backgroundImage,forced:matchMedia('(forced-colors: active)').matches}},nativeDate,dateSample);
  assert.deepEqual(data,{invalid:true,border:'dashed',shadow:'none',image:'none',freeImage:'none',forced:true});await capture('calendar-forced-colors',nativeDate);
  assert(await js(s=>{const e=document.querySelector(s);e.value='2026-11-28';return e.validity.valid},nativeDate));
  return data;
 }finally{if(dbg.isAttached()){await dbg.sendCommand('Emulation.setEmulatedMedia',{features:[]});dbg.detach();}await until('forced colors restored',()=>js(()=>!matchMedia('(forced-colors: active)').matches));}
}
async function expand(label){
 const sel='button[aria-label='+JSON.stringify('展开'+label)+']';
 if(await js(s=>!!document.querySelector(s),sel))await hit(await point(sel));
 await until('expanded '+label,()=>js(l=>!!document.querySelector('button[aria-label='+JSON.stringify('折叠'+l)+']'),label));
}
async function openEditorDates(){
 for(const x of ['基本信息','教育经历','工作经历','项目经历','合成栏目'])await expand(x);
}
async function allEditorDates(v){
 const result=await js(()=>[...document.querySelectorAll('input[data-studio-skin-family="date"]')].map(x=>({value:x.value,type:x.type,skin:x.dataset.studioSkin,scope:x.closest('[data-studio-surface][data-studio-theme]')?.dataset.studioTheme})));
 assert.equal(result.length,7);assert(result.every(x=>x.type==='text'&&x.skin===v&&x.scope===theme));
 assert.deepEqual(result.map(x=>x.value),['2000年春','2022.09','2025.06','2025.09','2026.06','2025.04','待定']);
 return result;
}
async function openFact(){
 await nav('诊断优化');await click('AI 润色 Diff');
 const summary=await js(()=>{const e=[...document.querySelectorAll('summary')].find(x=>x.innerText.startsWith('本地事实资料库'));if(!e)return null;if(e.parentElement.open)return {open:true};e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return e.contains(document.elementFromPoint(x,y))?{x,y}:null});
 assert(summary);if(!summary.open)await hit(summary);
 await click('加载 / 刷新事实库');await until('fact ready',()=>js(s=>!!document.querySelector(s)&&!document.querySelector(s).disabled,period));
}
async function renderPair(name,doc){
 const pdf=await main.renderDocumentToPdf(doc),png=await main.renderDocumentToPng(doc);
 assert(pdf.subarray(0,5).toString()==='%PDF-'&&pdf.length>5000);assert(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&png.length>10000);
 const files=[];for(const [ext,buf] of [['pdf',pdf],['png',png]]){const filename='export-'+name+'.'+ext;fs.writeFileSync(path.join(out,filename),buf);files.push({filename,bytes:buf.length,sha256:sha(buf)})}
 report.exports[name]=files;write();
}
async function importReview(v){
 await nav('版本母库');
 const input='input[accept=".txt,.md,.markdown,text/plain,text/markdown"]';
 assert(await js(s=>{const e=document.querySelector(s);if(!e)return false;const f=new File(['姓名：合成候选人\n出生日期：2000-01\n教育经历\n合成大学\n专业技能\n合成技能'],'synthetic-t19.txt',{type:'text/plain'}),dt=new DataTransfer();dt.items.add(f);e.files=dt.files;e.dispatchEvent(new Event('change',{bubbles:true}));return true},input));
 await until('import review',()=>js(s=>!!document.querySelector(s),importRegion),20000);
 const sel=importRegion+' input[data-studio-skin-family="date"]';
 const x=await read(sel,v,'text');
 await nativeText(sel,'2000年春（待核）');
 assert(await js(s=>[...document.querySelectorAll(s+' button')].find(b=>b.innerText.trim()==='创建为新简历版本')?.disabled,importRegion));
 await capture(v+'-import-date',sel);await click('取消',importRegion);await until('import canceled',()=>js(s=>!document.querySelector(s),importRegion));return x;
}
async function run(){
 report.exports={};report.factWrites=0;
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_d,cb)=>{report.external++;write();cb({cancel:true})});
 global.fetch=async()=>{report.external++;write();throw Error('unexpected external request')};
 assert(process.env.T19_EXPECTED_SHA&&/^[a-f0-9]{40}$/.test(process.env.T19_EXPECTED_SHA));
 const doc={...fixture,basic:{...fixture.basic,birthDate:'2000年春'},menuSections:[...fixture.menuSections,{id:'custom-date',title:'合成栏目',order:6}],customData:{'custom-date':[{id:'synthetic-item',title:'合成记录',dateRange:'待定',description:'合成内容'}]}};
 await main.store.saveResume('master',{...doc,id:'synthetic-t19-master',title:'合成母库'});await main.store.saveResume('runner-fixture',doc);
 await main.registerAssetProtocol();const register=ipcMain.handle.bind(ipcMain);
 ipcMain.handle=(channel,handler)=>register(channel,async(...args)=>{if(/^facts:(add|link|revoke)$/.test(channel)){report.factWrites++;write()}return handler(...args)});main.registerIpcHandlers();ipcMain.handle=register;
 win=await main.createMainWindow();win.show();win.focus();await ready();
 await until('stable native size',async()=>{if(win.isMaximized())win.unmaximize();win.setContentSize(1440,900);await sleep(300);return !win.isMaximized()&&JSON.stringify(win.getContentSize())==='[1440,900]'},10000);
 await select('select[aria-label="切换工作台主题"]',theme);await until('theme ready',async()=>(await state(field))?.scope===theme);await js(()=>document.fonts.ready.then(()=>true));await sleep(500);
 await nav('求职面试');const company='input[placeholder="单位/学校名称（必填）"]';
 await nativeText(company,'合成单位');await click('记一笔');await until('interview created',()=>js(s=>!!document.querySelector(s),interview));
 await nativeText(interview,'2026-11-28 14:30');await until('ledger date persisted',async()=>JSON.stringify(await main.store.getApplications()).includes('2026-11-28 14:30'),20000);
 await nav('内容编辑');await ready();await openEditorDates();
 const before=await source(),baseline=sha(await paper());assert.equal(await prefs(),null);
 await renderPair('baseline',await main.store.getResume('runner-fixture'));
 const signatures=new Set(),nativeSignatures=new Set();
 for(const v of variants){
  const row={variant:v,samples:[],editor:[],other:[]},old=await prefs();
  await open();await select(sample('日期时间皮肤'),v);
  assert.equal(await prefs(),old);
  for(const [sel,type] of [[dateSample,'text'],[nativeDate,'date'],[nativeDT,'datetime-local'],[nativeTime,'time'],[disabled,'text'],[readonly,'text']])row.samples.push(await read(sel,v,type));
  signatures.add(signature(row.samples[0]));nativeSignatures.add(signature(row.samples[1]));
  assert.equal(row.samples[0].value,'2022.09—至今');assert.equal(row.samples[1].value,'2026-11-28');assert.equal(row.samples[1].min,'2020-01-01');assert.equal(row.samples[1].max,'2030-12-31');
  assert(row.samples[4].disabled&&row.samples[5].readOnly);
  await nativeText(dateSample,'2024年秋—至今');await capture(v+'-free-date',dateSample);
  row.nativeArrows=[];for(const sel of [nativeDate,nativeDT,nativeTime])row.nativeArrows.push(await nativeArrow(sel));
  await hit(await point(nativeDate));await capture(v+'-native-calendar',nativeDate);
  // Native date range validation is checked via the HTMLInputElement value setter (not OS picker simulation).
  const invalid=await js(s=>{const e=document.querySelector(s);e.value='2031-01-01';const c=getComputedStyle(e);return {type:e.type,over:e.validity.rangeOverflow,valid:e.validity.valid,borderStyle:c.borderTopStyle}},nativeDate);
  assert.deepEqual(invalid,{type:'date',over:true,valid:false,borderStyle:'dashed'});row.invalid=invalid;await capture(v+'-invalid-native-date',nativeDate);
  assert(await js(s=>{const e=document.querySelector(s);e.value='2026-11-28';return e.validity.valid},nativeDate));
  if(v==='calendar')row.forced=await forcedDate();
  await click('应用组件外观',dialog);await close();assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:4,skins:{button:'inherit',icon:'inherit',date:v}});
  await openEditorDates();row.editor=await allEditorDates(v);row.other.push(await read(birth,v,'text'));
  assert.equal((await state(field)).variant,null);await capture(v+'-birth',birth);
  await capture(v+'-education','input[placeholder="开始时间"]');
  await nav('求职面试');const i=await read(interview,v,'text');assert.equal(i.value,'2026-11-28 14:30');row.other.push(i);await capture(v+'-interview',interview);
  row.other.push(await importReview(v));
  await openFact();const f=await read(period,v,'text');row.other.push(f);
  await nativeText(period,'2024年春—至今');
  assert(await js(()=>[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='确认保存事实')?.disabled));
  await capture(v+'-fact',period);await nav('内容编辑');await ready();
  assert.equal(await source(),before,'skin or unconfirmed draft wrote source');assert.equal(sha(await paper()),baseline,'paper changed');
  assert(await js(()=>!document.querySelector('.a4-sheet [data-studio-skin],[data-studio-paper] [data-studio-skin]')));
  report.rows.push(row);write();
 }
 assert.equal(signatures.size,6);assert.equal(nativeSignatures.size,6);
 await renderPair('date',await main.store.getResume('runner-fixture'));
 // Native user edit and persisted restoration of a free-form date.
 await nativeText(birth,'2000年（待核）');await until('birth persisted',async()=>(await main.store.getResume('runner-fixture')).basic.birthDate==='2000年（待核）',20000);
 await nativeText(birth,'2000年春');await until('birth restored',async()=>(await main.store.getResume('runner-fixture')).basic.birthDate==='2000年春',20000);
 // Stable toolbar is required after autosave; no synthetic click or bypass.
 await stableOpen();await select(sample('日期时间皮肤'),'calendar');await select(sample('数字输入皮肤'),'raised');await select(sample('单行文本皮肤'),'soft');await click('应用组件外观',dialog);await close();
 const mixed={schemaVersion:4,skins:{button:'inherit',icon:'inherit',text:'soft',number:'raised',date:'calendar'}};
 assert.deepEqual(JSON.parse(await prefs()),mixed);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('renderer reload watchdog')),30000);win.webContents.once('did-finish-load',()=>{clearTimeout(timer);resolve()});win.webContents.reload()});await ready();
 assert.deepEqual(JSON.parse(await prefs()),mixed);assert.equal((await state(birth)).variant,'calendar');assert.equal((await state(field)).variant,'soft');assert.equal((await state('input[type=number][min="50"][max="180"]')).variant,'raised');
 await until('compact native size',async()=>{win.setContentSize(1100,760);await sleep(250);return JSON.stringify(win.getContentSize())==='[1100,760]'},10000);
 await nav('求职面试');const compact=await read(interview,'calendar','text');assert.equal(compact.value,'2026-11-28 14:30');await capture('narrow-interview',interview);
 await nav('内容编辑');await open();await capture('narrow-date-workshop',nativeDT);
 const compactNative=await read(nativeDT,'calendar','datetime-local');assert(compactNative.width>100);
 report.compact={size:win.getContentSize(),interview:compact,native:compactNative};await select(sample('日期时间皮肤'),'inherit');await click('应用组件外观',dialog);await close();
 assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:3,skins:{button:'inherit',icon:'inherit',text:'soft',number:'raised'}});
 await until('restore native size',async()=>{win.setContentSize(1440,900);await sleep(250);return JSON.stringify(win.getContentSize())==='[1440,900]'},10000);
 await stableOpen();await select(sample('数字输入皮肤'),'inherit');await select(sample('单行文本皮肤'),'inherit');await click('应用组件外观',dialog);await close();
 assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:1,skins:{button:'inherit',icon:'inherit'}});assert.equal((await state(birth)).variant,null);assert.equal(sha(await paper()),baseline);
 await renderPair('restored',await main.store.getResume('runner-fixture'));
 const a=JSON.parse(await source()),b=JSON.parse(before);delete a.doc.updatedAt;delete b.doc.updatedAt;assert.deepEqual(a,b);
 assert.equal(report.external,0);assert.equal(report.factWrites,0);report.checks={nativeKeyboardSegments:true,emulatedForcedColors:true,mixedPreferenceReload:true,compactNative:true,sixDistinct:true,nativeRange:true,actualDateFields:true,freeTextPersistence:true,ledgerIsolation:true,approvalIsolation:true,inheritRestore:true,paperIsolation:true,actualExports:true,noExternalNetwork:true};report.complete=true;write();
}
app.whenReady().then(run).then(()=>{clearTimeout(watchdog);app.exit(0)}).catch(async e=>{clearTimeout(watchdog);report.error=String(e.message||e);write();console.error(e.stack||report.error);try{if(win&&!win.isDestroyed())await capture('failure-state')}catch{}app.exit(1)});
