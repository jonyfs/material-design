import React from 'react';
import {expect, waitFor} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Pagination} from './Pagination';
import {narrow, narrowRtl} from './storyFrames';

const meta = {
  title: 'Navigation/Pagination',
  tags: ['autodocs'],
  component: Pagination,
  args: {page: 1, pageCount: 20, siblings: 1, compact: false},
  argTypes: {
    page: {control: {type: 'number', min: 1}},
    pageCount: {control: {type: 'number', min: 1}},
    siblings: {control: {type: 'number', min: 0, max: 3}},
    compact: {control: 'boolean'},
  },
  render: (args) => {
    const [page, setPage] = React.useState(args.page);
    React.useEffect(() => setPage(args.page), [args.page]);
    return <Pagination {...args} page={page} onChange={setPage} />;
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const MiddlePage: Story = {args: {page: 10}};
export const LastPage: Story = {args: {page: 20}};
export const FewPages: Story = {args: {pageCount: 5, page: 2}};
export const WideWindow: Story = {args: {page: 10, siblings: 2}};
export const Compact: Story = {args: {compact: true, page: 3}};

/** At 320dp the numbered row (about 430dp) cannot fit, so it falls back to "Page 10 of 20" with arrows by itself. */
export const NarrowFallsBackToSummary: Story = {args: {page: 10}, decorators: [narrow]};
export const NarrowRtl: Story = {args: {page: 10}, decorators: [narrowRtl]};
export const TranslatedLabels: Story = {
  args: {
    compact: true,
    page: 3,
    labels: {navigation: 'Pagination', previous: 'Previous page', next: 'Next page', summary: (p: number, n: number) => 'Page ' + p + ' of ' + n},
  },
};

/** Web: hover, focus and press tint the control with the state-layer tokens (hover 0.08, focus 0.10, pressed 0.10). */
export const StateLayers: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelectorAll('[aria-label^="Page"]:not([aria-current])').length).toBeGreaterThan(0));
    await expectStateLayers(canvasElement.querySelectorAll<HTMLElement>('[aria-label^="Page"]:not([aria-current])')[0], {radius: 20});
  },
};

/** The landmark renders as a named nav; the summary is a polite live region so a page turn is announced;
 *  numbered buttons carry aria-current only (aria-selected is not allowed on role=button). */
export const Semantics: Story = {
  args: {page: 3, pageCount: 5},
  play: async ({canvasElement}) => {
    const nav = await waitFor(() => {
      const n = canvasElement.querySelector('nav[aria-label="Pagination"], [role="navigation"][aria-label="Pagination"]');
      if (!n) throw new Error('no navigation landmark');
      return n;
    });
    const buttons = nav.querySelectorAll('[aria-label^="Page "]');
    expect(buttons.length).toBe(5);
    buttons.forEach((b) => expect(b.hasAttribute('aria-selected')).toBe(false));
    expect(nav.querySelector('[aria-current="page"]')?.getAttribute('aria-label')).toBe('Page 3');
  },
};
export const SummaryIsLive: Story = {
  args: {compact: true, page: 3},
  play: async ({canvasElement}) => {
    const summary = await waitFor(() => {
      const t = Array.from(canvasElement.querySelectorAll('*')).find((el) => el.textContent === 'Page 3 of 20' && !el.children.length);
      if (!t) throw new Error('no summary');
      return t;
    });
    expect(summary.closest('[aria-live="polite"]')).not.toBeNull();
  },
};
