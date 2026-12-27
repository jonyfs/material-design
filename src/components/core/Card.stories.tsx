import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Text, View} from '../../rn';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import {expectPressKeepsElevation} from '../../testing/expectPressedElevation';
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
    media: {control: false},
  },
} satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Elevated: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
export const Outlined: Story = {args: {variant: 'outlined'}};
/** Without `accessibilityLabel` the card is named by the text it shows; a label must contain that text (WCAG 2.5.3). */
export const Pressable: Story = {args: {onPress: () => {}}};

/** M3: a pressable elevated card stays at level 1 while pressed; the state layer carries the press (#230). */
export const PressKeepsElevation: Story = {
  args: {onPress: () => {}},
  play: async ({canvasElement}) => {
    await expectPressKeepsElevation(await within(canvasElement).findByRole('button', {name: /^Weekly summary/}));
  },
};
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
/** Web: clipping keeps the copy's 16dp inset; only the clip moves out to the card's edges. */
export const Clipped: Story = {
  args: {clip: true, accessibilityLabel: 'Clipped card'},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const card = c.getByLabelText('Clipped card').getBoundingClientRect();
    const title = c.getByText('Weekly summary').getBoundingClientRect();
    await expect({left: Math.round(title.left - card.left), top: Math.round(title.top - card.top)}).toEqual({left: 16, top: 16});
  },
};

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
  args: {onPress: () => {}}, play: async ({canvasElement}) => {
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

/** A header image filled from the theme, standing in for a photo. */
function Media() {
  const {colors} = useTheme();
  return <View testID="card-media" style={{height: 120, backgroundColor: colors.tertiaryContainer}} />;
}

/** Web: media reaches the card's edges and corners, while the copy below keeps its 16dp inset. */
export const MediaEdgeToEdge: Story = {
  args: {media: <Media />, accessibilityLabel: 'Weekly summary card'},
  play: async ({canvasElement, args}) => {
    await expect(within(canvasElement).getByRole('group', {name: 'Weekly summary card'})).toBeInTheDocument();
    /* The border sits outside the clip, so the media starts one border width in (1dp on outlined, more if `style` sets it). */
    const c = within(canvasElement);
    const b = parseFloat(getComputedStyle(c.getByLabelText('Weekly summary card')).borderTopWidth) || 0;
    const card = c.getByLabelText('Weekly summary card').getBoundingClientRect();
    const media = (await c.findByTestId('card-media')).getBoundingClientRect();
    const title = c.getByText('Weekly summary').getBoundingClientRect();
    /* Offsets of the media from the card's box, rounded to whole px: all zero when it is edge to edge. */
    await expect({left: Math.round(media.left - card.left), top: Math.round(media.top - card.top), width: Math.round(media.width - card.width)})
      .toEqual({left: b, top: b, width: 0 - 2 * b});
    await expect(Math.round(title.left - card.left)).toBe(16 + b);
    /* The clip that rounds the media sits on the card's edges with the card's corner radius. */
    const root = c.getByLabelText('Weekly summary card');
    let clipper = c.getByTestId('card-media').parentElement!;
    while (getComputedStyle(clipper).overflow !== 'hidden' && clipper !== root) clipper = clipper.parentElement!;
    await expect(clipper).not.toBe(root);
    const box = clipper.getBoundingClientRect();
    await expect({left: Math.round(box.left - card.left), top: Math.round(box.top - card.top), width: Math.round(box.width - card.width)})
      .toEqual({left: b, top: b, width: 0 - 2 * b});
    await expect(parseFloat(getComputedStyle(clipper).borderTopLeftRadius)).toBe(parseFloat(getComputedStyle(root).borderTopLeftRadius) - b);
  },
};

/** Web: the same media in an outlined card meets the 1dp border, with its corners 1dp tighter. */
export const MediaOutlined: Story = {...MediaEdgeToEdge, args: {...MediaEdgeToEdge.args, variant: 'outlined'}};

/** Web: a thicker border set through `style` still meets the clip: the inset and the corners follow the resolved width (#265). */
export const MediaThickBorder: Story = {...MediaEdgeToEdge, args: {...MediaEdgeToEdge.args, variant: 'outlined', style: {width: '100%', maxWidth: 320, borderWidth: 3}}};

/** A plain block for layout checks, filled from the theme. */
function Block({id}: {id: string}) {
  const {colors} = useTheme();
  return <View testID={id} style={{height: 20, backgroundColor: colors.secondaryContainer}} />;
}

const offset = (el: HTMLElement, from: HTMLElement) => {
  const a = el.getBoundingClientRect();
  const b = from.getBoundingClientRect();
  return {left: Math.round(a.left - b.left), top: Math.round(a.top - b.top)};
};

/** Web: layout set through `style` on a clipped card still reaches the children: `gap`, a custom padding, and `padding: 0` for full bleed. */
export const ClippedLayoutStyle: Story = {
  render: () => (
    <View style={{gap: 16}}>
      <Card clip accessibilityLabel="Gap card" style={{width: 240, gap: 8}}><Block id="gap-a" /><Block id="gap-b" /></Card>
      <Card clip accessibilityLabel="Padded card" style={{width: 240, padding: 24}}><Block id="padded" /></Card>
      <Card clip accessibilityLabel="Bleed card" style={{width: 240, padding: 0}}><Block id="bleed" /></Card>
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const a = c.getByTestId('gap-a').getBoundingClientRect();
    await expect(Math.round(c.getByTestId('gap-b').getBoundingClientRect().top - a.bottom)).toBe(8);
    await expect(offset(c.getByTestId('padded'), c.getByLabelText('Padded card'))).toEqual({left: 24, top: 24});
    await expect(offset(c.getByTestId('bleed'), c.getByLabelText('Bleed card'))).toEqual({left: 0, top: 0});
  },
};

/** Web: media with empty children (`false`, `''`) leaves no padded band below it; `media={false}` is no media. */
export const MediaOnly: Story = {
  render: () => (
    <View style={{gap: 16}}>
      <Card media={<Media />} accessibilityLabel="False children" style={{width: 240}}>{false}</Card>
      <Card media={<Media />} accessibilityLabel="Empty string children" style={{width: 240}}>{''}</Card>
      <Card media={false} accessibilityLabel="No media card" style={{width: 240}}><Body /></Card>
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const name of ['False children', 'Empty string children']) {
      await expect(Math.round(c.getByLabelText(name).getBoundingClientRect().height)).toBe(120);
    }
    const plain = c.getByLabelText('No media card');
    await expect([...plain.querySelectorAll('*')].some((n) => getComputedStyle(n).overflow === 'hidden')).toBe(false);
  },
};

/** Web: hovering the media of a pressable card shows the state layer over it, not hidden beneath the image. */
export const PressableMediaHover: Story = {
  args: {media: <Media />, onPress: () => {}},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const card = c.getByRole('button', {name: /^Weekly summary/});
    const media = c.getByTestId('card-media');
    await userEvent.hover(media);
    await waitFor(() => expect(findStateLayers(card).length).toBeGreaterThan(0));
    const layer = findStateLayers(card)[0];
    /* Same stacking context and z-index, so the later node paints on top. */
    await expect(Boolean(media.compareDocumentPosition(layer) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    await userEvent.unhover(media);
  },
};

/** Web: M3 lifts a pressable card on hover, elevated from level 1 to 2, filled and outlined from 0 to 1, and drops it back after (#300). */
export const HoverLift: Story = {
  render: () => (
    <View style={{gap: 16}}>
      {(['elevated', 'filled', 'outlined'] as const).map((v) => (
        <Card key={v} variant={v} onPress={() => {}} style={{width: 240}}><Body title={`Hover ${v}`} /></Card>
      ))}
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    for (const v of ['elevated', 'filled', 'outlined']) {
      const card = c.getByRole('button', {name: new RegExp(`^Hover ${v}`)});
      const rest = getComputedStyle(card).boxShadow;
      if (v === 'elevated') await expect(rest).not.toBe('none');
      else await expect(rest).toBe('none');
      await userEvent.hover(card);
      await waitFor(() => expect(getComputedStyle(card).boxShadow).not.toBe(rest));
      await expect(getComputedStyle(card).boxShadow).not.toBe('none');
      await userEvent.unhover(card);
      await waitFor(() => expect(getComputedStyle(card).boxShadow).toBe(rest));
    }
  },
};

/** A static card has no hover state, so it does not lift. */
export const StaticNoHoverLift: Story = {
  args: {variant: 'filled', accessibilityLabel: 'Static card'},
  play: async ({canvasElement}) => {
    const card = within(canvasElement).getByLabelText('Static card');
    await userEvent.hover(card);
    await new Promise((r) => setTimeout(r, 50));
    await expect(getComputedStyle(card).boxShadow).toBe('none');
    await userEvent.unhover(card);
  },
};

/** Web: M3 keeps the resting elevation while pressed, so a press under the pointer drops the hover lift (#300). */
export const PressDropsHoverLift: Story = {
  render: () => (
    <Card variant="elevated" onPress={() => {}} style={{width: 240}}><Body title="Press elevated" /></Card>
  ),
  play: async ({canvasElement}) => {
    const card = within(canvasElement).getByRole('button', {name: /^Press elevated/});
    const rest = getComputedStyle(card).boxShadow;
    await userEvent.hover(card);
    await waitFor(() => expect(getComputedStyle(card).boxShadow).not.toBe(rest));
    await userEvent.pointer({keys: '[MouseLeft>]', target: card});
    await waitFor(() => expect(getComputedStyle(card).boxShadow).toBe(rest));
    await userEvent.pointer({keys: '[/MouseLeft]', target: card});
    await userEvent.unhover(card);
  },
};

/** An `accessibilityRole` handed through untyped props (not in `CardProps`) wins over the named card's group role. */
export const StaticKeepsUntypedRole: Story = {
  args: {accessibilityLabel: 'Weekly summary', ...({accessibilityRole: 'summary'} as object)},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('region', {name: 'Weekly summary'})).toBeVisible();
    await expect(canvas.queryByRole('group')).not.toBeInTheDocument();
  },
};
