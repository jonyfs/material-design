import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect} from 'storybook/test';
import {TextAncestor, View} from '../../rn';
import {ThemeContext, useTheme} from '../../theme/ThemeContext';
import tokens from '../../theme/tokens.js';
import {Type, type TypeProps} from './Type';

const VARIANTS = Object.keys(tokens.typescale);
/* Each foreground role beside the surface it is made to be read on. */
const PAIRS = [
  ['onSurface', 'surface'], ['onSurfaceVariant', 'surface'], ['primary', 'surface'], ['error', 'surface'],
  ['onPrimary', 'primary'], ['onSecondaryContainer', 'secondaryContainer'], ['onTertiaryContainer', 'tertiaryContainer'],
  ['onErrorContainer', 'errorContainer'], ['onSuccessContainer', 'successContainer'], ['inverseOnSurface', 'inverseSurface'],
] as const;

const meta = {
  title: 'Core/Type',
  tags: ['autodocs'],
  component: Type,
  args: {children: 'Opening hours for the week of the summer festival', variant: 'titleLarge', color: 'onSurface'},
  argTypes: {
    variant: {control: 'select', options: VARIANTS},
    color: {control: 'select', options: Object.keys(tokens.palette.light)},
    level: {control: 'select', options: [undefined, 1, 2, 3, 4, 5, 6]},
    numberOfLines: {control: {type: 'number', min: 0}},
  },
  /* A narrow column, so that lines wrap and `numberOfLines` has something to cut. */
  decorators: [(Story, {parameters}) => <View style={{width: parameters.wide ? '100%' : 240}}><Story /></View>],
} satisfies Meta<typeof Type>;

export default meta;
type Story = StoryObj<typeof meta>;

/** jsdom-free check of what the browser computed against what the theme says. */
const rgb = (hex: string) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(', ')})`;

const drawn: Record<string, any> = {};
function Probe(props: TypeProps) {
  const {colors, typescale} = useTheme();
  const style = typescale[props.variant ?? 'bodyLarge'];
  drawn[props.testID!] = {fontSize: style.fontSize!, lineHeight: style.lineHeight!, fontWeight: String(style.fontWeight), letterSpacing: style.letterSpacing ?? 0, color: rgb(colors[props.color ?? 'onSurface'])};
  return <Type {...props} />;
}

async function expectDrawn(el: HTMLElement) {
  const want = drawn[el.dataset.testid!];
  const got = getComputedStyle(el);
  await expect([got.fontSize, got.lineHeight, got.fontWeight, parseFloat(got.letterSpacing) || 0, got.color])
    .toEqual([`${want.fontSize}px`, `${want.lineHeight}px`, want.fontWeight, want.letterSpacing, want.color]);
}

export const Default: Story = {
  render: (args) => <Probe testID="text" {...args} />,
  play: async ({canvas}) => {
    await expectDrawn(canvas.getByTestId('text'));
    await expect(canvas.queryByRole('heading')).toBeNull();
  },
};

export const Dark: Story = {...Default, tags: ['!autodocs'], globals: {mode: 'dark'}};

/** Without props the text is body large in `onSurface`. */
export const NoProps: Story = {
  args: {variant: undefined, color: undefined, children: 'Body text'},
  render: (args) => <Probe testID="text" {...args} />,
  play: async ({canvas}) => expectDrawn(canvas.getByTestId('text')),
};

/** `level` makes the text a heading of that level. The variant sets the look only. */
export const Heading: Story = {
  args: {level: 3, variant: 'headlineSmall', children: 'Upcoming visits'},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('heading', {level: 3})).toHaveTextContent('Upcoming visits');
  },
};

/** `level` wins over a `role` passed with it; without `level`, `role` reaches the text as it is. */
export const HeadingAndRole: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <View>
      <Type level={2} role="status">Both</Type>
      <Type role="status">Role only</Type>
    </View>
  ),
  play: async ({canvas}) => {
    await expect(canvas.getByRole('heading', {level: 2})).toHaveTextContent('Both');
    await expect(canvas.getByRole('status')).toHaveTextContent('Role only');
  },
};

export const Clamped: Story = {
  args: {numberOfLines: 2, variant: 'bodyLarge', children: 'The studio is closed on the public holiday. Visits booked for that day move to the next working day, and you can change the new time until the evening before.'},
  play: async ({canvas, args}) => {
    const el = canvas.getByText(String(args.children));
    await expect(el.scrollHeight).toBeGreaterThan(el.clientHeight);
    await expect(el.clientHeight).toBe(2 * tokens.typescale.bodyLarge.lineHeight);
  },
};

export const Variants: Story = {
  parameters: {controls: {disable: true}, wide: true},
  render: () => <View style={{gap: 8}}>{VARIANTS.map((variant) => <Probe key={variant} testID={variant} variant={variant as TypeProps['variant']}>{variant}</Probe>)}</View>,
  play: async ({canvas}) => {
    for (const variant of VARIANTS) await expectDrawn(canvas.getByTestId(variant));
  },
};

/** A `Type` inside another keeps the outer role and color for whatever it does not set (#474). */
export const Nested: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <Probe testID="outer" variant="headlineSmall" color="primary">
      Booked with <Type testID="inherits">Alex Morgan</Type> <Type testID="recolored" color="error">late</Type>
    </Probe>
  ),
  play: async ({canvas}) => {
    const outer = getComputedStyle(canvas.getByTestId('outer'));
    const inherits = getComputedStyle(canvas.getByTestId('inherits'));
    const recolored = getComputedStyle(canvas.getByTestId('recolored'));
    await expect([inherits.fontSize, inherits.color]).toEqual([outer.fontSize, outer.color]);
    await expect(recolored.fontSize).toBe(outer.fontSize);
    await expect(recolored.color).not.toBe(outer.color);
  },
};

function Swatches() {
  const {colors} = useTheme();
  return (
    <View style={{gap: 4}}>
      {PAIRS.map(([color, on]) => (
        <View key={color} style={{backgroundColor: colors[on], padding: 8}}>
          <Probe testID={color} color={color} variant="bodyLarge">{`${color} on ${on}`}</Probe>
        </View>
      ))}
    </View>
  );
}

export const ColorRoles: Story = {
  parameters: {controls: {disable: true}},
  render: () => <Swatches />,
  play: async ({canvas}) => {
    for (const [color] of PAIRS) await expectDrawn(canvas.getByTestId(color));
  },
};

function Overridden() {
  const theme = useTheme();
  drawn.error = rgb(theme.colors.error);
  const value = {
    ...theme,
    colors: {...theme.colors, onSurface: theme.colors.primary},
    typescale: {...theme.typescale, titleLarge: {...theme.typescale.titleLarge, fontSize: 30, lineHeight: 38}},
  };
  return (
    <ThemeContext.Provider value={value}>
      <Probe testID="themed">Themed title</Probe>
      <Probe testID="large" variant="titleLarge">Large title</Probe>
      <Type testID="styled" variant="titleLarge" style={{fontSize: 40, color: theme.colors.error}}>Styled title</Type>
    </ThemeContext.Provider>
  );
}

/** Roles are read from the nearest theme, and the caller's `style` wins over both. */
export const ThemeAndStyle: Story = {
  parameters: {controls: {disable: true}},
  render: () => <Overridden />,
  play: async ({canvas}) => {
    await expectDrawn(canvas.getByTestId('themed'));
    await expectDrawn(canvas.getByTestId('large'));
    await expect(getComputedStyle(canvas.getByTestId('large')).fontSize).toBe('30px');
    const styled = getComputedStyle(canvas.getByTestId('styled'));
    await expect([styled.fontSize, styled.color]).toEqual(['40px', drawn.error]);
  },
};

/** A device's `View` inside text passes nothing down, so a `Type` under it takes the defaults again. */
export const NestedAcrossView: Story = {
  parameters: {controls: {disable: true}},
  tags: ['!autodocs'],
  render: () => (
    <Type variant="headlineSmall" color="primary">
      {/* What React Native's own View puts in the tree on a device; react-native-web inherits through CSS. */}
      <TextAncestor.Provider value={false}>
        <Probe testID="under-view">Under a view</Probe>
      </TextAncestor.Provider>
    </Type>
  ),
  play: async ({canvas}) => expectDrawn(canvas.getByTestId('under-view')),
};
