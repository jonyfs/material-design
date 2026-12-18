import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Select} from './Select';
import {expect, spyOn, userEvent, waitFor, within} from 'storybook/test';
import {expectKeyboardFocusLayer, expectPointerLayers} from '../../testing/expectStateLayer';

const options = [
  {label: 'Haircut', value: 'haircut'},
  {label: 'Coloring', value: 'coloring'},
  {label: 'Manicure', value: 'manicure'},
];

const meta = {
  title: 'Forms/Select',
  tags: ['autodocs'],
  component: Select,
  args: {label: 'Service', options, disabled: false, error: false, placeholder: 'Select'},
  argTypes: {disabled: {control: 'boolean'}, error: {control: 'boolean'}},
  parameters: {a11y: {test: 'error'}},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <Select {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
/** The empty-state text is a prop, so an app passes its own translation instead of the built-in `Select`. */
export const CustomPlaceholder: Story = {args: {placeholder: 'Choose a service'}};
/**
 * Keyboard and screen-reader notes: the trigger is named "Service, Coloring" (label, then value) and
 * reports whether the menu is expanded. Enter, Space, Down or Up open the menu with focus on the
 * chosen option; Up and Down move, Home and End jump, a letter jumps to the next label starting with it,
 * Enter or Space picks, and Escape, Tab or a tap outside close it and return focus to the trigger.
 */
export const WithValue: Story = {
  args: {value: 'coloring'},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', {name: 'Service, Coloring'});
    await step('the trigger name carries the chosen value', async () => {
      await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    });
    await step('the visible label and value are separated by a space, so the name contains the visible text', async () => {
      /* axe joins the text nodes of the trigger as written: "ServiceColoring" would not be contained in
         the name "Service, Coloring" (label-content-name-mismatch). */
      await expect(trigger.textContent).toMatch(/^Service Coloring/);
    });
    await step('Down opens the menu on the chosen option, Escape closes it', async () => {
      trigger.focus();
      await userEvent.keyboard('{ArrowDown}');
      await expect(canvas.getByRole('listbox')).toBeInTheDocument();
      await waitFor(() => expect(canvas.getByRole('option', {name: /Coloring/})).toHaveFocus());
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(trigger).toHaveFocus());
    });
    await step('the open menu marks the chosen option with state and a check, and items are 48dp', async () => {
      await userEvent.click(trigger);
      await expect(trigger).toHaveAttribute('aria-expanded', 'true');
      const chosen = canvas.getByRole('option', {name: /Coloring/});
      await expect(chosen).toHaveAttribute('aria-selected', 'true');
      await expect(chosen).toHaveTextContent('check');
      await expect(canvas.getByRole('option', {name: 'Haircut'})).toHaveAttribute('aria-selected', 'false');
      for (const o of canvas.getAllByRole('option')) await expect(o.getBoundingClientRect().height).toBeGreaterThanOrEqual(48);
      await waitFor(() => expect(chosen).toHaveFocus());
    });
    await step('arrows, Home, End and typeahead move focus', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await expect(canvas.getByRole('option', {name: 'Manicure'})).toHaveFocus();
      await userEvent.keyboard('{Home}');
      await expect(canvas.getByRole('option', {name: 'Haircut'})).toHaveFocus();
      await userEvent.keyboard('{End}');
      await expect(canvas.getByRole('option', {name: 'Manicure'})).toHaveFocus();
      await userEvent.keyboard('c');
      await expect(canvas.getByRole('option', {name: /Coloring/})).toHaveFocus();

    });
    await step('Escape closes the menu and returns focus to the trigger', async () => {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('listbox')).toBeNull());
      await expect(trigger).toHaveFocus();
    });
    await step('a tap outside closes the menu', async () => {
      await userEvent.click(trigger);
      await expect(canvas.getByRole('listbox')).toBeInTheDocument();
      await userEvent.click(canvasElement.ownerDocument.body);
      await waitFor(() => expect(canvas.queryByRole('listbox')).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
    });
    await step('Enter picks the focused option and the name follows', async () => {
      await userEvent.click(trigger);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await expect(canvas.getByRole('button', {name: 'Service, Manicure'})).toBeInTheDocument();
      await expect(canvas.queryByRole('listbox')).toBeNull();
    });
  },
};
/** Typing the same letter again cycles through the labels that start with it. */
export const TypeaheadCycle: Story = {
  args: {value: 'haircut', options: [{label: 'Haircut', value: 'haircut'}, {label: 'Coloring', value: 'coloring'}, {label: 'Cleaning', value: 'cleaning'}, {label: 'Cut and style', value: 'cut'}]},
  play: async ({canvas, step}) => {
    await step('c, c, c visits each label starting with c, then wraps', async () => {
      await userEvent.click(canvas.getByRole('button', {name: 'Service, Haircut'}));
      for (const name of ['Coloring', 'Cleaning', 'Cut and style', 'Coloring']) {
        await userEvent.keyboard('c');
        await waitFor(() => expect(canvas.getByRole('option', {name: new RegExp(name)})).toHaveFocus());
      }
    });
    await step('an arrow key resets the buffer, so "c" then ArrowDown then "l" starts afresh', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('h');
      await waitFor(() => expect(canvas.getByRole('option', {name: /Haircut/})).toHaveFocus());
    });
  },
};
/** Nothing chosen: the placeholder takes the value slot of the name. */
export const EmptyName: Story = {
  play: async ({canvas}) => {
    await expect(canvas.getByRole('button', {name: 'Service, Select'})).toBeInTheDocument();
  },
};
export const WithHelperText: Story = {args: {supporting: 'Choose the service to book'}};
export const Error: Story = {args: {error: true, errorText: 'A service is required'}};
export const Disabled: Story = {args: {disabled: true, value: 'haircut'}};

export const LongOptionNarrow: Story = {
  args: {label: 'Service', value: 'long', options: [{label: 'Full colour treatment with toner, deep conditioning and blow dry', value: 'long'}, ...options]},
  decorators: [(Story) => <View style={{width: 240}}><Story /></View>],
};

/** Web: the live region is in the DOM, empty, before any error text arrives; the text then arrives in that SAME node, so it is announced. */
export const LiveRegionMounted: Story = {
  args: {error: false, errorText: 'Choose a service'},
  render: (args) => {
    const [failed, setFailed] = React.useState(false);
    return (
      <View>
        <Select {...args} error={failed} />
        <button type="button" onClick={() => setFailed(true)}>Show error</button>
      </View>
    );
  },
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const region = canvasElement.querySelector('[aria-live="polite"]') as HTMLElement;
    await step('the region is mounted and empty', async () => {
      await expect(region).not.toBeNull();
      await expect(region.textContent).toBe('');
    });
    await step('the error text arrives in the same node', async () => {
      await userEvent.click(canvas.getByRole('button', {name: 'Show error'}));
      await waitFor(() => expect(region.textContent).toBe('Choose a service'));
      await expect(canvasElement.querySelector('[aria-live="polite"]')).toBe(region);
      await expect(within(region).getByText('Choose a service')).toBeInTheDocument();
    });
  },
};

/** Web: hover and press tint an option row with the state-layer tokens, and arrow-key focus shows the focus layer and ring (Tab closes the menu, so a row is reached with the arrows). The chosen row keeps its container. */
export const StateLayers: Story = {
  args: {value: 'coloring'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', {name: /Service/});
    trigger.focus();
    await userEvent.keyboard('{ArrowDown}');
    await waitFor(() => expect(canvas.getAllByRole('option').length).toBe(3));
    await expectKeyboardFocusLayer(canvas.getByRole('option', {name: /Coloring/}));
    await userEvent.keyboard('{ArrowUp}');
    await expectKeyboardFocusLayer(canvas.getByRole('option', {name: 'Haircut'}));
    await expectPointerLayers(canvas.getByRole('option', {name: 'Manicure'}));
  },
};

/* Console errors logged while the DuplicateValues story renders; filled by its beforeEach spy. */
let duplicateValueErrors: string[] = [];
/**
 * Two options share a `value` (a list merged from two sources). Every row still renders and React logs no
 * duplicate-key error. Selection is by value, so the first row with the chosen value is the selected one:
 * a single-select listbox reports one selected option, and it matches the label the field shows.
 * Known limit: picking the second row ("Beard trim") still selects the first ("Trim"); give options unique values.
 */
export const DuplicateValues: Story = {
  args: {
    value: 'trim',
    options: [{label: 'Haircut', value: 'haircut'}, {label: 'Trim', value: 'trim'}, {label: 'Beard trim', value: 'trim'}],
  },
  beforeEach: () => {
    duplicateValueErrors = [];
    /* Records and still prints: an unrelated error stays visible in the console. */
    const original = console.error;
    const spy = spyOn(console, 'error').mockImplementation((...a: unknown[]) => { duplicateValueErrors.push(a.map(String).join(' ')); original(...a); });
    return () => spy.mockRestore();
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Service, Trim'}));
    const rows = await canvas.findAllByRole('option');
    /* The selected rows end with the check icon's ligature text, which is not part of the label. */
    await expect(rows.map((r) => r.textContent?.replace(/check$/, ''))).toEqual(['Haircut', 'Trim', 'Beard trim']);
    await expect(rows.map((r) => r.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
    await expect(duplicateValueErrors.filter((m) => /same key/i.test(m))).toEqual([]);
  },
};
