const paths={
 dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 owner:'<path d="M4 3v17h17M9 15v-4M14 15V7M19 15v-6"/>',
 order:'<path d="m3 7 9-4 9 4-9 4-9-4v10l9 4 9-4V7M12 11v10M7.5 5l9 4"/>',
 produk:'<path d="M3 3h8l10 10-8 8L3 11z"/><circle cx="7.5" cy="7.5" r="1"/>',
 penjahit:'<circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="m8.5 7.5 12 13M8.5 16.5 21 3"/>',
 hpp:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 6h8M8 10h1M12 10h1M16 10h.1M8 14h1M12 14h1M16 14h.1M8 18h1M12 18h1M16 18h.1"/>',
 'hpp-massal':'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 9v12M15 9v12M3 15h18"/>',
 'hpp-shopee':'<path d="M5 7h14l2 14H3L5 7ZM8 7V5a4 4 0 0 1 8 0v2M9 12h6M12 12v5"/>',
 'import-shopee':'<path d="M12 16V3m-5 5 5-5 5 5M4 14v6a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6"/>',
 pembukuan:'<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M17 11h4v5h-4a2.5 2.5 0 0 1 0-5M3 7V5a2 2 0 0 1 2-2h12"/>',
 akun:'<circle cx="9" cy="7" r="3"/><path d="M3 21v-3a6 6 0 0 1 12 0v3M16 4a3 3 0 0 1 0 6M18 14a5 5 0 0 1 3 4v3"/>',
 audit:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5M7 11l2 2 4-4"/>'
};
export const iconMarkup=id=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[id]||paths.dashboard)+'</svg>';
