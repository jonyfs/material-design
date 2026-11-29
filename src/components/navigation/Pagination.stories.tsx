import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Pagination} from './Pagination';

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
