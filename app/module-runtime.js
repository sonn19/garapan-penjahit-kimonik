import {premium} from './theme.js?v=20261201-black1';

// All modules share the shell's one SDK client, auth subscription and library cache.
const libraries = new Map();
const urls = {xlsx:'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',barcode:'https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js'};
export function loadLibrary(name) {
  if ((name === 'xlsx' && window.XLSX)||(name==='barcode' && window.JsBarcode)) return Promise.resolve();
  if (!urls[name]) return Promise.reject(Error('Library tidak dikenal'));
  if (!libraries.has(name)) libraries.set(name, new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = urls[name];
    script.onload = resolve;
    script.onerror = () => { libraries.delete(name); script.remove(); reject(Error('Gagal memuat pembaca Excel. Coba lagi.')); };
    document.head.appendChild(script);
  }));
  return libraries.get(name);
}
const sheets = new Map();
function sheet(css) {
  if (!sheets.has(css)) { const s = new CSSStyleSheet(); s.replaceSync(css); sheets.set(css,s); }
  return sheets.get(css);
}
const chrome = ':host{display:block;height:100%;overflow:auto;color:#292621;font:15px Arial,sans-serif}:host([hidden]){display:none!important}.km-module-body{min-height:100%;margin:0!important} .km-module-body>header,#km-sidebar,#km-menu-toggle,#km-menu-shade,nav[aria-label="Navigasi Admin Kimonik"],nav[aria-label="Menu Owner"],#app>.nav,#logout,#logoutBtn,button[onclick="logout()"],button[data-km-click="logout()"],#login,#loginPage,#loginBox{display:none!important}';

// Legacy inline actions become scoped event listeners. Only explicitly exported
// controller actions and literal arguments are accepted; no eval/Function/globals.
function split(text, delimiter) {
  const result=[]; let quote='', escape=false, start=0, depth=0;
  for (let i=0;i<text.length;i++) {
    const c=text[i];
    if(quote){if(escape)escape=false;else if(c==='\\')escape=true;else if(c===quote)quote='';continue;}
    if(c==='"'||c==="'")quote=c;
    else if(c==='(')depth++;
    else if(c===')')depth--;
    else if(c===delimiter && depth===0){result.push(text.slice(start,i).trim());start=i+1;}
  }
  if(quote||depth!==0)throw Error('Aksi tidak valid');
  result.push(text.slice(start).trim());return result.filter(Boolean);
}
function literal(text,event,element) {
  text=text.trim();
  if(text==='event')return event;
  if(text==='this')return element;
  if(text==='this.value')return element.value;
  if(text==='this.checked')return element.checked;
  if(text==='true')return true;if(text==='false')return false;if(text==='null')return null;
  if(/^-?\d+(\.\d+)?$/.test(text))return Number(text);
  if(text.startsWith('"'))return JSON.parse(text);
  if(text[0]==="'" && text.at(-1)==="'") {
    return text.slice(1,-1).replace(/\\(u[0-9a-fA-F]{4}|x[0-9a-fA-F]{2}|[\\'"nrtbf])/g,(_,c)=> {
      if(c[0]==='u'||c[0]==='x')return String.fromCharCode(parseInt(c.slice(1),16));
      return ({n:'\n',r:'\r',t:'\t',b:'\b',f:'\f'})[c]??c;
    });
  }
  throw Error('Argumen aksi tidak valid');
}
async function dispatch(code, controller, event, element) {
  for (const statement of split(code,';')) {
    const assignment=/^([A-Za-z_$][\w$]*)\s*=\s*([^=].*)$/s.exec(statement);
    if(assignment && Object.hasOwn(controller.assign,assignment[1])) {
      controller.assign[assignment[1]](literal(assignment[2],event,element));continue;
    }
    const call=/^([A-Za-z_$][\w$]*)\s*\((.*)\)$/s.exec(statement);
    if(!call || !Object.hasOwn(controller.actions,call[1]) || typeof controller.actions[call[1]]!=='function')throw Error('Aksi tidak dikenal');
    await controller.actions[call[1]](...split(call[2],',').map(arg=>literal(arg,event,element)));
  }
}
export async function createModule({definition, client, container, navigateHref, refresh, reportError, guard}) {
  for(const dependency of definition.dependencies)await loadLibrary(dependency);
  if(!guard())throw Error('Navigasi dibatalkan');
  const host=document.createElement('section');
  host.className='feature-module';
  const root=host.attachShadow({mode:'open'});
  root.adoptedStyleSheets=[sheet(definition.styles),sheet(chrome),sheet(premium)];
  const body=document.createElement('div');body.className='km-module-body';body.innerHTML=definition.template;
  root.appendChild(body);container.appendChild(host);
  let disposed=false,controller,dirty=false,previousAnchor=null;
  root.addEventListener('input',()=>{dirty=true});
  root.addEventListener('change',()=>{dirty=true});
  root.addEventListener('reset',()=>{dirty=false});
  const timers=new Set(),intervals=new Set(),listeners=[];
  const later=(fn,delay,...args)=>{const id=setTimeout(()=>{timers.delete(id);if(!disposed)fn(...args);},delay);timers.add(id);return id;};
  const scopedDocument={
    body,head:document.head,
    getElementById:id=>root.getElementById(id),
    querySelector:selector=>root.querySelector(selector),
    querySelectorAll:selector=>root.querySelectorAll(selector),
    createElement:tag=>document.createElement(tag),
    get hidden(){return disposed||host.hidden||document.hidden;},
    addEventListener:(type,fn,opts)=>{root.addEventListener(type,fn,opts);listeners.push(()=>root.removeEventListener(type,fn,opts));},
    removeEventListener:(...args)=>root.removeEventListener(...args)
  };
  const auth=new Proxy(client.auth,{get(target,key){
    if(key==='onAuthStateChange')return callback=>{
      let subscribed=true;
      client.auth.getSession().then(({data})=>later(()=>{if(subscribed)callback('INITIAL_SESSION',data.session);},0));
      const subscription={unsubscribe(){subscribed=false;}};
      listeners.push(()=>subscription.unsubscribe());return {data:{subscription}};
    };
    const value=target[key];return typeof value==='function'?value.bind(target):value;
  }});
  const sharedClient=new Proxy(client,{get(target,key){if(key==='auth')return auth;const value=target[key];return typeof value==='function'?value.bind(target):value;}});
  const moduleLocation={reload:()=>refresh(),get href(){return location.href;}};
  const moduleWindow=new Proxy(window,{get(target,key){
    if(key==='document')return scopedDocument;if(key==='location')return moduleLocation;
    const value=target[key];return typeof value==='function'?value.bind(target):value;
  }});
  const context={document:scopedDocument,window:moduleWindow,location:moduleLocation,
    client:sharedClient,loadLibrary,
    setTimeout:later,clearTimeout:id=>{clearTimeout(id);timers.delete(id);},
    setInterval:(fn,delay,...args)=>{const id=setInterval(()=>{if(!disposed&&!host.hidden)fn(...args);},delay);intervals.add(id);return id;},
    clearInterval:id=>{clearInterval(id);intervals.delete(id);},
    kimonikLogin:(...args)=>window.kimonikLogin(...args),
    kimonikAccessDenied:()=>{body.innerHTML='<p>Akun Anda tidak memiliki izin membuka menu ini.</p>';}
  };
  function bindInlineActions(){
    for(const element of root.querySelectorAll('[onclick],[onchange],[oninput],[onsubmit]')) {
      for(const type of ['click','change','input','submit']){
        const attribute='on'+type;if(!element.hasAttribute(attribute))continue;
        const code=element.getAttribute(attribute);element.removeAttribute(attribute);element.setAttribute('data-km-'+type,code);
        element.addEventListener(type,event=>{
          if(type==='submit')event.preventDefault();
          dispatch(code,controller,event,element).catch(reportError);
        });
      }
    }
  }
  // Shadow roots do not expose controller functions to global inline handlers.
  // Bind initial and dynamically rendered action buttons to their own controller.
  const observer=new MutationObserver(bindInlineActions);
  observer.observe(body,{childList:true,subtree:true});
  root.addEventListener('click',event=>{
    const a=event.target.closest?.('a[href]');
    if(!a||event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
    const href=a.getAttribute('href');
    if(href.startsWith('#')){
      event.preventDefault();
      if(href==='#audit')navigateHref(new URL('dashboard-admin.html#audit',location.href).href);
      else root.getElementById(href.slice(1))?.scrollIntoView();
      return;
    }
    const url=new URL(href,location.href);
    if(navigateHref(url.href)){event.preventDefault();return;}
    if(['http:','https:'].includes(url.protocol)){a.target='_blank';a.rel='noopener noreferrer';}
  });
  function dispose(){
    disposed=true;observer.disconnect();for(const id of timers)clearTimeout(id);for(const id of intervals)clearInterval(id);for(const off of listeners)off();host.remove();
  }
  try { controller=definition.mount(context); bindInlineActions(); }
  catch(error){dispose();throw error;}
  return {host,root,dispose,get dirty(){return dirty},stale:false,activate(anchor){host.hidden=false;if(anchor){const target=root.getElementById(anchor);if(target?.tagName==='DETAILS')target.open=true;target?.scrollIntoView();}else if(previousAnchor)host.scrollTop=0;previousAnchor=anchor||null;}};
}
