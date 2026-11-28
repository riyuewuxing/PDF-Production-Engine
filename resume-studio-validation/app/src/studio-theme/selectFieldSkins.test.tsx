// @vitest-environment jsdom
import {useState} from 'react';
import {cleanup,fireEvent,render,screen,waitFor} from '@testing-library/react';
import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {COMPONENT_SKINS_KEY,DEFAULT_COMPONENT_SKINS,SELECT_VARIANTS,applyComponentSkins,readComponentSkins,fieldSkin,equalSkins} from './componentSkins';
import {matchesOptionSearch,visibleOption} from './selectSearch';
import {StudioThemeProvider,useStudioTheme} from './StudioThemeProvider';
import {StudioThemePicker} from './StudioThemePicker';
import {ComponentSkinWorkshop} from './ComponentSkinWorkshop';
import {StyleAndColorPane} from '../components/Style/StyleAndColorPane';
import {FactBankPane} from '../components/Diagnose/FactBankPane';
import {GlobalSettingsSchema,ResumeDocumentSchema} from '../schema/resumeSchema';
import {apiClient} from '../lib/apiClient';
const base={button:'solid',icon:'round',text:'soft',number:'raised',date:'double'} as const;
const enc=(schemaVersion:number,skins:unknown)=>JSON.stringify({schemaVersion,skins});
const doc=()=>ResumeDocumentSchema.parse({id:'synthetic-select',title:'Synthetic',templateId:'minimal-ats',createdAt:'2026-01-01',updatedAt:'2026-01-01',basic:{name:'合成姓名'},menuSections:[{id:'basic',title:'基本信息',order:0}],globalSettings:{}});
function Change({select='frame'}:{select?:typeof SELECT_VARIANTS[number]}){const {selectSkins}=useStudioTheme();return <button type="button" onClick={()=>selectSkins({...DEFAULT_COMPONENT_SKINS,select})}>切换下拉皮肤</button>}
beforeEach(()=>{
 localStorage.clear();
 Object.defineProperty(HTMLDialogElement.prototype,'showModal',{configurable:true,value:function(this:HTMLDialogElement){this.setAttribute('open','')}});
 Object.defineProperty(HTMLDialogElement.prototype,'close',{configurable:true,value:function(this:HTMLDialogElement){this.removeAttribute('open');this.dispatchEvent(new Event('close'))}});
});
afterEach(()=>{cleanup();localStorage.clear();vi.restoreAllMocks()});
describe('select preference and search contract',()=>{
 it.each(SELECT_VARIANTS)('V5 %s preserves V4 preferences and downgrades independently',select=>{
  const old=enc(4,base);localStorage.setItem(COMPONENT_SKINS_KEY,old);
  expect(readComponentSkins(localStorage).skins).toEqual(base);expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBe(old);
  const next=applyComponentSkins(localStorage,{...base,select},old)!;
  expect(next.saved).toBe(true);expect(next.basis).toBe(enc(5,{...base,select}));
  expect(fieldSkin(next.skins,'select')).toEqual({'data-studio-skin-family':'select','data-studio-skin':select});
  expect(fieldSkin(next.skins,'date')).toEqual({'data-studio-skin-family':'date','data-studio-skin':'double'});
  expect(applyComponentSkins(localStorage,{...base,select:'inherit'},next.basis)?.basis).toBe(old);
  expect(equalSkins(base,{...base,select:'inherit'})).toBe(true);
 });
 it.each([enc(1,{button:'solid',icon:'round',select:'frame'}),enc(2,{button:'solid',icon:'round',text:'soft',select:'inherit'}),enc(3,{button:'solid',icon:'round',number:'raised',select:'frame'}),enc(4,{...base,select:'frame'}),enc(5,{...base,select:'inherit'}),enc(5,{...base,select:'unknown'}),enc(5,{...base,select:null}),enc(6,{...base,select:'frame'}),enc(5,{...base,select:'frame',selectedOption:'private-value'})])('rejects malformed or future source without writing',raw=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,raw);
  expect(readComponentSkins(localStorage).state).toBe('invalid');
  expect(applyComponentSkins(localStorage,{...DEFAULT_COMPONENT_SKINS,select:'frame'},raw)?.saved).toBe(false);
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBe(raw);
 });
 it('uses normalized text/aliases, never drops the current option, never changes values',()=>{
  expect(matchesOptionSearch('  ＡＬＰＨＡ  ','alpha','Synthetic')).toBe(true);
  expect(matchesOptionSearch('宋体','SimSun','SimSun',['宋体'])).toBe(true);
  expect(matchesOptionSearch('unknown','alpha','Synthetic')).toBe(false);
  expect(visibleOption('unknown','alpha','alpha','Synthetic')).toBe(true);
  expect(visibleOption('unknown','alpha','beta','Synthetic')).toBe(false);
 });
});
describe('native grouped sample and theme picker',()=>{
 it.each(SELECT_VARIANTS)('preserves native node, selected value, grouping and disabled options in %s',select=>{
  render(<StudioThemeProvider><ComponentSkinWorkshop/></StudioThemeProvider>);
  fireEvent.click(screen.getByText('组件外观'));
  const grouped=screen.getByLabelText('分组下拉样例') as HTMLSelectElement;
  const locked=screen.getByLabelText('不可用下拉样例') as HTMLSelectElement;
  fireEvent.change(grouped,{target:{value:'gamma'}});
  fireEvent.change(screen.getByLabelText('下拉选择皮肤'),{target:{value:select}});
  expect(screen.getByLabelText('分组下拉样例')).toBe(grouped);expect(grouped.value).toBe('gamma');
  expect(grouped.tagName).toBe('SELECT');expect(grouped.multiple).toBe(false);
  expect(grouped.querySelectorAll('optgroup')).toHaveLength(2);
  expect(grouped.querySelector('option[value="delta"]')).toBeDisabled();
  expect(locked).toBeDisabled();expect(grouped).toHaveAttribute('data-studio-skin',select);
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBeNull();
  fireEvent.click(screen.getByText('应用组件外观'));
  expect(readComponentSkins(localStorage).skins).toEqual({...DEFAULT_COMPONENT_SKINS,select});
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).not.toContain('gamma');
 });
 it('filters only the sample options and resets the local search on leaving search style',()=>{
  render(<StudioThemeProvider><ComponentSkinWorkshop/></StudioThemeProvider>);fireEvent.click(screen.getByText('组件外观'));
  const chooser=screen.getByLabelText('下拉选择皮肤'),grouped=screen.getByLabelText('分组下拉样例') as HTMLSelectElement;
  fireEvent.change(chooser,{target:{value:'typeahead'}});
  const search=screen.getByLabelText('筛选下拉样例选项');
  fireEvent.change(search,{target:{value:'ＧＡＭＭＡ'}});
  expect(Array.from(grouped.options).map(o=>o.value)).toEqual(['alpha','gamma']);expect(grouped.value).toBe('alpha');
  fireEvent.change(grouped,{target:{value:'gamma'}});
  fireEvent.change(search,{target:{value:'no-match'}});
  expect(Array.from(grouped.options).map(o=>o.value)).toEqual(['gamma']);expect(grouped.value).toBe('gamma');
  fireEvent.change(chooser,{target:{value:'frame'}});expect(screen.queryByLabelText('筛选下拉样例选项')).toBeNull();
  expect(grouped.options).toHaveLength(4);expect(grouped.value).toBe('gamma');
  fireEvent.change(chooser,{target:{value:'typeahead'}});expect(screen.getByLabelText('筛选下拉样例选项')).toHaveValue('');
  expect(localStorage.getItem(COMPONENT_SKINS_KEY)).toBeNull();
 });
 it.each(SELECT_VARIANTS)('theme picker stays a native select with unchanged onChange in %s',select=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,enc(5,{...DEFAULT_COMPONENT_SKINS,select}));
  const onChange=vi.fn();
  render(<StudioThemeProvider><StudioThemePicker value="classic" notice={null} onChange={onChange}/></StudioThemeProvider>);
  const picker=screen.getByLabelText('切换工作台主题');
  expect(picker).toHaveAttribute('data-studio-skin-family','select');expect(picker).toHaveAttribute('data-studio-skin',select);
  expect(onChange).not.toHaveBeenCalled();fireEvent.change(picker,{target:{value:'dark'}});expect(onChange).toHaveBeenCalledExactlyOnceWith('dark');
 });
});
describe('real font search and protected fact selection',()=>{
 it('filters real fonts without writing settings, retains current option and restores all options',async()=>{
  vi.spyOn(apiClient,'listSystemFonts').mockResolvedValue({fonts:['KaiTi','Arial','Synthetic Wide'],source:'fallback',note:'synthetic'});
  localStorage.setItem(COMPONENT_SKINS_KEY,enc(5,{...DEFAULT_COMPONENT_SKINS,select:'typeahead'}));
  const initial=GlobalSettingsSchema.parse({customFontFamily:'KaiTi'}),changed=vi.fn();
  function Harness(){const [settings,setSettings]=useState(initial);return <><StyleAndColorPane settings={settings} onChange={s=>{changed(s);setSettings(s)}}/><Change/></>}
  render(<StudioThemeProvider><Harness/></StudioThemeProvider>);
  const picker=screen.getByLabelText('本机任意字体覆盖') as HTMLSelectElement;
  await waitFor(()=>expect(picker.querySelector('option[value="Synthetic Wide"]')).not.toBeNull());
  const all=Array.from(picker.options).map(o=>o.value);
  const search=screen.getByLabelText('筛选本机字体选项');
  fireEvent.change(search,{target:{value:'ＳＹＮＴＨＥＴＩＣ'}});
  expect(Array.from(picker.options).map(o=>o.value)).toEqual(['','KaiTi','Synthetic Wide']);
  expect(picker.value).toBe('KaiTi');expect(changed).not.toHaveBeenCalled();
  fireEvent.change(search,{target:{value:'zzq-no-match'}});expect(Array.from(picker.options).map(o=>o.value)).toEqual(['','KaiTi']);expect(picker.value).toBe('KaiTi');
  fireEvent.change(search,{target:{value:'宋体'}});expect(picker.querySelector('option[value="SimSun"]')).not.toBeNull();expect(changed).not.toHaveBeenCalled();
  fireEvent.click(screen.getByText('切换下拉皮肤'));expect(screen.queryByLabelText('筛选本机字体选项')).toBeNull();
  expect(screen.getByLabelText('本机任意字体覆盖')).toBe(picker);expect(Array.from(picker.options).map(o=>o.value)).toEqual(all);expect(picker.value).toBe('KaiTi');expect(changed).not.toHaveBeenCalled();
  fireEvent.change(picker,{target:{value:'Arial'}});expect(changed).toHaveBeenCalledExactlyOnceWith({...initial,customFontFamily:'Arial'});expect(picker.value).toBe('Arial');
 });
 it.each(SELECT_VARIANTS)('keeps fact approval gate and lock semantics in %s',select=>{
  localStorage.setItem(COMPONENT_SKINS_KEY,enc(5,{...DEFAULT_COMPONENT_SKINS,select}));
  const onBank=vi.fn(),props={document:doc(),slug:'synthetic',blocks:[],keys:[],bank:{schemaVersion:1 as const,revision:'synthetic',records:[]},selected:[],locked:false,onBank,onSelected:()=>{},onBusy:()=>{},onFlush:async()=>{},getRevision:()=>'synthetic'};
  const view=render(<StudioThemeProvider><FactBankPane {...props}/></StudioThemeProvider>);
  const kind=screen.getByLabelText('事实类型') as HTMLSelectElement,target=screen.getByLabelText('事实关联段落') as HTMLSelectElement;
  expect(kind).toHaveAttribute('data-studio-skin',select);expect(target).toHaveAttribute('data-studio-skin',select);
  fireEvent.change(kind,{target:{value:'skill'}});expect(kind.value).toBe('skill');
  expect(screen.getByRole('button',{name:'确认保存事实',hidden:true})).toBeDisabled();expect(onBank).not.toHaveBeenCalled();
  view.rerender(<StudioThemeProvider><FactBankPane {...props} locked/></StudioThemeProvider>);
  expect(screen.getByLabelText('事实类型')).toBe(kind);expect(kind).toBeDisabled();expect(target).toBeDisabled();expect(kind.value).toBe('skill');expect(onBank).not.toHaveBeenCalled();
 });
});
