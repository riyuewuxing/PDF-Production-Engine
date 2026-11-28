import type { ThemeStorage } from './storage';

export const BUTTON_VARIANTS = ['solid','outline','soft','flat','raised','gradient'] as const;
export const ICON_VARIANTS = ['square','round','pill','ghost','floating','fine-outline'] as const;
export const FIELD_VARIANTS = ['inset','outline','soft','underline','raised','gradient'] as const;
export type FieldVariant = typeof FIELD_VARIANTS[number];
export const FIELD_FAMILIES = ['text','multiline','password','number'] as const;
export const DATE_VARIANTS = ['frame','calendar','segmented','soft','compact','double'] as const;
export type DateVariant = typeof DATE_VARIANTS[number];
export const DATE_LABELS: Record<DateVariant,string> = {frame:'经典边框',calendar:'日历标记',segmented:'分区边饰',soft:'柔面',compact:'紧凑行',double:'双线边界'};
export const SELECT_VARIANTS = ['frame','panel','pill','typeahead','compact','floating'] as const;
export type SelectVariant = typeof SELECT_VARIANTS[number];
export const SELECT_LABELS: Record<SelectVariant,string> = {frame:'线框',panel:'分组面板',pill:'胶囊触发',typeahead:'键入定位',compact:'紧凑行',floating:'轻浮层'};
export const SWITCH_VARIANTS = ['track','square','pill','split','icon','line'] as const;
export type SwitchVariant = typeof SWITCH_VARIANTS[number];
export const SWITCH_LABELS: Record<SwitchVariant,string> = {track:'经典轨道',square:'方轨',pill:'胶囊',split:'双色分段',icon:'图标轨',line:'细线轨'};
export const CHECKBOX_VARIANTS = ['square','soft','outline','card','marker','compact'] as const;
export type CheckboxVariant = typeof CHECKBOX_VARIANTS[number];
export const CHECKBOX_LABELS: Record<CheckboxVariant,string> = {square:'经典方框',soft:'柔面',outline:'描边',card:'卡片选项',marker:'标记条',compact:'紧凑实心'};
export type FieldFamily = typeof FIELD_FAMILIES[number] | 'date' | 'select' | 'switch' | 'checkbox';
export const FIELD_LABELS: Record<FieldVariant,string> = {inset:'内嵌',outline:'双描边',soft:'柔色',underline:'下划线',raised:'轻立体',gradient:'渐变细边'};
export type ButtonVariant = typeof BUTTON_VARIANTS[number];
export type IconVariant = typeof ICON_VARIANTS[number];
export type ButtonRole = 'normal' | 'primary' | 'danger';
export type ComponentSkins = { button: 'inherit' | ButtonVariant; icon: 'inherit' | IconVariant; text?: 'inherit' | FieldVariant; multiline?: 'inherit' | FieldVariant; password?: 'inherit' | FieldVariant; number?: 'inherit' | FieldVariant; date?: 'inherit' | DateVariant; select?: 'inherit' | SelectVariant; switch?: 'inherit' | SwitchVariant; checkbox?: 'inherit' | CheckboxVariant };
export const DEFAULT_COMPONENT_SKINS: Readonly<ComponentSkins> = Object.freeze({button:'inherit',icon:'inherit'});
export const COMPONENT_SKINS_KEY = 'resume-studio-ui-component-skins-v1';
export const BUTTON_LABELS: Record<ButtonVariant,string> = {solid:'实心',outline:'描边',soft:'柔色',flat:'平面',raised:'轻立体',gradient:'渐变细边'};
export const ICON_LABELS: Record<IconVariant,string> = {square:'方形',round:'圆形',pill:'胶囊',ghost:'幽灵',floating:'浮层','fine-outline':'细描边'};
export const isButtonVariant = (v: unknown): v is ButtonVariant => typeof v==='string' && (BUTTON_VARIANTS as readonly string[]).includes(v);
export const isIconVariant = (v: unknown): v is IconVariant => typeof v==='string' && (ICON_VARIANTS as readonly string[]).includes(v);
export function isComponentSkins(v: unknown): v is ComponentSkins {
  if (!v || typeof v!=='object' || Array.isArray(v)) return false;
  const o=v as Record<string,unknown>;
  return Object.keys(o).every(k=>(['button','icon',...FIELD_FAMILIES,'date','select','switch','checkbox'] as readonly string[]).includes(k)) && Object.hasOwn(o,'button') && Object.hasOwn(o,'icon') &&
    (o.button==='inherit'||isButtonVariant(o.button)) && (o.icon==='inherit'||isIconVariant(o.icon)) &&
    FIELD_FAMILIES.every(k=>!Object.hasOwn(o,k)||o[k]==='inherit'||(FIELD_VARIANTS as readonly unknown[]).includes(o[k])) &&
    (!Object.hasOwn(o,'date')||o.date==='inherit'||(DATE_VARIANTS as readonly unknown[]).includes(o.date)) &&
    (!Object.hasOwn(o,'select')||o.select==='inherit'||(SELECT_VARIANTS as readonly unknown[]).includes(o.select)) &&
    (!Object.hasOwn(o,'switch')||o.switch==='inherit'||(SWITCH_VARIANTS as readonly unknown[]).includes(o.switch)) &&
    (!Object.hasOwn(o,'checkbox')||o.checkbox==='inherit'||(CHECKBOX_VARIANTS as readonly unknown[]).includes(o.checkbox));
}
export function equalSkins(a: Readonly<ComponentSkins>,b: Readonly<ComponentSkins>): boolean {
  return a.button===b.button && a.icon===b.icon && FIELD_FAMILIES.every(k=>(a[k]??'inherit')===(b[k]??'inherit')) && (a.date??'inherit')===(b.date??'inherit') && (a.select??'inherit')===(b.select??'inherit') && (a.switch??'inherit')===(b.switch??'inherit') && (a.checkbox??'inherit')===(b.checkbox??'inherit');
}
function canonicalSkins(value:ComponentSkins):ComponentSkins {
  const skins:ComponentSkins={button:value.button,icon:value.icon};
  for(const family of FIELD_FAMILIES)if(Object.hasOwn(value,family)&&value[family]&&value[family]!=='inherit')skins[family]=value[family];
  if(Object.hasOwn(value,'date')&&value.date&&value.date!=='inherit')skins.date=value.date;
  if(Object.hasOwn(value,'select')&&value.select&&value.select!=='inherit')skins.select=value.select;
  if(Object.hasOwn(value,'switch')&&value.switch&&value.switch!=='inherit')skins.switch=value.switch;
  if(Object.hasOwn(value,'checkbox')&&value.checkbox&&value.checkbox!=='inherit')skins.checkbox=value.checkbox;
  return skins;
}
export type SkinRead = { skins: ComponentSkins; state:'default'|'saved'|'invalid'|'unavailable'; raw:string|null };
const fallback=(state:SkinRead['state'],raw:string|null=null):SkinRead=>({skins:{...DEFAULT_COMPONENT_SKINS},state,raw});
/** Independent bounded storage. Never migrate or write during startup. */
export function readComponentSkins(storage:ThemeStorage|null):SkinRead {
  if(!storage)return fallback('unavailable');
  try {
    const raw=storage.getItem(COMPONENT_SKINS_KEY);
    if(raw===null)return fallback('default');
    if(raw.length>1024)return fallback('invalid',raw);
    try {
      const o:unknown=JSON.parse(raw);
      if(!o||typeof o!=='object'||Array.isArray(o))return fallback('invalid',raw);
      const row=o as Record<string,unknown>;
      if(Object.keys(row).length!==2||!Object.hasOwn(row,'schemaVersion')||!Object.hasOwn(row,'skins')||(row.schemaVersion!==1&&row.schemaVersion!==2&&row.schemaVersion!==3&&row.schemaVersion!==4&&row.schemaVersion!==5&&row.schemaVersion!==6)||!isComponentSkins(row.skins)||(row.schemaVersion===1&&Object.keys(row.skins).length!==2))return fallback('invalid',raw);
      if(row.schemaVersion===2&&(Object.hasOwn(row.skins,'password')||Object.hasOwn(row.skins,'number')))return fallback('invalid',raw);
      if(row.schemaVersion!==6&&(Object.hasOwn(row.skins,'switch')||Object.hasOwn(row.skins,'checkbox')))return fallback('invalid',raw);
      if(row.schemaVersion!==5&&row.schemaVersion!==6&&Object.hasOwn(row.skins,'select'))return fallback('invalid',raw);
      if(row.schemaVersion!==4&&row.schemaVersion!==5&&row.schemaVersion!==6&&Object.hasOwn(row.skins,'date'))return fallback('invalid',raw);
      const skins=canonicalSkins(row.skins);
      if(row.schemaVersion===2&&!skins.text&&!skins.multiline)return fallback('invalid',raw);
      if(row.schemaVersion===3&&!skins.password&&!skins.number)return fallback('invalid',raw);
      if(row.schemaVersion===4&&!skins.date)return fallback('invalid',raw);
      if(row.schemaVersion===5&&!skins.select)return fallback('invalid',raw);
      if(row.schemaVersion===6&&!skins.switch&&!skins.checkbox)return fallback('invalid',raw);
      return {skins,state:'saved',raw};
    }catch{return fallback('invalid',raw);}
  }catch{return fallback('unavailable');}
}
export type SkinSave = { skins:ComponentSkins; notice:string|null; basis:string|null; saved:boolean };
export function applyComponentSkins(storage:ThemeStorage|null,value:unknown,basis:string|null):SkinSave|null {
  if(!isComponentSkins(value))return null;
  const skins=canonicalSkins(value);
  const before=readComponentSkins(storage);
  if(!storage||before.state==='invalid'||before.state==='unavailable')
    return {skins,notice:'组件外观仅本次会话生效；原配置已保留。',basis:before.raw,saved:false};
  if(before.raw!==basis)return {skins,notice:'其他窗口已修改组件外观；本次仅临时生效，未覆盖原配置。',basis,saved:false};
  const raw=JSON.stringify({schemaVersion:skins.switch||skins.checkbox?6:skins.select?5:skins.date?4:skins.password||skins.number?3:skins.text||skins.multiline?2:1,skins});
  try {storage.setItem(COMPONENT_SKINS_KEY,raw);return {skins,notice:null,basis:raw,saved:true};}
  catch{return {skins,notice:'组件外观已应用，但本地持久化失败。',basis,saved:false};}
}
/** Only explicit, reviewed controls receive these attributes. Inherited mode
 * adds no attributes and preserves the original CSS and handlers. */
export function buttonSkin(skins:Readonly<ComponentSkins>,role:ButtonRole='normal') {
  return skins.button==='inherit'?{}:{'data-studio-skin-family':'button','data-studio-skin':skins.button,'data-studio-skin-role':role} as const;
}
export function iconSkin(skins:Readonly<ComponentSkins>,role:ButtonRole='normal') {
  return skins.icon==='inherit'?{}:{'data-studio-skin-family':'icon','data-studio-skin':skins.icon,'data-studio-skin-role':role} as const;
}

/** Native editable fields only; no marker in inherited mode. */
export function fieldSkin(skins:Readonly<ComponentSkins>,family:FieldFamily) {
  const variant=skins[family];
  return !variant||variant==='inherit'?{}:{'data-studio-skin-family':family,'data-studio-skin':variant} as const;
}
