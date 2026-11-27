/* Bootstrap */
(function () {
  'use strict';
  const LU = window.LU, UI = LU.UI;
  LU.Ach.init();
  UI.applyTheme();
  window.addEventListener('beforeunload', () => { if (LU.G && LU.G.P && LU.settings.autosave) LU.save(); });
  // Resume directly into a running life if one exists, otherwise show the title.
  UI.Pages.title();
})();
