// @vitest-environment jsdom
import {useState} from 'react';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {COMPONENT_SKINS_KEY,DEFAULT_COMPONENT_SKINS,SWITCH_VARIANTS,CHECKBOX_VARIANTS,applyComponentSkins,readComponentSkins,fieldSkin,equalSkins} from './componentSkins';
import {StudioThemeProvider,useStudioTheme} from './StudioThemeProvider';
import {ComponentSkinWorkshop} from './ComponentSkinWorkshop';
import {StyleAndColorPane} from '../components/Style/StyleAndColorPane';
import {FactBankPane} from '../components/Diagnose/FactBankPane';
import {GlobalSettingsSchema,ResumeDocumentSchema} from '../schema/resumeSchema';
import {apiClient} from '../lib/apiClient';
const base={button:'solid',icon:'round',text:'soft',date:'double',select:'frame'} as const;
const enc=(schemaVersion:number,skins:unknown)=>JSON.stringify({schemaVersion,skins});
const cases=[...SWITCH_VARIANTS.map(s=>['switch',s] as const),...CHECKBOX_VARIANTS.map(s=>['checkbox',s] as const)];
beforeEach(()=>{
 localStorage.clear();
 Object.defineProperty(HTMLDialogElement.prototype,'showModal',{configurable:true,value:function(this:HTMLDialogElement){this.setAttribute('open','')}});
 Object.defineProperty(HTMLDialogElement.prototype,'close',{configurable:true,value:function(this:HTMLDialogElement){this.removeAttribute('open');this.dispatchEvent(new Event('close'))}});
 vi.spyOn(apiClient,'listSystemFonts').mockResolvedValue({fonts:['Synthetic'],source:'fallback',note:'synthetic'});
});
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks()});
describe('binary preference contract',()=>{
 it.each(cases)('V6 %s/%s independently round trips V5', (family,variant)=>{
  const old=enc(5,base);localStorage.setItem(COMPONENT_SKINS_KEY,old);
  expect(readComponentSkins(localStorage).skins).toEqual(base);expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBe(old);
  const next=applyComponentSkins(localStorage,{...base,[family]:variant},old)!;
  expect(next.saved).toBe(true);expect(next.basis).toBe(enc(6,{...base,[family]:variant}));
  expect(fieldSkin(next.skins,family)).toEqual({'data-studio-skin-family':family,'data-studio-skin':variant});
  expect(fieldSkin(next.skins,family==='switch'?'checkbox':'switch')).toEqual({});
  expect(applyComponentSkins(localStorage,{...base,[family]:'inherit'},next.basis)?.basis).toBe(old);
  expect(equalSkins(base,{...base,[family]:'inherit'})).toBe(true);
 });
 it('retains the other family and independent preexisting skins when resetting one',()=>{
  const old=enc(5,base);localStorage.setItem(COMPONENT_SKINS_KEY,old);
  const next=applyComponentSkins(localStorage,{...base,switch:'icon',checkbox:'card'},old)!;
  expect(next.basis).toBe(enc(6,{...base,switch:'icon',checkbox:'card'}));
  const a=applyComponentSkins(localStorage,{...next.skins,switch:'inherit'},next.basis)!;
  expect(a.basis).toBe(enc(6,{...base,checkbox:'card'}));expect(fieldSkin(a.skins,'switch')).toEqual({});
  expect(applyComponentSkins(localStorage,{...a.skins,checkbox:'inherit'},a.basis)?.basis).toBe(old);
 });
 it.each([enc(5,{...base,switch:'track'}),enc(4,{...base,checkbox:'square'}),enc(6,{...base,switch:'inherit'}),enc(6,{...base,switch:'unknown'}),enc(6,{...base,checkbox:'track'}),enc(6,{...base,checkbox:null}),enc(7,{...base,switch:'track'}),enc(6,{...base,switch:'track',checked:true})])('preserves invalid or future bytes',raw=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,raw);
  expect(readComponentSkins(localStorage).state).toBe('invalid');
  expect(applyComponentSkins(localStorage,{...DEFAULT_COMPONENT_SKINS,switch:'track'},raw)?.saved).toBe(false);
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBe(raw);
 });
});
describe('real controls and local workshop',()=>{
 it.each(cases)('native sample %s/%s preserves node and state, disabled and local-only semantics',(family,variant)=>{
  render(<StudioThemeProvider><ComponentSkinWorkshop/></StudioThemeProvider>);
  fireEvent.click(screen.getByText('组件外观'));
  const chooser=screen.getByLabelText(family==='switch'?'开关皮肤':'复选框皮肤');
  const sample=screen.getByLabelText(family==='switch'?'设置开关样例':'复选确认样例') as HTMLInputElement;
  const locked=screen.getByLabelText(family==='switch'?'禁用开启样例':'禁用已选样例');
  expect(sample).not.toBeChecked();fireEvent.click(sample);expect(sample).toBeChecked();
  fireEvent.change(chooser,{target:{value:variant}});
  expect(screen.getByLabelText(sample.getAttribute('aria-label')!)).toBe(sample);expect(sample.type).toBe('checkbox');expect(sample).toBeChecked();
  expect(sample).toHaveAttribute('data-studio-skin-family',family);expect(sample).toHaveAttribute('data-studio-skin',variant);
  expect(locked).toBeChecked();expect(locked).toBeDisabled();expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBeNull();
  fireEvent.click(screen.getByText('应用组件外观'));
  expect(readComponentSkins(localStorage).skins).toEqual({...DEFAULT_COMPONENT_SKINS,[family]:variant});
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).not.toContain('checked');
 });
 it.each(SWITCH_VARIANTS)('actual style setting %s only mutates through native click',v=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,enc(6,{...DEFAULT_COMPONENT_SKINS,switch:v}));
  const initial=GlobalSettingsSchema.parse({showPageGuide:false}),changed=vi.fn();
  function Harness(){const [settings,setSettings]=useState(initial);const {selectSkins}=useStudioTheme();return <><StyleAndColorPane settings={settings} onChange={s=>{changed(s);setSettings(s)}}/><button onClick={()=>selectSkins(DEFAULT_COMPONENT_SKINS)}>还原外观</button></>}
  render(<StudioThemeProvider><Harness/></StudioThemeProvider>);
  const node=screen.getByLabelText('显示 297mm 单页红线警戒标尺');
  expect(node).toHaveAttribute('data-studio-skin-family','switch');expect(node).toHaveAttribute('data-studio-skin',v);expect(changed).not.toHaveBeenCalled();
  fireEvent.click(node);expect(node).toBeChecked();expect(changed).toHaveBeenCalledExactlyOnceWith({...initial,showPageGuide:true});
  fireEvent.click(screen.getByText('还原外观'));expect(screen.getByLabelText('显示 297mm 单页红线警戒标尺')).toBe(node);expect(node).toBeChecked();expect(node).not.toHaveAttribute('data-studio-skin');expect(changed).toHaveBeenCalledTimes(1);
 });
 it.each(CHECKBOX_VARIANTS)('protected fact checkbox %s retains locked/selection gates',v=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,enc(6,{...DEFAULT_COMPONENT_SKINS,checkbox:v}));
  const document=ResumeDocumentSchema.parse({id:'synthetic-binary',title:'Synthetic',templateId:'minimal-ats',createdAt:'2026-01-01',updatedAt:'2026-01-01',basic:{name:'合成姓名'},menuSections:[{id:'basic',title:'基本信息',order:0}],globalSettings:{}});
  const onBank=vi.fn(),props={document,slug:'synthetic',blocks:[],keys:[],bank:{schemaVersion:1 as const,revision:'synthetic',records:[]},selected:[],locked:false,onBank,onSelected:vi.fn(),onBusy:vi.fn(),onFlush:async()=>{},getRevision:()=>'synthetic'};
  const view=render(<StudioThemeProvider><FactBankPane {...props}/></StudioThemeProvider>);
  const box=screen.getByLabelText('允许今后逐次选择此外发事实（默认关闭）') as HTMLInputElement;
  const confirm=screen.getByLabelText('我已核对该陈述、主体和来源；确认新增本人自述事实');
  expect(box).toHaveAttribute('data-studio-skin',v);expect(box).not.toBeChecked();expect(confirm).not.toBeChecked();
  fireEvent.click(box);expect(box).toBeChecked();expect(confirm).not.toBeChecked();expect(screen.getByRole('button',{name:'确认保存事实',hidden:true})).toBeDisabled();expect(onBank).not.toHaveBeenCalled();expect(props.onSelected).not.toHaveBeenCalled();
  view.rerender(<StudioThemeProvider><FactBankPane {...props} locked/></StudioThemeProvider>);expect(screen.getByLabelText('允许今后逐次选择此外发事实（默认关闭）')).toBe(box);expect(box).toBeDisabled();expect(box).toBeChecked();expect(confirm).toBeDisabled();expect(onBank).not.toHaveBeenCalled();
 });
});
