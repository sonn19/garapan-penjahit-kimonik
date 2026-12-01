/* One-time, reproducible migration from the last legacy release. Generated
 * controllers are plain ES modules; no HTML-page loader or runtime compilation. */
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {parseHTML}=require('linkedom');
const {parse}=require('acorn');
const baseline='e0ef7439b3b338dd698277db564eadd1816c5daa';
const files={dashboard:'dashboard-admin',owner:'dashboard-owner',order:'admin-order',produk:'master-katalog',penjahit:'penjahit',hpp:'master-hpp','hpp-massal':'hpp-massal','hpp-shopee':'hpp-shopee','import-shopee':'import-shopee',pembukuan:'pembukuan',akun:'manajemen-akun'};
fs.mkdirSync('app/modules',{recursive:true});
const premium=execFileSync('git',['show',baseline+':kimonik-premium.css'],{encoding:'utf8'});
function scoped(css){return css.replace(/\bbody\b|\bhtml\b/g,'.km-module-body').replace(/:root\b/g,':host');}
fs.writeFileSync('app/theme.js','export const premium = '+JSON.stringify(scoped(premium))+';\n');
for(const [id,file] of Object.entries(files)){
 const html=execFileSync('git',['show',baseline+':'+file+'.html'],{encoding:'utf8'});
 const {document}=parseHTML(html);
 const scripts=[...document.querySelectorAll('script:not([src])')].filter(s=>!s.textContent.includes('function kimonikCheckSession'));
 let code=scripts.map(s=>s.textContent).join('\n');
 code=code.replace(/(?<![.\w])XLSX\./g,'window.XLSX.');
 const ast=parse(code,{ecmaVersion:'latest',sourceType:'script'});
 const edits=[];
 function visit(n){if(!n||typeof n!=='object')return;if(id==='hpp-shopee'&&n.type==='FunctionDeclaration'&&n.id.name==='ensureXlsx'){edits.push([n.start,n.end,"function ensureXlsx(){return context.loadLibrary('xlsx')}"]);return;}if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&n.callee.object.name==='supabase'&&n.callee.property.name==='createClient')edits.push([n.start,n.end,'context.client']);for(const v of Object.values(n)){if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);}}
 visit(ast);for(const [a,b,text] of edits.sort((a,b)=>b[0]-a[0]))code=code.slice(0,a)+text+code.slice(b);
 if(id==='akun')code=code.replace("button[data-user]'","button[data-user]:not([data-action])'");
 if(id==='penjahit')code=code.replace('if(role==="admin"){','if(role==="admin"||role==="owner"){');
 if(id==='order')code=code.replace('w.document.open();w.document.write(html);w.document.close();', `
  const label = new DOMParser().parseFromString(html, 'text/html');
  label.querySelectorAll('script').forEach(script=>script.remove());
  w.document.open();w.document.write('<!doctype html>'+label.documentElement.outerHTML);w.document.close();
  if(resiForBarcode)context.loadLibrary('barcode').then(()=>{
    if(w.closed)return;
    const svg=w.document.getElementById('resiBarcode');
    if(!svg||typeof window.JsBarcode!=='function')throw Error('Barcode belum termuat.');
    window.JsBarcode(svg,resiForBarcode,{format:'CODE128',displayValue:false,margin:0,width:2,height:58});
    w.document.getElementById('barcodeError').textContent='';
  }).catch(()=>{if(!w.closed)w.document.getElementById('barcodeError').textContent='Barcode belum termuat. Periksa koneksi internet.';});
 `);
 const functions=ast.body.filter(n=>n.type==='FunctionDeclaration').map(n=>n.id.name);
 const variables=ast.body.filter(n=>n.type==='VariableDeclaration'&&n.kind==='let').flatMap(n=>n.declarations.filter(d=>d.id.type==='Identifier').map(d=>d.id.name));
 const css=[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n');
 const usesPremium=!!document.querySelector('link[href^="kimonik-premium.css"]');
 for(const n of document.querySelectorAll('script,style,link'))n.remove();
 const body=document.body.innerHTML;
 const dependencies=id==='import-shopee'?['xlsx']:[];
 const source='// Migrated from '+file+'.html; business operations retain their existing payloads.\n'+
  'export const template = '+JSON.stringify(body)+';\n'+
  'export const styles = '+JSON.stringify(scoped(css))+';\n'+
  'export const premium = '+usesPremium+';\n'+
  'export const dependencies = '+JSON.stringify(dependencies)+';\n'+
  'export function mount(context) {\n'+
  'const {document,window,location,setTimeout,clearTimeout,setInterval,clearInterval,kimonikLogin,kimonikAccessDenied} = context;\n'+code+'\n'+
  'return {actions:{'+functions.join(',')+'},assign:{'+variables.map(n=>JSON.stringify(n)+':value=>'+n+'=value').join(',')+'}};\n}\n';
 fs.writeFileSync('app/modules/'+id+'.js',source);
 // Only compatibility redirects remain at the old admin URLs.
 fs.writeFileSync(file+'.html','<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><title>Kimonik</title><script src="kimonik-app-entry.js?v=20261201-2"></script></head><body><a href="admin.html#/'+id+'">Buka aplikasi Kimonik</a></body></html>\n');
 console.log(id+': '+functions.length+' actions, '+Buffer.byteLength(source)+' bytes');
}
