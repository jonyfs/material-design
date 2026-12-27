import type {ReactNode} from 'react';

export interface MdColorScheme {
  primary: string; onPrimary: string; primaryContainer: string; onPrimaryContainer: string;
  secondary: string; onSecondary: string; secondaryContainer: string; onSecondaryContainer: string;
  tertiary: string; onTertiary: string; tertiaryContainer: string; onTertiaryContainer: string;
  error: string; onError: string; errorContainer: string; onErrorContainer: string;
  surface: string; onSurface: string; onSurfaceVariant: string; surfaceVariant: string;
  surfaceDim: string; surfaceBright: string;
  surfaceContainerLowest: string; surfaceContainerLow: string; surfaceContainer: string;
  surfaceContainerHigh: string; surfaceContainerHighest: string;
  outline: string; outlineVariant: string;
  inverseSurface: string; inverseOnSurface: string; inversePrimary: string;
  scrim: string; shadow: string;
  [role: string]: string;
}

export interface MdTheme {
  /** The resolved role map for the active brand and mode. */
  colors: MdColorScheme;
  shape: Record<string, number>;
  typescale: Record<string, {fontSize: number; lineHeight: number; fontWeight: string; letterSpacing: number; fontFamily?: string}>;
  elevation: Record<string, object>;
  motion: {spring: Record<string, {damping: number; stiffness: number; mass: number}>; duration: Record<string, number>};
  state: Record<string, number>;
  /** `brand` is the face of the display, headline and title large roles (their `typescale` entries carry it once you set your own); `plain` is running text. */
  typeface: {brand: string; plain: string; mono: string; variable: string};
  mode: 'light' | 'dark';
  themeSlug: string | null;
  themeName: string;
}

interface ThemeProviderProps {
  /** Brand slug from native/theme/themes.js. Omit for the baseline M3 scheme. */
  theme?: string;
  /** Pin the mode. Omit to follow the OS setting via useColorScheme. */
  mode?: 'light' | 'dark';
  /** Corner radius steps to replace for this subtree, in dp. Not inherited by a nested provider. */
  shape?: Partial<Record<'none' | 'extraSmall' | 'small' | 'medium' | 'large' | 'largeIncreased' | 'extraLarge' | 'extraLargeIncreased' | 'extraExtraLarge' | 'full', number>>;
  /** Text styles merged into the named type roles for this subtree. Not inherited by a nested provider. */
  typescale?: Partial<Record<`${'display' | 'headline' | 'title' | 'body' | 'label'}${'Large' | 'Medium' | 'Small'}${'' | 'Emphasized'}`, Omit<import('react-native').TextStyle, 'fontWeight'> & {fontWeight?: import('react-native').TextStyle['fontWeight'] | (string & {})}>>;
  children?: ReactNode;
}

/** Resolves a brand slug and a mode into one role map and hands it down through context. */
export declare function ThemeProvider(props: ThemeProviderProps): import('react').JSX.Element;

/** Read the resolved theme. Falls back to baseline light when no provider is mounted. */
export declare function useTheme(): MdTheme;
