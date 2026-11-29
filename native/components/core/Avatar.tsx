import React from 'react';
import {View, Text, Image, StyleSheet} from '../../rn.jsx';
import {useTheme} from '../../theme/ThemeContext.jsx';
import {Icon} from './Icon.tsx';

/**
 * A person or account, as an image, initials or an icon — in that order of preference.
 *
 * Nine templates improvised this with `MaterialShape` plus two letters, and each one picked its own
 * container role, size and font. That is the signature of a missing component: the same job done nine
 * slightly different ways, none of them with a name a screen reader could announce.
 *
 * Colour is DERIVED from the name, not chosen per call. A hash of the name picks one of the three
 * container roles, so the same person is the same colour on every screen and in every theme, and two
 * neighbours in a list are unlikely to collide. All three pairs are M3 container/on-container roles,
 * which is what keeps the initials at AA in every palette and both modes without a contrast check per
 * avatar.
 *
 * An image that fails to load falls back to initials rather than to a broken-image box: `onError`
 * flips local state, so a dead URL costs the photo and never the identity.
 */
export interface AvatarProps {
  /** Used for the initials, the derived colour and the accessible name. */
  name?: string;
  src?: string;
  /** Material Symbols name, shown when there is no image and no name (an anonymous or system account). */
  icon?: string;
  size?: 'xs' | 's' | 'm' | 'l' | 'xl';
  shape?: 'circle' | 'rounded';
  /** A presence dot pinned to the trailing bottom corner. */
  status?: 'online' | 'away' | 'busy' | 'offline';
  style?: object;
}

const SIZES = {xs: 24, s: 32, m: 40, l: 56, xl: 72};
const FONT = {xs: 10, s: 13, m: 16, l: 22, xl: 28};
const ROLES = [
  ['primaryContainer', 'onPrimaryContainer'],
  ['secondaryContainer', 'onSecondaryContainer'],
  ['tertiaryContainer', 'onTertiaryContainer'],
];

/** Two letters: first and last word. A single word gives one letter rather than two from the same word,
 *  which reads as an abbreviation of something else ("Ma" for Marina). */
export function initialsFor(name = '') {
  const w = name.trim().split(/\s+/).filter(Boolean);
  if (!w.length) return '';
  const pick = (s) => Array.from(s)[0] || '';
  return (w.length === 1 ? pick(w[0]) : pick(w[0]) + pick(w[w.length - 1])).toUpperCase();
}

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function Avatar({name = '', src, icon = 'person', size = 'm', shape = 'circle', status, style}: AvatarProps) {
  const {colors} = useTheme();
  const [failed, setFailed] = React.useState(false);
  React.useEffect(() => setFailed(false), [src]);
  const d = SIZES[size];
  const [bg, fg] = ROLES[hash(name) % ROLES.length];
  const radius = shape === 'circle' ? d / 2 : Math.round(d * 0.28);
  const letters = initialsFor(name);
  const dot = Math.max(8, Math.round(d * 0.28));
  const STATUS = {online: colors.tertiary, away: colors.secondary, busy: colors.error, offline: colors.outline};

  let body;
  if (src && !failed) {
    body = <Image source={{uri: src}} onError={() => setFailed(true)} style={{width: d, height: d}} accessibilityIgnoresInvertColors />;
  } else if (letters) {
    body = <Text style={{fontSize: FONT[size], lineHeight: d, fontWeight: '500', color: colors[fg]}}>{letters}</Text>;
  } else {
    body = <Icon name={icon} size={Math.round(d * 0.6)} color={colors[fg]} />;
  }

  return (
    <View
      accessibilityRole="image"
      accessibilityLabel={(name || 'Account') + (status ? ', ' + status : '')}
      style={[{width: d, height: d}, style]}>
      <View style={[styles.face, {width: d, height: d, borderRadius: radius, backgroundColor: colors[bg]}]}>{body}</View>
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
  people: {name?: string; src?: string}[];
  /** Avatars shown before the rest collapse into a "+N". */
  max?: number;
  size?: AvatarProps['size'];
  style?: object;
}

/** Overlapping stack with an overflow count. The overflow is announced as "and N more", because "+3" read
 *  aloud is "plus three", which names a number and not people. */
export function AvatarGroup({people = [], max = 4, size = 's', style}: AvatarGroupProps) {
  const {colors} = useTheme();
  const d = SIZES[size];
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  const ring = {borderWidth: 2, borderColor: colors.surface, borderRadius: d / 2 + 2};
  return (
    <View
      accessibilityRole="list"
      accessibilityLabel={people.length + (people.length === 1 ? ' person' : ' people')}
      style={[styles.group, style]}>
      {shown.map((p, i) => (
        <View key={(p.name || '') + i} style={[ring, i ? {marginStart: -Math.round(d * 0.28)} : null]}>
          <Avatar name={p.name} src={p.src} size={size} />
        </View>
      ))}
      {rest > 0 ? (
        <View
          accessibilityLabel={'and ' + rest + ' more'}
          style={[ring, styles.face, {marginStart: -Math.round(d * 0.28), width: d + 4, height: d + 4, backgroundColor: colors.surfaceContainerHighest}]}>
          <Text style={{fontSize: FONT[size] - 1, fontWeight: '500', color: colors.onSurfaceVariant}}>+{rest}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  face: {alignItems: 'center', justifyContent: 'center', overflow: 'hidden'},
  /* `end`, not `right`: the presence dot sits at the TRAILING corner, which is the left one in RTL. */
  dot: {position: 'absolute', bottom: 0, end: 0},
  group: {flexDirection: 'row', alignItems: 'center'},
});
