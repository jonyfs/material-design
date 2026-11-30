import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {Icon} from '../../../components/core/Icon';
import {Button} from '../../../components/buttons/Button';
import {IconButton} from '../../../components/buttons/IconButton';
import {Chip} from '../../../components/collections/Chip';
import {Tooltip} from '../../../components/collections/Tooltip';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Select} from '../../../components/forms/Select';
import {Switch} from '../../../components/forms/Switch';
import {SideSheet} from '../../../components/sheets/SideSheet';
import {ScreenScroll, SectionTitle, Grid, Placeholder, useAppNav, useAppState, fixtures as f, type Route} from '../../_shared';
import {TYPES, dayKey, fmtH, logic, spaceById} from '../data';
import type {DeskState} from '../state';
import {KV, Muted} from '../ui';

export function Spaces() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<DeskState>();
  const list = s.spaces.filter((x) => (s.filterType === 'all' || x.type === s.filterType) && (!s.quietOnly || x.quiet));
  const book = (id: string) => { set({book: {...s.book, space: id, error: null}}); nav.select('book'); };
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={960}>
        <View style={{flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap'}}>
          <View style={{flex: 1, minWidth: 180}}>
            <Select label="Space type" value={s.filterType} options={[{label: 'All spaces', value: 'all'}, ...TYPES.map((t) => ({label: t, value: t}))]} onChange={(v) => set({filterType: v})} />
          </View>
          <Button variant="tonal" size="m" icon={<Icon name="tune" />} onPress={() => set({filterOpen: true})}>Filters</Button>
        </View>
        <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
          {s.quietOnly ? <Chip variant="input" label="Quiet only" onClose={() => set({quietOnly: false})} /> : null}
          {s.filterType !== 'all' ? <Chip variant="input" label={s.filterType} onClose={() => set({filterType: 'all'})} /> : null}
        </View>
        <SectionTitle>{`${list.length} spaces`}</SectionTitle>
        {list.length === 0 ? (
          <EmptyState variant="noResults" headline="No spaces match" body="Clear a filter to see more spaces." action={{label: 'Clear filters', onPress: () => set({filterType: 'all', quietOnly: false})}} />
        ) : (
          <Grid minItem={260}>
            {list.map((x) => (
              <Card key={x.id} variant="outlined" style={{overflow: 'hidden', opacity: x.bookable ? 1 : 0.6}}>
                <Placeholder seed={x.id} height={100} radius={0} />
                <View style={{padding: 16, gap: 6}}>
                  <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{x.name}</Text>
                  <Muted>{`${x.type} · Floor ${x.floor} · ${x.seats} ${x.seats === 1 ? 'seat' : 'seats'}`}</Muted>
                  <Text style={[typescale.labelLarge, {color: colors.onSurface}]}>{`${f.money(logic.cost(x, 0, 1, s.member))} per hour`}</Text>
                  {!x.bookable ? <Muted>Not bookable right now</Muted> : null}
                  <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
                    <Button variant="filled" size="m" disabled={!x.bookable} onPress={() => book(x.id)}>Book</Button>
                    <Button variant="text" size="m" onPress={() => nav.push({screen: 'space', params: {id: x.id}, title: x.name})}>Details</Button>
                  </View>
                </View>
              </Card>
            ))}
          </Grid>
        )}
      </ScreenScroll>
      <SideSheet open={s.filterOpen} variant="modal" width={320} headline="Filters" onDismiss={() => set({filterOpen: false})}
        actions={<><Button variant="text" size="m" onPress={() => set({quietOnly: false, filterType: 'all'})}>Reset</Button><Button variant="filled" size="m" onPress={() => set({filterOpen: false})}>Done</Button></>}>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, gap: 12}}>
          <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>Quiet spaces only</Text>
          <Switch accessibilityLabel="Quiet spaces only" value={s.quietOnly} onValueChange={(v) => set({quietOnly: v})} />
        </View>
        <View style={{flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, gap: 12}}>
          <Text style={[typescale.bodyLarge, {color: colors.onSurface}]}>Member pricing (20% off)</Text>
          <Switch accessibilityLabel="Member pricing" value={s.member} onValueChange={(v) => set({member: v})} />
        </View>
      </SideSheet>
    </View>
  );
}

export function SpaceDetail({route}: {route: Route}) {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<DeskState>();
  const x = s.spaces.find((v) => v.id === route.params?.id) ?? spaceById('s1');
  const day = dayKey(1);
  const win = logic.openOn(s.hours, day);
  const slots = win ? logic.freeSlots(s.bookings, x.id, day, win) : [];
  return (
    <View style={{flex: 1}}>
      <ScreenScroll maxWidth={640}>
        <Placeholder seed={x.id} height={140} />
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{x.name}</Text>
        <View>
          <KV k="Type" v={x.type} />
          <KV k="Floor" v={String(x.floor)} />
          <KV k="Seats" v={String(x.seats)} />
          <KV k="Hourly rate" v={f.money(logic.cost(x, 0, 1, s.member))} />
          <KV k="Day rate" v={f.money(logic.cost({rate: x.dayRate, dayRate: x.dayRate}, 0, 1, s.member))} />
        </View>
        <View style={{flexDirection: 'row', alignItems: 'center', gap: 4}}>
          <IconButton accessibilityLabel="How pricing works" icon={<Icon name="info" />} onPress={() => set({tip: !s.tip})} />
          <Muted>How pricing works</Muted>
        </View>
        <Tooltip open={s.tip} variant="rich" subhead="Pricing" placement="bottom" onDismiss={() => set({tip: false})} actions={[{label: 'Got it', onPress: () => set({tip: false})}]}>
          Hourly rate applies up to the day rate. Members pay 20% less.
        </Tooltip>
        <SectionTitle>{`Free tomorrow, ${win ? `${fmtH(win.open)} to ${fmtH(win.close)}` : 'closed'}`}</SectionTitle>
        {slots.length ? (
          <View style={{flexDirection: 'row', gap: 8, flexWrap: 'wrap'}}>
            {slots.map((h) => <Chip key={h} variant="suggestion" label={fmtH(h)} onPress={() => { set({book: {space: x.id, day, start: h, end: h + 1, picker: null, error: null}}); nav.select('book'); }} />)}
          </View>
        ) : <Muted>Nothing free tomorrow.</Muted>}
      </ScreenScroll>
    </View>
  );
}
