const OWN_KEY = /^(case_assistant_|tsr_|draft_rewriter_|escalation_(?:raw_notes|output|selected_template|templates(?:_v[23])?)$)/;

/** Has this browser used Case Assistant before? Call before the first save. */
export function hasCaseData(storage: Pick<Storage, 'length' | 'key'>) {
  return Array.from({ length: storage.length }, (_, i) => storage.key(i)).some(key => key !== null && OWN_KEY.test(key));
}

/** Other apps may share the origin. Only remove keys owned by Case Assistant. */
export function clearCaseData(storage: Pick<Storage, 'length' | 'key' | 'removeItem'>) {
  for (let i = storage.length - 1; i >= 0; i--) {
    const key = storage.key(i);
    if (key && OWN_KEY.test(key)) {
      storage.removeItem(key);
    }
  }
}

export function resetLocalData() {
  try {
    clearCaseData(localStorage);
    clearCaseData(sessionStorage);
  } catch { /* Browser storage may be disabled. */ }
  window.location.reload();
}
