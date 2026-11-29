import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Pagination} from './Pagination';
import {narrow, narrowRtl} from './storyFrames';

const meta = {
  title: 'Navigation/Pagination',
  component: Pagination,
  tags: ['autodocs'],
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
    labels: {navigation: 'Paginación', previous: 'Página anterior', next: 'Página siguiente', summary: (p: number, n: number) => 'Página ' + p + ' de ' + n},
  },
};
