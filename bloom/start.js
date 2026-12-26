boot().then(() => {
  if (!locked) refreshLinks();
});
setInterval(checkAlerts, 20000);
setInterval(() => {
  if (!locked && !document.hidden && !modal.open) {
    refreshLinks();
    if (page === 0 && !document.activeElement.matches('input,textarea,button')) render();
  }
}, 300000);

let lastToday = today();
function rollDay() {
  if (
    locked ||
    lastToday === today() ||
    modal.open ||
    document.activeElement.matches('input,textarea,select')
  )
    return;
  if (day === lastToday) go(today());
  lastToday = today();
}
setInterval(rollDay, 30000);
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) rollDay();
});
