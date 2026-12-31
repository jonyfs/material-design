import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import type {AccessibilityRole, Role} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Icon} from '../core/Icon';
import {spaceKeyHandler} from './space-key.js';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {useAnnounce} from '../navigation/useAnnounce';

/**
 * Pick one or more services, with the duration and the price adding up as you go.
 *
 * The running total is the point. A client choosing cut + beard + eyebrows needs to know it is 75 minutes
 * and R$ 110 before the next screen, not after; a shop owner needs the same sum to block the chair. So the
 * footer is part of the component, announced politely when it changes.
 *
 * Prices go through `Intl.NumberFormat` with the shop's currency — never `"R$" + n` — and a service with
 * `priceFrom` reads "from R$ 40", because a starting price shown as a fixed one is how a shop ends up
 * arguing at the till. For the same reason cents are never rounded away: decimals are dropped only when
 * every price in the list is whole.
 */
export interface Service { id: string; name: string; minutes: number; price?: number; priceFrom?: boolean; description?: string;
  /** The row cannot be toggled. With `multiple`, a chosen one stays chosen; a single choice moves to the row picked instead. */
  disabled?: boolean;
  /** Why, shown under the row and spoken with it. */
  disabledReason?: string;
}
/** Overrides for the built-in copy. Functions, because word order and plurals differ between languages. */
export interface ServiceSelectLabels {
  from?: (price: string) => string;
  count?: (n: number) => string;
  maxReached?: (max: number) => string;
}
export interface ServiceSelectProps {
  services: Service[];
  selected?: string[];
  onChange?: (ids: string[]) => void;
  multiple?: boolean;
  currency?: string;
  locale?: string;
  showTotal?: boolean;
  /** Default: Intl with the currency's own decimals, dropped only when every price is whole. */
  formatPrice?: (amount: number) => string;
  formatDuration?: (minutes: number) => string;
  labels?: ServiceSelectLabels;
  /** With `multiple`, rows that are not chosen are disabled once this many listed services are chosen. Ids that
   *  `services` does not list do not count, so a filtered list can let `selected` go past `max`. */
  max?: number;
  style?: object;
}

export const formatDuration = (min: number) => (min < 60 ? min + ' min' : Math.floor(min / 60) + 'h' + (min % 60 ? ' ' + (min % 60) + 'min' : ''));

const LABELS: Required<ServiceSelectLabels> = {
  from: (price) => 'from ' + price,
  count: (n) => n + (n === 1 ? ' service' : ' services'),
  maxReached: (max) => 'Maximum of ' + max + ' reached',
};

export function ServiceSelect({services = [], selected = [], onChange, multiple = true, currency = 'BRL', locale, showTotal = true, formatPrice, formatDuration: duration = formatDuration, labels, max, style}: ServiceSelectProps) {
  const {colors, typescale, shape, state} = useTheme();
  const L: Required<ServiceSelectLabels> = {
    from: labels?.from ?? LABELS.from,
    count: labels?.count ?? LABELS.count,
    maxReached: labels?.maxReached ?? LABELS.maxReached,
  };
  const whole = services.every((s) => Number.isInteger(s.price ?? 0));
  const money = React.useMemo(() => new Intl.NumberFormat(locale, {style: 'currency', currency, ...(whole ? {minimumFractionDigits: 0, maximumFractionDigits: 0} : null)}), [locale, currency, whole]);
  const amount = formatPrice ?? ((n: number) => money.format(n));
  const priceText = (n: number, startsAt?: boolean) => (startsAt ? L.from(amount(n)) : amount(n));
  const picked = services.filter((s) => selected.includes(s.id));
  /* Only chosen services that `services` lists count, so deleted ones cannot lock every row. A filtered list can
     therefore let `selected` go past `max`. */
  const atMax = multiple && max != null && picked.length >= max;
  /* Why a row cannot be toggled: its own reason, or the limit for a row that is not chosen. */
  const blocked = (s: Service) => !!s.disabled || (atMax && !selected.includes(s.id));
  /* Spoken when a change of `selected` or `max` reaches the limit, not when `services` alone does (filtering, loading in
     pages), nor in the render that first brings the rows, which is how the list opens. A choice made while there
     are no rows (a refetch) counts when they come back, in one step or in pages. The order of `selected` is not a choice.
     With no rows the message stays only while `selected` is still long enough for the same `max`, so emptying and
     refilling says nothing new. The sentence is built each render, so it follows `labels` while it shows. */
  const hasRows = services.length > 0;
  const listed = React.useRef(hasRows);
  const wasAtMax = React.useRef(atMax);
  const choice = JSON.stringify([max, [...selected].sort()]);
  const lastChoice = React.useRef(choice);
  /* A choice was made with no rows (a refetch), and one that fills the limit still waits for the rest of them. A filtered
     list is not that: showing it all again announces nothing. */
  const unlisted = React.useRef(false);
  const pending = React.useRef(false);
  const fullMax = React.useRef(max);
  const [reached, setReached] = React.useState(false);
  React.useEffect(() => {
    const chose = choice !== lastChoice.current;
    if (!hasRows) { unlisted.current ||= chose; return; }
    lastChoice.current = choice;
    const opening = !listed.current;
    listed.current = true;
    fullMax.current = max;
    if (chose) pending.current = unlisted.current && !opening && !atMax && multiple && max != null && selected.length >= max;
    unlisted.current = false;
    if (atMax === wasAtMax.current) return;
    wasAtMax.current = atMax;
    setReached(atMax && (chose || pending.current) && !opening);
    pending.current = false;
  }, [atMax, hasRows, choice]);
  const stillFull = hasRows ? atMax : multiple && max != null && max === fullMax.current && selected.length >= max;
  const said = reached && stillFull && max != null ? L.maxReached(max) : '';
  useAnnounce(said);
  const toggle = (id: string) => {
    const s = services.find((x) => x.id === id);
    if (!s || blocked(s)) return;
    const on = selected.includes(id);
    onChange?.(multiple ? (on ? selected.filter((x) => x !== id) : [...selected, id]) : (on ? [] : [id]));
  };
  const mins = picked.reduce((a, s) => a + s.minutes, 0);
  const total = picked.reduce((a, s) => a + (s.price || 0), 0);
  const from = picked.some((s) => s.priceFrom);
  const totalText = priceText(total, from);
  return (
    <View style={style}>
      {/* Checkboxes go in a group (a list would need listitems), radios in a radiogroup. 'group' is in RN's `Role`
          union, not `AccessibilityRole`, hence the cast, as in SegmentedButton. */}
      <View accessibilityRole={(multiple ? 'group' : 'radiogroup') as Role as AccessibilityRole} style={styles.list}>
        {services.map((s) => {
          const on = selected.includes(s.id);
          const price = s.price != null ? priceText(s.price, s.priceFrom) : '';
          const off = blocked(s);
          const reason = !off ? undefined : s.disabled ? s.disabledReason : L.maxReached(max!);
          /* Disabled is the M3 tone, not a faded row (#210): content is on-surface at 38%, each node faded once, so
             the reason stays readable. */
          const fade = off ? {opacity: state.disabledContent} : null;
          const tone = (chosen: string, rest: string) => (off ? colors.onSurface : on ? chosen : rest);
          return (
            <Pressable
              key={s.id}
              disabled={off}
              onPress={() => toggle(s.id)}
              accessibilityRole={multiple ? 'checkbox' : 'radio'}
              accessibilityState={{checked: on, disabled: off}}
              {...webProps(webAria({checked: on, disabled: off || undefined}))}
              {...(off ? null : ({onKeyDown: spaceKeyHandler(() => toggle(s.id))} as object))}
              accessibilityLabel={[s.name, duration(s.minutes), price, reason].filter(Boolean).join(', ')}
              style={[styles.row, {borderRadius: shape.medium, backgroundColor: on && !off ? colors.secondaryContainer : colors.surfaceContainerLow}]}>
              {({pressed, hovered, focused}: PressState) => (<>
              {off ? null : <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={shape.medium} pressed={pressed} hovered={hovered} focused={focused} />}
              <View style={[styles.box, {borderRadius: multiple ? 4 : 12, borderColor: tone(colors.primary, colors.outline), backgroundColor: on ? (off ? colors.onSurface : colors.primary) : 'transparent'}, fade]}>
                {on ? <Icon name="check" size={16} color={off ? colors.surface : colors.onPrimary} /> : null}
              </View>
              <View style={styles.text}>
                <Text style={[typescale.titleMedium, {color: tone(colors.onSecondaryContainer, colors.onSurface)}, fade]}>{s.name}</Text>
                {s.description ? <Text style={[typescale.bodySmall, {color: tone(colors.onSecondaryContainer, colors.onSurfaceVariant)}, fade]}>{s.description}</Text> : null}
                <Text style={[typescale.bodySmall, {color: tone(colors.onSecondaryContainer, colors.onSurfaceVariant)}, fade]}>{duration(s.minutes)}</Text>
                {reason ? <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{reason}</Text> : null}
              </View>
              {price ? <Text style={[typescale.titleSmall, {color: tone(colors.onSecondaryContainer, colors.onSurface), fontVariant: ['tabular-nums']}, fade]}>{price}</Text> : null}
              </>)}
            </Pressable>
          );
        })}
      </View>
      {multiple && max != null ? <Text testID="service-select-status" accessibilityLiveRegion="polite" style={styles.srOnly}>{said}</Text> : null}
      {showTotal && picked.length ? (
        <View accessibilityLiveRegion="polite" style={[styles.total, {borderTopColor: colors.outlineVariant}]}>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>
            {L.count(picked.length) + ' · ' + duration(mins)}
          </Text>
          <Text style={[typescale.titleMedium, {color: colors.onSurface, fontVariant: ['tabular-nums']}]}>{totalText}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {gap: 8},
  row: {flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, paddingStart: 14, paddingEnd: 16, minHeight: 64},
  box: {width: 22, height: 22, borderWidth: 2, alignItems: 'center', justifyContent: 'center'},
  text: {flex: 1, minWidth: 0, gap: 2},
  srOnly: {position: 'absolute', width: 1, height: 1, opacity: 0, overflow: 'hidden'},
  total: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, marginTop: 12, paddingTop: 12},
});
