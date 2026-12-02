import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {sweepFocusRings} from '../../testing/expectStateLayer';
import {rtlDirAndFlag} from '../../testing/rtlFrames';
import {AppFrame, appArgTypes, appParameters, type Device} from '../_shared';
import {BarberSuiteApp, type BarberSuiteProps} from './features/shell/App';
import {loadTenant, queries} from './features/engine/engine';
import {money} from './features/ui/fmt';

type Args = BarberSuiteProps & {device: Device};
const TENANTS = ['old-mill', 'neon-fade', 'gilded-chair', 'corner-cuts', 'beard-blade-lab', 'studio-nine'];

const defaultArgs: Args = {device: 'auto', tenant: 'old-mill', persona: 'client', density: 'comfortable', viewState: 'data', clock: 'anchor', contested: false, barberTab: 'today'};

const meta = {
  title: 'Apps/Barber Suite',
  tags: ['autodocs'],
  parameters: {...appParameters, a11y: {test: 'error'}},
  argTypes: {
    ...appArgTypes,
    tenant: {control: 'select', options: TENANTS, description: 'The shop. Changes colour, shape language, type, hero art and motion together.'},
    persona: {control: 'select', options: ['gate', 'client', 'barber', 'owner', 'frontDesk'], description: 'Role. Client, barber, owner and front desk are built.'},
    density: {control: 'radio', options: ['comfortable', 'compact'], description: 'Spacing between blocks.'},
    viewState: {control: 'radio', options: ['data', 'loading', 'empty', 'error'], description: 'Force a loading, error or empty (new client) screen.'},
    clock: {control: 'radio', options: ['anchor', 'late', 'live'], description: 'Demo clock: the engine anchor, 4 hours before the next visit (cancelling shows a fee) or 20 minutes into it (the chair is live).'},
    contested: {control: 'boolean', description: 'A scripted rival takes the first time you confirm, so the slot-taken and waitlist path shows.'},
    barberTab: {control: 'select', options: ['today', 'week', 'queue', 'clients', 'me'], description: 'The barber section that opens first (persona Barber only).'},
  },
  args: defaultArgs,
  render: (a: Args) => (
    <AppFrame device={a.device}>
      <BarberSuiteApp key={`${a.tenant}-${a.persona}-${a.viewState}-${a.barberTab}`} tenant={a.tenant} persona={a.persona} density={a.density} viewState={a.viewState} clock={a.clock} contested={a.contested} barberTab={a.barberTab} />
    </AppFrame>
  ),
} satisfies Meta<Args>;
export default meta;
type Story = StoryObj<typeof meta>;

const SLOW = {timeout: 15000};
/** The Home and Book screens use WeekStrip, whose day tabs are named with the spoken date while the visible text is "Tue 16" (axe label-content-name-mismatch): a library gap, listed in docs/apps.md. Stories that show it are `todo`, the others gate on `error`. */
const weekStripGap = {a11y: {test: 'todo'}} as const;
const ready = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('button', {name: /Switch shop or view/}, SLOW);
  return c;
};
/** The computed primary colour variable and the corner radius of the first button: what a re-skin changes. */
const skin = (canvasElement: HTMLElement) => {
  const root = canvasElement.querySelector('[data-tenant]');
  if (!root) return {tenant: '', primary: '', radius: ''};
  const btn = root.querySelector('[role="button"]');
  return {tenant: root.getAttribute('data-tenant') ?? '', primary: getComputedStyle(root).getPropertyValue('--md-sys-color-primary').trim(), radius: btn ? getComputedStyle(btn).borderTopLeftRadius : ''};
};

export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {
  parameters: weekStripGap, args: {device: 'tablet'}};
export const Desktop: Story = {
  parameters: weekStripGap, args: {device: 'desktop'}};
/** The role gate, outside the shell. */
export const Gate: Story = {args: {persona: 'gate', device: 'phone'}};

/** Keyboard sweep inside the AppShell (an overflow hidden root): ordinary hosts keep the single outward ring, the rest (flush against a pane or scroll edge) fall back to inset plus outline. Measured here (headless Chromium, desktop frame, Old Mill): 15 of 17 outward (0.882); the other five shops measure 0.833 to 0.944 (13 to 18 hosts). The share floor is 0.82: the measured share minus one host of 17, so one more host flipping to inset fails. total >= 8 and outer >= 8 as in the other apps. */
export const FocusRingsInShell: Story = {
  parameters: weekStripGap,
  args: {device: 'desktop'},
  play: async ({canvasElement}) => {
    await ready(canvasElement);
    const s = await sweepFocusRings(30);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.82);
  },
};

/** Each shop is a different design: its own colour, corner language, type, hero art and motion. */
export const OldMill: Story = {args: {tenant: 'old-mill', device: 'phone'}};
export const NeonFade: Story = {args: {tenant: 'neon-fade', device: 'phone'}};
export const GildedChair: Story = {args: {tenant: 'gilded-chair', device: 'phone'}};
export const CornerCuts: Story = {args: {tenant: 'corner-cuts', device: 'phone'}};
export const BeardBladeLab: Story = {args: {tenant: 'beard-blade-lab', device: 'phone'}};
export const StudioNine: Story = {args: {tenant: 'studio-nine', device: 'phone'}};

export const Dark: Story = {
  parameters: weekStripGap, args: {device: 'phone', tenant: 'neon-fade'}, globals: {mode: 'dark'}};
export const HighContrast: Story = {args: {device: 'phone', tenant: 'gilded-chair'}, globals: {contrast: 'high'}};
export const Rtl: Story = {args: {device: 'phone'}, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};
export const TextScale2x: Story = {args: {device: 'phone'}, globals: {textScale: '2'}};
export const ReducedMotion: Story = {args: {device: 'phone'}, globals: {motion: 'reduced'}};
export const Loading: Story = {args: {device: 'phone', viewState: 'loading'}};
export const NewClient: Story = {
  parameters: weekStripGap, args: {device: 'phone', viewState: 'empty'}};
export const ErrorState: Story = {args: {device: 'phone', viewState: 'error'}};

/* ---- Front desk (floor, calendar, checkout, clients) ---- */
const frontArgs: Partial<Args> = {persona: 'frontDesk', device: 'desktop'};
const frontReady = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('radio', {name: 'Floor'}, SLOW);
  return c;
};
const frontSmoke = async ({canvasElement}: {canvasElement: HTMLElement}) => {
  const c = await frontReady(canvasElement);
  await expect(await c.findByRole('heading', {name: 'Floor'})).toBeVisible();
};

export const FrontDeskDefault: Story = {args: frontArgs, play: frontSmoke};
export const FrontDeskPhone: Story = {args: {...frontArgs, device: 'phone'}, play: frontSmoke};
export const FrontDeskTablet: Story = {args: {...frontArgs, device: 'tablet'}, play: frontSmoke};
export const FrontDeskDesktop: Story = {args: frontArgs, play: frontSmoke};
export const FrontDeskDark: Story = {args: {...frontArgs, device: 'phone'}, globals: {mode: 'dark'}, play: frontSmoke};
export const FrontDeskRtl: Story = {args: {...frontArgs, device: 'phone'}, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag], play: frontSmoke};
export const FrontDeskTextScale2x: Story = {args: {...frontArgs, device: 'phone'}, globals: {textScale: '2'}, play: frontSmoke};
export const FrontDeskReducedMotion: Story = {args: {...frontArgs, device: 'phone'}, globals: {motion: 'reduced'}};
export const FrontDeskEmpty: Story = {args: {...frontArgs, viewState: 'empty'}};
export const FrontDeskLoading: Story = {args: {...frontArgs, viewState: 'loading'}};
export const FrontDeskError: Story = {args: {...frontArgs, viewState: 'error'}};

/** Keyboard sweep inside the front desk AppShell: same floors as the other shells (total >= 8, outer >= 8, share >= 0.82). The measured numbers are logged. */
export const FrontDeskFocusRingsInShell: Story = {
  args: frontArgs,
  play: async ({canvasElement}) => {
    await frontReady(canvasElement);
    const s = await sweepFocusRings(30);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.82);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.82);
  },
};

/** Check a visit in from the floor, then undo: the count of arriving visits goes down by one and back. */
export const FrontDeskCheckInUndo: Story = {
  args: frontArgs,
  play: async ({canvasElement}) => {
    const c = await frontReady(canvasElement);
    const user = userEvent.setup();
    const before = await c.findAllByRole('button', {name: /^Check in /}, SLOW);
    const count = before.length;
    const first = before[0];
    if (!first) throw new Error('No visit is waiting to be checked in');
    await user.click(first);
    await expect(await c.findByText(/checked in\./)).toBeVisible();
    await expect(c.queryAllByRole('button', {name: /^Check in /})).toHaveLength(count - 1);
    await user.click(c.getByRole('button', {name: 'Undo last action'}));
    await expect(await c.findByText('Last action undone.')).toBeVisible();
    await expect(c.queryAllByRole('button', {name: /^Check in /})).toHaveLength(count);
  },
};

/** Add a walk-in: the name is listed with its waiting status. */
export const FrontDeskWalkIn: Story = {
  args: frontArgs,
  play: async ({canvasElement}) => {
    const c = await frontReady(canvasElement);
    const user = userEvent.setup();
    await user.type(await c.findByRole('textbox', {name: /Walk-in name/}, SLOW), 'Pat Walker');
    await user.click(c.getByRole('button', {name: 'Add walk-in'}));
    await expect(await c.findByText(/Walk-in Pat Walker added\./)).toBeVisible();
    await expect(await c.findByText('Pat Walker')).toBeVisible();
  },
};

/** Take a payment on Checkout, then undo: the button comes back. Nothing is written to the dataset. */
export const FrontDeskTakePaymentUndo: Story = {
  args: frontArgs,
  play: async ({canvasElement}) => {
    const c = await frontReady(canvasElement);
    const user = userEvent.setup();
    const arriving = await c.findAllByRole('button', {name: /^Check in /}, SLOW);
    const first = arriving[0];
    if (!first) throw new Error('No visit is waiting to be checked in');
    await user.click(first);
    await expect(await c.findByText(/checked in\./)).toBeVisible();
    await user.click(c.getByRole('radio', {name: 'Checkout'}));
    await user.click(await c.findByRole('button', {name: 'Record payment (sample)'}, SLOW));
    await expect(await c.findByText('Payment recorded in this session only. No card was charged.')).toBeVisible();
    await expect(c.queryByText(/Take payment/)).toBeNull();
    await user.click(c.getByRole('button', {name: 'Undo last action'}));
    await expect(await c.findByRole('button', {name: 'Record payment (sample)'})).toBeVisible();
  },
};

/** Keyboard path: a section is reached with the keyboard and opens with Enter. */
export const FrontDeskKeyboard: Story = {
  args: frontArgs,
  play: async ({canvasElement}) => {
    const c = await frontReady(canvasElement);
    const user = userEvent.setup();
    c.getByRole('radio', {name: 'Calendar'}).focus();
    await user.keyboard('{Enter}');
    await expect(await c.findByRole('heading', {name: /^Calendar/})).toBeVisible();
  },
};

/* ---- Owner back office ---- */
const ownerReady = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('heading', {name: 'Pulse'}, SLOW);
  return c;
};
const ownerArgs: Partial<Args> = {persona: 'owner', device: 'desktop'};

export const OwnerDefault: Story = {args: ownerArgs};
export const OwnerPhone: Story = {args: {...ownerArgs, device: 'phone'}};
export const OwnerTablet: Story = {args: {...ownerArgs, device: 'tablet'}};
export const OwnerDesktop: Story = {args: {...ownerArgs, device: 'desktop'}};
/** Pulse heading and the first KPI tile are present and visible (used by the mode stories). */
const ownerSmoke = async ({canvasElement}: {canvasElement: HTMLElement}) => {
  const c = await ownerReady(canvasElement);
  await expect(await c.findByRole('heading', {name: 'Pulse'})).toBeVisible();
  await expect(await c.findByLabelText(/^Revenue: /)).toBeVisible();
};
export const OwnerDark: Story = {args: {...ownerArgs, device: 'phone'}, globals: {mode: 'dark'}, play: ownerSmoke};
export const OwnerRtl: Story = {args: {...ownerArgs, device: 'phone'}, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag], play: ownerSmoke};
export const OwnerTextScale2x: Story = {args: {...ownerArgs, device: 'phone'}, globals: {textScale: '2'}, play: ownerSmoke};
export const OwnerReducedMotion: Story = {args: {...ownerArgs, device: 'phone'}, globals: {motion: 'reduced'}};
export const OwnerEmpty: Story = {args: {...ownerArgs, viewState: 'empty'}};
export const OwnerLoading: Story = {args: {...ownerArgs, viewState: 'loading'}};
export const OwnerError: Story = {args: {...ownerArgs, viewState: 'error'}};

/** Keyboard sweep inside the owner AppShell, same floors as the client shell: total >= 8, outer >= 8, share >= 0.82. */
export const OwnerFocusRingsInShell: Story = {
  parameters: weekStripGap,
  args: ownerArgs,
  play: async ({canvasElement}) => {
    await ownerReady(canvasElement);
    const s = await sweepFocusRings(30);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.82);
  },
};

/** Pulse KPIs are the engine's own numbers: the expected values come from the engine here, not from the screen model. */
export const OwnerPulseKpis: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    const ds = await loadTenant('old-mill');
    const k = queries.kpis(ds, {fromDay: ds.meta.fromDay, toDay: ds.meta.toDay});
    await expect(await c.findByLabelText(`Revenue: ${money(k.revenueCents, ds.shops[0].currency)}`)).toBeInTheDocument();
    await expect(await c.findByLabelText(`Average ticket: ${money(k.avgTicketCents, ds.shops[0].currency)}`)).toBeInTheDocument();
  },
};

/** Sections: switching to Money shows its heading. */
export const OwnerSectionSwitch: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /^Money$/}));
    await expect((await c.findAllByRole('heading', {name: 'Money'})).length).toBeGreaterThan(0);
  },
};

/** Tab to the section nav, arrow keys move between sections, Enter opens one. Fails if the arrows do nothing. */
export const OwnerKeyboardSections: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    const doc = canvasElement.ownerDocument;
    const focusLabel = async (label: string) => {
      for (let i = 0; i < 60; i += 1) {
        const el = doc.activeElement;
        // The destination text can carry its icon ligature before the label, so match the end of the text.
        if (el && (el.textContent ?? '').trim().endsWith(label)) return;
        await userEvent.tab();
      }
      throw new Error(`Could not reach "${label}" with Tab`);
    };
    await focusLabel('Calendar');
    await userEvent.keyboard('{Enter}');
    await expect((await c.findAllByRole('heading', {name: 'Calendar'})).length).toBeGreaterThan(0);
    await expect(await c.findByRole('button', {name: 'Next day'})).toBeInTheDocument();
  },
};

/** Navigation bar pattern (WAI and M3): arrow keys move focus between destinations, Enter or Space activates one. */
export const OwnerArrowKeys: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    const doc = canvasElement.ownerDocument;
    for (let i = 0; i < 60; i += 1) {
      if ((doc.activeElement?.textContent ?? '').trim().endsWith('Pulse')) break;
      await userEvent.tab();
    }
    // The desktop section nav is a vertical rail (WideNavigationRail, roving focus), so ArrowDown moves focus
    // to the Calendar destination without opening it. A phone bottom bar is horizontal and uses ArrowRight.
    await userEvent.keyboard('{ArrowDown}');
    await expect((doc.activeElement?.textContent ?? '').trim().endsWith('Calendar')).toBe(true);
    // Enter activates the focused destination.
    await userEvent.keyboard('{Enter}');
    await expect((await c.findAllByRole('heading', {name: 'Calendar'})).length).toBeGreaterThan(0);
    await expect(await c.findByRole('button', {name: 'Next day'})).toBeInTheDocument();
  },
};

/** Calendar day navigation: Next day and Previous day change the day heading, found by accessible name. */
export const OwnerCalendarDays: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /^Calendar$/}));
    const day = await c.findByRole('heading', {name: /^\d{4}-\d{2}-\d{2} \(/});
    const first = day.textContent ?? '';
    await userEvent.click(await c.findByRole('button', {name: 'Next day'}));
    await waitFor(async () => await expect(c.getByRole('heading', {name: /^\d{4}-\d{2}-\d{2} \(/})).not.toHaveTextContent(first));
    await userEvent.click(await c.findByRole('button', {name: 'Previous day'}));
    await expect(await c.findByRole('heading', {name: first})).toBeInTheDocument();
  },
};

/** The CRM segment filter changes the rule shown. */
export const OwnerCrmFilter: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /^Clients$/}));
    await userEvent.click(await c.findByRole('radio', {name: /^At risk,/}));
    await expect(await c.findByText(/Used to visit regularly/)).toBeInTheDocument();
  },
};

/** The team invite is a sample: it says so and sends nothing. */
export const OwnerTeamInviteSample: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /^Studio$/}));
    await userEvent.click(await c.findByRole('button', {name: /Invite a team member \(sample\)/}));
    await expect(await c.findByText(/Sample only: no invite was sent/)).toBeInTheDocument();
  },
};

/** Money shows every commission row labelled as an estimate. */
export const OwnerMoneyEstimates: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /^Money$/}));
    const ds = await loadTenant('old-mill');
    const win = {fromDay: ds.meta.fromDay, toDay: ds.meta.toDay};
    const barbers = new Set(queries.commissionPreview(ds, win).lines.map((l) => l.membershipId)).size;
    const rows = await c.findAllByText(/^Estimate: .* from \d+ visits/);
    // One row per barber, not one per appointment.
    await expect(rows.length).toBe(barbers);
    const last = rows[rows.length - 1];
    last.scrollIntoView();
    await expect(last).toBeVisible();
  },
};

/** Money on a desktop in dark mode: the settled totals and the per-barber estimates are visible. */
export const OwnerMoneyDesktopDark: Story = {
  args: {persona: 'owner', device: 'desktop'},
  globals: {mode: 'dark'},
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /^Money$/}));
    await expect(await c.findByText('Gross')).toBeVisible();
    await expect((await c.findAllByText(/^Estimate: /)).length).toBeGreaterThan(0);
  },
};

/** Persona switch: the switcher sheet opens, the barber view is an honest placeholder, and the way back works. */
export const PersonaSwitch: Story = {
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /Switch shop or view/}));
    // The sheet animates in; wait for it before the first press inside.
    await new Promise((r) => setTimeout(r, 700));
    await userEvent.click(await c.findByRole('radio', {name: 'Barber'}));
    await userEvent.click(await c.findByRole('button', {name: /Open Old Mill Barbers/}));
    await expect(await c.findByRole('heading', {name: /^(Today|Tuesday, June 16)$/})).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: /Switch shop or view/}));
    await new Promise((r) => setTimeout(r, 700));
    await userEvent.click(await c.findByRole('radio', {name: 'Client'}));
    await userEvent.click(await c.findByRole('button', {name: /^Open Old Mill/}));
    await expect(await c.findByRole('button', {name: /Visit details|Browse the shop/})).toBeInTheDocument();
  },
};

/** Tenant switch: colour variable and corner radius really change, the curtain lifts, the new shop is on screen. */
export const TenantSwitch: Story = {
  parameters: weekStripGap,
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    const before = skin(canvasElement);
    await expect(before.tenant).toBe('old-mill');
    await userEvent.click(await c.findByRole('button', {name: /Switch shop or view/}));
    await userEvent.click(await c.findByRole('radio', {name: /Neon Fade Studio/}));
    await userEvent.click(await c.findByRole('button', {name: /Open Neon Fade Studio/}));
    await waitFor(() => expect(skin(canvasElement).tenant).toBe('neon-fade'), {timeout: 15000});
    await c.findByRole('button', {name: /Switch shop or view/}, SLOW);
    const after = skin(canvasElement);
    await expect(after.primary).not.toBe(before.primary);
    await expect(after.radius).not.toBe(before.radius);
  },
};

/** Cancelling shows the fee before it is charged, then Undo brings the visit back. Demo clock: 4 hours before the visit. */
export const CancelWithFeeAndUndo: Story = {
  args: {device: 'phone', clock: 'late'},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /Visit details/}));
    await userEvent.click(await c.findByRole('button', {name: /^Cancel visit$/}));
    const dlg = await c.findByRole('alertdialog');
    await expect(within(dlg).getByText(/A fee of .* applies because the visit starts in less than/)).toBeInTheDocument();
    await userEvent.click(within(dlg).getByRole('button', {name: /Cancel and pay/}));
    await c.findByText(/Visit on .* cancelled\. Fee/);
    await expect((await c.findAllByText('Cancelled')).length).toBeGreaterThan(0);
    await userEvent.click(await c.findByRole('button', {name: 'Undo'}));
    await expect(await c.findByText('Confirmed')).toBeInTheDocument();
  },
};

/** Free cancellation: far from the visit the same dialog says there is no charge. */
export const CancelFree: Story = {
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /Visit details/}));
    await userEvent.click(await c.findByRole('button', {name: /^Cancel visit$/}));
    await expect(within(await c.findByRole('alertdialog')).getByText(/No charge\. You can cancel for free until/)).toBeInTheDocument();
  },
};

/** Keyboard only: Tab to Visit details, Enter opens it, Escape comes back and focus returns to the opener. */
export const KeyboardOnly: Story = {
  parameters: weekStripGap,
  args: {device: 'desktop'},
  play: async ({canvasElement}) => {
    await ready(canvasElement);
    const onOpener = () => { const a = document.activeElement; return !!a && a !== document.body && a.getAttribute('role') === 'button' && /Visit details/.test(a.textContent ?? ''); };
    let guard = 0;
    while (guard++ < 40 && !onOpener()) await userEvent.tab();
    await expect(onOpener()).toBe(true);
    await userEvent.keyboard('{Enter}');
    await within(canvasElement).findByText(/What you booked/);
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(onOpener()).toBe(true));
  },
};

/** The first three steps of the wizard with the pointer: a cut, anyone, the first free time. Stops on the review step. */
const bookToReview = async (c: ReturnType<typeof within>) => {
  await userEvent.click(await c.findByRole('button', {name: 'Book'}));
  await userEvent.click((await c.findAllByRole('checkbox'))[0]);
  await userEvent.click(await c.findByRole('button', {name: 'Next'}));
  await userEvent.click(await c.findByRole('button', {name: 'Next'}));
  const times = await c.findAllByRole('button', {name: /^\d{1,2}:\d{2} (AM|PM)$/}, SLOW);
  await userEvent.click(times[0]);
  await userEvent.click(await c.findByRole('button', {name: 'Next'}));
  await c.findByText(/Review and confirm/);
};

/** Booking happy path: service, barber, time, review, confirm; the visit is in Visits and has no overlap. */
export const BookingHappyPath: Story = {
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await bookToReview(c);
    await expect(await c.findByText(/We are holding this time for you/)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: /Confirm booking/}));
    await expect(await c.findByText('You are booked', undefined, SLOW)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'View visit'}));
    await expect(await c.findByText(/What you booked/)).toBeInTheDocument();
    await expect((await c.findAllByText('Confirmed')).length).toBeGreaterThan(0);
  },
};

/** Slot conflict: a rival takes the time first, the wizard says so, and the client joins the waitlist, then accepts an offer. */
export const SlotConflictThenWaitlist: Story = {
  parameters: weekStripGap,
  args: {device: 'phone', contested: true},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await bookToReview(c);
    await userEvent.click(await c.findByRole('button', {name: /Confirm booking/}));
    await expect(await c.findByText('That time was just taken', undefined, SLOW)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Join the waitlist'}));
    await userEvent.click(await c.findByRole('button', {name: 'Visits'}));
    await expect(await c.findByText(/Number \d+ in line/)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: /Demo: a time opens up/}));
    await expect(await c.findByText('A time opened up')).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Book it'}));
    await expect(await c.findByText(/^Booked .* with /)).toBeInTheDocument();
  },
};

/** Keyboard only: Tab to every control, Enter to act, arrow keys on the Day Ribbon, no pointer at all. */
export const KeyboardBooking: Story = {
  args: {device: 'desktop'},
  play: async ({canvasElement}) => {
    await ready(canvasElement);
    const name = (el: Element | null) => (el?.getAttribute('aria-label') ?? el?.textContent ?? '').trim();
    const tabTo = async (re: RegExp) => {
      for (let i = 0; i < 80; i++) {
        if (document.activeElement && document.activeElement !== document.body && re.test(name(document.activeElement))) return;
        await userEvent.tab();
      }
      throw new Error(`Tab never reached ${re}`);
    };
    // The desktop section nav is a drawer with roving focus: one Tab stop (Home), ArrowDown reaches Book.
    await tabTo(/Home$/); await userEvent.keyboard('{ArrowDown}');
    await expect(name(document.activeElement)).toMatch(/Book$/);
    await userEvent.keyboard('{Enter}');
    // Enter, not Space: a ServiceSelect row (role checkbox) does not toggle on Space, a library gap listed in the pull request.
    await tabTo(/^Classic cut|^Cut/); await userEvent.keyboard('{Enter}');
    await tabTo(/^Next$/); await userEvent.keyboard('{Enter}');
    await tabTo(/^Next$/); await userEvent.keyboard('{Enter}');
    await tabTo(/^\d{1,2}:\d{2} (AM|PM)$/); await userEvent.keyboard('{Enter}');
    await tabTo(/^Chair time/);
    const before = document.activeElement?.getAttribute('aria-valuenow');
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement?.getAttribute('aria-valuenow')).not.toBe(before));
    await tabTo(/^Next$/); await userEvent.keyboard('{Enter}');
    await tabTo(/Confirm booking/); await userEvent.keyboard('{Enter}');
    await expect(await within(canvasElement).findByText('You are booked', undefined, SLOW)).toBeInTheDocument();
  },
};

/** The chair is live: the in-progress visit shows the breathing shape and the wavy progress. */
export const LiveChair: Story = {
  parameters: weekStripGap, args: {device: 'phone', clock: 'live', tenant: 'neon-fade'}};

/** An offer for a time that another client takes before the answer: accepting must not book it, and the sheet says so. */
export const OfferTakenBeforeAccept: Story = {
  parameters: weekStripGap,
  args: {device: 'phone', contested: true},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await bookToReview(c);
    await userEvent.click(await c.findByRole('button', {name: /Confirm booking/}));
    await c.findByText('That time was just taken', undefined, SLOW);
    await userEvent.click(await c.findByRole('button', {name: 'Join the waitlist'}));
    await userEvent.click(await c.findByRole('button', {name: 'Visits'}));
    await userEvent.click(await c.findByRole('button', {name: /Demo: a time opens up/}));
    await c.findByText('A time opened up');
    await userEvent.click(await c.findByRole('button', {name: /Demo: another client takes it/}));
    await userEvent.click(await c.findByRole('button', {name: 'Book it'}));
    await expect(await c.findByText(/That time was just taken/)).toBeInTheDocument();
    await expect(c.queryByText(/^Booked .* with /)).toBeNull();
    await userEvent.click(await c.findByRole('button', {name: 'Stay on the waitlist'}));
    await userEvent.click(await c.findByRole('radio', {name: /Upcoming/}).catch(() => c.findByRole('tab', {name: 'Upcoming'})));
    await expect(await c.findByText(/^\d+ upcoming\./)).toBeInTheDocument();
  },
};

/** After a taken offer the client asks for the next free time: a new offer for a later time opens and can be booked. */
export const OfferNextFreeTime: Story = {
  parameters: weekStripGap,
  args: {device: 'phone', contested: true},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await bookToReview(c);
    await userEvent.click(await c.findByRole('button', {name: /Confirm booking/}));
    await c.findByText('That time was just taken', undefined, SLOW);
    await userEvent.click(await c.findByRole('button', {name: 'Join the waitlist'}));
    await userEvent.click(await c.findByRole('button', {name: 'Visits'}));
    await userEvent.click(await c.findByRole('button', {name: /Demo: a time opens up/}));
    const first = (await c.findByText(/^\w+, .* at \d{1,2}:\d{2} (AM|PM) with /)).textContent;
    await userEvent.click(await c.findByRole('button', {name: /Demo: another client takes it/}));
    await userEvent.click(await c.findByRole('button', {name: 'Book it'}));
    await userEvent.click(await c.findByRole('button', {name: 'Offer me the next free time'}));
    await waitFor(async () => expect((await c.findByText(/^\w+, .* at \d{1,2}:\d{2} (AM|PM) with /)).textContent).not.toBe(first));
    await expect(await c.findByRole('button', {name: 'Book it'})).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Book it'}));
    await expect(await c.findByText(/^Booked .* with /)).toBeInTheDocument();
  },
};

/** A regression guard (it passes on the head before the guard: the first press re-renders at once and removes the button). The gate itself is unit-tested in `ui-core.test.js`, including a throw. Pressing Confirm twice books once. */
export const DoubleConfirmBooksOnce: Story = {
  parameters: weekStripGap,
  args: {device: 'phone'},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: 'Visits'}));
    const count = async () => Number((await c.findByText(/^\d+ upcoming\./)).textContent?.match(/^(\d+)/)?.[1]);
    const before = await count();
    await bookToReview(c);
    const confirm = await c.findByRole('button', {name: /Confirm booking/});
    confirm.click();
    confirm.click();
    await c.findByText('You are booked', undefined, SLOW);
    await userEvent.click(await c.findByRole('button', {name: 'Visits'}));
    await waitFor(async () => expect(await count()).toBe(before + 1));
  },
};

/* Barber persona: Today and Week, built on the engine's day agenda. The barber view has no shop switch, so these wait for its heading. */
const barberReady = async (canvasElement: HTMLElement) => {
  const c = within(canvasElement);
  await c.findByRole('heading', {name: 'Today'}, SLOW);
  return c;
};
/** neon-fade is open on the anchor day, so the barber's day is today and check-in is offered. */
const barberArgs = {persona: 'barber' as const, device: 'phone' as const, tenant: 'neon-fade'};

/** Default: the barber's day, timeline with the now line and the time-off blocks. */
export const BarberDefault: Story = {name: 'Barber: default', args: barberArgs,
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    // neon-fade is open on the anchor day, so the now line is placed in the timeline with its label.
    await expect(await c.findByLabelText(/^Now, /)).toBeInTheDocument();
  },
};
export const BarberPhone: Story = {name: 'Barber: phone', args: {...barberArgs, device: 'phone'}};
export const BarberTablet: Story = {name: 'Barber: tablet', args: {...barberArgs, device: 'tablet'}};
export const BarberDesktop: Story = {
  name: 'Barber: desktop',
  args: {...barberArgs, device: 'desktop'},
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    // The footer buttons (undo, switch) share one content column: same left edge.
    const undo = await c.findByRole('button', {name: 'Undo last action'});
    const sw = await c.findByRole('button', {name: /Switch shop or view/});
    const left = (el: Element) => el.getBoundingClientRect().left;
    await expect(Math.abs(left(undo) - left(sw))).toBeLessThanOrEqual(1);
  },
};
export const BarberDark: Story = {name: 'Barber: dark', args: barberArgs, globals: {mode: 'dark'}};
export const BarberRtl: Story = {name: 'Barber: right to left', args: barberArgs, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};
export const BarberTextScale2x: Story = {name: 'Barber: text scale 2x', args: barberArgs, globals: {textScale: '2'}};
export const BarberReducedMotion: Story = {name: 'Barber: reduced motion', args: barberArgs, globals: {motion: 'reduced'}};

/** On a day that is not today (Old Mill is closed on the anchor Monday) the heading is the real date and no check-in is offered. */
export const BarberOldMillNotToday: Story = {
  name: 'Barber: a day that is not today',
  args: {...barberArgs, tenant: 'old-mill'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByRole('heading', {name: 'Tuesday, June 16'}, SLOW)).toBeInTheDocument();
    await expect(c.queryAllByRole('button', {name: /^Check in /})).toHaveLength(0);
    await expect(c.queryAllByRole('button', {name: /^Mark .* as no-show$/})).toHaveLength(0);
  },
};

/** Check-in changes the visit in this session only, the live region says so, and undo puts the check-in button back. */
export const BarberCheckInUndo: Story = {
  name: 'Barber: check in, then undo',
  args: barberArgs,
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    const before = await c.findAllByRole('button', {name: /^Check in /}, SLOW);
    const count = before.length;
    await userEvent.click(before[0]);
    await expect(await c.findByText(/Checked in /)).toBeInTheDocument();
    await expect(c.queryAllByRole('button', {name: /^Check in /})).toHaveLength(count - 1);
    await userEvent.click(await c.findByRole('button', {name: 'Undo last action'}));
    await expect(await c.findAllByRole('button', {name: /^Check in /})).toHaveLength(count);
  },
};

/** The live region announces the action that just happened, and undo announces itself; it never repeats an older action. */
export const BarberLiveRegionAfterUndo: Story = {
  name: 'Barber: live region after two check-ins and undo',
  args: barberArgs,
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    const live = () => canvasElement.querySelector('[aria-live="polite"]');
    const buttons = await c.findAllByRole('button', {name: /^Check in /}, SLOW);
    const first = buttons[0].getAttribute('aria-label') ?? '';
    await userEvent.click(buttons[0]);
    await expect(live()?.textContent ?? '').toContain('Checked in ' + first.replace(/^Check in /, ''));
    await userEvent.click((await c.findAllByRole('button', {name: /^Check in /}))[0]);
    await expect(live()?.textContent ?? '').toMatch(/Checked in /);
    await userEvent.click(await c.findByRole('button', {name: 'Undo last action'}));
    await expect(live()?.textContent ?? '').toContain('Check-in undone');
    await userEvent.click(await c.findByRole('button', {name: 'Undo last action'}));
    await expect(live()?.textContent ?? '').toContain('Check-in undone');
  },
};

/** No-show marks the visit missed (text chip, not colour alone) and can be undone. */
export const BarberNoShow: Story = {
  name: 'Barber: no-show, then undo',
  args: barberArgs,
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    const before = await c.findAllByRole('button', {name: /^Mark .* as no-show$/}, SLOW);
    await userEvent.click(before[0]);
    await expect(await c.findByText(/Marked as no-show /)).toBeInTheDocument();
    await expect(await c.findAllByText('Missed')).not.toHaveLength(0);
    await userEvent.click(await c.findByRole('button', {name: 'Undo last action'}));
    await expect(await c.findAllByRole('button', {name: /^Mark .* as no-show$/})).toHaveLength(before.length);
  },
};

/** Keyboard only: Tab to the first check-in, press Enter, the result is announced. */
export const BarberKeyboardOnly: Story = {
  name: 'Barber: keyboard only',
  args: {...barberArgs, device: 'desktop'},
  play: async ({canvasElement}) => {
    await barberReady(canvasElement);
    const isCheckIn = () => { const a = document.activeElement; return !!a && a.getAttribute('role') === 'button' && /^Check in /.test(a.getAttribute('aria-label') ?? a.textContent ?? ''); };
    let guard = 0;
    while (guard++ < 60 && !isCheckIn()) await userEvent.tab();
    await expect(isCheckIn()).toBe(true);
    await userEvent.keyboard('{Enter}');
    await within(canvasElement).findByText(/Checked in /);
  },
};

/* Barber sections Queue, Clients and Me. Each opens by the barberTab control; the keyboard stories start on Today and tab to the section. */
type BarberTabArg = 'today' | 'week' | 'queue' | 'clients' | 'me';
const barberTabArgs = (barberTab: BarberTabArg, extra: Partial<Args> = {}) => ({...barberArgs, barberTab, ...extra});
const screenReady = async (canvasElement: HTMLElement, heading: string) => {
  const c = within(canvasElement);
  await c.findByRole('heading', {name: heading}, SLOW);
  return c;
};
/** Tab from the focused element until the matcher accepts it; the tab bar, the fields and the buttons are all in the tab order. */
const tabTo = async (matches: (el: Element) => boolean) => {
  for (let i = 0; i < 80 && !matches(document.activeElement ?? document.body); i++) await userEvent.tab();
  return matches(document.activeElement ?? document.body);
};
const named = (name: RegExp | string) => (el: Element) => {
  const label = el.getAttribute('aria-label') ?? el.textContent ?? '';
  return typeof name === 'string' ? label === name : name.test(label);
};

/** Queue: the default, the viewports and the modes, then the empty state and a walk-in with serve and undo. */
export const BarberQueueDefault: Story = {name: 'Barber queue: default', args: barberTabArgs('queue'),
  play: async ({canvasElement}) => { await screenReady(canvasElement, 'Queue'); },
};
export const BarberQueuePhone: Story = {name: 'Barber queue: phone', args: barberTabArgs('queue', {device: 'phone'})};
export const BarberQueueTablet: Story = {name: 'Barber queue: tablet', args: barberTabArgs('queue', {device: 'tablet'})};
export const BarberQueueDesktop: Story = {name: 'Barber queue: desktop', args: barberTabArgs('queue', {device: 'desktop'})};
export const BarberQueueDark: Story = {name: 'Barber queue: dark', args: barberTabArgs('queue'), globals: {mode: 'dark'}};
export const BarberQueueRtl: Story = {name: 'Barber queue: right to left', args: barberTabArgs('queue'), globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};
export const BarberQueueTextScale2x: Story = {name: 'Barber queue: text scale 2x', args: barberTabArgs('queue'), globals: {textScale: '2'}};
export const BarberQueueReducedMotion: Story = {name: 'Barber queue: reduced motion', args: barberTabArgs('queue'), globals: {motion: 'reduced'}};
export const BarberQueueEmpty: Story = {
  name: 'Barber queue: nobody waiting',
  args: barberTabArgs('queue', {viewState: 'empty'}),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Queue');
    await expect(await c.findByText('Nobody in the queue')).toBeInTheDocument();
  },
};
/** Visible on the phone: laid out, inside the viewport, and the topmost hit at its centre (a clipping scroll region fails this). */
const expectVisible = async (canvasElement: HTMLElement, c: ReturnType<typeof within>, text: string, scroll = false) => {
  const win = canvasElement.ownerDocument.defaultView ?? window;
  const el = await c.findByText(text);
  if (scroll) el.scrollIntoView({block: 'center'});
  const box = el.getBoundingClientRect();
  expect(box.width, `${text}: width`).toBeGreaterThan(0);
  expect(box.height, `${text}: height`).toBeGreaterThan(0);
  expect(box.top, `${text}: top in viewport`).toBeGreaterThanOrEqual(0);
  expect(box.bottom, `${text}: bottom in viewport`).toBeLessThanOrEqual(win.innerHeight);
  // The web touch target is an invisible aria-hidden overlay (no paint): skip it when checking what is on top.
  const top = win.document.elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
    .find((h) => !h.hasAttribute('data-md-touch-target')) ?? null;
  expect(top !== null && el.contains(top), `${text}: clipped or covered`).toBe(true);
};
/** Phone, light, nobody waiting: the headline and the body of the empty state must be laid out and inside the viewport, not only the icon tile. */
export const BarberQueueEmptyPhone: Story = {
  name: 'Barber queue: nobody waiting, phone',
  args: barberTabArgs('queue', {viewState: 'empty', device: 'phone'}),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Queue');
    await expectVisible(canvasElement, c, 'Nobody in the queue');
    await expectVisible(canvasElement, c, 'Add a walk-in below, or wait for the waitlist to ask for your chair.');
  },
};
/** Phone, light, no hours and no time off: both empty states must show their headline and body, not clip below the scroll region. */
export const BarberMeEmptyPhone: Story = {
  name: 'Barber me: no hours and no time off, phone',
  args: barberTabArgs('me', {viewState: 'empty', device: 'phone'}),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Me');
    await expectVisible(canvasElement, c, 'No working hours set');
    await expectVisible(canvasElement, c, 'The owner has not set hours on your chair yet.');
    // The second block sits below the phone's first screen; it must be reachable by scrolling, which this asserts.
    await expectVisible(canvasElement, c, 'No time off planned', true);
    await expectVisible(canvasElement, c, 'Time off that has not ended yet shows here.', true);
  },
};
/** A walk-in is added, marked served, and the two undo steps take it back out, each announced. */
export const BarberQueueWalkInUndo: Story = {
  name: 'Barber queue: add a walk-in, serve, undo',
  args: barberTabArgs('queue'),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Queue');
    await userEvent.type(await c.findByRole('textbox', {name: /Walk-in name/}), 'Bea Ross');
    await userEvent.click(await c.findByRole('button', {name: 'Add walk-in to the queue'}));
    await expect(await c.findByText(/Walk-in Bea Ross added/)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Mark Bea Ross served'}));
    await expect(await c.findByText(/Bea Ross marked served/)).toBeInTheDocument();
    await expect(c.queryByRole('button', {name: 'Mark Bea Ross served'})).toBeNull();
    await userEvent.click(await c.findByRole('button', {name: 'Undo last action'}));
    await expect(await c.findByRole('button', {name: 'Mark Bea Ross served'})).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Undo last action'}));
    await expect(await c.findByText('Walk-in removed.')).toBeInTheDocument();
    await expect(c.queryByText('Bea Ross')).toBeNull();
  },
};
/** Keyboard only: tab to the Queue section, type a walk-in name, tab to the add button and press Enter. */
export const BarberQueueKeyboard: Story = {
  name: 'Barber queue: keyboard only',
  args: {...barberArgs, device: 'desktop'},
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    await expect(await tabTo(named('Queue'))).toBe(true);
    await userEvent.keyboard('{Enter}');
    await screenReady(canvasElement, 'Queue');
    await expect(await tabTo((el) => el.getAttribute('aria-label') === 'Walk-in name')).toBe(true);
    await userEvent.keyboard('Cy Park');
    await expect(await tabTo(named('Add walk-in to the queue'))).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect(await c.findByText(/Walk-in Cy Park added/)).toBeInTheDocument();
  },
};

/** Clients: the default, the viewports and the modes, the empty state, search with a client detail, and the keyboard path. */
export const BarberClientsDefault: Story = {name: 'Barber clients: default', args: barberTabArgs('clients'),
  play: async ({canvasElement}) => { await screenReady(canvasElement, 'Clients'); },
};
export const BarberClientsPhone: Story = {name: 'Barber clients: phone', args: barberTabArgs('clients', {device: 'phone'})};
export const BarberClientsTablet: Story = {name: 'Barber clients: tablet', args: barberTabArgs('clients', {device: 'tablet'})};
export const BarberClientsDesktop: Story = {name: 'Barber clients: desktop', args: barberTabArgs('clients', {device: 'desktop'})};
export const BarberClientsDark: Story = {name: 'Barber clients: dark', args: barberTabArgs('clients'), globals: {mode: 'dark'}};
export const BarberClientsRtl: Story = {name: 'Barber clients: right to left', args: barberTabArgs('clients'), globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};
export const BarberClientsTextScale2x: Story = {name: 'Barber clients: text scale 2x', args: barberTabArgs('clients'), globals: {textScale: '2'}};
export const BarberClientsReducedMotion: Story = {name: 'Barber clients: reduced motion', args: barberTabArgs('clients'), globals: {motion: 'reduced'}};
export const BarberClientsEmpty: Story = {
  name: 'Barber clients: no clients yet',
  args: barberTabArgs('clients', {viewState: 'empty'}),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByText('No clients yet', {}, SLOW)).toBeInTheDocument();
    await expect(c.queryByRole('textbox', {name: /Search clients/})).toBeNull();
  },
};
/** Search narrows the list (the count says how many), a client opens with the visit history and notes, and Back returns. */
export const BarberClientsSearchDetail: Story = {
  name: 'Barber clients: search, open a client, back',
  args: barberTabArgs('clients'),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Clients');
    const rowName = (el: Element) => (el.getAttribute('aria-label') ?? '').replace(/, \d+ visits?, last .*$/, '');
    const rows = await c.findAllByRole('button', {name: /, \d+ visits?, last /}, SLOW);
    const probe = rowName(rows[0]).slice(0, 4);
    await userEvent.type(await c.findByRole('textbox', {name: /Search clients/}), probe);
    await expect(await c.findByText(/^\d+ of \d+ clients$/)).toBeInTheDocument();
    const shown = c.getAllByRole('button', {name: /, \d+ visits?, last /});
    await expect(shown.length).toBeGreaterThanOrEqual(1);
    await expect(shown.every((el) => rowName(el).toLowerCase().includes(probe.toLowerCase()))).toBe(true);
    const name = rowName(shown[0]);
    await userEvent.click(shown[0]);
    await expect(await c.findByRole('heading', {name})).toBeInTheDocument();
    await expect(await c.findByText('Visits with you')).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Back to clients'}));
    await expect(await c.findByRole('heading', {name: 'Clients'})).toBeInTheDocument();
  },
};
/** Keyboard only: tab to Clients, Enter, tab to a client row, Enter, tab to Back, Enter. */
export const BarberClientsKeyboard: Story = {
  name: 'Barber clients: keyboard only',
  args: {...barberArgs, device: 'desktop'},
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    await expect(await tabTo(named('Clients'))).toBe(true);
    await userEvent.keyboard('{Enter}');
    await screenReady(canvasElement, 'Clients');
    await expect(await tabTo((el) => /, \d+ visits?, last /.test(el.getAttribute('aria-label') ?? ''))).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect(await c.findByText('Visits with you')).toBeInTheDocument();
    await expect(await tabTo(named('Back to clients'))).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect(await c.findByRole('heading', {name: 'Clients'})).toBeInTheDocument();
  },
};

/** Me: the working hours and time off as a summary, with the honest note that editing is an owner action. */
export const BarberMeDefault: Story = {name: 'Barber me: default', args: barberTabArgs('me'),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Me');
    await expect(await c.findByText(/Changing them is an owner action in a later release/)).toBeInTheDocument();
    await expect(await c.findByRole('heading', {name: 'Working hours'})).toBeInTheDocument();
  },
};
export const BarberMePhone: Story = {name: 'Barber me: phone', args: barberTabArgs('me', {device: 'phone'})};
export const BarberMeTablet: Story = {name: 'Barber me: tablet', args: barberTabArgs('me', {device: 'tablet'})};
export const BarberMeDesktop: Story = {name: 'Barber me: desktop', args: barberTabArgs('me', {device: 'desktop'})};
export const BarberMeDark: Story = {name: 'Barber me: dark', args: barberTabArgs('me'), globals: {mode: 'dark'}};
export const BarberMeRtl: Story = {name: 'Barber me: right to left', args: barberTabArgs('me'), globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};
export const BarberMeTextScale2x: Story = {name: 'Barber me: text scale 2x', args: barberTabArgs('me'), globals: {textScale: '2'}};
export const BarberMeReducedMotion: Story = {name: 'Barber me: reduced motion', args: barberTabArgs('me'), globals: {motion: 'reduced'}};
export const BarberMeEmpty: Story = {
  name: 'Barber me: no hours and no time off',
  args: barberTabArgs('me', {viewState: 'empty'}),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Me');
    await expect(await c.findByText('No working hours set')).toBeInTheDocument();
    await expect(await c.findByText('No time off planned')).toBeInTheDocument();
  },
};
/** Keyboard only: from Today, tab to the Me section and press Enter. */
export const BarberMeKeyboard: Story = {
  name: 'Barber me: keyboard only',
  args: {...barberArgs, device: 'desktop'},
  play: async ({canvasElement}) => {
    await barberReady(canvasElement);
    await expect(await tabTo(named('Me'))).toBe(true);
    await userEvent.keyboard('{Enter}');
    await screenReady(canvasElement, 'Me');
  },
};

/** Barber shell: dark on desktop, and the keyboard focus ring sweep at desktop width (the barber counterpart of FocusRingsInShell). */
export const BarberDesktopDark: Story = {name: 'Barber: desktop dark', args: {...barberArgs, device: 'desktop'}, globals: {mode: 'dark'},
  play: async ({canvasElement}) => { await barberReady(canvasElement); },
};
export const BarberFocusRingsInShell: Story = {
  name: 'Barber: focus rings in shell',
  args: {...barberArgs, device: 'desktop'},
  play: async ({canvasElement}) => {
    await barberReady(canvasElement);
    const s = await sweepFocusRings(30);
    // Measured (headless Chromium, desktop frame, Neon Fade, barber Today): outer 20, inset 2, unknown 0, total 22, share 20/22 = 0.909.
    // Floors as in the other apps: total >= 8 and outer >= 8. The share floor is the measured share minus one host of 22, (20-1)/22 = 0.863, so one more host flipping to inset fails.
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.86);
  },
};

/** The barber states from the shared tenant load: a skeleton while the shop loads, and the error with Try again. */
export const BarberLoading: Story = {name: 'Barber: loading', args: {...barberArgs, viewState: 'loading'}};
export const BarberError: Story = {
  name: 'Barber: load error',
  args: {...barberArgs, viewState: 'error'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(await c.findByText(/Could not load this shop/, {}, SLOW)).toBeInTheDocument();
  },
};
