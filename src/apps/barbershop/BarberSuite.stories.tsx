import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {expectTextInside} from '../../testing/expectTextInside';
import {rtlDirAndFlag} from '../../testing/rtlFrames';
import {View} from '../../rn';
import {AppFrame, appArgTypes, appParameters} from '../_shared';
import {BarberSuiteApp} from './features/shell/App';
import {Hero} from './features/ui/ui';
import {TenantTheme} from './tenants/theme';
import * as phone from './stories/phone';
import * as tablet from './stories/tablet';
import * as desktop from './stories/desktop';
import {Args, TENANTS, defaultArgs, ownerReady, ownerArgs, ownerSmoke, barberReady, barberArgs, barberTabArgs, frontArgs, frontSmoke, expectDrawnTextInName, SLOW} from './stories/support';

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

export const Default: Story = {};

export const Phone: Story = phone.Phone;

export const Tablet: Story = tablet.Tablet;

export const Desktop: Story = desktop.Desktop;

export const Gate: Story = phone.Gate;

export const FocusRingsInShell: Story = desktop.FocusRingsInShell;

export const OldMill: Story = phone.OldMill;

export const NeonFade: Story = phone.NeonFade;

export const GildedChair: Story = phone.GildedChair;

export const CornerCuts: Story = phone.CornerCuts;

export const BeardBladeLab: Story = phone.BeardBladeLab;

export const StudioNine: Story = phone.StudioNine;

/** A service row or tile, and the rows under the menu, say every word they draw (WCAG 2.5.3). */
export const ServiceRowNames: Story = {
  args: {device: 'phone', tenant: 'beard-blade-lab'},
  /* axe tags this rule experimental, so it is off unless a story asks for it. */
  parameters: {a11y: {config: {rules: [{id: 'label-content-name-mismatch', enabled: true}]}}},
  play: async ({canvas}) => {
    const about = await canvas.findByRole('button', {name: /^About the shop/}, SLOW);
    const services = await canvas.findAllByRole('button', {name: / min/}, SLOW);
    await expectDrawnTextInName([about, canvas.getByRole('button', {name: /^Notifications, /}), ...services]);
  },
};

/** The same for the tiles of the collage menu, priced in a currency with letters (A$). */
export const ServiceTileNames: Story = {...ServiceRowNames, args: {device: 'phone', tenant: 'studio-nine'}};

export const Dark: Story = {
  args: {device: 'phone', tenant: 'neon-fade'}, globals: {mode: 'dark'}};

export const HighContrast: Story = {args: {device: 'phone', tenant: 'gilded-chair'}, globals: {contrast: 'high'}};

export const Rtl: Story = {args: {device: 'phone'}, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};

export const TextScale2x: Story = {args: {device: 'phone'}, globals: {textScale: '2'}};

export const ReducedMotion: Story = {args: {device: 'phone'}, globals: {motion: 'reduced'}};

export const Loading: Story = phone.Loading;

export const NewClient: Story = phone.NewClient;

export const ErrorState: Story = phone.ErrorState;

/* ---- Front desk (floor, calendar, checkout, clients) ---- */
export const FrontDeskDefault: Story = desktop.FrontDeskDefault;

export const FrontDeskPhone: Story = phone.FrontDeskPhone;

/** 320dp wide, in a shop with a bold button label: a long action wraps inside its card instead of running off the screen. */
export const FrontDeskNarrow: Story = {
  args: {...frontArgs, device: 'phone', tenant: 'neon-fade'},
  render: (a) => <View testID="narrow" style={{width: 320, height: 640}}><BarberSuiteApp tenant={a.tenant} persona={a.persona} density={a.density} viewState={a.viewState} clock={a.clock} /></View>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const actions = await c.findAllByRole('button', {name: /as no-show$/}, {timeout: 15000});
    const edge = c.getByTestId('narrow').getBoundingClientRect().right - 28; // the page gutter plus the card's padding
    for (const action of actions) await expect(action.getBoundingClientRect().right).toBeLessThanOrEqual(edge + 0.5);
  },
};

/** 320dp wide with the section labels at twice their size: each label stays inside its own tab, on more rows. */
export const FrontDeskNarrowLargeText: Story = {
  ...FrontDeskNarrow,
  args: {...frontArgs, device: 'phone', tenant: 'old-mill'},
  play: async ({canvasElement}) => {
    const tabs = await within(canvasElement).findByRole('radiogroup', {name: 'Front desk sections'}, {timeout: 15000});
    await document.fonts.ready;
    /* Doubled font sizes, not the toolbar's zoom: zoom also scales the 320dp box, so nothing would run out of it. */
    for (const label of tabs.querySelectorAll<HTMLElement>('[role="radio"] *')) {
      if (label.children.length || !label.textContent) continue;
      const {fontSize, lineHeight} = getComputedStyle(label);
      Object.assign(label.style, {fontSize: `${parseFloat(fontSize) * 2}px`, lineHeight: `${parseFloat(lineHeight) * 2}px`});
    }
    await expectTextInside(tabs, '[role="radio"]');
  },
};

/** 320dp wide at normal text size: Floor, Calendar and Checkout share one row in equal parts, also with wide uppercase labels. */
export const FrontDeskNarrowTabs: Story = {
  ...FrontDeskNarrow,
  args: {...frontArgs, device: 'phone', tenant: 'gilded-chair'},
  play: async ({canvasElement}) => {
    const tabs = await within(canvasElement).findByRole('radiogroup', {name: 'Front desk sections'}, {timeout: 15000});
    await document.fonts.ready;
    const [floor, calendar, checkout] = within(tabs).getAllByRole('radio').map((tab) => tab.getBoundingClientRect());
    for (const tab of [calendar, checkout]) {
      await expect(tab.top).toBe(floor.top);
      await expect(Math.abs(tab.width - floor.width)).toBeLessThan(0.5);
    }
    await expectTextInside(tabs, '[role="radio"]');
  },
};

/** 320dp wide: the shop's shelf is the only place on this screen that names its products, so each name shows in full. */
export const ShelfNamesNarrow: Story = {
  args: {device: 'phone', tenant: 'beard-blade-lab'},
  render: FrontDeskNarrow.render,
  globals: {motion: 'full'},
  play: async ({canvasElement}) => {
    const shelf = await within(canvasElement).findByRole('list', {name: 'Products on the shelf'}, {timeout: 15000});
    await document.fonts.ready;
    /* The first frame has no measured width and draws fixed tiles whatever the layout, so let it settle. */
    await new Promise((done) => setTimeout(done, 300));
    const tiles = within(shelf).getAllByRole('listitem');
    await expect(tiles).toHaveLength(8);
    for (const tile of tiles) {
      tile.scrollIntoView({block: 'center', inline: 'start'});
      await waitFor(() => {
        const name = tile.querySelector<HTMLElement>('[dir="auto"]')!;
        const box = name.getBoundingClientRect();
        const strip = shelf.getBoundingClientRect();
        expect(name.scrollWidth, `${name.textContent}: cut`).toBeLessThanOrEqual(name.clientWidth);
        expect(getComputedStyle(name.parentElement!).opacity, `${name.textContent}: hidden`).toBe('1');
        expect(box.left, `${name.textContent}: left`).toBeGreaterThanOrEqual(strip.left - 0.5);
        expect(box.right, `${name.textContent}: right`).toBeLessThanOrEqual(strip.right + 0.5);
      });
    }
    await expect(within(shelf).getByText('Strong pomade')).toBeInTheDocument();
  },
};

export const FrontDeskTablet: Story = tablet.FrontDeskTablet;

export const FrontDeskDesktop: Story = desktop.FrontDeskDesktop;

export const FrontDeskDark: Story = {args: {...frontArgs, device: 'phone'}, globals: {mode: 'dark'}, play: frontSmoke};

export const FrontDeskRtl: Story = {args: {...frontArgs, device: 'phone'}, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag], play: frontSmoke};

export const FrontDeskTextScale2x: Story = {args: {...frontArgs, device: 'phone'}, globals: {textScale: '2'}, play: frontSmoke};

export const FrontDeskReducedMotion: Story = {args: {...frontArgs, device: 'phone'}, globals: {motion: 'reduced'}};

export const FrontDeskEmpty: Story = desktop.FrontDeskEmpty;

export const FrontDeskLoading: Story = desktop.FrontDeskLoading;

export const FrontDeskError: Story = desktop.FrontDeskError;

export const FrontDeskFocusRingsInShell: Story = desktop.FrontDeskFocusRingsInShell;

export const FrontDeskCheckInUndo: Story = desktop.FrontDeskCheckInUndo;

export const FrontDeskWalkIn: Story = desktop.FrontDeskWalkIn;

export const FrontDeskTakePaymentUndo: Story = desktop.FrontDeskTakePaymentUndo;

export const FrontDeskKeyboard: Story = desktop.FrontDeskKeyboard;

export const OwnerDefault: Story = desktop.OwnerDefault;

export const OwnerPhone: Story = phone.OwnerPhone;

export const OwnerTablet: Story = tablet.OwnerTablet;

export const OwnerDesktop: Story = desktop.OwnerDesktop;

export const OwnerDark: Story = {args: {...ownerArgs, device: 'phone'}, globals: {mode: 'dark'}, play: ownerSmoke};

export const OwnerRtl: Story = {args: {...ownerArgs, device: 'phone'}, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag], play: ownerSmoke};

export const OwnerTextScale2x: Story = {args: {...ownerArgs, device: 'phone'}, globals: {textScale: '2'}, play: ownerSmoke};

export const OwnerReducedMotion: Story = {args: {...ownerArgs, device: 'phone'}, globals: {motion: 'reduced'}};

export const OwnerEmpty: Story = desktop.OwnerEmpty;

export const OwnerLoading: Story = desktop.OwnerLoading;

export const OwnerError: Story = desktop.OwnerError;

export const OwnerFocusRingsInShell: Story = desktop.OwnerFocusRingsInShell;

export const OwnerPulseKpis: Story = desktop.OwnerPulseKpis;

export const OwnerSectionSwitch: Story = desktop.OwnerSectionSwitch;

export const OwnerKeyboardSections: Story = desktop.OwnerKeyboardSections;

export const OwnerArrowKeys: Story = desktop.OwnerArrowKeys;

export const OwnerCalendarDays: Story = desktop.OwnerCalendarDays;

export const OwnerCrmFilter: Story = desktop.OwnerCrmFilter;

export const OwnerTeamInviteSample: Story = desktop.OwnerTeamInviteSample;

export const OwnerMoneyEstimates: Story = desktop.OwnerMoneyEstimates;

export const OwnerMoneyKeyboardScroll: Story = desktop.OwnerMoneyKeyboardScroll;

export const OwnerReviewsKeyboardScroll: Story = desktop.OwnerReviewsKeyboardScroll;
export const OwnerReviewsKeyboardScrollDesktop: Story = desktop.OwnerReviewsKeyboardScrollDesktop;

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

export const PersonaSwitch: Story = phone.PersonaSwitch;

export const TenantSwitch: Story = phone.TenantSwitch;

export const CancelWithFeeAndUndo: Story = phone.CancelWithFeeAndUndo;

export const CancelFree: Story = phone.CancelFree;

export const KeyboardOnly: Story = desktop.KeyboardOnly;

export const BookingHappyPath: Story = phone.BookingHappyPath;

export const SlotConflictThenWaitlist: Story = phone.SlotConflictThenWaitlist;

export const KeyboardBooking: Story = desktop.KeyboardBooking;

export const LiveChair: Story = phone.LiveChair;

export const OfferTakenBeforeAccept: Story = phone.OfferTakenBeforeAccept;

export const OfferNextFreeTime: Story = phone.OfferNextFreeTime;
/** Leaving the waitlist: Book no longer says the client is on it. */
export const LeaveWaitlistThenBook: Story = phone.LeaveWaitlistThenBook;
/** Accepting an offer takes the client off the list: Book no longer says they are on it. */
export const AcceptOfferThenBook: Story = phone.AcceptOfferThenBook;
/** Undo after accepting an offer restores the waitlist entry and removes the booking. */
export const AcceptOfferThenUndo: Story = phone.AcceptOfferThenUndo;

export const DoubleConfirmBooksOnce: Story = phone.DoubleConfirmBooksOnce;

export const BarberDefault: Story = phone.BarberDefault;

export const BarberPhone: Story = phone.BarberPhone;

export const BarberTablet: Story = tablet.BarberTablet;

export const BarberDesktop: Story = desktop.BarberDesktop;

export const BarberDark: Story = {name: 'Barber: dark', args: barberArgs, globals: {mode: 'dark'}};

export const BarberRtl: Story = {name: 'Barber: right to left', args: barberArgs, globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};

export const BarberTextScale2x: Story = {name: 'Barber: text scale 2x', args: barberArgs, globals: {textScale: '2'}};

export const BarberReducedMotion: Story = {name: 'Barber: reduced motion', args: barberArgs, globals: {motion: 'reduced'}};

export const BarberOldMillNotToday: Story = phone.BarberOldMillNotToday;

export const BarberCheckInUndo: Story = phone.BarberCheckInUndo;

export const BarberLiveRegionAfterUndo: Story = phone.BarberLiveRegionAfterUndo;

export const BarberNoShow: Story = phone.BarberNoShow;

export const BarberKeyboardOnly: Story = desktop.BarberKeyboardOnly;

export const BarberQueueDefault: Story = phone.BarberQueueDefault;

export const BarberQueuePhone: Story = phone.BarberQueuePhone;

export const BarberQueueTablet: Story = tablet.BarberQueueTablet;

export const BarberQueueDesktop: Story = desktop.BarberQueueDesktop;

export const BarberQueueDark: Story = {name: 'Barber queue: dark', args: barberTabArgs('queue'), globals: {mode: 'dark'}};

export const BarberQueueRtl: Story = {name: 'Barber queue: right to left', args: barberTabArgs('queue'), globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};

export const BarberQueueTextScale2x: Story = {name: 'Barber queue: text scale 2x', args: barberTabArgs('queue'), globals: {textScale: '2'}};

export const BarberQueueReducedMotion: Story = {name: 'Barber queue: reduced motion', args: barberTabArgs('queue'), globals: {motion: 'reduced'}};

export const BarberQueueEmpty: Story = phone.BarberQueueEmpty;

export const BarberQueueEmptyPhone: Story = phone.BarberQueueEmptyPhone;

export const BarberMeEmptyPhone: Story = phone.BarberMeEmptyPhone;

export const BarberQueueWalkInUndo: Story = phone.BarberQueueWalkInUndo;

export const BarberQueueKeyboard: Story = desktop.BarberQueueKeyboard;

export const BarberClientsDefault: Story = phone.BarberClientsDefault;

export const BarberClientsPhone: Story = phone.BarberClientsPhone;

export const BarberClientsTablet: Story = tablet.BarberClientsTablet;

export const BarberClientsDesktop: Story = desktop.BarberClientsDesktop;

export const BarberClientsDark: Story = {name: 'Barber clients: dark', args: barberTabArgs('clients'), globals: {mode: 'dark'}};

export const BarberClientsRtl: Story = {name: 'Barber clients: right to left', args: barberTabArgs('clients'), globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};

export const BarberClientsTextScale2x: Story = {name: 'Barber clients: text scale 2x', args: barberTabArgs('clients'), globals: {textScale: '2'}};

export const BarberClientsReducedMotion: Story = {name: 'Barber clients: reduced motion', args: barberTabArgs('clients'), globals: {motion: 'reduced'}};

export const BarberClientsEmpty: Story = phone.BarberClientsEmpty;

export const BarberClientsSearchDetail: Story = phone.BarberClientsSearchDetail;

export const BarberClientsKeyboard: Story = desktop.BarberClientsKeyboard;

export const BarberMeDefault: Story = phone.BarberMeDefault;

export const BarberMePhone: Story = phone.BarberMePhone;

export const BarberMeTablet: Story = tablet.BarberMeTablet;

export const BarberMeDesktop: Story = desktop.BarberMeDesktop;

export const BarberMeDark: Story = {name: 'Barber me: dark', args: barberTabArgs('me'), globals: {mode: 'dark'}};

export const BarberMeRtl: Story = {name: 'Barber me: right to left', args: barberTabArgs('me'), globals: {direction: 'rtl'}, decorators: [rtlDirAndFlag]};

export const BarberMeTextScale2x: Story = {name: 'Barber me: text scale 2x', args: barberTabArgs('me'), globals: {textScale: '2'}};

export const BarberMeReducedMotion: Story = {name: 'Barber me: reduced motion', args: barberTabArgs('me'), globals: {motion: 'reduced'}};

export const BarberMeEmpty: Story = phone.BarberMeEmpty;

export const BarberMeKeyboard: Story = desktop.BarberMeKeyboard;

/** Barber shell: dark on desktop, and the keyboard focus ring sweep at desktop width (the barber counterpart of FocusRingsInShell). */
export const BarberDesktopDark: Story = {name: 'Barber: desktop dark', args: {...barberArgs, device: 'desktop'}, globals: {mode: 'dark'},
  play: async ({canvasElement}) => { await barberReady(canvasElement); },
};

export const BarberFocusRingsInShell: Story = desktop.BarberFocusRingsInShell;

export const BarberLoading: Story = phone.BarberLoading;

export const BarberError: Story = phone.BarberError;

/** Mode `Both` puts two heroes on one page. `url(#id)` takes the first element with that id, so each needs its own gradient. */
export const HeroGradientsLightAndDark: Story = {
  tags: ['!autodocs'],
  globals: {mode: 'both'},
  parameters: {controls: {disable: true}},
  /* The hero with a gradient is the `numerals` art, Neon Fade's. */
  render: () => (
    <TenantTheme slug="neon-fade">
      <Hero><View /></Hero>
    </TenantTheme>
  ),
  play: async ({canvasElement}) => {
    const rects = await waitFor(() => {
      const found = canvasElement.querySelectorAll('rect[fill^="url("]');
      expect(found).toHaveLength(2);
      return Array.from(found);
    }, {timeout: 5000});
    for (const rect of rects) {
      const id = /url\(["']?#([^"')]+)/.exec(rect.getAttribute('fill')!)![1]!;
      await expect(rect.closest('svg')!.contains(document.getElementById(id))).toBe(true);
    }
  },
};
