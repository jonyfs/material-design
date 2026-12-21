import React from 'react';
import {View, Text, ScrollView} from '../../../../../rn';
import {countLabel} from '../../../../_shared';
import {useTheme} from '../../../../../theme/ThemeContext';
import {useSuite} from '../../../features/suite/suite';
import {dayOf, money} from '../../../features/ui/fmt';
import {Block, Tap, Tonal} from '../../../features/ui/ui';
import ownerModel, {type OwnerSegment} from '../ownerModel';

/** What each segment means, in plain words (a segment is a query, so the rule is shown). */
/** The day counts and spend tiers are the engine segment policy (not repeated here); this says what each means. */
const RULE: Record<OwnerSegment, string> = {
  new: 'Joined recently, inside the new-client window of the segment policy.',
  loyal: 'Repeat clients with a regular rhythm of done visits.',
  at_risk: 'Used to visit regularly and the gap since the last visit has grown.',
  lost: 'No done visit for long enough that the policy counts them as lost.',
  high_value: 'Lifetime spend at or above the policy threshold.',
};
const LABEL: Record<OwnerSegment, string> = {new: 'New', loyal: 'Loyal', at_risk: 'At risk', lost: 'Lost', high_value: 'High value'};

/** Clients (CRM): one segment at a time, each with its count and rule. The list is the engine segment. */
export function Crm() {
  const {colors, typescale, shape} = useTheme();
  const s = useSuite();
  const [seg, setSeg] = React.useState<OwnerSegment>('loyal');
  const counts = React.useMemo(() => (s.viewState === 'empty' ? null : ownerModel.segmentCounts(s.ds, s.nowMs)), [s.ds, s.nowMs, s.viewState]);
  const rows = React.useMemo(() => (counts ? ownerModel.segmentRows(s.ds, seg, s.nowMs) : []), [s.ds, s.nowMs, seg, counts]);
  if (!counts) {
    return (
      <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
        <Tonal style={{gap: 8}}>
          <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>No clients yet</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Clients appear after their first booking.</Text>
        </Tonal>
      </ScrollView>
    );
  }
  return (
    <ScrollView contentContainerStyle={{padding: 16, gap: 16, width: '100%', maxWidth: 1120, alignSelf: 'center'}}>
      <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onSurface}]}>Clients</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Segment" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
        {ownerModel.SEGMENTS.map((k) => (
          <Tap key={k} role="radio" checked={seg === k} label={`${LABEL[k]}, ${countLabel(counts[k], 'client')}`} onPress={() => setSeg(k)} radius={shape.full}
            style={{minHeight: 48, paddingHorizontal: 16, justifyContent: 'center', backgroundColor: seg === k ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
            <Text style={[typescale.labelLarge, {color: seg === k ? colors.onSecondaryContainer : colors.onSurface}]}>{`${LABEL[k]} (${counts[k]})`}</Text>
          </Tap>
        ))}
      </View>
      <Block title={LABEL[seg]}>
        <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Rule: ${RULE[seg]}`}</Text>
        {rows.length === 0 ? <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>No clients in this segment.</Text> : null}
        {rows.map((r) => (
          <Tonal key={r.id} level="surfaceContainer" style={{gap: 2}}>
            <Text style={[typescale.titleSmall, {color: colors.onSurface}]}>{r.name}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${countLabel(r.visits, 'done visit')}, lifetime ${money(r.lifetimeCents, s.currency)}${r.lastMs ? `, last ${dayOf(r.lastMs, s.tz)}` : ''}`}</Text>
          </Tonal>
        ))}
      </Block>
    </ScrollView>
  );
}
