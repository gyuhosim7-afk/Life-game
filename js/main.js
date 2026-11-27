/* Bootstrap */
(function () {
  'use strict';
  const LU = window.LU, UI = LU.UI;
  LU.Ach.init();
  UI.applyTheme();
  window.addEventListener('beforeunload', () => { if (LU.G && LU.G.P && LU.G.status === 'alive' && LU.settings.autosave) LU.save(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && LU.G && LU.G.P && LU.G.status === 'alive') LU.save(); });
  UI.Pages.title();
  LU.Share.init();
})();
