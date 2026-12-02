import React from 'react';
import {View, Text, ScrollView, Animated, useReducedMotion, useWindowDimensions} from '../../../../rn';
import {useTheme} from '../../../../theme/ThemeContext';
import {Button} from '../../../../components/buttons/Button';
import {Icon} from '../../../../components/core/Icon';
import {BottomSheet} from '../../../../components/sheets/BottomSheet';
import {MaterialShape} from '../../../../components/expressive/MaterialShape';
import {AppShell, Deco, Grid, type AppSection} from '../../../_shared';
import {loadTenant, ui} from '../engine/engine';
import {identities, identityOf} from '../../tenants/identity';
import {TenantTheme, useIdentity} from '../../tenants/theme';
import {PERSONAS, SuiteProvider, clientOf, useTenantData, type Clock, type Density, type Persona, type Suite, type ViewState} from '../suite/suite';
import {Crest, ErrorView, Hero, ScreenSkeleton, Tap, Tonal, onHex} from '../ui/ui';
import {initialClientState} from '../../profiles/client/state';
import {Home} from '../../profiles/client/home/Home';
import {Book} from '../../profiles/client/booking/Book';
import {Visits} from '../../profiles/client/visits/Visits';
import {Club} from '../../profiles/client/club/Club';
import {You} from '../../profiles/client/you/You';
import {VisitDetail} from '../../profiles/client/visits/Visit';
import {ShopPage} from '../../profiles/client/shop/Shop';
import {Notifications} from '../../profiles/client/notifications/Notifications';
import {BarberView, type BarberTab} from '../../profiles/barber/Barber';
import {OwnerView} from '../../profiles/owner/Owner';

export type {Persona, ViewState, Density, Clock};
export interface BarberSuiteProps {
  /** Tenant slug: old-mill, neon-fade, gilded-chair, corner-cuts, beard-blade-lab or studio-nine. */
  tenant?: string;
  /** `gate` shows the "who is using the app" screen first. */
  persona?: Persona | 'gate';
  density?: Density;
  /** Story control: force a loading, error or empty screen. */
  viewState?: ViewState;
  /** Demo clock: `late` is 4 hours before the next visit (cancelling shows a fee), `live` is 20 minutes into it (the chair is live). */
  clock?: Clock;
  /** A scripted rival takes the first time the client confirms, so the slot-taken and waitlist path shows. */
  contested?: boolean;
  /** Story control: the barber section that opens first (Today, Week, Queue, Clients or Me). */
  barberTab?: BarberTab;
  width?: number;
}

/** The persona gate: who is using the app and at which shop. Sits outside the AppShell, on the default theme. */
function Gate({slug, onOpen}: {slug: string; onOpen: (persona: Persona, slug: string) => void}) {
  const {colors, typescale, shape} = useTheme();
  const [persona, setPersona] = React.useState<Persona>('client');
  const [pick, setPick] = React.useState(slug);
  React.useEffect(() => setPick(slug), [slug]);
  const chosen = PERSONAS.find((p) => p.key === persona);
  return (
    <ScrollView style={{flex: 1}} contentContainerStyle={{padding: 20, gap: 20, width: '100%', maxWidth: 880, alignSelf: 'center'}}>
      <View style={{gap: 6}}>
        <Text style={[typescale.labelLarge, {color: colors.primary}]}>Barber Suite</Text>
        <Text accessibilityRole="header" style={[typescale.displaySmall, {color: colors.onSurface}]}>Who is using the app?</Text>
        <Text style={[typescale.bodyLarge, {color: colors.onSurfaceVariant}]}>One app, four roles, six shops. Pick a role and a shop; the whole look follows the shop.</Text>
      </View>
      <View accessibilityRole="radiogroup" accessibilityLabel="Role" style={{gap: 8}}>
        {PERSONAS.map((p) => (
          <Tap key={p.key} role="radio" checked={persona === p.key} label={`${p.label}. ${p.blurb}`} onPress={() => setPersona(p.key)} radius={shape.extraLarge}
            style={{minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 16, padding: 12, backgroundColor: persona === p.key ? colors.secondaryContainer : colors.surfaceContainerLow}}>
            <Deco><View style={{width: 48, height: 48, borderRadius: shape.full, alignItems: 'center', justifyContent: 'center', backgroundColor: persona === p.key ? colors.secondary : colors.surfaceContainerHighest}}><Icon name={p.icon} color={persona === p.key ? colors.onSecondary : colors.onSurface} /></View></Deco>
            <View style={{flex: 1}}>
              <Text style={[typescale.titleMedium, {color: persona === p.key ? colors.onSecondaryContainer : colors.onSurface}]}>{p.label}</Text>
              <Text style={[typescale.bodySmall, {color: persona === p.key ? colors.onSecondaryContainer : colors.onSurfaceVariant}]}>{p.key === 'client' || p.key === 'barber' || p.key === 'owner' ? p.blurb : `${p.blurb} Coming in the next release.`}</Text>
            </View>
            {persona === p.key ? <Deco><Icon name="check_circle" color={colors.onSecondaryContainer} /></Deco> : null}
          </Tap>
        ))}
      </View>
      <TenantPicker value={pick} onChange={setPick} />
      <Button variant="filled" size="l" onPress={() => onOpen(persona, pick)}>{`Open as ${chosen?.label.toLowerCase()} at ${identityOf(pick).name}`}</Button>
    </ScrollView>
  );
}

/** Six crest tiles, one per shop. Used by the gate and by the switcher sheet. */
function TenantPicker({value, onChange}: {value: string; onChange: (slug: string) => void}) {
  const {colors, typescale, shape} = useTheme();
  return (
    <View style={{gap: 8}}>
      <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>Shop</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Shop">
        <Grid minItem={240} gap={8}>
          {identities().map((id) => (
            <Tap key={id.slug} role="radio" checked={value === id.slug} label={`${id.name}. ${id.language}.`} onPress={() => onChange(id.slug)} radius={shape.large}
              style={{minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, backgroundColor: value === id.slug ? colors.primaryContainer : colors.surfaceContainerLow}}>
              <Crest slug={id.slug} size={52} />
              <View style={{flex: 1}}>
                <Text style={[typescale.titleSmall, {color: value === id.slug ? colors.onPrimaryContainer : colors.onSurface}]}>{id.name}</Text>
                <Text style={[typescale.bodySmall, {color: value === id.slug ? colors.onPrimaryContainer : colors.onSurfaceVariant}]}>{id.language}</Text>
              </View>
              {value === id.slug ? <Deco><Icon name="check_circle" color={colors.onPrimaryContainer} /></Deco> : null}
            </Tap>
          ))}
        </Grid>
      </View>
    </View>
  );
}

/** Honest placeholder for the roles that are not built yet: themed, no fake screens. */
function ComingSoon({persona, onSwitch}: {persona: Persona; onSwitch: () => void}) {
  const {colors, typescale} = useTheme();
  const id = useIdentity();
  const p = PERSONAS.find((x) => x.key === persona);
  const plan: Record<string, string[]> = {
    barber: ['Queue: walk-ins and the waitlist for your chair', 'Clients with notes and history', 'Me: working hours and time off'],
    frontDesk: ['Floor: arriving, in the chair, waiting', 'Check-in and checkout', 'Walk-ins without an account'],
  };
  return (
    <ScrollView style={{flex: 1}} contentContainerStyle={{padding: 20, gap: 16, width: '100%', maxWidth: 720, alignSelf: 'center'}}>
      <Hero minHeight={220}>
        <Text style={[typescale.labelMedium, {color: colors.onPrimaryContainer}]}>{id.name}</Text>
        <Text accessibilityRole="header" style={[typescale.headlineMedium, {color: colors.onPrimaryContainer}]}>{`The ${p?.label.toLowerCase()} view is coming in the next release`}</Text>
        <Text style={[typescale.bodyLarge, {color: colors.onPrimaryContainer}]}>Nothing is faked here. The data for this role is already in the shop; the screens are not built yet.</Text>
      </Hero>
      <Tonal style={{gap: 8}}>
        <Text accessibilityRole="header" style={[typescale.titleMedium, {color: colors.onSurface}]}>What it will cover</Text>
        {(plan[persona] ?? []).map((t) => (
          <View key={t} style={{flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 40}}>
            <Deco><Icon name="schedule" /></Deco>
            <Text style={[typescale.bodyMedium, {color: colors.onSurface, flex: 1}]}>{t}</Text>
          </View>
        ))}
      </Tonal>
      <Button variant="filled" size="m" icon={<Icon name="person" />} onPress={onSwitch}>Switch to the client view</Button>
    </ScrollView>
  );
}

/** Shape-morph wipe from the bottom centre in the new shop's colour, then the swap, then the curtain lifts. Reduced motion skips it. */
function Curtain({to, onCovered, onDone}: {to: string; onCovered: () => void; onDone: () => void}) {
  const id = identityOf(to);
  const {width, height} = useWindowDimensions();
  const progress = React.useRef(new Animated.Value(0)).current;
  const fade = React.useRef(new Animated.Value(1)).current;
  const size = Math.max(width, height, 400) * 2.4;
  React.useEffect(() => {
    const spec = {stiffness: id.motion.stiffness, damping: id.motion.damping, mass: id.motion.mass, useNativeDriver: false};
    Animated.spring(progress, {toValue: 1, ...spec}).start(() => {
      onCovered();
      Animated.timing(fade, {toValue: 0, duration: Math.round(id.motion.curtainMs * 0.45), useNativeDriver: false}).start(onDone);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const scale = progress.interpolate({inputRange: [0, 1], outputRange: [0.04, 1]});
  return (
    <Animated.View pointerEvents="auto" accessibilityLiveRegion="polite" accessibilityLabel={`Switching to ${id.name}`} style={{position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'hidden', opacity: fade, alignItems: 'center', justifyContent: 'flex-end'}}>
      <Animated.View style={{width: size, height: size, marginBottom: -size / 2, transform: [{scale}]}}>
        <MaterialShape name={id.shapes[0]} size={size} color={id.seed} />
      </Animated.View>
      <Text style={{position: 'absolute', top: '45%', color: onHex(id.seed), fontSize: 28, fontWeight: '700'}}>{id.name}</Text>
    </Animated.View>
  );
}

function Shell({slug, persona, setPersona, density, viewState, clock, contested, barberTab, width, openSwitcher}: {
  slug: string; persona: Persona; setPersona: (p: Persona) => void; density: Density; viewState: ViewState; clock: Clock; contested: boolean; barberTab: BarberTab; width?: number; openSwitcher: () => void;
}) {
  const state = useTenantData(slug, viewState);
  if (state.state.status === 'loading') return <View style={{flex: 1}} accessibilityLiveRegion="polite"><ScreenSkeleton label={`Loading ${identityOf(slug).name}`} /></View>;
  if (state.state.status === 'error') return <ErrorView message={state.state.message} onRetry={state.retry} />;
  return (
    <TenantTheme slug={slug}>
      <Ready ds={state.state.ds} slug={slug} persona={persona} setPersona={setPersona} density={density} viewState={viewState} clock={clock} contested={contested} barberTab={barberTab} width={width} openSwitcher={openSwitcher} />
    </TenantTheme>
  );
}

function Ready({ds, slug, persona, setPersona, density, viewState, clock, contested, barberTab, width, openSwitcher}: {
  ds: Parameters<typeof clientOf>[0]; slug: string; persona: Persona; setPersona: (p: Persona) => void; density: Density; viewState: ViewState; clock: Clock; contested: boolean; barberTab: BarberTab; width?: number; openSwitcher: () => void;
}) {
  const identity = identityOf(slug);
  const client = React.useMemo(() => clientOf(ds, viewState === 'empty'), [ds, viewState]);
  const start = React.useMemo(() => ui.bookingStart(ds), [ds]);
  const barbers = React.useMemo(() => ui.barbersOf(ds), [ds]);
  const next = client.upcoming[0];
  const nowMs = next && clock === 'late' ? next.startMs - 4 * 3600000 : next && clock === 'live' ? next.startMs + 20 * 60000 : start.nowMs;
  const suite: Suite = React.useMemo(() => ({
    slug, ds, identity, tz: ds.shops[0].tz, currency: ds.shops[0].currency, nowMs, startDay: start.dayKey, fellBack: start.fellBack, client, barbers, density, viewState, contested, openSwitcher,
  }), [slug, ds, identity, nowMs, start, client, barbers, density, viewState, contested, openSwitcher]);
  const sections: AppSection[] = React.useMemo(() => [
    {id: 'home', label: 'Home', icon: 'storefront', screen: Home, title: identity.short, actions: [
      {icon: 'notifications', label: 'Notifications', onPress: (nav) => nav.push({screen: 'notifications', title: 'Notifications'})},
      {icon: 'swap_horiz', label: 'Switch shop or view', onPress: () => openSwitcher()},
    ]},
    {id: 'book', label: 'Book', icon: 'content_cut', screen: Book, title: 'Book a visit'},
    {id: 'visits', label: 'Visits', icon: 'event', screen: Visits},
    {id: 'club', label: 'Club', icon: 'workspace_premium', screen: Club},
    {id: 'you', label: 'You', icon: 'person', screen: You},
  ], [identity.name, openSwitcher]);
  return (
    <SuiteProvider value={suite}>
      {persona === 'client'
        ? <AppShell key={`${slug}-${viewState}`} name={`${identity.name} client app`} sections={sections} screens={{visit: VisitDetail, shop: ShopPage, notifications: Notifications}} initialState={initialClientState} width={width} />
        : persona === 'barber' ? <View style={{flex: 1}}><BarberView onSwitch={openSwitcher} initialTab={barberTab} /></View>
        : persona === 'owner' ? <View style={{flex: 1}}><OwnerView /></View> : <ComingSoon persona={persona} onSwitch={() => setPersona('client')} />}
    </SuiteProvider>
  );
}

/**
 * Barber Suite: one app, four roles, six shops. The role gate and the shop switch sit outside the AppShell; the shell
 * is rebuilt per shop and role. Only the client role is built; the others show an honest placeholder.
 */
export function BarberSuiteApp({tenant = 'old-mill', persona: startPersona = 'client', density = 'comfortable', viewState = 'data', clock = 'anchor', contested = false, barberTab = 'today', width}: BarberSuiteProps) {
  const {colors} = useTheme();
  const reduced = useReducedMotion();
  const [slug, setSlug] = React.useState(tenant);
  const [persona, setPersona] = React.useState<Persona | 'gate'>(startPersona);
  const [sheet, setSheet] = React.useState(false);
  const [curtain, setCurtain] = React.useState<string | null>(null);
  React.useEffect(() => setSlug(tenant), [tenant]);
  React.useEffect(() => setPersona(startPersona), [startPersona]);

  const switchTenant = React.useCallback(async (to: string) => {
    setSheet(false);
    if (to === slug) return;
    try { await loadTenant(to); } catch { /* the shell shows the error state with Retry */ }
    if (reduced) setSlug(to); else setCurtain(to);
  }, [slug, reduced]);
  const openSwitcher = React.useCallback(() => setSheet(true), []);
  const [pendingPick, setPendingPick] = React.useState(slug);
  React.useEffect(() => { if (sheet) setPendingPick(slug); }, [sheet, slug]);

  return (
    <View style={{flex: 1, backgroundColor: colors.surface}}>
      {persona === 'gate'
        ? <Gate slug={slug} onOpen={(p, s) => { setPersona(p); setSlug(s); }} />
        : (
          <>
            <Shell slug={slug} persona={persona} setPersona={setPersona} density={density} viewState={viewState} clock={clock} contested={contested} barberTab={barberTab} width={width} openSwitcher={openSwitcher} />
            <SwitcherSheet open={sheet} slug={slug} persona={persona} pick={pendingPick} setPick={setPendingPick} onClose={() => setSheet(false)} onApply={(p, s) => { setPersona(p); void switchTenant(s); }} />
          </>
        )}
      {curtain ? <Curtain to={curtain} onCovered={() => setSlug(curtain)} onDone={() => setCurtain(null)} /> : null}
    </View>
  );
}

/** Role and shop chooser as a bottom sheet. */
function SwitcherSheet({open, slug, persona, pick, setPick, onClose, onApply}: {open: boolean; slug: string; persona: Persona; pick: string; setPick: (s: string) => void; onClose: () => void; onApply: (p: Persona, s: string) => void}) {
  const {colors, typescale, shape} = useTheme();
  const [role, setRole] = React.useState<Persona>(persona);
  React.useEffect(() => { if (open) setRole(persona); }, [open, persona]);
  return (
    <BottomSheet open={open} variant="modal" onDismiss={onClose} height={560} handleLabel="Adjust sheet height">
      <ScrollView contentContainerStyle={{padding: 16, gap: 16}}>
        <Text accessibilityRole="header" style={[typescale.headlineSmall, {color: colors.onSurface}]}>Switch shop or view</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Role" style={{flexDirection: 'row', flexWrap: 'wrap', gap: 8}}>
          {PERSONAS.map((p) => (
            <Tap key={p.key} role="radio" checked={role === p.key} label={p.label} onPress={() => setRole(p.key)} radius={shape.full}
              style={{minHeight: 48, minWidth: 72, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: role === p.key ? colors.secondaryContainer : colors.surfaceContainerHigh}}>
              <Text style={[typescale.labelLarge, {color: role === p.key ? colors.onSecondaryContainer : colors.onSurface}]}>{p.label}</Text>
            </Tap>
          ))}
        </View>
        <TenantPicker value={pick} onChange={setPick} />
        <Button variant="filled" size="m" onPress={() => onApply(role, pick)}>{pick === slug && role === persona ? 'Close' : `Open ${identityOf(pick).name}`}</Button>
      </ScrollView>
    </BottomSheet>
  );
}
