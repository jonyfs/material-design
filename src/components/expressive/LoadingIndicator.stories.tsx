import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, waitFor, within} from 'storybook/test';
import {View} from '../../rn';
import {sampleApart, wait} from '../../testing/motionProbe';
import {hydrate} from '../../testing/hydrate';
import {LoadingIndicator} from './LoadingIndicator';

const meta = {
  title: 'Expressive/LoadingIndicator',
  tags: ['autodocs'],
  component: LoadingIndicator,
  args: {size: 48, contained: false},
  argTypes: {
    size: {control: {type: 'range', min: 24, max: 160, step: 4}},
    contained: {control: 'boolean'},
    color: {control: 'color'},
  },
} satisfies Meta<typeof LoadingIndicator>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Contained: Story = {args: {contained: true}};
export const Large: Story = {args: {size: 120}};
export const CustomColor: Story = {args: {color: '#d0021b'}};

const parts = (root: HTMLElement) => {
  const svg = root.querySelector('svg')!;
  return {path: svg.querySelector('path')!, mover: svg.parentElement!};
};

const commits = {count: 0};
/** It morphs and turns while React stays idle: no commit anywhere in its tree. */
export const NoRenderPerFrame: Story = {
  globals: {motion: 'full'},
  render: function Counted(args) {
    const [size, setSize] = React.useState(args.size);
    return (
      <React.Profiler id="indicator" onRender={() => { commits.count += 1; }}>
        <LoadingIndicator {...args} size={size} />
        <button type="button" onClick={() => setSize(64)}>Resize</button>
      </React.Profiler>
    );
  },
  parameters: {controls: {disable: true}},
  play: async ({canvas, canvasElement, userEvent}) => {
    const {path, mover} = parts(canvasElement);
    await wait(100);
    const before = commits.count;
    const drawn = new Set<string>();
    await waitFor(() => { drawn.add(path.getAttribute('d')!); expect(drawn.size).toBeGreaterThan(5); }, {timeout: 10000, interval: 40});
    await expect(commits.count).toBe(before);
    const [a, b] = await sampleApart(() => getComputedStyle(mover).transform);
    await expect(a).not.toBe(b);
    /* The counter does count: a real change is a commit. */
    await userEvent.click(canvas.getByRole('button', {name: 'Resize'}));
    await expect(commits.count).toBeGreaterThan(before);
    await expect(canvasElement.querySelector('svg')!.clientWidth).toBe(64);
  },
};

/** It turns around its own centre wherever it is placed: the turning box is exactly the shape, also in a wide column. */
export const TurnsInPlace: Story = {
  render: (args) => (
    <View style={{width: 320, gap: 16}}>
      <LoadingIndicator {...args} />
      <LoadingIndicator {...args} contained />
    </View>
  ),
  play: async ({canvasElement}) => {
    for (const svg of canvasElement.querySelectorAll('svg')) {
      const mover = svg.parentElement!;
      await expect([mover.offsetWidth, mover.offsetHeight]).toEqual([svg.clientWidth, svg.clientHeight]);
    }
  },
};

/** Unmounted, it leaves the path alone: nothing goes on running. */
export const StopsOnUnmount: Story = {
  globals: {motion: 'full'},
  render: function Unmounts(args) {
    const [on, setOn] = React.useState(true);
    return <>{on ? <LoadingIndicator {...args} /> : null}<button type="button" onClick={() => setOn(false)}>Remove</button></>;
  },
  play: async ({canvas, canvasElement, userEvent}) => {
    const {path} = parts(canvasElement);
    const start = path.getAttribute('d');
    await waitFor(() => expect(path.getAttribute('d')).not.toBe(start));
    await userEvent.click(canvas.getByRole('button', {name: 'Remove'}));
    await expect(path.isConnected).toBe(false);
    const [a, b] = await sampleApart(() => path.getAttribute('d'), 800);
    await expect(a).toBe(b);
  },
};

/** Reduced motion: no morph and no turn, a slow fade shows that it is still working. */
export const ReducedMotion: Story = {
  globals: {motion: 'reduced'},
  play: async ({canvasElement}) => {
    const {path, mover} = parts(canvasElement);
    const [a, b] = await sampleApart(() => ({d: path.getAttribute('d'), transform: getComputedStyle(mover).transform}), 700);
    await expect(a).toEqual(b);
    await expect(a.transform).toBe('none');
    const seen = new Set<string>();
    await waitFor(() => { seen.add(getComputedStyle(mover).opacity); expect(seen.size).toBeGreaterThan(3); }, {timeout: 5000});
    await expect(Math.min(...[...seen].map(Number))).toBeGreaterThanOrEqual(0.5);
  },
};

/* #407: server HTML is CSS only until it hydrates, so CSS has to honour the preference; after that the hook decides,
   `__mdReducedMotion` included. The media feature itself is emulated, which only the test runner can do, so the story
   is hidden from the sidebar. */
export const ServerHtmlUnderReducedMotion: Story = {
  tags: ['!autodocs', '!dev'],
  play: async ({args}) => {
    if (!('__vitest_browser__' in globalThis)) return;
    const {commands} = await import('vitest/browser');
    /* Defined in vitest.config.ts. */
    const prefer = (commands as unknown as {emulateReducedMotion: (v: 'reduce' | 'no-preference') => Promise<void>}).emulateReducedMotion;
    const osReduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const initial = osReduced();
    const forced = globalThis as {__mdReducedMotion?: boolean};
    const before = forced.__mdReducedMotion;
    const running = (root: Element) => getComputedStyle(parts(root as HTMLElement).mover).animationName;
    /** The animation in the server HTML, then the one left after hydration. */
    const visit = async (reduced: boolean) => {
      await prefer(reduced ? 'reduce' : 'no-preference');
      let server = '';
      const page = await hydrate(<LoadingIndicator {...args} />, reduced, (c: Element) => { server = running(c); });
      try {
        if (forced.__mdReducedMotion === false) await waitFor(() => expect(running(page.container)).not.toBe(server));
        else await waitFor(() => expect(running(page.container)).not.toBe('none'));
        await expect(page.container.querySelector('style')).toBeNull();
        await expect(page.errors).toEqual([]);
        return {server, client: running(page.container)};
      } finally {
        page.unmount();
      }
    };
    try {
      delete forced.__mdReducedMotion;
      const full = await visit(false);
      await expect(full.server).not.toBe('none');
      await expect(full.client).toBe(full.server);

      const reduced = await visit(true);
      await expect(reduced.server).toBe('md-server-pulse');
      await expect(reduced.client).not.toBe(full.client);

      /* The override wins over the OS preference once React is running. */
      forced.__mdReducedMotion = false;
      const overridden = await visit(true);
      await expect(overridden.client).toBe(full.client);
    } finally {
      forced.__mdReducedMotion = before;
      if (before === undefined) delete forced.__mdReducedMotion;
      /* Not `null`: that follows the machine's setting, and would leave later stories on this page reduced. */
      await prefer(initial ? 'reduce' : 'no-preference');
    }
    await expect(osReduced()).toBe(initial);
  },
};

/** The spoken name defaults to "Loading" and can be replaced, for a translation or a more specific message. */
export const CustomLabel: Story = {
  args: {accessibilityLabel: 'Loading messages'},
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading messages'})).toBeInTheDocument();
  },
};
export const DefaultLabel: Story = {
  play: async ({canvasElement}) => {
    await expect(within(canvasElement).getByRole('progressbar', {name: 'Loading'})).toBeInTheDocument();
  },
};
