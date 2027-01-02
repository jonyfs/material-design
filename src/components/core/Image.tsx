import React from 'react';
import {View, Image as RNImage, StyleSheet, type ViewStyle} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {isDev} from '../../isDev.js';
import {Skeleton} from '../collections/Skeleton';
import {Icon} from './Icon';
import {imageSource, imageA11y, imageUnnamed} from './imageCore.js';

/**
 * A photo, logo or QR code in a theme shape, at a fixed aspect ratio.
 *
 * The box keeps its size and its accessible name while the picture loads, once it has loaded and when it fails: a
 * skeleton covers it during the load, and a broken image mark (or `fallback`) takes its place after an error or when
 * there is no `src`. It is as wide as its parent unless `style` says otherwise, and `aspectRatio` gives the height.
 *
 * Every image is either named (`accessibilityLabel`) or marked `decorative`; the types ask for one of the two.
 */
interface ImageBaseProps {
  /** A URL or data URI, or a bundled asset from `require()` (a number, or on the web an object with a `uri`). */
  src?: string | number | {uri: string; width?: number; height?: number} | undefined;
  /** A corner of the theme's shape scale. `full` on a square is a circle. */
  shape?: keyof ReturnType<typeof useTheme>['shape'];
  /** Width divided by height. */
  aspectRatio?: number;
  /** `cover` fills the box and crops; `contain` shows all of it, for a logo or a QR code. */
  resizeMode?: 'cover' | 'contain';
  /** Replaces the broken image mark. It is part of the image, so keep it free of controls. */
  fallback?: React.ReactNode;
  onLoad?: (() => void) | undefined;
  onError?: (() => void) | undefined;
  style?: ViewStyle;
}

export type ImageProps = ImageBaseProps & (
  | {
    /** What the picture shows, for a screen reader. */
    accessibilityLabel: string;
    decorative?: false | undefined;
  }
  | {
    /** Says nothing the text around it does not, so it is hidden from assistive tech. */
    decorative: true;
    accessibilityLabel?: string | undefined;
  }
);

export function Image({src, shape = 'medium', aspectRatio = 1, resizeMode = 'cover', fallback, onLoad, onError, accessibilityLabel, decorative, style}: ImageProps) {
  const theme = useTheme();
  const source = imageSource(src);
  const warned = React.useRef(false);
  const unnamed = imageUnnamed(accessibilityLabel, decorative);
  React.useEffect(() => {
    if (warned.current || !unnamed || !isDev()) return;
    warned.current = true;
    console.warn('Image: pass accessibilityLabel, or decorative if the picture says nothing the text around it does not.');
  }, [unnamed]);
  return (
    <View
      {...imageA11y(accessibilityLabel, decorative)}
      style={[styles.box, {aspectRatio, borderRadius: theme.shape[shape]}, style]}>
      {/* Keyed by the source: a new `src` starts loading in its first render, and the old one can no longer report. */}
      <Picture key={typeof source === 'object' ? source?.uri : source} source={source} resizeMode={resizeMode} fallback={fallback} onLoad={onLoad} onError={onError} />
    </View>
  );
}

function Picture({source, resizeMode, fallback, onLoad, onError}: Pick<ImageProps, 'fallback' | 'onLoad' | 'onError'> & {source: ReturnType<typeof imageSource>; resizeMode: 'cover' | 'contain'}) {
  const {colors} = useTheme();
  const [status, setStatus] = React.useState<'loading' | 'loaded' | 'error'>('loading');

  if (source === null || status === 'error') {
    return (
      <View testID="image-fallback" style={[StyleSheet.absoluteFill, styles.center, {backgroundColor: colors.surfaceContainerHighest}]}>
        {fallback ?? <Icon name="broken_image" size={24} color={colors.onSurfaceVariant} />}
      </View>
    );
  }
  return (
    <>
      <RNImage
        source={source}
        resizeMode={resizeMode}
        onLoad={() => { setStatus('loaded'); onLoad?.(); }}
        onError={() => { setStatus('error'); onError?.(); }}
        style={styles.picture}
        accessibilityIgnoresInvertColors
      />
      {/* On top, and gone once loaded, so a transparent logo or QR code shows nothing behind it. */}
      {status === 'loading' ? (
        <View testID="image-placeholder" style={StyleSheet.absoluteFill}>
          <Skeleton variant="rect" style={styles.skeleton} />
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  box: {width: '100%', overflow: 'hidden'},
  center: {alignItems: 'center', justifyContent: 'center'},
  /* Sized as well as placed: a remote image has no size of its own on a device. */
  picture: {position: 'absolute', top: 0, start: 0, width: '100%', height: '100%'},
  /* `aspectRatio` clears the Skeleton's own 16:9, which on a device would win over the height and leave a wide box part covered. */
  skeleton: {height: '100%', aspectRatio: undefined, borderRadius: 0},
});
