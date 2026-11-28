// @vitest-environment jsdom
import {useState} from 'react';
import {cleanup,fireEvent,render,screen,within} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {COMPONENT_SKINS_KEY,DEFAULT_COMPONENT_SKINS,DATE_VARIANTS,applyComponentSkins,readComponentSkins,fieldSkin,equalSkins} from './componentSkins';
import {StudioThemeProvider,useStudioTheme} from './StudioThemeProvider';
import {ComponentSkinWorkshop} from './ComponentSkinWorkshop';
import {BasicInfoEditor} from '../components/Editor/BasicInfoEditor';
import {SectionItemsEditor} from '../components/Editor/SectionItemsEditor';
import {PdfImportModal} from '../components/Versions/PdfImportModal';
import {FactBankPane} from '../components/Diagnose/FactBankPane';
import {ResumeDocumentSchema,type ResumeDocument} from '../schema/resumeSchema';
import type {PdfImportDraft} from '../lib/pdfResumeImporter';
const base={button:'solid',icon:'round',text:'soft',number:'raised'} as const;
const enc=(schemaVersion:number,skins:unknown)=>JSON.stringify({schemaVersion,skins});
const doc=()=>ResumeDocumentSchema.parse({id:'synthetic-date',title:'Synthetic',templateId:'minimal-ats',createdAt:'2026-01-01',updatedAt:'2026-01-01',
 basic:{name:'合成姓名',birthDate:'2000年春'},
 menuSections:[{id:'basic',title:'基本信息',order:0},{id:'education',title:'教育经历',order:1},{id:'experience',title:'工作经历',order:2},{id:'projects',title:'项目经历',order:3},{id:'custom-test',title:'合成栏目',order:4}],
 education:[{id:'edu',school:'合成学校',startDate:'2022.09',endDate:'至今'}],
 experience:[{id:'exp',company:'合成机构',startDate:'2024年春',endDate:'2025年末'}],
 projects:[{id:'proj',name:'合成项目',date:'2023—2024'}],customData:{'custom-test':[{id:'item',title:'合成记录',dateRange:'待定'}]},globalSettings:{}});
const imported:PdfImportDraft={title:'合成导入',name:'合成候选',jobTitle:'合成岗位',phone:'',email:'',location:'',birthDate:'2000年春',employmentStatus:'',educationText:'',experienceText:'',projectsText:'',skillsText:'',selfEvaluationText:'',honorsText:'',rawText:'合成原文',unclassifiedText:'合成待核对',sourceKind:'docx'};
function Change(){const {selectSkins}=useStudioTheme();return <button type="button" onClick={()=>selectSkins({...DEFAULT_COMPONENT_SKINS,text:'gradient',date:'double'})}>切换日期皮肤</button>}
function Editor(){const [d,setD]=useState<ResumeDocument>(doc);return <><BasicInfoEditor basic={d.basic} onChange={basic=>setD(p=>({...p,basic}))}/>{d.menuSections.slice(1).map(section=><SectionItemsEditor key={section.id} document={d} section={section} onChange={setD}/>)}<Change/><output data-testid="source">{JSON.stringify(d)}</output></>}
beforeEach(()=>{
 localStorage.clear();
 Object.defineProperty(HTMLDialogElement.prototype,'showModal',{configurable:true,value:function(this:HTMLDialogElement){this.setAttribute('open','')}});
 Object.defineProperty(HTMLDialogElement.prototype,'close',{configurable:true,value:function(this:HTMLDialogElement){this.removeAttribute('open');this.dispatchEvent(new Event('close'))}});
});
afterEach(()=>{cleanup();localStorage.clear()});
describe('date preference is independent and backward compatible',()=>{
 it.each(DATE_VARIANTS)('accepts V4 %s and downgrades to the original V3',date=>{
  const old=enc(3,base);localStorage.setItem(COMPONENT_SKINS_KEY,old);
  expect(readComponentSkins(localStorage).skins).toEqual(base);expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBe(old);
  const next=applyComponentSkins(localStorage,{...base,date},old)!;expect(next.saved).toBe(true);expect(next.basis).toBe(enc(4,{...base,date}));
  expect(fieldSkin(next.skins,'date')).toEqual({'data-studio-skin-family':'date','data-studio-skin':date});
  expect(fieldSkin(next.skins,'number')).toEqual({'data-studio-skin-family':'number','data-studio-skin':'raised'});
  expect(applyComponentSkins(localStorage,{...base,date:'inherit'},next.basis)?.basis).toBe(old);
  expect(equalSkins(base,{...base,date:'inherit'})).toBe(true);
 });
 it.each([enc(1,{button:'solid',icon:'round',date:'frame'}),enc(2,{button:'solid',icon:'round',text:'soft',date:'inherit'}),enc(3,{...base,date:'frame'}),enc(4,{...base,date:'inherit'}),enc(4,{...base,date:'unknown'}),enc(4,{...base,date:null}),enc(5,{...base,date:'frame'}),enc(4,{...base,date:'frame',actualDate:'2026-01-01'})])('preserves an invalid or future source',raw=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,raw);
  expect(readComponentSkins(localStorage).state).toBe('invalid');
  expect(applyComponentSkins(localStorage,{...DEFAULT_COMPONENT_SKINS,date:'frame'},raw)?.saved).toBe(false);
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBe(raw);
 });
});
describe('semantic date fields preserve free text and native behavior',()=>{
 it.each(DATE_VARIANTS)('styles all seven editor date fields as %s without conversion',date=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,enc(4,{...DEFAULT_COMPONENT_SKINS,date}));
  const view=render(<StudioThemeProvider><Editor/></StudioThemeProvider>);
  const inputs=Array.from(view.container.querySelectorAll<HTMLInputElement>('input[data-studio-skin-family="date"]'));
  expect(inputs).toHaveLength(7);
  expect(inputs.map(e=>e.value)).toEqual(['2000年春','2022.09','至今','2024年春','2025年末','2023—2024','待定']);
  for(const e of inputs){expect(e.type).toBe('text');expect(e).toHaveAttribute('data-studio-skin',date);}
  const start=inputs[1]!;
  fireEvent.change(start,{target:{value:'2022年秋—待确认'}});
  start.focus();start.setSelectionRange(2,6);const before=screen.getByTestId('source').textContent;
  fireEvent.click(screen.getByText('切换日期皮肤'));
  expect(view.container.querySelectorAll('input[data-studio-skin-family="date"]')[1]).toBe(start);
  expect(document.activeElement).toBe(start);expect(start.selectionStart).toBe(2);expect(start.selectionEnd).toBe(6);expect(start.value).toBe('2022年秋—待确认');
  expect(screen.getByTestId('source').textContent).toBe(before);expect(start).toHaveAttribute('data-studio-skin','double');
  expect(screen.getByLabelText('姓名')).toHaveAttribute('data-studio-skin-family','text');
 });
 it.each(DATE_VARIANTS)('styles import and fact draft dates without granting approval: %s',date=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,enc(4,{...DEFAULT_COMPONENT_SKINS,date}));
  const onCreate=vi.fn(async()=>{}),onBank=vi.fn();
  const view=render(<StudioThemeProvider><PdfImportModal draft={imported} onCancel={()=>{}} onCreateVersion={onCreate}/><FactBankPane document={doc()} slug="synthetic" blocks={[]} keys={[]} bank={{schemaVersion:1,revision:'synthetic',records:[]}} selected={[]} locked={false} onBank={onBank} onSelected={()=>{}} onBusy={()=>{}} onFlush={async()=>{}} getRevision={()=>'synthetic'}/><Change/></StudioThemeProvider>);
  const dialog=screen.getByRole('dialog'),birth=within(dialog).getByDisplayValue('2000年春') as HTMLInputElement;
  const period=screen.getByLabelText('时间范围（可选）') as HTMLInputElement;
  for(const e of [birth,period]){expect(e.type).toBe('text');expect(e).toHaveAttribute('data-studio-skin-family','date');expect(e).toHaveAttribute('data-studio-skin',date);}
  expect(period.maxLength).toBe(200);
  fireEvent.change(birth,{target:{value:'2000年（待核）'}});
  fireEvent.change(period,{target:{value:'2024年春—至今'}});
  fireEvent.click(screen.getByText('切换日期皮肤'));
  expect(birth.value).toBe('2000年（待核）');expect(period.value).toBe('2024年春—至今');
  expect(within(dialog).getByRole('button',{name:'创建为新简历版本'})).toBeDisabled();
  expect(screen.getByRole('button',{name:'确认保存事实',hidden:true})).toBeDisabled();
  expect(onCreate).not.toHaveBeenCalled();expect(onBank).not.toHaveBeenCalled();expect(imported.birthDate).toBe('2000年春');
  expect(view.container.querySelector('input[aria-label="数值（可选）"]')).not.toHaveAttribute('data-studio-skin');
 });
 it.each(DATE_VARIANTS)('native samples retain type, value, min/max and disabled/readonly with %s',date=>{
  render(<StudioThemeProvider><ComponentSkinWorkshop/></StudioThemeProvider>);fireEvent.click(screen.getByText('组件外观'));
  const free=screen.getByLabelText('自由日期样例') as HTMLInputElement,native=screen.getByLabelText('原生日期样例') as HTMLInputElement,dt=screen.getByLabelText('原生日期时间样例') as HTMLInputElement,time=screen.getByLabelText('原生时间样例') as HTMLInputElement;
  fireEvent.change(free,{target:{value:'2024年春—至今'}});fireEvent.change(native,{target:{value:'2031-01-01'}});
  fireEvent.change(screen.getByLabelText('日期时间皮肤'),{target:{value:date}});
  expect(screen.getByLabelText('自由日期样例')).toBe(free);expect(free.value).toBe('2024年春—至今');expect(native.type).toBe('date');expect(native.validity.rangeOverflow).toBe(true);expect(native.min).toBe('2020-01-01');expect(native.max).toBe('2030-12-31');
  expect(dt.type).toBe('datetime-local');expect(dt.value).toBe('2026-11-28T14:30');expect(time.type).toBe('time');expect(time.value).toBe('14:30');
  expect(screen.getByLabelText('不可用日期样例')).toBeDisabled();expect(screen.getByLabelText('只读日期样例')).toHaveAttribute('readonly');
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBeNull();fireEvent.click(screen.getByText('应用组件外观'));
  expect(readComponentSkins(localStorage).skins).toEqual({...DEFAULT_COMPONENT_SKINS,date});
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).not.toContain('2024');
 });
});
