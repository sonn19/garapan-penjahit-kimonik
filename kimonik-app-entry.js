/* Shared route table and bridge. Existing feature logic remains in its own document. */
(function () {
  'use strict';
  const team = ['owner', 'admin'];
  const owner = ['owner'];
  const routes = [
    {id:'dashboard', file:'dashboard-admin.html', title:'Dashboard', icon:'⌂', roles:team},
    {id:'owner', file:'dashboard-owner.html', title:'Dashboard Owner', icon:'▥', roles:owner},
    {id:'order', file:'admin-order.html', title:'Pesanan', icon:'▣', roles:team},
    {id:'produk', file:'master-katalog.html', title:'Master Produk & SKU', icon:'◇', roles:team},
    {id:'penjahit', file:'penjahit.html', title:'Penjahit', icon:'♧', roles:['owner','admin','penjahit']},
    {id:'hpp', file:'master-hpp.html', title:'Master HPP', icon:'✂', roles:owner},
    {id:'hpp-massal', file:'hpp-massal.html', title:'HPP Massal', icon:'▦', roles:owner},
    {id:'hpp-shopee', file:'hpp-shopee.html', title:'HPP Shopee', icon:'◈', roles:owner},
    {id:'import-shopee', file:'import-shopee.html', title:'Impor Shopee', icon:'↥', roles:owner},
    {id:'pembukuan', file:'pembukuan.html', title:'Pembukuan', icon:'▤', roles:owner},
    {id:'akun', file:'manajemen-akun.html', title:'Manajemen Akun', icon:'♙', roles:owner},
    {id:'audit', file:'dashboard-admin.html', anchor:'audit', title:'Audit Data', icon:'⌕', roles:team}
  ];
  const base = new URL('.', location.href);
  function resolve(value) {
    const u = new URL(value, base);
    if (u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return null;
    const file = u.pathname.slice(base.pathname.length);
    const route = routes.find(r => r.file === file && (r.anchor || '') === u.hash.slice(1)) ||
      routes.find(r => r.file === file && !r.anchor);
    return route ? {route, search:u.search} : null;
  }
  window.KimonikRoutes = {routes, resolve, base:base.href};
  const current = resolve(location.href);
  if (!current) return; // The shell and public storefront do not redirect.
  let shell;
  try {
    if (window.parent !== window && window.name === 'kimonik-module' &&
        window.parent.location.origin === location.origin && window.parent.KimonikApp?.isShell) {
      shell = window.parent.KimonikApp;
    }
  } catch (_) { /* Another origin cannot control this application. */ }
  if (!shell) {
    location.replace(new URL('admin.html', base).href + '#/' + current.route.id + current.search);
    return;
  }
  window.KimonikEmbedded = true;
  const style = document.createElement('style');
  style.textContent = 'body{margin-left:0!important}body>header,#km-sidebar,#km-menu-toggle,#km-menu-shade,nav[aria-label="Navigasi Admin Kimonik"],nav[aria-label="Menu Owner"],#app>.nav,#logout,#logoutBtn,button[onclick="logout()"]{display:none!important}';
  document.head.appendChild(style);
  document.addEventListener('click', function (event) {
    const a = event.target.closest('a[href]');
    if (!a || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    const url = new URL(a.href, location.href);
    if (!['http:', 'https:'].includes(url.protocol)) return;
    if (resolve(url.href)) {
      event.preventDefault();
      shell.navigateHref(url.href);
    } else if (url.pathname !== location.pathname || url.origin !== location.origin) {
      // Customer forms, WhatsApp, and other destinations open beside the app.
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
    }
  });
})();
