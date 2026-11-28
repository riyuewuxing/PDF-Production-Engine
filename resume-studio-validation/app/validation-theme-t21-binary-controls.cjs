// T21 native binary-control verification, synthetic fixtures only.
const {app,session,ipcMain}=require('electron'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.env.RESUME_STUDIO_DATA_DIR,out=process.env.RESUME_STUDIO_EVIDENCE_OUT,theme=process.env.T21_THEME;
const variants=['frame','panel','pill','typeahead','compact','floating'];
assert(root&&out&&path.basename(root).startsWith('synthetic-t21-binary-')&&['classic','light','dark','highContrast'].includes(theme));assert(!fs.existsSync(root));fs.mkdirSync(root,{recursive:true});fs.mkdirSync(out,{recursive:true});app.setPath('userData',path.join(root,'profile'));app.disableHardwareAcceleration();
const main=require('./dist-electron/main.cjs'),fixture=require('./runner-fixture.json');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const report={sourceSha:process.env.T21_EXPECTED_SHA,platform:process.platform,theme,rows:[],screenshots:[],checks:{},external:0};const write=()=>fs.writeFileSync(path.join(out,'binary-controls.json'),JSON.stringify(report,null,2));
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

const switches=['track','square','pill','split','icon','line'],checks=['square','soft','outline','card','marker','compact'];
const sw=sample('设置开关样例'),cb=sample('复选确认样例'),swSkin=sample('开关皮肤'),cbSkin=sample('复选框皮肤');
function binaryInventory(){
 const ts=require('typescript'),found=[],missing=[],other=[],radios=[];let files=0;
 function walk(dir){for(const entry of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,entry.name);if(entry.isDirectory()){if(entry.name!=='templates')walk(p);continue}if(!entry.name.endsWith('.tsx')||/\.(test|spec)\.tsx$/.test(entry.name))continue;files++;
 const f=ts.createSourceFile(p,fs.readFileSync(p,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX);
 function visit(n){if(ts.isJsxOpeningElement(n)||ts.isJsxSelfClosingElement(n)){const rel=path.relative(process.cwd(),p).replaceAll('\\','/'),line=f.getLineAndCharacterOfPosition(n.getStart(f)).line+1;
 const attr=name=>n.attributes.properties.find(a=>ts.isJsxAttribute(a)&&a.name.getText(f)===name);
 const literal=name=>{const a=attr(name);return a?.initializer&&ts.isStringLiteral(a.initializer)?a.initializer.text:null};
 if(n.tagName.getText(f)==='input'&&literal('type')==='checkbox'){const marker=n.attributes.properties.filter(a=>ts.isJsxSpreadAttribute(a)).map(a=>a.expression.getText(f)).map(x=>x.match(/^fieldSkin\(\w+,\s*['"](switch|checkbox)['"]\)$/)).find(Boolean);const row={file:rel,line,family:marker?.[1]||null,workshop:rel.endsWith('ComponentSkinWorkshop.tsx')};found.push(row);if(!marker)missing.push(row)}
 if(n.tagName.getText(f)==='input'&&literal('type')==='radio')radios.push({file:rel,line,marked:n.attributes.properties.some(a=>ts.isJsxSpreadAttribute(a)&&/fieldSkin\(\w+,\s*['"](?:switch|checkbox)['"]\)/.test(a.expression.getText(f)))});
 if(['switch','checkbox'].includes(literal('role')))other.push({file:rel,line,role:literal('role')});
 }ts.forEachChild(n,visit)}visit(f)}}walk(path.join(process.cwd(),'src'));return {files,found,missing,other,radios};
}
const binaryState=s=>js(s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e),b=getComputedStyle(e,'::before'),a=getComputedStyle(e,'::after'),label=e.closest('label'),l=label?getComputedStyle(label):null,r=e.getBoundingClientRect();const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});const rgba=color=>{ctx.clearRect(0,0,1,1);ctx.fillStyle=color;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data]};
 return {tag:e.tagName,type:e.type,checked:e.checked,disabled:e.disabled,indeterminate:e.indeterminate,variant:e.dataset.studioSkin||null,family:e.dataset.studioSkinFamily||null,scope:e.closest('[data-studio-surface][data-studio-theme]')?.dataset.studioTheme||null,protected:!!e.closest('.a4-sheet,[data-studio-paper]'),appearance:c.appearance,width:r.width,height:r.height,fg:rgba(c.color),bg:rgba(c.backgroundColor),border:rgba(c.borderTopColor),borderWidth:c.borderWidth,borderStyle:c.borderStyle,radius:c.borderRadius,shadow:c.boxShadow,image:c.backgroundImage,focus:e.matches(':focus-visible'),outline:c.outlineStyle,cursor:c.cursor,labelOutline:l?.outlineStyle,labelRadius:l?.borderRadius,before:{content:b.content,width:b.width,height:b.height,left:b.insetInlineStart,radius:b.borderRadius,background:b.backgroundColor},after:{content:a.content,width:a.width,height:a.height,border:a.borderWidth,transform:a.transform}}},s);
const contrast=(a,b)=>(Math.max(lum(a),lum(b))+.05)/(Math.min(lum(a),lum(b))+.05);
function binaryCheck(x,f,v){assert(x&&!x.protected&&x.scope===theme&&x.tag==='INPUT'&&x.type==='checkbox'&&x.family===f&&x.variant===v&&x.width>=16&&x.height>=16&&x.appearance==='none',JSON.stringify(x));if(x.disabled){assert.equal(x.cursor,'not-allowed');assert(x.borderStyle.includes('dashed'))}else{x.contrast=contrast(x.fg,x.bg);assert(x.contrast>=3,JSON.stringify(x));if(x.checked&&f==='checkbox')assert.notEqual(x.after.content,'none')}return x}
const bs=async(s,f,v)=>{await until('binary '+s,async()=>{const x=await binaryState(s);return x?.variant===v&&x.width>0&&x.height>0});return binaryCheck(await binaryState(s),f,v)};
const binarySignature=x=>JSON.stringify([x.width,x.height,x.borderWidth,x.radius,x.shadow,x.image,x.labelOutline,x.labelRadius,x.before,x.after]);
async function toggle(s,value){await focusForKeyboard(s);await press('Space');await until('native binary toggle '+s,async()=>(await binaryState(s))?.checked===value);assert((await binaryState(s)).focus)}
async function labelProbe(text,id){const selector='[data-t21-probe='+JSON.stringify(id)+']';await until('business label '+text,()=>js((text,id)=>{const l=[...document.querySelectorAll('label')].find(l=>l.textContent.trim()===text&&l.querySelector('input[type="checkbox"]')&&l.getClientRects().length);const e=l?.querySelector('input[type="checkbox"]');if(!e)return false;e.dataset.t21Probe=id;return true},text,id));return selector}
async function forcedBinary(){const dbg=win.webContents.debugger;try{dbg.attach('1.3');await dbg.sendCommand('Emulation.setEmulatedMedia',{features:[{name:'forced-colors',value:'active'}]});await until('forced colors on',()=>js(()=>matchMedia('(forced-colors: active)').matches));await focusForKeyboard(sw);await press('Tab');for(const s of [sw,cb]){const x=await binaryState(s);assert.equal(x.appearance,'auto');assert.equal(x.before.content,'none');assert.equal(x.after.content,'none')}await capture('forced-colors-binary',sw)}finally{if(dbg.isAttached()){await dbg.sendCommand('Emulation.setEmulatedMedia',{features:[]});dbg.detach()}await until('forced colors restored',()=>js(()=>!matchMedia('(forced-colors: active)').matches))}}
async function run(){
 report.exports={};report.profileWrites=[];report.factWrites=[];report.inventory=binaryInventory();write();
 assert.equal(report.inventory.files,42);assert.equal(report.inventory.missing.length,0,JSON.stringify(report.inventory.missing));assert.equal(report.inventory.found.length,46);assert.equal(report.inventory.found.filter(x=>!x.workshop&&x.family==='switch').length,11);assert.equal(report.inventory.found.filter(x=>!x.workshop&&x.family==='checkbox').length,29);assert.equal(report.inventory.radios.length,2);assert(report.inventory.radios.every(x=>!x.marked));assert.equal(report.inventory.other.length,0);
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*']},(_d,done)=>{report.external++;write();done({cancel:true})});global.fetch=async()=>{report.external++;write();throw Error('unexpected external request')};
 assert(process.env.T21_EXPECTED_SHA&&/^[a-f0-9]{40}$/.test(process.env.T21_EXPECTED_SHA));
 const doc={...fixture};await main.store.saveResume('master',{...doc,id:'synthetic-t21-master',title:'合成母库'});await main.store.saveResume('runner-fixture',doc);
 await main.registerAssetProtocol();const register=ipcMain.handle.bind(ipcMain);
 ipcMain.handle=(channel,handler)=>register(channel,async(...args)=>{if(/^ai:.*(save|activate|create|remove|delete|update|test)/i.test(channel))report.profileWrites.push(channel);if(/^facts:(add|link|revoke)$/.test(channel))report.factWrites.push(channel);return handler(...args)});main.registerIpcHandlers();ipcMain.handle=register;
 win=await main.createMainWindow();win.show();win.focus();await ready();
 await until('stable native size',async()=>{if(win.isMaximized())win.unmaximize();win.setContentSize(1440,900);await sleep(300);return !win.isMaximized()&&JSON.stringify(win.getContentSize())==='[1440,900]'},10000);
 await select(themePicker,theme);await until('theme ready',async()=>(await state(field))?.scope===theme);await js(()=>document.fonts.ready.then(()=>true));await sleep(400);
 const before=await source(),baseline=sha(await paper());assert.equal(await prefs(),null);await renderPair('baseline',await main.store.getResume('runner-fixture'));
 const swSigs=new Set(),cbSigs=new Set();
 for(let i=0;i<6;i++){
  const sv=switches[i],cv=checks[i],row={switch:sv,checkbox:cv,states:[],business:[]},old=await prefs();
  await stableOpen();await select(swSkin,sv);await select(cbSkin,cv);assert.equal(await prefs(),old);
  const so=await bs(sw,'switch',sv),co=await bs(cb,'checkbox',cv);assert(!so.checked&&!co.checked);swSigs.add(binarySignature(so));cbSigs.add(binarySignature(co));row.states.push(so,co);
  for(const [label,f,v,wanted] of [['禁用开启样例','switch',sv,true],['禁用关闭样例','switch',sv,false],['禁用已选样例','checkbox',cv,true],['禁用未选样例','checkbox',cv,false]]){const x=await bs(sample(label),f,v);assert(x.disabled&&x.checked===wanted);row.states.push(x)}
  await capture(sv+'-'+cv+'-unchecked',sw);await toggle(sw,true);await toggle(cb,true);const son=await bs(sw,'switch',sv),con=await bs(cb,'checkbox',cv);assert.notEqual(son.before.left,so.before.left);assert.notEqual(con.after.content,'none');row.states.push(son,con);await capture(sv+'-'+cv+'-checked',cb);
  await focusForKeyboard(cb);await press('Tab');assert(await js(()=>!document.activeElement.disabled));
  if(i===5)await forcedBinary();
  await click('应用组件外观',dialog);await close();assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:6,skins:{button:'inherit',icon:'inherit',switch:sv,checkbox:cv}});
  await nav('样式底色');const style=await labelProbe('显示 297mm 单页红线警戒标尺','page-guide');row.business.push(await bs(style,'switch',sv));await capture(sv+'-style-switch',style);
  await openFact();const local=await labelProbe('显示其他版本及孤立记录（仅本地管理，不可直接外发）','fact-filter');const consent=await labelProbe('允许今后逐次选择此外发事实（默认关闭）','fact-consent');
  const l=await bs(local,'switch',sv),c=await bs(consent,'checkbox',cv);assert(!c.checked);await toggle(local,!l.checked);await toggle(local,l.checked);await toggle(consent,true);assert(await js(()=>[...document.querySelectorAll('button')].find(b=>b.innerText.trim()==='确认保存事实')?.disabled));await capture(cv+'-fact-consent',consent);await toggle(consent,false);row.business.push(l,c);
  await nav('内容编辑');await ready();assert.equal(await source(),before,'appearance or draft wrote source');assert.equal(sha(await paper()),baseline,'paper geometry changed');assert(await js(()=>!document.querySelector('.a4-sheet [data-studio-skin],[data-studio-paper] [data-studio-skin]')));
  report.rows.push(row);write();
 }
 assert.equal(swSigs.size,6);assert.equal(cbSigs.size,6);
 await stableOpen();await select(sample('下拉选择皮肤'),'floating');await click('应用组件外观',dialog);await close();const mixed={schemaVersion:6,skins:{button:'inherit',icon:'inherit',select:'floating',switch:'line',checkbox:'compact'}};assert.deepEqual(JSON.parse(await prefs()),mixed);
 await renderPair('mixed',await main.store.getResume('runner-fixture'));assert.equal(await source(),before);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('renderer reload watchdog')),30000);win.webContents.once('did-finish-load',()=>{clearTimeout(timer);resolve()});win.webContents.reload()});await ready();assert.deepEqual(JSON.parse(await prefs()),mixed);
 await until('compact native size',async()=>{win.setContentSize(1100,760);await sleep(250);return JSON.stringify(win.getContentSize())==='[1100,760]'},10000);
 await stableOpen();await capture('narrow-binary',cb);await select(swSkin,'inherit');await click('应用组件外观',dialog);await close();assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:6,skins:{button:'inherit',icon:'inherit',select:'floating',checkbox:'compact'}});
 await stableOpen();await select(cbSkin,'inherit');await click('应用组件外观',dialog);await close();assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:5,skins:{button:'inherit',icon:'inherit',select:'floating'}});
 await stableOpen();await select(sample('下拉选择皮肤'),'inherit');await click('应用组件外观',dialog);await close();assert.deepEqual(JSON.parse(await prefs()),{schemaVersion:1,skins:{button:'inherit',icon:'inherit'}});
 await until('restore size',async()=>{win.setContentSize(1440,900);await sleep(250);return JSON.stringify(win.getContentSize())==='[1440,900]'},10000);await until('paper restored',async()=>sha(await paper())===baseline);assert.equal(await source(),before);await renderPair('restored',await main.store.getResume('runner-fixture'));
 assert.deepEqual(report.profileWrites,[]);assert.deepEqual(report.factWrites,[]);assert.equal(report.external,0);
 report.checks={independentSix:true,keyboard:true,disabled:true,realFactDraft:true,realStyleObservation:true,sourceIsolation:true,actualExportPairs:true,forcedColors:true,compact:true,reload:true,independentRestore:true,staticCoverage:true,noExternalNetwork:true};report.complete=true;write();
}
app.whenReady().then(run).then(()=>{clearTimeout(watchdog);app.exit(0)}).catch(async e=>{clearTimeout(watchdog);report.error=String(e.message||e);write();console.error(e.stack||report.error);try{if(win&&!win.isDestroyed())await capture('failure-state')}catch{}app.exit(1)});
