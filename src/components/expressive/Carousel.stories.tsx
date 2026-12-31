import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Pressable, Text, View} from 'react-native';
import {useTheme} from '../../theme/ThemeContext';
import {Carousel, CenteredHeroCarousel, UncontainedCarousel} from './Carousel';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {expect, fn, spyOn, userEvent, waitFor, within} from 'storybook/test';

const tile = (c: string) => <View style={{flex: 1, backgroundColor: c}} />;
const items = [
  {key: 'a', label: 'Mountain trail', supporting: '12 km hike', media: tile('#8fb996')},
  {key: 'b', label: 'Harbor sunrise', supporting: 'Golden hour', media: tile('#f4d58d')},
  {key: 'c', label: 'City lights', supporting: 'Night walk', media: tile('#9db4d9')},
  {key: 'd', label: 'Desert dunes', supporting: 'Day trip', media: tile('#e6b8a2')},
  {key: 'e', label: 'Quiet forest', supporting: 'Weekend', media: tile('#b5d6b2')},
];

const meta = {
  title: 'Expressive/Carousel',
  tags: ['autodocs'],
  component: Carousel,
  args: {items, variant: 'multi-browse', label: 'Travel ideas'},
  argTypes: {
    variant: {control: 'select', options: ['multi-browse', 'hero', 'uncontained']},
    layout: {control: 'inline-radio', options: ['fixed', 'keylines'], table: {defaultValue: {summary: 'keylines'}}, if: {arg: 'variant', eq: 'multi-browse'}},
    onSelect: {action: 'select'},
  },
} satisfies Meta<typeof Carousel>;

export default meta;
type Story = StoryObj<typeof meta>;

/* A strip of a given width, with `layout` left unset: large, medium and 56dp small items from edge to edge. */
const byDefault = (stripWidth: number): Story => ({
  render: (args) => <View style={{width: stripWidth}}><Carousel {...args} /></View>,
  play: async ({canvasElement}) => {
    const list = scroller(canvasElement);
    const tiles = () => [...canvasElement.querySelectorAll('[role="listitem"]')];
    await expect(list.clientWidth).toBe(stripWidth);
    await waitFor(() => expect(width(tiles()[2])).toBe(56));
    const [large, medium] = tiles().map(width);
    await expect(large).toBeGreaterThan(medium);
    await expect(medium).toBeGreaterThan(56);
    await expect(Math.round(tiles()[2].getBoundingClientRect().right)).toBe(Math.round(list.getBoundingClientRect().right) - 2);
    /* A scroll that stops between two keyline stops settles on one. */
    list.scrollLeft = (large + 8) * 0.8;
    await waitFor(() => expect(Math.abs(list.scrollLeft - (large + 8))).toBeLessThanOrEqual(1));
  },
});

export const Default: Story = {};
/** Multi-browse draws the keyline layout unless `layout="fixed"` is set. */
export const DefaultAt320: Story = byDefault(320);
export const DefaultAt412: Story = byDefault(412);
export const Hero: Story = {args: {variant: 'hero'}};
export const Uncontained: Story = {args: {variant: 'uncontained'}};
export const HeroHelper: Story = {render: (args) => <CenteredHeroCarousel {...args} />};
export const UncontainedHelper: Story = {render: (args) => <UncontainedCarousel {...args} />};
const captionsOnly = items.map(({media, ...r}) => r);

/* A phone-wide strip where `layout` is left unset: every tile keeps one width and shows its caption. */
const keepsCaptions = (args: Partial<React.ComponentProps<typeof Carousel>>): Story => ({
  args,
  argTypes: {layout: {control: false}},
  render: (a) => <View style={{width: 360}}><Carousel {...a} /></View>,
  play: async ({canvasElement}) => {
    /* Keylines need the measured width, so give the layout time to report it before reading the items. */
    await new Promise((done) => setTimeout(done, 300));
    await expect([...canvasElement.querySelectorAll('[role="listitem"]')].map(width)).toEqual(Array(5).fill(240));
    for (const {label} of items) {
      const caption = within(canvasElement).getByText(label).parentElement!;
      await expect(getComputedStyle(caption).opacity).toBe('1');
    }
  },
});

/** A small keyline item has room for media only, so a strip with a caption-only item keeps the fixed widths. */
export const CaptionOnly: Story = keepsCaptions({items: captionsOnly});
/** The same with `onSelect`: no button is left with nothing to see. */
export const CaptionOnlySelectable: Story = keepsCaptions({items: captionsOnly, onSelect: fn()});
/** One item without media is enough. */
export const MixedMedia: Story = keepsCaptions({items: items.map((it, i) => (i === 2 ? captionsOnly[i]! : it))});
/** Each item shows hover, press and focus with a state layer shaped like the tile (extraLarge, 28dp) (#211). */
export const StateLayers: Story = {
  args: {items: captionsOnly, onSelect: fn()},
  argTypes: {layout: {control: false}},
  play: async ({canvasElement, args}) => {
    const first = canvasElement.querySelector<HTMLElement>('[role="listitem"] [role="button"]')!;
    await expectStateLayers(first, {radius: 28});
    /* The caption sits on the scrim, which is no longer click-through: a click there still selects the item. */
    (args.onSelect as ReturnType<typeof fn>).mockClear();
    await userEvent.click([...first.querySelectorAll<HTMLElement>('div[dir="auto"]')][0]);
    await expect(args.onSelect).toHaveBeenCalledTimes(1);
  },
};

/** Without `onSelect` the tiles are content, not controls: no button role and no Tab stop, so nothing is announced as actionable. */
export const NotSelectable: Story = {
  args: {onSelect: undefined},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(c.getAllByRole('listitem')).toHaveLength(5);
    await expect(c.queryAllByRole('button')).toHaveLength(0);
    await expect(canvasElement.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
    await expect(c.getByText('Mountain trail')).toBeVisible();
    // No stray source text (a JSX comment written as a bare child) inside the tiles: on native it would throw.
    await expect(canvasElement.textContent).not.toContain('/*');
  },
};

/** With `onSelect` every tile stays a button named by its caption. */
export const Selectable: Story = {
  args: {onSelect: fn()},
  play: async ({canvasElement, args}) => {
    const tile = within(canvasElement).getByRole('button', {name: /Harbor sunrise/});
    await userEvent.click(tile);
    await expect(args.onSelect).toHaveBeenCalledWith(items[1], 1);
    await expect(canvasElement.textContent).not.toContain('/*');
  },
};

/* The scrolling element: react-native-web puts the list role on the ScrollView's own node. */
const scroller = (root: HTMLElement) => root.querySelector<HTMLElement>('[role="list"]')!;

/**
 * Multi-browse and hero snap: a scroll that stops between two items settles on an item's leading edge
 * (CSS scroll snap on the web, `snapToInterval` of item width plus gap on device).
 */
export const Snaps: Story = {
  args: {layout: 'fixed'},
  render: (args) => <View style={{width: 320}}><Carousel {...args} /></View>,
  play: async ({canvasElement, step}) => {
    const list = scroller(canvasElement);
    await step('the strip snaps on the x axis and each item is a snap point at its start', async () => {
      await expect(getComputedStyle(list).scrollSnapType).toBe('x mandatory');
      for (const item of canvasElement.querySelectorAll('[role="listitem"] > *')) await expect(getComputedStyle(item).scrollSnapAlign).toBe('start');
    });
    await step('a scroll that stops mid-item settles on the nearest item edge (240 + 8 gap)', async () => {
      /* The strip is narrower than its five items, so there is room to scroll (else the check below is vacuous). */
      await expect(list.scrollWidth - list.clientWidth).toBeGreaterThan(248);
      list.scrollLeft = 200;
      await waitFor(() => expect(list.scrollLeft).toBe(248));
      list.scrollLeft = 120;
      await waitFor(() => expect(list.scrollLeft).toBe(0));
    });
  },
};

/** The uncontained variant scrolls freely, as M3 specifies: no snap. */
export const UncontainedScrollsFreely: Story = {
  args: {variant: 'uncontained'},
  play: async ({canvasElement}) => {
    await expect(getComputedStyle(scroller(canvasElement)).scrollSnapType).toBe('none');
  },
};

const width = (el: Element) => Math.round(el.getBoundingClientRect().width);

/**
 * `layout="keylines"`: one large, one medium and one small item fill a phone width, and their widths follow the
 * scroll. Tab reveals each item at the large size.
 */
export const Keylines: Story = {
  args: {layout: 'keylines', onSelect: fn()},
  render: (args) => <View style={{width: 360}}><Carousel {...args} /></View>,
  play: async ({canvasElement, step}) => {
    const list = scroller(canvasElement);
    const tiles = () => [...canvasElement.querySelectorAll<HTMLElement>('[role="listitem"]')];
    let large = 0;
    await step('large, medium and small items end at the edge of the strip', async () => {
      await waitFor(() => expect(width(tiles()[2])).toBe(56));
      const [a, b] = tiles().map(width);
      large = a;
      await expect(a).toBeGreaterThan(b);
      await expect(b).toBeGreaterThan(56);
      await expect(Math.round(tiles()[2].getBoundingClientRect().right)).toBe(Math.round(list.getBoundingClientRect().right) - 2);
      await expect(within(canvasElement).getAllByRole('button', {name: /Golden hour|12 km hike|Night walk|Day trip|Weekend/})).toHaveLength(5);
    });
    await step('scrolling one stop grows the next item to large', async () => {
      list.scrollLeft = large + 8;
      await waitFor(() => expect(Math.abs(width(tiles()[1]) - large)).toBeLessThanOrEqual(1));
    });
    await step('Tab reveals each item, the last included, and Shift+Tab goes back', async () => {
      list.scrollLeft = 0;
      await waitFor(() => expect(Math.abs(width(tiles()[0]) - large)).toBeLessThanOrEqual(1));
      const buttons = within(canvasElement).getAllByRole('button');
      buttons[0].focus();
      for (let i = 1; i < 5; i++) {
        await userEvent.tab();
        await expect(buttons[i]).toHaveFocus();
        await waitFor(() => expect(Math.abs(width(tiles()[i]) - large)).toBeLessThanOrEqual(1));
      }
      for (let i = 3; i >= 0; i--) {
        await userEvent.tab({shift: true});
        await waitFor(() => expect(Math.abs(width(tiles()[i]) - large)).toBeLessThanOrEqual(1));
      }
    });
  },
};

/** With reduced motion the keyline layout keeps one width, so nothing changes size while the strip scrolls. */
export const KeylinesReducedMotion: Story = {
  args: {layout: 'keylines'},
  globals: {motion: 'reduced'},
  render: Keylines.render,
  play: async ({canvasElement}) => {
    /* Keylines need the measured width, so give the layout time to report it before reading the items. */
    await new Promise((done) => setTimeout(done, 300));
    const widths = [...canvasElement.querySelectorAll('[role="listitem"]')].map(width);
    await expect(new Set(widths).size).toBe(1);
  },
};

/** Reduced motion also keeps one width when `layout` is left to its default. */
export const DefaultReducedMotion: Story = {...KeylinesReducedMotion, args: {}};

/** `layout="fixed"` gives every item one width, as `Carousel` drew before keylines became the default. */
export const Fixed: Story = {
  args: {layout: 'fixed'},
  render: (args) => <View style={{width: 360}}><Carousel {...args} /></View>,
  play: async ({canvasElement}) => {
    await new Promise((done) => setTimeout(done, 300));
    await expect([...canvasElement.querySelectorAll('[role="listitem"]')].map(width)).toEqual(Array(5).fill(240));
  },
};

/** Right to left the strip starts at the right edge, and focus still reveals the last item. */
export const KeylinesRightToLeft: Story = {
  args: {layout: 'keylines', onSelect: fn()},
  globals: {direction: 'rtl'},
  render: Keylines.render,
  play: async ({canvasElement}) => {
    const list = scroller(canvasElement);
    const tiles = () => [...canvasElement.querySelectorAll<HTMLElement>('[role="listitem"]')];
    await waitFor(() => expect(width(tiles()[2])).toBe(56));
    const large = width(tiles()[0]);
    await expect(Math.round(tiles()[0].getBoundingClientRect().right)).toBe(Math.round(list.getBoundingClientRect().right) - 2);
    const buttons = within(canvasElement).getAllByRole('button');
    buttons[3].focus();
    await userEvent.tab();
    await waitFor(() => expect(Math.abs(width(tiles()[4]) - large)).toBeLessThanOrEqual(1));
    await expect(list.scrollLeft).toBeLessThan(0);
  },
};

/* The layout changed by a rerender of the same strip, as the Storybook control does. */
function Switching(args: React.ComponentProps<typeof Carousel>) {
  const [on, setOn] = React.useState(false);
  const {colors} = useTheme();
  return (
    <View style={{width: 360}}>
      <Pressable accessibilityRole="button" onPress={() => setOn(!on)} style={{minHeight: 48, justifyContent: 'center'}}>
        <Text style={{color: colors.primary}}>Switch layout</Text>
      </Pressable>
      <Carousel {...args} items={[...items, ...items.map((it) => ({...it, key: `${it.key}2`}))].slice(0, 8)} layout={on ? 'keylines' : 'fixed'} />
    </View>
  );
}

/** Switching `layout` on a mounted carousel, scrolled or not, sizes the items from where the strip is. */
export const LayoutSwitch: Story = {
  argTypes: {layout: {control: false}},
  render: Switching,
  play: async ({canvasElement}) => {
    const list = scroller(canvasElement);
    const widths = () => [...canvasElement.querySelectorAll('[role="listitem"]')].map(width);
    const toggle = within(canvasElement).getByRole('button', {name: 'Switch layout'});
    /* Wherever the strip settles, whole items run from edge to edge, one of them large and one small, and only those
       three widths are drawn: a fourth would be a point between two stops. */
    const settled = () => waitFor(() => {
      const box = list.getBoundingClientRect();
      const shown = [...canvasElement.querySelectorAll('[role="listitem"]')].map((t) => t.getBoundingClientRect())
        .filter((r) => r.left > box.left && r.right < box.right);
      expect(Math.round(shown[0]!.left - box.left)).toBe(2);
      expect(Math.round(box.right - shown.at(-1)!.right)).toBe(2);
      expect(Math.max(...shown.map((r) => r.width))).toBeGreaterThan(160);
      expect(widths()).toContain(56);
      expect(new Set(widths()).size).toBe(3);
    });
    /* Twice: the second switch starts from a strip that has already had keylines. */
    for (let time = 0; time < 2; time++) {
      list.scrollLeft = 496;
      await waitFor(() => expect(list.scrollLeft).toBe(496));
      await userEvent.click(toggle);
      await settled();
      await userEvent.click(toggle);
      await waitFor(() => expect(widths()).toEqual(Array(8).fill(240)));
    }
  },
};

const unlabelled = items.map(({label, supporting, ...r}, i) => ({...r, accessibilityLabel: `Photo ${i + 1}`}));

/** An item that draws no text is named by its `accessibilityLabel`. */
export const MediaOnlyNamed: Story = {
  args: {items: unlabelled, onSelect: fn()},
  argTypes: {layout: {control: false}},
  play: async ({canvas}) => {
    for (const {accessibilityLabel} of unlabelled) {
      await expect(await canvas.findByRole('button', {name: accessibilityLabel})).toBeInTheDocument();
    }
  },
};

const warnings = () => (console.warn as unknown as {mock: {calls: unknown[][]}}).mock.calls.filter((c) => String(c[0]).startsWith('Carousel:'));
const spyWarnings = () => {
  const spy = spyOn(console, 'warn').mockImplementation(() => {});
  return () => spy.mockRestore();
};

/* A component of the app's own: what it draws cannot be seen from the item's `media` element. */
const Photo = () => <View accessibilityRole="image" accessibilityLabel="Photo" style={{flex: 1}} />;

/** Dev only: a selectable item with no text in sight may have no name, so it warns once per mount. */
export const UnnamedItemWarns: Story = {
  tags: ['!autodocs'],
  args: {items: items.map((_, i) => ({key: String(i), media: <Photo />})), onSelect: fn()},
  argTypes: {layout: {control: false}},
  beforeEach: spyWarnings,
  play: async ({canvas}) => {
    await canvas.findByRole('list');
    await expect(warnings()).toHaveLength(1);
    await expect(String(warnings()[0]![0])).toContain('accessibilityLabel');
  },
};

/** Media that carries its own accessible text names the button, so nothing warns. */
export const MediaTextNamesItem: Story = {
  args: {
    items: [
      {key: 'text', media: <View><Text>Coast path</Text></View>},
      {key: 'label', media: <View accessibilityRole="image" accessibilityLabel="Harbor at dawn" style={{flex: 1}} />},
      {key: 'aria', media: <View {...({role: 'img', 'aria-label': 'City lights'} as object)} style={{flex: 1}} />},
    ],
    onSelect: fn(),
  },
  argTypes: {layout: {control: false}},
  beforeEach: spyWarnings,
  play: async ({canvas}) => {
    for (const name of ['Coast path', 'Harbor at dawn', 'City lights']) {
      await expect(await canvas.findByRole('button', {name})).toBeInTheDocument();
    }
    await expect(warnings()).toHaveLength(0);
  },
};
