import React from 'react';
import {View, Text} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Avatar} from '../../../../../components/core/Avatar';
import {Switch} from '../../../../../components/forms/Switch';
import {Select} from '../../../../../components/forms/Select';
import {Button} from '../../../../../components/buttons/Button';
import {Icon} from '../../../../../components/core/Icon';
import {StatusPill} from '../../../../../components/core/StatusPill';
import {ScreenScroll, useAppState, Deco} from '../../../../_shared';
import {dateOf, personName} from '../../../features/ui/fmt';
import {useSuite, useGap} from '../../../features/suite/suite';
import {Block, Tonal, Crest} from '../../../features/ui/ui';
import type {ClientState} from '../state';

function Toggle({label, hint, value, onChange}: {label: string; hint: string; value: boolean; onChange: (v: boolean) => void}) {
  const {colors, typescale} = useTheme();
  return (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 16, minHeight: 64, paddingVertical: 8}}>
      <View style={{flex: 1}}>
        <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{label}</Text>
        <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{hint}</Text>
      </View>
      <Switch value={value} onValueChange={onChange} accessibilityLabel={label} />
    </View>
  );
}

/** Short and scannable: who you are, your barber, notification choices, the shop, and the switcher. */
export function You() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const gap = useGap();
  const [st, set] = useAppState<ClientState>();
  const c = s.client.customer;
  const favId = st.favourite ?? s.client.favourite?.id ?? '';
  const name = `${c.firstName} ${c.lastName}`;
  return (
    <ScreenScroll maxWidth={720}>
      <View style={{gap}}>
        <Tonal level="surfaceContainer" style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
          <Avatar name={name} size="xl" />
          <View style={{flex: 1, gap: 4}}>
            <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>{name}</Text>
            <Text numberOfLines={1} style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{c.email}</Text>
            <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{s.client.isNew ? 'New here' : `Client since ${dateOf(c.createdAt, s.tz)}`}</Text>
            {s.client.club ? <StatusPill tone={s.client.club.status === 'active' ? 'success' : 'warning'} icon="workspace_premium" label={s.client.club.status === 'active' ? 'Club member' : 'Club payment due'} /> : null}
          </View>
        </Tonal>
        <Block title="Your barber">
          <Select label="Favourite barber" value={favId} options={s.barbers.map((b) => ({label: personName(s.ds, b.personId), value: b.id}))} onChange={(v) => set({favourite: v})} />
        </Block>
        <Block title="Notifications">
          <Tonal pad={8}>
            <Toggle label="Visit reminders" hint="A reminder the day before." value={st.prefs.reminders} onChange={(v) => set({prefs: {...st.prefs, reminders: v}})} />
            <Toggle label="Time offers" hint="When a time opens that you are waiting for." value={st.prefs.offers} onChange={(v) => set({prefs: {...st.prefs, offers: v}})} />
            <Toggle label="Shop news" hint="Promotions and new services. Off by default." value={st.prefs.news} onChange={(v) => set({prefs: {...st.prefs, news: v}})} />
          </Tonal>
        </Block>
        <Block title="This demo">
          <Tonal style={{gap: 12}}>
            <View style={{flexDirection: 'row', alignItems: 'center', gap: 12}}>
              <Crest slug={s.slug} size={48} />
              <View style={{flex: 1}}>
                <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{s.identity.name}</Text>
                <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant}]}>{`${s.identity.language}. ${s.identity.look}.`}</Text>
              </View>
            </View>
            <Button variant="tonal" size="m" icon={<Icon name="swap_horiz" />} onPress={s.openSwitcher}>Switch shop or view</Button>
            <View style={{flexDirection: 'row', gap: 8, alignItems: 'center'}}>
              <Deco><Icon name="science" /></Deco>
              <Text style={[typescale.bodySmall, {color: colors.onSurfaceVariant, flex: 1}]}>Demo data. Every name, price and review is invented and nothing is sent or charged.</Text>
            </View>
          </Tonal>
        </Block>
      </View>
    </ScreenScroll>
  );
}
