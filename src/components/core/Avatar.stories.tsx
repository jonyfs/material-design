import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {View} from '../../rn';
import {Button} from '../buttons/Button';
import {Avatar, AvatarGroup} from './Avatar';

const photo =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96"><rect width="96" height="96" fill="#6750a4"/><circle cx="48" cy="38" r="18" fill="#eaddff"/><rect x="18" y="62" width="60" height="40" rx="20" fill="#eaddff"/></svg>',
  );

const meta = {
  title: 'Core/Avatar',
  tags: ['autodocs'],
  component: Avatar,
  args: {name: 'Ada Lovelace', size: 'm', shape: 'circle'},
  argTypes: {
    size: {control: 'select', options: ['xs', 's', 'm', 'l', 'xl']},
    shape: {control: 'select', options: ['circle', 'rounded']},
    status: {control: 'select', options: [undefined, 'online', 'away', 'busy', 'offline']},
    statusLabel: {control: 'text'},
    accessibilityLabel: {control: 'text'},
    name: {control: 'text'},
    src: {control: 'text'},
    icon: {control: 'text'},
  },
} satisfies Meta<typeof Avatar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Initials: Story = {};
export const Image: Story = {args: {src: photo}};
export const IconFallback: Story = {args: {name: '', icon: 'person'}};
export const Rounded: Story = {args: {shape: 'rounded'}};
export const WithStatus: Story = {args: {status: 'online'}};
export const Large: Story = {args: {size: 'xl', status: 'busy'}};

export const Default: Story = {};
export const Anonymous: Story = {args: {name: '', icon: 'person', status: 'offline'}};
export const SingleWord: Story = {args: {name: 'Marina'}};
export const LongName: Story = {args: {name: 'Maria da Conceicao de Albuquerque Montenegro', size: 'xs'}};
export const Rtl: Story = {
  args: {status: 'online', size: 'xl'},
  decorators: [(Story) => <View style={{direction: 'rtl', width: 120} as object}><Story /></View>],
};

export const GroupOverflowRtl: Story = {
  render: () => (
    <View style={{direction: 'rtl'} as object}>
      <AvatarGroup
        max={2}
        people={Array.from({length: 120}, (_, i) => ({name: 'Person ' + i}))}
      />
    </View>
  ),
};

export const Group: Story = {
  render: () => (
    <AvatarGroup
      max={3}
      people={[{name: 'Ada Lovelace'}, {name: 'Grace Hopper'}, {name: 'Alan Turing'}, {name: 'Linus Torvalds'}, {name: 'Margaret Hamilton'}]}
    />
  ),
  /* Three avatars and the "+2" are items of one list, and each keeps its own name. */
  play: async ({canvas}) => {
    await expect(within(await canvas.findByRole('list', {name: '5 people'})).getAllByRole('listitem')).toHaveLength(4);
    await expect(canvas.getByRole('img', {name: 'Ada Lovelace'})).toBeInTheDocument();
    await expect(canvas.getByLabelText('and 2 more')).toBeInTheDocument();
  },
};

/* Never loads: a data URL that is not an image, so `onError` fires without a network request. */
const broken = 'data:image/png;base64,AAAA';

/** Records what the avatar shows in the very commit where `src` changes, before any effect can run. */
function SrcSwap() {
  const [src, setSrc] = React.useState(broken);
  const box = React.useRef<any>(null);
  React.useLayoutEffect(() => {
    const el = box.current as HTMLElement | null;
    if (el && src !== broken) el.dataset.firstCommit = el.querySelector('img') ? 'image' : (el.textContent || 'empty');
  }, [src]);
  return (
    <View style={{gap: 12, alignItems: 'flex-start'}}>
      <View ref={box} testID="swap-box"><Avatar name="Ada Lovelace" src={src} /></View>
      <Button onPress={() => setSrc(photo)}>Load a working photo</Button>
    </View>
  );
}

/** A failed photo falls back to initials; a new `src` is tried in its first render, with no frame of stale initials (#230). */
export const SrcChangeAfterFailure: Story = {
  render: () => <SrcSwap />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const box = canvasElement.querySelector<HTMLElement>('[data-testid="swap-box"]')!;
    await waitFor(() => expect(box.textContent).toBe('AL'));
    await userEvent.click(c.getByRole('button', {name: 'Load a working photo'}));
    await waitFor(() => expect(box.dataset.firstCommit).toBeDefined());
    await expect(box.dataset.firstCommit).toBe('image');
  },
};

/** Every spoken string can be replaced, for a translated app: the status word, the whole name, the group and its overflow (#230). */
export const CustomLabels: Story = {
  render: () => (
    <View style={{gap: 12, alignItems: 'flex-start'}}>
      <Avatar name="Ada Lovelace" status="busy" statusLabel="in a meeting" />
      <Avatar name="" status="online" accessibilityLabel="Guest account, available" />
      <AvatarGroup
        max={2}
        accessibilityLabel="Four reviewers"
        overflowLabel={(n) => `plus ${n} other reviewers`}
        people={[{id: 'a', name: 'Ada Lovelace'}, {id: 'g', name: 'Grace Hopper'}, {id: 't', name: 'Alan Turing'}, {id: 'h', name: 'Margaret Hamilton'}]}
      />
    </View>
  ),
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const busy = c.getByRole('img', {name: 'Ada Lovelace, in a meeting'});
    c.getByRole('img', {name: 'Guest account, available'});
    c.getByRole('list', {name: 'Four reviewers'});
    await expect(c.getByLabelText('plus 2 other reviewers')).toBeVisible();
    /* `accessible` is for iOS; on the web it must not make the avatar a tab stop. */
    await expect(busy.hasAttribute('tabindex')).toBe(false);
    await expect(canvasElement.querySelectorAll('[tabindex]:not([tabindex="-1"])')).toHaveLength(0);
  },
};
