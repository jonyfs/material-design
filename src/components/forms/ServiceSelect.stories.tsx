import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fireEvent, fn, userEvent, waitFor} from 'storybook/test';
import {state} from '../../theme/tokens.js';
import {View} from '../../rn';
import {Button} from '../buttons/Button';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {ServiceSelect} from './ServiceSelect';

const services = [
  {id: 'cut', name: 'Haircut', minutes: 45, price: 60, description: 'Wash, cut and finish'},
  {id: 'color', name: 'Coloring', minutes: 120, price: 180, priceFrom: true, description: 'Price depends on hair length'},
  {id: 'nails', name: 'Manicure', minutes: 30, price: 40},
];

const meta = {
  title: 'Forms/ServiceSelect',
  tags: ['autodocs'],
  component: ServiceSelect,
  args: {services, selected: ['cut'], multiple: true, currency: 'USD', locale: 'en-US', showTotal: true, onChange: fn()},
  argTypes: {multiple: {control: 'boolean'}, showTotal: {control: 'boolean'}, currency: {control: 'select', options: ['USD', 'EUR', 'BRL']}, max: {control: {type: 'number', min: 1}}},
  render: (args) => {
    const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
    React.useEffect(() => setSel(args.selected ?? []), [args.selected]);
    return <ServiceSelect {...args} selected={sel} onChange={(ids) => { setSel(ids); args.onChange?.(ids); }} />;
  },
} satisfies Meta<typeof ServiceSelect>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const SingleChoice: Story = {args: {multiple: false}};
export const NoTotal: Story = {args: {showTotal: false}};
export const BrazilianReal: Story = {args: {currency: 'BRL', locale: 'pt-BR', selected: ['cut', 'color']}};
export const NothingSelected: Story = {args: {selected: []}};

/** Web: each option publishes aria-checked. Checks the DOM attribute, since react-native-web drops accessibilityState. */
export const AriaChecked: Story = {
  play: async ({canvasElement}) => {
    await waitFor(() => expect(canvasElement.querySelector('[aria-checked="true"]')).not.toBeNull());
    await expect(canvasElement.querySelector('[aria-checked="false"]')).not.toBeNull();
  },
};

/** Space toggles the focused row, as Enter does (SegmentedButton and Radio already do this on the web). */
export const SpaceTogglesRow: Story = {
  args: {selected: []},
  play: async ({canvas}) => {
    const nails = canvas.getByRole('checkbox', {name: /Manicure/});
    nails.focus();
    await userEvent.keyboard(' ');
    await expect(nails).toHaveAttribute('aria-checked', 'true');
    await userEvent.keyboard(' ');
    await expect(nails).toHaveAttribute('aria-checked', 'false');
  },
};

/** Web: rows show the shared hover, focus and pressed layer, chosen or not. */
export const StateLayers: Story = {
  play: async ({canvas}) => {
    await expectStateLayers(canvas.getByRole('checkbox', {name: /Manicure/}));
    await expectStateLayers(canvas.getByRole('checkbox', {name: /Haircut/}));
  },
};
/** The same for a single choice, where the rows are radios. */
export const StateLayersSingleChoice: Story = {
  args: {multiple: false},
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: /Manicure/})),
};

const withCents = [
  {id: 'cut', name: 'Haircut', minutes: 75, price: 45.5, priceFrom: true},
  {id: 'nails', name: 'Manicure', minutes: 30, price: 40},
];

/** A price with cents keeps the currency's own decimals, in every row, in the total and in the spoken name. */
export const PricesWithCents: Story = {
  args: {services: withCents, currency: 'EUR'},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('checkbox', {name: /Haircut/})).toHaveAccessibleName('Haircut, 1h 15min, from €45.50');
    await expect(canvas.getByRole('checkbox', {name: /Manicure/})).toHaveAccessibleName('Manicure, 30 min, €40.00');
    await expect(canvas.getAllByText('from €45.50')).toHaveLength(2);
  },
};

/** When every price is whole the decimals are dropped, as before. */
export const WholePrices: Story = {
  play: async ({canvas}) => {
    await expect(canvas.getByRole('checkbox', {name: /Manicure/})).toHaveAccessibleName('Manicure, 30 min, $40');
    await expect(canvas.queryByText(/\.00/)).toBeNull();
  },
};

/** Every word the component writes can be replaced: price, duration, "from" and the service count. */
export const CustomWording: Story = {
  args: {
    services: withCents,
    formatPrice: (amount: number) => amount.toFixed(2) + ' credits',
    formatDuration: (minutes: number) => minutes + ' minutes',
    labels: {from: (price: string) => 'starting at ' + price, count: (n: number) => 'Chosen: ' + n},
  },
  play: async ({canvas}) => {
    await expect(canvas.getByRole('checkbox', {name: /Haircut/})).toHaveAccessibleName('Haircut, 75 minutes, starting at 45.50 credits');
    await expect(canvas.getByText('Chosen: 1 · 75 minutes')).toBeVisible();
    await expect(canvas.getAllByText('starting at 45.50 credits')).toHaveLength(2);
  },
};

const withDisabled = [
  {id: 'cut', name: 'Haircut', minutes: 45, price: 60},
  {id: 'color', name: 'Coloring', minutes: 120, price: 180, disabled: true, disabledReason: 'No colorist today'},
];

/** An unavailable service stays in the list with its reason and cannot be toggled by pointer, Space or Enter. */
export const DisabledRow: Story = {
  args: {services: withDisabled, selected: []},
  play: async ({canvas, args}) => {
    const row = canvas.getByRole('checkbox', {name: /Coloring/});
    await expect(row).toHaveAttribute('aria-disabled', 'true');
    await expect(row).toHaveAccessibleName('Coloring, 2h, $180, No colorist today');
    fireEvent.click(row);
    row.focus();
    await userEvent.keyboard(' ');
    await userEvent.keyboard('{Enter}');
    await expect(args.onChange).not.toHaveBeenCalled();
    await expect(row).toHaveAttribute('aria-checked', 'false');
    /* Content takes the M3 disabled tone; the reason stays at full strength. */
    await expect(Number(getComputedStyle(canvas.getByText('Coloring')).opacity)).toBeCloseTo(state.disabledContent);
    for (let node: HTMLElement | null = canvas.getByText('No colorist today'); node && node !== row.parentElement; node = node.parentElement) {
      await expect(getComputedStyle(node).opacity).toBe('1');
    }
  },
};

const status = (root: HTMLElement) => root.querySelector('[data-testid="service-select-status"]');

/** At the limit the rows that are not chosen are disabled with the reason, announced, and a chosen row can be removed. */
export const MaximumChoices: Story = {
  args: {max: 2},
  play: async ({canvas, canvasElement, args}) => {
    await expect(status(canvasElement)).toHaveAttribute('aria-live', 'polite');
    await expect(status(canvasElement)).toHaveTextContent('');
    await userEvent.click(canvas.getByRole('checkbox', {name: /Manicure/}));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Maximum of 2 reached'));
    const blocked = canvas.getByRole('checkbox', {name: /Coloring/});
    await expect(blocked).toHaveAttribute('aria-disabled', 'true');
    await expect(blocked).toHaveAccessibleName('Coloring, 2h, from $180, Maximum of 2 reached');
    fireEvent.click(blocked);
    await expect(args.onChange).toHaveBeenCalledTimes(1);
    await userEvent.click(canvas.getByRole('checkbox', {name: /Haircut/}));
    await expect(args.onChange).toHaveBeenLastCalledWith(['nails']);
    await expect(blocked).not.toHaveAttribute('aria-disabled', 'true');
    await expect(status(canvasElement)).toHaveTextContent('');
  },
};

/** A list that opens already full says nothing: only reaching the limit is news. */
export const OpensAtMaximum: Story = {
  args: {max: 1, labels: {maxReached: (max: number) => 'Only ' + max + ' per visit'}},
  play: async ({canvas, canvasElement}) => {
    await expect(canvas.getByRole('checkbox', {name: /Manicure/})).toHaveAccessibleName('Manicure, 30 min, $40, Only 1 per visit');
    await expect(status(canvasElement)).toHaveTextContent('');
  },
};

function LoadsLate(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState<typeof services>([]);
  const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setList(services)}>Load</Button>
      <ServiceSelect {...args} services={list} selected={sel} onChange={setSel} />
    </View>
  );
}

/** Services that arrive after mount with the selection already full are how the list opens, so nothing is announced; reaching the limit later is. */
export const LoadsAtMaximum: Story = {
  tags: ['!autodocs'],
  args: {max: 1},
  render: (args) => <LoadsLate {...args} />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Load'}));
    await expect(canvas.getByRole('checkbox', {name: /Manicure/})).toHaveAttribute('aria-disabled', 'true');
    await expect(status(canvasElement)).toHaveTextContent('');
    await userEvent.click(canvas.getByRole('checkbox', {name: /Haircut/}));
    await userEvent.click(canvas.getByRole('checkbox', {name: /Manicure/}));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Maximum of 1 reached'));
  },
};

function LimitChanges(args: React.ComponentProps<typeof ServiceSelect>) {
  const [max, setMax] = React.useState(2);
  const [word, setWord] = React.useState('Maximum');
  const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setMax(1)}>Lower</Button>
      <Button onPress={() => setMax(3)}>Raise</Button>
      <Button onPress={() => setWord('Limit')}>Reword</Button>
      <ServiceSelect {...args} selected={sel} onChange={setSel} max={max} labels={{maxReached: (n) => word + ' of ' + n}} />
    </View>
  );
}

/** While the limit message is showing it follows `max` and `labels.maxReached`, and it is cleared once there is room. */
export const MaximumMessageFollowsProps: Story = {
  tags: ['!autodocs'],
  render: (args) => <LimitChanges {...args} />,
  play: async ({canvas, canvasElement}) => {
    const press = (name: string) => userEvent.click(canvas.getByRole('button', {name}));
    await userEvent.click(canvas.getByRole('checkbox', {name: /Manicure/}));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Maximum of 2'));
    await press('Lower');
    await expect(status(canvasElement)).toHaveTextContent('Maximum of 1');
    await press('Reword');
    await expect(status(canvasElement)).toHaveTextContent('Limit of 1');
    await press('Raise');
    await expect(status(canvasElement)).toHaveTextContent('');
  },
};

/** A list that opened full stays silent when its wording changes. */
export const OpensAtMaximumThenRewords: Story = {
  tags: ['!autodocs'],
  args: {selected: ['cut', 'color']},
  render: (args) => <LimitChanges {...args} />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Reword'}));
    await expect(canvas.getByRole('checkbox', {name: /Manicure/})).toHaveAccessibleName('Manicure, 30 min, $40, Limit of 2');
    await expect(status(canvasElement)).toHaveTextContent('');
  },
};

/** A label passed as `undefined`, as an app with a missing translation does, keeps the English default. */
export const UndefinedLabel: Story = {
  args: {services: withCents, currency: 'EUR', labels: {from: undefined, count: undefined}},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('checkbox', {name: /Haircut/})).toHaveAccessibleName('Haircut, 1h 15min, from €45.50');
    await expect(canvas.getByText('1 service · 1h 15min')).toBeVisible();
  },
};

function Filtered(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState(services);
  const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setList(services.slice(2))}>Filter</Button>
      <Button onPress={() => setList([])}>Clear</Button>
      <Button onPress={() => setList(services)}>Show all</Button>
      <ServiceSelect {...args} services={list} selected={sel} onChange={(ids) => { setSel(ids); args.onChange?.(ids); }} />
    </View>
  );
}

/** The limit counts only listed services, so a filtered list lets the selection go past `max`. */
export const FilteredAtMaximum: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2, selected: ['cut', 'color']},
  render: (args) => <Filtered {...args} />,
  play: async ({canvas, args}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Filter'}));
    const nails = canvas.getByRole('checkbox', {name: /Manicure/});
    await expect(nails).not.toHaveAttribute('aria-disabled');
    await userEvent.click(nails);
    await expect(args.onChange).toHaveBeenCalledWith(['cut', 'color', 'nails']);
  },
};

/** A chosen id that `services` no longer offers does not count, so deleted services cannot lock every row. */
export const DeletedChoiceDoesNotCount: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2, selected: ['gone', 'cut']},
  play: async ({canvas, args}) => {
    const coloring = canvas.getByRole('checkbox', {name: /Coloring/});
    await expect(coloring).not.toHaveAttribute('aria-disabled');
    await userEvent.click(coloring);
    await expect(args.onChange).toHaveBeenCalledWith(['gone', 'cut', 'color']);
    await expect(canvas.getByRole('checkbox', {name: /Manicure/})).toHaveAttribute('aria-disabled', 'true');
  },
};

/** A list that empties and refills while full does not announce the limit again. */
export const RefillsAtMaximum: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2},
  render: (args) => <Filtered {...args} />,
  play: async ({canvas, canvasElement}) => {
    const region = status(canvasElement)!;
    await userEvent.click(canvas.getByRole('checkbox', {name: /Manicure/}));
    await waitFor(() => expect(region).toHaveTextContent('Maximum of 2 reached'));
    const changes: string[] = [];
    const seen = new MutationObserver(() => changes.push(region.textContent ?? ''));
    seen.observe(region, {childList: true, characterData: true, subtree: true});
    await userEvent.click(canvas.getByRole('button', {name: 'Clear'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Show all'}));
    await new Promise((r) => setTimeout(r, 100));
    seen.disconnect();
    await expect(changes).toEqual([]);
  },
};

/** Records every text the status region takes from now on. */
function heard(region: Element) {
  const texts: string[] = [];
  const seen = new MutationObserver(() => texts.push(region.textContent ?? ''));
  seen.observe(region, {childList: true, characterData: true, subtree: true});
  return async () => {
    await new Promise((r) => setTimeout(r, 100));
    seen.disconnect();
    return texts.filter(Boolean);
  };
}

/** Showing the full list again is not a new choice, so the limit it brings back is not announced. */
export const RefilteredAtMaximum: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2, selected: ['cut', 'color']},
  render: (args) => <Filtered {...args} />,
  play: async ({canvas, canvasElement}) => {
    const stop = heard(status(canvasElement)!);
    await userEvent.click(canvas.getByRole('button', {name: 'Filter'}));
    await userEvent.click(canvas.getByRole('checkbox', {name: /Manicure/}));
    await userEvent.click(canvas.getByRole('button', {name: 'Show all'}));
    await expect(await stop()).toEqual([]);
  },
};

function LoadsInPages(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState<typeof services>([]);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setList(services.slice(0, 1))}>First page</Button>
      <Button onPress={() => setList(services)}>Rest</Button>
      <ServiceSelect {...args} services={list} />
    </View>
  );
}

/** A full selection whose services arrive in pages reaches the limit without a choice, so nothing is announced. */
export const LoadsInPagesAtMaximum: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2, selected: ['cut', 'color']},
  render: (args) => <LoadsInPages {...args} />,
  play: async ({canvas, canvasElement}) => {
    const stop = heard(status(canvasElement)!);
    await userEvent.click(canvas.getByRole('button', {name: 'First page'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Rest'}));
    await expect(canvas.getByRole('checkbox', {name: /Manicure/})).toHaveAttribute('aria-disabled', 'true');
    await expect(await stop()).toEqual([]);
  },
};

function SelectionThenServices(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState<typeof services>([]);
  const [sel, setSel] = React.useState<string[]>([]);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setSel(['cut'])}>Restore choice</Button>
      <Button onPress={() => setList(services)}>Load</Button>
      <ServiceSelect {...args} services={list} selected={sel} onChange={setSel} />
    </View>
  );
}

/** A saved choice that arrives before the services is how the list opens, so nothing is announced. */
export const ChoiceArrivesBeforeServices: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 1},
  render: (args) => <SelectionThenServices {...args} />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Restore choice'}));
    await new Promise((r) => setTimeout(r, 100));
    await expect(status(canvasElement)).toHaveTextContent('');
    await userEvent.click(canvas.getByRole('button', {name: 'Load'}));
    await expect(status(canvasElement)).toHaveTextContent('');
  },
};

function EmptiedWhileFull(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState(services);
  const [sel, setSel] = React.useState<string[]>(args.selected ?? []);
  const [limit, setLimit] = React.useState(args.max);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setList([])}>Clear</Button>
      <Button onPress={() => setLimit(3)}>Raise limit</Button>
      <Button onPress={() => setSel([])}>Unchoose all</Button>
      <ServiceSelect {...args} max={limit} services={list} selected={sel} onChange={setSel} />
    </View>
  );
}

const emptiedThen = (button: string): Story => ({
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2},
  render: (args) => <EmptiedWhileFull {...args} />,
  play: async ({canvas, canvasElement}) => {
    const region = status(canvasElement)!;
    await userEvent.click(canvas.getByRole('checkbox', {name: /Manicure/}));
    await waitFor(() => expect(region).toHaveTextContent('Maximum of 2 reached'));
    await userEvent.click(canvas.getByRole('button', {name: 'Clear'}));
    await userEvent.click(canvas.getByRole('button', {name: button}));
    await expect(region).toHaveTextContent(/^$/);
  },
});

/** Raising the limit while the list is empty does not speak the new limit. */
export const RaisedLimitWhileEmpty: Story = emptiedThen('Raise limit');
/** Nor does a limit message stay once the choice is cleared. */
export const ClearedChoiceWhileEmpty: Story = emptiedThen('Unchoose all');

function RefetchesOnChange(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState(services);
  const [sel, setSel] = React.useState(args.selected ?? []);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setList(services)}>Loaded</Button>
      <ServiceSelect {...args} services={list} selected={sel} onChange={(ids) => { setSel(ids); setList([]); }} />
    </View>
  );
}

/** A pick that reaches the limit is announced even if the parent empties the list to refetch in the same render. */
export const RefetchAfterLastChoice: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2, selected: ['cut']},
  render: (args) => <RefetchesOnChange {...args} />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(canvas.getByRole('checkbox', {name: /Coloring/}));
    await userEvent.click(canvas.getByRole('button', {name: 'Loaded'}));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Maximum of 2 reached'));
  },
};

/** With no rows, a new `max` does not speak the limit a second time (#513). */
export const MaxChangesWhileEmpty: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  render: (args) => <MaxWhileEmpty {...args} />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(canvas.getByRole('checkbox', {name: /Coloring/}));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Maximum of 2 reached'));
    await userEvent.click(canvas.getByRole('button', {name: 'Empty'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Lower limit'}));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent(''));
  },
};

function MaxWhileEmpty(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState(services);
  const [sel, setSel] = React.useState(['cut']);
  const [max, setMax] = React.useState(2);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setList([])}>Empty</Button>
      <Button onPress={() => setMax(1)}>Lower limit</Button>
      <ServiceSelect {...args} services={list} max={max} selected={sel} onChange={setSel} />
    </View>
  );
}

/** A pick that reaches the limit is announced even if the refetched rows come back in pages (#513). */
export const RefetchInPagesAfterLastChoice: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2, selected: ['cut']},
  render: (args) => <RefetchesInPages {...args} />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(canvas.getByRole('checkbox', {name: /Coloring/}));
    await userEvent.click(canvas.getByRole('button', {name: 'First page'}));
    await userEvent.click(canvas.getByRole('button', {name: 'Rest'}));
    await waitFor(() => expect(status(canvasElement)).toHaveTextContent('Maximum of 2 reached'));
  },
};

function RefetchesInPages(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState(services);
  const [sel, setSel] = React.useState(args.selected ?? []);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => setList(services.slice(2))}>First page</Button>
      <Button onPress={() => setList(services)}>Rest</Button>
      <ServiceSelect {...args} services={list} selected={sel} onChange={(ids) => { setSel(ids); setList([]); }} />
    </View>
  );
}

/** Reordering `selected` in the same render that brings the services to the limit is not a new choice (#513). */
export const ReorderWithServices: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {max: 2},
  render: (args) => <ReorderAndLoad {...args} />,
  play: async ({canvas, canvasElement}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Reorder and load'}));
    await new Promise((r) => setTimeout(r, 100));
    await expect(status(canvasElement)).toHaveTextContent('');
  },
};

function ReorderAndLoad(args: React.ComponentProps<typeof ServiceSelect>) {
  const [list, setList] = React.useState(services.slice(0, 1));
  const [sel, setSel] = React.useState(['cut', 'color']);
  return (
    <View style={{gap: 8}}>
      <Button onPress={() => { setSel(['color', 'cut']); setList(services); }}>Reorder and load</Button>
      <ServiceSelect {...args} services={list} selected={sel} onChange={setSel} />
    </View>
  );
}
