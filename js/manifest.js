/* Script load order (shared by index.html and tests) */
(function () {
  const files = [
    'js/core.js', 'js/data/stats.js', 'js/data/world_data.js', 'js/data/countries_more.js', 'js/data/jobs.js',
    'js/engine/state.js', 'js/engine/effects.js', 'js/engine/world.js', 'js/engine/player.js',
    'js/engine/systems1.js', 'js/engine/systems2.js', 'js/engine/events.js', 'js/data/achievements.js',
    'js/events/system.js', 'js/events/major1.js', 'js/events/major2.js', 'js/events/rare.js',
    'js/events/life.js', 'js/events/career.js', 'js/events/extra.js', 'js/engine/actions.js', 'js/engine/endgame.js',
  ];
  if (typeof module !== 'undefined') module.exports = files;
  else globalThis.LU_FILES = files;
})();
