import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Banner} from '../../../components/collections/Banner';
import {Accordion} from '../../../components/collections/Accordion';
import {Timeline} from '../../../components/collections/Timeline';
import {LoadingIndicator} from '../../../components/expressive/LoadingIndicator';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Switch} from '../../../components/forms/Switch';
import {ChamferPanel} from '../../../components/futurist/ChamferPanel';
import {ScreenScroll, SectionTitle, useAppState} from '../../_shared';
import {L, type S} from '../data';
import {Panel} from '../ui';

const MODES = {off: 'Disarmed', home: 'Home', away: 'Away'} as const;

export function Security() {
  const {colors, typescale} = useTheme();
  const [s, set] = useAppState<S>();
  const choose = (mode: S['arm']) => {
    if (mode === s.arm || s.arming) return;
    set({arming: true});
    const ev = L.allocId(s.eventSeq, 'ev');
    setTimeout(() => set({arm: mode, arming: false, eventSeq: ev.seq, events: [{id: ev.id, title: `System set to ${MODES[mode].toLowerCase()}`, time: 'Today, now', status: 'done' as const}, ...s.events].slice(0, 6)}), 700);
  };
  return (
    <ScreenScroll maxWidth={720}>
      {s.windowOpen ? <Banner tone="error" title="Back window is open" actions={[{label: 'Mark as closed', onPress: () => set({windowOpen: false})}]}>It was opened last night and has not been closed since.</Banner> : null}
      <ChamferPanel size="md" edge style={{padding: 16, gap: 12}}>
        <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>Security mode</Text>
        <SegmentedButton accessibilityLabel="Security mode" disabled={s.arming} segments={[{key: 'off', label: 'Disarmed'}, {key: 'home', label: 'Home'}, {key: 'away', label: 'Away'}]} selected={[s.arm]} onChange={(k) => k[0] && choose(k[0] as S['arm'])} />
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48}}>
          {s.arming ? <LoadingIndicator size={32} /> : null}
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{s.arming ? 'Contacting sensors' : `Mode: ${MODES[s.arm]}`}</Text>
        </View>
      </ChamferPanel>
      <Panel title="Front door lock" summary={s.devices.door.locked ? 'Locked' : 'Unlocked'} action={<Switch value={s.devices.door.locked} accessibilityLabel="Front door lock" onValueChange={(v) => set({devices: {...s.devices, door: {...s.devices.door, locked: v}}, prev: null, scene: null})} />}>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>Turn it on to lock.</Text>
      </Panel>
      <SectionTitle>Sensors</SectionTitle>
      <Accordion variant="separated" items={[
        {key: 'doors', title: 'Doors and windows', supporting: s.windowOpen ? '1 open' : 'All closed', content: <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`Front door ${s.devices.door.locked ? 'locked' : 'unlocked'}. Back window ${s.windowOpen ? 'open' : 'closed'}.`}</Text>},
        {key: 'motion', title: 'Motion', supporting: s.arm === 'off' ? 'Not watching' : 'Watching', content: <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Hallway and living room sensors are healthy. Battery 82 percent.</Text>},
        {key: 'cams', title: 'Cameras', supporting: '2 online', content: <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>Entry and garden cameras record only when the system is armed.</Text>},
      ]} />
      <SectionTitle>Recent events</SectionTitle>
      <Card variant="outlined" style={{padding: 16}}><Timeline events={s.events.map((e) => ({key: e.id, title: e.title, time: e.time, status: e.status}))} /></Card>
    </ScreenScroll>
  );
}
