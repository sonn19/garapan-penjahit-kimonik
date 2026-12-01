/* Shared route table and compatibility redirects. Features are native ES modules. */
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
    {id:'cadangan', file:'cadangan.html', title:'Cadangan & Kelengkapan', icon:'▤', roles:owner},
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
  location.replace(new URL('admin.html', base).href + '#/' + current.route.id + current.search);
})();
