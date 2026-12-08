import {mountShippingQueue, shippingQueueStyles} from '../shipping-queue.js?v=20261208-ops1';
// Migrated from admin-order.html; business operations retain their existing payloads.
export const template = "\n\n<header id=\"header\" class=\"hidden\">\n  <div class=\"header-inner\">\n    <div>\n      <div class=\"brand\">Admin Order Kimonik</div>\n      <div class=\"sub\">Kimonik Order V1</div>\n    </div>\n    <div style=\"font-size:12px;text-align:right\">\n      <div id=\"adminName\">Admin</div>\n      <div style=\"opacity:.7\">Administrator</div>\n    </div>\n  </div>\n</header>\n\n<main class=\"container\">\n\n<section id=\"loginPage\">\n\n  <div class=\"login-box\">\n\n    <h2 style=\"margin-top:0\">Admin Order Kimonik</h2>\n\n    <p style=\"font-size:13px;color:var(--muted)\">\n      Masuk menggunakan akun admin Kimonik.\n    </p>\n\n    <div class=\"field\">\n      <label>Username atau Email</label>\n      <input id=\"loginEmail\" type=\"text\">\n    </div>\n\n    <div class=\"field\">\n      <label>Password</label>\n      <input id=\"loginPassword\" type=\"password\">\n    </div>\n\n    <button class=\"btn\" style=\"width:100%\" onclick=\"login()\">\n      Masuk\n    </button>\n\n    <div id=\"loginError\" style=\"font-size:12px;color:var(--danger);margin-top:10px\">\n    </div>\n\n  </div>\n\n</section>\n\n<section id=\"appPage\" class=\"hidden\"><nav aria-label=\"Navigasi Admin Kimonik\" style=\"display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:12px 0 18px;padding:12px;background:#fff;border:1px solid #ded8cf;border-radius:12px\"><span style=\"font-weight:700;margin-right:6px\">Menu Admin</span><a href=\"manajemen-akun.html\" id=\"ownerAccountsLink\" style=\"display:none;text-decoration:none;padding:10px 13px;border-radius:8px;background:#eee8df;color:#292621;font-weight:600\">Manajemen Akun</a><a href=\"admin-order.html\" aria-current=\"page\" style=\"display:inline-block;text-decoration:none;padding:10px 13px;border-radius:8px;background:#292621;color:#fff;font-weight:600\">Order</a><a href=\"master-hpp.html\" style=\"display:inline-block;text-decoration:none;padding:10px 13px;border-radius:8px;background:#eee8df;color:#292621;font-weight:600\">Master HPP</a><a href=\"pembukuan.html\" style=\"display:inline-block;text-decoration:none;padding:10px 13px;border-radius:8px;background:#eee8df;color:#292621;font-weight:600\">Pembukuan</a></nav>\n\n  <div class=\"toolbar\">\n    <a href=\"pembukuan.html\" class=\"btn blue small\" style=\"text-decoration:none\">Pembukuan</a>\n\n    <button class=\"btn small\" onclick=\"loadOrders()\">\n      Refresh\n    </button>\n\n    <button class=\"btn secondary small\" onclick=\"logout()\">\n      Keluar\n    </button>\n\n    <a href=\"order.html\">\n      <button class=\"btn blue small\">\n        Buka Form Order\n      </button>\n    </a>\n\n  </div>\n\n  <div class=\"stats\">\n\n    <div class=\"stat\">\n      <div class=\"stat-label\">Total Order</div>\n      <div class=\"stat-value\" id=\"statTotal\">0</div>\n    </div>\n\n    <div class=\"stat\">\n      <div class=\"stat-label\">Order Baru</div>\n      <div class=\"stat-value\" id=\"statBaru\">0</div>\n    </div>\n\n    <div class=\"stat\">\n      <div class=\"stat-label\">Sudah Lunas</div>\n      <div class=\"stat-value\" id=\"statLunas\">0</div>\n    </div>\n\n    <div class=\"stat\">\n      <div class=\"stat-label\">Total Nilai Order</div>\n      <div class=\"stat-value\" id=\"statOmzet\">Rp0</div>\n    </div>\n\n  </div>\n\n  <section id=\"shippingQueue\" class=\"shipping-queue\" aria-labelledby=\"shippingQueueTitle\"></section>\n\n  <div class=\"filters\">\n\n    <input id=\"searchInput\" placeholder=\"Cari kode, nama, WhatsApp, produk...\" oninput=\"renderOrders()\">\n\n    <select id=\"statusFilter\" onchange=\"renderOrders()\">\n\n      <option value=\"\">Semua status order</option>\n      <option value=\"BARU\">BARU</option>\n      <option value=\"MENUNGGU_PEMBAYARAN\">MENUNGGU PEMBAYARAN</option>\n      <option value=\"LUNAS\">LUNAS</option>\n      <option value=\"DIPROSES\">DIPROSES</option>\n      <option value=\"DIKIRIM\">DIKIRIM</option>\n      <option value=\"SELESAI\">SELESAI</option>\n      <option value=\"DIBATALKAN\">DIBATALKAN</option>\n\n    </select>\n\n    <select id=\"paymentFilter\" onchange=\"renderOrders()\">\n\n      <option value=\"\">Semua pembayaran</option>\n      <option value=\"BELUM_BAYAR\">BELUM BAYAR</option>\n      <option value=\"MENUNGGU_VERIFIKASI\">MENUNGGU VERIFIKASI</option>\n      <option value=\"LUNAS\">LUNAS</option>\n      <option value=\"GAGAL\">GAGAL</option>\n      <option value=\"DIKEMBALIKAN\">DIKEMBALIKAN</option>\n\n    </select>\n\n  </div>\n\n  <div id=\"ordersList\"></div>\n\n</section>\n\n</main>\n\n<div id=\"shippingModal\" class=\"modal hidden\">\n\n  <div class=\"modal-box\">\n\n    <div class=\"modal-head\">\n      <h3 style=\"margin:0\">Input Pengiriman</h3>\n      <button class=\"close\" onclick=\"closeShippingModal()\">×</button>\n    </div>\n\n    <input id=\"shippingOrderId\" type=\"hidden\">\n\n    <div class=\"field\">\n      <label>Kurir</label>\n      <input id=\"shippingCourier\" value=\"J&T\">\n    </div>\n\n    <div class=\"field\">\n      <label>Nomor Resi</label>\n      <input id=\"shippingResi\">\n    </div>\n\n    <button class=\"btn success\" style=\"width:100%\" onclick=\"saveShipping()\">\n      Simpan &amp; Tandai Dikirim\n    </button>\n\n  </div>\n\n</div>\n\n<div id=\"noteModal\" class=\"modal hidden\">\n\n  <div class=\"modal-box\">\n\n    <div class=\"modal-head\">\n      <h3 style=\"margin:0\">Catatan Admin</h3>\n      <button class=\"close\" onclick=\"closeNoteModal()\">×</button>\n    </div>\n\n    <input id=\"noteOrderId\" type=\"hidden\">\n\n    <div class=\"field\">\n      <textarea id=\"adminNote\" rows=\"5\" placeholder=\"Catatan internal admin...\"></textarea>\n    </div>\n\n    <button class=\"btn\" style=\"width:100%\" onclick=\"saveAdminNote()\">\n      Simpan Catatan\n    </button>\n\n  </div>\n\n</div>\n\n\n<div id=\"proofModal\" class=\"modal hidden\">\n\n  <div class=\"modal-box\">\n\n    <div class=\"modal-head\">\n      <h3 style=\"margin:0\">Bukti Pembayaran</h3>\n      <button class=\"close\" onclick=\"closeProofModal()\">×</button>\n    </div>\n\n    <div id=\"proofOrderInfo\" class=\"meta\" style=\"margin-bottom:12px\"></div>\n\n    <div id=\"proofLoading\" class=\"empty\">\n      Memuat bukti pembayaran...\n    </div>\n\n    <img id=\"proofImage\" class=\"hidden\" alt=\"Bukti pembayaran\" style=\"\n        width:100%;\n        max-height:65vh;\n        object-fit:contain;\n        border:1px solid var(--line);\n        border-radius:12px;\n        background:#f6f3ee\n      \">\n\n    <div id=\"proofError\" class=\"hidden\" style=\"color:var(--danger);font-size:13px\"></div>\n\n    <button id=\"proofVerifyBtn\" class=\"btn success hidden\" style=\"width:100%;margin-top:14px\" onclick=\"verifyPaymentFromModal()\">\n      Verifikasi &amp; Tandai Lunas\n    </button>\n\n  </div>\n\n</div>\n\n<div id=\"toast\" class=\"toast hidden\"></div>\n\n\n\n\n";
export const styles = "\n:host{\n  color-scheme:light;\n  --bg:#f6f3ee;\n  --surface:#fff;\n  --surface2:#f1eee8;\n  --text:#292621;\n  --muted:#777168;\n  --line:#ded8cf;\n  --primary:#292621;\n  --success:#2f7d4a;\n  --warning:#b7791f;\n  --danger:#b33a3a;\n  --blue:#4267a8;\n}\n*{box-sizing:border-box}\n.km-module-body{\n  margin:0;\n  font-family:Arial,Helvetica,sans-serif;\n  background:var(--bg);\n  color:var(--text)\n}\nbutton,input,select,textarea{font:inherit}\nbutton{cursor:pointer}\n.hidden{display:none!important}\n\nheader{\n  background:var(--primary);\n  color:#fff;\n  position:sticky;\n  top:0;\n  z-index:30\n}\n.header-inner{\n  max-width:1180px;\n  margin:auto;\n  padding:15px;\n  display:flex;\n  justify-content:space-between;\n  align-items:center;\n  gap:14px\n}\n.brand{font-size:20px;font-weight:800}\n.sub{font-size:11px;opacity:.7;margin-top:3px}\n\n.container{\n  max-width:1180px;\n  margin:auto;\n  padding:20px 14px 80px\n}\n\n.login-box{\n  max-width:420px;\n  margin:60px auto;\n  background:#fff;\n  border:1px solid var(--line);\n  border-radius:16px;\n  padding:22px\n}\n\n.field{margin-bottom:13px}\nlabel{\n  display:block;\n  font-size:12px;\n  font-weight:700;\n  margin-bottom:5px\n}\ninput,select,textarea{\n  width:100%;\n  border:1px solid var(--line);\n  border-radius:10px;\n  padding:10px 11px;\n  background:#fff;\n  outline:none\n}\n\n.btn{\n  border:0;\n  border-radius:10px;\n  padding:10px 13px;\n  background:var(--primary);\n  color:#fff;\n  font-weight:700\n}\n.btn.secondary{background:var(--surface2);color:var(--text)}\n.btn.success{background:var(--success)}\n.btn.warning{background:var(--warning)}\n.btn.danger{background:var(--danger)}\n.btn.blue{background:var(--blue)}\n.btn.small{padding:7px 9px;font-size:12px}\n.btn:disabled{opacity:.5;cursor:not-allowed}\n\n.toolbar{\n  display:flex;\n  flex-wrap:wrap;\n  gap:8px;\n  margin-bottom:16px\n}\n\n.stats{\n  display:grid;\n  grid-template-columns:repeat(4,1fr);\n  gap:10px;\n  margin-bottom:18px\n}\n.stat{\n  background:#fff;\n  border:1px solid var(--line);\n  border-radius:14px;\n  padding:14px\n}\n.stat-label{font-size:12px;color:var(--muted)}\n.stat-value{\n  margin-top:5px;\n  font-size:21px;\n  font-weight:800\n}\n\n.filters{\n  display:grid;\n  grid-template-columns:1fr 190px 190px;\n  gap:8px;\n  margin-bottom:14px\n}\n\n.card{\n  background:#fff;\n  border:1px solid var(--line);\n  border-radius:15px;\n  padding:15px;\n  margin-bottom:12px\n}\n.card-top{\n  display:flex;\n  justify-content:space-between;\n  align-items:flex-start;\n  gap:15px\n}\n.order-code{\n  font-size:17px;\n  font-weight:800\n}\n.meta{\n  font-size:12px;\n  color:var(--muted);\n  line-height:1.65;\n  margin-top:6px\n}\n.badges{\n  display:flex;\n  flex-wrap:wrap;\n  gap:5px;\n  justify-content:flex-end\n}\n.badge{\n  display:inline-block;\n  padding:5px 8px;\n  border-radius:20px;\n  font-size:11px;\n  font-weight:800;\n  background:var(--surface2)\n}\n.badge.success{background:#e3f2e8;color:var(--success)}\n.badge.warning{background:#fff1d7;color:#96610d}\n.badge.blue{background:#e6edf9;color:var(--blue)}\n.badge.danger{background:#fae3e3;color:var(--danger)}\n\n.order-total{\n  font-size:20px;\n  font-weight:800;\n  margin-top:10px\n}\n\n.items{\n  margin-top:13px;\n  background:var(--surface2);\n  border-radius:11px;\n  padding:11px\n}\n.item{\n  display:flex;\n  justify-content:space-between;\n  gap:12px;\n  padding:8px 0;\n  border-bottom:1px solid var(--line)\n}\n.item:last-child{border-bottom:0}\n.item-name{font-size:13px;font-weight:700}\n.item-meta{font-size:11px;color:var(--muted);margin-top:3px}\n\n.actions{\n  display:flex;\n  flex-wrap:wrap;\n  gap:7px;\n  margin-top:13px\n}\n\n.empty{\n  background:#fff;\n  border:1px dashed var(--line);\n  border-radius:14px;\n  text-align:center;\n  padding:35px;\n  color:var(--muted)\n}\n\n.modal{\n  position:fixed;\n  inset:0;\n  background:rgba(0,0,0,.45);\n  z-index:100;\n  display:flex;\n  justify-content:center;\n  align-items:center;\n  padding:14px\n}\n.modal-box{\n  background:#fff;\n  width:min(520px,100%);\n  border-radius:16px;\n  padding:18px;\n  max-height:90vh;\n  overflow:auto\n}\n.modal-head{\n  display:flex;\n  justify-content:space-between;\n  align-items:center;\n  gap:10px;\n  margin-bottom:15px\n}\n.close{\n  border:0;\n  background:transparent;\n  font-size:24px\n}\n\n.toast{\n  position:fixed;\n  right:15px;\n  bottom:15px;\n  background:#292621;\n  color:#fff;\n  padding:12px 15px;\n  border-radius:10px;\n  z-index:200;\n  max-width:340px\n}\n.toast.error{background:var(--danger)}\n\n@media(max-width:760px){\n  .stats{grid-template-columns:repeat(2,1fr)}\n  .filters{grid-template-columns:1fr}\n  .card-top{flex-direction:column}\n  .badges{justify-content:flex-start}\n}\n" + shippingQueueStyles;
export const premium = true;
export const dependencies = [];
export function mount(context) {
const {document,window,location,setTimeout,clearTimeout,setInterval,clearInterval,kimonikLogin,kimonikAccessDenied} = context;


const SUPABASE_URL =
"https://ilxahxzrtzpzhnlskfns.supabase.co";

const SUPABASE_KEY =
"sb_publishable_eetxbGhYGFLhJdXhiU2W0A_qG63dTyU";

const supabaseClient =
context.client;

let currentUser = null;
let currentProfile = null;
let orders = [];
const shippingQueue = mountShippingQueue({
  document,
  root: document.getElementById("shippingQueue"),
  client: supabaseClient,
  onOpen: openOrderFromQueue,
});

function openOrderFromQueue(code) {
  if (!orders.some(order => String(order.kode_order ?? "").trim() === code)) {
    showToast("Pesanan belum tersedia di daftar. Coba perbarui halaman Pesanan.", true);
    return;
  }
  const search = document.getElementById("searchInput");
  document.getElementById("statusFilter").value = "";
  document.getElementById("paymentFilter").value = "";
  search.value = code;
  renderOrders();
  search.focus({ preventScroll: true });
  search.scrollIntoView({ block: "center" });
}


let proofOrderId = null;
let proofObjectUrl = null;


function esc(v){

  return String(v ?? "")
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");

}


function rupiah(v){

  return new Intl.NumberFormat(
    "id-ID",
    {
      style:"currency",
      currency:"IDR",
      maximumFractionDigits:0
    }
  ).format(Number(v || 0));

}


function dateID(v){

  if(!v)
    return "-";

  return new Date(v)
    .toLocaleString(
      "id-ID",
      {
        day:"2-digit",
        month:"2-digit",
        year:"numeric",
        hour:"2-digit",
        minute:"2-digit"
      }
    );

}


function showToast(message,error=false){

  const el =
    document.getElementById("toast");

  el.textContent = message;

  el.classList.remove("hidden");

  el.classList.toggle(
    "error",
    error
  );

  clearTimeout(showToast._timer);

  showToast._timer =
    setTimeout(
      ()=>el.classList.add("hidden"),
      3500
    );

}


function orderBadge(status){

  let cls = "";

  if(status === "SELESAI")
    cls = "success";

  else if(status === "DIKIRIM")
    cls = "blue";

  else if(status === "LUNAS")
    cls = "success";

  else if(status === "BARU")
    cls = "warning";

  else if(status === "DIBATALKAN")
    cls = "danger";

  return `
    <span class="badge ${cls}">
      ${esc(status)}
    </span>
  `;

}


function paymentBadge(status){

  let cls = "";

  if(status === "LUNAS")
    cls = "success";

  else if(status === "BELUM_BAYAR")
    cls = "warning";

  else if(status === "MENUNGGU_VERIFIKASI")
    cls = "blue";

  else if(status === "GAGAL")
    cls = "danger";

  return `
    <span class="badge ${cls}">
      ${esc(status)}
    </span>
  `;

}


async function login(){

  const email =
    document
      .getElementById("loginEmail")
      .value
      .trim();

  const password =
    document
      .getElementById("loginPassword")
      .value;

  document
    .getElementById("loginError")
    .textContent = "";


  let data, error;
  try {
    const response = await fetch("https://ilxahxzrtzpzhnlskfns.supabase.co/functions/v1/kimonik-login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": "sb_publishable_eetxbGhYGFLhJdXhiU2W0A_qG63dTyU"
      },
      body: JSON.stringify({ identifier: email, password })
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || "Login gagal");
    const sessionResult = await supabaseClient.auth.setSession({
      access_token: result.access_token,
      refresh_token: result.refresh_token
    });
    if (sessionResult.error || !sessionResult.data.user)
      throw new Error(sessionResult.error?.message || "Gagal menyimpan sesi");
    data = sessionResult.data;
  } catch (err) {
    error = err;
  }


  if(error){

    document
      .getElementById("loginError")
      .textContent =
        error.message;

    return;

  }


  currentUser =
    data.user;

  await loadProfile();

}


async function loadProfile(){

  const {data,error} =
    await supabaseClient
      .from("profiles")
      .select("*")
      .eq(
        "id",
        currentUser.id
      )
      .single();


  if(error){

    showToast(
      "Profil tidak ditemukan.",
      true
    );

    return;

  }


  const role =
    String(data.role || "")
      .trim()
      .toLowerCase();


  if(!["admin","owner"].includes(role)){

    await supabaseClient.auth.signOut();

    showToast(
      "Akun ini bukan admin.",
      true
    );

    return;

  }


  currentProfile = data;
  if(role==="owner") document.getElementById("ownerAccountsLink").style.display="inline-block";

  document
    .getElementById("adminName")
    .textContent =
      data.nama ||
      currentUser.email;


  document
    .getElementById("loginPage")
    .classList.add("hidden");


  document
    .getElementById("appPage")
    .classList.remove("hidden");


  document
    .getElementById("header")
    .classList.remove("hidden");


  await loadOrders();

}


async function logout(){

  await supabaseClient.auth.signOut();

  location.reload();

}


async function loadOrders(){

  if (currentProfile) void shippingQueue.refresh();

  const {data,error} =
    await supabaseClient.rpc(
      "admin_get_orders"
    );


  if(error){

    console.error(error);

    showToast(
      "Gagal membaca order: " +
      error.message,
      true
    );

    return;

  }


  orders =
    Array.isArray(data)
    ? data
    : [];


  renderStats();

  renderOrders();

}


function renderStats(){

  document
    .getElementById("statTotal")
    .textContent =
      orders.length;


  document
    .getElementById("statBaru")
    .textContent =
      orders.filter(
        x =>
          x.status === "BARU"
      ).length;


  document
    .getElementById("statLunas")
    .textContent =
      orders.filter(
        x =>
          x.status_pembayaran === "LUNAS"
      ).length;


  const omzet =
    orders.reduce(
      (a,x)=>
        a + Number(x.total || 0),
      0
    );


  document
    .getElementById("statOmzet")
    .textContent =
      rupiah(omzet);

}


function renderOrders(){

  const el =
    document.getElementById(
      "ordersList"
    );


  const search =
    document
      .getElementById("searchInput")
      .value
      .trim()
      .toLowerCase();


  const status =
    document
      .getElementById("statusFilter")
      .value;


  const payment =
    document
      .getElementById("paymentFilter")
      .value;


  const filtered =
    orders.filter(
      o => {

        if(
          status &&
          o.status !== status
        )
          return false;


        if(
          payment &&
          o.status_pembayaran !== payment
        )
          return false;


        if(search){

          const text = [
            o.kode_order,
            o.customer?.nama,
            o.customer?.whatsapp,
            o.customer?.alamat,
            ...(o.items || [])
              .map(
                i =>
                  [
                    i.nama_produk,
                    i.nama_variasi,
                    i.sku
                  ].join(" ")
              )
          ]
          .join(" ")
          .toLowerCase();


          if(!text.includes(search))
            return false;

        }


        return true;

      }
    );


  if(!filtered.length){

    el.innerHTML =
      '<div class="empty">Tidak ada order ditemukan.</div>';

    return;

  }


  el.innerHTML =
    filtered.map(
      o => {

        const customer =
          o.customer || {};


        const items =
          Array.isArray(o.items)
          ? o.items
          : [];


        return `

        <div class="card">

          <div class="card-top">

            <div>

              <div class="order-code">
                ${esc(o.kode_order)}
              </div>

              <div class="meta">

                ${dateID(o.created_at)}
                <br>

                Customer:
                <strong>
                  ${esc(customer.nama || "-")}
                </strong>

                <br>

                WhatsApp:
                ${esc(customer.whatsapp || "-")}

                <br>

                Alamat:
                ${esc(customer.alamat || "-")}

                ${
                  customer.kabupaten
                  ? `<br>${esc(customer.kabupaten)}`
                  : ""
                }

                ${
                  customer.provinsi
                  ? `, ${esc(customer.provinsi)}`
                  : ""
                }

              </div>

            </div>


            <div class="badges">

              ${orderBadge(o.status)}

              ${paymentBadge(
                o.status_pembayaran
              )}

            </div>

          </div>


          <div class="order-total">
            ${rupiah(o.total)}
          </div>


          <div class="items">

            ${
              items.map(
                i => `

                <div class="item">

                  <div>

                    <div class="item-name">
                      ${esc(i.nama_produk)}
                    </div>

                    <div class="item-meta">

                      ${
                        i.nama_variasi
                        ? esc(i.nama_variasi) + " · "
                        : ""
                      }

                      ${esc(i.sku || "-")}

                    </div>

                  </div>


                  <div style="text-align:right">

                    <strong>
                      ${i.qty} ×
                      ${rupiah(i.harga_satuan)}
                    </strong>

                    <div class="item-meta">
                      ${rupiah(i.subtotal)}
                    </div>

                  </div>

                </div>

                `
              ).join("")
            }

          </div>


          ${
            o.nomor_resi

            ? `

              <div class="meta" style="margin-top:10px">

                Pengiriman:
                <strong>
                  ${esc(o.kurir || "J&T")}
                </strong>

                · Resi:
                <strong>
                  ${esc(o.nomor_resi)}
                </strong>

              </div>

            `

            : ""
          }


          ${
            o.catatan_customer

            ? `

              <div class="meta" style="margin-top:8px">

                Catatan customer:
                ${esc(o.catatan_customer)}

              </div>

            `

            : ""
          }


          ${
            o.catatan_admin

            ? `

              <div class="meta" style="margin-top:8px">

                Catatan admin:
                ${esc(o.catatan_admin)}

              </div>

            `

            : ""
          }


          <div class="actions">

            ${
              o.status_pembayaran === "MENUNGGU_VERIFIKASI"

              ? `

                <button
                  class="btn warning small"
                  onclick="openProofModal(${o.id})">

                  Lihat Bukti

                </button>

              `

              : ""
            }


            ${
              o.status_pembayaran !== "LUNAS"

              ? `

                <button
                  class="btn success small"
                  onclick="markPaid(${o.id})">

                  Tandai Lunas

                </button>

              `

              : ""
            }


            ${
              o.status === "BARU" ||
              o.status === "LUNAS"

              ? `

                <button
                  class="btn blue small"
                  onclick="setStatus(${o.id},'DIPROSES')">

                  Proses Order

                </button>

              `

              : ""
            }


            ${
              o.status === "DIPROSES"

              ? `

                <button
                  class="btn blue small"
                  onclick="openShippingModal(${o.id})">

                  Input Resi

                </button>

              `

              : ""
            }


            ${
              o.status === "DIKIRIM"

              ? `

                <button
                  class="btn success small"
                  onclick="setStatus(${o.id},'SELESAI')">

                  Tandai Selesai

                </button>

              `

              : ""
            }


            <button
              class="btn secondary small"
              onclick="openNoteModal(${o.id})">

              Catatan

            </button>


            <button
              class="btn blue small"
              onclick="printShippingLabel(${Number(o.id)})">
              Cetak Label 10×15
            </button>

            ${
              o.status !== "SELESAI" &&
              o.status !== "DIBATALKAN"

              ? `

                <button
                  class="btn danger small"
                  onclick="setStatus(${o.id},'DIBATALKAN')">

                  Batalkan

                </button>

              `

              : ""
            }

          </div>

        </div>

        `;

      }
    ).join("");

}



// Label satu lembar 100x150 mm; packing list dicetak terpisah bila diperlukan.
function printShippingLabel(orderId){
  const order = orders.find(o => Number(o.id) === Number(orderId));
  if(!order){ showToast("Order tidak ditemukan.", true); return; }
  const c = order.customer || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const safe = v => esc(v == null || v === "" ? "-" : v);
  const address = [c.alamat,c.kecamatan,c.kabupaten,c.provinsi,c.kode_pos]
    .filter(v => v != null && String(v).trim()).map(safe).join(", ");
  const totalQty = items.reduce((n,i)=>n+(Number(i.qty)||0),0);
  // Cadangan ruang untuk barcode, alamat, dan catatan: maksimal empat baris item pada label.
  // Packing list lengkap tetap tersedia tanpa mengubah data order.
  const detailLength = items.reduce((n,i)=>n+String(i.nama_produk||'').length+String(i.nama_variasi||'').length,0);
  const needsPacking = items.length > 4 || detailLength > 185 || String(order.catatan_customer||'').length > 110;
  const labelItems = needsPacking ? items.slice(0,3) : items;
  const makeRows = (arr) => arr.map((i,idx)=>`<tr><td><strong>${idx+1}. ${safe(i.nama_produk)}</strong>${i.nama_variasi ? `<div class="muted">${safe(i.nama_variasi)}</div>` : ''}</td><td class="qty">${Number(i.qty)||0} pcs</td></tr>`).join('');
  const resiRaw = String(order.nomor_resi || '').trim();
  const resiForBarcode = /^[\x20-\x7e]{1,80}$/.test(resiRaw) ? resiRaw : '';
  const w = window.open('', '_blank', 'width=580,height=800');
  if(!w){showToast('Izinkan pop-up untuk mencetak label.',true);return;}
  const html = `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Label ${safe(order.kode_order)}</title>
  <style>
    @page{size:100mm 150mm;margin:0}
    *{box-sizing:border-box}html,body{margin:0;padding:0;background:#fff;color:#111;font-family:Arial,sans-serif}
    .printbar{padding:12px;background:#eee;display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
    .printbar button{padding:10px 14px;cursor:pointer;font-weight:bold}
    .sheet{width:100mm;height:150mm;padding:4mm;overflow:hidden;overflow-wrap:anywhere;margin:0 auto;background:#fff}
    .head{display:flex;justify-content:space-between;align-items:center;gap:4mm}
    .brand{font-size:20pt;font-weight:900}.courier{font-size:12pt;font-weight:bold}
    .rule{border-top:2px solid #111;margin:2.5mm 0}.thin{border-top:1px solid #555;margin:2mm 0}
    .hint{font-size:7.5pt;font-weight:bold;color:#444;margin-bottom:.8mm}
    .resi{font-size:15pt;font-weight:900;overflow-wrap:anywhere}
    .barcode-wrap{text-align:center;margin:1.5mm 0}.barcode-wrap svg{width:100%;max-height:20mm}
    .barcode-error{font-size:8pt;color:#a00}
    .name{font-size:11pt;font-weight:800}.detail{font-size:9pt;line-height:1.25}
    .muted{font-size:7.5pt;color:#444;margin-top:.5mm}
    table{width:100%;border-collapse:collapse;font-size:8.5pt}td{padding:1.4mm 0;border-bottom:1px dashed #bbb;vertical-align:top}
    td.qty{text-align:right;white-space:nowrap;font-weight:bold;padding-left:2mm}
    .foot{font-size:8.5pt;font-weight:bold;display:flex;justify-content:space-between;gap:2mm}
    .sender{display:flex;gap:2mm;align-items:baseline;font-size:9pt}
    .sender strong{font-size:10pt}
    .packing{display:none}.packing .detail{font-size:9pt}.packing table{font-size:9pt}
    .packing td{padding:2mm 0}
    .notice{font-size:8pt;font-weight:bold;margin-top:2mm}
    @media screen{.sheet{border:1px solid #ddd;margin:12px auto}}
    @media print{.printbar{display:none!important}.sheet{border:0!important;margin:0!important;page-break-after:avoid;break-after:avoid}body.mode-label .packing{display:none!important}body.mode-packing .label{display:none!important}body.mode-packing .packing{display:block!important}}
  </style><script src="https://cdn.jsdelivr.net/npm/jsbarcode@3.11.6/dist/JsBarcode.all.min.js"><\/script></head>
  <body class="mode-label">
  <div class="printbar"><button onclick="document.body.className='mode-label';window.print()">Cetak Label 10×15</button>
  ${needsPacking ? `<button onclick="document.body.className='mode-packing';window.print()">Cetak Packing List</button><span style="font-size:12px;align-self:center">Packing list disarankan untuk order ini</span>` : ''}</div>
  <div class="sheet label">
    <div class="head"><div class="brand">KIMONIK</div><div class="courier">${safe(order.kurir||'J&T')}</div></div>
    <div class="rule"></div>
    <div class="hint">NOMOR RESI</div><div class="resi">${safe(order.nomor_resi)}</div>
    ${resiForBarcode ? `<div class="barcode-wrap"><svg id="resiBarcode" aria-label="Barcode nomor resi"></svg><div id="barcodeError" class="barcode-error"></div></div>` : '<div class="muted">Barcode tersedia setelah resi diisi.</div>'}
    <div class="muted">Label internal Kimonik — bukan airway bill resmi kurir</div>
    <div class="thin"></div><div class="hint">PENERIMA</div><div class="name">${safe(c.nama)}</div>
    <div class="detail">WhatsApp: ${safe(c.whatsapp)}<br>${address||'-'}</div>
    <div class="thin"></div><div class="hint">PENGIRIM</div>
    <div class="sender"><strong>KIMONIK</strong><span>HP: 081227675034</span></div>
    <div class="thin"></div><div class="hint">DETAIL PRODUK</div>
    <table>${makeRows(labelItems)||'<tr><td>Detail produk tidak tersedia</td></tr>'}</table>
    ${needsPacking ? '<div class="notice">Rincian lengkap: lihat packing list terpisah</div>' : ''}
    <div class="thin"></div><div class="foot"><span>ORDER: ${safe(order.kode_order)}</span><span>${totalQty} PCS</span></div>
    ${!needsPacking && order.catatan_customer ? `<div class="thin"></div><div class="hint">CATATAN PELANGGAN</div><div class="detail">${safe(order.catatan_customer)}</div>` : ''}
  </div>
  ${needsPacking ? `<div class="sheet packing"><div class="head"><div class="brand">KIMONIK</div><div>PACKING LIST</div></div>
    <div class="rule"></div><div class="detail"><strong>Order:</strong> ${safe(order.kode_order)}<br><strong>Penerima:</strong> ${safe(c.nama)}<br><strong>Resi:</strong> ${safe(order.nomor_resi)}</div>
    <div class="thin"></div><div class="hint">SELURUH PRODUK</div><table>${makeRows(items)}</table>
    <div class="thin"></div><div class="foot"><span>${items.length} jenis produk</span><span>TOTAL ${totalQty} PCS</span></div>
    ${order.catatan_customer ? `<div class="thin"></div><div class="hint">CATATAN PELANGGAN</div><div class="detail">${safe(order.catatan_customer)}</div>` : ''}
  </div>` : ''}
  <script>(function(){
    const resi=${JSON.stringify(resiForBarcode).replace(/</g,'\\u003c')};
    const el=document.getElementById('resiBarcode');if(!el)return;
    if(typeof JsBarcode!=='function'){document.getElementById('barcodeError').textContent='Barcode belum termuat. Periksa koneksi internet.';return;}
    try{JsBarcode(el,resi,{format:'CODE128',displayValue:false,margin:0,width:2,height:58});}
    catch(e){document.getElementById('barcodeError').textContent='Nomor resi tidak dapat dijadikan barcode.';}
  })();<\/script></body></html>`;
  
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
 
}

async function setStatus(
  orderId,
  status
){

  const {error} =
    await supabaseClient.rpc(
      "admin_update_order_status",
      {
        p_order_id:
          orderId,

        p_status:
          status
      }
    );


  if(error){

    showToast(
      error.message,
      true
    );

    return;

  }


  showToast(
    "Status order diperbarui."
  );


  await loadOrders();

}


async function markPaid(
  orderId
){

  const order =
    orders.find(
      x =>
        Number(x.id) ===
        Number(orderId)
    );


  if(!order){

    showToast(
      "Order tidak ditemukan.",
      true
    );

    return;
  }


  const yakin =
    confirm(
      `Tandai ${order.kode_order} sebagai LUNAS?`
    );


  if(!yakin)
    return;


  const {data,error} =
    await supabaseClient.functions.invoke(
      "admin-verifikasi-pembayaran",
      {
        body:{
          action:"verify",
          order_id:Number(orderId)
        }
      }
    );


  if(error || !data?.success){

    showToast(
      data?.message ||
      error?.message ||
      "Verifikasi pembayaran gagal.",
      true
    );

    return;
  }


  showToast(
    data?.email_sent
      ? "Pembayaran LUNAS dan email customer terkirim."
      : "Pembayaran ditandai LUNAS."
  );


  closeProofModal();

  await loadOrders();

}



async function openProofModal(
  orderId
){

  const order =
    orders.find(
      x =>
        Number(x.id) ===
        Number(orderId)
    );


  proofOrderId =
    Number(orderId);


  document
    .getElementById(
      "proofModal"
    )
    .classList.remove(
      "hidden"
    );


  document
    .getElementById(
      "proofOrderInfo"
    )
    .textContent =
    order
      ? `${order.kode_order} · ${order.customer?.nama || "-"}`
      : `Order #${orderId}`;


  const loading =
    document.getElementById(
      "proofLoading"
    );


  const image =
    document.getElementById(
      "proofImage"
    );


  const errorEl =
    document.getElementById(
      "proofError"
    );


  const verifyBtn =
    document.getElementById(
      "proofVerifyBtn"
    );


  loading.classList.remove(
    "hidden"
  );

  image.classList.add(
    "hidden"
  );

  errorEl.classList.add(
    "hidden"
  );

  verifyBtn.classList.add(
    "hidden"
  );


  image.removeAttribute(
    "src"
  );


  if(proofObjectUrl){

    URL.revokeObjectURL(
      proofObjectUrl
    );

    proofObjectUrl =
      null;

  }


  try{

    const {
      data:{
        session
      }
    } =
      await supabaseClient.auth
        .getSession();


    if(!session?.access_token){

      throw new Error(
        "Sesi admin tidak tersedia."
      );

    }


    const response =
      await fetch(
        `${SUPABASE_URL}/functions/v1/admin-verifikasi-pembayaran`,
        {
          method:"POST",

          headers:{
            "Authorization":
              `Bearer ${session.access_token}`,

            "apikey":
              SUPABASE_KEY,

            "Content-Type":
              "application/json"
          },

          body:
            JSON.stringify({
              action:"proof",
              order_id:Number(orderId)
            })
        }
      );


    if(!response.ok){

      const problem =
        await response.json()
          .catch(()=>({}));

      throw new Error(
        problem?.message ||
        "Gagal memuat bukti pembayaran."
      );

    }


    const blob =
      await response.blob();


    proofObjectUrl =
      URL.createObjectURL(
        blob
      );


    image.src =
      proofObjectUrl;


    loading.classList.add(
      "hidden"
    );


    image.classList.remove(
      "hidden"
    );


    if(
      order?.status_pembayaran !==
      "LUNAS"
    ){

      verifyBtn.classList.remove(
        "hidden"
      );

    }


  }catch(error){

    console.error(error);

    loading.classList.add(
      "hidden"
    );

    errorEl.textContent =
      error?.message ||
      "Gagal memuat bukti pembayaran.";

    errorEl.classList.remove(
      "hidden"
    );

  }

}



function closeProofModal(){

  document
    .getElementById(
      "proofModal"
    )
    .classList.add(
      "hidden"
    );


  proofOrderId =
    null;


  if(proofObjectUrl){

    URL.revokeObjectURL(
      proofObjectUrl
    );

    proofObjectUrl =
      null;

  }

}



async function verifyPaymentFromModal(){

  if(!proofOrderId)
    return;


  await markPaid(
    proofOrderId
  );

}



function openShippingModal(
  orderId
){

  document
    .getElementById(
      "shippingOrderId"
    )
    .value =
      orderId;


  document
    .getElementById(
      "shippingCourier"
    )
    .value =
      "J&T";


  document
    .getElementById(
      "shippingResi"
    )
    .value =
      "";


  document
    .getElementById(
      "shippingModal"
    )
    .classList.remove(
      "hidden"
    );

}


function closeShippingModal(){

  document
    .getElementById(
      "shippingModal"
    )
    .classList.add(
      "hidden"
    );

}


async function saveShipping(){

  const id =
    Number(
      document
        .getElementById(
          "shippingOrderId"
        )
        .value
    );


  const kurir =
    document
      .getElementById(
        "shippingCourier"
      )
      .value
      .trim();


  const resi =
    document
      .getElementById(
        "shippingResi"
      )
      .value
      .trim();


  if(!resi){

    showToast(
      "Nomor resi wajib diisi.",
      true
    );

    return;

  }


  const {error} =
    await supabaseClient.rpc(
      "admin_update_shipping",
      {
        p_order_id:
          id,

        p_kurir:
          kurir,

        p_nomor_resi:
          resi
      }
    );


  if(error){

    showToast(
      error.message,
      true
    );

    return;

  }


  closeShippingModal();

  showToast(
    "Pengiriman berhasil disimpan."
  );


  await loadOrders();

}


function openNoteModal(
  orderId
){

  const order =
    orders.find(
      x =>
        Number(x.id) ===
        Number(orderId)
    );


  document
    .getElementById(
      "noteOrderId"
    )
    .value =
      orderId;


  document
    .getElementById(
      "adminNote"
    )
    .value =
      order?.catatan_admin || "";


  document
    .getElementById(
      "noteModal"
    )
    .classList.remove(
      "hidden"
    );

}


function closeNoteModal(){

  document
    .getElementById(
      "noteModal"
    )
    .classList.add(
      "hidden"
    );

}


async function saveAdminNote(){

  const id =
    Number(
      document
        .getElementById(
          "noteOrderId"
        )
        .value
    );


  const note =
    document
      .getElementById(
        "adminNote"
      )
      .value
      .trim();


  const {error} =
    await supabaseClient.rpc(
      "admin_update_order_note",
      {
        p_order_id:
          id,

        p_catatan:
          note
      }
    );


  if(error){

    showToast(
      error.message,
      true
    );

    return;

  }


  closeNoteModal();

  showToast(
    "Catatan admin disimpan."
  );


  await loadOrders();

}


async function init(){
  // Reuse the same Supabase session as Dashboard Admin.


  const {
    data:{
      session
    }
  } =
    await supabaseClient.auth
      .getSession();


  if(
    session &&
    session.user
  ){

    currentUser =
      session.user;

    await loadProfile();

  }

}


init();


return {actions:{esc,rupiah,dateID,showToast,orderBadge,paymentBadge,login,loadProfile,logout,loadOrders,renderStats,renderOrders,printShippingLabel,setStatus,markPaid,openProofModal,closeProofModal,verifyPaymentFromModal,openShippingModal,closeShippingModal,saveShipping,openNoteModal,closeNoteModal,saveAdminNote,init},assign:{"currentUser":value=>currentUser=value,"currentProfile":value=>currentProfile=value,"orders":value=>orders=value,"proofOrderId":value=>proofOrderId=value,"proofObjectUrl":value=>proofObjectUrl=value}};
}
