/** Clears everything this app stored in the browser (settings, templates, history) and reloads. */
export function resetLocalData() {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch (_) {}
  window.location.reload();
}
