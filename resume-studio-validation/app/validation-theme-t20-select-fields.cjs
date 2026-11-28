// T20 native select verification, synthetic fixtures only. No business selections serialized to preferences.
const {app,session,ipcMain}=require('electron'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.env.RESUME_STUDIO_DATA_DIR,out=process.env.RESUME_STUDIO_EVIDENCE_OUT,theme=process.env.T20_THEME;
const variants=['frame','panel','pill','typeahead','compact','floating'];
assert(root&&out&&path.basename(root).startsWith('synthetic-t20-select-')&&['classic','light','dark','highContrast'].includes(theme));assert(!fs.existsSync(root));fs.mkdirSync(root,{recursive:true});fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(root,'profile'));app.disableHardwareAcceleration();
const main=require('./dist-electron/main.cjs'),fixture=require('./runner-fixture.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const report={sourceSha:process.env.T20_EXPECTED_SHA,platform:process.platform,theme,rows:[],screenshots:[],checks:{},external:0};const write=()=>fs.writeFileSync(path.join(out,'select-fields.json'),JSON.stringify(report,null,2));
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
const state=s=>js(s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e),r=e.getBoundingClientRect();const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});const srgb=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return Array.from(ctx.getImageData(0,0,1,1).data)};return {fgRgb:srgb(c.color),bgRgb:srgb(c.backgroundColor),tag:e.tagName,type:e.type,variant:e.dataset.studioSkin||null,family:e.dataset.studioSkinFamily||null,...(e.type==='password'?{}:{value:e.value}),min:e.min,max:e.max,step:e.step,disabled:e.disabled,readOnly:e.readOnly,focus:e.matches(':focus-visible'),radius:c.borderRadius,padding:c.padding,border:c.borderColor,borderStyle:c.borderTopStyle,shadow:c.boxShadow,bg:c.backgroundColor,fg:c.color,image:c.backgroundImage,outline:c.outline,cursor:c.cursor,width:r.width,height:r.height,protected:!!e.closest('.a4-sheet,[data-studio-paper]'),scope:e.closest('[data-studio-surface][data-studio-theme]')?.dataset.studioTheme||null}},s);
const lum=a=>{assert(Array.isArray(a)&&a.length===4&&a[3]===255,'non-opaque color: '+JSON.stringify(a));return a.slice(0,3).map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((t,x,i)=>t+x*[.2126,.7152,.0722][i],0)};
function check(x,f,v){assert(x&&!x.protected&&x.scope===theme&&x.variant===v&&x.family===f&&x.width>0&&x.height>0);assert.equal(x.tag,'SELECT');assert.equal(x.type,'select-one');if(x.disabled)assert.equal(x.cursor,'not-allowed');else {x.contrast=(Math.max(lum(x.fgRgb),lum(x.bgRgb))+.05)/(Math.min(lum(x.fgRgb),lum(x.bgRgb))+.05);assert(x.contrast>=4.5,JSON.stringify(x))}return x}
const signature=x=>JSON.stringify([x.radius,x.padding,x.border,x.shadow,x.bg,x.image]);
const paper=()=>js(()=>{const e=document.querySelector('.a4-sheet');if(!e)throw Error('paper missing');const b=e.getBoundingClientRect(),r=n=>Math.round(n*1000)/1000;return JSON.stringify([e.innerText,...[e,...e.querySelectorAll('*')].map(x=>{const s=getComputedStyle(x),p=x.getBoundingClientRect();return [x.tagName,x.className?.baseVal??x.className,r(p.x-b.x),r(p.y-b.y),r(p.width),r(p.height),s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.lineHeight,s.border,s.transform]})])});
const source=async()=>JSON.stringify({doc:await main.store.getResume('runner-fixture'),master:await main.store.getResume('master'),ledger:await main.store.getApplications(),snapshots:await main.store.listSnapshots('runner-fixture')});




async function nativeText(selector,typed){
 await hit(await point(selector));await until('text focus',()=>js(s=>document.activeElement===document.querySelector(s),selector));
 win.webContents.sendInputEvent({type:'keyDown',keyCode:'A',modifiers:['control']});
 win.webContents.sendInputEvent({type:'keyUp',keyCode:'A',modifiers:['control']});
 await sleep(60);win.webContents.insertText(typed);await until('text entered',async()=>(await state(selector))?.value===typed);
}

async function openFact(){
 await nav('诊断优化');await click('AI 润色 Diff');
 const summary=await js(()=>{const e=[...document.querySelectorAll('summary')].find(x=>x.innerText.startsWith('本地事实资料库'));if(!e)return null;if(e.parentElement.open)return {open:true};e.scrollIntoView({block:'center',behavior:'instant'});const r=e.getBoundingClientRect(),x=Math.round(r.left+r.width/2),y=Math.round(r.top+r.height/2);return e.contains(document.elementFromPoint(x,y))?{x,y}:null});
 assert(summary);if(!summary.open)await hit(summary);
 await click('加载 / 刷新事实库');await until('fact ready',()=>js(s=>!!document.querySelector(s)&&!document.querySelector(s).disabled,factKind));
}
async function renderPair(name,doc){
 const pdf=await main.renderDocumentToPdf(doc),png=await main.renderDocumentToPng(doc);
 assert(pdf.subarray(0,5).toString()==='%PDF-'&&pdf.length>5000);assert(png.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))&&png.length>10000);
 const files=[];for(const [ext,buf] of [['pdf',pdf],['png',png]]){const filename='export-'+name+'.'+ext;fs.writeFileSync(path.join(out,filename),buf);files.push({filename,bytes:buf.length,sha256:sha(buf)})}
 report.exports[name]=files;write();
}

const nav=label=>click(label,'nav[aria-label="主导航"]');
const grouped=sample('分组下拉样例'),locked=sample('不可用下拉样例'),skin=sample('下拉选择皮肤'),sampleSearch=sample('筛选下拉样例选项');
const themePicker='select[aria-label="切换工作台主题"]',versionPicker='select[aria-label="快速切换简历版本"]',zoom='select[aria-label="画布缩放"]',moduleIcon='select[aria-label="新模块图标"]',font='select[aria-label="本机任意字体覆盖"]',fontSearch='input[aria-label="筛选本机字体选项"]';
const company='input[placeholder="单位/学校名称（必填）"]',careerStatus='select[aria-label="合成单位 状态"]',careerVersion='select[aria-label="关联本地简历版本"]',factKind='select[aria-label="事实类型"]',factTarget='select[aria-label="事实关联段落"]',profile='[aria-label="AI 模型中心"]',profileSelect=profile+' select[aria-label="当前模型档案"]';
const opt=s=>js(s=>{const e=document.querySelector(s);return {value:e.value,options:[...e.options].map(o=>({value:o.value,label:o.text,disabled:o.disabled,group:o.parentElement.tagName==='OPTGROUP'?o.parentElement.label:null})),multiple:e.multiple,size:e.size}},s);
const vals=async s=>(await opt(s)).options.map(o=>o.value);
async function ready(){await until('editor ready',()=>js(()=>document.querySelector('#basic-field-name')?.value==='演示候选人'&&document.querySelector('.studio-shell')?.getAttribute('aria-busy')==='false'))}
async function read(s,v){
 await until('select '+s,async()=>{const x=await state(s);return x&&x.width>0&&x.height>0&&x.variant===v});
 return check(await state(s),'select',v);
}
async function focusForKeyboard(s){
 // Programmatic focus is setup only; all resulting option changes use actual native key events.
 assert(await js(s=>{const e=document.querySelector(s);if(!e||e.disabled)return false;e.scrollIntoView({block:'center',behavior:'instant'});e.focus();return e===document.activeElement},s));
}
async function keySelect(s,code,value){
 await focusForKeyboard(s);await press(code);
 await until('native select '+code+' '+s,async()=>(await state(s))?.value===value);
}
async function stableOpen(){
 let old=null,n=0;await until('stable toolbar',async()=>{const pos=await js(()=>{const e=[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='组件外观'&&!b.disabled);if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height]});const now=JSON.stringify(pos);if(pos&&now===old)n++;else n=0;old=now;return n>=4},12000);await open();
}
async function forcedSelect(){
 const dbg=win.webContents.debugger;
 try{
  dbg.attach('1.3');await dbg.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});await until('forced colors active',()=>js(()=>matchMedia('(forced-colors: active)').matches));
  await focusForKeyboard(grouped);await press('Down');
  const result=await js((s,d)=>{const e=document.querySelector(s),l=document.querySelector(d),c=getComputedStyle(e),lc=getComputedStyle(l);return {forced:matchMedia('(forced-colors: active)').matches,shadow:c.boxShadow,image:c.backgroundImage,border:c.borderTopStyle,outline:c.outlineStyle,disabled:l.disabled,disabledColor:lc.color,focus:e.matches(':focus-visible'),value:e.value}},grouped,locked);
  assert(result.forced&&result.shadow==='none'&&result.image==='none'&&result.border==='solid'&&result.disabled&&result.focus&&result.outline==='solid');
  await capture('floating-forced-colors',grouped);return result;
 }finally{if(dbg.isAttached()){await dbg.sendCommand('Emulation.setEmulatedMedia',{features:[]});dbg.detach()}await until('forced colors restored',()=>js(()=>!matchMedia('(forced-colors: active)').matches))}
}
function inventory(){
 const ts=require('typescript'),found=[],missing=[],otherListboxes=[];let files=0;
 function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){if(e.name!=='templates')walk(p);continue}if(!e.name.endsWith('.tsx')||/\.(test|spec)\.tsx$/.test(e.name))continue;files++;const src=fs.readFileSync(p,'utf8'),f=ts.createSourceFile(p,src,ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);function visit(n){if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){const line=f.getLineAndCharacterOfPosition(n.getStart(f)).line+1,rel=path.relative(process.cwd(),p).replaceAll('\\','/');if(n.tagName.getText(f)==='select'){const marker=n.attributes.properties.some(a=>ts.isJsxSpreadAttribute(a)&&/fieldSkin\(\w+,\s*['"]select['"]\)/.test(a.expression.getText(f)));const row={file:rel,line,marked:marker};found.push(row);if(!marker)missing.push(row)}const role=n.attributes.properties.find(a=>ts.isJsxAttribute(a)&&a.name.getText(f)==='role');if(role&&role.initializer&&ts.isStringLiteral(role.initializer)&&['listbox','combobox'].includes(role.initializer.text))otherListboxes.push({file:rel,line,role:role.initializer.text})}ts.forEachChild(n,visit)}visit(f)}}walk(path.join(process.cwd(),'src'));return {files,found,missing,otherListboxes};
}
async function run(){
 report.exports={};report.profileWrites=[];report.factWrites=[];report.inventory=inventory();write();
 assert.equal(report.inventory.missing.length,0,JSON.stringify(report.inventory.missing));assert.equal(report.inventory.found.length,38,JSON.stringify(report.inventory.found));
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_d,cb)=>{report.external++;write();cb({cancel:true})});
 global.fetch=async()=>{report.external++;write();throw Error('unexpected external request')};
 assert(process.env.T20_EXPECTED_SHA&&/^[a-f0-9]{40}$/.test(process.env.T20_EXPECTED_SHA));
 const doc={...fixture,globalSettings:{...fixture.globalSettings,customFontFamily:'KaiTi'}};
 await main.store.saveResume('master',{...doc,id:'synthetic-t20-master',title:'合成母库'});await main.store.saveResume('runner-fixture',doc);
 await main.registerAssetProtocol();const register=ipcMain.handle.bind(ipcMain);
 ipcMain.handle=(channel,handler)=>register(channel,async(...args)=>{if(/^ai:.*(save|activate|create|remove|delete|update|test)/i.test(channel)){report.profileWrites.push(channel);write()}if(/^facts:(add|link|revoke)$/.test(channel)){report.factWrites.push(channel);write()}return handler(...args)});main.registerIpcHandlers();ipcMain.handle=register;
 win=await main.createMainWindow();win.show();win.focus();await ready();
 await until('stable native size',async()=>{if(win.isMaximized())win.unmaximize();win.setContentSize(1440,900);await sleep(300);return !win.isMaximized()&&JSON.stringify(win.getContentSize())==='[1440,900]'},10000);
 await select(themePicker,theme);await until('theme ready',async()=>(await state(field))?.scope===theme);await js(()=>document.fonts.ready.then(()=>true));await sleep(500);
 await nav('求职面试');await nativeText(company,'合成单位');await click('记一笔');await until('ledger entry',async()=>JSON.stringify(await main.store.getApplications()).includes('合成单位'),20000);
 await until('status visible',()=>js(s=>!!document.querySelector(s),careerStatus));const initialStatus=await state(careerStatus),initialStatusOptions=await opt(careerStatus);assert.equal(initialStatus.value,'applied');
 await nav('样式底色');await until('font options',()=>js(s=>document.querySelector(s)?.options.length>12,font));
 const initialFontOptions=await vals(font);assert(initialFontOptions.includes('KaiTi')&&initialFontOptions.includes('SimSun'));
 await nav('内容编辑');await ready();const before=await source(),baseline=sha(await paper());assert.equal(await prefs(),null);
 await renderPair('baseline',await main.store.getResume('runner-fixture'));
 const sigs=new Set();
 for(const v of variants){
  const row={variant:v,controls:[],sample:{},checks:{}},old=await prefs();
  await stableOpen();await select(skin,v);assert.equal(await prefs(),old);
  const g=await read(grouped,v),l=await read(locked,v),options=await opt(grouped);
  assert.equal(g.value,'alpha');assert(l.disabled);assert.equal(l.borderStyle,'dashed');assert.equal(options.multiple,false);assert.equal(options.size,0);assert.deepEqual(options.options.map(o=>[o.value,o.group,o.disabled]),[['alpha','第一组',false],['beta','第一组',false],['gamma','第二组',false],['delta','第二组',true]]);
  row.sample={grouped:g,locked:l,options};sigs.add(signature(g));
  await keySelect(grouped,'Down','beta');await keySelect(grouped,'Down','gamma');await keySelect(grouped,'Down','gamma');await keySelect(grouped,'Up','beta');
  assert((await state(grouped)).focus);row.checks.nativeKeyboard=true;row.checks.disabledSkipped=true;
  await press('Tab');assert(await js(s=>document.activeElement!==document.querySelector(s)&&!document.activeElement.disabled,locked));
  await capture(v+'-grouped',grouped);
  if(v==='typeahead'){
   await nativeText(sampleSearch,'ＧＡＭＭＡ');assert.deepEqual(await vals(grouped),['beta','gamma']);assert.equal((await state(grouped)).value,'beta');
   await keySelect(grouped,'Down','gamma');await nativeText(sampleSearch,'zzq-no-match');assert.deepEqual(await vals(grouped),['gamma']);assert.equal((await state(grouped)).value,'gamma');
   row.checks.sampleSearch=true;await capture('sample-search-no-match',sampleSearch);
  }
  if(v==='floating')row.forced=await forcedSelect();
  await click('应用组件外观',dialog);await close();assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:5,skins:{button:'inherit',icon:'inherit',select:v}});
  for(const sel of [themePicker,versionPicker,zoom,moduleIcon,'select[aria-label="头像相框样式"]','select[aria-label="照片底衬色"]'])row.controls.push({selector:sel,...await read(sel,v)});
  await capture(v+'-editor-header',versionPicker);await capture(v+'-editor-icon',moduleIcon);
  await nav('样式底色');const fontState=await read(font,v);row.controls.push({selector:font,...fontState});assert.equal(fontState.value,'KaiTi');
  if(v==='typeahead'){
   await nativeText(fontSearch,'宋体');const matches=await vals(font);assert(matches.includes('KaiTi')&&matches.includes('SimSun')&&matches.length<initialFontOptions.length);assert.equal((await state(font)).value,'KaiTi');
   await capture('font-search-matches',fontSearch);await nativeText(fontSearch,'zzq-no-match');assert.deepEqual(await vals(font),['','KaiTi']);assert.equal((await state(font)).value,'KaiTi');
   await capture('font-search-no-match',fontSearch);assert.equal(await source(),before);row.checks.fontSearch=true;
  }else assert(await js(s=>!document.querySelector(s),fontSearch));
  await capture(v+'-fonts',font);
  await nav('求职面试');const st=await read(careerStatus,v);row.controls.push({selector:careerStatus,...st},{selector:careerVersion,...await read(careerVersion,v)});
  assert.equal(st.bg,initialStatus.bg);assert.equal(st.fg,initialStatus.fg);assert.equal(st.value,initialStatus.value);assert.deepEqual(await opt(careerStatus),initialStatusOptions);row.checks.statusSemantic=true;
  await capture(v+'-career-status',careerStatus);
  await click('面试追问');const practice='select[aria-label="面试练习依据"]';row.controls.push({selector:practice,...await read(practice,v)});await capture(v+'-practice',practice);
  await click('自荐信 / 话术');const letter='select[aria-label="自荐信页眉风格"]';row.controls.push({selector:letter,...await read(letter,v)});await capture(v+'-letter',letter);
  await nav('版本母库');await click('对比版本 / 历史快照');
  const compare='[data-studio-region="version-compare-dialog"]',target=compare+' select[aria-label="对照来源"]',kind=compare+' select[aria-label="差异类型"]';
  row.controls.push({selector:target,...await read(target,v)});await click('读取并对比',compare);row.controls.push({selector:kind,...await read(kind,v)});await capture(v+'-compare',target);
  await until('comparison focus recovered',()=>js(s=>!!document.querySelector(s)?.contains(document.activeElement),compare));
  await press('Escape');await until('compare closed',()=>js(s=>!document.querySelector(s),compare));
  await openFact();row.controls.push({selector:factKind,...await read(factKind,v)},{selector:factTarget,...await read(factTarget,v)});
  await keySelect(factKind,'Home','experience');assert(await js(()=>[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='确认保存事实')?.disabled));
  await capture(v+'-fact-kind',factKind);
  const cfg=await js(s=>[...document.querySelectorAll(s+' button')].find(b=>['去配置','已启用 · 修改','收起设置'].includes(b.innerText.trim()))?.innerText.trim(),profile);
  if(cfg!=='收起设置')await click(cfg,profile);
  row.controls.push({selector:profileSelect,...await read(profileSelect,v)});await capture(v+'-profile',profileSelect);
  await nav('内容编辑');await ready();assert.equal(await source(),before,'style or draft wrote source');assert.equal(sha(await paper()),baseline,'paper geometry changed');
  assert(await js(()=>!document.querySelector('.a4-sheet [data-studio-skin],[data-studio-paper] [data-studio-skin]')));
  row.checks.sourcePaperIsolation=true;report.rows.push(row);write();
 }
 assert.equal(sigs.size,6);
 // Real local draft and zoom interactions through native keys, not synthetic select changes.
 const iconValues=await vals(moduleIcon),originalIcon=(await state(moduleIcon)).value,otherIcon=iconValues.find(x=>x!==originalIcon);assert(otherIcon);
 const firstIcon=iconValues[0];await keySelect(moduleIcon,'Home',firstIcon);await keySelect(moduleIcon,'Down',iconValues[1]);assert.equal(await source(),before);
 const zoomBefore=(await state(zoom)).value;assert.equal(zoomBefore,'auto');await keySelect(zoom,'Down','0.75');await capture('native-zoom-75',zoom);await keySelect(zoom,'Home','auto');await until('auto paper restored',async()=>sha(await paper())===baseline);assert.equal(await source(),before);
 await stableOpen();await select(sample('日期时间皮肤'),'calendar');await select(sample('单行文本皮肤'),'soft');await select(sample('数字输入皮肤'),'raised');await click('应用组件外观',dialog);await close();
 const mixed={schemaVersion:5,skins:{button:'inherit',icon:'inherit',text:'soft',number:'raised',date:'calendar',select:'floating'}};assert.deepEqual(JSON.parse(await prefs()),mixed);assert.equal(await source(),before);await renderPair('mixed',await main.store.getResume('runner-fixture'));
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('renderer reload watchdog')),30000);win.webContents.once('did-finish-load',()=>{clearTimeout(timer);resolve()});win.webContents.reload()});await ready();
 assert.deepEqual(JSON.parse(await prefs()),mixed);assert.equal((await state(versionPicker)).variant,'floating');assert.equal((await state('#basic-field-birthDate')).variant,'calendar');assert.equal((await state(field)).variant,'soft');
 await until('compact native size',async()=>{win.setContentSize(1100,760);await sleep(250);return JSON.stringify(win.getContentSize())==='[1100,760]'},10000);
 await nav('求职面试');report.narrow={size:win.getContentSize(),status:await read(careerStatus,'floating')};await capture('narrow-career-status',careerStatus);
 await nav('内容编辑');await stableOpen();await capture('narrow-grouped-sample',grouped);await select(skin,'inherit');await click('应用组件外观',dialog);await close();
 assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:4,skins:{button:'inherit',icon:'inherit',text:'soft',number:'raised',date:'calendar'}});assert.equal((await state(versionPicker)).variant,null);
 await until('restore size',async()=>{win.setContentSize(1440,900);await sleep(250);return JSON.stringify(win.getContentSize())==='[1440,900]'},10000);
 await stableOpen();await select(sample('单行文本皮肤'),'inherit');await select(sample('数字输入皮肤'),'inherit');await select(sample('日期时间皮肤'),'inherit');await click('应用组件外观',dialog);await close();
 assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:1,skins:{button:'inherit',icon:'inherit'}});assert.equal(await source(),before);await until('paper restored',async()=>sha(await paper())===baseline);await renderPair('restored',await main.store.getResume('runner-fixture'));

 // Explicit native business choice, after the appearance-only isolation checks:
 // restore synthetic ledger values and verify all non-revision fields are unchanged.
 await stableOpen();await select(skin,'floating');await click('应用组件外观',dialog);await close();
 await nav('求职面试');const ledgerBefore=await main.store.getApplications(),statusBefore=await opt(careerStatus);
 const original=statusBefore.value,index=statusBefore.options.findIndex(o=>o.value===original),next=statusBefore.options.slice(index+1).find(o=>!o.disabled);
 assert(next);await keySelect(careerStatus,'Down',next.value);
 const savedStatus=async()=>{const ledger=await main.store.getApplications();return ledger.applications.find(a=>a.company==='合成单位')?.status};
 await until('actual ledger status committed',async()=>await savedStatus()===next.value,20000);await capture('native-ledger-status-changed',careerStatus);
 await keySelect(careerStatus,'Up',original);await until('actual ledger status restored',async()=>await savedStatus()===original,20000);
 const ledgerAfter=await main.store.getApplications(),cleanLedger=l=>{const a=JSON.parse(JSON.stringify(l));delete a.revision;delete a.updatedAt;for(const item of a.applications)if(item.company==='合成单位')delete item.updatedAt;return a};
 assert.deepEqual(cleanLedger(ledgerAfter),cleanLedger(ledgerBefore));report.explicitLedger={from:original,to:next.value,restored:await savedStatus(),unrelatedFieldsEqual:true};
 await nav('内容编辑');await ready();await stableOpen();await select(skin,'typeahead');await click('应用组件外观',dialog);await close();
 await nav('样式底色');await nativeText(fontSearch,'SimSun');const fontCandidates=await vals(font);assert(fontCandidates.indexOf('KaiTi')>=0&&fontCandidates[fontCandidates.indexOf('KaiTi')+1]==='SimSun');assert.equal((await state(font)).value,'KaiTi');
 await keySelect(font,'Down','SimSun');const savedFont=async()=>(await main.store.getResume('runner-fixture')).globalSettings.customFontFamily;
 await until('font choice committed',async()=>await savedFont()==='SimSun',20000);await capture('native-font-choice',font);
 await nativeText(fontSearch,'KaiTi');const restoreCandidates=await vals(font);assert(restoreCandidates.indexOf('SimSun')>0&&restoreCandidates[restoreCandidates.indexOf('SimSun')-1]==='KaiTi');await keySelect(font,'Up','KaiTi');
 await until('font choice restored',async()=>await savedFont()==='KaiTi',20000);await nav('内容编辑');await ready();
 await stableOpen();await select(skin,'inherit');await click('应用组件外观',dialog);await close();assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:1,skins:{button:'inherit',icon:'inherit'}});
 const restoredSource=JSON.parse(await source()),originalSource=JSON.parse(before);delete restoredSource.doc.updatedAt;delete originalSource.doc.updatedAt;restoredSource.ledger=cleanLedger(restoredSource.ledger);originalSource.ledger=cleanLedger(originalSource.ledger);
 assert.deepEqual(restoredSource,originalSource);report.explicitFont={from:'KaiTi',to:'SimSun',restored:await savedFont(),unrelatedFieldsEqual:true};
 assert.deepEqual(report.profileWrites,[]);assert.deepEqual(report.factWrites,[]);assert.equal(report.external,0);
 report.checks={explicitLedgerSelection:true,explicitFontSelection:true,distinctSix:true,nativeKeyboard:true,disabledOption:true,actualFontSearch:true,semanticStatus:true,sourceIsolation:true,actualExportPairs:true,forcedColors:true,compact:true,reload:true,independentRestore:true,staticCoverage:true,noExternalNetwork:true};
 report.complete=true;write();
}
app.whenReady().then(run).then(()=>{clearTimeout(watchdog);app.exit(0)}).catch(async e=>{clearTimeout(watchdog);report.error=String(e.message||e);write();console.error(e.stack||report.error);try{if(win&&!win.isDestroyed())await capture('failure-state')}catch{}app.exit(1)});
