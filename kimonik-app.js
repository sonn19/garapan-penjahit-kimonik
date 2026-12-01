/* Persistent shell. Existing module documents keep their original business logic,
   styles, print windows, exports, and Supabase authorization checks. */
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const {routes, resolve, base} = window.KimonikRoutes;
  const frames = new Map();
  let db, profile = null, activeKey = null, revision = 0, checking = false;
  const home = () => profile?.role === 'penjahit' ? 'penjahit' : 'dashboard';
  const allowed = route => Boolean(profile && route.roles.includes(profile.role));
  const urlFor = route => '#/' + route.id;

  function closeMenu() {
    document.body.classList.remove('menu-open');
    $('menu-shade').hidden = true;
    $('menu-button').setAttribute('aria-expanded', 'false');
  }
  function clearFrames() {
    for (const item of frames.values()) clearTimeout(item.timer);
    frames.clear();
    $('module-frames').replaceChildren();
    activeKey = null;
  }
  function showLogin(message = '') {
    revision++;
    clearFrames();
    profile = null;
    closeMenu();
    $('app-shell').hidden = true;
    $('login-screen').hidden = false;
    $('session-status').hidden = true;
    $('login-form').hidden = false;
    $('login-error').textContent = message;
    $('account-name').textContent = '';
    document.title = 'Masuk — Kimonik';
  }
  function renderNav() {
    $('app-nav').replaceChildren();
    for (const route of routes.filter(allowed)) {
      const a = document.createElement('a');
      a.href = urlFor(route);
      a.dataset.route = route.id;
      const icon = document.createElement('span');
      icon.className = 'nav-icon';
      icon.setAttribute('aria-hidden', 'true');
      icon.textContent = route.icon;
      a.append(icon, document.createTextNode(route.title));
      $('app-nav').appendChild(a);
    }
    $('account-name').textContent = profile.nama || profile.username || 'Tim Kimonik';
    $('role-label').textContent = profile.role;
  }
  function moduleStatus(item, error = false) {
    if (item.key !== activeKey) return;
    const status = $('module-status');
    status.replaceChildren();
    status.hidden = item.loaded && !error;
    if (status.hidden) return;
    status.textContent = error ? 'Menu belum dapat dimuat. Coba muat ulang menu ini.' : 'Memuat ' + item.title + '…';
    if (error) {
      const button = document.createElement('button');
      button.textContent = 'Coba lagi';
      button.onclick = () => {
        item.loaded = false;
        item.failed = false;
        moduleStatus(item);
        startTimer(item);
        item.frame.src = item.src;
      };
      status.appendChild(button);
    }
  }
  function startTimer(item) {
    clearTimeout(item.timer);
    item.timer = setTimeout(() => {
      item.failed = true;
      moduleStatus(item, true);
    }, 25000);
  }
  function scrollToRoute(item, route) {
    // Do not change the child URL/history; only the shell owns menu history.
    if (route.anchor) item.frame.contentDocument?.getElementById(route.anchor)?.scrollIntoView();
    else if (item.lastRoute !== route.id) item.frame.contentWindow?.scrollTo(0, 0);
    item.lastRoute = route.id;
  }
  function openModule(route, search) {
    const key = route.file + search;
    for (const item of frames.values()) item.frame.hidden = item.key !== key;
    activeKey = key;
    let item = frames.get(key);
    if (!item) {
      const frame = document.createElement('iframe');
      frame.name = 'kimonik-module';
      frame.title = route.title;
      frame.className = 'module-frame';
      const src = new URL(route.file + search, base).href;
      item = {key, frame, src, title:route.title, loaded:false, failed:false, lastRoute:null};
      frames.set(key, item);
      frame.addEventListener('load', () => {
        clearTimeout(item.timer);
        // A network/404 page must not appear to be a successfully opened module.
        try { item.loaded = Boolean(frame.contentWindow.KimonikEmbedded); }
        catch (_) { item.loaded = false; }
        item.failed = !item.loaded;
        if (item.key === activeKey) {
          moduleStatus(item, item.failed);
          const current = readRoute();
          if (item.loaded && current.route) scrollToRoute(item, current.route);
        }
      });
      frame.addEventListener('error', () => {
        clearTimeout(item.timer);
        item.failed = true;
        moduleStatus(item, true);
      });
      startTimer(item);
      frame.src = src;
      $('module-frames').appendChild(frame);
    }
    item.frame.hidden = false;
    item.frame.title = route.title;
    moduleStatus(item, item.failed);
    if (item.loaded) scrollToRoute(item, route);
  }
  function readRoute() {
    const raw = location.hash.slice(1).replace(/^\//, '');
    const separator = raw.indexOf('?');
    const id = separator < 0 ? raw : raw.slice(0, separator);
    const search = separator < 0 ? '' : raw.slice(separator);
    return {id, route:routes.find(r => r.id === id), search};
  }
  function renderRoute() {
    if (!profile) return;
    const requested = readRoute();
    let route = requested.route;
    let search = requested.search;
    const denied = route && !allowed(route);
    const unknown = requested.id && !route;
    if (!route || denied) {
      route = routes.find(r => r.id === home());
      search = '';
      history.replaceState(null, '', urlFor(route));
    }
    $('route-notice').hidden = !(denied || unknown);
    $('route-notice').textContent = denied ? 'Akun Anda tidak memiliki akses ke menu tersebut.' : 'Menu tidak ditemukan. Anda kembali ke halaman utama.';
    $('page-title').textContent = route.title;
    document.title = route.title + ' — Kimonik';
    for (const a of $('app-nav').querySelectorAll('a')) {
      if (a.dataset.route === route.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    openModule(route, search);
    closeMenu();
  }
  function navigateHref(href) {
    const target = resolve(href);
    if (!target || !profile) return false;
    // The router applies role restrictions before creating a module document.
    const hash = urlFor(target.route) + target.search;
    if (location.hash === hash) renderRoute();
    else location.hash = hash;
    return true;
  }
  // Expose only navigation to same-origin feature documents; never session tokens.
  window.KimonikApp = Object.freeze({isShell:true, navigateHref});

  async function restoreSession() {
    if (checking) return;
    checking = true;
    const turn = ++revision;
    try {
      const sessionResult = await db.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      if (turn !== revision) return;
      if (!sessionResult.data.session) { showLogin(); return; }
      const {data:{user}, error:authError} = await db.auth.getUser();
      if (authError || !user) throw authError || Error('Sesi tidak valid. Silakan masuk ulang.');
      const {data, error} = await db.from('profiles').select('id,nama,username,role').eq('id', user.id).single();
      if (turn !== revision) return;
      if (error) throw error;
      if (!data || !['owner','admin','penjahit'].includes(data.role)) throw Error('Akun ini tidak memiliki akses ke aplikasi Kimonik.');
      const changed = profile?.id !== data.id || profile?.role !== data.role;
      if (changed) clearFrames();
      profile = data;
      $('login-screen').hidden = true;
      $('app-shell').hidden = false;
      $('retry-session').hidden = true;
      $('reset-session').hidden = true;
      renderNav();
      // A session check must not reset a form or the currently open menu.
      if (changed || !activeKey) renderRoute();
    } catch (error) {
      if (turn !== revision) return;
      showLogin('Gagal memeriksa akses: ' + error.message);
      $('retry-session').hidden = false;
      $('reset-session').hidden = false;
    } finally { checking = false; }
  }
  async function logout() {
    $('logout-button').disabled = true;
    try {
      const {error} = await db.auth.signOut();
      if (error) throw error;
      showLogin();
      $('reset-session').hidden = true;
      $('retry-session').hidden = true;
      $('password').value = '';
    } catch (error) {
      const target = profile ? $('route-notice') : $('login-error');
      target.hidden = false;
      target.textContent = 'Gagal keluar: ' + error.message;
    } finally { $('logout-button').disabled = false; }
  }
  $('login-form').addEventListener('submit', async event => {
    event.preventDefault();
    $('login-button').disabled = true;
    $('login-error').textContent = '';
    try {
      if (!db) throw Error('Koneksi aplikasi belum siap. Muat ulang halaman.');
      await kimonikLogin(db, $('identifier').value, $('password').value);
      $('password').value = '';
      await restoreSession();
    } catch (error) { $('login-error').textContent = error.message; }
    finally { $('login-button').disabled = false; }
  });
  $('refresh-module').onclick = () => {
    const item = frames.get(activeKey);
    if (!item || !confirm('Perbarui menu ini? Isian yang belum disimpan pada menu ini akan hilang.')) return;
    item.loaded = false;
    item.failed = false;
    moduleStatus(item);
    startTimer(item);
    item.frame.contentWindow.location.reload();
  };
  $('logout-button').onclick = logout;
  $('reset-session').onclick = logout;
  $('retry-session').onclick = () => {
    if (db) restoreSession();
    else location.reload();
  };
  $('menu-button').onclick = () => {
    const open = document.body.classList.toggle('menu-open');
    $('menu-shade').hidden = !open;
    $('menu-button').setAttribute('aria-expanded', String(open));
    if (open) $('app-nav').querySelector('[aria-current="page"]')?.focus();
  };
  $('menu-shade').onclick = closeMenu;
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeMenu(); $('menu-button').focus(); }
  });
  $('app-nav').addEventListener('click', event => {
    const a = event.target.closest('a[data-route]');
    if (!a || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (a.hash === location.hash) { event.preventDefault(); renderRoute(); }
  });
  window.addEventListener('hashchange', renderRoute);
  // Revalidate role/user when returning to the app, and periodically while open.
  window.addEventListener('focus', () => { if (db && profile) restoreSession(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && db && profile) restoreSession();
  });
  try {
    if (!window.supabase) throw Error('Koneksi belum tersedia. Periksa internet Anda lalu coba lagi.');
    db = supabase.createClient('https://ilxahxzrtzpzhnlskfns.supabase.co', 'sb_publishable_eetxbGhYGFLhJdXhiU2W0A_qG63dTyU');
    db.auth.onAuthStateChange((event, session) => {
      // Run outside Supabase's auth lock; this callback must stay synchronous.
      if (event === 'SIGNED_OUT') {
        revision++;
        showLogin();
      } else if (event === 'SIGNED_IN' && profile && session?.user.id !== profile.id) {
        clearFrames();
        setTimeout(restoreSession, 0);
      }
    });
    setInterval(() => { if (profile && !document.hidden) restoreSession(); }, 60000);
    restoreSession();
  } catch (error) {
    showLogin(error.message);
    $('retry-session').hidden = false;
  }
})();
