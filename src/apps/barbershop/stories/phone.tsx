/* Phone story objects of the Barber Suite (story IDs stay under the title Apps/Barber Suite in BarberSuite.stories.tsx). */
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {Animated, Easing} from '../../../rn';
import {easing, type EasingName} from '../../../theme/easing.js';
import {identityOf} from '../tenants/identity';
import type {Args} from './support';
import {SLOW, ready, skin, ownerArgs, bookToReview, barberReady, barberArgs, barberTabArgs, screenReady, expectVisible, frontArgs, frontSmoke} from './support';
import type {StoryObj} from '@storybook/react-native-web-vite';

type Story = StoryObj<Args>;

export const Phone: Story = {args: {device: 'phone'}};

/** The role gate, outside the shell. */
export const Gate: Story = {args: {persona: 'gate', device: 'phone'}};

/** Each shop is a different design: its own colour, corner language, type, hero art and motion. */
export const OldMill: Story = {args: {tenant: 'old-mill', device: 'phone'}};

export const NeonFade: Story = {args: {tenant: 'neon-fade', device: 'phone'}};

export const GildedChair: Story = {args: {tenant: 'gilded-chair', device: 'phone'}};

export const CornerCuts: Story = {args: {tenant: 'corner-cuts', device: 'phone'}};

export const BeardBladeLab: Story = {args: {tenant: 'beard-blade-lab', device: 'phone'}};

export const StudioNine: Story = {args: {tenant: 'studio-nine', device: 'phone'}};

export const Loading: Story = {args: {device: 'phone', viewState: 'loading'}};

export const NewClient: Story = {
  args: {device: 'phone', viewState: 'empty'}};

export const ErrorState: Story = {args: {device: 'phone', viewState: 'error'}};

export const OwnerPhone: Story = {args: {...ownerArgs, device: 'phone'}};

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

/** Records the configs given to `Animated.timing`. */
function recordTimings() {
  const animated = Animated as any;
  const original = animated.timing;
  const configs: any[] = [];
  animated.timing = (value: unknown, config: any) => { configs.push(config); return original(value, config); };
  return {configs, restore: () => { animated.timing = original; }};
}
const expectCurve = async (config: {easing?: (t: number) => number}, name: EasingName) => {
  await expect(config.easing, `timed with no easing, expected ${name}`).toBeDefined();
  const curve = easing(name, Easing);
  for (const t of [0.2, 0.5, 0.8]) await expect(config.easing!(t)).toBeCloseTo(curve(t), 5);
};

/** Tenant switch: colour variable and corner radius really change, the curtain lifts, the new shop is on screen. */
export const TenantSwitch: Story = {
  args: {device: 'phone'},
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    const before = skin(canvasElement);
    await expect(before.tenant).toBe('old-mill');
    await userEvent.click(await c.findByRole('button', {name: /Switch shop or view/}));
    await userEvent.click(await c.findByRole('radio', {name: /Neon Fade Studio/}));
    const probe = recordTimings();
    try {
      await userEvent.click(await c.findByRole('button', {name: /Open Neon Fade Studio/}));
      await waitFor(() => expect(skin(canvasElement).tenant).toBe('neon-fade'), {timeout: 15000});
      /* The curtain lifts after it has covered the screen: it leaves, so it accelerates. */
      const curtainFade = Math.round(identityOf('neon-fade').motion.curtainMs * 0.45);
      const lift = await waitFor(() => {
        const found = probe.configs.find((t) => t.duration === curtainFade && t.toValue === 0);
        expect(found).toBeDefined();
        return found;
      });
      await expectCurve(lift, 'standardAccelerate');
    } finally {
      probe.restore();
    }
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
  args: {device: 'phone', contested: true},
  play: async ({canvasElement}) => {
    const c = await ready(canvasElement);
    await bookToReview(c);
    await userEvent.click(await c.findByRole('button', {name: /Confirm booking/}));
    await expect(await c.findByText('That time was just taken', undefined, SLOW)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Join the waitlist'}));
    await expect(await c.findByText('You are on the waitlist')).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Visits'}));
    await expect(await c.findByText(/Number \d+ in line/)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: /Demo: a time opens up/}));
    await expect(await c.findByText('A time opened up')).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Book it'}));
    await expect(await c.findByText(/^Booked .* with /)).toBeInTheDocument();
  },
};

/** Joins the waitlist from a taken time and goes to Visits. */
async function joinFromTakenSlot(canvasElement: HTMLElement) {
  const c = await ready(canvasElement);
  await bookToReview(c);
  await userEvent.click(await c.findByRole('button', {name: /Confirm booking/}));
  await c.findByText('That time was just taken', undefined, SLOW);
  await userEvent.click(await c.findByRole('button', {name: 'Join the waitlist'}));
  await expect(await c.findByText(/You are number \d+ in line/)).toBeInTheDocument();
  await userEvent.click(await c.findByRole('button', {name: 'Visits'}));
  return c;
}

/** Back on Book after leaving the list: the time is still taken, and nothing may say the client is in line. */
async function expectNotOnTheList(c: Awaited<ReturnType<typeof joinFromTakenSlot>>) {
  await userEvent.click(await c.findByRole('button', {name: 'Book'}));
  await expect(await c.findByText('That time was just taken')).toBeInTheDocument();
  await expect(c.queryByText('You are on the waitlist')).toBeNull();
  await expect(c.queryByText(/in line/)).toBeNull();
  await expect(await c.findByRole('button', {name: 'Join the waitlist'})).toBeInTheDocument();
}

export const LeaveWaitlistThenBook: Story = {
  args: {device: 'phone', contested: true},
  play: async ({canvasElement}) => {
    const c = await joinFromTakenSlot(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: 'Leave the waitlist'}));
    await expectNotOnTheList(c);
  },
};

/** Accepting the offer books the waited-for visit, so the taken step is over: Book starts again. */
export const AcceptOfferThenBook: Story = {
  args: {device: 'phone', contested: true},
  play: async ({canvasElement}) => {
    const c = await joinFromTakenSlot(canvasElement);
    await userEvent.click(await c.findByRole('button', {name: /Demo: a time opens up/}));
    await userEvent.click(await c.findByRole('button', {name: 'Book it'}));
    await c.findByText(/^Booked .* with /);
    await userEvent.click(await c.findByRole('button', {name: 'Book'}));
    await expect(await c.findByText('Pick your services')).toBeInTheDocument();
    /* The service picked before the waitlist is still selected. */
    await expect((await c.findAllByRole('checkbox'))[0]).toBeChecked();
    await expect(c.queryByText('That time was just taken')).toBeNull();
    await expect(c.queryByText(/in line/)).toBeNull();
    await expect(c.queryByRole('button', {name: 'Join the waitlist'})).toBeNull();
  },
};

/** Undo after accepting an offer gives back the place on the waitlist and takes the booking away. */
export const AcceptOfferThenUndo: Story = {
  args: {device: 'phone', contested: true},
  play: async ({canvasElement}) => {
    const c = await joinFromTakenSlot(canvasElement);
    const place = (await c.findByText(/Number \d+ in line/)).textContent!;
    await userEvent.click(await c.findByRole('button', {name: /Demo: a time opens up/}));
    await userEvent.click(await c.findByRole('button', {name: 'Book it'}));
    const upcoming = Number((await c.findByText(/^\d+ upcoming\./)).textContent!.split(' ')[0]);
    await userEvent.click(await c.findByRole('button', {name: 'Undo'}));
    await expect(await c.findByText(place)).toBeInTheDocument();
    await expect(c.queryByText(/^Booked .* with /)).toBeNull();
    await userEvent.click(await c.findByRole('tab', {name: 'Upcoming'}));
    await expect(await c.findByText(`${upcoming - 1} upcoming.`)).toBeInTheDocument();
    await userEvent.click(await c.findByRole('button', {name: 'Book'}));
    await expect(await c.findByText('You are on the waitlist')).toBeInTheDocument();
  },
};

/** The chair is live: the in-progress visit shows the breathing shape and the wavy progress. */
export const LiveChair: Story = {
  args: {device: 'phone', clock: 'live', tenant: 'neon-fade'},
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const probe = recordTimings();
    try {
      const c = await ready(canvasElement);
      await userEvent.click(await c.findByRole('button', {name: /Visit details/}));
      await c.findByText('In the chair now', undefined, SLOW);
      const breaths = await waitFor(() => {
        const found = probe.configs.filter((t) => t.duration === 1400);
        expect(found.length).toBeGreaterThanOrEqual(2);
        return found.slice(0, 2);
      });
      for (const breath of breaths) await expectCurve(breath, 'standard');
    } finally {
      probe.restore();
    }
  },
};

/** An offer for a time that another client takes before the answer: accepting must not book it, and the sheet says so. */
export const OfferTakenBeforeAccept: Story = {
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

/** Default: the barber's day, timeline with the now line and the time-off blocks. */
export const BarberDefault: Story = {name: 'Barber: default', args: barberArgs,
  play: async ({canvasElement}) => {
    const c = await barberReady(canvasElement);
    // neon-fade is open on the anchor day, so the now line is placed in the timeline with its label.
    await expect(await c.findByLabelText(/^Now, /)).toBeInTheDocument();
  },
};

export const BarberPhone: Story = {name: 'Barber: phone', args: {...barberArgs, device: 'phone'}};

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

/** Queue: the default, the viewports and the modes, then the empty state and a walk-in with serve and undo. */
export const BarberQueueDefault: Story = {name: 'Barber queue: default', args: barberTabArgs('queue'),
  play: async ({canvasElement}) => { await screenReady(canvasElement, 'Queue'); },
};

export const BarberQueuePhone: Story = {name: 'Barber queue: phone', args: barberTabArgs('queue', {device: 'phone'})};

export const BarberQueueEmpty: Story = {
  name: 'Barber queue: nobody waiting',
  args: barberTabArgs('queue', {viewState: 'empty'}),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Queue');
    await expect(await c.findByText('Nobody in the queue')).toBeInTheDocument();
  },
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

/** Clients: the default, the viewports and the modes, the empty state, search with a client detail, and the keyboard path. */
export const BarberClientsDefault: Story = {name: 'Barber clients: default', args: barberTabArgs('clients'),
  play: async ({canvasElement}) => { await screenReady(canvasElement, 'Clients'); },
};

export const BarberClientsPhone: Story = {name: 'Barber clients: phone', args: barberTabArgs('clients', {device: 'phone'})};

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

/** Me: the working hours and time off as a summary, with the honest note that editing is an owner action. */
export const BarberMeDefault: Story = {name: 'Barber me: default', args: barberTabArgs('me'),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Me');
    await expect(await c.findByText(/Changing them is an owner action in a later release/)).toBeInTheDocument();
    await expect(await c.findByRole('heading', {name: 'Working hours'})).toBeInTheDocument();
  },
};

export const BarberMePhone: Story = {name: 'Barber me: phone', args: barberTabArgs('me', {device: 'phone'})};

export const BarberMeEmpty: Story = {
  name: 'Barber me: no hours and no time off',
  args: barberTabArgs('me', {viewState: 'empty'}),
  play: async ({canvasElement}) => {
    const c = await screenReady(canvasElement, 'Me');
    await expect(await c.findByText('No working hours set')).toBeInTheDocument();
    await expect(await c.findByText('No time off planned')).toBeInTheDocument();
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

export const FrontDeskPhone: Story = {args: {...frontArgs, device: 'phone'}, play: frontSmoke};
