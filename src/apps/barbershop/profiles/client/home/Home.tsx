import React from 'react';
import {View, Text} from '../../../../../rn';
import {useTheme} from '../../../../../theme/ThemeContext';
import {Button} from '../../../../../components/buttons/Button';
import {Icon} from '../../../../../components/core/Icon';
import {Carousel} from '../../../../../components/expressive/Carousel';
import {MaterialShape} from '../../../../../components/expressive/MaterialShape';
import {WeekStrip} from '../../../../../components/forms/WeekStrip';
import {Banner} from '../../../../../components/collections/Banner';
import {Card} from '../../../../../components/core/Card';
import {ScreenScroll, Grid, useAppNav, useAppState, Deco} from '../../../../_shared';
import {model, ui} from '../../../features/engine/engine';
import {money, timeOf, weekdayOf, dateOf, dayOf, personName} from '../../../features/ui/fmt';
import {useSuite, useGap} from '../../../features/suite/suite';
import {useIdentity} from '../../../tenants/theme';
import {LeaderRow} from '../../../../../components/collections/LeaderRow';
import {Hero, Block, Num, BarberAvatar, Tonal, ActionRow, Tap, WordGap, initials} from '../../../features/ui/ui';
import type {ClientState} from '../state';
import {useVisits} from '../visits/visitList';

/** Next visit that is still on the books, ignoring ones the client cancelled in this session. */
export function useNextVisit() {
  return useVisits().upcoming[0] ?? null;
}

function HeroContent() {
  const {colors, typescale} = useTheme();
  const id = useIdentity();
  const s = useSuite();
  const nav = useAppNav();
  const next = useNextVisit();
  const ink = colors.onPrimaryContainer;
  const who = s.client.customer.firstName;
  const barber = next ? s.ds.memberships.find((m) => m.id === next.membershipId) : null;
  const barberName = barber ? personName(s.ds, barber.personId) : '';
  const clock = next ? timeOf(next.startMs, s.tz) : '';
  const [hm, ap] = clock.split(' ');
  const day = next ? `${weekdayOf(next.startMs, s.tz)}, ${dayOf(next.startMs, s.tz).split(', ')[1]}` : '';
  const kicker = id.hero === 'masthead' ? `${id.name} - ${id.tagline}` : id.hero === 'numerals' ? id.tagline : id.hero === 'shelf' ? `${id.name} / spec` : id.name;
  const align = id.hero === 'monogram' ? 'center' : 'flex-start';
  const textAlign = id.hero === 'monogram' ? 'center' : 'auto';
  const titleStyle = id.hero === 'numerals' ? typescale.displaySmall : id.hero === 'monogram' ? typescale.headlineLarge : id.hero === 'greeting' ? typescale.headlineSmall : typescale.headlineMedium;
  const shopPage = () => nav.push({screen: 'shop', title: id.name});
  const actions = (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: align === 'center' ? 'center' : 'flex-start'}}>
      {next
        ? <Button variant="filled" size="m" icon={<Icon name="event_available" />} onPress={() => nav.push({screen: 'visit', params: {id: next.id}, title: 'Your visit'})}>Visit details</Button>
        : <Button variant="elevated" size="m" icon={<Icon name="storefront" />} onPress={shopPage}>Browse the shop</Button>}
      <Button variant={next ? 'elevated' : 'filled'} size="m" icon={<Icon name="content_cut" />} onPress={() => nav.select('book')}>{next ? 'Book again' : 'Book a visit'}</Button>
    </View>
  );
  return (
    <View style={{gap: 10, alignItems: align}}>
      {id.hero === 'monogram' ? <Deco><MaterialShape name="diamond" size={44} color={colors.primary} /></Deco> : null}
      <Text accessibilityRole="header" style={[typescale.labelMedium, {color: ink, textAlign}]}>{kicker}</Text>
      {id.hero === 'greeting' ? <Text style={[typescale.headlineSmall, {color: ink}]}>{`Hi ${who}`}</Text> : null}
      {next && id.hero === 'numerals' ? (
        <View style={{flexDirection: 'row', alignItems: 'flex-end', gap: 8, flexWrap: 'wrap'}}>
          <Num style={[titleStyle, {color: ink}]}>{hm}</Num>
          <Text style={[typescale.titleLarge, {color: ink, paddingBottom: 6}]}>{ap}</Text>
        </View>
      ) : (
        <Num style={[titleStyle, {color: ink, textAlign}]}>{next ? (id.hero === 'greeting' ? 'Your next visit is booked' : `${day} at ${clock}`) : 'No visit booked yet'}</Num>
      )}
      <Text style={[typescale.bodyLarge, {color: ink, textAlign}]}>
        {next ? `${id.hero === 'numerals' ? day.toLowerCase() + ' with ' : id.hero === 'greeting' ? `${day} at ${clock} with ` : 'With '}${barberName}. ${next.status === 'proposed' ? 'This date is held for you until you confirm it.' : ''}` : `Hi ${who}, your barber is ${s.client.favourite ? personName(s.ds, s.client.favourite.personId) : 'waiting'}. Look around the shop and come back to book.`}
      </Text>
      <View style={{alignSelf: align}}>{actions}</View>
    </View>
  );
}

function barberFreeLine(slots: {startMs: number}[], tz: string) {
  if (!slots.length) return 'Fully booked this day. Try another day.';
  const shown = slots.slice(0, 6).map((x) => timeOf(x.startMs, tz)).join(', ');
  return `${slots.length} free: ${shown}${slots.length > 6 ? ', and more' : ''}`;
}

function NextFreeDays() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const fav = s.client.favourite;
  const usual = Math.max(30, s.client.customer.preferences.usualMin && s.client.customer.preferences.usualMin <= 90 ? s.client.customer.preferences.usualMin : 30);
  const days = React.useMemo(() => model.dayRange(s.startDay, model.addDays(s.startDay, 6)), [s.startDay]);
  const [sel, setSel] = React.useState(s.startDay);
  React.useEffect(() => setSel(s.startDay), [s.startDay]);
  const info = React.useMemo(() => days.map((d) => {
    const slots = fav ? ui.slotsFor(s.ds, {membershipIds: [fav.id], durationMin: usual, dayKey: d, nowMs: s.nowMs}) : [];
    const open = ui.nextOpenDay(s.ds, d, 0) === d;
    const availability: 'closed' | 'full' | 'few' | 'open' = !open ? 'closed' : slots.length === 0 ? 'full' : slots.length < 6 ? 'few' : 'open';
    return {d, slots, availability};
  }), [days, fav, s.ds, s.nowMs, usual]);
  const cur = info.find((x) => x.d === sel) ?? info[0];
  return (
    <Block title={fav ? `Open days with ${personName(s.ds, fav.personId).split(' ')[0]}` : 'Open days'}>
      <WeekStrip locale="en-US" days={info.map((x) => ({date: x.d, availability: x.availability}))} selected={sel} onSelect={setSel} />
      <View accessibilityLiveRegion="polite">
        <Text style={[typescale.bodyMedium, {color: colors.onSurface}]}>
          {cur.availability === 'closed' ? `${s.identity.name} is closed on ${dateOf(model.dayToUtc(cur.d) + 12 * 3600000, 'UTC')}.` : barberFreeLine(cur.slots, s.tz)}
        </Text>
      </View>
    </Block>
  );
}

/** A row that opens the shop page on a tab. At least 48dp high, named by its content. */
function RowLink({label, onPress, children, style}: {label: string; onPress: () => void; children: React.ReactNode; style?: object}) {
  return <Tap label={label} onPress={onPress} radius={12} style={[{minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4}, style]}>{children}</Tap>;
}

/** The service menu, drawn the way the tenant wants it: board, tiles, the usual, or a shelf. */
function ServiceMenu() {
  const {colors, typescale, shape} = useTheme();
  const id = useIdentity();
  const s = useSuite();
  const nav = useAppNav();
  const go = () => nav.push({screen: 'shop', params: {tab: 'services'}, title: s.identity.name});
  const services = s.ds.services.filter((x) => x.active);
  if (id.hero === 'shelf') {
    const items = s.ds.products.filter((p) => !p.internalUse);
    return (
      <Block title="On the shelf">
        {/* Fixed widths: this screen names the products nowhere else, so no tile may clip or hide its name. */}
        <Carousel variant="multi-browse" layout="fixed" label="Products on the shelf" items={items.slice(0, 8).map((p, i) => ({
          key: String(p.id), label: String(p.name), supporting: money(Number(p.priceCents), s.currency),
          media: <View style={{flex: 1, backgroundColor: i % 2 ? colors.tertiaryContainer : colors.secondaryContainer, alignItems: 'center', justifyContent: 'center'}}><MaterialShape name={id.shapes[i % id.shapes.length]} size={96} color={i % 2 ? colors.tertiary : colors.secondary} /></View>,
        }))} />
        <Tonal>
          <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface, marginBottom: 8}]}>Treatment spec sheet</Text>
          {services.map((x) => (
            <RowLink key={x.id} label={`${x.name}, ${x.durationMin} min, ${money(x.priceCents, s.currency)}`} onPress={go} style={{justifyContent: 'space-between', gap: 12}}>
              <Text style={[typescale.bodyMedium, {color: colors.onSurface, flex: 1}]}>{x.name}</Text>
              <WordGap />
              <Num style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{`${x.durationMin} min`}</Num>
              <WordGap />
              <Num style={[typescale.titleSmall, {color: colors.onSurface, minWidth: 64, textAlign: 'right'}]}>{money(x.priceCents, s.currency)}</Num>
            </RowLink>
          ))}
        </Tonal>
      </Block>
    );
  }
  if (id.hero === 'numerals' || id.hero === 'collage') {
    return (
      <Block title={id.hero === 'collage' ? 'What we do' : 'Menu'}>
        <Grid minItem={150}>
          {services.map((x, i) => (
            /* The name ends in a space so the tile's drawn words stay apart (WCAG 2.5.3). A `WordGap` would sit at the
               top of this column, apart from the two lines, and can scroll out of view before they do. */
            <Card key={x.id} variant="filled" onPress={go} accessibilityLabel={`${x.name}, ${money(x.priceCents, s.currency)}, ${x.durationMin} min`} style={{padding: 16, gap: 8, minHeight: 132, justifyContent: 'space-between', backgroundColor: [colors.secondaryContainer, colors.tertiaryContainer, colors.primaryContainer][i % 3]}}>
              <Deco><MaterialShape name={id.shapes[i % id.shapes.length]} size={44} color={[colors.secondary, colors.tertiary, colors.primary][i % 3]} /></Deco>
              <Text style={[typescale.titleMedium, {color: [colors.onSecondaryContainer, colors.onTertiaryContainer, colors.onPrimaryContainer][i % 3]}]}>{`${x.name} `}</Text>
              <Num style={[typescale.bodyMedium, {color: [colors.onSecondaryContainer, colors.onTertiaryContainer, colors.onPrimaryContainer][i % 3]}]}>{`${money(x.priceCents, s.currency)} - ${x.durationMin} min`}</Num>
            </Card>
          ))}
        </Grid>
      </Block>
    );
  }
  if (id.hero === 'greeting') {
    const usualSvc = services[0];
    return (
      <Block title="Your usual">
        <Tonal level="surfaceContainer" style={{gap: 8}}>
          <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{usualSvc ? `${usualSvc.name}, ${usualSvc.durationMin} min` : 'Your usual'}</Text>
          <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{s.client.customer.preferences.styleNote ? `Note on file: ${s.client.customer.preferences.styleNote}.` : 'Add a style note in You so your barber remembers.'}</Text>
        </Tonal>
        {s.ds.series.length ? (
          <Tonal level="surfaceContainerHigh" style={{flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: shape.extraLarge}}>
            <Deco><Icon name="event_repeat" /></Deco>
            <Text style={[typescale.bodyMedium, {color: colors.onSurface, flex: 1}]}>Standing visits keep your slot every few weeks. Ask your barber to set one up.</Text>
          </Tonal>
        ) : null}
      </Block>
    );
  }
  return (
    <Block title={id.hero === 'masthead' ? 'The menu board' : 'Services'}>
      <Tonal>
        {services.map((x) => (
          <LeaderRow key={x.id} label={x.name} value={money(x.priceCents, s.currency)} onPress={go} radius={12} />
        ))}
      </Tonal>
    </Block>
  );
}

function YourBarber() {
  const {colors, typescale} = useTheme();
  const s = useSuite();
  const nav = useAppNav();
  const [favId] = useAppState<ClientState, string | null>((x) => x.favourite);
  const fav = s.barbers.find((b) => b.id === favId) ?? s.client.favourite;
  if (!fav) return null;
  const name = personName(s.ds, fav.personId);
  const reviews = s.ds.reviews.filter((r) => r.membershipId === fav.id);
  const avg = reviews.length ? reviews.reduce((a, r) => a + Number(r.rating), 0) / reviews.length : 0;
  return (
    <Block title="Your barber">
      <Tap onPress={() => nav.push({screen: 'shop', params: {tab: 'team'}, title: s.identity.name})}>
        <Tonal style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
          <BarberAvatar member={fav} name={name} size={64} tone="tertiary" />
          <View style={{flex: 1, gap: 2}}>
            <Text style={[typescale.titleMedium, {color: colors.onSurface}]}>{name}</Text>
            <Text style={[typescale.bodyMedium, {color: colors.onSurfaceVariant}]}>{reviews.length ? `${avg.toFixed(1)} stars from ${reviews.length} reviews` : 'New on the team'}</Text>
          </View>
        </Tonal>
      </Tap>
    </Block>
  );
}

export function Home() {
  const s = useSuite();
  const nav = useAppNav();
  const gap = useGap();
  const notes = React.useMemo(() => s.ds.notifications.filter((n) => n.customerId === s.client.customer.id).length, [s.ds, s.client.customer.id]);
  return (
    <ScreenScroll maxWidth={880}>
      <View style={{gap}}>
        <Hero minHeight={240}><HeroContent /></Hero>
        {s.fellBack ? (
          <Banner tone="info" title="Closed today">{`${s.identity.name} is closed on ${dateOf(s.nowMs, s.tz)}. Open days start on ${dateOf(model.zonedToUtc(s.tz, s.startDay, 12 * 60), s.tz)}.`}</Banner>
        ) : null}
        <YourBarber />
        <NextFreeDays />
        <ServiceMenu />
        <Block title="More">
          <ActionRow icon="storefront" label="About the shop" supporting="Services, team, reviews and hours" onPress={() => nav.push({screen: 'shop', title: s.identity.name})} />
          <ActionRow icon="notifications" label="Notifications" supporting={notes ? `${notes} in the last 90 days` : 'Nothing new'} onPress={() => nav.push({screen: 'notifications', title: 'Notifications'})} />
        </Block>
      </View>
    </ScreenScroll>
  );
}
