/** A search only narrows the visible options; it never selects or writes a value.
 * The selected option remains available even when it does not match the query. */
export const normalizeOptionSearch=(value:string)=>value.normalize('NFKC').trim().toLocaleLowerCase();
export function matchesOptionSearch(query:string, value:string, label:string, aliases:readonly string[]=[]):boolean {
  const q=normalizeOptionSearch(query);
  return !q || normalizeOptionSearch([value,label,...aliases].join(' ')).includes(q);
}
export function visibleOption(query:string,current:string,value:string,label:string,aliases:readonly string[]=[]):boolean {
  return current===value || matchesOptionSearch(query,value,label,aliases);
}
