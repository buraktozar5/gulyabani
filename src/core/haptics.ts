import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { Save } from './save';

let last = 0;

/** Short vibration; native Capacitor Haptics on Android, navigator.vibrate on the web. Throttled. */
export function haptic(ms: number, strong = false): void {
  if (!Save.data.settings.haptics) return;
  const now = performance.now();
  if (now - last < 45) return;
  last = now;
  try {
    if (Capacitor.isNativePlatform()) {
      void Haptics.impact({ style: strong ? ImpactStyle.Heavy : ms > 30 ? ImpactStyle.Medium : ImpactStyle.Light });
    } else {
      navigator.vibrate?.(ms);
    }
  } catch { /* ignore */ }
}
