import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Badge} from '../../../components/core/Badge';
import {Button} from '../../../components/buttons/Button';
import {List, ListItem} from '../../../components/collections/List';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Banner} from '../../../components/collections/Banner';
import {SegmentedButton} from '../../../components/navigation/SegmentedButton';
import {Switch} from '../../../components/forms/Switch';
import {Slider} from '../../../components/forms/Slider';
import {ScreenScroll, SectionTitle, useAppNav, useAppState, type Route} from '../../_shared';
import {useAlerts, type S, type Alert} from '../data';
import {Deco, Panel} from '../../_shared';

const ICON = {info: 'info', warning: 'warning', error: 'error'} as const;

export function Alerts() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const ALERTS = useAlerts();
  const visible = ALERTS.filter((a) => !s.dismissed.includes(a.id));
  const unread = visible.filter((a) => !s.read.includes(a.id));
  const shown = s.alertFilter === 'unread' ? unread : visible;
  return (
    <ScreenScroll maxWidth={720}>
      <Panel title="Notifications" summary={s.alertsOn ? `Alert me above ${s.threshold.toFixed(1)} kW of load.` : 'Alerts are off.'}
        action={<Switch value={s.alertsOn} accessibilityLabel="Alerts" onValueChange={(v) => set({alertsOn: v, bannerOpen: v ? s.bannerOpen : false})} />}>
        <Slider value={s.threshold} min={1} max={6} step={0.5} disabled={!s.alertsOn} accessibilityLabel="Load threshold in kilowatts" onValueChange={(v) => set({threshold: v})} />
      </Panel>
      <SectionTitle>{`Inbox, ${unread.length} unread`}</SectionTitle>
      <SegmentedButton accessibilityLabel="Filter alerts" segments={[{key: 'all', label: 'All'}, {key: 'unread', label: 'Unread'}]} selected={[s.alertFilter]} onChange={(k) => k[0] && set({alertFilter: k[0] as S['alertFilter']})} />
      {!s.alertsOn ? <Banner tone="info" title="Alerts are paused">Turn alerts on to see new ones.</Banner> : null}
      {shown.length === 0 ? (
        <EmptyState compact variant="empty" headline={s.alertFilter === 'unread' ? 'All caught up' : 'No alerts'} body="New alerts show up here when usage is unusual."
          action={s.dismissed.length ? {label: 'Restore dismissed', onPress: () => set({dismissed: []})} : undefined} />
      ) : (
        <Card variant="outlined">
          <List>
            {shown.map((a) => (
              <ListItem key={a.id} headline={a.title} supporting={`${a.when}${s.read.includes(a.id) ? '' : ' · New'}`}
                leading={<Deco><Icon name={ICON[a.level]} color={a.level === 'error' ? colors.error : colors.onSurfaceVariant} /></Deco>}
                trailing={s.read.includes(a.id) ? undefined : <Badge label="unread" />}
                onPress={() => nav.push({screen: 'alert', params: {id: a.id}, title: a.title})} />
            ))}
          </List>
        </Card>
      )}
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        <Button variant="tonal" size="m" disabled={unread.length === 0} onPress={() => set({read: ALERTS.map((a) => a.id)})}>Mark all read</Button>
        <Button variant="text" size="m" disabled={s.dismissed.length === 0} onPress={() => set({dismissed: []})}>Restore dismissed</Button>
      </View>
    </ScreenScroll>
  );
}

export function AlertDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const ALERTS = useAlerts();
  // An open alert can stop applying (the plan or the threshold changed): no other alert takes its place.
  const a: Alert | undefined = ALERTS.find((x) => x.id === route.params?.id);
  React.useEffect(() => { if (a && !s.read.includes(a.id)) set({read: [...s.read, a.id]}); }, [a?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!a) return <ScreenScroll maxWidth={560}><EmptyState variant="empty" headline="This alert no longer applies" body="Your plan or load threshold changed since it was raised." action={{label: 'Back to alerts', onPress: nav.back}} /></ScreenScroll>;
  return (
    <ScreenScroll maxWidth={560}>
      <Banner tone={a.level === 'error' ? 'error' : a.level === 'warning' ? 'warning' : 'info'} title={a.title}>{a.body}</Banner>
      <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{a.when}</Text>
      <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
        {a.device ? <Button variant="filled" size="m" onPress={() => nav.push({screen: 'device', params: {id: a.device}, title: 'Device'})}>Open device</Button> : null}
        <Button variant="tonal" size="m" onPress={() => { set({dismissed: [...s.dismissed, a.id]}); nav.back(); }}>Dismiss</Button>
      </View>
    </ScreenScroll>
  );
}
