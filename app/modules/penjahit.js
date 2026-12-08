import {mountAllocationWorkbench} from '../allocation-workbench.js?v=20261208-ops1';
import {buildTailorSlip} from '../tailor-slip.js?v=20261208-slip1';
import {buildPayrollReadiness} from '../payroll-readiness.js?v=20261208-ops1';
import {fetchAllRows} from '../data.js?v=20261201-fix1';
// Migrated from penjahit.html; business operations retain their existing payloads.
export const template = "\n\n<header id=\"header\" class=\"hidden\">\n\n<div class=\"header-inner\">\n\n<div>\n\n<div class=\"brand\">\nGarapan Penjahit Kimonik\n</div>\n\n<div style=\"font-size:11px;opacity:.65;margin-top:3px\">\nV42\n</div>\n\n</div>\n\n<div class=\"header-user\">\n\n<div id=\"userName\">-</div>\n<div id=\"userRole\">-</div>\n\n</div>\n\n</div>\n\n</header>\n\n\n<main class=\"container\">\n\n\n<section id=\"loginPage\">\n\n<div class=\"login-box\">\n\n<h2>Garapan Penjahit Kimonik</h2>\n\n<p style=\"color:var(--muted);font-size:13px\">\nSilakan masuk untuk mengakses garapan.\n</p>\n\n<div class=\"field\">\n\n<label>Username atau Email</label>\n\n<input id=\"loginEmail\" type=\"text\" autocomplete=\"username\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Password</label>\n\n<input id=\"loginPassword\" type=\"password\" autocomplete=\"current-password\">\n\n</div>\n\n\n<button class=\"btn\" style=\"width:100%\" onclick=\"login()\">\n\nMasuk\n\n</button>\n\n<div id=\"loginError\" style=\"color:var(--danger);font-size:13px;margin-top:12px\">\n</div>\n\n</div>\n\n</section>\n\n\n\n<section id=\"appPage\" class=\"hidden\">\n\n\n<div class=\"toolbar\">\n\n<button class=\"btn small\" onclick=\"loadAll()\">\n\nRefresh\n\n</button>\n\n<button class=\"btn secondary small\" onclick=\"logout()\">\n\nKeluar\n\n</button>\n\n</div>\n\n\n\n<!-- =====================================================\n     ADMIN\n===================================================== -->\n\n<section id=\"adminPage\" class=\"hidden\">\n\n\n<h2>Approval</h2>\n\n<div class=\"notice\">\n\nSetoran dari penjahit yang sudah selesai akan muncul di sini\nuntuk diperiksa dan disetujui Admin.\n\n</div>\n\n\n<h3 class=\"section-title\" style=\"margin-top:12px\">\n\nSetoran Menunggu Approval\n\n</h3>\n\n\n<div class=\"list-tools\">\n\n<input id=\"adminSetoranSearch\" placeholder=\"Cari produk, SKU, penjahit...\" oninput=\"adminSetoranPage=1;renderAdminSetoran()\">\n\n<select id=\"adminSetoranFilter\" onchange=\"adminSetoranPage=1;renderAdminSetoran()\">\n\n<option value=\"Menunggu\">\nMenunggu Approval\n</option>\n\n<option value=\"arsip\">Arsip</option><option value=\"all\" selected>\nSemua Status\n</option>\n\n<option value=\"Disetujui\">\nDisetujui\n</option>\n\n<option value=\"Ditolak\">\nDitolak\n</option>\n\n</select>\n\n</div>\n\n\n<div id=\"adminSetoran\"></div>\n\n<div id=\"allocationWorkbench\"></div>\n\n\n\n<h2 class=\"section-title\">\nDashboard Admin\n</h2>\n\n\n<div class=\"stats\">\n\n\n<div class=\"stat\">\n\n<div class=\"stat-label\">\nTotal Garapan\n</div>\n\n<div class=\"stat-value\" id=\"statGarapan\">\n0\n</div>\n\n</div>\n\n\n<div class=\"stat\">\n\n<div class=\"stat-label\">\nTotal Order\n</div>\n\n<div class=\"stat-value\" id=\"statOrder\">\n0\n</div>\n\n</div>\n\n\n<div class=\"stat\">\n\n<div class=\"stat-label\">\nSudah Selesai\n</div>\n\n<div class=\"stat-value\" id=\"statSelesai\">\n0\n</div>\n\n</div>\n\n\n<div class=\"stat\">\n\n<div class=\"stat-label\">\nMenunggu Approval\n</div>\n\n<div class=\"stat-value\" id=\"statPending\">\n0\n</div>\n\n</div>\n\n\n</div>\n\n\n\n<div class=\"stats money-stats\">\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nTotal Upah Periode Ini\n</div>\n\n<div class=\"stat-value\" id=\"statUpah\">\nRp0\n</div>\n\n</div>\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nSudah Dibayar\n</div>\n\n<div class=\"stat-value money-positive\" id=\"statDibayar\">\nRp0\n</div>\n\n</div>\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nSisa Pembayaran\n</div>\n\n<div class=\"stat-value money-warning\" id=\"statSisa\">\nRp0\n</div>\n\n</div>\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nPeriode\n</div>\n\n<div class=\"stat-value\" id=\"statPeriode\" style=\"font-size:15px\">\n-\n</div>\n\n</div>\n\n\n</div>\n\n\n\n<section class=\"card\" id=\"payrollReadiness\" aria-labelledby=\"payrollReadinessTitle\">\n<h3 id=\"payrollReadinessTitle\">Cek Totalan Kamis</h3>\n<p class=\"meta\">Periksa setoran, tarif, dan saldo upah sebelum membayar.</p>\n<div id=\"payrollReadinessContent\" aria-live=\"polite\">Memuat data pengecekan…</div>\n<div class=\"actions\"><button type=\"button\" class=\"btn secondary small\" onclick=\"loadAll()\">Perbarui cek</button></div>\n</section>\n\n<div style=\"margin-bottom:20px\">\n\n<button class=\"btn blue total-btn\" onclick=\"openTotalanMingguan()\">\n\nTOTALAN MINGGUAN\n\n</button>\n\n</div>\n\n\n\n<div class=\"card\">\n\n<h3>\nTambah Garapan\n</h3>\n\n\n<div class=\"field\">\n\n<label>Produk</label>\n\n<input id=\"addProduk\" placeholder=\"Contoh: Kemeja Tenun\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>SKU</label>\n\n<input id=\"addSku\" placeholder=\"SKU\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Jumlah</label>\n\n<input id=\"addJumlah\" type=\"number\" min=\"1\" placeholder=\"Contoh: 10\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Harga / pcs</label>\n\n<input id=\"addHarga\" type=\"number\" min=\"0\" placeholder=\"Contoh: 25000\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Pilih Penjahit</label>\n\n<select id=\"addPenjahitSelect\">\n\n<option value=\"\">\nMemuat daftar penjahit...\n</option>\n\n</select>\n\n<div style=\"color:var(--muted);font-size:11px;margin-top:5px\">\n\nNama penjahit diambil otomatis dari akun dengan role penjahit.\n\n</div>\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Tanggal Kirim</label>\n\n<input id=\"addTanggal\" type=\"date\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Target Selesai</label>\n\n<input id=\"addTarget\" type=\"date\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Catatan</label>\n\n<textarea id=\"addCatatan\" rows=\"3\" placeholder=\"Catatan untuk penjahit...\"></textarea>\n\n</div>\n\n\n<button class=\"btn\" onclick=\"tambahGarapan()\">\n\nTambah Garapan\n\n</button>\n\n</div>\n\n\n\n<h3 class=\"section-title\">\nDaftar Garapan\n</h3>\n\n\n<div class=\"list-tools\">\n\n<input id=\"adminGarapanSearch\" placeholder=\"Cari produk, SKU, penjahit...\" oninput=\"adminGarapanPage=1;renderAdminGarapan()\">\n\n\n<select id=\"adminGarapanFilter\" onchange=\"adminGarapanPage=1;renderAdminGarapan()\">\n\n<option value=\"arsip\">Arsip</option><option value=\"all\" selected>\nSemua Status\n</option>\n\n<option value=\"Dikirim\">\nDikirim\n</option>\n\n<option value=\"Diproses\">\nDiproses\n</option>\n\n<option value=\"Selesai\">\nSelesai\n</option>\n\n<option value=\"Menunggu\">\nMenunggu Approval\n</option>\n\n</select>\n\n</div>\n\n\n<div id=\"adminGarapan\"></div>\n\n\n</section>\n\n\n\n\n<!-- =====================================================\n     PENJAHIT\n===================================================== -->\n\n<section id=\"penjahitPage\" class=\"hidden\">\n\n<section class=\"card km-slip\" id=\"weeklySlip\" aria-labelledby=\"weeklySlipTitle\">\n <h2 id=\"weeklySlipTitle\">Slip Upah Mingguan</h2>\n <p class=\"meta\">Periode ditutup setiap Kamis pukul 17.00 WIB.</p>\n <div class=\"actions km-slip-actions\">\n  <button class=\"btn secondary small\" onclick=\"selectWeeklySlip('previous')\">Minggu sebelumnya</button>\n  <button class=\"btn secondary small\" id=\"weeklySlipNext\" onclick=\"selectWeeklySlip('next')\">Minggu berikutnya</button>\n  <button class=\"btn secondary small\" onclick=\"selectWeeklySlip('closed')\">Terakhir ditutup</button>\n  <button class=\"btn secondary small\" id=\"weeklySlipCurrent\" onclick=\"selectWeeklySlip('current')\">Periode berjalan</button>\n </div>\n <div id=\"weeklySlipBody\" aria-live=\"polite\">Memuat data slip…</div>\n <div class=\"actions\">\n  <button class=\"btn small\" id=\"weeklySlipPrint\" onclick=\"printWeeklySlip()\" hidden>Cetak / Simpan PDF</button>\n  <button class=\"btn secondary small\" onclick=\"loadAll()\">Perbarui slip</button>\n </div>\n</section>\n\n\n<!-- 1. RIWAYAT SETORAN -->\n\n<h2>\nRiwayat Setoran\n</h2>\n\n\n<div id=\"penjahitApprovalNotice\"></div>\n\n\n<div class=\"list-tools\">\n\n<input id=\"penjahitSetoranSearch\" placeholder=\"Cari produk atau SKU...\" oninput=\"penjahitSetoranPage=1;renderPenjahitSetoran()\">\n\n\n<select id=\"penjahitSetoranFilter\" onchange=\"penjahitSetoranPage=1;renderPenjahitSetoran()\">\n\n<option value=\"arsip\">Arsip</option><option value=\"all\" selected>\nSemua Status\n</option>\n\n<option value=\"Menunggu\">\nMenunggu Approval\n</option>\n\n<option value=\"Disetujui\">\nDisetujui\n</option>\n\n<option value=\"Ditolak\">\nDitolak\n</option>\n\n</select>\n\n</div>\n\n\n<div id=\"penjahitSetoran\"></div>\n\n\n\n<!-- 2. RIWAYAT PEMBAYARAN -->\n\n<h3 class=\"section-title\">\nRiwayat Pembayaran\n</h3>\n\n\n<div class=\"list-tools\">\n\n<input id=\"penjahitPembayaranSearch\" placeholder=\"Cari periode atau catatan...\" oninput=\"penjahitPembayaranPage=1;renderPenjahitPembayaran()\">\n\n\n<select id=\"penjahitPembayaranFilter\" onchange=\"penjahitPembayaranPage=1;renderPenjahitPembayaran()\">\n\n<option value=\"arsip\">Arsip</option><option value=\"all\" selected>\nSemua\n</option>\n\n</select>\n\n</div>\n\n\n<div id=\"penjahitPembayaran\"></div>\n\n\n\n<!-- 3. DASHBOARD PENGHASILAN -->\n\n<h3 class=\"section-title\">\nDashboard Penghasilan\n</h3>\n\n\n<div class=\"period-box\">\n\n<strong>Periode:</strong>\n\n<span id=\"penjahitPeriod\">\n-\n</span>\n\n<br>\n\n<span style=\"color:var(--muted)\">\n\nPenghasilan dihitung dari setoran yang sudah disetujui Admin.\n\n</span>\n\n</div>\n\n\n<div class=\"stats money-stats\">\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nSudah Setor\n</div>\n\n<div class=\"stat-value\" id=\"penjahitSudahSetor\">\n0 pcs\n</div>\n\n</div>\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nSudah Cair\n</div>\n\n<div class=\"stat-value money-positive\" id=\"penjahitSudahCair\">\nRp0\n</div>\n\n</div>\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nBelum Cair\n</div>\n\n<div class=\"stat-value money-warning\" id=\"penjahitBelumCair\">\nRp0\n</div>\n\n</div>\n\n\n<div class=\"stat money-stat\">\n\n<div class=\"stat-label\">\nTotal Penghasilan\n</div>\n\n<div class=\"stat-value\" id=\"penjahitTotalPenghasilan\">\nRp0\n</div>\n\n</div>\n\n\n</div>\n\n\n<div class=\"notice\">\n\nPenjahit bisa setor sebagian. Contoh:\n<strong>order 10 pcs</strong>,\nbisa setor <strong>5 pcs</strong> terlebih dahulu.\n\nSetelah disetujui Admin, sisa 5 pcs bisa disetor lagi.\n\n</div>\n\n\n\n<!-- 4. GARAPAN SAYA -->\n\n<h3 class=\"section-title\">\nGarapan Saya\n</h3>\n\n\n<div class=\"list-tools\">\n\n<input id=\"penjahitGarapanSearch\" placeholder=\"Cari produk atau SKU...\" oninput=\"penjahitGarapanPage=1;renderPenjahitGarapan()\">\n\n\n<select id=\"penjahitGarapanFilter\" onchange=\"penjahitGarapanPage=1;renderPenjahitGarapan()\">\n\n<option value=\"arsip\">Arsip</option><option value=\"all\" selected>\nSemua Status\n</option>\n\n<option value=\"Dikirim\">\nDikirim\n</option>\n\n<option value=\"Diproses\">\nDiproses\n</option>\n\n<option value=\"Selesai\">\nSelesai\n</option>\n\n<option value=\"Menunggu\">\nMenunggu Approval\n</option>\n\n</select>\n\n</div>\n\n\n<div id=\"penjahitGarapan\"></div>\n\n\n</section>\n\n\n</section>\n\n</main>\n\n\n\n<!-- =====================================================\n     MODAL SETOR\n===================================================== -->\n\n<div id=\"setorModal\" class=\"modal hidden\">\n\n<div class=\"modal-box\">\n\n\n<div class=\"modal-head\">\n\n<h3 style=\"margin:0\">\nSetor Garapan\n</h3>\n\n<button class=\"close\" onclick=\"closeSetorModal()\">\n×\n</button>\n\n</div>\n\n\n<div id=\"setorInfo\"></div>\n\n\n<div class=\"setor-box\">\n\n<div style=\"font-size:13px;color:var(--muted)\">\nJumlah yang bisa disetor\n</div>\n\n<div class=\"big-progress\">\n\n<span id=\"setorAvailable\">\n0\n</span>\n\npcs\n\n</div>\n\n<div style=\"font-size:12px;color:var(--muted)\">\n\nTidak termasuk setoran yang masih menunggu approval.\n\n</div>\n\n</div>\n\n\n<div class=\"field\" style=\"margin-top:15px\">\n\n<label>\nJumlah yang disetor\n</label>\n\n<input id=\"setorJumlah\" type=\"number\" min=\"1\" value=\"1\">\n\n</div>\n\n\n<button class=\"btn success\" style=\"width:100%\" onclick=\"submitSetoran()\">\n\nAjukan Approval\n\n</button>\n\n\n</div>\n\n</div>\n\n\n\n<!-- =====================================================\n     MODAL EDIT\n===================================================== -->\n\n<div id=\"editModal\" class=\"modal hidden\">\n\n<div class=\"modal-box\">\n\n\n<div class=\"modal-head\">\n\n<h3 style=\"margin:0\">\nEdit Garapan\n</h3>\n\n<button class=\"close\" onclick=\"closeEditModal()\">\n×\n</button>\n\n</div>\n\n\n<input type=\"hidden\" id=\"editId\">\n\n\n<div class=\"field\">\n\n<label>Produk</label>\n\n<input id=\"editProduk\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>SKU</label>\n\n<input id=\"editSku\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Jumlah Order</label>\n\n<input id=\"editJumlah\" type=\"number\" min=\"1\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Harga / pcs</label>\n\n<input id=\"editHarga\" type=\"number\" min=\"0\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Penjahit</label>\n\n<select id=\"editPenjahitSelect\">\n\n<option value=\"\">\nMemuat daftar penjahit...\n</option>\n\n</select>\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Tanggal Kirim</label>\n\n<input id=\"editTanggal\" type=\"date\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Target Selesai</label>\n\n<input id=\"editTarget\" type=\"date\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>Catatan</label>\n\n<textarea id=\"editCatatan\" rows=\"3\"></textarea>\n\n</div>\n\n\n<button class=\"btn\" style=\"width:100%\" onclick=\"simpanEdit()\">\n\nSimpan Perubahan\n\n</button>\n\n\n</div>\n\n</div>\n\n\n\n<!-- =====================================================\n     MODAL TOTALAN\n===================================================== -->\n\n<div id=\"totalanModal\" class=\"modal hidden\">\n\n<div class=\"modal-box totalan-modal-box\">\n\n\n<div class=\"modal-head\">\n\n<h3 style=\"margin:0\">\nTotalan Mingguan\n</h3>\n\n<button class=\"close\" onclick=\"closeTotalanModal()\">\n×\n</button>\n\n</div>\n\n\n<div class=\"period-box\">\n\n<strong>Periode:</strong>\n\n<span id=\"totalanPeriod\">\n-\n</span>\n\n<br>\n\n<span style=\"color:var(--muted)\">\n\nYang dihitung adalah setoran yang sudah\n<strong>Disetujui</strong>.\n\nBatas approval Kamis pukul 17.00 WIB. Tepat pukul 17.00 atau setelahnya masuk periode berikutnya.\n\n</span>\n\n</div>\n\n\n<div class=\"actions\" style=\"margin-bottom:14px\">\n<button class=\"btn secondary small\" onclick=\"openTotalanMingguan('previous')\">Periode sebelumnya</button>\n<button class=\"btn secondary small\" onclick=\"openTotalanMingguan('current')\">Periode berjalan</button>\n</div>\n<div id=\"totalanContent\"></div>\n\n\n</div>\n\n</div>\n\n\n\n<!-- =====================================================\n     MODAL PEMBAYARAN\n===================================================== -->\n\n<div id=\"paymentModal\" class=\"modal hidden\">\n\n<div class=\"modal-box\">\n\n\n<div class=\"modal-head\">\n\n<h3 style=\"margin:0\">\nBayar Upah\n</h3>\n\n<button class=\"close\" onclick=\"closePaymentModal()\">\n×\n</button>\n\n</div>\n\n\n<div id=\"paymentInfo\" class=\"payment-info\">\n</div>\n\n\n<input type=\"hidden\" id=\"paymentTailorId\">\n\n\n<div class=\"field\">\n\n<label>\nJumlah Dibayar\n</label>\n\n<input id=\"paymentAmount\" type=\"number\" min=\"1\" placeholder=\"Contoh: 500000\">\n\n</div>\n\n\n<div class=\"field\">\n\n<label>\nCatatan\n</label>\n\n<textarea id=\"paymentNote\" rows=\"3\" placeholder=\"Contoh: pembayaran minggu ini\"></textarea>\n\n</div>\n\n\n<button class=\"btn success\" style=\"width:100%\" onclick=\"simpanPembayaran()\">\n\nSimpan Pembayaran\n\n</button>\n\n\n</div>\n\n</div>\n\n\n<div id=\"toast\" class=\"toast hidden\">\n</div>\n\n\n\n\n\n\n";
export const styles = "\n:host{\n color-scheme:light;\n --bg:#f6f3ee;--surface:#fff;--surface2:#f1eee8;\n --text:#292621;--muted:#777168;--line:#ded8cf;\n --primary:#292621;--success:#2f7d4a;--warning:#b7791f;\n --danger:#b33a3a;--blue:#4267a8\n}\n\n*{box-sizing:border-box}\n\n.km-module-body{\n margin:0;\n font-family:Arial,Helvetica,sans-serif;\n background:var(--bg);\n color:var(--text)\n}\n\nbutton,input,select,textarea{font:inherit}\nbutton{cursor:pointer}\n\nheader{\n background:var(--primary);\n color:#fff;\n padding:18px 16px;\n position:sticky;\n top:0;\n z-index:20\n}\n\n.header-inner{\n max-width:1100px;\n margin:auto;\n display:flex;\n justify-content:space-between;\n align-items:center;\n gap:15px\n}\n\n.brand{font-size:20px;font-weight:700}\n\n.header-user{\n font-size:13px;\n opacity:.8;\n text-align:right\n}\n\n.container{\n max-width:1100px;\n margin:auto;\n padding:20px 14px 60px\n}\n\n.login-box{\n max-width:420px;\n margin:60px auto;\n background:#fff;\n padding:25px;\n border-radius:16px;\n box-shadow:0 4px 20px rgba(0,0,0,.06)\n}\n\nh1,h2,h3{margin-top:0}\n\ninput,select,textarea{\n width:100%;\n border:1px solid var(--line);\n border-radius:10px;\n padding:11px 12px;\n background:#fff;\n color:var(--text);\n outline:none\n}\n\ninput:focus,select:focus,textarea:focus{\n border-color:#999\n}\n\nlabel{\n display:block;\n font-size:13px;\n font-weight:600;\n margin-bottom:6px\n}\n\n.field{margin-bottom:14px}\n\n.btn{\n border:0;\n border-radius:10px;\n padding:10px 15px;\n background:var(--primary);\n color:#fff;\n font-weight:600\n}\n\n.btn:hover{opacity:.9}\n\n.btn.secondary{\n background:var(--surface2);\n color:var(--text)\n}\n\n.btn.success{background:var(--success)}\n.btn.warning{background:var(--warning)}\n.btn.danger{background:var(--danger)}\n.btn.blue{background:var(--blue)}\n\n.btn.small{\n padding:7px 10px;\n font-size:12px\n}\n\n.btn:disabled{\n opacity:.45;\n cursor:not-allowed\n}\n\n.toolbar{\n display:flex;\n flex-wrap:wrap;\n gap:8px;\n margin-bottom:18px\n}\n\n.stats{\n display:grid;\n grid-template-columns:repeat(4,1fr);\n gap:10px;\n margin-bottom:20px\n}\n\n.stat{\n background:#fff;\n border:1px solid var(--line);\n border-radius:14px;\n padding:15px\n}\n\n.stat-label{\n color:var(--muted);\n font-size:12px\n}\n\n.stat-value{\n font-size:23px;\n font-weight:700;\n margin-top:5px\n}\n\n.money-stats{margin-top:-8px}\n\n.money-stat .stat-value{font-size:19px}\n\n.period-box{\n background:#f4eee3;\n border:1px solid var(--line);\n border-radius:12px;\n padding:12px 14px;\n margin-bottom:14px;\n font-size:13px\n}\n\n.money-positive{\n color:var(--success);\n font-weight:700\n}\n\n.money-warning{\n color:var(--warning);\n font-weight:700\n}\n\n.card{\n background:#fff;\n border:1px solid var(--line);\n border-radius:15px;\n padding:16px;\n margin-bottom:12px\n}\n\n.card-top{\n display:flex;\n justify-content:space-between;\n gap:15px;\n align-items:flex-start\n}\n\n.product{\n font-size:17px;\n font-weight:700\n}\n\n.meta{\n color:var(--muted);\n font-size:13px;\n line-height:1.7;\n margin-top:7px\n}\n\n.badge{\n display:inline-block;\n padding:5px 9px;\n border-radius:20px;\n font-size:11px;\n font-weight:700;\n background:var(--surface2)\n}\n\n.badge.success{\n background:#e4f2e8;\n color:var(--success)\n}\n\n.badge.warning{\n background:#fff1d7;\n color:#96610d\n}\n\n.badge.danger{\n background:#fae3e3;\n color:var(--danger)\n}\n\n.badge.blue{\n background:#e6edf9;\n color:var(--blue)\n}\n\n.progress-wrap{margin-top:13px}\n\n.progress-info{\n display:flex;\n justify-content:space-between;\n font-size:12px;\n margin-bottom:6px;\n color:var(--muted)\n}\n\n.progress{\n height:9px;\n border-radius:20px;\n background:#e8e4de;\n overflow:hidden\n}\n\n.progress-bar{\n height:100%;\n background:var(--primary);\n border-radius:20px\n}\n\n.actions{\n display:flex;\n flex-wrap:wrap;\n gap:7px;\n margin-top:14px\n}\n\n.empty{\n text-align:center;\n color:var(--muted);\n padding:40px 20px;\n background:#fff;\n border:1px dashed var(--line);\n border-radius:14px\n}\n\n.section-title{\n margin:25px 0 12px;\n font-size:18px\n}\n\n.hidden{display:none!important}\n\n.modal{\n position:fixed;\n inset:0;\n background:rgba(0,0,0,.45);\n z-index:100;\n display:flex;\n align-items:center;\n justify-content:center;\n padding:15px\n}\n\n.modal-box{\n width:min(500px,100%);\n background:#fff;\n border-radius:16px;\n padding:20px;\n max-height:90vh;\n overflow:auto\n}\n\n.totalan-modal-box{\n width:min(1000px,100%)\n}\n\n.modal-head{\n display:flex;\n justify-content:space-between;\n align-items:center;\n gap:10px;\n margin-bottom:15px\n}\n\n.close{\n border:0;\n background:transparent;\n font-size:25px;\n cursor:pointer\n}\n\n.setor-box{\n background:#f6f3ee;\n border-radius:12px;\n padding:14px;\n margin-top:12px\n}\n\n.big-progress{\n font-size:22px;\n font-weight:700;\n margin:4px 0\n}\n\n.table-wrap{overflow:auto}\n\ntable{\n width:100%;\n border-collapse:collapse;\n font-size:13px\n}\n\nth,td{\n border-bottom:1px solid var(--line);\n padding:10px 7px;\n text-align:left;\n white-space:nowrap\n}\n\nth{\n color:var(--muted);\n font-size:11px;\n text-transform:uppercase\n}\n\n.notice{\n padding:12px 14px;\n border-radius:10px;\n background:#f4eee3;\n font-size:13px;\n margin-bottom:15px\n}\n\n.payment-info{\n background:#f6f3ee;\n border-radius:12px;\n padding:14px;\n margin-bottom:15px\n}\n\n.toast{\n position:fixed;\n right:15px;\n bottom:15px;\n background:#292621;\n color:#fff;\n padding:12px 16px;\n border-radius:10px;\n z-index:200;\n max-width:330px;\n box-shadow:0 5px 20px rgba(0,0,0,.2)\n}\n\n.toast.error{background:var(--danger)}\n\n.total-btn{\n width:100%;\n font-size:15px;\n padding:14px 18px;\n border-radius:12px;\n box-shadow:0 3px 8px rgba(0,0,0,.08)\n}\n\n\n.km-slip{margin-top:8px;padding:14px}\n.km-slip-actions{margin:0 0 14px}\n.km-slip-body{border:1px solid var(--line);border-radius:12px;padding:14px}\n.km-slip-company{font-weight:700;letter-spacing:1px}\n.km-slip-balance{font-size:24px;margin:2px 0 8px}\n.km-slip-summary{display:flex;flex-wrap:wrap;gap:4px 16px}\n.km-slip-day{margin:14px 0 4px;font-size:14px}\n.km-slip-list{padding:0;list-style:none;margin:0}\n.km-slip-row{padding:8px 0;border-bottom:1px solid var(--line);display:flex;justify-content:space-between;gap:8px;align-items:flex-start}\n.km-slip-item{min-width:0;overflow-wrap:anywhere}\n.km-slip-amount{white-space:nowrap;text-align:right}\n.earnings-card{margin-bottom:20px}\n\n.earnings-card .stat-value{font-size:19px}\n\n.earnings-detail{\n background:#f6f3ee;\n border-radius:12px;\n padding:12px 14px;\n margin-top:12px\n}\n\n.earnings-detail strong{font-size:15px}\n\n.cash-row{\n display:flex;\n justify-content:space-between;\n gap:10px;\n align-items:center;\n padding:9px 0;\n border-bottom:1px solid var(--line)\n}\n\n.cash-row:last-child{border-bottom:0}\n\n.payment-history-card{\n background:#fff;\n border:1px solid var(--line);\n border-radius:15px;\n padding:16px;\n margin-bottom:12px\n}\n\n.payment-history-total{\n background:#f4eee3;\n border-radius:12px;\n padding:14px;\n margin-bottom:14px\n}\n\n.payment-history-total .label{\n color:var(--muted);\n font-size:12px\n}\n\n.payment-history-total .amount{\n font-size:23px;\n font-weight:700;\n margin-top:4px\n}\n\n.payment-history-item{\n padding:12px 0;\n border-bottom:1px solid var(--line)\n}\n\n.payment-history-item:last-child{\n border-bottom:0\n}\n\n.payment-history-head{\n display:flex;\n justify-content:space-between;\n align-items:flex-start;\n gap:12px\n}\n\n.payment-history-amount{\n font-size:16px;\n font-weight:700;\n color:var(--success)\n}\n\n.payment-history-date{\n color:var(--muted);\n font-size:12px\n}\n\n.payment-history-note{\n margin-top:7px;\n font-size:13px;\n color:var(--muted);\n line-height:1.5\n}\n\n/* =====================================================\n   SEARCH + FILTER\n===================================================== */\n\n.list-tools{\n background:#fff;\n border:1px solid var(--line);\n border-radius:14px;\n padding:12px;\n margin-bottom:12px;\n display:grid;\n grid-template-columns:1fr 190px;\n gap:8px\n}\n\n.list-tools input,\n.list-tools select{\n margin:0\n}\n\n.pagination{\n display:flex;\n align-items:center;\n justify-content:center;\n gap:10px;\n margin:14px 0 20px;\n flex-wrap:wrap\n}\n\n.pagination span{\n font-size:12px;\n color:var(--muted);\n min-width:110px;\n text-align:center\n}\n\n.pagination .btn{\n min-width:110px\n}\n\n.result-info{\n font-size:12px;\n color:var(--muted);\n margin:-3px 0 12px\n}\n\n@media(max-width:750px){\n\n .stats{\n  grid-template-columns:repeat(2,1fr)\n }\n\n .card-top{\n  flex-direction:column\n }\n\n .header-inner{\n  align-items:flex-start\n }\n\n .header-user{\n  font-size:11px\n }\n\n .payment-history-head{\n  flex-direction:column\n }\n\n .list-tools{\n  grid-template-columns:1fr\n }\n\n .pagination{\n  gap:6px\n }\n\n .pagination .btn{\n  min-width:auto\n }\n\n}\n\n";
export const premium = false;
export const dependencies = [];
export function mount(context) {
const {document,window,location,setTimeout,clearTimeout,setInterval,clearInterval,kimonikLogin,kimonikAccessDenied} = context;
const busyActions=new Set();
const pendingRequests=new Map();
function requestToken(key){let token=pendingRequests.get(key);try{token=window.sessionStorage.getItem(key)||token}catch{}if(!token){token=window.crypto.randomUUID();pendingRequests.set(key,token);try{window.sessionStorage.setItem(key,token)}catch{}}return token}
function clearToken(key){pendingRequests.delete(key);try{window.sessionStorage.removeItem(key)}catch{}}
async function once(key,fn){if(busyActions.has(key))return;busyActions.add(key);try{await fn()}catch(e){showToast(e.message||'Gagal memproses. Silakan coba lagi.',true)}finally{busyActions.delete(key)}}



const SUPABASE_URL=
"https://ilxahxzrtzpzhnlskfns.supabase.co";

const SUPABASE_KEY=
"sb_publishable_eetxbGhYGFLhJdXhiU2W0A_qG63dTyU";


const supabaseClient=
context.client;


let currentUser=null,
    currentProfile=null;


let garapanList=[],
    setoranList=[],
    penjahitList=[],
    pembayaranList=[];


let selectedSetorGarapan=null;
let allocationWorkbench=null;


/* =====================================================
   PAGINATION
===================================================== */

const PAGE_SIZE=10;

const PENJAHIT_GARAPAN_PAGE_SIZE=5;
const PENJAHIT_SETORAN_PAGE_SIZE=10;
const PENJAHIT_PEMBAYARAN_PAGE_SIZE=5;

let adminGarapanPage=1;
let adminSetoranPage=1;
let penjahitGarapanPage=1;
let penjahitSetoranPage=1;
let penjahitPembayaranPage=1;


function totalPages(total,pageSize=PAGE_SIZE){

 return Math.max(
  1,
  Math.ceil(
   Number(total||0)/pageSize
  )
 );

}


function clampPage(page,total,pageSize=PAGE_SIZE){

 const pages=
  totalPages(total,pageSize);

 return Math.min(
  Math.max(1,page),
  pages
 );

}


function paginationHtml(
 page,
 total,
 changeFunction,
 pageSize=PAGE_SIZE
){

 const pages=
  totalPages(total,pageSize);

 return `

 <div class="pagination">

  <button
   class="btn secondary small"
   onclick="${changeFunction}(-1)"
   ${page<=1?"disabled":""}>

   ← Sebelumnya

  </button>


  <span>

   Halaman
   <strong>${page}</strong>
   dari
   <strong>${pages}</strong>

  </span>


  <button
   class="btn secondary small"
   onclick="${changeFunction}(1)"
   ${page>=pages?"disabled":""}>

   Berikutnya →

  </button>

 </div>

 `;

}


function resultInfoHtml(
 shown,
 total
){

 if(!total)
  return "";

 return `

 <div class="result-info">

 Menampilkan
 <strong>${shown}</strong>
 dari
 <strong>${total}</strong>
 data

 </div>

 `;

}


function changeAdminGarapanPage(delta){

 adminGarapanPage=
  Math.max(
   1,
   adminGarapanPage+delta
  );

 renderAdminGarapan();

}


function changeAdminSetoranPage(delta){

 adminSetoranPage=
  Math.max(
   1,
   adminSetoranPage+delta
  );

 renderAdminSetoran();

}


function changePenjahitGarapanPage(delta){

 penjahitGarapanPage=
  Math.max(
   1,
   penjahitGarapanPage+delta
  );

 renderPenjahitGarapan();

}


function changePenjahitSetoranPage(delta){

 penjahitSetoranPage=
  Math.max(
   1,
   penjahitSetoranPage+delta
  );

 renderPenjahitSetoran();

}


function changePenjahitPembayaranPage(delta){

 penjahitPembayaranPage=
  Math.max(
   1,
   penjahitPembayaranPage+delta
  );

 renderPenjahitPembayaran();

}


/* =====================================================
   SEARCH HELPER
===================================================== */

function textMatch(
 values,
 search
){

 if(!search)
  return true;

 const haystack=
  values
  .map(v=>String(v??""))
  .join(" ")
  .toLowerCase();

 return haystack.includes(
  search.toLowerCase()
 );

}


function getGarapanFilterStatus(
 garapan
){

 const pending=
  getPendingQty(
   garapan.id
  );

 if(pending>0)
  return "Menunggu";

 return garapan.status||"";

}


/* =====================================================
   BASIC
===================================================== */

function esc(value){

 if(value===null||
    value===undefined)
  return "";

 return String(value)
 .replaceAll("&","&amp;")
 .replaceAll("<","&lt;")
 .replaceAll(">","&gt;")
 .replaceAll('"',"&quot;")
 .replaceAll("'","&#039;");

}


function rupiah(value){

 return new Intl.NumberFormat(
  "id-ID",
  {
   style:"currency",
   currency:"IDR",
   maximumFractionDigits:0
  }
 ).format(
  Number(value||0)
 );

}


function parseLocalDate(value){

 if(!value)
  return new Date();

 if(
  typeof value==="string"&&
  /^\d{4}-\d{2}-\d{2}$/.test(value)
 ){

  const [y,m,d]=
   value.split("-").map(Number);

  return new Date(
   y,
   m-1,
   d
  );

 }

 return new Date(value);

}


function dateID(value){

 if(!value)
  return "-";

 try{

  return parseLocalDate(value)
  .toLocaleDateString(
   "id-ID",
   {
    day:"2-digit",
    month:"2-digit",
    year:"numeric"
   }
  );

 }catch(e){

  return value;

 }

}


function dateKey(d){

 return [
  d.getFullYear(),
  String(
   d.getMonth()+1
  ).padStart(2,"0"),
  String(
   d.getDate()
  ).padStart(2,"0")
 ].join("-");

}


function dateKeyID(value){

 if(!value)
  return "-";

 const p=
  String(value).split("-");

 if(p.length!==3)
  return "-";

 const y=Number(p[0]);
 const m=Number(p[1]);
 const d=Number(p[2]);

 if(!y||!m||!d)
  return "-";

 return new Date(
  y,
  m-1,
  d
 )
 .toLocaleDateString(
  "id-ID",
  {
   day:"2-digit",
   month:"2-digit",
   year:"numeric"
  }
 );

}


// Preserve historical payment keys when moving the cutoff.
const firstAfternoonCutoff='2026-12-10';
let totalanPeriod=null, paymentPeriod=null;
let slipPeriod=null, slipMode='closed', slipActiveKey=null;
const loadErrors=new Set();
const isTailor=()=>String(currentProfile?.role||'').trim().toLowerCase()==='penjahit';
const moneySlip=new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:2,minimumFractionDigits:0});
function shiftKey(key,days){return new Date(Date.parse(key+'T00:00:00Z')+days*86400000).toISOString().slice(0,10)}
function cutoffAt(key){return Date.parse(key+(key>=firstAfternoonCutoff?'T17:00:00+07:00':'T00:00:00+07:00'))}
function getWeeklyPeriod(now=new Date()){
 const key=wibKey(now);
 const day=new Date(key+'T00:00:00Z').getUTCDay();
 let startKey=shiftKey(key,-((day-4+7)%7));
 if(+now<cutoffAt(startKey))startKey=shiftKey(startKey,-7);
 const nextKey=shiftKey(startKey,7);
 return {startKey,endKey:shiftKey(startKey,6),nextKey,from:cutoffAt(startKey),until:cutoffAt(nextKey)};
}
function priorWeek(period){return getWeeklyPeriod(new Date(period.from-1))}
function getAdminWeeklyPeriod(now=new Date()){
 const active=getWeeklyPeriod(now);
 return active.startKey>=firstAfternoonCutoff&&wibKey(now)===active.startKey?priorWeek(active):active;
}
function approvalInPeriod(s,period){
 const stamp=Date.parse(s.approved_at);
 return s.status==="Disetujui"&&stamp>=period.from&&stamp<period.until;
}
function wibKey(date){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).format(date)}


function periodLabel(
 period
){

 if(period.nextKey>=firstAfternoonCutoff){
  const start=period.startKey>=firstAfternoonCutoff?"17.00":"00.00";
  return dateKeyID(period.startKey)+" "+start+" sampai "+dateKeyID(period.nextKey)+" 17.00 WIB";
 }
 return dateKeyID(
  period.startKey
 )
 +" – "+
 dateKeyID(
  period.endKey
 );

}


function showToast(
 message,
 error=false
){

 const el=
  document.getElementById(
   "toast"
  );

 el.textContent=message;

 el.classList.remove(
  "hidden"
 );

 el.classList.toggle(
  "error",
  error
 );

 setTimeout(
  ()=>el.classList.add("hidden"),
  3500
 );

}


function statusBadge(
 status
){

 let cls="";

 if(status==="Selesai")
  cls="success";

 else if(status==="Diproses")
  cls="blue";

 else if(status==="Menunggu")
  cls="warning";

 else if(status==="Ditolak")
  cls="danger";

 return `

 <span class="badge ${cls}">

 ${esc(status||"-")}

 </span>

 `;

}


/* =====================================================
   LOGIN
===================================================== */

async function login(){

 const email=
  document
  .getElementById("loginEmail")
  .value.trim();

 const password=
  document
  .getElementById("loginPassword")
  .value;

 document.getElementById(
  "loginError"
 ).textContent="";

 if(!email||!password){

  document.getElementById(
   "loginError"
  ).textContent=
   "Username/email dan password wajib diisi.";

  return;
 }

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

  document.getElementById(
   "loginError"
  ).textContent=
   error.message;

  return;
 }

 currentUser=data.user;

 await loadProfile();

}


async function logout(){

 await supabaseClient.auth.signOut();

 currentUser=null;
 currentProfile=null;

 document.getElementById(
  "appPage"
 ).classList.add("hidden");

 document.getElementById(
  "header"
 ).classList.add("hidden");

 document.getElementById(
  "loginPage"
 ).classList.remove("hidden");

}


/* =====================================================
   PROFILE
===================================================== */

async function loadProfile(){

 if(!currentUser)
  return;

 const {data,error}=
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
   "Profil tidak ditemukan: "+
   error.message,
   true
  );

  return;
 }

 currentProfile=data;

 document.getElementById(
  "loginPage"
 ).classList.add("hidden");

 document.getElementById(
  "appPage"
 ).classList.remove("hidden");

 document.getElementById(
  "header"
 ).classList.remove("hidden");

 document.getElementById(
  "userName"
 ).textContent=
  data.nama||
  data.name||
  currentUser.email;

 document.getElementById(
  "userRole"
 ).textContent=
  data.role||"-";

 const role=
  String(data.role||"")
  .trim()
  .toLowerCase();

 if(role==="admin"||role==="owner"){

  document.getElementById(
   "adminPage"
  ).classList.remove("hidden");

  document.getElementById(
   "penjahitPage"
  ).classList.add("hidden");

  await loadPenjahitList();


 }else{

  document.getElementById(
   "adminPage"
  ).classList.add("hidden");

  document.getElementById(
   "penjahitPage"
  ).classList.remove("hidden");

 }

 await loadAll();

}


/* =====================================================
   PENJAHIT LIST
===================================================== */

async function loadPenjahitList(){

 const add=
  document.getElementById(
   "addPenjahitSelect"
  );

 const edit=
  document.getElementById(
   "editPenjahitSelect"
  );

 if(add)
  add.innerHTML=
   '<option value="">Memuat daftar penjahit...</option>';

 if(edit)
  edit.innerHTML=
   '<option value="">Memuat daftar penjahit...</option>';

 const {data,error}=
 await supabaseClient
 .from("profiles")
 .select("*");

 if(error){

  penjahitList=[];

  if(add)
   add.innerHTML=
    '<option value="">Gagal membaca daftar penjahit</option>';

  if(edit)
   edit.innerHTML=
    '<option value="">Gagal membaca daftar penjahit</option>';

  showToast(
   "Gagal membaca profiles: "+
   error.message,
   true
  );

  return;
 }

 penjahitList=
  (data||[])
  .filter(
   p=>
    String(p.role||"")
    .trim()
    .toLowerCase()==="penjahit"
  );

 renderPenjahitDropdown();

 if(!penjahitList.length)
  showToast(
   "Profiles terbaca, tetapi akun dengan role penjahit belum ditemukan.",
   true
  );

}


function getPenjahitName(p){

 if(!p)
  return "Penjahit";

 const nama=
  String(p.nama||"").trim();

 const name=
  String(p.name||"").trim();

 const email=
  String(p.email||"").trim();

 return nama||name||email||"Penjahit";

}


function renderPenjahitDropdown(){

 const add=
  document.getElementById(
   "addPenjahitSelect"
  );

 const edit=
  document.getElementById(
   "editPenjahitSelect"
  );

 if(!add||!edit)
  return;

 if(!penjahitList.length){

  add.innerHTML=
   '<option value="">Belum ada penjahit</option>';

  edit.innerHTML=
   '<option value="">Belum ada penjahit</option>';

  return;
 }

 let options=
  '<option value="">Pilih Penjahit</option>';

 penjahitList.forEach(p=>{

  options+=`

   <option value="${esc(p.id)}">

    ${esc(
     getPenjahitName(p)
    )}

   </option>

  `;

 });

 add.innerHTML=options;
 edit.innerHTML=options;

}


/* =====================================================
   LOAD
===================================================== */

async function loadAll(){

 if(!currentProfile)
  return;

 await loadGarapan();
 await loadSetoran();
 await loadPembayaran();
 const role=String(currentProfile?.role||'').trim().toLowerCase();
 if(role==='admin'||role==='owner'){
  if(allocationWorkbench)void allocationWorkbench.reload();
  else allocationWorkbench=mountAllocationWorkbench({
   document,container:document.getElementById('allocationWorkbench'),client:supabaseClient,window
  });
 }

 renderAll();

}


async function loadGarapan(){try{loadErrors.delete('Garapan');garapanList=await fetchAllRows(supabaseClient,'garapan_penjahit','*',q=>String(currentProfile.role).toLowerCase()==='penjahit'?q.eq('penjahit_user_id',currentUser.id):q);garapanList.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0))}catch(e){loadErrors.add('Garapan');garapanList=[];showToast('Gagal memuat data: '+e.message,true)}}


async function loadSetoran(){try{loadErrors.delete('Setoran');setoranList=await fetchAllRows(supabaseClient,'garapan_setoran','*',q=>String(currentProfile.role).toLowerCase()==='penjahit'?q.eq('user_id',currentUser.id):q);setoranList.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0))}catch(e){loadErrors.add('Setoran');setoranList=[];showToast('Gagal memuat data: '+e.message,true)}}


async function loadPembayaran(){try{loadErrors.delete('Pembayaran');pembayaranList=await fetchAllRows(supabaseClient,'garapan_pembayaran','*',q=>isTailor()?q.eq('penjahit_user_id',currentUser.id):q);pembayaranList.sort((a,b)=>new Date(b.created_at||0)-new Date(a.created_at||0))}catch(e){loadErrors.add('Pembayaran');pembayaranList=[];showToast('Gagal memuat data: '+e.message,true)}}


/* =====================================================
   RENDER ALL
===================================================== */

function renderAll(){

 const role=
  String(currentProfile.role||"")
  .trim()
  .toLowerCase();

 if(role==="admin"||role==="owner"){

  renderAdminSetoran();
  renderAdminStats();
  renderMoneyStats();
  renderPayrollReadiness();
  renderAdminGarapan();

 }else{

  renderPenjahitSetoran();
  renderPenjahitApprovalNotice();
  renderPenjahitPembayaran();
  renderPenjahitDashboard();
  renderWeeklySlip();
  renderPenjahitGarapan();

 }

}


/* =====================================================
   ADMIN STATS
===================================================== */

function renderAdminStats(){

 document.getElementById(
  "statGarapan"
 ).textContent=
  garapanList.filter(g=>!g.archived_at).length;

 document.getElementById(
  "statOrder"
 ).textContent=
  garapanList.filter(g=>!g.archived_at).reduce(
   (a,x)=>
    a+
    Number(x.jumlah||0),
   0
  );

 document.getElementById(
  "statSelesai"
 ).textContent=
  garapanList.filter(g=>!g.archived_at).reduce(
   (a,x)=>
    a+
    Number(x.jumlah_selesai||0),
   0
  );

 document.getElementById(
  "statPending"
 ).textContent=
  setoranList.filter(
   x=>x.status==="Menunggu"
  ).length;

}


/* =====================================================
   TOTALAN
===================================================== */

function getApprovedItemsForPeriod(period=getAdminWeeklyPeriod()){

 const items=
  setoranList.filter(s=>approvalInPeriod(s,period));

 return {
  period,
  items
 };

}


function getPaidForTailor(
 tailorId,
 startKey,
 endKey
){

 return pembayaranList
 .filter(p=>
  String(p.penjahit_user_id)===
  String(tailorId)&&
  String(p.periode_mulai)===
  String(startKey)&&
  String(p.periode_selesai)===
  String(endKey)
 )
 .reduce(
  (t,p)=>
   t+
   Number(
    p.jumlah_dibayar||0
   ),
  0
 );

}


function getWeeklySummary(selected){

 const {
  period,
  items
 }=
  getApprovedItemsForPeriod(selected);

 const groups={};

 items.forEach(s=>{

  const g=
   garapanList.find(
    x=>
     String(x.id)===
     String(s.garapan_id)
   );

  if(!g)
   return;

  const tailorId=
   g.penjahit_user_id||
   s.user_id;

  if(!tailorId)
   return;

  const qty=
   Number(
    s.jumlah_diajukan||0
   );

  const price=
   Number(
    s.harga_per_pcs_snapshot ?? g.harga_per_pcs ?? 0
   );

  const upah=
   qty*price;

  if(!groups[tailorId]){

   groups[tailorId]={
    tailorId,
    tailorName:
     g.penjahit||"Penjahit",
    pcs:0,
    total:0,
    details:[]
   };

  }

  groups[tailorId].pcs+=qty;
  groups[tailorId].total+=upah;

  groups[tailorId].details.push({

   garapanId:g.id,
   produk:g.produk||"-",
   sku:g.sku||"-",
   qty,
   price,
   total:upah,
   approvedAt:s.approved_at

  });

 });

 const summary=
  Object.values(groups);

 summary.forEach(row=>{

  row.paid=
   getPaidForTailor(
    row.tailorId,
    period.startKey,
    period.endKey
   );

  row.remaining=
   Math.max(
    0,
    row.total-row.paid
   );

 });

 summary.sort(
  (a,b)=>
   a.tailorName.localeCompare(
    b.tailorName,
    "id"
   )
 );

 return {
  period,
  summary
 };

}



function renderPayrollReadiness(){
 const role=String(currentProfile?.role||"").trim().toLowerCase();
 if(role!=="admin"&&role!=="owner")return;
 const content=document.getElementById("payrollReadinessContent");
 if(loadErrors.size){
  content.textContent="Data setoran atau pembayaran belum lengkap. Tekan Perbarui cek sebelum memakai hasilnya.";
  return;
 }
 const checked=buildPayrollReadiness({jobs:garapanList,submissions:setoranList,payments:pembayaranList,
  period:getAdminWeeklyPeriod(),getPeriod:getWeeklyPeriod});
 const {current,pending,past,outsideReconciliation}=checked;
 const totalOld=past.reduce((sum,week)=>sum+week.due,0);
 const money=new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",minimumFractionDigits:0,maximumFractionDigits:2});
 const amount=number=>esc(money.format(number));
 const visibleRows=(rows,draw)=>rows.length
  ? '<ul>'+rows.slice(0,12).map(draw).join('')+'</ul>'+(rows.length>12?'<p class="meta">'+(rows.length-12)+' catatan lainnya.</p>':'')
  : '<p class="meta">Tidak ada.</p>';
 const issue=row=>'<li>'+esc(row.name)+' · '+esc(row.product)+' — '+esc(row.reason)+'</li>';
 const unpaid=row=>'<li>'+esc(row.name)+' — <strong>'+amount(row.due)+'</strong> <span class="meta">(upah '+amount(row.earned)+'; dibayar '+amount(row.paid)+')</span></li>';
 const discrepancies=rows=>rows.length?'<p class="meta">Pembayaran melebihi upah tercatat; periksa riwayat.</p>'+visibleRows(rows,row=>'<li>'+esc(row.name)+' — selisih '+amount(row.extra)+'</li>'):'';
 content.innerHTML=`
  <p class="meta">Periode totalan: <strong>${esc(periodLabel(current.period))}</strong></p>
  <details><summary><strong>${pending.length}</strong> setoran belum disetujui</summary>
   <p class="meta">Belum masuk upah. Periksa bagian Approval di atas; periode mengikuti waktu persetujuan.</p>
   ${visibleRows(pending,row=>'<li>'+esc(row.name)+' · '+esc(row.product)+(row.qty===null?'':' — '+esc(row.qty)+' pcs')+'</li>')}
  </details>
  <details ${current.issues.length?'open':''}><summary><strong>${current.issues.length}</strong> catatan upah perlu dicek</summary>
   <p class="meta">Tarif saat persetujuan, jumlah, dan data penjahit harus valid. Saldo penjahit yang masih bermasalah tidak dihitung dalam angka terverifikasi di bawah.</p>
   ${visibleRows(current.issues,issue)}
  </details>
  <details><summary>Sisa upah terverifikasi: <strong>${amount(current.due)}</strong> · ${current.unpaid.length} penjahit</summary>
   ${visibleRows(current.unpaid,unpaid)}
  </details>
  ${discrepancies(current.discrepancies)}
  ${past.length?`<details><summary>Periode sebelumnya: <strong>${amount(totalOld)}</strong> sisa terverifikasi · ${past.length} periode perlu ditinjau</summary>
   ${past.map(week=>`<details><summary>${esc(periodLabel(week.period))} · ${amount(week.due)}</summary>
    ${visibleRows(week.unpaid,unpaid)}
    ${week.issues.length?'<p class="meta">Catatan yang perlu diperbaiki:</p>'+visibleRows(week.issues,issue):''}
    ${discrepancies(week.discrepancies)}
   </details>`).join('')}
  </details>`:''}
  ${outsideReconciliation?'<p class="notice">'+outsideReconciliation+' catatan tidak bisa dipetakan ke periode. Periksa riwayat sebelum membayar.</p>':''}`;
}

function renderMoneyStats(){

 const {
  period,
  summary
 }=
  getWeeklySummary();

 const total=
  summary.reduce(
   (a,x)=>a+x.total,
   0
  );

 const paid=
  summary.reduce(
   (a,x)=>a+x.paid,
   0
  );

 const remain=
  summary.reduce(
   (a,x)=>a+x.remaining,
   0
  );

 document.getElementById(
  "statUpah"
 ).textContent=
  rupiah(total);

 document.getElementById(
  "statDibayar"
 ).textContent=
  rupiah(paid);

 document.getElementById(
  "statSisa"
 ).textContent=
  rupiah(remain);

 document.getElementById(
  "statPeriode"
 ).textContent=
  periodLabel(period);

}


/* =====================================================
   TOTALAN MINGGUAN
===================================================== */

async function openTotalanMingguan(view){
 const now=new Date();
 const active=getWeeklyPeriod(now);
 const selected=view==="previous"?priorWeek(active):view==="current"?active:
  view==="keep"&&totalanPeriod?totalanPeriod:getAdminWeeklyPeriod(now);
 await loadPembayaran();
 totalanPeriod=selected;

 const {
  period,
  summary
 }=
  getWeeklySummary(selected);

 document.getElementById(
  "totalanPeriod"
 ).textContent=
  periodLabel(period);

 const el=
  document.getElementById(
   "totalanContent"
  );

 if(!summary.length){

  el.innerHTML=
   '<div class="empty">Belum ada setoran yang disetujui pada periode ini.</div>';

  document.getElementById(
   "totalanModal"
  ).classList.remove("hidden");

  return;
 }

 const total=
  summary.reduce(
   (a,x)=>a+x.total,
   0
  );

 const paid=
  summary.reduce(
   (a,x)=>a+x.paid,
   0
  );

 const remain=
  summary.reduce(
   (a,x)=>a+x.remaining,
   0
  );

 el.innerHTML=`

 <div class="card">

  <div class="meta">
   Total upah periode ini
  </div>

  <div style="font-size:23px;font-weight:700;margin-top:4px">

   ${rupiah(total)}

  </div>

  <div class="meta">

   Sudah dibayar:
   <strong>${rupiah(paid)}</strong>

   &nbsp;·&nbsp;

   Sisa:
   <strong>${rupiah(remain)}</strong>

  </div>

 </div>


 <div class="card">

 <div class="table-wrap">

 <table>

 <thead>

 <tr>

  <th>Penjahit</th>
  <th>Pcs</th>
  <th>Harga / pcs</th>
  <th>Total Upah</th>
  <th>Dibayar</th>
  <th>Sisa</th>
  <th>Aksi</th>

 </tr>

 </thead>

 <tbody>

 ${summary.map(row=>{

  const prices=[
   ...new Set(
    row.details.map(
     d=>d.price
    )
   )
  ];

  const hargaText=
   prices.length===1
   ?rupiah(prices[0])
   :"Bervariasi";

  return `

  <tr>

   <td>
    <strong>
     ${esc(row.tailorName)}
    </strong>
   </td>

   <td>
    ${row.pcs} pcs
   </td>

   <td>
    ${hargaText}
   </td>

   <td>
    <strong>
     ${rupiah(row.total)}
    </strong>
   </td>

   <td>
    <span class="money-positive">
     ${rupiah(row.paid)}
    </span>
   </td>

   <td>
    <span class="${row.remaining>0?"money-warning":"money-positive"}">
     ${rupiah(row.remaining)}
    </span>
   </td>

   <td>

   ${
    row.remaining>0

    ?`

     <button
      class="btn success small"
      onclick="openPaymentModal(
       '${esc(row.tailorId)}',
       '${esc(row.tailorName)}',
       ${row.total},
       ${row.paid}
      )">

      Bayar

     </button>

    `

    :`

     <span class="badge success">
      Lunas
     </span>

    `
   }

   </td>

  </tr>

  `;

 }).join("")}

 </tbody>

 </table>

 </div>

 </div>


 <div class="card">

 <h3 style="font-size:15px">
  Rincian Setoran
 </h3>

 ${summary.map(row=>`

 <div
  style="padding:12px 0;border-bottom:1px solid var(--line)">

  <strong>
   ${esc(row.tailorName)}
  </strong>

  <div class="meta">

  ${row.details.map(d=>`

   ${esc(d.produk)}

   ${
    d.sku&&d.sku!=="-"
    ?" · SKU "+esc(d.sku)
    :""
   }

   :

   ${d.qty} pcs ×
   ${rupiah(d.price)}
   =

   <strong>
    ${rupiah(d.total)}
   </strong>

   · Approval
   ${dateID(d.approvedAt)}

   <br>

  `).join("")}

  </div>

 </div>

 `).join("")}

 </div>

 `;

 document.getElementById(
  "totalanModal"
 ).classList.remove("hidden");

}


function closeTotalanModal(){

 document.getElementById(
  "totalanModal"
 ).classList.add("hidden");

}


/* =====================================================
   PEMBAYARAN
===================================================== */

function openPaymentModal(
 tailorId,
 tailorName,
 total,
 alreadyPaid
){

 const period=totalanPeriod;
 if(!period)return;

 const remaining=
  Math.max(
   0,
   Number(total||0)-
   Number(alreadyPaid||0)
  );

 if(remaining<=0){

  showToast(
   "Pembayaran penjahit ini sudah lunas.",
   true
  );

  return;
 }

 document.getElementById(
  "paymentTailorId"
 ).value=
  tailorId;

 document.getElementById(
  "paymentInfo"
 ).innerHTML=`

 <strong>
  ${esc(tailorName)}
 </strong>

 <div class="meta">

 Total upah:
 <strong>
  ${rupiah(total)}
 </strong>

 <br>

 Sudah dibayar:
 <strong>
  ${rupiah(alreadyPaid)}
 </strong>

 <br>

 Sisa:
 <strong class="money-warning">
  ${rupiah(remaining)}
 </strong>

 <br>

 Periode:
 ${periodLabel(period)}

 </div>

 `;

 const input=
  document.getElementById(
   "paymentAmount"
  );

 input.value=remaining;
 input.min=1;
 input.max=remaining;
 paymentPeriod=period;

 document.getElementById(
  "paymentNote"
 ).value="";

 document.getElementById(
  "paymentModal"
 ).classList.remove("hidden");

}


function closePaymentModal(){
 paymentPeriod=null;

 document.getElementById(
  "paymentModal"
 ).classList.add("hidden");

}


async function simpanPembayaran(){
 return once('payment',async()=>{
  const tailorId=document.getElementById('paymentTailorId').value;
  const amount=Number(document.getElementById('paymentAmount').value);
  const note=document.getElementById('paymentNote').value.trim();
  if(!tailorId||!Number.isFinite(amount)||amount<=0)throw Error('Pilih penjahit dan masukkan nominal lebih dari 0.');
  const period=paymentPeriod;
   if(!period)throw Error('Buka kembali totalan sebelum menyimpan pembayaran.');
  const key='km-payment:'+currentUser.id+':'+JSON.stringify([tailorId,period.startKey,period.endKey,amount,note]);
  const button=document.querySelector('[data-km-click="simpanPembayaran()"]');if(button)button.disabled=true;
  try{
   const {error}=await supabaseClient.rpc('kimonik_bayar_penjahit',{p_penjahit_user_id:tailorId,p_periode_mulai:period.startKey,p_periode_selesai:period.endKey,p_jumlah:amount,p_catatan:note,p_request_id:requestToken(key)});
   if(error)throw Error('Gagal menyimpan pembayaran: '+error.message);
   clearToken(key);closePaymentModal();showToast('Pembayaran '+rupiah(amount)+' berhasil disimpan.');await loadAll();
   if(!document.getElementById('totalanModal').classList.contains('hidden'))await openTotalanMingguan("keep");
  }finally{if(button)button.disabled=false}
 });
}


/* =====================================================
   ADMIN GARAPAN
===================================================== */

function renderAdminGarapan(){

 const el=
  document.getElementById(
   "adminGarapan"
  );

 if(!garapanList.length){

  el.innerHTML=
   '<div class="empty">Belum ada garapan.</div>';

  return;
 }

 const search=
  (
   document.getElementById(
    "adminGarapanSearch"
   )?.value||""
  ).trim().toLowerCase();

 const filter=
  document.getElementById(
   "adminGarapanFilter"
  )?.value||"all";


 const filtered=
  garapanList.filter(x=>{
   if(filter==='arsip')return Boolean(x.archived_at)&&textMatch([x.produk,x.sku,x.penjahit],search);
   if(x.archived_at)return false;

   const matchSearch=
    textMatch(
     [
      x.produk,
      x.sku,
      x.penjahit
     ],
     search
    );

   if(!matchSearch)
    return false;

   if(filter==="all")
    return true;

   return(
    getGarapanFilterStatus(x)===
    filter
   );

  });


 adminGarapanPage=
  clampPage(
   adminGarapanPage,
   filtered.length
  );


 const start=
  (adminGarapanPage-1)*
  PAGE_SIZE;

 const pageItems=
  filtered.slice(
   start,
   start+PAGE_SIZE
  );


 if(!pageItems.length){

  el.innerHTML=
   '<div class="empty">Data tidak ditemukan.</div>';

  return;
 }


 el.innerHTML=

 resultInfoHtml(
  pageItems.length,
  filtered.length
 )+

 pageItems.map(x=>{

  const jumlah=
   Number(x.jumlah||0);

  const selesai=
   Number(x.jumlah_selesai||0);

  const pending=
   getPendingQty(x.id);

  const sisa=
   Math.max(
    0,
    jumlah-selesai-pending
   );

  const percent=
   jumlah>0
   ?Math.min(
    100,
    (selesai/jumlah)*100
   )
   :0;

  return `

  <div class="card">

  <div class="card-top">

  <div>

   <div class="product">
    ${esc(x.produk||"Tanpa Nama")}
   </div>

   <div class="meta">

    SKU:
    ${esc(x.sku||"-")}
    <br>

    Penjahit:
    <strong>
     ${esc(x.penjahit||"-")}
    </strong>
    <br>

    Harga:
    ${rupiah(x.harga_per_pcs)}
    / pcs
    <br>

    Kirim:
    ${dateID(x.tanggal_kirim)}
    <br>

    Target:
    ${dateID(x.target_selesai)}

   </div>

  </div>

  <div>
   ${statusBadge(x.status)}
  </div>

  </div>


  <div class="progress-wrap">

   <div class="progress-info">

    <span>
     Progress
    </span>

    <strong>
     ${selesai} / ${jumlah} pcs
    </strong>

   </div>

   <div class="progress">

    <div
     class="progress-bar"
     style="width:${percent}%">
    </div>

   </div>

  </div>


  <div
   class="meta"
   style="margin-top:10px">

   Sudah disetujui:
   <strong>
    ${selesai} pcs
   </strong>

   &nbsp;·&nbsp;

   Menunggu approval:
   <strong>
    ${pending} pcs
   </strong>

   &nbsp;·&nbsp;

   Sisa yang belum disetor:
   <strong>
    ${sisa} pcs
   </strong>

  </div>


  ${
   x.catatan

   ?`

    <div
     class="notice"
     style="margin-top:12px">

     ${esc(x.catatan)}

    </div>

   `

   :""
  }


  <div class="actions">


   <button
    ${x.archived_at?'hidden':''}
    class="btn secondary small"
    onclick="openEdit('${x.id}')">

    Edit

   </button>


   ${
    !x.archived_at&&selesai<jumlah

    ?`

     <button
      class="btn blue small"
      onclick="adminSetStatus('${x.id}')">

      Update Status

     </button>

    `

    :""
   }


   <button
    class="btn danger small"
    onclick="hapusGarapan('${x.id}')">

    ${x.archived_at?"Pulihkan":"Arsipkan"}

   </button>


  </div>

  </div>

  `;

 }).join("")+

 paginationHtml(
  adminGarapanPage,
  filtered.length,
  "changeAdminGarapanPage"
 );

}


/* =====================================================
   ADMIN SETORAN
===================================================== */

function renderAdminSetoran(){

 const el=
  document.getElementById(
   "adminSetoran"
  );

 const search=
  (
   document.getElementById(
    "adminSetoranSearch"
   )?.value||""
  ).trim().toLowerCase();

 const filter=
  document.getElementById(
   "adminSetoranFilter"
  )?.value||"Menunggu";


 const pending=
  setoranList.filter(s=>{

   const g=
    garapanList.find(
     x=>
      String(x.id)===
      String(s.garapan_id)
    );

   const matchSearch=
    textMatch(
     [
      g?.produk,
      g?.sku,
      g?.penjahit
     ],
     search
    );

   if(!matchSearch)
    return false;

   if(filter==="all")
    return true;

   return s.status===filter;

  });


 adminSetoranPage=
  clampPage(
   adminSetoranPage,
   pending.length
  );


 if(!pending.length){

  const text=
   filter==="Menunggu"
   ?"Tidak ada setoran yang menunggu approval."
   :"Data setoran tidak ditemukan.";

  el.innerHTML=
   '<div class="empty">'+
   text+
   '</div>';

  return;
 }


 const start=
  (adminSetoranPage-1)*
  PAGE_SIZE;

 const pageItems=
  pending.slice(
   start,
   start+PAGE_SIZE
  );


 el.innerHTML=

 resultInfoHtml(
  pageItems.length,
  pending.length
 )+

 pageItems.map(s=>{

  const g=
   garapanList.find(
    x=>
     String(x.id)===
     String(s.garapan_id)
   );

  const qty=
   Number(
    s.jumlah_diajukan||0
   );

  const order=
   Number(g?.jumlah||0);

  const selesai=
   Number(
    g?.jumlah_selesai||0
   );

  return `

  <div class="card">

  <div class="card-top">

  <div>

   <div class="product">

    ${esc(
     g?.produk||
     "Garapan"
    )}

   </div>

   <div class="meta">

    Penjahit:
    <strong>
     ${esc(g?.penjahit||"-")}
    </strong>

    <br>

    Order awal:
    ${order} pcs

    <br>

    Sudah disetujui:
    ${selesai} pcs

    <br>

    Diajukan sekarang:
    <strong>
     ${qty} pcs
    </strong>

    <br>

    Sisa setelah approval:
    ${Math.max(
     0,
     order-selesai-qty
    )} pcs

   </div>

  </div>


  <div>
   ${statusBadge(s.status)}
  </div>


  </div>


  <div class="actions">

  ${
   s.status==="Menunggu"

   ?`

    <button
     class="btn success"
     onclick="approveSetoran('${s.id}')">

     Approve ${qty} pcs

    </button>

    <button
     class="btn blue small"
     onclick="terimaSebagianSetoran('${s.id}',${qty})">
     Terima Sebagian
    </button>

    <button
     class="btn danger small"
     onclick="rejectSetoran('${s.id}')">

     Tolak

    </button>

   `

   :""

  }


  ${
   s.status!=="Menunggu"

   ?`

    <span
     class="meta"
     style="align-self:center">

     Setoran sudah diproses.

    </span>

   `

   :""

  }

  </div>

  </div>

  `;

 }).join("")+

 paginationHtml(
  adminSetoranPage,
  pending.length,
  "changeAdminSetoranPage"
 );

}


/* =====================================================
   PENJAHIT DASHBOARD PENGHASILAN
===================================================== */

function selectWeeklySlip(view){
 if(!isTailor())return;
 const active=getWeeklyPeriod();
 if(view==='current'||view==='closed'){
  slipMode=view;
  slipPeriod=view==='current'?active:priorWeek(active);
 }else if(slipPeriod){
  const target=view==='previous'?priorWeek(slipPeriod):getWeeklyPeriod(new Date(slipPeriod.until));
  if(target.from>active.from)return;
  slipMode='manual';
  slipPeriod=target;
 }
 renderWeeklySlip();
}

function renderWeeklySlip(){
 if(!isTailor()||!currentUser)return;
 const active=getWeeklyPeriod();
 slipActiveKey=active.startKey;
 if(slipMode==='current')slipPeriod=active;
 else if(slipMode==='closed'||!slipPeriod)slipPeriod=priorWeek(active);
 const content=document.getElementById('weeklySlipBody');
 const print=document.getElementById('weeklySlipPrint');
 const closed=slipPeriod.from<active.from;
 document.getElementById('weeklySlipNext').disabled=!closed;
 document.getElementById('weeklySlipCurrent').disabled=!closed;
 print.hidden=true;
 if(loadErrors.size){
  content.textContent='Data slip belum lengkap. Ketuk Perbarui slip untuk mencoba lagi.';
  return;
 }
 const slip=buildTailorSlip({userId:currentUser.id,period:slipPeriod,jobs:garapanList,
  submissions:setoranList,payments:pembayaranList,dayKey:wibKey});
 const name=String(currentProfile.nama||currentProfile.name||'Penjahit');
 const money=amount=>moneySlip.format(amount);
 const balanceLabel=!closed?'Perkiraan sisa upah':slip.remaining===0&&slip.paid>0?'Upah minggu ini (lunas)':'Upah yang belum dibayar';
 const headline=slip.remaining===0&&slip.paid>0&&closed?slip.earned:slip.remaining;
 const groups=new Map();
 for(const row of slip.rows){
  if(!groups.has(row.day))groups.set(row.day,[]);
  groups.get(row.day).push(row);
 }
 const details=[...groups].map(([day, rows])=>`
  <h3 class="km-slip-day">${esc(dateKeyID(day))}</h3>
  <ul class="km-slip-list">${rows.map(row=>`
   <li class="km-slip-row">
    <div class="km-slip-item"><strong>${esc(row.product)}</strong>
     ${row.sku?`<div class="meta">SKU: ${esc(row.sku)}</div>`:''}
     <div class="meta">${row.pieces||'—'} pcs × ${row.rate===null?'tarif belum tercatat':money(row.rate)}</div>
    </div>
    <strong class="km-slip-amount">${row.amount===null?'Perlu dicek':money(row.amount)}</strong>
   </li>`).join('')}</ul>`).join('');
 const hasActivity=slip.rows.length>0||slip.paid>0;
 content.innerHTML=`
  <article class="km-slip-body">
   <div class="km-slip-company">KIMONIK · SLIP UPAH</div>
   <div><strong>${esc(name)}</strong></div>
   <div class="meta">${esc(periodLabel(slipPeriod))}</div>
   <p class="meta">${closed?'Periode ditutup':'Periode berjalan · nominal masih dapat berubah'}</p>
   ${slip.unresolved?'<p role="status"><strong>Nominal perlu dicek admin.</strong> Rincian yang belum lengkap tidak dihitung sebagai nol.</p>':
     !hasActivity?'<p>Belum ada setoran yang disetujui pada periode ini.</p>':`
     <div class="meta">${balanceLabel}</div>
     <div class="km-slip-balance"><strong>${money(headline)}</strong></div>
     <div class="km-slip-summary meta"><span>Total upah: <strong>${money(slip.earned)}</strong></span>
     <span>Sudah dibayar: <strong>${money(slip.paid)}</strong></span></div>`}
   ${details?`<div class="meta">Rincian menurut tanggal setoran disetujui (WIB)</div>${details}`:''}
  </article>`;
 print.hidden=!(closed&&hasActivity&&!slip.unresolved);
}

function printWeeklySlip(){
 if(!isTailor()||document.getElementById('weeklySlipPrint').hidden)return;
 const popup=window.open('','_blank','width=560,height=800');
 if(!popup){showToast('Izinkan pop-up untuk membuka tampilan cetak.',true);return;}
 popup.opener=null;
 const doc=popup.document;
 doc.title='Slip Upah Mingguan Kimonik';
 doc.documentElement.lang='id';
 const meta=doc.createElement('meta');meta.name='viewport';meta.content='width=device-width,initial-scale=1';doc.head.append(meta);
 const style=doc.createElement('style');
 style.textContent='body{font:15px system-ui;color:#161616;margin:24px}.km-slip-company{font-weight:700;letter-spacing:1px}.km-slip-balance{font-size:28px;margin:4px 0 12px}.meta{font-size:13px}.km-slip-summary{display:flex;flex-wrap:wrap;gap:6px 16px}.km-slip-day{margin:16px 0 4px;font-size:15px;break-after:avoid}.km-slip-list{margin:0;padding:0;list-style:none}.km-slip-row{display:flex;justify-content:space-between;gap:10px;border-bottom:1px solid #ccc;padding:7px 0;break-inside:avoid}.km-slip-item{overflow-wrap:anywhere}.km-slip-amount{white-space:nowrap;text-align:right}@media print{button{display:none}body{margin:0}}';
 doc.head.append(style);
 doc.body.append(doc.importNode(document.getElementById('weeklySlipBody').firstElementChild,true));
 const button=doc.createElement('button');
 button.textContent='Cetak / Simpan PDF';
 button.addEventListener('click',()=>popup.print());
 doc.body.append(button);
 popup.focus();
}

setInterval(()=>{
 if(isTailor()&&slipActiveKey&&getWeeklyPeriod().startKey!==slipActiveKey){
  slipActiveKey=getWeeklyPeriod().startKey;
  void loadAll();
 }
},30000);


function getPenjahitWeeklyData(){

 const period=
  getWeeklyPeriod();

 const myGarapanIds=
  new Set(
   garapanList.map(
    g=>String(g.id)
   )
  );

 const mySetoran=
  setoranList.filter(
   s=>
    myGarapanIds.has(
     String(s.garapan_id)
    )
  );

 const sudahSetor=
  mySetoran
  .filter(
   s=>
    s.status==="Menunggu"||
    s.status==="Disetujui"
  )
  .reduce(
   (total,s)=>
    total+
    Number(
     s.jumlah_diajukan||0
    ),
   0
  );

 const approved=
  mySetoran.filter(s=>approvalInPeriod(s,period));


 const totalPenghasilan=
  approved.reduce(
   (total,s)=>{

    const g=
     garapanList.find(
      x=>
       String(x.id)===
       String(s.garapan_id)
     );

    if(!g)
     return total;

    return total+
     Number(
      s.jumlah_diajukan||0
     )*
     Number(
      s.harga_per_pcs_snapshot ?? g.harga_per_pcs ?? 0
     );

   },
   0
  );


 const sudahCair=
  pembayaranList
  .filter(p=>

   String(p.penjahit_user_id)===
   String(currentUser.id)&&

   String(p.periode_mulai)===
   String(period.startKey)&&

   String(p.periode_selesai)===
   String(period.endKey)

  )
  .reduce(
   (total,p)=>
    total+
    Number(
     p.jumlah_dibayar||0
    ),
   0
  );


 const belumCair=
  Math.max(
   0,
   totalPenghasilan-
   sudahCair
  );


 return {

  period,
  mySetoran,
  approved,
  sudahSetor,
  totalPenghasilan,
  sudahCair,
  belumCair

 };

}


function renderPenjahitDashboard(){

 const data=
  getPenjahitWeeklyData();

 document.getElementById(
  "penjahitPeriod"
 ).textContent=
  periodLabel(data.period);

 document.getElementById(
  "penjahitSudahSetor"
 ).textContent=
  data.sudahSetor+
  " pcs";

 document.getElementById(
  "penjahitSudahCair"
 ).textContent=
  rupiah(
   data.sudahCair
  );

 document.getElementById(
  "penjahitBelumCair"
 ).textContent=
  rupiah(
   data.belumCair
  );

 document.getElementById(
  "penjahitTotalPenghasilan"
 ).textContent=
  rupiah(
   data.totalPenghasilan
  );

}


/* =====================================================
   PENJAHIT GARAPAN
===================================================== */

function renderPenjahitGarapan(){

 const el=
  document.getElementById(
   "penjahitGarapan"
  );

 if(!garapanList.length){

  el.innerHTML=
   '<div class="empty">Belum ada garapan yang diberikan.</div>';

  return;
 }

 const weekly=
  getPenjahitWeeklyData();

 const search=
  (
   document.getElementById(
    "penjahitGarapanSearch"
   )?.value||""
  ).trim().toLowerCase();

 const filter=
  document.getElementById(
   "penjahitGarapanFilter"
  )?.value||"all";


 const filtered=
  garapanList.filter(x=>{
   if(filter==='arsip')return Boolean(x.archived_at)&&textMatch([x.produk,x.sku,x.penjahit],search);
   if(x.archived_at)return false;

   if(
    !textMatch(
     [
      x.produk,
      x.sku
     ],
     search
    )
   )
    return false;

   if(filter==="all")
    return true;

   return(
    getGarapanFilterStatus(x)===
    filter
   );

  });


penjahitGarapanPage=
  clampPage(
   penjahitGarapanPage,
   filtered.length,
   PENJAHIT_GARAPAN_PAGE_SIZE
  );


 if(!filtered.length){

  el.innerHTML=
   '<div class="empty">Data garapan tidak ditemukan.</div>';

  return;
 }


const start=
  (penjahitGarapanPage-1)*
  PENJAHIT_GARAPAN_PAGE_SIZE;

const pageItems=
  filtered.slice(
   start,
   start+PENJAHIT_GARAPAN_PAGE_SIZE
  );


 el.innerHTML=

 resultInfoHtml(
  pageItems.length,
  filtered.length
 )+

 pageItems.map(x=>{

  const jumlah=
   Number(x.jumlah||0);

  const selesai=
   Number(x.jumlah_selesai||0);

  const pending=
   getPendingQty(x.id);

  const available=
   Math.max(
    0,
    jumlah-selesai-pending
   );

  const percent=
   jumlah>0
   ?Math.min(
    100,
    (selesai/jumlah)*100
   )
   :0;

  const approvedForGarapan=
   weekly.approved.filter(
    s=>
     String(s.garapan_id)===
     String(x.id)
   );

  const approvedQty=
   approvedForGarapan.reduce(
    (total,s)=>
     total+
     Number(
      s.jumlah_diajukan||0
     ),
    0
   );

  const upahGarapan=
   approvedQty*
   Number(
    x.harga_per_pcs||0
   );


  return `

  <div class="card">

  <div class="card-top">

  <div>

   <div class="product">
    ${esc(x.produk||"Tanpa Nama")}
   </div>

   <div class="meta">

    SKU:
    ${esc(x.sku||"-")}

    <br>

    Harga:
    <strong>
     ${rupiah(x.harga_per_pcs)}
    </strong>
    / pcs

    <br>

    Target:
    ${dateID(x.target_selesai)}

   </div>

  </div>


  <div>
   ${statusBadge(x.status)}
  </div>

  </div>


  <div class="progress-wrap">

   <div class="progress-info">

    <span>
     Progress
    </span>

    <strong>
     ${selesai} / ${jumlah} pcs
    </strong>

   </div>


   <div class="progress">

    <div
     class="progress-bar"
     style="width:${percent}%">
    </div>

   </div>

  </div>


  <div class="earnings-detail">


   <div class="cash-row">

    <span>
     Sudah disetujui
    </span>

    <strong>
     ${selesai} pcs
    </strong>

   </div>


   <div class="cash-row">

    <span>
     Menunggu approval
    </span>

    <strong>
     ${pending} pcs
    </strong>

   </div>


   <div class="cash-row">

    <span>
     Masih bisa disetor
    </span>

    <strong>
     ${available} pcs
    </strong>

   </div>


   <div class="cash-row">

    <span>
     Upah disetujui periode ini
    </span>

    <strong class="money-positive">
     ${rupiah(upahGarapan)}
    </strong>

   </div>


  </div>


  ${
   x.catatan

   ?`

    <div
     class="notice"
     style="margin-top:12px">

     ${esc(x.catatan)}

    </div>

   `

   :""
  }


  <div class="actions">

  ${
   available>0

   ?`

    <button
     class="btn success"
     onclick="openSetorModal('${x.id}')">

     Setor / Ajukan Approval

    </button>

   `

   :pending>0

   ?`

    <button
     class="btn secondary"
     disabled>

     Menunggu Approval
     ${pending} pcs

    </button>

   `

   :`

    <button
     class="btn secondary"
     disabled>

     Sudah Selesai

    </button>

   `
  }

  </div>

  </div>

  `;

 }).join("")+

paginationHtml(
  penjahitGarapanPage,
  filtered.length,
  "changePenjahitGarapanPage",
  PENJAHIT_GARAPAN_PAGE_SIZE
);

}


/* =====================================================
   RIWAYAT SETORAN PENJAHIT
===================================================== */

function renderPenjahitSetoran(){

 const el=
  document.getElementById(
   "penjahitSetoran"
  );

 if(!setoranList.length){

  el.innerHTML=
   '<div class="empty">Belum ada riwayat setoran.</div>';

  return;
 }


 const search=
  (
   document.getElementById(
    "penjahitSetoranSearch"
   )?.value||""
  ).trim().toLowerCase();

 const filter=
  document.getElementById(
   "penjahitSetoranFilter"
  )?.value||"all";


 const filtered=
  setoranList.filter(s=>{

   const g=
    garapanList.find(
     x=>
      String(x.id)===
      String(s.garapan_id)
    );

   if(
    !textMatch(
     [
      g?.produk,
      g?.sku
     ],
     search
    )
   )
    return false;

   if(filter==="all")
    return true;

   return s.status===filter;

  });


 penjahitSetoranPage=
  clampPage(
   penjahitSetoranPage,
   filtered.length
  );


 if(!filtered.length){

  el.innerHTML=
   '<div class="empty">Data setoran tidak ditemukan.</div>';

  return;
 }


 const start=
  (penjahitSetoranPage-1)*
  PAGE_SIZE;

 const pageItems=
  filtered.slice(
   start,
   start+PAGE_SIZE
  );


 el.innerHTML=

 resultInfoHtml(
  pageItems.length,
  filtered.length
 )+

 `

 <div class="card">

 <div class="table-wrap">

 <table>

 <thead>

 <tr>

  <th>Produk</th>
  <th>Jumlah</th>
  <th>Harga / pcs</th>
  <th>Nominal</th>
  <th>Status</th>
  <th>Tanggal</th>

 </tr>

 </thead>


 <tbody>

 ${pageItems.map(s=>{

  const g=
   garapanList.find(
    x=>
     String(x.id)===
     String(s.garapan_id)
   );

  const qty=
   Number(
    s.jumlah_diajukan||0
   );

  const price=
   Number(
    s.harga_per_pcs_snapshot ?? g?.harga_per_pcs ?? 0
   );

  const nominal=
   s.status==="Disetujui"
   ?qty*price
   :0;


  return `

  <tr>

   <td>
    ${esc(g?.produk||"-")}
   </td>

   <td>
    ${qty} pcs
   </td>

   <td>
    ${rupiah(price)}
   </td>

   <td>

    ${
     s.status==="Disetujui"

     ?`

      <strong>
       ${rupiah(nominal)}
      </strong>

     `

     :`

      <span style="color:var(--muted)">
       Belum dihitung
      </span>

     `
    }

   </td>


   <td>
    ${statusBadge(s.status)}
   </td>


   <td>
    ${dateID(s.created_at)}
   </td>


  </tr>

  `;

 }).join("")}

 </tbody>

 </table>

 </div>

 </div>

 `+

 paginationHtml(
  penjahitSetoranPage,
  filtered.length,
  "changePenjahitSetoranPage"
 );

}


/* =====================================================
   INDIKATOR APPROVAL PENJAHIT
===================================================== */

function renderPenjahitApprovalNotice(){

 const el=
  document.getElementById(
   "penjahitApprovalNotice"
  );

 if(!el)
  return;

 const pending=
  setoranList.filter(
   s=>s.status==="Menunggu"
  );

 if(!pending.length){

  el.innerHTML="";

  return;
 }

 const jumlah=
  pending.reduce(
   (total,s)=>
    total+
    Number(
     s.jumlah_diajukan||0
    ),
   0
  );

 el.innerHTML=`

 <div
  class="notice"
  style="
   border:1px solid #ead7ad;
   background:#fff7e6;
   margin-bottom:12px;
  ">

  <strong>

   ${pending.length}
   setoran menunggu approval Admin

  </strong>


  <div
   style="
    color:var(--muted);
    font-size:12px;
    margin-top:4px
   ">

   Total ${jumlah} pcs
   sedang menunggu persetujuan.

  </div>

 </div>

 `;

}


/* =====================================================
   RIWAYAT PEMBAYARAN PENJAHIT
===================================================== */

function renderPenjahitPembayaran(){

 const el=
  document.getElementById(
   "penjahitPembayaran"
  );

 if(!el)
  return;


 const myPayments=
  pembayaranList
  .filter(
   p=>
    String(p.penjahit_user_id)===
    String(currentUser.id)
  )
  .sort(
   (a,b)=>
    new Date(b.created_at||0)-
    new Date(a.created_at||0)
  );


 if(!myPayments.length){

  el.innerHTML=`

   <div class="payment-history-card">

    <div class="empty">

     Belum ada pembayaran yang tercatat.

    </div>

   </div>

  `;

  return;
 }


 const search=
  (
   document.getElementById(
    "penjahitPembayaranSearch"
   )?.value||""
  ).trim().toLowerCase();


 const filtered=
  myPayments.filter(p=>{

   const periode=
    String(
     p.periode_mulai||""
    )+
    " "+
    String(
     p.periode_selesai||""
    );

   return textMatch(
    [
     periode,
     p.catatan,
     p.jumlah_dibayar
    ],
    search
   );

  });


penjahitPembayaranPage=
  clampPage(
   penjahitPembayaranPage,
   filtered.length,
   PENJAHIT_PEMBAYARAN_PAGE_SIZE
  );

 if(!filtered.length){

  el.innerHTML=
   '<div class="empty">Data pembayaran tidak ditemukan.</div>';

  return;
 }


 const totalCair=
  myPayments.reduce(
   (total,p)=>
    total+
    Number(
     p.jumlah_dibayar||0
    ),
   0
  );


const start=
  (penjahitPembayaranPage-1)*
  PENJAHIT_PEMBAYARAN_PAGE_SIZE;

const pageItems=
  filtered.slice(
   start,
   start+PENJAHIT_PEMBAYARAN_PAGE_SIZE
  );


 el.innerHTML=

 resultInfoHtml(
  pageItems.length,
  filtered.length
 )+

 `

 <div class="payment-history-card">

  <div class="payment-history-total">

   <div class="label">

    Total seluruh pembayaran
    yang sudah cair

   </div>

   <div class="amount">

    ${rupiah(totalCair)}

   </div>

  </div>


  <div>

   ${pageItems.map(p=>{

    const jumlah=
     Number(
      p.jumlah_dibayar||0
     );

    const periodeMulai=
     p.periode_mulai;

    const periodeSelesai=
     p.periode_selesai;

    let periode="-";

    if(
     periodeMulai&&
     periodeSelesai
    ){

     periode=periodLabel({startKey:periodeMulai,endKey:periodeSelesai,nextKey:shiftKey(periodeSelesai,1)});

    }


    return `

    <div class="payment-history-item">

     <div class="payment-history-head">

      <div>

       <div style="font-weight:700">

        Pembayaran Upah

       </div>

       <div class="payment-history-date">

        ${dateID(p.created_at)}

       </div>

      </div>


      <div class="payment-history-amount">

       ${rupiah(jumlah)}

      </div>

     </div>


     <div class="meta">

      Periode totalan:

      <strong>
       ${esc(periode)}
      </strong>

     </div>


     ${
      p.catatan

      ?`

       <div class="payment-history-note">

        Catatan:
        ${esc(p.catatan)}

       </div>

      `

      :""
     }


    </div>

    `;

   }).join("")}

  </div>

 </div>

 `+

paginationHtml(
  penjahitPembayaranPage,
  filtered.length,
  "changePenjahitPembayaranPage",
  PENJAHIT_PEMBAYARAN_PAGE_SIZE
);

}


function getPendingQty(
 garapanId
){

 return setoranList
 .filter(
  s=>
   String(s.garapan_id)===
   String(garapanId)&&
   s.status==="Menunggu"
 )
 .reduce(
  (total,s)=>
   total+
   Number(
    s.jumlah_diajukan||0
   ),
  0
 );

}


/* =====================================================
   SETOR
===================================================== */

function openSetorModal(id){

 const g=
  garapanList.find(
   x=>
    String(x.id)===
    String(id)
  );

 if(!g){

  showToast(
   "Garapan tidak ditemukan.",
   true
  );

  return;
 }

 const jumlah=
  Number(g.jumlah||0);

 const selesai=
  Number(g.jumlah_selesai||0);

 const pending=
  getPendingQty(g.id);

 const available=
  Math.max(
   0,
   jumlah-selesai-pending
  );

 if(available<=0){

  showToast(
   "Tidak ada jumlah yang bisa disetor.",
   true
  );

  return;
 }

 selectedSetorGarapan=g;

 document.getElementById(
  "setorInfo"
 ).innerHTML=`

 <div>

  <strong>
   ${esc(g.produk||"-")}
  </strong>

 </div>

 <div class="meta">

  Order awal:
  <strong>
   ${jumlah} pcs
  </strong>

  <br>

  Harga:
  <strong>
   ${rupiah(g.harga_per_pcs)}
  </strong>
  / pcs

  <br>

  Sudah disetujui:
  <strong>
   ${selesai} pcs
  </strong>

  <br>

  Menunggu approval:
  <strong>
   ${pending} pcs
  </strong>

  <br>

  Sisa yang bisa diajukan:
  <strong>
   ${available} pcs
  </strong>

 </div>

 `;


 document.getElementById(
  "setorAvailable"
 ).textContent=
  available;


 const input=
  document.getElementById(
   "setorJumlah"
  );

 input.value=available;
 input.min=1;
 input.max=available;


 document.getElementById(
  "setorModal"
 ).classList.remove(
  "hidden"
 );

}


function closeSetorModal(){

 document.getElementById(
  "setorModal"
 ).classList.add(
  "hidden"
 );

 selectedSetorGarapan=null;

}


async function submitSetoran(){
 if(!selectedSetorGarapan)return;
 return once('submit-setoran',async()=>{
  const id=selectedSetorGarapan.id,qty=Number(document.getElementById('setorJumlah').value);
  if(!Number.isSafeInteger(qty)||qty<1)throw Error('Jumlah setor minimal 1 pcs.');
  const key='km-setoran:'+currentUser.id+':'+id+':'+qty;
  const {error}=await supabaseClient.rpc('kimonik_ajukan_setoran',{p_garapan_id:Number(id),p_jumlah:qty,p_request_id:requestToken(key)});
  if(error)throw Error('Gagal mengajukan: '+error.message);
  clearToken(key);closeSetorModal();showToast('Setoran '+qty+' pcs berhasil diajukan.');await loadAll();
 });
}


/* =====================================================
   APPROVE
===================================================== */

async function approveSetoran(id){return once('setoran:'+id,async()=>{const {data,error}=await supabaseClient.rpc('kimonik_proses_setoran',{p_setoran_id:Number(id),p_jumlah_diterima:null});if(error)throw Error('Gagal menyetujui: '+error.message);showToast('Approval '+data.diterima+' pcs berhasil.');await loadAll()})}


async function terimaSebagianSetoran(id,total){
 const raw=prompt('Dari '+total+' pcs, berapa yang DITERIMA? Sisanya untuk perbaikan.');if(raw===null)return;
 const qty=Number(raw);if(!Number.isSafeInteger(qty)||qty<1||qty>=total){showToast('Masukkan jumlah antara 1 sampai '+(total-1)+' pcs.',true);return}
 if(!confirm('Terima '+qty+' pcs dan kembalikan '+(total-qty)+' pcs untuk perbaikan?'))return;
 return once('setoran:'+id,async()=>{const {data,error}=await supabaseClient.rpc('kimonik_proses_setoran',{p_setoran_id:Number(id),p_jumlah_diterima:qty});if(error)throw Error('Gagal terima sebagian: '+error.message);showToast(data.diterima+' pcs diterima; '+data.perbaikan+' pcs untuk perbaikan.');await loadAll()});
}

async function rejectSetoran(id){return once('setoran:'+id,async()=>{const {error}=await supabaseClient.rpc('kimonik_proses_setoran',{p_setoran_id:Number(id),p_jumlah_diterima:0});if(error)throw Error('Gagal menolak: '+error.message);showToast('Setoran ditolak.');await loadAll()})}


/* =====================================================
   TAMBAH GARAPAN
===================================================== */

async function tambahGarapan(){

 const produk=
  document.getElementById(
   "addProduk"
  ).value.trim();

 const sku=
  document.getElementById(
   "addSku"
  ).value.trim();

 const jumlah=
  Number(
   document.getElementById(
    "addJumlah"
   ).value
  );

 const harga=
  Number(
   document.getElementById(
    "addHarga"
   ).value
  );

 const select=
  document.getElementById(
   "addPenjahitSelect"
  );

 const penjahitUserId=
  select.value;

 const selected=
  penjahitList.find(
   p=>
    String(p.id)===
    String(penjahitUserId)
  );

 const penjahit=
  selected
  ?getPenjahitName(selected)
  :"";


 const tanggal=
  document.getElementById(
   "addTanggal"
  ).value||null;

 const target=
  document.getElementById(
   "addTarget"
  ).value||null;

 const catatan=
  document.getElementById(
   "addCatatan"
  ).value.trim();


 if(!produk){

  showToast(
   "Produk wajib diisi.",
   true
  );

  return;
 }


 if(
  !Number.isInteger(jumlah)||
  jumlah<1
 ){

  showToast(
   "Jumlah harus minimal 1.",
   true
  );

  return;
 }


 if(!penjahitUserId){

  showToast(
   "Silakan pilih penjahit.",
   true
  );

  return;
 }


 if(!selected){

  showToast(
   "Data penjahit tidak ditemukan. Silakan refresh.",
   true
  );

  return;
 }


 const {error}=
 await supabaseClient
 .from("garapan_penjahit")
 .insert({

  produk,

  sku:
   sku||null,

  jumlah,

  harga_per_pcs:
   harga||0,

  penjahit,

  penjahit_user_id:
   penjahitUserId,

  tanggal_kirim:
   tanggal,

  target_selesai:
   target,

  status:
   "Dikirim",

  catatan:
   catatan||null,

  jumlah_selesai:
   0

 });


 if(error){

  showToast(
   "Gagal menambah garapan: "+
   error.message,
   true
  );

  return;
 }


 [
  "addProduk",
  "addSku",
  "addJumlah",
  "addHarga",
  "addTanggal",
  "addTarget",
  "addCatatan"
 ]
 .forEach(
  id=>
   document.getElementById(
    id
   ).value=""
 );


 document.getElementById(
  "addPenjahitSelect"
 ).value="";


 showToast(
  "Garapan berhasil ditambahkan."
 );


 await loadAll();

}


/* =====================================================
   EDIT
===================================================== */

function openEdit(id){

 const x=
  garapanList.find(
   g=>
    String(g.id)===
    String(id)
  );

 if(!x)
  return;


 document.getElementById(
  "editId"
 ).value=x.id;

 document.getElementById(
  "editProduk"
 ).value=
  x.produk||"";

 document.getElementById(
  "editSku"
 ).value=
  x.sku||"";

 document.getElementById(
  "editJumlah"
 ).value=
  x.jumlah||"";

 document.getElementById(
  "editHarga"
 ).value=
  x.harga_per_pcs||"";

 document.getElementById(
  "editPenjahitSelect"
 ).value=
  x.penjahit_user_id||"";

 document.getElementById(
  "editTanggal"
 ).value=
  x.tanggal_kirim||"";

 document.getElementById(
  "editTarget"
 ).value=
  x.target_selesai||"";

 document.getElementById(
  "editCatatan"
 ).value=
  x.catatan||"";


 document.getElementById(
  "editModal"
 ).classList.remove(
  "hidden"
 );

}


function closeEditModal(){

 document.getElementById(
  "editModal"
 ).classList.add(
  "hidden"
 );

}


async function simpanEdit(){

 const id=
  document.getElementById(
   "editId"
  ).value;

 const produk=
  document.getElementById(
   "editProduk"
  ).value.trim();

 const sku=
  document.getElementById(
   "editSku"
  ).value.trim();

 const jumlah=
  Number(
   document.getElementById(
    "editJumlah"
   ).value
  );

 const harga=
  Number(
   document.getElementById(
    "editHarga"
   ).value
  );

 const penjahitUserId=
  document.getElementById(
   "editPenjahitSelect"
  ).value;

 const selected=
  penjahitList.find(
   p=>
    String(p.id)===
    String(penjahitUserId)
  );

 const penjahit=
  selected
  ?getPenjahitName(selected)
  :"";


 const tanggal=
  document.getElementById(
   "editTanggal"
  ).value||null;

 const target=
  document.getElementById(
   "editTarget"
  ).value||null;

 const catatan=
  document.getElementById(
   "editCatatan"
  ).value.trim();


 const existing=
  garapanList.find(
   x=>
    String(x.id)===
    String(id)
  );

 const selesai=
  Number(
   existing?.jumlah_selesai||0
  );


 if(!produk){

  showToast(
   "Produk wajib diisi.",
   true
  );

  return;
 }


 if(
  !Number.isInteger(jumlah)||
  jumlah<1
 ){

  showToast(
   "Jumlah order minimal 1.",
   true
  );

  return;
 }


 if(jumlah<selesai){

  showToast(
   "Jumlah order tidak boleh lebih kecil dari jumlah yang sudah selesai.",
   true
  );

  return;
 }


 if(!penjahitUserId){

  showToast(
   "Silakan pilih penjahit.",
   true
  );

  return;
 }


 if(!selected){

  showToast(
   "Data penjahit tidak ditemukan. Silakan refresh.",
   true
  );

  return;
 }


 const {error}=
 await supabaseClient
 .from("garapan_penjahit")
 .update({

  produk,

  sku:
   sku||null,

  jumlah,

  harga_per_pcs:
   harga||0,

  penjahit,

  penjahit_user_id:
   penjahitUserId,

  tanggal_kirim:
   tanggal,

  target_selesai:
   target,

  catatan:
   catatan||null,

  updated_at:
   new Date().toISOString()

 })
 .eq(
  "id",
  id
 );


 if(error){

  showToast(
   "Gagal menyimpan: "+
   error.message,
   true
  );

  return;
 }


 closeEditModal();

 showToast(
  "Garapan berhasil diperbarui."
 );

 await loadAll();

}


/* =====================================================
   STATUS
===================================================== */

async function adminSetStatus(id){

 const x=
  garapanList.find(
   g=>
    String(g.id)===
    String(id)
  );

 if(!x)
  return;


 const status=
  prompt(
   "Masukkan status:\n\nDikirim\nDiproses\nSelesai",
   x.status||"Diproses"
  );


 if(!status)
  return;


 if(status==="Selesai"){

  const yakin=
   confirm(
    "Set status Selesai berarti jumlah selesai menjadi "+
    x.jumlah+
    " pcs. Lanjut?"
   );


  if(!yakin)
   return;


  await updateProgressDb(
   id,
   Number(x.jumlah)
  );

  return;

 }


 const {error}=
 await supabaseClient
 .from("garapan_penjahit")
 .update({

  status,

  updated_at:
   new Date().toISOString()

 })
 .eq(
  "id",
  id
 );


 if(error){

  showToast(
   "Gagal update status: "+
   error.message,
   true
  );

  return;
 }


 showToast(
  "Status berhasil diperbarui."
 );

 await loadAll();

}


/* =====================================================
   PROGRESS
===================================================== */

async function updateProgressDb(id,value){return once('progress:'+id,async()=>{const {error}=await supabaseClient.rpc('update_garapan_progress',{p_id:Number(id),p_jumlah_selesai:Number(value)});if(error)throw Error('Gagal update progress: '+error.message);showToast('Progress berhasil diperbarui.');await loadAll()})}


/* =====================================================
   HAPUS
===================================================== */

async function hapusGarapan(id){const g=garapanList.find(x=>String(x.id)===String(id));if(!g)return;const archive=!g.archived_at;if(!confirm(archive?'Arsipkan garapan ini? Riwayat setoran dan pembayaran tetap tersimpan.':'Pulihkan garapan ini dari arsip?'))return;return once('archive:'+id,async()=>{const {error}=await supabaseClient.rpc('kimonik_arsip_garapan',{p_garapan_id:Number(id),p_arsip:archive});if(error)throw Error('Gagal memproses arsip: '+error.message);showToast(archive?'Garapan berhasil diarsipkan.':'Garapan dipulihkan.');await loadAll()})}


/* =====================================================
   AUTH
===================================================== */

supabaseClient.auth.onAuthStateChange(
 async(event,session)=>{

  if(session?.user){

   currentUser=
    session.user;

   if(event==="INITIAL_SESSION")
    await loadProfile();

  }else{

   currentUser=null;
   currentProfile=null;

   document.getElementById(
    "appPage"
   ).classList.add("hidden");

   document.getElementById(
    "header"
   ).classList.add("hidden");

   document.getElementById(
    "loginPage"
   ).classList.remove("hidden");

  }

 });


document.getElementById(
 "loginPassword"
).addEventListener(
 "keydown",
 e=>{

  if(e.key==="Enter")
   login();

 }
);


return {actions:{totalPages,clampPage,paginationHtml,resultInfoHtml,changeAdminGarapanPage,changeAdminSetoranPage,changePenjahitGarapanPage,changePenjahitSetoranPage,changePenjahitPembayaranPage,textMatch,getGarapanFilterStatus,esc,rupiah,parseLocalDate,dateID,dateKey,dateKeyID,getWeeklyPeriod,periodLabel,showToast,statusBadge,login,logout,loadProfile,loadPenjahitList,getPenjahitName,renderPenjahitDropdown,loadAll,loadGarapan,loadSetoran,loadPembayaran,renderAll,renderAdminStats,getApprovedItemsForPeriod,getPaidForTailor,getWeeklySummary,renderMoneyStats,openTotalanMingguan,closeTotalanModal,openPaymentModal,closePaymentModal,simpanPembayaran,renderAdminGarapan,renderAdminSetoran,getPenjahitWeeklyData,renderPenjahitDashboard,selectWeeklySlip,printWeeklySlip,renderPenjahitGarapan,renderPenjahitSetoran,renderPenjahitApprovalNotice,renderPenjahitPembayaran,getPendingQty,openSetorModal,closeSetorModal,submitSetoran,approveSetoran,terimaSebagianSetoran,rejectSetoran,tambahGarapan,openEdit,closeEditModal,simpanEdit,adminSetStatus,updateProgressDb,hapusGarapan},assign:{"currentUser":value=>currentUser=value,"currentProfile":value=>currentProfile=value,"garapanList":value=>garapanList=value,"setoranList":value=>setoranList=value,"penjahitList":value=>penjahitList=value,"pembayaranList":value=>pembayaranList=value,"selectedSetorGarapan":value=>selectedSetorGarapan=value,"adminGarapanPage":value=>adminGarapanPage=value,"adminSetoranPage":value=>adminSetoranPage=value,"penjahitGarapanPage":value=>penjahitGarapanPage=value,"penjahitSetoranPage":value=>penjahitSetoranPage=value,"penjahitPembayaranPage":value=>penjahitPembayaranPage=value}};
}
