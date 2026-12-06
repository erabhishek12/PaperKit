// Tiny hand-off store for files arriving via Android "Open with" / "Share to".
// native.js reads the incoming content:// streams into File objects, stashes them
// here, and navigates to a suitable tool; ToolPage takes them on mount.
let pending = null;

export function setIncoming(files) {
  pending = Array.isArray(files) && files.length ? files : null;
}

// Returns the pending files once, then clears them.
export function takeIncoming() {
  const f = pending;
  pending = null;
  return f;
}

export function hasIncoming() {
  return !!pending;
}
