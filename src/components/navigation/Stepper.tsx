import React from 'react';
import {View, Text, Pressable, StyleSheet} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {StateLayer} from '../StateLayer';
import type {PressState} from '../pressState';
import {Icon} from '../core/Icon';

/**
 * Progress through a fixed sequence of steps — a checkout, an onboarding, a multi-page form.
 *
 * M3 has no stepper, so this follows the closest M3 vocabulary: numbered circles in the primary role for
 * the current and completed steps, `outline` for upcoming ones, and the error role for a step that failed
 * validation. A completed step swaps its number for a check, because "3" next to a finished step reads as
 * "three things left" rather than "the third, done".
 *
 * Steps are pressable only when `onStepPress` is given AND the step is reachable — completed steps, plus
 * the current one. Jumping forward past an unfinished step is a validation bypass, so upcoming steps
 * render as plain text whatever the caller passes.
 *
 * `horizontal` suits 3–5 short labels on a wide screen; `vertical` suits anything longer, and every
 * compact window, because horizontal labels truncate long before the circles run out of room.
 */
export interface Step { label: string; supporting?: string; error?: boolean; }
export type StepState = 'error' | 'completed' | 'current' | 'not started';
export interface StepperProps {
  /** Accessible name of the whole list. Defaults to `Step 2 of 5`. */
  summaryLabel?: (active: number, total: number) => string;
  /** Accessible name of one step. Defaults to `Step 2, Label, Supporting, current`. */
  stepLabel?: (info: {index: number; total: number; label: string; supporting?: string; state: StepState}) => string;
  steps: Step[];
  /** Index of the current step. Steps before it are complete. */
  active: number;
  orientation?: 'horizontal' | 'vertical';
  onStepPress?: (index: number) => void;
  style?: object;
}

export function Stepper({steps = [], active = 0, orientation = 'horizontal', onStepPress, summaryLabel, stepLabel, style}: StepperProps) {
  const {colors, typescale} = useTheme();
  const vertical = orientation === 'vertical';
  return (
    <View
      accessibilityRole="list"
      accessibilityLabel={summaryLabel ? summaryLabel(active, steps.length) : 'Step ' + (active + 1) + ' of ' + steps.length}
      style={[vertical ? styles.col : styles.row, style]}>
      {steps.map((s, i) => {
        const done = i < active, current = i === active, err = !!s.error;
        const reachable = !!onStepPress && i <= active;
        const fill = err ? colors.error : done || current ? colors.primary : 'transparent';
        const ink = err ? colors.onError : done || current ? colors.onPrimary : colors.onSurfaceVariant;
        const state = err ? 'error' : done ? 'completed' : current ? 'current' : 'not started';
        const node = (
          <View style={vertical ? styles.vItem : styles.hItem}>
            <View style={[styles.dot, {backgroundColor: fill, borderColor: err ? colors.error : done || current ? colors.primary : colors.outline}]}>
              {err ? <Icon name="priority_high" size={16} color={ink} />
                : done ? <Icon name="check" size={16} color={ink} />
                : <Text style={[typescale.labelMedium, {color: ink}]}>{i + 1}</Text>}
            </View>
            <View style={vertical ? styles.vText : styles.hText}>
              <Text style={[current ? typescale.titleSmall : typescale.bodyMedium, !vertical && {textAlign: 'center'}, {color: err ? colors.error : current ? colors.onSurface : colors.onSurfaceVariant}]}>{s.label}</Text>
              {s.supporting ? <Text style={[typescale.bodySmall, !vertical && {textAlign: 'center'}, {color: err ? colors.error : colors.onSurfaceVariant}]}>{s.supporting}</Text> : null}
            </View>
          </View>
        );
        return (
          <React.Fragment key={i}>
            {i > 0 ? (
              <View style={[vertical ? styles.vLine : styles.hLine, {backgroundColor: i <= active ? colors.primary : colors.outlineVariant}]} />
            ) : null}
            <View
              style={styles.cell}
              accessibilityRole="listitem"
              aria-current={current ? 'step' : undefined}
              accessibilityLabel={stepLabel ? stepLabel({index: i, total: steps.length, label: s.label, ...(s.supporting !== undefined ? {supporting: s.supporting} : {}), state}) : 'Step ' + (i + 1) + ', ' + s.label + (s.supporting ? ', ' + s.supporting : '') + ', ' + state}>
              {reachable ? (
                <Pressable onPress={() => onStepPress(i)} accessibilityRole="button" style={styles.press}>
                  {({pressed, hovered, focused}: PressState) => (<>
                  <StateLayer color={colors.onSurface} radius={8} pressed={pressed} hovered={hovered} focused={focused} />
                  {node}
                  </>)}
                </Pressable>
              ) : node}
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'flex-start', maxWidth: '100%'},
  cell: {flexShrink: 1, minWidth: 0},
  col: {flexDirection: 'column'},
  hItem: {alignItems: 'center', gap: 8, maxWidth: 140, minWidth: 0},
  vItem: {flexDirection: 'row', alignItems: 'flex-start', gap: 12},
  hText: {alignItems: 'center', minWidth: 0},
  vText: {flex: 1, minWidth: 0, paddingTop: 2, gap: 2},
  dot: {width: 24, height: 24, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center'},
  /* The horizontal connector sits at the dot's vertical centre (12dp) and grows to fill the space
     between items, so the line length adapts to the label widths instead of being a fixed gap. */
  hLine: {flex: 1, height: 1, marginTop: 12, marginHorizontal: 8, minWidth: 16},
  vLine: {width: 1, minHeight: 20, marginStart: 11.5, marginVertical: 4},
  press: {borderRadius: 8, minHeight: 48, minWidth: 48, justifyContent: 'center'},
});
