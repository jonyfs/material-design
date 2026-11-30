export interface SpokenParts {
  /** Props for the outer element. */
  container: Record<string, unknown>;
  /** Props for the text that is shown. */
  shown: Record<string, unknown>;
  /** Text for a visually hidden node, or null when none is needed. */
  hiddenText: string | null;
}
export function spokenProps(spoken: string | undefined, platform: string): SpokenParts;
export const VISUALLY_HIDDEN_STYLE: {
  position: 'absolute';
  width: number;
  height: number;
  margin: number;
  padding: number;
  borderWidth: number;
  overflow: 'hidden';
};
