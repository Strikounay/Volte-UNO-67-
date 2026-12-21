// Garde l'ecran allume pendant que la page est ouverte (API Wake Lock).
// Le navigateur relache le verrou quand on change d'onglet : on le redemande au retour.
// Disponible sur les pages https (site en ligne, tunnel) et sur l'ordinateur (localhost).
(function () {
  if (!('wakeLock' in navigator)) return;
  let lock = null;
  async function keepAwake() {
    if (lock || document.visibilityState !== 'visible') return;
    try {
      lock = await navigator.wakeLock.request('screen');
      lock.addEventListener('release', () => { lock = null; });
    } catch (e) { /* refuse (batterie faible, page en arriere-plan...) : on reessaiera */ }
  }
  keepAwake();
  document.addEventListener('visibilitychange', keepAwake);
  // certains navigateurs exigent un geste de l'utilisateur
  addEventListener('pointerdown', keepAwake, { capture: true });
})();
