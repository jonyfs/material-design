import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, spyOn, waitFor, within} from 'storybook/test';
import {View} from '../../rn';
import {webStyle} from '../../webStyle';
import {Icon} from './Icon';

const meta = {
  title: 'Core/Icon',
  tags: ['autodocs'],
  component: Icon,
  args: {name: 'home', size: 32},
  argTypes: {
    name: {control: 'text'},
    codepoint: {control: 'text'},
    size: {control: 'number'},
    color: {control: 'color'},
    filled: {control: 'boolean'},
    accessibilityLabel: {control: 'text'},
  },
} satisfies Meta<typeof Icon>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const ByCodepoint: Story = {args: {name: undefined, codepoint: 'e88a'}};
export const Filled: Story = {args: {filled: true}};
export const Labelled: Story = {args: {name: 'warning', accessibilityLabel: 'Warning'}};
export const Sizes: Story = {
  render: (args) => (
    <View style={{flexDirection: 'row', alignItems: 'center', gap: 16}}>
      {[16, 24, 32, 48].map((s) => <Icon key={s} {...args} size={s} />)}
    </View>
  ),
};

/** Forty icons of one size share a single font request: the face is checked once per size, not once per icon (#230). */
export const ManyIconsOneFontCheck: Story = {
  beforeEach: () => {
    const fonts = (document as unknown as {fonts: {load: (s: string) => Promise<unknown>}}).fonts;
    const spy = spyOn(fonts, 'load');
    return () => spy.mockRestore();
  },
  render: (args) => (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 4}}>
      {Array.from({length: 40}, (_, i) => <Icon key={i} {...args} name="star" size={29} accessibilityLabel={i === 0 ? 'First star' : undefined} />)}
    </View>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(within(canvasElement).getByRole('img', {name: 'First star'})).toBeVisible());
    const load = (document as unknown as {fonts: {load: {mock: {calls: unknown[][]}}}}).fonts.load;
    const calls = load.mock.calls.filter((c) => String(c[0]).startsWith('29px '));
    await expect(calls).toHaveLength(1); // 29px is used by no other story, so the first mount makes the one request
  },
};

/** Web: a `text-transform` inherited from an ancestor does not reach the glyph, where it would break the ligature and show the icon name as a word (#535). */
export const UppercaseAncestor: Story = {
  render: (args) => (
    <View style={webStyle({textTransform: 'uppercase'})}>
      <Icon {...args} name="content_copy" accessibilityLabel="Copy" />
    </View>
  ),
  play: async ({canvas}) => {
    const glyph = await canvas.findByRole('img', {name: 'Copy'});
    await expect(getComputedStyle(glyph.parentElement!).textTransform).toBe('uppercase');
    await expect(getComputedStyle(glyph).textTransform).toBe('none');
  },
};
