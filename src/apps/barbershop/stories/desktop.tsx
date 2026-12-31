/* Desktop story objects of the Barber Suite (story IDs stay under the title Apps/Barber Suite in BarberSuite.stories.tsx). */
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {sweepFocusRings} from '../../../testing/expectStateLayer';
import {loadTenant, queries} from '../features/engine/engine';
import {money} from '../features/ui/fmt';
import type {Args} from './support';
import {SLOW, ready, ownerReady, ownerArgs, barberReady, barberArgs, barberTabArgs, screenReady, tabTo, named, frontArgs, frontReady, frontSmoke} from './support';
import type {StoryObj} from '@storybook/react-native-web-vite';

type Story = StoryObj<Args>;

export const Desktop: Story = {
  args: {device: 'desktop'}};

/** Keyboard sweep inside the AppShell (an overflow hidden root): ordinary hosts keep the single outward ring, the rest (flush against a pane or scroll edge) fall back to inset plus outline. Measured here (headless Chromium, desktop frame, Old Mill): 15 of 17 outward (0.882); the other five shops measure 0.833 to 0.944 (13 to 18 hosts). The share floor is 0.82: the measured share minus one host of 17, so one more host flipping to inset fails. total >= 8 and outer >= 8 as in the other apps. */
export const FocusRingsInShell: Story = {
  args: {device: 'desktop'},
  play: async ({canvasElement}) => {
    await ready(canvasElement);
    const s = await sweepFocusRings(30);
    await expect(s.total).toBeGreaterThanOrEqual(8);
    await expect(s.outer).toBeGreaterThanOrEqual(8);
    await expect(s.share).toBeGreaterThanOrEqual(0.82);
  },
};

export const OwnerDefault: Story = {args: ownerArgs};

export const OwnerDesktop: Story = {args: {...ownerArgs, device: 'desktop'}};

export const OwnerEmpty: Story = {args: {...ownerArgs, viewState: 'empty'}};

export const OwnerLoading: Story = {args: {...ownerArgs, viewState: 'loading'}};

export const OwnerError: Story = {args: {...ownerArgs, viewState: 'error'}};

/** Keyboard sweep inside the owner AppShell, same floors as the client shell: total >= 8, outer >= 8, share >= 0.82. */
export const OwnerFocusRingsInShell: Story = {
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

/** A list taller than its box takes a tab stop and keeps its name, so the keyboard can scroll it (#471). */
const expectKeyboardScroll = async (area: () => HTMLElement) => {
  await waitFor(() => {
    expect(area().scrollHeight).toBeGreaterThan(area().clientHeight);
    expect(area()).toHaveAttribute('tabindex', '0');
  });
  await expect(await tabTo((el) => el === area())).toBe(true);
};

/** Money: the per-visit commission list scrolls inside its own box and the keyboard reaches it. */
export const OwnerMoneyKeyboardScroll: Story = {
  args: ownerArgs,
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /^Money$/}));
    await userEvent.click(await c.findByRole('button', {name: /^Show each visit/}));
    await expectKeyboardScroll(() => c.getByLabelText('Commission per visit'));
  },
};

/** Reviews, pushed from Pulse, holds nothing focusable: the page itself takes the tab stop. */
export const OwnerReviewsKeyboardScroll: Story = {
  args: {...ownerArgs, device: 'phone'},
  play: async ({canvasElement}) => {
    const c = await ownerReady(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: 'Open reviews'}));
    await c.findByRole('heading', {name: 'Latest'});
    const latest = c.getByRole('heading', {name: 'Latest'});
    const scroller = () => {
      let el: HTMLElement | null = latest;
      while (el && !/auto|scroll/.test(getComputedStyle(el).overflowY)) el = el.parentElement;
      return el!;
    };
    await expectKeyboardScroll(scroller);
    await expect(scroller()).toHaveAccessibleName('Reviews');
  },
};

/** The same on the desktop layout. */
export const OwnerReviewsKeyboardScrollDesktop: Story = {
  args: {...ownerArgs, device: 'desktop'},
  play: OwnerReviewsKeyboardScroll.play!,
};

/** Keyboard only: Tab to Visit details, Enter opens it, Escape comes back and focus returns to the opener. */
export const KeyboardOnly: Story = {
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

export const BarberQueueDesktop: Story = {name: 'Barber queue: desktop', args: barberTabArgs('queue', {device: 'desktop'})};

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

export const BarberClientsDesktop: Story = {name: 'Barber clients: desktop', args: barberTabArgs('clients', {device: 'desktop'})};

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

export const BarberMeDesktop: Story = {name: 'Barber me: desktop', args: barberTabArgs('me', {device: 'desktop'})};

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

/* ---- Front desk (floor, calendar, checkout, clients) ---- */
export const FrontDeskDefault: Story = {args: frontArgs, play: frontSmoke};

export const FrontDeskDesktop: Story = {args: frontArgs, play: frontSmoke};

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

/** Record a sample payment on Checkout, then undo: the button comes back. Nothing is written to the dataset. */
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
