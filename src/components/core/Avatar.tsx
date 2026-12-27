import React from 'react';
import {View, Text, Image, StyleSheet, Platform} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from './Icon';
import {MaterialShape, MATERIAL_SHAPES, shapePoints, type ShapeName} from '../expressive/MaterialShape';
import {initialsFor, avatarName, peopleLabel, moreLabel, avatarRoles, avatarFit, type AvatarColor} from './core-text.js';

/**
 * A person or account, as an image, initials or an icon — in that order of preference.
 *
 * Nine templates improvised this with `MaterialShape` plus two letters, and each one picked its own
 * container role, size and font. That is the signature of a missing component: the same job done nine
 * slightly different ways, none of them with a name a screen reader could announce.
 *
 * Colour is DERIVED from the name by default. A hash of the name picks one of the three
 * container roles, so the same person is the same colour on every screen and in every theme, and two
 * neighbours in a list are unlikely to collide. All three pairs are M3 container/on-container roles,
 * which is what keeps the initials at AA in every palette and both modes without a contrast check per
 * avatar. `color` replaces the derived pair, for a brand mark that must match its theme; it takes a
 * role name, never a value, so the text colour is still the role's own on-colour.
 *
 * An image that fails to load falls back to initials rather than to a broken-image box: `onError`
 * flips local state, so a dead URL costs the photo and never the identity.
 */
export interface AvatarProps {
  /** Used for the initials, the derived colour and the accessible name. */
  name?: string | undefined;
  src?: string | undefined;
  /** Material Symbols name, shown when there is no image and no name (an anonymous or system account). */
  icon?: string;
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  /** `circle`, `rounded`, or a `MaterialShape` name. A photo takes a named shape on the web only; on a device it is a circle. */
  shape?: 'circle' | 'rounded' | ShapeName;
  /** A theme colour role for the face, with its on-colour for the initials or icon. Omitted, it is derived from `name`. */
  color?: AvatarColor;
  /** A presence dot pinned to the trailing bottom corner. */
  status?: 'online' | 'away' | 'busy' | 'offline';
  /** The spoken word for `status`, for a translated app ("ocupada"). Without it the status key is read. */
  statusLabel?: string;
  /** The whole accessible name, replacing "name, status" (and the "Account" fallback). */
  accessibilityLabel?: string;
  style?: object;
}

const SIZES = {xs: 24, s: 32, m: 40, l: 56, xl: 72};
const FONT = {xs: 10, s: 13, m: 16, l: 22, xl: 28};
type ColorRole = keyof ReturnType<typeof useTheme>['colors'];
const ROLES: [ColorRole, ColorRole][] = [
  ['primaryContainer', 'onPrimaryContainer'],
  ['secondaryContainer', 'onSecondaryContainer'],
  ['tertiaryContainer', 'onTertiaryContainer'],
];

const ROLES_FALLBACK: [ColorRole, ColorRole] = ['primaryContainer', 'onPrimaryContainer'];

export {initialsFor};

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({name = '', src, icon = 'person', size = 'm', shape = 'circle', color, status, statusLabel, accessibilityLabel, style}: AvatarProps) {
  const {colors} = useTheme();
  /* The URL that failed, not a boolean: a new `src` is tried on its very first render. A boolean reset in an
     effect drew the old initials for one frame before the new image could load. */
  const [failedSrc, setFailedSrc] = React.useState<string | undefined>(undefined);
  const failed = src != null && failedSrc === src;
  const d = SIZES[size];
  const [bg, fg] = avatarRoles(color) ?? ROLES[hash(name) % ROLES.length] ?? ROLES_FALLBACK;
  const radius = shape === 'rounded' ? Math.round(d * 0.28) : d / 2;
  /* A MaterialShape name other than `circle`, which stays a plain rounded View. */
  const named = shape !== 'circle' && Object.hasOwn(MATERIAL_SHAPES, shape) ? shape : undefined;
  const letters = initialsFor(name);
  const dot = Math.max(8, Math.round(d * 0.28));
  const STATUS = {online: colors.tertiary, away: colors.secondary, busy: colors.error, offline: colors.outline};

  let body;
  const photo = !!src && !failed;
  /* Narrow shapes (a triangle, a burst) cannot hold the text at full size: it shrinks to stay on the fill. */
  const fit = React.useMemo(() => {
    return named ? avatarFit(shapePoints(named), letters, (2 * FONT[size]) / SIZES[size]) : 1;
  }, [named, size, letters]);
  if (src && !failed) {
    body = <Image source={{uri: src}} onError={() => setFailedSrc(src)} style={{width: d, height: d}} accessibilityIgnoresInvertColors />;
  } else if (letters) {
    /* In a named shape the text size is fitted to the outline, so the system text size must not enlarge it past it. */
    body = <Text allowFontScaling={!named} style={{fontSize: FONT[size] * fit, lineHeight: d, fontWeight: '500', color: colors[fg]}}>{letters}</Text>;
  } else {
    body = <Icon name={icon} size={Math.round(d * 0.6 * fit)} color={colors[fg]} />;
  }

  let face = <View style={[styles.face, {width: d, height: d, borderRadius: radius, backgroundColor: colors[bg]}]}>{body}</View>;
  if (named && !photo) {
    /* The shape is drawn behind the content, not clipping it, so this works on a device too. */
    face = (
      <View style={[styles.face, {width: d, height: d}]}>
        <MaterialShape name={named} size={d} color={colors[bg]} style={styles.shape} />
        {body}
      </View>
    );
  } else if (named && Platform.OS === 'web') {
    face = <MaterialShape name={named} size={d} color={colors[bg]}>{body}</MaterialShape>;
  }

  return (
    <View
      /* `accessible`: on iOS a labelled View is not an accessibility element unless it says so. */
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel || avatarName(name, status, {statusLabel})}
      style={[{width: d, height: d}, style]}>
      {face}
      {status ? (
        <View
          style={[styles.dot, {
            width: dot, height: dot, borderRadius: dot / 2, backgroundColor: STATUS[status],
            borderColor: colors.surface, borderWidth: Math.max(2, Math.round(dot / 5)),
          }]}
        />
      ) : null}
    </View>
  );
}

export interface AvatarGroupProps {
  /** `id` keys the avatar, so a reordered list keeps each image's load state; without it the key is name and position. */
  people: {id?: string; name?: string; src?: string}[];
  /** Avatars shown before the rest collapse into a "+N". */
  max?: number;
  size?: AvatarProps['size'];
  /** The group's accessible name, replacing "N people". */
  accessibilityLabel?: string;
  /** Spoken name of the "+N" overflow, replacing "and N more". */
  overflowLabel?: (rest: number) => string;
  style?: object;
}

/** Overlapping stack with an overflow count. The overflow is announced as "and N more", because "+3" read
 *  aloud is "plus three", which names a number and not people. */
export function AvatarGroup({people = [], max = 4, size = 's', accessibilityLabel, overflowLabel = moreLabel, style}: AvatarGroupProps) {
  const {colors} = useTheme();
  const d = SIZES[size];
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  const ring = {borderWidth: 2, borderColor: colors.surface, borderRadius: d / 2 + 2};
  return (
    <View
      accessibilityRole="list"
      accessibilityLabel={accessibilityLabel || peopleLabel(people.length)}
      style={[styles.group, style]}>
      {shown.map((p, i) => (
        <View key={p.id ?? (p.name || '') + i} role="listitem" style={[ring, i ? {marginStart: -Math.round(d * 0.28)} : null]}>
          <Avatar name={p.name} src={p.src} size={size} />
        </View>
      ))}
      {rest > 0 ? (
        <View
          role="listitem"
          accessible
          accessibilityLabel={overflowLabel(rest)}
          style={[ring, styles.face, {marginStart: -Math.round(d * 0.28), minWidth: d + 4, height: d + 4, paddingHorizontal: 4, backgroundColor: colors.surfaceContainerHighest}]}>
          <Text style={{fontSize: FONT[size] - 1, fontWeight: '500', color: colors.onSurfaceVariant}}>+{rest}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  face: {alignItems: 'center', justifyContent: 'center', overflow: 'hidden'},
  shape: {position: 'absolute', top: 0, start: 0},
  /* `end`, not `right`: the presence dot sits at the TRAILING corner, which is the left one in RTL. */
  dot: {position: 'absolute', bottom: 0, end: 0},
  group: {flexDirection: 'row', alignItems: 'center'},
});
