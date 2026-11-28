import { useLayoutEffect,useRef,useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStudioTheme } from './StudioThemeProvider';
import { surfaceStyle } from './surfaces';
import { matchesOptionSearch, visibleOption } from './selectSearch';
import { BUTTON_VARIANTS, ICON_VARIANTS, BUTTON_LABELS, ICON_LABELS, buttonSkin, iconSkin, fieldSkin, FIELD_VARIANTS, FIELD_LABELS, DATE_VARIANTS, DATE_LABELS, SELECT_VARIANTS, SELECT_LABELS, SWITCH_VARIANTS, SWITCH_LABELS, CHECKBOX_VARIANTS, CHECKBOX_LABELS, equalSkins, type ComponentSkins } from './componentSkins';

/** First slice of the workshop. Native modal, local draft, explicit apply.
 * Sample controls are real native buttons; all handlers are local demonstrations. */
export function ComponentSkinWorkshop() {
  const {themeId,skins,skinNotice,selectSkins}=useStudioTheme();
  const dialog=useRef<HTMLDialogElement>(null);
  const trigger=useRef<HTMLButtonElement>(null);
  const [opened,setOpened]=useState(false);
  const [draft,setDraft]=useState<ComponentSkins>(()=>({...skins}));
  const [basis,setBasis]=useState<ComponentSkins>(()=>({...skins}));
  const [count,setCount]=useState(0);
  const [pending,setPending]=useState(false);
  const [choice,setChoice]=useState('alpha');
  const [demoSwitch,setDemoSwitch]=useState(false);
  const [demoChecked,setDemoChecked]=useState(false);
  const [choiceQuery,setChoiceQuery]=useState('');
  const groups=[{label:'第一组',options:[{value:'alpha',label:'Alpha · 合成甲',disabled:false},{value:'beta',label:'Beta · 合成乙',disabled:false}]},{label:'第二组',options:[{value:'gamma',label:'Gamma · 合成丙',disabled:false},{value:'delta',label:'Delta · 禁用选项',disabled:true}]}];
  const searchQuery=draft.select==='typeahead'?choiceQuery:'';
  const countMatches=groups.flatMap(g=>g.options).filter(o=>matchesOptionSearch(searchQuery,o.value,o.label)).length;
  const open=()=>{
    setDraft({...skins});setBasis({...skins});setCount(0);setPending(false);setChoice('alpha');setChoiceQuery('');setDemoSwitch(false);setDemoChecked(false);
    setOpened(true);
  };
  useLayoutEffect(()=>{if(opened&&dialog.current&&!dialog.current.open)dialog.current.showModal();},[opened]);
  const close=()=>dialog.current?.close();
  const conflict=!equalSkins(basis,skins);
  const sampleClass='inline-flex items-center justify-center gap-1 rounded border px-3 py-2 text-sm font-medium studio-ui-border studio-ui-primary studio-ui-surface';
  const disabledClass='inline-flex items-center justify-center gap-1 rounded border px-3 py-2 text-sm font-medium studio-ui-border studio-ui-muted studio-ui-raised disabled:opacity-50';
  return <>
    <button {...buttonSkin(skins)} ref={trigger} type="button" onClick={open} aria-haspopup="dialog"
      className="rounded border border-slate-700 studio-chrome-border bg-slate-900 studio-chrome-field px-2 py-1 text-[11px] studio-chrome-primary text-slate-100 hover:bg-slate-800 studio-chrome-hover">组件外观</button>
    {skinNotice&&<span role="status" className="studio-theme-notice max-w-[180px] whitespace-normal text-[11px]">{skinNotice}</span>}
    {opened&&<dialog ref={dialog} role="dialog" aria-label="组件外观工坊" data-studio-region="component-skin-workshop"
      data-studio-surface="panel" data-studio-theme={themeId} style={surfaceStyle(themeId,'panel')}
      className="studio-component-dialog no-print"
      onClose={()=>{setOpened(false);trigger.current?.focus();setPending(false);}}
      onKeyDown={e=>{if(e.ctrlKey||e.metaKey)e.stopPropagation();}}>
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="text-lg font-semibold">组件外观工坊 · 首批试点</h2><p className="text-xs mt-1 studio-ui-muted">仅改变已接入的工作台控件。预览中的操作使用合成样例，不会写入简历。</p></div>
        <button {...buttonSkin(skins)} type="button" className="studio-skin-neutral shrink-0" onClick={close} aria-label="关闭组件外观工坊">关闭</button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-sm font-medium">普通按钮
          <select {...fieldSkin(skins,'select')} aria-label="普通按钮皮肤" value={draft.button} onChange={e=>setDraft(prev=>({...prev,button:e.target.value as ComponentSkins['button']}))}>
            <option value="inherit">保留当前主题原样</option>
            {BUTTON_VARIANTS.map(v=><option key={v} value={v}>{BUTTON_LABELS[v]}</option>)}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">图标按钮
          <select {...fieldSkin(skins,'select')} aria-label="图标按钮皮肤" value={draft.icon} onChange={e=>setDraft(prev=>({...prev,icon:e.target.value as ComponentSkins['icon']}))}>
            <option value="inherit">保留当前主题原样</option>
            {ICON_VARIANTS.map(v=><option key={v} value={v}>{ICON_LABELS[v]}</option>)}
          </select>
        </label>
      </div>
      <section aria-label="普通按钮真实样例" className="mt-4 rounded-lg border p-3 studio-ui-border">
        <h3 className="font-semibold text-sm">普通按钮 · 真实原生控件</h3>
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <button type="button" {...buttonSkin(draft,'normal')} className={sampleClass} onClick={()=>setCount(c=>c+1)}>普通操作</button>
          <button type="button" {...buttonSkin(draft,'primary')} className="inline-flex items-center rounded px-3 py-2 text-sm font-semibold bg-teal-700 text-white studio-ui-fill studio-ui-on-fill" onClick={()=>setCount(c=>c+1)}>主要操作</button>
          <button type="button" {...buttonSkin(draft,'danger')} className="inline-flex items-center rounded border px-3 py-2 text-sm font-medium bg-red-50 text-red-800 border-red-300 studio-ui-error-surface studio-ui-error studio-ui-error-border" onClick={()=>setPending(true)}>危险操作演示</button>
          <button type="button" {...buttonSkin(draft,'normal')} disabled className={disabledClass}>不可用</button>
        </div>
      </section>
      <section aria-label="图标按钮真实样例" className="mt-3 rounded-lg border p-3 studio-ui-border">
        <h3 className="font-semibold text-sm">图标按钮 · 真实原生控件</h3>
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <button type="button" {...iconSkin(draft)} aria-label="增加样例计数" className="inline-flex items-center rounded border p-2 studio-ui-border studio-ui-primary" onClick={()=>setCount(c=>c+1)}><Plus size={16}/></button>
          <button type="button" {...iconSkin(draft,'danger')} aria-label="危险图标操作演示" className="inline-flex items-center rounded border p-2 text-red-800 studio-ui-error studio-ui-error-border" onClick={()=>setPending(true)}><Trash2 size={16}/></button>
          <button type="button" {...iconSkin(draft)} aria-label="不可用图标按钮" disabled className="inline-flex items-center rounded border p-2 opacity-50 studio-ui-border studio-ui-muted"><Plus size={16}/></button>
          <span role="status" className="text-sm">样例操作次数：{count}</span>
        </div>
      </section>
      <section aria-label="文本控件真实样例" className="mt-3 rounded-lg border p-3 studio-ui-border">
        <h3 className="font-semibold text-sm">文本编辑控件 · 编辑器试点</h3>
        <div className="grid gap-3 sm:grid-cols-2 mt-2">
          {(['text','multiline'] as const).map(family=><label key={family} className="grid gap-1 text-sm">{family==='text'?'单行文本':'多行文本'}
            <select {...fieldSkin(skins,'select')} aria-label={family==='text'?'单行文本皮肤':'多行文本皮肤'} value={draft[family]??'inherit'} onChange={e=>setDraft(prev=>({...prev,[family]:e.target.value as ComponentSkins[typeof family]}))}>
              <option value="inherit">保留当前主题原样</option>{FIELD_VARIANTS.map(v=><option key={v} value={v}>{FIELD_LABELS[v]}</option>)}
            </select>
          </label>)}
          <input type="text" aria-label="单行文本样例" {...fieldSkin(draft,'text')} defaultValue="合成姓名" />
          <textarea aria-label="多行文本样例" {...fieldSkin(draft,'multiline')} rows={2} defaultValue="合成说明，不写入简历。" className="w-full rounded border p-2 studio-ui-border studio-ui-surface studio-ui-primary" />
          <input type="text" aria-label="不可用单行文本样例" {...fieldSkin(draft,'text')} disabled defaultValue="不可用" />
          <textarea aria-label="只读多行文本样例" {...fieldSkin(draft,'multiline')} readOnly rows={2} value="只读样例" className="w-full rounded border p-2 studio-ui-border studio-ui-surface studio-ui-primary" />
        </div>
      </section>
      <section aria-label="密钥与数字真实样例" className="mt-3 rounded-lg border p-3 studio-ui-border">
        <h3 className="font-semibold text-sm">密钥与数字 · 独立原生控件</h3>
        <p className="text-xs studio-ui-muted">仅使用合成样例；密钥保持遮蔽，数字保留原生步进和校验。</p>
        <div className="grid gap-3 sm:grid-cols-2 mt-2">
          {(['password','number'] as const).map(family=><label key={family} className="grid gap-1 text-sm">{family==='password'?'密钥输入':'数字输入'}
            <select {...fieldSkin(skins,'select')} aria-label={family==='password'?'密钥输入皮肤':'数字输入皮肤'} value={draft[family]??'inherit'} onChange={e=>setDraft(prev=>({...prev,[family]:e.target.value as ComponentSkins[typeof family]}))}>
              <option value="inherit">保留当前主题原样</option>{FIELD_VARIANTS.map(v=><option key={v} value={v}>{FIELD_LABELS[v]}</option>)}
            </select>
          </label>)}
          <input type="password" aria-label="密钥输入样例" autoComplete="off" {...fieldSkin(draft,'password')} defaultValue="synthetic-only" />
          <input type="number" aria-label="数字输入样例" min={1} max={120} step={1} {...fieldSkin(draft,'number')} defaultValue={60} />
          <input type="password" aria-label="不可用密钥样例" autoComplete="off" {...fieldSkin(draft,'password')} disabled defaultValue="synthetic-only" />
          <input type="number" aria-label="只读数字样例" min={1} max={120} step={1} {...fieldSkin(draft,'number')} readOnly value={60} />
        </div>
      </section>
      <section aria-label="日期时间真实样例" className="mt-3 rounded-lg border p-3 studio-ui-border">
        <h3 className="font-semibold text-sm">日期时间 · 保留原生语义</h3>
        <p className="text-xs studio-ui-muted">简历日期可为任意原有格式；日历图标仅为装饰。原生日期、时间样例保留系统输入方式。</p>
        <label className="grid gap-1 text-sm mt-2">日期时间皮肤
          <select {...fieldSkin(skins,'select')} aria-label="日期时间皮肤" value={draft.date??'inherit'} onChange={e=>setDraft(prev=>({...prev,date:e.target.value as ComponentSkins['date']}))}>
            <option value="inherit">保留当前主题原样</option>{DATE_VARIANTS.map(v=><option key={v} value={v}>{DATE_LABELS[v]}</option>)}
          </select>
        </label>
        <div className="grid gap-3 sm:grid-cols-2 mt-2">
          <label className="grid min-w-0 gap-1 text-xs studio-ui-muted"><span>自由格式（原样文本）</span><input type="text" aria-label="自由日期样例" {...fieldSkin(draft,'date')} defaultValue="2022.09—至今" className="min-w-0" /></label>
          <label className="grid min-w-0 gap-1 text-xs studio-ui-muted"><span>原生日期（有范围约束）</span><input type="date" aria-label="原生日期样例" {...fieldSkin(draft,'date')} min="2020-01-01" max="2030-12-31" defaultValue="2026-11-28" className="min-w-0" /></label>
          <label className="grid min-w-0 gap-1 text-xs studio-ui-muted"><span>原生日期与时间</span><input type="datetime-local" aria-label="原生日期时间样例" {...fieldSkin(draft,'date')} defaultValue="2026-11-28T14:30" className="min-w-0" /></label>
          <label className="grid min-w-0 gap-1 text-xs studio-ui-muted"><span>原生时间</span><input type="time" aria-label="原生时间样例" {...fieldSkin(draft,'date')} defaultValue="14:30" className="min-w-0" /></label>
          <label className="grid min-w-0 gap-1 text-xs studio-ui-muted"><span>不可用日期</span><input type="text" aria-label="不可用日期样例" {...fieldSkin(draft,'date')} disabled defaultValue="待定" className="min-w-0" /></label>
          <label className="grid min-w-0 gap-1 text-xs studio-ui-muted"><span>只读日期</span><input type="text" aria-label="只读日期样例" {...fieldSkin(draft,'date')} readOnly value="2024年春季" className="min-w-0" /></label>
        </div>
      </section>
      <section aria-label="下拉选择真实样例" className="mt-3 rounded-lg border p-3 studio-ui-border">
        <h3 className="font-semibold text-sm">下拉选择 · 原生选项与搜索</h3>
        <p className="text-xs studio-ui-muted">保留系统下拉、分组、键盘与禁用语义；仅长列表提供显式筛选。</p>
        <label className="grid gap-1 text-sm mt-2">下拉选择皮肤
          <select {...fieldSkin(skins,'select')} aria-label="下拉选择皮肤" value={draft.select??'inherit'} onChange={e=>{const value=e.target.value as ComponentSkins['select'];if(value!=='typeahead')setChoiceQuery('');setDraft(prev=>({...prev,select:value}));}}>
            <option value="inherit">保留当前主题原样</option>{SELECT_VARIANTS.map(v=><option key={v} value={v}>{SELECT_LABELS[v]}</option>)}
          </select>
        </label>
        {draft.select==='typeahead'&&<div className="mt-2 space-y-1"><label className="grid gap-1 text-xs">筛选合成选项<input type="search" aria-label="筛选下拉样例选项" {...fieldSkin(draft,'text')} value={choiceQuery} maxLength={120} onChange={e=>setChoiceQuery(e.target.value)} className="min-w-0 w-full" /></label><p role="status" className="text-xs studio-ui-muted">匹配 {countMatches} 项；当前选项始终保留。</p></div>}
        <div className="grid gap-3 sm:grid-cols-2 mt-2">
          <label className="grid min-w-0 gap-1 text-xs"><span>分组下拉样例</span><select aria-label="分组下拉样例" {...fieldSkin(draft,'select')} value={choice} onChange={e=>setChoice(e.target.value)} className="min-w-0 w-full">
            {groups.map(g=>{const options=g.options.filter(o=>visibleOption(searchQuery,choice,o.value,o.label));return options.length>0?<optgroup label={g.label} key={g.label}>{options.map(o=><option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}</optgroup>:null})}
          </select></label>
          <label className="grid min-w-0 gap-1 text-xs"><span>不可用下拉样例</span><select aria-label="不可用下拉样例" {...fieldSkin(draft,'select')} disabled defaultValue="locked" className="min-w-0 w-full"><option value="locked">合成锁定状态</option></select></label>
          <p className="text-xs studio-ui-muted" aria-live="polite">当前样例选项：{choice}</p>
        </div>
      </section>
      <section aria-label="开关与复选真实样例" className="mt-3 rounded-lg border p-3 studio-ui-border">
        <h3 className="font-semibold text-sm">开关与复选 · 独立外观</h3>
        <p className="text-xs studio-ui-muted">保留原生键盘、标签和禁用语义；样例不改变简历或审批。</p>
        <div className="grid gap-3 sm:grid-cols-2 mt-2">
          <label className="grid gap-1 text-sm">开关皮肤
            <select {...fieldSkin(skins,'select')} aria-label="开关皮肤" value={draft.switch??'inherit'} onChange={e=>setDraft(prev=>({...prev,switch:e.target.value as ComponentSkins['switch']}))}>
              <option value="inherit">保留当前主题原样</option>{SWITCH_VARIANTS.map(v=><option key={v} value={v}>{SWITCH_LABELS[v]}</option>)}
            </select>
          </label>
          <label className="grid gap-1 text-sm">复选框皮肤
            <select {...fieldSkin(skins,'select')} aria-label="复选框皮肤" value={draft.checkbox??'inherit'} onChange={e=>setDraft(prev=>({...prev,checkbox:e.target.value as ComponentSkins['checkbox']}))}>
              <option value="inherit">保留当前主题原样</option>{CHECKBOX_VARIANTS.map(v=><option key={v} value={v}>{CHECKBOX_LABELS[v]}</option>)}
            </select>
          </label>
          <label className="flex items-center gap-2"><input type="checkbox" aria-label="设置开关样例" {...fieldSkin(draft,'switch')} checked={demoSwitch} onChange={e=>setDemoSwitch(e.target.checked)}/>设置开关样例</label>
          <label className="flex items-center gap-2"><input type="checkbox" aria-label="复选确认样例" {...fieldSkin(draft,'checkbox')} checked={demoChecked} onChange={e=>setDemoChecked(e.target.checked)}/>复选确认样例</label>
          <label className="flex items-center gap-2"><input type="checkbox" aria-label="禁用开启样例" {...fieldSkin(draft,'switch')} disabled checked readOnly/>禁用开启样例</label>
          <label className="flex items-center gap-2"><input type="checkbox" aria-label="禁用已选样例" {...fieldSkin(draft,'checkbox')} disabled checked readOnly/>禁用已选样例</label>
          <label className="flex items-center gap-2"><input type="checkbox" aria-label="禁用关闭样例" {...fieldSkin(draft,'switch')} disabled checked={false} readOnly/>禁用关闭样例</label>
          <label className="flex items-center gap-2"><input type="checkbox" aria-label="禁用未选样例" {...fieldSkin(draft,'checkbox')} disabled checked={false} readOnly/>禁用未选样例</label>
        </div>
      </section>
      {pending&&<section aria-label="样例危险操作确认" className="mt-3 rounded border p-3 text-sm studio-ui-error-border studio-ui-error-surface">
        <p>仅样例确认，绝不删除真实数据。</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <button type="button" {...buttonSkin(draft,'danger')} className="studio-skin-neutral" onClick={()=>{setCount(c=>c+1);setPending(false);}}>确认样例操作</button>
          <button {...buttonSkin(skins)} type="button" className="studio-skin-neutral" onClick={()=>setPending(false)}>取消样例操作</button>
        </div>
      </section>}
      <p className="text-xs mt-3 studio-ui-muted">切换全局色板时保留本族覆盖。选择“保留当前主题原样”即可恢复本族原外观；取消或 Esc 不会保存草稿。</p>
      {conflict&&<p role="alert" className="mt-2 studio-skin-notice">当前组件配置已变化，请关闭后重新打开。</p>}
      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <button {...buttonSkin(skins)} type="button" className="studio-skin-neutral" onClick={()=>setDraft({button:'inherit',icon:'inherit'})}>恢复各族原样（草稿）</button>
        <button {...buttonSkin(skins)} type="button" className="studio-skin-neutral" onClick={close}>取消</button>
        <button {...buttonSkin(skins,'primary')} type="button" className="studio-skin-apply disabled:opacity-50" disabled={conflict||equalSkins(draft,basis)} onClick={()=>{selectSkins(draft);close();}}>应用组件外观</button>
      </div>
    </dialog>}
  </>;
}
