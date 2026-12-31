import React from 'react';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {Icon} from '../core/Icon';
import {Animated, View, Text, Pressable, I18nManager} from '../../rn';
import {Button} from '../buttons/Button';
import {expectIconSize} from '../../testing/expectIconSize';
import {holdSprings} from '../../testing/holdSprings';
import {Tabs, tabPanelProps} from './Tabs';
import {narrow, narrowRtl, rtl} from './storyFrames';
import {rtlDirAndFlag} from '../../testing/rtlFrames';
import {palette} from '../../theme/tokens';
import {useTheme} from '../../theme/ThemeContext';

const tabs = [
  {key: 'overview', label: 'Overview'},
  {key: 'activity', label: 'Activity'},
  {key: 'files', label: 'Files'},
];

const meta = {
  title: 'Navigation/Tabs',
  component: Tabs,
  tags: ['autodocs'],
  args: {variant: 'primary', tabs, activeKey: 'overview', scrollable: false},
  argTypes: {
    variant: {control: 'inline-radio', options: ['primary', 'secondary']},
    scrollable: {control: 'boolean'},
  },
  render: (args) => {
    const [key, setKey] = React.useState(args.activeKey);
    React.useEffect(() => setKey(args.activeKey), [args.activeKey]);
    return <Tabs {...args} activeKey={key} onChange={setKey} />;
  },
} satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Primary: Story = {args: {variant: 'primary'}};

const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;
/** The bar's divider is the M3 divider role, `outlineVariant`, like every other divider in the library (not `surfaceVariant`). */
export const DividerToken: Story = {
  /* Pinned to the baseline palette too: the expected colour is `palette.light`, so another theme global would fail it. */
  globals: {mode: 'light', theme: 'baseline'},
  play: async ({canvasElement}) => {
    const bar = await within(canvasElement).findByRole('tablist');
    expect(getComputedStyle(bar).borderBottomWidth).toBe('1px');
    expect(getComputedStyle(bar).borderBottomColor).toBe(rgb(palette.light.outlineVariant));
  },
};
export const Secondary: Story = {args: {variant: 'secondary'}};
export const WithIcons: Story = {
  args: {
    tabs: [
      {key: 'overview', label: 'Overview', icon: <Icon name="dashboard" size={24} />},
      {key: 'activity', label: 'Activity', icon: <Icon name="bolt" size={24} />},
      {key: 'files', label: 'Files', icon: <Icon name="folder" size={24} />},
    ],
  },
};
export const Scrollable: Story = {
  args: {
    scrollable: true,
    tabs: ['Overview', 'Activity', 'Files', 'Members', 'Billing', 'Integrations', 'Audit log', 'Settings'].map((l) => ({
      key: l.toLowerCase().replace(' ', '-'),
      label: l,
    })),
    activeKey: 'overview',
  },
};

const longTabs = [
  {key: 'overview', label: 'Overview'},
  {key: 'team-members', label: 'Team members'},
  {key: 'billing', label: 'Billing history'},
];
/** Three tabs, two of them two words, at 320dp: tabs share the width and labels wrap rather than clip. */
export const LongLabelsNarrow: Story = {args: {tabs: longTabs}, decorators: [narrow]};
export const LongLabelsNarrowRtl: Story = {args: {tabs: longTabs}, decorators: [narrowRtl]};

function PanelText() {
  const {colors} = useTheme();
  return <Text style={{color: colors.onSurface}}>Panel</Text>;
}

/** Web: the selected tab publishes aria-selected, the others publish false, and each tab names its panel. */
export const AriaSelected: Story = {
  args: {idPrefix: 'demo'},
  render: (args) => (
    <>
      <Tabs {...args} />
      <View {...(tabPanelProps('demo', 'overview') as object)}><PanelText /></View>
    </>
  ),
  play: async ({canvasElement}) => {
    const tabs = await within(canvasElement).findAllByRole('tab');
    await expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    await expect(tabs[1]).toHaveAttribute('aria-selected', 'false');
    await expect(tabs[0]).toHaveAttribute('aria-controls', 'demo-panel-overview');
    /* Only the selected tab names its panel: the others' panels are normally not mounted. */
    await expect(tabs[1]).not.toHaveAttribute('aria-controls');
  },
};

const spacedTabs = [{key: 'my tab', label: 'My tab'}, {key: 'other/one', label: 'Other'}];
/** Web: a key with a space or a slash still gives valid ids, and the panel from `tabPanelProps` matches the tab. */
export const SpacedKeys: Story = {
  args: {tabs: spacedTabs, activeKey: 'my tab', idPrefix: 'demo'},
  render: (args) => (
    <>
      <Tabs {...args} />
      <View {...(tabPanelProps('demo', 'my tab') as object)}><Text>Panel</Text></View>
    </>
  ),
  play: async ({canvasElement}) => {
    const tab = (await within(canvasElement).findAllByRole('tab'))[0];
    const panel = canvasElement.querySelector('[role="tabpanel"]') as HTMLElement;
    await expect(tab.id).toMatch(/^[A-Za-z0-9_-]+$/);
    await expect(tab).toHaveAttribute('aria-controls', panel.id);
    await expect(panel).toHaveAttribute('aria-labelledby', tab.id);
    await expect(canvasElement.querySelector(`#${panel.id}`)).toBe(panel);
  },
};

/** The indicator sits under the selected tab in both directions (secondary spans the tab, primary is a centred 32dp pill). */
const expectIndicatorUnder = async (canvasElement: HTMLElement) => {
  const tab = (await within(canvasElement).findAllByRole('tab')).find((t) => t.getAttribute('aria-selected') === 'true') as HTMLElement;
  const bar = canvasElement.querySelector('[role="tablist"]') as HTMLElement;
  /* The indicator is the bar's last child, drawn once the tabs have been measured. */
  await waitFor(() => expect(bar.lastElementChild?.getAttribute('role')).not.toBe('tab'));
  const ind = bar.lastElementChild as HTMLElement;
  const t = tab.getBoundingClientRect(), i = ind.getBoundingClientRect();
  await expect(Math.abs((i.left + i.right) / 2 - (t.left + t.right) / 2)).toBeLessThan(1.5);
};
export const IndicatorUnderTab: Story = {
  args: {activeKey: 'files', variant: 'primary'},
  play: async ({canvasElement}) => expectIndicatorUnder(canvasElement),
};
export const IndicatorUnderTabRtl: Story = {
  args: {activeKey: 'files', variant: 'primary'},
  decorators: [narrowRtl],
  play: async ({canvasElement}) => expectIndicatorUnder(canvasElement),
};
export const SecondaryIndicatorUnderTabRtl: Story = {
  args: {activeKey: 'files', variant: 'secondary'},
  decorators: [narrowRtl],
  play: async ({canvasElement}) => expectIndicatorUnder(canvasElement),
};

/** Web: a tablist holds only tabs (or presentational nodes such as the indicator), never buttons. */
export const TablistContainsOnlyTabs: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="tab"]').length).toBeGreaterThan(1));
    const lists = canvasElement.querySelectorAll('[role="tablist"]');
    await expect(lists.length).toBeGreaterThan(0);
    for (const list of lists) {
      for (const child of Array.from(list.children)) {
        const role = child.getAttribute('role');
        await expect(role === 'tab' || role === 'presentation' || role === 'none' || role === null).toBe(true);
        await expect(child.querySelector('[role="button"]')).toBeNull();
      }
    }
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="tab"]').length).toBeGreaterThan(1));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="tab"]')[1], {programmaticFocus: true});
  },
};

/** Web: the focused item is raised above its siblings, so the ring that bleeds into a neighbour is never painted over by it. */
export const FocusRingAboveNeighbours: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="tab"]').length).toBeGreaterThan(1));
    const items = [...canvasElement.querySelectorAll<HTMLElement>('[role="tab"]')];
    await userEvent.keyboard('{Shift}');
    items[1].focus();
    await waitFor(() => expect(items[1].querySelector('[data-focus-ring]')).not.toBeNull());
    expect(Number(getComputedStyle(items[1]).zIndex)).toBeGreaterThanOrEqual(1);
    expect(Number(getComputedStyle(items[1]).zIndex)).toBeGreaterThan(Number(getComputedStyle(items[0]).zIndex) || 0);
    items[1].blur();
    await waitFor(() => expect(Number(getComputedStyle(items[1]).zIndex) || 0).toBeLessThanOrEqual(0));
  },
};

/* Keyboard roving. The direction comes from the DOM (`dir`), with the app flag as fallback: the flag story
   sets both, the DOM-only story sets just `dir`. */
const rtlFlag = rtlDirAndFlag;
const tabEls = (root: HTMLElement) => [...root.querySelectorAll<HTMLElement>('[role="tab"]')];
const selectedLabel = (root: HTMLElement) => tabEls(root).find((t) => t.getAttribute('aria-selected') === 'true')?.textContent;
/** Focus tab `from` (the roving stop), then press `key`; selection follows focus. */
const press = async (root: HTMLElement, from: number, key: string) => {
  await waitFor(() => expect(tabEls(root).length).toBeGreaterThan(0));
  tabEls(root)[from].focus();
  await userEvent.keyboard(key);
};
const expectOn = async (root: HTMLElement, label: string, index: number) => {
  await waitFor(() => expect(selectedLabel(root)).toBe(label));
  await expect(document.activeElement).toBe(tabEls(root)[index]);
};

/** Web: ArrowRight/ArrowLeft step to the next/previous tab, moving focus and selection together; Home and End jump to the ends. */
export const KeyboardArrows: Story = {
  args: {activeKey: 'activity'},
  play: async ({canvasElement}) => {
    await press(canvasElement, 1, '{ArrowRight}');
    await expectOn(canvasElement, 'Files', 2);
    await userEvent.keyboard('{ArrowLeft}');
    await expectOn(canvasElement, 'Activity', 1);
    await userEvent.keyboard('{Home}');
    await expectOn(canvasElement, 'Overview', 0);
    await userEvent.keyboard('{End}');
    await expectOn(canvasElement, 'Files', 2);
    /* Keys the tablist does not own change nothing. */
    await userEvent.keyboard('{ArrowUp}');
    await expectOn(canvasElement, 'Files', 2);
  },
};

/** Web: the arrows wrap at both ends. */
export const KeyboardWrapAround: Story = {
  args: {activeKey: 'files'},
  play: async ({canvasElement}) => {
    await press(canvasElement, 2, '{ArrowRight}');
    await expectOn(canvasElement, 'Overview', 0);
    await userEvent.keyboard('{ArrowLeft}');
    await expectOn(canvasElement, 'Files', 2);
  },
};

/** Web: with one tab every key lands on that tab and nothing breaks. */
export const KeyboardSingleTab: Story = {
  args: {tabs: [{key: 'only', label: 'Only'}], activeKey: 'only'},
  play: async ({canvasElement}) => {
    for (const k of ['{ArrowRight}', '{ArrowLeft}', '{Home}', '{End}']) {
      await press(canvasElement, 0, k);
      await expectOn(canvasElement, 'Only', 0);
    }
  },
};

/** Web, right to left: the app direction flips the arrows (ArrowRight goes to the previous tab); Home and End keep their meaning; wrap-around holds. */
export const KeyboardRtl: Story = {
  args: {activeKey: 'activity'},
  decorators: [rtlFlag],
  play: async ({canvasElement}) => {
    await press(canvasElement, 1, '{ArrowRight}');
    await expectOn(canvasElement, 'Overview', 0);
    await userEvent.keyboard('{ArrowRight}');
    await expectOn(canvasElement, 'Files', 2);
    await userEvent.keyboard('{ArrowLeft}');
    await expectOn(canvasElement, 'Overview', 0);
    await userEvent.keyboard('{End}');
    await expectOn(canvasElement, 'Files', 2);
    await userEvent.keyboard('{Home}');
    await expectOn(canvasElement, 'Overview', 0);
  },
};

/** Web: a `dir="rtl"` frame alone (no React Native flag) flips the arrows too: the direction comes from the DOM, like the indicator. */
export const KeyboardDomDirRtlFlipsArrows: Story = {
  args: {activeKey: 'activity'},
  decorators: [rtl],
  play: async ({canvasElement}) => {
    await press(canvasElement, 1, '{ArrowRight}');
    await expectOn(canvasElement, 'Overview', 0);
    await userEvent.keyboard('{ArrowLeft}');
    await expectOn(canvasElement, 'Activity', 1);
  },
};

/* Leak guard for the decorator above: the first story runs under the flag, the second runs right after it
   with no decorator and must find the flag back where it was. */
export const FlagDecoratorSetsFlag: Story = {
  decorators: [rtlFlag],
  play: async () => { await expect(I18nManager.isRTL).toBe(true); },
};
export const FlagDecoratorDoesNotLeak: Story = {
  play: async () => { await expect(I18nManager.isRTL).toBe(false); },
};

/** Web: the arrows step from the tab that has focus, not from the selected one. A parent that ignores `onChange`
 *  (selection it does not follow, or a slow async one) used to pin the arrows to the same neighbour. */
export const ArrowsFromFocusedTab: Story = {
  args: {activeKey: 'overview', onChange: fn()},
  render: (args) => <Tabs {...args} />,
  play: async ({canvasElement, args}) => {
    await press(canvasElement, 0, '{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(tabEls(canvasElement)[1]));
    await userEvent.keyboard('{ArrowRight}');
    await waitFor(() => expect(document.activeElement).toBe(tabEls(canvasElement)[2]));
    await expect(args.onChange).toHaveBeenNthCalledWith(1, 'activity');
    await expect(args.onChange).toHaveBeenNthCalledWith(2, 'files');
    await userEvent.keyboard('{ArrowLeft}');
    await waitFor(() => expect(document.activeElement).toBe(tabEls(canvasElement)[1]));
    /* Selection never moved, so the selected tab is still the one tab stop. */
    await expect(tabEls(canvasElement).map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
  },
};

/** Web: an `activeKey` that matches no tab selects nothing, but the first tab stays a tab stop, so Tab still reaches the tablist and the arrows work from there. */
export const UnknownActiveKey: Story = {
  args: {activeKey: 'missing'},
  /* A focusable sentinel before the tablist: Tab then starts from a known place, whatever else the canvas holds. */
  render: (args) => {
    const [key, setKey] = React.useState(args.activeKey);
    return (
      <>
        <Pressable accessibilityRole="button" accessibilityLabel="Before tabs" style={{width: 48, height: 48}} />
        <Tabs {...args} activeKey={key} onChange={setKey} />
      </>
    );
  },
  play: async ({canvasElement}) => {
    await waitFor(() => expect(tabEls(canvasElement).length).toBe(3));
    await expect(tabEls(canvasElement).map((t) => t.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    await expect(selectedLabel(canvasElement)).toBeUndefined();
    within(canvasElement).getByRole('button', {name: 'Before tabs'}).focus();
    await userEvent.tab();
    await expect(document.activeElement).toBe(tabEls(canvasElement)[0]);
    await userEvent.keyboard('{ArrowRight}');
    await expectOn(canvasElement, 'Activity', 1);
  },
};

const centreX = (n: Element) => { const r = n.getBoundingClientRect(); return (r.left + r.right) / 2; };
const measured = async (root: HTMLElement) => {
  const bar = await within(root).findByRole('tablist');
  await waitFor(() => expect(bar.lastElementChild?.getAttribute('role')).not.toBe('tab'));
  return bar.lastElementChild as HTMLElement;
};
let held: ReturnType<typeof holdSprings> | undefined;
const heldSprings = () => { held = holdSprings(Animated); return () => held?.restore(); };
/** Choosing the last tab: the indicator starts under the first one, `width` wide, and lands under the chosen one. */
const expectSlide = async (root: HTMLElement, width: 'pill' | 'tab') => {
  const ind = await measured(root);
  const [first, , last] = tabEls(root) as [HTMLElement, HTMLElement, HTMLElement];
  const wide = (tab: HTMLElement) => (width === 'pill' ? 32 : tab.getBoundingClientRect().width);
  await expect(held!.configs, 'it does not slide in when the tabs are first measured').toHaveLength(0);
  await expect(Math.abs(centreX(ind) - centreX(first))).toBeLessThan(1);
  last.click();
  await waitFor(() => expect(held!.configs).toHaveLength(1));
  await expect(last).toHaveAttribute('aria-selected', 'true');
  await expect(Math.abs(centreX(ind) - centreX(first)), 'the slide starts where the indicator was').toBeLessThan(1);
  await expect(Math.abs(ind.getBoundingClientRect().width - wide(first))).toBeLessThan(1);
  held!.release();
  await waitFor(() => expect(Math.abs(centreX(ind) - centreX(last))).toBeLessThan(1));
  await expect(Math.abs(ind.getBoundingClientRect().width - wide(last))).toBeLessThan(1);
};
const unevenTabs = [{key: 'a', label: 'All'}, {key: 'b', label: 'Unread messages'}, {key: 'c', label: 'Archived conversations'}];
/** The indicator slides from the old tab to the new one on `standardFastSpatial`. */
export const IndicatorSlides: Story = {beforeEach: heldSprings, play: ({canvasElement}) => expectSlide(canvasElement, 'pill')};
/** A secondary underline also grows to its new tab's width on the way. */
export const SecondaryIndicatorSlides: Story = {
  args: {variant: 'secondary', scrollable: true, tabs: unevenTabs, activeKey: 'a'},
  beforeEach: heldSprings,
  play: ({canvasElement}) => expectSlide(canvasElement, 'tab'),
};
export const IndicatorSlidesRtl: Story = {
  args: {variant: 'secondary', scrollable: true, tabs: unevenTabs, activeKey: 'a'},
  decorators: [narrowRtl],
  beforeEach: heldSprings,
  play: ({canvasElement}) => expectSlide(canvasElement, 'tab'),
};
/** Reduced motion: the indicator is under the new tab at once, with no spring. */
export const IndicatorSnapsReduced: Story = {
  globals: {motion: 'reduced'},
  beforeEach: heldSprings,
  play: async ({canvasElement}) => {
    const ind = await measured(canvasElement);
    const last = tabEls(canvasElement)[2]!;
    last.click();
    await waitFor(() => expect(Math.abs(centreX(ind) - centreX(last))).toBeLessThan(1));
    await expect(held!.configs).toHaveLength(0);
  },
};

/** An icon takes its label's colour (primary when selected, onSurfaceVariant when not) and is 24dp when it has no size. */
export const IconsFollowSelection: Story = {
  args: {tabs: [
    {key: 'overview', label: 'Overview', icon: <Icon name="dashboard" />},
    {key: 'activity', label: 'Activity', icon: <Icon name="bolt" />},
  ]},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(tabEls(canvasElement)).toHaveLength(2));
    const [a, b] = tabEls(canvasElement) as [HTMLElement, HTMLElement];
    const ink = (tab: HTMLElement, text: string) => getComputedStyle(within(tab).getByText(text)).color;
    const check = async () => {
      await expect(ink(a, 'dashboard')).toBe(ink(a, 'Overview'));
      await expect(ink(b, 'bolt')).toBe(ink(b, 'Activity'));
      await expect(ink(a, 'dashboard')).not.toBe(ink(b, 'bolt'));
    };
    await check();
    b.click();
    await waitFor(() => expect(b).toHaveAttribute('aria-selected', 'true'));
    await check();
    await expectIconSize(canvasElement);
  },
};

const inStrip = (tab: HTMLElement) => {
  let strip: HTMLElement = tab;
  while (strip.scrollWidth <= strip.clientWidth || getComputedStyle(strip).overflowX === 'visible') strip = strip.parentElement!;
  const t = tab.getBoundingClientRect(), s = strip.getBoundingClientRect();
  return t.left >= s.left - 1 && t.right <= s.right + 1;
};
const expectInStrip = (tab: HTMLElement) => waitFor(() => expect(inStrip(tab)).toBe(true), {timeout: 4000});
/** A strip whose selection a button outside it changes, so no tab takes focus. */
function Outside(args: React.ComponentProps<typeof Tabs>) {
  const [key, setKey] = React.useState(args.activeKey);
  React.useEffect(() => setKey(args.activeKey), [args.activeKey]);
  return (
    <>
      <Tabs {...args} activeKey={key} onChange={setKey} />
      <Button onPress={() => setKey('overview')}>First</Button>
      <Button onPress={() => setKey('integrations')}>Integrations</Button>
    </>
  );
}
const revealPlay: Story['play'] = async ({canvasElement, step}) => {
  const canvas = within(canvasElement);
  const tab = (name: string) => canvas.getByRole('tab', {name});
  await measured(canvasElement);
  await step('a tab that starts selected off-screen is in view', async () => {
    await expectInStrip(tab('Settings'));
    await expect(inStrip(tab('Overview'))).toBe(false);
  });
  await step('selecting a tab from outside the strip brings it in, and focus stays put', async () => {
    const first = canvas.getByRole('button', {name: 'First'});
    first.focus();
    first.click();
    await expectInStrip(tab('Overview'));
    await expect(first).toHaveFocus();
    canvas.getByRole('button', {name: 'Integrations'}).click();
    await expectInStrip(tab('Integrations'));
  });
};
/** Scrollable: the selected tab is brought into view when it starts off-screen and when something other than the strip selects it. */
export const RevealsActiveTab: Story = {
  args: {...Scrollable.args, activeKey: 'settings'},
  decorators: [narrow],
  render: (args) => <Outside {...args} />,
  play: revealPlay,
};
export const RevealsActiveTabRtl: Story = {...RevealsActiveTab, decorators: [narrowRtl]};

/** The strip's tabs change while it is shown: a label grows, a tab before the selected one goes, the selected one goes. */
function Changing(args: React.ComponentProps<typeof Tabs>) {
  const [tabs, setTabs] = React.useState(unevenTabs);
  return (
    <>
      <Tabs {...args} tabs={tabs} />
      <Button onPress={() => setTabs((t) => t.map((x) => (x.key === 'a' ? {...x, label: 'All of the conversations'} : x)))}>Longer first label</Button>
      <Button onPress={() => setTabs((t) => t.filter((x) => x.key !== 'a'))}>Remove first</Button>
      <Button onPress={() => setTabs((t) => t.filter((x) => x.key !== 'c'))}>Remove selected</Button>
    </>
  );
}
const followsChanges: Story['play'] = async ({canvasElement, step}) => {
  const canvas = within(canvasElement);
  await measured(canvasElement);
  const under = async (name: string) => waitFor(() => {
    const ind = canvas.getByRole('tablist').lastElementChild!, tab = canvas.getByRole('tab', {name});
    expect(ind.getAttribute('role')).not.toBe('tab');
    expect(Math.abs(centreX(ind) - centreX(tab))).toBeLessThan(1);
    expect(Math.abs(ind.getBoundingClientRect().width - tab.getBoundingClientRect().width)).toBeLessThan(1);
  });
  await under('Archived conversations');
  await step('a longer label before it', async () => {
    canvas.getByRole('button', {name: 'Longer first label'}).click();
    await canvas.findByRole('tab', {name: 'All of the conversations'});
    await under('Archived conversations');
  });
  await step('a tab before it is removed', async () => {
    canvas.getByRole('button', {name: 'Remove first'}).click();
    await waitFor(() => expect(tabEls(canvasElement)).toHaveLength(2));
    await under('Archived conversations');
  });
  await step('the selected tab is removed: no indicator, and one tab stop', async () => {
    canvas.getByRole('button', {name: 'Remove selected'}).click();
    await waitFor(() => expect(tabEls(canvasElement)).toHaveLength(1));
    await expect(canvas.getByRole('tablist').lastElementChild).toHaveAttribute('role', 'tab');
    await expect(tabEls(canvasElement)[0]).toHaveAttribute('tabindex', '0');
  });
};
/** The indicator stays under its tab when the tabs around it change. */
export const FollowsChangingTabs: Story = {
  args: {variant: 'secondary', scrollable: true, activeKey: 'c'},
  render: (args) => <Changing {...args} />,
  play: followsChanges,
};
export const FollowsChangingTabsRtl: Story = {...FollowsChangingTabs, decorators: [narrowRtl]};

/** In a tall column a scrollable strip is as tall as its tabs, not as tall as the space left. */
export const ScrollableInTallColumn: Story = {
  ...Scrollable,
  decorators: [(S) => <View style={{height: 600}}><S /></View>],
  play: async ({canvas}) => {
    const list = await canvas.findByRole('tablist');
    const strip = list.parentElement!.parentElement!;
    await expect(strip.getBoundingClientRect().height).toBeLessThanOrEqual(56);
  },
};
