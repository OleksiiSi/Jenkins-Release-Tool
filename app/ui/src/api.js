// The ONLY file that touches window.pywebview.

// Resolves once the Python bridge is usable. pywebview creates `api: {}` first and fills it
// (then fires `pywebviewready`) in a separate step, so an empty api still means "not ready".
export const apiReady = new Promise((resolve) => {
  const api = window.pywebview?.api;

  if (api && Object.keys(api).length > 0) resolve();
  else window.addEventListener('pywebviewready', () => resolve(), { once: true });
});

export function api() {
  return window.pywebview.api;
}
