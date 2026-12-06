// Tiny event-based toast bus (no dependency). Components call toast();
// the <Toaster/> mounted in App renders and auto-dismisses them.
let seq = 0;
export function toast(message, kind = 'info', ms = 3800) {
  if (!message) return;
  window.dispatchEvent(new CustomEvent('paperkit:toast', {
    detail: { id: ++seq, message, kind, ms },
  }));
}
