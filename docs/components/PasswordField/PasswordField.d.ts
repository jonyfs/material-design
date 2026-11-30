export interface PasswordFieldProps { value?: string; onChangeText?: (v: string) => void; label?: string; /** 'new' shows the meter and rules and sets the new-password autofill hint. */ mode?: 'current' | 'new'; /** Translatable wording: toggle names and the four strength words. The toggle reports `accessibilityState.expanded`, not `checked`. */ labels?: {show?: string; hide?: string; strength?: [string, string, string, string]}; rules?: {label: string; test: (v: string) => boolean}[]; error?: boolean; errorText?: string; style?: object; }
/** Password with a reveal toggle; strength meter and rules in 'new' mode. */
export declare function PasswordField(props: PasswordFieldProps): import('react').JSX.Element;
/** 0–4, scored on length and character variety. */
export declare function passwordStrength(value?: string): number;
export declare const DEFAULT_RULES: {label: string; test: (v: string) => boolean}[];
