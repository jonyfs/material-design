import React from 'react';
import {View} from '../../rn';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import {asIOS} from '../../testing/asIOS';
import {expectLabelCrossfade, expectLabelFlight, expectLabelInsideField} from '../../testing/labelFlight';
import {rtlDirOnly} from '../../testing/rtlFrames';
import {expectLabelLayout} from '../../testing/expectLabelLayout';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ExpressiveTextField} from './ExpressiveTextField';
import {Icon} from '../core/Icon';

const meta = {
  title: 'Expressive/ExpressiveTextField',
  tags: ['autodocs'],
  component: ExpressiveTextField,
  args: {label: 'Email', placeholder: 'name@example.com', supporting: 'We never share your address', shape: 'rounded', tone: 'tonal', labelPosition: 'inside'},
  argTypes: {
    shape: {control: 'select', options: ['rounded', 'boxy']},
    tone: {control: 'select', options: ['tonal', 'plain']},
    labelPosition: {control: 'select', options: ['above', 'inside', 'cutout']},
    error: {control: 'boolean'},
    disabled: {control: 'boolean'},
    required: {control: 'boolean'},
    onChangeText: {action: 'changeText'},
  },
  render: (args) => {
    const [value, setValue] = React.useState(args.value ?? '');
    // Resync when the value control (or a story's args) changes, otherwise the control does nothing.
    React.useEffect(() => setValue(args.value ?? ''), [args.value]);
    return <ExpressiveTextField {...args} value={value} onChangeText={(t) => { setValue(t); args.onChangeText?.(t); }} />;
  },
} satisfies Meta<typeof ExpressiveTextField>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The browser's own focus outline must not draw a second box inside the field. */
export const NoBrowserFocusBox: Story = {
  play: async ({canvasElement, step}) => {
    const input = within(canvasElement).getAllByRole('textbox')[0] as HTMLInputElement;
    await step('focus and type', async () => {
      await userEvent.click(input);
      await userEvent.type(input, 'Hello');
      await expect(input).toHaveFocus();
    });
    await step('no browser outline on the input', async () => {
      await expect(getComputedStyle(input).outlineStyle).toBe('none');
    });
  },
};
export const LabelAbove: Story = {args: {labelPosition: 'above'}};
export const LabelCutout: Story = {args: {labelPosition: 'cutout', tone: 'plain'}};
export const Boxy: Story = {args: {shape: 'boxy'}};
export const Plain: Story = {args: {tone: 'plain'}};
export const WithIcons: Story = {args: {leading: <Icon name="mail" />, trailing: <Icon name="check_circle" />}};
export const Filled: Story = {args: {value: 'jane@example.com'}};
export const ErrorState: Story = {args: {error: true, errorText: 'Enter a valid email address', value: 'jane@'}};
export const Disabled: Story = {args: {disabled: true, value: 'locked@example.com'}};
export const Required: Story = {args: {required: true}};

/** Web: the live region is in the DOM, empty, before any error text arrives, so the text is announced when it is added. */
export const LiveRegionMounted: Story = {
  args: {error: false, supporting: ''},
  play: async ({canvasElement}) => {
    const region = canvasElement.querySelector('[aria-live="polite"]');
    await expect(region).not.toBeNull();
    await expect(region?.textContent ?? '').toBe('');
  },
};

/* A theme whose type differs from the defaults in every role the field uses. */
function BigType({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const {bodyLarge, bodySmall, labelLarge} = theme.typescale;
  const typescale = {
    ...theme.typescale,
    bodyLarge: {...bodyLarge, fontSize: 20, lineHeight: 28},
    bodySmall: {...bodySmall, fontSize: 14, lineHeight: 20},
    labelLarge: {...labelLarge, fontSize: 18, lineHeight: 26, fontWeight: '700' as const},
  };
  return <ThemeContext.Provider value={{...theme, typescale}}>{children}</ThemeContext.Provider>;
}
/** The value, the supporting line and the label in every position take their size from the theme (bodyLarge, bodySmall, labelLarge above the box), and the label's place follows the line heights. */
export const ThemeTypeScale: Story = {
  render: () => (
    <View style={{gap: 24}}>
      <ExpressiveTextField label="Inside at rest" supporting="Supporting line" />
      <ExpressiveTextField label="Cutout at rest" labelPosition="cutout" />
      <ExpressiveTextField label="Inside floating" value="Jane" />
      <ExpressiveTextField label="Cutout floating" value="Jane" labelPosition="cutout" />
      <ExpressiveTextField label="Label above" value="Jane" labelPosition="above" />
    </View>
  ),
  decorators: [(Story) => <BigType><Story /></BigType>],
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const above = getComputedStyle(canvas.getByText('Label above'));
    await expect([above.fontSize, above.lineHeight, above.fontWeight]).toEqual(['18px', '26px', '700']);
    const input = getComputedStyle(canvas.getByRole('textbox', {name: 'Label above'}));
    await expect([input.fontSize, input.lineHeight]).toEqual(['20px', '28px']);
    const supporting = getComputedStyle(canvas.getByText('Supporting line'));
    await expect([supporting.fontSize, supporting.lineHeight]).toEqual(['14px', '20px']);
    await expectLabelLayout(canvasElement, 'Inside at rest', 'rest', 20, 28);
    await expectLabelLayout(canvasElement, 'Cutout at rest', 'rest', 20, 28);
    await expectLabelLayout(canvasElement, 'Inside floating', 'inside', 14, 20);
    await expectLabelLayout(canvasElement, 'Cutout floating', 'notch', 14, 20);
  },
};

/** iOS has no live regions, so an error that appears is spoken there. */
export const ErrorSpokenOnIOS: Story = {
  tags: ['!autodocs'],
  render: () => {
    const [value, setValue] = React.useState('');
    return <ExpressiveTextField label="Code" value={value} onChangeText={setValue} supporting="Six digits" error={value === 'x'} errorText="Use digits only" />;
  },
  play: async ({canvasElement}) => {
    await asIOS(async (said) => {
      await userEvent.type(within(canvasElement).getByRole('textbox'), 'x');
      await waitFor(() => expect(said).toEqual(['Use digits only']));
    });
  },
};

const FLIGHTS: Record<string, Partial<React.ComponentProps<typeof ExpressiveTextField>>> = {
  Inside: {labelPosition: 'inside'},
  Cutout: {labelPosition: 'cutout'},
  'Inside icon': {labelPosition: 'inside', leading: <Icon name="search" />},
  'Cutout icon': {labelPosition: 'cutout', leading: <Icon name="search" />},
};
const flights = (prefix: string): Pick<Story, 'render' | 'play'> => ({
  render: () => (
    <View style={{gap: 24, width: 320}}>
      {Object.entries(FLIGHTS).map(([name, props]) => (
        <View key={name} style={{gap: 24}}>
          <ExpressiveTextField {...props} label={prefix + name} />
          <ExpressiveTextField {...props} label={`${prefix}${name} twin`} value="Jane" />
        </View>
      ))}
    </View>
  ),
  play: async ({canvasElement, step}) => {
    for (const name of Object.keys(FLIGHTS)) await step(name, () => expectLabelFlight(canvasElement, prefix + name, `${prefix}${name} twin`));
  },
});
/** The label travels between its two places on one spring that drives a transform: from exactly where it was to where the label of a field that mounted with a value is. */
export const LabelTravels: Story = {parameters: {controls: {disable: true}}, ...flights('')};
/** Right to left. The labels begin with an invisible right-to-left mark, so the browser reads the English text as right-to-left. */
export const LabelTravelsRtl: Story = {...LabelTravels, ...flights('\u200F'), decorators: [rtlDirOnly]};
export const LabelTravelsTextScale2x: Story = {...LabelTravels, globals: {textScale: '2'}};
/** A label longer than its field: on its way up, what would pass the end of the field is cut. */
export const LongLabelTravels: Story = {
  ...LabelTravels,
  render: () => (
    <View style={{gap: 24, width: 220}}>
      {Object.entries(FLIGHTS).map(([name, props]) => (
        <View key={name} testID={name}><ExpressiveTextField {...props} label={`${name}, as it appears on your government-issued document`} /></View>
      ))}
    </View>
  ),
  play: async ({canvasElement, step}) => {
    for (const name of Object.keys(FLIGHTS)) {
      await step(name, () => expectLabelInsideField(canvasElement, `${name}, as it appears on your government-issued document`, within(canvasElement).getByTestId(name)));
    }
  },
};
/** Reduced motion: the label does not travel, it crossfades between its two places while its colour fades. */
export const LabelReducedMotion: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => { await expectLabelCrossfade(canvasElement, 'Email'); },
};
