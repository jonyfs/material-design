import {expectStateLayers} from '../../testing/expectStateLayer';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Breadcrumbs} from './Breadcrumbs';
import {narrow, narrowRtl} from './storyFrames';

const go = () => {};
const items = [
  {label: 'Home', onPress: go},
  {label: 'Products', onPress: go},
  {label: 'Phones', onPress: go},
  {label: 'Android', onPress: go},
  {label: 'Pixel 9'},
];
const longTrail = [
  {label: 'Home', onPress: go},
  {label: 'Store', onPress: go},
  {label: 'Products', onPress: go},
  {label: 'Phones', onPress: go},
  {label: 'Android', onPress: go},
  {label: 'Google', onPress: go},
  {label: 'Pixel 9'},
];

const meta = {
  title: 'Navigation/Breadcrumbs',
  tags: ['autodocs'],
  component: Breadcrumbs,
  args: {items, maxItems: 4, lastIsCurrent: true},
  argTypes: {
    /* Above maxItems the trail always collapses to four entries: first, "…", and the last two. A value
       below 4 would show more entries than it allows, and the ellipsis could hide zero levels. */
    maxItems: {control: {type: 'number', min: 4, max: 8}},
    lastIsCurrent: {control: 'boolean'},
  },
} satisfies Meta<typeof Breadcrumbs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Short: Story = {args: {items: items.slice(0, 3)}};
export const NoCurrentPage: Story = {args: {items: items.slice(0, 4), lastIsCurrent: false}};
/** Seven levels with `maxItems: 4`: first, "…" (hiding four levels), then the last two. Press "…" to expand. */
export const CollapsedTrail: Story = {args: {items: longTrail, maxItems: 4}};
export const CustomLabels: Story = {
  args: {labels: {navigation: 'You are here', showMore: (n: number) => `Expand ${n} hidden levels`}},
};

const longCrumbs = [
  {label: 'Home', onPress: go},
  {label: 'Documentation for developers', onPress: go},
  {label: 'Getting started with the command line tools'},
];
/** Long crumbs at 320dp wrap inside the row instead of running off the screen. */
export const LongLabelsNarrow: Story = {args: {items: longCrumbs}, decorators: [narrow]};
export const LongLabelsNarrowRtl: Story = {args: {items: longCrumbs}, decorators: [narrowRtl]};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[role="link"]').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[role="link"]')[0]);
  },
};

const crumbLabels = (root: HTMLElement) =>
  [...root.querySelectorAll('[role="listitem"]')].map((li) => (li.textContent ?? '').replace(/chevron_(right|left)/g, ''));

/** Within `maxItems` nothing collapses: every crumb shows and there is no "…". */
export const NoCollapseWithinMax: Story = {
  args: {items: items.slice(0, 4), maxItems: 4},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(crumbLabels(canvasElement)).toEqual(['Home', 'Products', 'Phones', 'Android']));
    await expect(within(canvasElement).queryByRole('button')).toBeNull();
  },
};

/** Above `maxItems` the trail is the first crumb, "…", then the last two; "…" expands the full trail. */
export const CollapsesAboveMax: Story = {
  args: {items: longTrail, maxItems: 4},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(crumbLabels(canvasElement)).toEqual(['Home', '…', 'Google', 'Pixel 9']));
    const more = within(canvasElement).getByRole('button');
    await expect(more).toHaveAccessibleName('Show 4 more levels');
    more.click();
    await waitFor(() => expect(crumbLabels(canvasElement)).toHaveLength(7));
  },
};

/** Pressing "…" removes it, so focus moves to the first crumb it revealed instead of falling to the page body. */
export const ExpandKeepsFocus: Story = {
  args: {items: longTrail, maxItems: 4},
  play: async ({canvasElement}) => {
    const more = await waitFor(() => within(canvasElement).getByRole('button'));
    more.focus();
    more.click();
    await waitFor(() => expect(crumbLabels(canvasElement)).toHaveLength(7));
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Store'));
  },
};

/** When the first revealed crumb is plain text (no `onPress`), focus skips it to the next revealed link. */
export const ExpandSkipsPlainCrumb: Story = {
  args: {items: longTrail.map((c) => (c.label === 'Store' ? {label: 'Store'} : c)), maxItems: 4},
  play: async ({canvasElement}) => {
    const more = await waitFor(() => within(canvasElement).getByRole('button'));
    more.focus();
    more.click();
    await waitFor(() => expect(crumbLabels(canvasElement)).toHaveLength(7));
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Products'));
  },
};

/** When no revealed crumb is a link, focus is left where the browser puts it and nothing throws. */
export const ExpandWithNoRevealedLink: Story = {
  args: {items: longTrail.map((c, i) => (i === 0 || i === longTrail.length - 1 ? c : {label: c.label})), maxItems: 4},
  play: async ({canvasElement}) => {
    const more = await waitFor(() => within(canvasElement).getByRole('button'));
    more.focus();
    more.click();
    await waitFor(() => expect(crumbLabels(canvasElement)).toHaveLength(7));
    await expect(canvasElement.querySelectorAll('[role="link"]')).toHaveLength(1);
    await expect(canvasElement.contains(document.activeElement) && document.activeElement?.getAttribute('role') === 'link').toBe(false);
  },
};

/** Web: expanding with the mouse moves focus to the revealed crumb but paints no keyboard focus layer or ring on it:
 *  the state layer shows focus only after keyboard input, as `:focus-visible` does. */
export const MouseExpandShowsNoFocusRing: Story = {
  args: {items: longTrail, maxItems: 4},
  play: async ({canvasElement}) => {
    const more = await waitFor(() => within(canvasElement).getByRole('button'));
    await userEvent.click(more);
    await waitFor(() => expect(document.activeElement?.textContent).toBe('Store'));
    await new Promise((r) => setTimeout(r, 100));
    await expect((document.activeElement as HTMLElement).querySelector('[data-focus-ring]')).toBeNull();
  },
};

/** No items with a negative `maxItems` renders an empty list instead of throwing (the old code read `undefined.label`). */
export const EmptyWithNegativeMax: Story = {
  args: {items: [], maxItems: -1},
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="list"]')).not.toBeNull());
    await expect(crumbLabels(canvasElement)).toEqual([]);
  },
};
