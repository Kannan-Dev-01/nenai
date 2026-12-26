import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';

/**
 * Android 15+ enforces edge-to-edge: setBackgroundColor is ignored and
 * setOverlaysWebView({overlay:false}) collapses the WebView to a blank screen.
 * Overlay stays true and the page paints its own background behind the bars.
 */
export async function initNative(dark: boolean) {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await StatusBar.setOverlaysWebView({ overlay: true });
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
  } catch { /* status bar is unavailable on some OEM builds */ }
  try { await SplashScreen.hide(); } catch { /* ignore */ }
}

export async function syncStatusBar(dark: boolean) {
  if (!Capacitor.isNativePlatform()) return;
  try { await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }); } catch { /* ignore */ }
}
