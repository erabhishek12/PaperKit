// Haptic feedback. Native uses the Capacitor Haptics plugin; web falls back to
// navigator.vibrate. Respects the user's "Haptic feedback" setting.
import { getSettings } from './history';
import { isNative } from './fileio';

const enabled = () => getSettings().haptics !== false;

async function withHaptics(fn) {
  try {
    const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
    await fn(Haptics, ImpactStyle, NotificationType);
    return true;
  } catch {
    return false;
  }
}

function vibrate(pattern) {
  try { navigator.vibrate && navigator.vibrate(pattern); } catch {}
}

// Light tap — buttons, toggles, opening panels.
export async function tap() {
  if (!enabled()) return;
  const ok = isNative() && (await withHaptics((H, I) => H.impact({ style: I.Light })));
  if (!ok) vibrate(8);
}

// Medium selection — nav changes, picking options.
export async function select() {
  if (!enabled()) return;
  const ok = isNative() && (await withHaptics((H, I) => H.impact({ style: I.Medium })));
  if (!ok) vibrate(12);
}

// Success notification — a result is ready / profile saved.
export async function success() {
  if (!enabled()) return;
  const ok = isNative() && (await withHaptics((H, I, N) => H.notification({ type: N.Success })));
  if (!ok) vibrate([12, 40, 18]);
}
