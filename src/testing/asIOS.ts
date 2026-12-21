import {AccessibilityInfo, Platform} from '../rn';

/**
 * Runs `body` with the seam reporting iOS and collects what is spoken through `AccessibilityInfo`, then restores both.
 * It checks that a component is wired to `useAnnounce`; it is not a device test. Call it inside a play function only,
 * so other stories on a docs page never see the changed platform.
 */
export async function asIOS(body: (said: string[]) => Promise<void>) {
  const {OS} = Platform;
  const {announceForAccessibility} = AccessibilityInfo;
  const said: string[] = [];
  Platform.OS = 'ios' as typeof OS;
  AccessibilityInfo.announceForAccessibility = (text) => { said.push(text); };
  try {
    await body(said);
  } finally {
    Platform.OS = OS;
    AccessibilityInfo.announceForAccessibility = announceForAccessibility;
  }
}
