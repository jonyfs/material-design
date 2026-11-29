import type {ImageStyle, TextStyle, ViewStyle} from 'react-native';

/**
 * Style keys that exist on the web (react-native-web passes them to CSS) but not in React Native's
 * style types, such as `fontVariantNumeric` or `cursor`. Wrapping the object here keeps the one
 * unavoidable widening in a single place instead of a cast at every call site.
 */
export type WebStyle = ViewStyle & TextStyle & ImageStyle & Record<string, unknown>;

export function webStyle<T extends Record<string, unknown>>(style: T): WebStyle {
  return style as WebStyle;
}

/**
 * Props that only react-native-web understands, such as an ARIA `role` outside React Native's `Role`
 * union. Spread the result: `<View {...webProps({role: 'listbox'})} />`. On device they are ignored.
 */
export function webProps(props: Record<string, unknown>): object {
  return props;
}

/** The slice of a key event the form components read: React Native's `nativeEvent.key`, plus the web `preventDefault`. */
export type KeyEvent = {nativeEvent: {key: string}; preventDefault?: () => void};
