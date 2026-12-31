export type TypeVariant =
  | 'displayLarge' | 'displayMedium' | 'displaySmall' | 'headlineLarge' | 'headlineMedium' | 'headlineSmall'
  | 'titleLarge' | 'titleMedium' | 'titleSmall' | 'bodyLarge' | 'bodyMedium' | 'bodySmall' | 'labelLarge'
  | 'labelMedium' | 'labelSmall' | 'displayLargeEmphasized' | 'displayMediumEmphasized'
  | 'displaySmallEmphasized' | 'headlineLargeEmphasized' | 'headlineMediumEmphasized'
  | 'headlineSmallEmphasized' | 'titleLargeEmphasized' | 'titleMediumEmphasized' | 'titleSmallEmphasized'
  | 'bodyLargeEmphasized' | 'bodyMediumEmphasized' | 'bodySmallEmphasized' | 'labelLargeEmphasized'
  | 'labelMediumEmphasized' | 'labelSmallEmphasized';
export type TypeColorRole =
  | 'primary' | 'onPrimary' | 'primaryContainer' | 'onPrimaryContainer' | 'primaryFixed' | 'primaryFixedDim'
  | 'onPrimaryFixed' | 'onPrimaryFixedVariant' | 'inversePrimary' | 'secondary' | 'onSecondary'
  | 'secondaryContainer' | 'onSecondaryContainer' | 'secondaryFixed' | 'secondaryFixedDim'
  | 'onSecondaryFixed' | 'onSecondaryFixedVariant' | 'tertiary' | 'onTertiary' | 'tertiaryContainer'
  | 'onTertiaryContainer' | 'tertiaryFixed' | 'tertiaryFixedDim' | 'onTertiaryFixed'
  | 'onTertiaryFixedVariant' | 'error' | 'onError' | 'errorContainer' | 'onErrorContainer' | 'background'
  | 'onBackground' | 'surface' | 'onSurface' | 'surfaceVariant' | 'onSurfaceVariant' | 'surfaceBright'
  | 'surfaceDim' | 'surfaceContainerLowest' | 'surfaceContainerLow' | 'surfaceContainer'
  | 'surfaceContainerHigh' | 'surfaceContainerHighest' | 'surfaceTint' | 'inverseSurface' | 'inverseOnSurface'
  | 'outline' | 'outlineVariant' | 'shadow' | 'scrim' | 'success' | 'onSuccess' | 'successContainer'
  | 'onSuccessContainer' | 'warning' | 'onWarning' | 'warningContainer' | 'onWarningContainer' | 'info'
  | 'onInfo' | 'infoContainer' | 'onInfoContainer';
export type TypeProps = import('react-native').TextProps & {
  /** The typescale role that sets size, line height, weight and tracking. Default 'bodyLarge', or the outer role inside another `Type`. */
  variant?: TypeVariant;
  /** The scheme color role of the text. Default 'onSurface', or the outer color inside another `Type`. A color outside the scheme goes in `style`. */
  color?: TypeColorRole;
  /** Makes the text a heading. The web keeps the level; a device announces a heading without one. Wins over `role` and `accessibilityRole`. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  ref?: import('react').Ref<any>;
};

/** Text in a typescale role and a scheme color. Other React Native `Text` props pass through. */
export declare function Type(props: TypeProps): import('react').JSX.Element;
