import {BackHandler, Platform} from 'react-native';

type Handler = () => boolean | null | undefined;
let handlers: Handler[] = [];

/**
 * Stands in for Android's hardware back in a browser story. react-native-web's `BackHandler` only logs an error, so
 * this replaces it with React Native's own contract (`BackHandler.android.js`: a list of handlers, called newest first
 * until one returns true) and makes `Platform.OS` say `android` while the story runs. Use it as a story's `beforeEach`:
 * the returned function puts both back. It proves the wiring of the components, not the behaviour of a device.
 */
export function withHardwareBack(): () => void {
  const platform = Platform as {OS: string};
  const backHandler = BackHandler as {addEventListener: unknown};
  const saved = {os: platform.OS, add: backHandler.addEventListener};
  handlers = [];
  platform.OS = 'android';
  backHandler.addEventListener = (_event: string, handler: Handler) => {
    if (!handlers.includes(handler)) handlers.push(handler);
    return {remove: () => { handlers = handlers.filter((h) => h !== handler); }};
  };
  return () => {
    platform.OS = saved.os;
    backHandler.addEventListener = saved.add;
    handlers = [];
  };
}

/** One press of the back button. Returns whether a handler took it; `false` means the system would leave the app. */
export function pressHardwareBack(): boolean {
  return [...handlers].reverse().some((h) => h() === true);
}
