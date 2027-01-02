import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {Text, View} from '../../rn';
import {Button} from '../buttons/Button';
import {shape as SHAPES} from '../../theme/tokens';
import {useTheme} from '../../theme/ThemeContext';
import {Image} from './Image';

/* Inline SVG: no network request and no binary asset. */
const picture = (fill: string) =>
  'data:image/svg+xml;utf8,' +
  `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="90"><rect width="160" height="90" fill="${fill}"/>` +
  '<circle cx="45" cy="30" r="14" fill="#eaddff"/><path d="M0 90L55 45L90 75L120 55L160 90Z" fill="#eaddff"/></svg>';
const photo = picture('#6750a4');
const otherPhoto = picture('#006a60');
/* Never loads: a data URL that is not an image, so `onError` fires without a network request. */
const broken = 'data:image/png;base64,AAAA';
/* Never settles: the Loading story holds this one request. */
const held = picture('#7d5260'); // matched by its colour, which survives the URI encoding

const SHAPE_KEYS = Object.keys(SHAPES) as (keyof typeof SHAPES)[];

const meta = {
  title: 'Core/Image',
  excludeStories: ['typeRules'],
  tags: ['autodocs'],
  component: Image,
  args: {src: photo, accessibilityLabel: 'Hills under a pale sun', style: {width: 240}, onLoad: fn(), onError: fn()},
  argTypes: {
    src: {control: 'text'},
    accessibilityLabel: {control: 'text'},
    decorative: {control: 'boolean'},
    shape: {control: 'select', options: SHAPE_KEYS},
    resizeMode: {control: 'select', options: ['cover', 'contain']},
    aspectRatio: {control: {type: 'number', step: 0.25}},
    fallback: {control: false},
  },
} satisfies Meta<typeof Image>;

export default meta;
type Story = StoryObj<typeof meta>;

const fallbackIn = (el: HTMLElement) => el.querySelector('[data-testid="image-fallback"]');
const placeholderIn = (el: HTMLElement) => el.querySelector('[data-testid="image-placeholder"]');

const loads: Story['play'] = async ({canvas, args}) => {
  const box = await canvas.findByRole('img', {name: 'Hills under a pale sun'});
  await waitFor(() => expect(placeholderIn(box)).toBeNull());
  await expect(box.querySelector('img')?.naturalWidth ?? 0).toBeGreaterThan(0);
  await expect(fallbackIn(box)).toBeNull();
  await expect(args.onLoad).toHaveBeenCalled();
  await expect(args.onError).not.toHaveBeenCalled();
};

export const Default: Story = {play: loads};

export const Wide: Story = {
  args: {aspectRatio: 16 / 9},
  play: async ({canvas}) => {
    const {width, height} = (await canvas.findByRole('img')).getBoundingClientRect();
    await expect(Math.round(width)).toBe(240);
    await expect(Math.round(height)).toBe(135);
  },
};

/** What `require()` of a bundled picture gives on Expo web. */
export const AssetObject: Story = {args: {src: {uri: photo, width: 160, height: 90}}, argTypes: {src: {control: false}}, play: loads};

/** A logo or a QR code must not be cropped: `contain` shows all of it. */
export const Contain: Story = {args: {resizeMode: 'contain', shape: 'none'}, play: loads};

/** Every corner of the theme's shape scale. `full` on a square is a circle. */
export const Shapes: Story = {
  argTypes: {shape: {control: false}, accessibilityLabel: {control: false}},
  render: (args) => (
    <View style={{flexDirection: 'row', flexWrap: 'wrap', gap: 12}}>
      {SHAPE_KEYS.map((shape) => <Image {...args} key={shape} shape={shape} accessibilityLabel={shape} style={{width: 96}} />)}
    </View>
  ),
  play: async ({canvas}) => {
    const radius = (name: string) => getComputedStyle(canvas.getByRole('img', {name})).borderTopLeftRadius;
    await canvas.findByRole('img', {name: 'none'});
    for (const key of SHAPE_KEYS) await expect(radius(key)).toBe(`${SHAPES[key]}px`);
  },
};

export const Loading: Story = {
  args: {src: held},
  beforeEach: () => {
    const Real = window.Image;
    const src = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
    window.Image = function () {
      const img = new Real();
      Object.defineProperty(img, 'src', {configurable: true, get: () => src.get!.call(img), set: (v) => { if (!String(v).includes('7d5260')) src.set!.call(img, v); }});
      return img;
    } as unknown as typeof Real;
    return () => { window.Image = Real; };
  },
  play: async ({canvas, args}) => {
    const box = await canvas.findByRole('img', {name: 'Hills under a pale sun'});
    await new Promise((r) => setTimeout(r, 200));
    await expect(placeholderIn(box)).not.toBeNull();
    await expect(fallbackIn(box)).toBeNull();
    await expect(args.onLoad).not.toHaveBeenCalled();
  },
};

/** A dead source keeps the box and the name, and shows a broken image mark. */
export const ErrorState: Story = {
  name: 'Error',
  args: {src: broken},
  play: async ({canvas, args}) => {
    const box = await canvas.findByRole('img', {name: 'Hills under a pale sun'});
    await waitFor(() => expect(fallbackIn(box)).not.toBeNull());
    await expect(placeholderIn(box)).toBeNull();
    await expect(box.querySelector('img')).toBeNull();
    await expect(args.onError).toHaveBeenCalledTimes(1);
  },
};

/** No source at all goes straight to the fallback: there is nothing to wait for. */
export const MissingSource: Story = {
  args: {src: ''},
  play: async ({canvas, args}) => {
    const box = await canvas.findByRole('img', {name: 'Hills under a pale sun'});
    await expect(fallbackIn(box)).not.toBeNull();
    await expect(placeholderIn(box)).toBeNull();
    await expect(args.onError).not.toHaveBeenCalled();
  },
};

function NoPicture() {
  const {colors, typescale} = useTheme();
  return <Text style={[typescale.labelMedium, {color: colors.onSurfaceVariant}]}>No picture</Text>;
}

export const CustomFallback: Story = {
  args: {src: broken, fallback: <NoPicture />},
  play: async ({canvas}) => {
    await expect(await canvas.findByText('No picture')).toBeVisible();
  },
};

/** For a picture that says nothing the text around it does not: screen readers skip it. */
export const Decorative: Story = {
  args: {decorative: true},
  argTypes: {accessibilityLabel: {control: false}},
  play: async ({canvas, canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('img')).not.toBeNull());
    await expect(canvas.queryByRole('img')).toBeNull();
    await expect(canvasElement.querySelector('img')!.closest('[aria-hidden="true"]')).not.toBeNull();
  },
};

/* Checked by `pnpm typecheck`: an image is named or declared decorative. */
export const typeRules = () => [
  // @ts-expect-error neither a label nor decorative
  <Image key="a" src={photo} />,
  // @ts-expect-error `decorative={false}` still needs a label
  <Image key="b" src={photo} decorative={false} />,
];

/** Records what the box shows in the very commit where `src` changes, before any effect can run. */
function SrcSwap() {
  const [src, setSrc] = React.useState(broken);
  const box = React.useRef<any>(null);
  React.useLayoutEffect(() => {
    const el = box.current as HTMLElement | null;
    if (el) el.dataset.commit = fallbackIn(el) ? 'fallback' : placeholderIn(el) ? 'placeholder' : 'image';
  }, [src]);
  return (
    <View style={{gap: 12, alignItems: 'flex-start'}}>
      <View ref={box} testID="swap-box"><Image src={src} accessibilityLabel="Swapped picture" style={{width: 160}} /></View>
      <Button onPress={() => setSrc(photo)}>First photo</Button>
      <Button onPress={() => setSrc(otherPhoto)}>Second photo</Button>
      <Button onPress={() => setSrc(broken)}>Broken photo</Button>
    </View>
  );
}

/** A new `src` starts over in its first render: no frame of the old fallback or the old picture's state. */
export const SourceChange: Story = {
  argTypes: {src: {control: false}, accessibilityLabel: {control: false}, decorative: {control: false}, shape: {control: false}, resizeMode: {control: false}, aspectRatio: {control: false}},
  render: () => <SrcSwap />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const box = canvasElement.querySelector<HTMLElement>('[data-testid="swap-box"]')!;
    const settled = (what: 'fallback' | 'image') => waitFor(async () => {
      await expect(placeholderIn(box)).toBeNull();
      await expect(fallbackIn(box) ? 'fallback' : 'image').toBe(what);
    });
    const press = async (name: string) => userEvent.click(c.getByRole('button', {name}));
    await settled('fallback');
    /* After a failure. */
    await press('First photo');
    await expect(box.dataset.commit).toBe('placeholder');
    await settled('image');
    /* After a success. */
    await press('Second photo');
    await expect(box.dataset.commit).toBe('placeholder');
    await settled('image');
    /* And back to a source that failed before: it is tried again. */
    await press('Broken photo');
    await expect(box.dataset.commit).toBe('placeholder');
    await settled('fallback');
  },
};
