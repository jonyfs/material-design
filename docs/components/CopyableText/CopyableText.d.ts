export interface CopyableTextProps {
  /** The text shown and copied. */
  value: string;
  /** What the value is, for example "Support ID". Drawn above the value and added to the button's name. */
  label?: string;
  /** Verb in the button's accessible name. Default "Copy". */
  copyLabel?: string;
  /** Announced after a successful copy. Default "Copied". */
  copiedLabel?: string;
  /** Announced when nothing could be copied. Default "Could not copy". */
  failedLabel?: string;
  /** Runs after the web clipboard attempt. Return false (or throw) to report a failed copy, true for success; returning nothing counts as success unless the web copy failed. On a device this is where the copy happens. */
  onCopy?: (value: string) => void | boolean | Promise<void | boolean>;
  style?: object;
}

export declare function CopyableText(props: CopyableTextProps): import('react').JSX.Element;
