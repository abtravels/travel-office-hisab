function invRowAlways(k, v){
  return '<tr><td style="padding:7px 4px; color:var(--inv-muted); width:40%; border-bottom:1px solid var(--inv-row);">'+esc(k)+'</td><td style="padding:7px 4px; font-weight:700; border-bottom:1px solid var(--inv-row);">'+up(v||"—")+'</td></tr>';
}
function invRow(k, v){
  if(!v) return "";
  return '<tr><td style="padding:7px 4px; color:var(--inv-muted); width:40%; border-bottom:1px solid var(--inv-row);">'+esc(k)+'</td><td style="padding:7px 4px; font-weight:700; border-bottom:1px solid var(--inv-row);">'+up(v)+'</td></tr>';
}
function invRowRaw(k, v){
  if(!v) return "";
  return '<tr><td style="padding:7px 4px; color:var(--inv-muted); width:40%; border-bottom:1px solid var(--inv-row);">'+esc(k)+'</td><td style="padding:7px 4px; font-weight:700; border-bottom:1px solid var(--inv-row);">'+esc(v)+'</td></tr>';
}
