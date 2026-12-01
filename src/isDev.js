// Development flag that needs no Node types, for warn-once messages (never for behaviour).
// Bundlers inline `process.env.NODE_ENV` (Metro, Vite, webpack); where `process` does not exist the read throws and
// is skipped. React Native also defines `__DEV__`, used when NODE_ENV is absent. With neither, assume development.
// A consumer copies this file with the components (docs/vendoring.md).
export function isDev() {
  try {
    const env = process.env.NODE_ENV;
    if (env !== undefined) return env !== 'production';
  } catch {
    /* no `process` here */
  }
  // eslint-disable-next-line no-undef
  if (typeof __DEV__ !== 'undefined') return Boolean(__DEV__);
  return true;
}
