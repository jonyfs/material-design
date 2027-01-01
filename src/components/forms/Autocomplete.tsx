import React from 'react';
import {View, Text, Pressable, ScrollView, StyleSheet, Animated, Platform} from '../../rn';
import {TouchTarget, useSlop} from '../TouchTarget';
import {useTheme} from '../../theme/ThemeContext';
import {webProps, type KeyEvent} from '../../webStyle';
import {Icon} from '../core/Icon';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {TextField} from './TextField';
import {useOverlayMotion} from '../useOverlayMotion';
import {useDismissOnBack} from '../useDismissOnBack';
import {leavingProps} from './leavingList';
import {showRow} from './showRow';
import {useAnnounce} from '../navigation/useAnnounce';

/**
 * A text field that suggests as you type — the WAI-ARIA combobox pattern on top of `TextField`.
 *
 * Use it when the options are too many to scroll (cities, people, product SKUs) or when free text is a
 * legitimate answer. Below ~7 fixed options, `Select` is better: it shows every choice at once and needs
 * no typing. Below ~4, a `SegmentedButton` or radio group is better still.
 *
 * Keyboard is the contract, not a nicety. ↓/↑ move the highlight, Enter commits it, Escape closes the
 * list and keeps what was typed, Tab leaves. Focus never moves into the list — the highlight is tracked
 * with `aria-activedescendant` so typing keeps working while an option is highlighted, which is the
 * single behaviour that separates a combobox from a text field with a menu stuck under it.
 *
 * The list fades and drops from the field, and leaves the same way. While it leaves it keeps the rows it last showed and
 * is drawn only: no press, hidden from assistive technology. Android's hardware back closes a shown list before the Dialog
 * or sheet around it.
 *
 * Matching is case- and accent-insensitive ("sao" finds "São Paulo") and the matched run is drawn in the
 * label's emphasized weight, so the user can see WHY each row is there.
 */
export interface AutocompleteOption { label: string; value: string; supporting?: string; }
export interface AutocompleteProps {
  label?: string;
  value?: string;
  options?: AutocompleteOption[];
  onChangeText?: (text: string) => void;
  onSelect?: (option: AutocompleteOption) => void;
  /** Accept text that matches no option. When false, Enter with no highlight does nothing. */
  freeSolo?: boolean;
  /** Minimum characters before suggesting. 0 shows the full list on focus. */
  minChars?: number;
  maxResults?: number;
  /** Replaces the built-in filter, e.g. for a server-side search. Receives the query, returns options. */
  filter?: (query: string, options: AutocompleteOption[]) => AutocompleteOption[];
  emptyText?: string;
  /** Spoken count of suggestions. Default "1 suggestion", "2 suggestions"; pass a translation. */
  countText?: (count: number) => string;
  /** Name of the clear button. Default "Clear". */
  clearLabel?: string;
  supporting?: string;
  error?: boolean;
  errorText?: string;
  disabled?: boolean;
  variant?: 'filled' | 'outlined';
  style?: object;
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function defaultFilter(q: string, options: AutocompleteOption[]) {
  const f = fold(q.trim());
  if (!f) return options;
  /* Prefix matches first, then substring: typing "an" should put "Ana" above "Juliana". */
  const starts: AutocompleteOption[] = [], contains: AutocompleteOption[] = [];
  for (const o of options) {
    const l = fold(o.label);
    if (l.startsWith(f) || l.split(/\s+/).some((w: string) => w.startsWith(f))) starts.push(o);
    else if (l.includes(f)) contains.push(o);
  }
  return starts.concat(contains);
}

const defaultCountText = (n: number) => n + (n === 1 ? ' suggestion' : ' suggestions');

let uid = 0;

export function Autocomplete({
  label, value = '', options = [], onChangeText, onSelect, freeSolo = true, minChars = 1, maxResults = 8,
  filter = defaultFilter, emptyText = 'No matches', countText = defaultCountText, clearLabel = 'Clear', supporting, error, errorText, disabled, variant = 'outlined', style,
}: AutocompleteProps) {
  const {colors, typescale, elevation, shape} = useTheme();
  /* A 24dp clear icon in a 56dp field: 12dp above and below reach 48dp inside the field; 4dp a side keeps off the input. */
  const clearSlop = useSlop(24, 24, {x: 4, y: 12});
  const id = React.useMemo(() => 'ac' + ++uid, []);
  const [open, setOpen] = React.useState(false);
  /* The highlighted row: its place, and which option is there. */
  const [mark, setMark] = React.useState<{i: number; value: string} | null>(null);
  const hi = mark ? mark.i : -1;
  /* The active row shows the keyboard focus layer and ring only while the arrows (or typing) drive it, not when the pointer moved it. */
  const [byKey, setByKey] = React.useState(true);
  /* Memoised: hovering an option sets state, and a long option list (cities, SKUs) was refiltered on every hover (#234). */
  const results = React.useMemo(() => (value.length >= minChars ? filter(value, options).slice(0, maxResults) : []), [value, options, filter, minChars, maxResults]);
  /* On the web a disabled field is read-only, so it still takes focus and keys: it must not offer or choose anything. */
  const showList = open && !disabled && value.length >= minChars;
  const setHi = (next: number | ((h: number) => number)) => setMark((m) => {
    const i = typeof next === 'function' ? next(m ? m.i : -1) : next;
    const o = results[i];
    return o ? {i, value: o.value} : null;
  });
  /* The options can change under the same text (a server-side search): the highlight follows its option to its new place,
     or is dropped at once with it, so Enter never chooses another option and the arrows do not count from a stale place. */
  if (mark && results[mark.i]?.value !== mark.value) {
    const i = results.findIndex((o) => o.value === mark.value);
    setMark(i < 0 ? null : {i, value: mark.value});
  }

  /* No match shows a line of text, which is no listbox: the field then says it is collapsed and controls nothing. */
  const hasOptions = showList && results.length > 0;
  const {mounted, rise} = useOverlayMotion(showList, 'hint');
  useDismissOnBack(showList, () => { setOpen(false); setHi(-1); });
  /* Choosing or clearing changes the text in the render that closes the list, and with it the results: leaving, the list
     keeps what it last showed instead of losing its rows on the way out. */
  const last = React.useRef({results, query: value, hi});
  if (showList) last.current = {results, query: value, hi};
  const shown = last.current;
  /* What a screen reader hears as the list changes. iOS has no live regions: useAnnounce speaks the same text there. */
  const said = showList ? (results.length ? countText(results.length) : emptyText) : '';
  useAnnounce(said);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- clears, after the commit, the highlight that the resync above carried over to the new results; done in render, the two writes would have to be merged
  React.useEffect(() => { setHi(-1); }, [value]);
  const blurTimer = React.useRef<any>(null);
  React.useEffect(() => () => clearTimeout(blurTimer.current), []);

  const scroller = React.useRef<React.ComponentRef<typeof ScrollView>>(null);
  const active = React.useRef<React.ComponentRef<typeof View>>(null);
  /* The focus stays in the field, so the browser does not scroll the list to the highlighted option. Not for the pointer:
     the option is under it. New options under the same text move the rows too; they are compared by what is drawn, because
     `results` is a new array on every render of a caller that builds `options` inline, and that must not undo the user's
     own scrolling. New text brings new matches, the best ones first: not from where the arrows had scrolled the old ones,
     and the highlight is only cleared after that render. */
  const drawn = JSON.stringify(results.map((o) => [o.value, o.label, o.supporting]));
  const typed = React.useRef(value);
  React.useLayoutEffect(() => {
    const retyped = typed.current !== value;
    typed.current = value;
    if (!showList) return;
    if (retyped) scroller.current?.scrollTo?.({y: 0, animated: false});
    else if (byKey && hi >= 0) showRow(scroller.current, active.current);
  }, [value, showList, byKey, hi, drawn]);
  /* Where the pointer last was over the list. An option that the scrolling list brings under a pointer at rest is hovered too. */
  const pointer = React.useRef('');
  const placeOf = (e?: {screenX?: number; screenY?: number}) => `${Math.floor(e?.screenX ?? NaN)},${Math.floor(e?.screenY ?? NaN)}`;
  const hover = (i: number, e?: {screenX?: number; screenY?: number}) => {
    const at = placeOf(e);
    if (byKey && at === pointer.current) return;
    pointer.current = at;
    setByKey(false);
    setHi(i);
  };

  const input = React.useRef<{focus?: () => void} | null>(null);
  const commit = (o: AutocompleteOption) => {
    /* Web: an assistive technology can focus the option it presses, and that option is about to go. First, because focus
       opens the list, and because `onSelect` may move the focus on. */
    if (Platform.OS === 'web') input.current?.focus?.();
    onChangeText?.(o.label);
    onSelect?.(o);
    setOpen(false);
    setHi(-1); // the text may be the same as before, and then the effect on `value` does not run
  };

  const onKeyPress = (e: KeyEvent) => {
    if (disabled) return;
    const k = e.nativeEvent.key;
    if (k === 'ArrowDown') { e.preventDefault?.(); setOpen(true); setByKey(true); setHi((h) => Math.min(results.length - 1, h + 1)); }
    else if (k === 'ArrowUp') { e.preventDefault?.(); setByKey(true); setHi((h) => Math.max(-1, h - 1)); }
    else if (k === 'Escape') { setOpen(false); setHi(-1); }
    else if (k === 'Enter') {
      if (hi >= 0 && results[hi]) { e.preventDefault?.(); commit(results[hi]); }
      else if (freeSolo) setOpen(false);
    }
  };

  /* A choice and Escape close the list and leave the focus in the field, so a press there is no new focus: open it here. */
  const reopen = disabled ? undefined : () => setOpen(true);

  /* Bold the matched run. Matching runs on the folded string, but the slice is taken from the ORIGINAL
     label — `fold` preserves length for precomposed characters, so indices line up. */
  const highlight = (labelText: string) => {
    const f = fold(shown.query.trim());
    const i = f ? fold(labelText).indexOf(f) : -1;
    if (i < 0) return labelText;
    return [
      labelText.slice(0, i),
      <Text key="m" style={{fontWeight: '700'}}>{labelText.slice(i, i + f.length)}</Text>,
      labelText.slice(i + f.length),
    ];
  };

  return (
    <View style={[{alignSelf: 'stretch'}, mounted ? {zIndex: 20} : null, style]}>
      <View>
        <TextField
          variant={variant}
          label={label}
          value={value}
          supporting={supporting}
          error={error}
          errorText={errorText}
          disabled={disabled}
          onChangeText={(t) => { onChangeText?.(t); setOpen(true); setByKey(true); }}
          onFocus={() => { clearTimeout(blurTimer.current); setOpen(true); }}
          /* Deferred so a tap on an option lands before the list unmounts. */
          onBlur={() => { clearTimeout(blurTimer.current); blurTimer.current = setTimeout(() => setOpen(false), 120); }}
          trailing={value && !disabled ? (
            <Pressable
              /* The button goes with the text: hand the focus back, or it is lost. */
              onPress={() => { onChangeText?.(''); setOpen(true); input.current?.focus?.(); }}
              accessibilityRole="button"
              accessibilityLabel={clearLabel}
              hitSlop={12}
              style={styles.clear}>
              {({pressed, hovered, focused}: PressState) => (<>
                <TouchTarget slop={clearSlop} />
                <StateLayer color={colors.onSurface} radius={12} pressed={pressed} hovered={hovered} focused={focused} />
                <Icon name="close" size={20} color={colors.onSurfaceVariant} />
              </>)}
            </Pressable>
          ) : null}
          inputProps={{
            ref: input,
            onKeyPress,
            onPress: reopen, // device
            ...webProps({onClick: reopen}),
            role: 'combobox',
            'aria-autocomplete': 'list',
            'aria-expanded': hasOptions,
            'aria-controls': hasOptions ? id + '-list' : undefined,
            'aria-activedescendant': showList && hi >= 0 ? id + '-' + hi : undefined,
            autoComplete: 'off',
          }}
        />
        {mounted ? (
          /* Web: a press on the list leaves the focus in the field, as the pattern asks. Without this a press longer than the
             blur delay lost its list, and a choice left the focus on the page body. */
          <Animated.View {...webProps({
            onMouseDown: (e: {preventDefault: () => void}) => e.preventDefault(),
            onMouseMove: (e: {screenX: number; screenY: number}) => { pointer.current = placeOf(e); }, // also within one option, which is no new hover
          })} {...leavingProps(!showList)} style={[styles.menu, {backgroundColor: colors.surfaceContainer, borderRadius: shape.extraSmall}, elevation.level2, rise(-8)]}>
            {/* Device: by default a scroll view takes the first tap to dismiss the keyboard, and an option never got it.
               Web: a browser makes a scrolling list a tab stop, and the focus was lost when the list left. */}
            <ScrollView ref={scroller} keyboardShouldPersistTaps="handled" style={{maxHeight: 280}} nativeID={id + '-list'} {...webProps({tabIndex: -1})}
              {...(shown.results.length ? {accessibilityRole: 'list' as const, 'aria-label': label, ...webProps({role: 'listbox'})} : null)}>
              {shown.results.length ? shown.results.map((o, i) => {
                const on = i === shown.hi;
                return (
                  <Pressable
                    key={o.value}
                    ref={on ? active : undefined}
                    nativeID={id + '-' + i}
                    role="option"
                    aria-selected={on}
                    /* Focus stays in the input (aria-activedescendant); options must not be tab stops. */
                    tabIndex={-1}
                    onPress={showList ? () => commit(o) : undefined}
                    onHoverIn={(e?: object) => hover(i, e)}
                    style={[styles.item, on ? {backgroundColor: colors.secondaryContainer} : null]}>
                    {({pressed, hovered}: PressState) => (<>
                    <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} pressed={pressed} hovered={hovered} focused={Platform.OS === 'web' && on && byKey} />
                    <Text style={[typescale.bodyLarge, {color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{highlight(o.label)}</Text>
                    {o.supporting ? <Text style={[typescale.bodySmall, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{o.supporting}</Text> : null}
                    </>)}
                  </Pressable>
                );
              }) : (
                /* Not a live region: the one below says it. */
                <Text style={[typescale.bodyMedium, styles.empty, {color: colors.onSurfaceVariant}]}>{emptyText}</Text>
              )}
            </ScrollView>
          </Animated.View>
        ) : null}
      </View>
      {/* The result count is announced politely, because a sighted user sees the list grow and shrink
          while a screen-reader user otherwise gets no signal that typing changed anything. */}
      <Text accessibilityLiveRegion="polite" style={styles.sr}>
        {said}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  clear: {width: 24, height: 24, alignItems: 'center', justifyContent: 'center'},
  menu: {position: 'absolute', top: '100%', start: 0, end: 0, marginTop: 4, paddingVertical: 8, overflow: 'hidden', zIndex: 20},
  item: {paddingHorizontal: 16, paddingVertical: 10, minHeight: 48, justifyContent: 'center'},
  empty: {paddingHorizontal: 16, paddingVertical: 12},
  sr: {position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0},
});
