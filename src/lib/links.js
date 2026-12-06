import { isNative } from './fileio';

// Open external links in the system browser on Android (in-app browser tab),
// and a normal new tab on the web. Never navigates the app itself away.
export async function openExternal(url) {
  try {
    if (isNative()) {
      const { Browser } = await import('@capacitor/browser');
      await Browser.open({ url, presentationStyle: 'popover' });
      return;
    }
  } catch { /* fall through to web */ }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export const mailto = (email, subject = 'PaperKit feedback') =>
  `mailto:${email}?subject=${encodeURIComponent(subject)}`;
