export interface Command { id: string; label: string; group?: string; icon?: string; shortcut?: string; keywords?: string; run?: () => void; }
export interface CommandPaletteProps {
  open: boolean;
  onClose?: () => void;
  commands: Command[];
  /** The words the palette says. Wins over the single props below. */
  labels?: Partial<CommandPaletteLabels>;
  /** @deprecated Use `labels.placeholder`. */
  placeholder?: string;
  /** @deprecated Use `labels.empty`. */
  emptyText?: string;
  /** @deprecated Use `labels.close`. */
  closeLabel?: string;
  /** @deprecated Use `labels.dialog`. */
  label?: string;
  /** @deprecated Use `labels.escapeHint`. */
  escapeHint?: string;
  /** @deprecated Use `labels.results`. */
  resultsText?: (count: number) => string;
  style?: object;
}
export interface CommandPaletteLabels {
  /** Placeholder of the search field. Default "Search commands". */
  placeholder: string;
  /** Shown, and announced, when no command matches. Default "No matching commands". */
  empty: string;
  /** Accessible name of the backdrop button that closes the palette. */
  close: string;
  /** Accessible name of the palette dialog. */
  dialog: string;
  /** Visible hint for the key that closes the palette (hidden from assistive tech). Default "Esc". */
  escapeHint: string;
  /** Announced politely, once typing pauses, for the number of matching commands. Default "1 command", "N commands". */
  results: (count: number) => string;
}
/** ⌘K jump-to and run-a-command, with the combobox keyboard contract. */
export declare function CommandPalette(props: CommandPaletteProps): import('react').JSX.Element | null;
