import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text} from '../../rn';
import {expect, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {useTheme} from '../../theme/ThemeContext';
import {Card} from './Card';
import {Button} from '../buttons/Button';

/** Card copy takes its colour from the theme, so it stays readable in dark mode. */
function Body({title = 'Weekly summary', text = 'Three reports are ready to review.'}: {title?: string; text?: string}) {
  const {colors} = useTheme();
  return (
    <>
      <Text style={{fontSize: 16, fontWeight: '500', color: colors.onSurface}}>{title}</Text>
      <Text style={{fontSize: 14, marginTop: 4, color: colors.onSurfaceVariant}}>{text}</Text>
    </>
  );
}

const meta = {
  title: 'Core/Card',
  tags: ['autodocs'],
  component: Card,
  args: {variant: 'elevated', children: <Body />, style: {width: '100%', maxWidth: 320}},
  argTypes: {
    variant: {control: 'select', options: ['elevated', 'filled', 'outlined']},
    clip: {control: 'boolean'},
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Elevated: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
export const Pressable: Story = {args: {accessibilityLabel: 'Open weekly summary', onPress: () => {}}};
/** The hint is spoken after the name; it reaches the pressable and, without `onPress`, the static view. */
export const WithHint: Story = {
  args: {accessibilityHint: 'Opens the full report', onPress: () => {}},
  play: async ({canvasElement}) => {
    const card = within(canvasElement).getByRole('button', {name: /Weekly summary/});
    await expect(card).toHaveAttribute('aria-description', 'Opens the full report');
  },
};
export const StaticWithHint: Story = {
  args: {accessibilityLabel: 'Weekly summary', accessibilityHint: 'Read-only summary'},
  play: async ({canvasElement}) => {
    const node = canvasElement.querySelector('[aria-label="Weekly summary"]');
    await expect(node).toHaveAttribute('aria-description', 'Read-only summary');
  },
};
export const Clipped: Story = {args: {clip: true}};

/** Long copy wraps inside the card at any width. */
export const LongText: Story = {
  args: {
    children: (
      <Body
        title="Quarterly planning review for the regional operations and partnerships team"
        text="Supporting text that is deliberately long so that it has to wrap onto several lines inside a narrow card without being clipped or running past the edge of the surface."
      />
    ),
    style: {width: '100%', maxWidth: 240},
  },
};

export const Rtl: Story = {args: {style: {width: '100%', maxWidth: 320, direction: 'rtl'} as object}};

/** Web: keyboard focus draws the themed focus ring, readable against the surface around the card. */
export const StateLayers: Story = {
  args: {accessibilityLabel: 'Open weekly summary', onPress: () => {}}, play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};

/** Web: a control inside a card that clips (overflow hidden) keeps a visible, readable focus indicator. */
export const StateLayersInClippedCard: Story = {
  render: () => (
    <Card clip variant="filled" style={{width: 200}}>
      <Button>Open</Button>
    </Card>
  ),
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[role="button"]')).not.toBeNull());
    await expectStateLayers(canvasElement.querySelector<HTMLElement>('[role="button"]')!);
  },
};
