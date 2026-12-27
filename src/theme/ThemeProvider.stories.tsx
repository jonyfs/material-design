import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor} from 'storybook/test';
import {Text, View} from '../rn';
import {BarChart} from '../components/charts/BarChart';
import {ThemeProvider} from './ThemeProvider';
import {ThemeContext, useTheme} from './ThemeContext';

/** A surface and a title that take their corner, size and face from the nearest provider. */
function Sample({name, children}: {name: string; children?: React.ReactNode}) {
  const {colors, shape, typescale} = useTheme();
  return (
    <View testID={name} style={{backgroundColor: colors.secondaryContainer, borderRadius: shape.medium, padding: 16, gap: 8}}>
      <Text testID={`${name}-title`} style={[typescale.titleLarge, {color: colors.onSecondaryContainer}]}>{name}</Text>
      {children}
    </View>
  );
}

type Args = {cornerRadius: number; titleSize: number};

const meta = {
  title: 'Theme/ThemeProvider',
  tags: ['autodocs'],
  parameters: {a11y: {test: 'error'}},
  args: {cornerRadius: 4, titleSize: 28},
  argTypes: {
    cornerRadius: {control: {type: 'range', min: 0, max: 48, step: 4}, description: '`shape.medium` of the provider'},
    titleSize: {control: {type: 'range', min: 16, max: 40, step: 2}, description: '`typescale.titleLarge.fontSize` of the provider'},
  },
  render: ({cornerRadius, titleSize}) => <Override cornerRadius={cornerRadius} titleSize={titleSize} />,
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

/* The toolbar's mode, so the inner providers follow it: a provider takes nothing from the one above. */
function Override({cornerRadius, titleSize}: Args) {
  const {mode} = useTheme();
  return (
    <ThemeProvider mode={mode} shape={{medium: cornerRadius}} typescale={{titleLarge: {fontSize: titleSize}}}>
      <Sample name="Override" />
    </ThemeProvider>
  );
}

const radius = (el: HTMLElement) => getComputedStyle(el).borderTopLeftRadius;
const font = (el: HTMLElement) => getComputedStyle(el);

export const Default: Story = {
  play: async ({canvas}) => {
    await expect(radius(canvas.getByTestId('Override'))).toBe('4px');
    const title = font(canvas.getByTestId('Override-title'));
    await expect(title.fontSize).toBe('28px');
    /* The override is merged into the role: the line height of the token is still there. */
    await expect(title.lineHeight).toBe('28px');
  },
};

function NestedDemo() {
  const {mode} = useTheme();
  return (
    <ThemeProvider mode={mode} shape={{medium: 24}} typescale={{titleLarge: {fontSize: 32}}}>
      <Sample name="Outer">
        <ThemeProvider mode={mode} shape={{medium: 0}}>
          <Sample name="Inner" />
        </ThemeProvider>
        <ThemeProvider mode={mode}>
          <Sample name="Plain" />
        </ThemeProvider>
        <Sample name="Sibling" />
      </Sample>
    </ThemeProvider>
  );
}

/** A nested provider does not inherit these props, as it does not inherit `theme` or `variant`: what it leaves out is the library's own. */
export const Nested: Story = {
  render: () => <NestedDemo />,
  play: async ({canvas}) => {
    const read = (name: string) => [radius(canvas.getByTestId(name)), font(canvas.getByTestId(`${name}-title`)).fontSize];
    await expect(read('Outer')).toEqual(['24px', '32px']);
    await expect(read('Inner')).toEqual(['0px', '22px']);
    await expect(read('Plain')).toEqual(['12px', '22px']);
    await expect(read('Sibling')).toEqual(['24px', '32px']);
  },
};

function CopiedRole() {
  const {typescale, mode} = useTheme();
  return (
    <ThemeProvider mode={mode} typescale={{titleLarge: {...typescale.titleLarge, fontSize: 30}}}>
      <Sample name="Copied" />
    </ThemeProvider>
  );
}

function BrandDemo() {
  const theme = useTheme();
  const branded = React.useMemo(() => ({...theme, typeface: {...theme.typeface, brand: 'Georgia'}}), [theme]);
  return (
    <ThemeContext.Provider value={branded}>
      <Sample name="Branded">
        <CopiedRole />
        <ThemeProvider mode={theme.mode} typescale={{titleLarge: {fontFamily: 'Courier New'}}}>
          <Sample name="Written" />
        </ThemeProvider>
      </Sample>
    </ThemeContext.Provider>
  );
}

/** A role copied from a branded theme drops that face under a new provider; a `fontFamily` you write stays. */
export const BrandFace: Story = {
  render: () => <BrandDemo />,
  play: async ({canvas}) => {
    const family = (name: string) => font(canvas.getByTestId(`${name}-title`)).fontFamily;
    await expect(family('Branded')).toBe('Georgia');
    await expect(family('Copied')).not.toContain('Georgia');
    await expect(font(canvas.getByTestId('Copied-title')).fontSize).toBe('30px');
    await expect(family('Written')).toContain('Courier New');
  },
};

const LABELS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/* The size alone: the line height stays the token's 16, the likely way a consumer writes it. */
const BIG_LABELS = {labelSmall: {fontSize: 22}};

function BigLabelsDemo() {
  const {mode} = useTheme();
  const series = [{label: 'Share', data: LABELS.map((_, i) => 1000 * (i + 1))}];
  return (
    <ThemeProvider mode={mode} typescale={BIG_LABELS}>
      <View style={{width: 360, gap: 16}}>
        <View testID="vertical">
          <BarChart series={series} labels={LABELS} unit="MW" title="Vertical" />
        </View>
        <View testID="horizontal">
          <BarChart series={[{label: 'Share', data: [3, 2]}]} labels={['North', 'South']} orientation="horizontal" title="Horizontal" />
        </View>
      </View>
    </ThemeProvider>
  );
}

/** Chart gutters, label thinning and label rows are measured with the provider's `labelSmall`, so a larger one is not cut. */
export const ChartLabels: Story = {
  render: () => <BigLabelsDemo />,
  play: async ({canvas}) => {
    await waitFor(() => expect(canvas.getByText('Jan')).toBeVisible());
    const labels = ['vertical', 'horizontal'].flatMap((id) =>
      [...canvas.getByTestId(id).querySelectorAll<HTMLElement>('[dir]')].filter((el) => el.childElementCount === 0 && getComputedStyle(el).fontSize === '22px'),
    );
    await expect(labels.length).toBeGreaterThan(5);
    const clipped = labels.filter((el) => el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight).map((el) => el.textContent);
    await expect(clipped).toEqual([]);
    /* The painted text, not its slot: neighbouring slots may touch at the clamped ends. */
    const painted = (el: Element) => {
      const range = document.createRange();
      range.selectNodeContents(el);
      return range.getBoundingClientRect();
    };
    const boxes = LABELS.flatMap((l) => canvas.queryByText(l) ?? []).map(painted);
    boxes.slice(1).forEach((box, i) => expect(box.left).toBeGreaterThanOrEqual(boxes[i]!.right - 1));
  },
};
