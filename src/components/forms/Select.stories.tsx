import React from 'react';
import {Animated, View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Select} from './Select';
import {ThemeContext, useTheme, type Theme} from '../../theme/ThemeContext';
import {expect, spyOn, userEvent, waitFor, within} from 'storybook/test';
import {asIOS} from '../../testing/asIOS';
import {holdExit} from '../../testing/holdExit';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {expectRowInView} from '../../testing/expectRowInView';
import {Button} from '../buttons/Button';
import {Dialog} from '../collections/Dialog';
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
      await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
      await expect(trigger).toHaveFocus();
    });
    await step('a tap outside closes the menu', async () => {
      await userEvent.click(trigger);
      await expect(canvas.getByRole('listbox')).toBeInTheDocument();
      await userEvent.click(canvasElement.ownerDocument.body);
      await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
      await waitFor(() => expect(trigger).toHaveFocus());
    });
    await step('Enter picks the focused option and the name follows', async () => {
      await userEvent.click(trigger);
      await userEvent.keyboard('{ArrowDown}{Enter}');
      await expect(canvas.getByRole('button', {name: 'Service, Manicure'})).toBeInTheDocument();
      await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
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
/* Console warnings logged while it renders: Select names the repeated value in development (#267). */
let duplicateValueWarnings: string[] = [];
/**
 * Two options share a `value` (a list merged from two sources). Every row still renders and React logs no
 * duplicate-key error. Selection is by value, so the first row with the chosen value is the selected one:
 * a single-select listbox reports one selected option, and it matches the label the field shows.
 * Known limit: picking the second row ("Beard trim") still selects the first ("Trim"); give options unique values.
 * Select says so in development with a console warning that names the repeated value.
 */
export const DuplicateValues: Story = {
  args: {
    value: 'trim',
    options: [{label: 'Haircut', value: 'haircut'}, {label: 'Trim', value: 'trim'}, {label: 'Beard trim', value: 'trim'}],
  },
  beforeEach: () => {
    duplicateValueErrors = [];
    duplicateValueWarnings = [];
    /* Records and still prints: an unrelated error stays visible in the console. */
    const original = console.error;
    const spy = spyOn(console, 'error').mockImplementation((...a: unknown[]) => { duplicateValueErrors.push(a.map(String).join(' ')); original(...a); });
    const originalWarn = console.warn;
    const warn = spyOn(console, 'warn').mockImplementation((...a: unknown[]) => { duplicateValueWarnings.push(a.map(String).join(' ')); originalWarn(...a); });
    return () => { spy.mockRestore(); warn.mockRestore(); };
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('button', {name: 'Service, Trim'}));
    const rows = await canvas.findAllByRole('option');
    /* The label is the row's first text node; a selected row also holds the check icon's ligature text, so the
       row's whole textContent is not the label. */
    await expect(rows.map((r) => r.querySelector('[dir="auto"]')?.textContent)).toEqual(['Haircut', 'Trim', 'Beard trim']);
    await expect(rows.map((r) => r.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
    await expect(duplicateValueErrors.filter((m) => /same key/i.test(m))).toEqual([]);
    await expect(duplicateValueWarnings.filter((m) => /Select: .*"trim"/.test(m))).toHaveLength(1);
  },
};

/**
 * Web: the supporting or error line is linked to the trigger with `aria-describedby`, so a screen reader reads it
 * when the field takes focus. The error is then left out of the name, so it is not read twice (as in TextField).
 */
export const DescribedBy: Story = {
  args: {supporting: 'Choose the service to book', errorText: 'A service is required'},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('button', {name: 'Service, Select'})).toHaveAccessibleDescription('Choose the service to book');
  },
};
/** In error the error text describes the trigger and is not repeated in its name. */
export const DescribedByError: Story = {
  args: {error: true, supporting: 'Choose the service to book', errorText: 'A service is required'},
  play: async ({canvas}) => {
    await expect(canvas.getByRole('button', {name: 'Service, Select'})).toHaveAccessibleDescription('A service is required');
  },
};

/* A theme whose field type and corner differ from the defaults, so a hard-coded size or radius shows up. */
function OddTokens({children}: {children: React.ReactNode}) {
  const theme = useTheme();
  const typescale = {...theme.typescale, bodyLarge: {...theme.typescale.bodyLarge, fontSize: 20, lineHeight: 28}, bodySmall: {...theme.typescale.bodySmall, fontSize: 14, lineHeight: 20}};
  const override: Theme = {...theme, typescale, shape: {...theme.shape, extraSmall: 10}};
  return <ThemeContext.Provider value={override}>{children}</ThemeContext.Provider>;
}
/** The field, its menu and its text follow the theme: `shape.extraSmall` for the corners, `typescale.bodyLarge` for the value and options, `bodySmall` for the label and supporting text. */
export const ThemeTokens: Story = {
  args: {value: 'coloring', supporting: 'Choose the service to book'},
  render: (args) => {
    const [v, setV] = React.useState(args.value);
    React.useEffect(() => setV(args.value), [args.value]);
    return <OddTokens><Select {...args} value={v} onChange={setV} /></OddTokens>;
  },
  play: async ({canvas, canvasElement, step}) => {
    const px = (el: Element, prop: 'fontSize' | 'lineHeight' | 'borderTopLeftRadius') => getComputedStyle(el)[prop];
    const trigger = canvas.getByRole('button', {name: 'Service, Coloring'});
    await step('the value uses bodyLarge and the floating label bodySmall', async () => {
      await expect(px(within(trigger).getByText('Coloring'), 'fontSize')).toBe('20px');
      await expect(px(within(trigger).getByText('Coloring'), 'lineHeight')).toBe('28px');
      await expect(px(within(trigger).getByText(/^Service/), 'fontSize')).toBe('14px');
    });
    await step('the supporting text uses bodySmall', async () => {
      await expect(px(canvas.getByText('Choose the service to book'), 'fontSize')).toBe('14px');
    });
    await step('the field corner is shape.extraSmall', async () => {
      await expect(px(trigger, 'borderTopLeftRadius')).toBe('10px');
      const stroke = [...trigger.querySelectorAll('div')].find((d) => getComputedStyle(d).borderTopStyle === 'solid' && getComputedStyle(d).position === 'absolute');
      await expect(stroke && px(stroke, 'borderTopLeftRadius')).toBe('10px');
    });
    await step('the menu corner is shape.extraSmall and the options use bodyLarge', async () => {
      await userEvent.click(trigger);
      const menu = await within(canvasElement).findByRole('listbox');
      await expect(px(menu, 'borderTopLeftRadius')).toBe('10px');
      await expect(px(within(menu).getByText('Haircut'), 'fontSize')).toBe('20px');
    });
  },
};

/**
 * Choosing an option closes the list at once for everyone but the eye: it fades and rises for the short2 hint exit
 * (held half way here, see `holdExit`), hidden from assistive technology, out of the Tab order and out of reach of the
 * pointer, and the trigger already says it is closed and has the focus.
 */
export const ExitMotion: Story = {
  args: {value: 'coloring'},
  play: async ({canvas, step}) => {
    const trigger = canvas.getByRole('button', {name: 'Service, Coloring'});
    await userEvent.click(trigger);
    const list = await canvas.findByRole('listbox');
    const hold = holdExit(Animated);
    try {
      await userEvent.click(canvas.getByRole('option', {name: 'Manicure'}));
      await step('the list is still drawn, on its way out', async () => {
        await waitFor(() => expect(hold.exits).toEqual([{duration: 100}]));
        await expect(list).toBeInTheDocument();
        await expect(getComputedStyle(list).opacity).toBe('0.5');
      });
      await step('the trigger reports a closed list and has the focus', async () => {
        await expect(trigger).toHaveAttribute('aria-expanded', 'false');
        await expect(trigger).not.toHaveAttribute('aria-controls');
        await expect(trigger).toHaveFocus();
      });
      await step('the leaving list takes no press, no focus and no screen reader', async () => {
        await expect(canvas.queryByRole('listbox')).toBeNull();
        await expect(getComputedStyle(list).pointerEvents).toBe('none');
        for (const option of within(list).getAllByRole('option', {hidden: true})) await expect(option).toHaveAttribute('tabindex', '-1');
        within(list).getByText('Coloring').click();
        await expect(trigger).toHaveAccessibleName('Service, Manicure');
      });
      await step('opened again mid-exit it is live, with focus on the chosen option', async () => {
        await userEvent.click(trigger);
        await waitFor(() => expect(canvas.getByRole('option', {name: /Manicure/})).toHaveFocus());
        await userEvent.keyboard('{Escape}');
        await expect(trigger).toHaveFocus();
      });
    } finally {
      hold.release();
      hold.restore();
    }
    await step('then it is gone', async () => {
      await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
      await expect(trigger).toHaveFocus();
    });
  },
};

/** Tab closes the list and goes on to the control after the field, never into the list that is leaving. */
export const TabSkipsLeavingList: Story = {
  args: {value: 'haircut'},
  decorators: [(Story) => <View style={{gap: 16}}><Story /><Button>Next</Button></View>],
  play: async ({canvas}) => {
    await userEvent.click(canvas.getByRole('button', {name: 'Service, Haircut'}));
    await waitFor(() => expect(canvas.getByRole('option', {name: /Haircut/})).toHaveFocus());
    const hold = holdExit(Animated);
    try {
      await userEvent.tab();
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await expect(canvas.getByRole('button', {name: 'Next'})).toHaveFocus();
    } finally {
      hold.release();
      hold.restore();
    }
    await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
    await expect(canvas.getByRole('button', {name: 'Next'})).toHaveFocus();
  },
};

function InDialog(args: React.ComponentProps<typeof Select>) {
  const [open, setOpen] = React.useState(true);
  return (
    <View style={{height: 480}}>
      <Dialog open={open} headline="New booking" onDismiss={() => setOpen(false)}>
        <View style={{height: 260}}><Select {...args} /></View>
      </Dialog>
    </View>
  );
}
/** Android's hardware back inside a Dialog closes the open list first; the next press closes the Dialog. */
export const HardwareBackInDialog: Story = {
  tags: ['!autodocs'],
  args: {value: 'haircut'},
  beforeEach: withHardwareBack,
  render: (args) => <InDialog {...args} />,
  play: async ({canvas}) => {
    await userEvent.click(await canvas.findByRole('button', {name: 'Service, Haircut'}));
    await canvas.findByRole('listbox');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
    await expect(canvas.getByRole('dialog', {name: 'New booking'})).toBeInTheDocument();
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
    await expect(pressHardwareBack()).toBe(false);
  },
};

/** iOS has no live regions, so an error that appears is spoken there, once. */
export const ErrorSpokenOnIOS: Story = {
  tags: ['!autodocs'],
  args: {supporting: 'Choose the service to book', errorText: 'A service is required'},
  render: (args) => {
    const [failed, setFailed] = React.useState(false);
    return <View style={{gap: 16}}><Select {...args} error={failed} /><Button onPress={() => setFailed(true)}>Submit</Button></View>;
  },
  play: async ({canvas}) => {
    await asIOS(async (said) => {
      await userEvent.click(canvas.getByRole('button', {name: 'Submit'}));
      await waitFor(() => expect(said).toEqual(['A service is required']));
    });
  },
};

/** The label's place follows the theme's line heights: centred on the outline when it notches it, and on the value's line when it rests in an empty field. */
export const ThemeTypeScaleLabel: Story = {
  parameters: {controls: {disable: true}},
  render: () => (
    <OddTokens>
      <View style={{gap: 24}}>
        <Select label="Notched" options={options} />
        <Select label="Resting" placeholder="" options={options} />
      </View>
    </OddTokens>
  ),
  play: async ({canvas}) => {
    const gap = (name: string, at: (field: DOMRect) => number) => {
      const field = canvas.getByRole('button', {name: new RegExp(`^${name}`)});
      const label = within(field).getByText(new RegExp(`^${name}`)).getBoundingClientRect();
      return Math.abs((label.top + label.bottom) / 2 - at(field.getBoundingClientRect()));
    };
    await expect(gap('Notched', (field) => field.top)).toBeLessThanOrEqual(0.5);
    await expect(gap('Resting', (field) => (field.top + field.bottom) / 2)).toBeLessThanOrEqual(0.5);
  },
};

/** The menu opens with the chosen option in view, however far down it is, and the keys keep the focused one in view. */
export const OpensOnChosenOption: Story = {
  tags: ['!autodocs'],
  args: {value: 's12', options: Array.from({length: 12}, (_, i) => ({label: `Service ${i + 1}`, value: `s${i + 1}`}))},
  decorators: [(Story) => <View style={{height: 700}}><Story /></View>],
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const page = window.scrollY;
    const focused = async (name: RegExp) => {
      const row = canvas.getByRole('option', {name});
      await waitFor(() => expect(row).toHaveFocus());
      await expectRowInView(row, page);
    };
    await step('opened by pointer', async () => {
      await userEvent.click(canvas.getByRole('button'));
      await focused(/^Service 12/);
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
    });
    await step('opened by key, then moved', async () => {
      await userEvent.keyboard('{ArrowDown}');
      await focused(/^Service 12/);
      await userEvent.keyboard('{Home}');
      await focused(/^Service 1$/);
      for (let i = 2; i <= 12; i++) {
        await userEvent.keyboard('{ArrowDown}');
        await focused(new RegExp(`^Service ${i}\\b`));
      }
      await userEvent.keyboard('{Home}{End}');
      await focused(/^Service 12/);
    });
  },
};

/** Web: keyboard focus draws the same 3dp outline as the outlined TextField, not only the browser's own. */
export const KeyboardFocusOutline: Story = {
  play: async ({canvasElement}) => {
    const trigger = within(canvasElement).getByRole('button', {name: /Service/});
    const stroke = trigger.firstElementChild as HTMLElement;
    await expect(getComputedStyle(stroke).borderTopWidth).toBe('1px');
    await userEvent.tab();
    await expect(trigger).toHaveFocus();
    await waitFor(() => expect(getComputedStyle(stroke).borderTopWidth).toBe('3px'));
    await userEvent.tab();
    await waitFor(() => expect(getComputedStyle(stroke).borderTopWidth).toBe('1px'));
  },
};

function Disables(args: React.ComponentProps<typeof Select>) {
  const [disabled, setDisabled] = React.useState(false);
  React.useEffect(() => {
    const flip = () => setDisabled((d) => !d);
    window.addEventListener('flip-disabled', flip);
    return () => window.removeEventListener('flip-disabled', flip);
  }, []);
  return <Select {...args} disabled={disabled} />;
}
/** A field disabled while it holds the focus drops the 3dp outline, whether or not the blur ever fires. */
export const DisabledWhileFocused: Story = {
  tags: ['!autodocs'],
  render: (args) => <Disables {...args} />,
  play: async ({canvasElement}) => {
    const trigger = within(canvasElement).getByRole('button', {name: /Service/});
    const width = () => getComputedStyle(trigger.firstElementChild as HTMLElement).borderTopWidth;
    await userEvent.tab();
    await waitFor(() => expect(width()).toBe('3px'));
    window.dispatchEvent(new Event('flip-disabled'));
    await waitFor(() => expect(trigger).toHaveAttribute('aria-disabled', 'true'));
    await expect(width()).toBe('1px');
    window.dispatchEvent(new Event('flip-disabled'));
    await waitFor(() => expect(trigger).not.toHaveAttribute('aria-disabled'));
    /* The outline follows the focus again: there if the node kept it, gone if not. */
    await waitFor(() => expect(width()).toBe(document.activeElement === trigger ? '3px' : '1px'));
  },
};

const twelve = Array.from({length: 12}, (_, i) => ({label: `Service ${i + 1}`, value: `s${i + 1}`})).concat({label: 'Zebra', value: 'z'});
/* Opens the menu with the keyboard, then walks it with the arrows, End, Home and a typed letter; `check` runs on each focused option. */
async function walkMenu(canvasElement: HTMLElement, check: (option: HTMLElement) => Promise<void>) {
  const canvas = within(canvasElement);
  canvas.getByRole('button').focus();
  await userEvent.keyboard('{ArrowDown}');
  const row = async (name: RegExp) => {
    const option = canvas.getByRole('option', {name});
    await waitFor(() => expect(option).toHaveFocus());
    const list = option.parentElement!.parentElement!.getBoundingClientRect();
    const r = option.getBoundingClientRect();
    await expect(r.top).toBeGreaterThanOrEqual(list.top - 0.5);
    await expect(r.bottom).toBeLessThanOrEqual(list.bottom + 0.5);
    await check(option);
  };
  await row(/^Service 1$/);
  for (let i = 2; i <= 6; i++) { await userEvent.keyboard('{ArrowDown}'); await row(new RegExp(`^Service ${i}$`)); }
  await userEvent.keyboard('{End}');
  await row(/^Zebra/);
  await userEvent.keyboard('{Home}');
  await row(/^Service 1$/);
  await userEvent.keyboard('z');
  await row(/^Zebra/);
}

/** While the menu is in sight, the arrows, Home, End and typed letters scroll only its own list, never what is around the field. */
export const KeysDoNotScrollAround: Story = {
  tags: ['!autodocs'],
  args: {options: twelve},
  decorators: [(Story) => <View testID="around" style={{height: 360, overflow: 'scroll'}}><Story /><View style={{height: 400, flexShrink: 0}} /></View>],
  play: async ({canvasElement}) => {
    const around = within(canvasElement).getByTestId('around');
    await walkMenu(canvasElement, async () => { await expect(around.scrollTop).toBe(0); });
  },
};

/** A menu cut off by a short scrolling container (a Dialog, the bottom of a page): that container scrolls as far as keeps the focused option in sight. */
export const KeysKeepFocusInSight: Story = {
  tags: ['!autodocs'],
  args: {options: twelve},
  decorators: [(Story) => <View testID="around" style={{height: 120, overflow: 'scroll'}}><Story /></View>],
  play: async ({canvasElement}) => {
    const around = within(canvasElement).getByTestId('around');
    await walkMenu(canvasElement, async (option) => {
      const box = around.getBoundingClientRect();
      const r = option.getBoundingClientRect();
      await expect(r.top).toBeGreaterThanOrEqual(box.top - 0.5);
      await expect(r.bottom).toBeLessThanOrEqual(box.bottom + 0.5);
    });
  },
};

/** A row that is out of sight is brought just inside the container, not centred in it: what is around the menu moves as little as shows the row. */
export const KeysMoveAsLittleAsShowsFocus: Story = {
  tags: ['!autodocs'],
  args: {options: twelve},
  decorators: [(Story) => <View testID="around" style={{height: 120, overflow: 'scroll'}}><Story /></View>],
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const around = canvas.getByTestId('around');
    canvas.getByRole('button').focus();
    await userEvent.keyboard('{ArrowDown}');
    let moved = 0;
    for (let i = 1; i <= 6; i++) {
      if (i > 1) {
        const before = around.scrollTop;
        await userEvent.keyboard('{ArrowDown}');
        const option = canvas.getByRole('option', {name: `Service ${i}`});
        await waitFor(() => expect(option).toHaveFocus());
        if (around.scrollTop !== before) {
          moved++;
          await expect(Math.abs(option.getBoundingClientRect().bottom - around.getBoundingClientRect().bottom)).toBeLessThanOrEqual(1);
        }
      } else {
        await waitFor(() => expect(canvas.getByRole('option', {name: 'Service 1'})).toHaveFocus());
      }
    }
    await expect(moved).toBeGreaterThan(0);
  },
};
