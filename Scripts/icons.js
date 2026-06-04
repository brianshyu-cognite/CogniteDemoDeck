/* Icon set — Tabler-style inline SVGs, plus the Cognite logomark.
   Populates [data-icon] spans and .cog-mark elements on load. */
(function () {
  const S = (p, extra) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}>${p}</svg>`;

  const ICONS = {
    arrow: S('<path d="M5 12h14"/><path d="M13 6l6 6-6 6"/>'),
    back: S('<path d="M19 12H5"/><path d="M11 6l-6 6 6 6"/>'),
    check: S('<path d="M5 12l5 5L20 7"/>'),
    close: S('<path d="M6 6l12 12M18 6L6 18"/>'),
    upload: S('<path d="M12 16V4"/><path d="M8 8l4-4 4 4"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>'),
    download: S('<path d="M12 4v12"/><path d="M8 12l4 4 4-4"/><path d="M4 18v0a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2"/>'),
    share: S('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>'),
    link: S('<path d="M10 14a3.5 3.5 0 0 0 5 0l3-3a3.5 3.5 0 0 0-5-5l-1 1"/><path d="M14 10a3.5 3.5 0 0 0-5 0l-3 3a3.5 3.5 0 0 0 5 5l1-1"/>'),
    sparkle: S('<path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.7 1.8L21.5 17.5l-1.8.7L19 20l-.7-1.8L16.5 17.5l1.8-.7z"/>'),
    user: S('<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>'),
    layers: S('<path d="M12 3l9 5-9 5-9-5 9-5z"/><path d="M3 13l9 5 9-5"/>'),
    cursor: S('<path d="M5 3l15 9-7 1.5L11 21z"/>'),
    clock: S('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    info: S('<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>'),
    x: S('<path d="M6 6l12 12M18 6L6 18"/>'),
    // pain icons
    silo: S('<rect x="4" y="9" width="6" height="11" rx="1"/><rect x="14" y="9" width="6" height="11" rx="1"/><path d="M5 9a2 2 0 0 1 4 0M15 9a2 2 0 0 1 4 0"/>'),
    maze: S('<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v8h4M17 7v8h-6M7 17h6"/>'),
    report: S('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>'),
    wrench: S('<path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L4 17l3 3 5.4-5.4a4 4 0 0 0 5.3-5.3l-2.3 2.3-2.3-.6-.6-2.3z"/>'),
    shield: S('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>'),
    brain: S('<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-1 5 3 3 0 0 0 1 5 3 3 0 0 0 3 3V4z"/><path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 1 5 3 3 0 0 1-1 5 3 3 0 0 1-3 3V4z"/>'),
    // data-type icons
    wave: S('<path d="M3 12h3l2-6 4 12 3-9 2 3h4"/>'),
    doc: S('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>'),
    cube: S('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>'),
    image: S('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5L5 20"/>'),
    flask: S('<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/><path d="M7.5 14h9"/>'),
    alert: S('<path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17h.01"/>'),
    db: S('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6"/><path d="M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'),
    gauge: S('<path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-5"/>'),
    sensor: S('<circle cx="12" cy="12" r="3"/><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a5 5 0 0 0 0 8M16 8a5 5 0 0 1 0 8"/>'),
  };

  const COG = '<svg width="22" height="22" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M1 6.04C1 3.25649 3.25648 1 6.04 1H9.96C9.96 3.78351 7.70352 6.04 4.92 6.04H1Z" fill="currentColor"></path><path d="M15 9.96C15 12.7435 12.7435 15 9.96 15H6.04C6.04 12.2165 8.29648 9.96 11.08 9.96H15Z" fill="currentColor"></path><path d="M15 9.96C12.2165 9.96 9.96 7.70352 9.96 4.92L9.96 1C12.7435 1 15 3.25648 15 6.04V9.96Z" fill="currentColor"></path><path d="M6.04 15C3.25649 15 1 12.7435 1 9.96V6.04C3.78351 6.04 6.04 8.29648 6.04 11.08V15Z" fill="currentColor"></path></svg>';

  window.ICONS = ICONS;
  window.COG_MARK = COG;
  const LOGOMARK = '<svg viewBox="0 0 37 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18.1792 12.4252C29.7189 9.7342 34.885 9.636 35.519 10.6631C36.0871 11.5834 32.0326 13.6541 31.1832 14.0749C31.1724 14.0804 31.1791 14.0967 31.1905 14.0926C32.1276 13.7499 36.8156 11.948 36.3225 10.3727C35.0854 7.19633 18.1796 11.1226 18.1796 11.1226C6.63985 13.8136 1.47375 13.9118 0.839749 12.8847C0.271648 11.9643 4.32608 9.89369 5.17551 9.47286C5.18642 9.46739 5.17959 9.45098 5.16823 9.45508C4.23109 9.79777 -0.456886 11.5998 0.0362263 13.175C1.27333 16.3514 18.1792 12.4252 18.1792 12.4252Z" fill="currentColor"></path><path d="M29.0952 5.50012V9.98134C28.0704 10.0754 27.0123 10.2113 25.9761 10.3685V5.50012C25.9761 4.63888 26.6742 3.9408 27.5354 3.9408C28.3967 3.9408 29.0952 4.63888 29.0952 5.50012Z" fill="currentColor"></path><path d="M10.3824 8.68156V13.4718C9.23112 13.6496 8.19312 13.7895 7.26367 13.9054V8.68156C7.26367 7.82037 7.96178 7.12225 8.82297 7.12225C9.68423 7.12225 10.3824 7.82037 10.3824 8.68156Z" fill="currentColor"></path><path d="M22.8574 1.55933V10.9157C21.6367 11.1507 20.555 11.3844 19.7383 11.5693V1.55933C19.7383 0.698085 20.4364 0 21.2976 0C22.1589 0 22.8574 0.698085 22.8574 1.55933Z" fill="currentColor"></path><path d="M16.6196 4.74082V12.3002C15.5166 12.5406 14.4776 12.7497 13.5005 12.9324V4.74082C13.5005 3.87958 14.1985 3.18149 15.0598 3.18149C15.9211 3.18149 16.6196 3.87958 16.6196 4.74082Z" fill="currentColor"></path><path d="M29.0952 12.5779V14.8658C29.0952 15.727 28.3971 16.4251 27.5358 16.4251C26.6747 16.4251 25.9761 15.727 25.9761 14.8658V13.0119C27.1278 12.8342 28.1658 12.6943 29.0952 12.5779Z" fill="currentColor"></path><path d="M10.3824 16.1144V18.0469C10.3824 18.9081 9.68423 19.6063 8.82297 19.6063C7.96178 19.6063 7.26367 18.9081 7.26367 18.0469V16.5017C8.28851 16.4076 9.34656 16.2717 10.3824 16.1144Z" fill="currentColor"></path><path d="M22.8574 13.5511V18.8063C22.8574 19.6675 22.1593 20.3656 21.2981 20.3656C20.4369 20.3656 19.7383 19.6675 19.7383 18.8063V14.1833C20.8413 13.9424 21.8803 13.7333 22.8574 13.5511Z" fill="currentColor"></path><path d="M16.6196 14.9136V21.9876C16.6196 22.8488 15.9215 23.547 15.0603 23.547C14.199 23.547 13.5005 22.8488 13.5005 21.9876V15.5671C14.7212 15.3322 15.8029 15.0986 16.6196 14.9136Z" fill="currentColor"></path></svg>';
  window.COGNITE_LOGOMARK = LOGOMARK;

  function hydrate(root) {
    (root || document).querySelectorAll('[data-icon]').forEach(el => {
      const name = el.getAttribute('data-icon');
      if (ICONS[name] && !el.dataset.hydrated) { el.innerHTML = ICONS[name]; el.dataset.hydrated = '1'; }
    });
    (root || document).querySelectorAll('.cog-mark').forEach(el => {
      if (!el.dataset.hydrated) { el.innerHTML = COG; el.dataset.hydrated = '1'; }
    });
    (root || document).querySelectorAll('.cog-logomark').forEach(el => {
      if (!el.dataset.hydrated) { el.innerHTML = LOGOMARK; el.dataset.hydrated = '1'; }
    });
  }
  window.hydrateIcons = hydrate;
  document.addEventListener('DOMContentLoaded', () => hydrate());
  hydrate();
})();
