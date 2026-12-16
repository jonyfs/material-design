import React from 'react';
import {webProps} from '../../webStyle';
import {webAria} from '../webAria';
import {View, Text, Pressable, StyleSheet, Platform} from '../../rn';
import {useTheme} from '../../theme/ThemeProvider';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';

/**
 * Segmented list (M3 Expressive) — rows as separate cards rather than one continuous surface, with
 * the group's outer corners large and inner corners small. That corner logic is computed per index
 * here, because RN has no positional child selectors. A selected row takes the secondary container
 * and a larger radius.
 *
 * Also exports StaticListItem: a row that is content, not a control — no state layer, no pointer
 * affordance. Expressive added these because the interactive-only list item made every row look
 * tappable.
 */
export interface SegItem { headline: string; supporting?: string; leading?: React.ReactNode; trailing?: React.ReactNode; }
export interface SegmentedListProps {
  items?: SegItem[];
  selectedIndex?: number;
  onSelect?: (index: number) => void;
  style?: object;
}

const styles = StyleSheet.create({
  list: {gap: 2, alignSelf: 'stretch'},
  item: {flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 56, paddingHorizontal: 20, paddingVertical: 12},
  text: {flex: 1, minWidth: 0},
});

export function SegmentedList({items = [], selectedIndex, onSelect, style}: SegmentedListProps) {
  const {colors, shape, typescale} = useTheme();
  const interactive = !!onSelect;

  return (
    <View style={[styles.list, style]} accessibilityRole={interactive ? 'group' : 'list'}>
      {items.map((it, i) => {
        const on = i === selectedIndex;
        const first = i === 0, last = i === items.length - 1;
        const corners = {
          borderTopLeftRadius: first ? shape.extraLarge : shape.extraSmall,
          borderTopRightRadius: first ? shape.extraLarge : shape.extraSmall,
          borderBottomLeftRadius: last ? shape.extraLarge : shape.extraSmall,
          borderBottomRightRadius: last ? shape.extraLarge : shape.extraSmall,
        };
        const body = (
          <>
            {it.leading}
            <View style={styles.text}>
              <Text style={[typescale.bodyLarge, {color: on ? colors.onSecondaryContainer : colors.onSurface}]}>{it.headline}</Text>
              {it.supporting ? <Text style={[typescale.bodyMedium, {color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{it.supporting}</Text> : null}
            </View>
            {it.trailing}
          </>
        );
        const rowStyle = [
          styles.item, corners, it.supporting ? {minHeight: 72} : null,
          {backgroundColor: on ? colors.secondaryContainer : colors.surfaceContainer},
        ];
        return interactive
          ? (
            <Pressable key={i} onPress={() => onSelect(i)} accessibilityRole="button" accessibilityState={Platform.OS === 'web' ? undefined : {selected: on}} {...webProps(webAria({pressed: on}))} style={rowStyle}>
              {({pressed, hovered, focused}: PressState) => (<>
                {/* The layer takes the row's own corners, which differ per row, so each is passed through. */}
                <StateLayer color={on ? colors.onSecondaryContainer : colors.onSurface} radius={corners.borderTopLeftRadius} pressed={pressed} hovered={hovered} focused={focused} style={corners} />
                {body}
              </>)}
            </Pressable>
          )
          : <View key={i} accessibilityRole="listitem" style={rowStyle}>{body}</View>;
      })}
    </View>
  );
}

export function StaticListItem({leading, headline, supporting, trailing, style}: {leading?: React.ReactNode; headline?: string; supporting?: string; trailing?: React.ReactNode; style?: object}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={[{flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: supporting ? 72 : 56, paddingHorizontal: 16, paddingVertical: 12}, style]}>
      {leading}
      <View style={{flex: 1, minWidth: 0}}>
        <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>{headline}</Text>
        {supporting ? <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{supporting}</Text> : null}
      </View>
      {trailing}
    </View>
  );
}
