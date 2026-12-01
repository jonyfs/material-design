import {expectStateLayers} from '../../testing/expectStateLayer';
import {expect, waitFor} from 'storybook/test';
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
