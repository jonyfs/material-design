import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text} from '../../rn';
import {useTheme} from '../../theme/ThemeContext';
import {Card} from './Card';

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
  component: Card,
  tags: ['autodocs'],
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
