/**
 * Props that react-native-web accepts but React Native's own types leave out.
 *
 * Components pass these straight to View, Pressable and TextInput. On device they are ignored, on the
 * web they reach the DOM node. Declaring them here, once, keeps every call site honest without a cast.
 */
import 'react-native';

declare module 'react-native' {
  interface ViewProps {
    /** react-native-web hover callbacks, also fired by Pressable on the web. */
    onHoverIn?: () => void;
    onHoverOut?: () => void;
    /** DOM click, used where a plain View acts as a button on the web. */
    onClick?: (event: {preventDefault?: () => void}) => void;
  }

  interface PressableProps {
    onHoverIn?: () => void;
    onHoverOut?: () => void;
  }

  interface TextInputProps {
    /** Draws the Material focus ring on the web; ignored on device. */
    focusRing?: boolean;
  }
}
