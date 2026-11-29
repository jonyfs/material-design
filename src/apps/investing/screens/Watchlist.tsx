import React from 'react';
import {View, Text} from '../../../rn';
import {useTheme} from '../../../theme/ThemeContext';
import {Card} from '../../../components/core/Card';
import {IconButton} from '../../../components/buttons/IconButton';
import {Icon} from '../../../components/core/Icon';
import {List, ListItem} from '../../../components/collections/List';
import {EmptyState} from '../../../components/collections/EmptyState';
import {Snackbar} from '../../../components/collections/Snackbar';
import {Autocomplete} from '../../../components/forms/Autocomplete';
import {Sparkline} from '../../../components/charts/LineChart';
import {ScreenScroll, useAppNav, useAppState} from '../../_shared';
import {Banner} from '../../../components/collections/Banner';
import {L, DEMO_NOTE, pct, usd, type S} from '../data';

export function Watchlist() {
  const {colors, typescale} = useTheme();
  const nav = useAppNav();
  const [s, set] = useAppState<S>();
  const [q, setQ] = React.useState('');
  const add = (code: string) => { setQ(''); if (!s.watch.includes(code)) set({watch: [...s.watch, code], dismissedWatch: null}); };
  return (
    <ScreenScroll maxWidth={720}>
      <Banner tone="info" title="Demo data">{DEMO_NOTE}</Banner>
      <Autocomplete label="Add to watchlist" variant="outlined" value={q} onChangeText={setQ} minChars={1} emptyText="No instrument matches"
        options={L.INSTRUMENTS.filter((i) => !s.watch.includes(i.code)).map((i) => ({label: `${i.code} ${i.name}`, value: i.code, supporting: i.sector}))} onSelect={(o) => add(o.value)} />
      {s.watch.length === 0 ? (
        <EmptyState variant="empty" icon="star" headline="Your watchlist is empty" body="Search above or browse the markets to follow an instrument." action={{label: 'Browse markets', onPress: () => nav.select('markets')}} />
      ) : (
        <Card variant="outlined">
          <List>
            {s.watch.map((code) => {
              const i = L.find(code);
              const ch = L.change(code);
              return (
                <ListItem key={code} headline={`${code} ${i.name}`} supporting={`${usd(L.price(code))} · ${pct(ch)}`}
                  leading={<Sparkline data={L.candles(code, 30).map((c) => c.c)} width={64} height={32} accent={ch >= 0 ? 'primary' : 'error'} accessibilityLabel={`${code} 30 day trend`} />}
                  trailing={<View style={{flexDirection: 'row', gap: 4}}>
                    <IconButton size={48} icon={<Icon name="chevron_right" />} accessibilityLabel={`Open ${code}`} onPress={() => nav.push({screen: 'instrument', params: {code}, title: code})} />
                    <IconButton size={48} icon={<Icon name="close" />} accessibilityLabel={`Remove ${code}`} onPress={() => set({watch: s.watch.filter((c) => c !== code), dismissedWatch: code})} />
                  </View>} />
              );
            })}
          </List>
        </Card>
      )}
      <Snackbar inline open={!!s.dismissedWatch} action={{label: 'Undo', onPress: () => s.dismissedWatch && set({watch: s.watch.includes(s.dismissedWatch) ? s.watch : [...s.watch, s.dismissedWatch], dismissedWatch: null})}} onDismiss={() => set({dismissedWatch: null})}>
        {s.dismissedWatch ? `${s.dismissedWatch} removed from the watchlist` : ''}
      </Snackbar>
    </ScreenScroll>
  );
}
