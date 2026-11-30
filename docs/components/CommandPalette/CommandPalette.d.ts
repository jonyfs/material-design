export interface Command { id: string; label: string; group?: string; icon?: string; shortcut?: string; keywords?: string; run?: () => void; }
export interface CommandPaletteProps { open: boolean; onClose?: () => void; commands: Command[]; placeholder?: string; emptyText?: string; style?: object; }
/** ⌘K jump-to and run-a-command, with the combobox keyboard contract. */
export declare function CommandPalette(props: CommandPaletteProps): import('react').JSX.Element | null;
