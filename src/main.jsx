import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initNativeShell } from './lib/native';
import './styles.css';
import './desktop.css';

// Lightweight polyfills for older Android System WebView (methods, not syntax).
if (!String.prototype.replaceAll) {
  // eslint-disable-next-line no-extend-native
  String.prototype.replaceAll = function (search, replacement) {
    return typeof search === 'string' ? this.split(search).join(replacement) : this.replace(search, replacement);
  };
}
if (!Array.prototype.at) {
  Object.defineProperty(Array.prototype, 'at', {
    // eslint-disable-next-line object-shorthand
    value: function (n) { const i = Math.trunc(n) || 0; return this[i < 0 ? this.length + i : i]; },
    writable: true, configurable: true,
  });
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// Native-app shell (status bar, splash, no web context menus / zoom gestures).
initNativeShell();
