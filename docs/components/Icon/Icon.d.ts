export interface IconProps {
  /** Material Symbols name, e.g. 'home'. Resolved as a ligature — unreliable on iOS, see prompt. */
  name?: string;
  /** Hex codepoint without the '\u', e.g. 'e88a'. Overrides `name` and always renders. */
  codepoint?: string;
  /** Omit on the web and the cascade sizes the icon contextually; required on native. */
  size?: number;
  /** Omit on the web and the cascade tints the icon contextually; required on native. */
  color?: string;
  /** The filled optical variant. Web only — RN cannot reach the FILL axis. */
  filled?: boolean;
  /**
   * Only pass this when the icon carries meaning no adjacent text already carries. Supplying it makes
   * the icon a labelled image; omitting it hides the icon from assistive tech, which is the right
   * default because the glyph is text and would otherwise leak its ligature name.
   */
  accessibilityLabel?: string;
  /** Web alias for `accessibilityLabel`. */
  'aria-label'?: string;
  style?: object;
  children?: string;
}

/**
 * Material Symbols glyph. Variable axes are not reachable from React Native.
 *
 * Renders a dashed placeholder and warns once when the face is unavailable, rather than silently
 * rendering clipped ligature text.
 */
export declare function Icon(props: IconProps): import('react').JSX.Element;
