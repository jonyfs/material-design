import React from 'react';
import {Animated, View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {Autocomplete, type AutocompleteOption} from './Autocomplete';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers, expectPointerLayers, expectActiveRow, expectNoActiveIndicator} from '../../testing/expectStateLayer';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {holdExit} from '../../testing/holdExit';
import {withHardwareBack, pressHardwareBack} from '../../testing/hardwareBack';
import {expectRowInView} from '../../testing/expectRowInView';
import {asIOS} from '../../testing/asIOS';
import {Dialog} from '../collections/Dialog';
import {Button} from '../buttons/Button';

const options = [
  {label: 'Apple', value: 'apple', supporting: 'Fruit'},
  {label: 'Apricot', value: 'apricot', supporting: 'Fruit'},
  {label: 'Banana', value: 'banana', supporting: 'Fruit'},
  {label: 'Blueberry', value: 'blueberry', supporting: 'Berry'},
  {label: 'Cherry', value: 'cherry', supporting: 'Berry'},
];

const meta = {
  title: 'Forms/Autocomplete',
  tags: ['autodocs'],
  component: Autocomplete,
  args: {label: 'Fruit', options, variant: 'outlined', freeSolo: true, disabled: false, error: false},
  argTypes: {
    variant: {control: 'select', options: ['filled', 'outlined']},
    freeSolo: {control: 'boolean'},
    disabled: {control: 'boolean'},
    error: {control: 'boolean'},
    minChars: {control: 'number'},
    maxResults: {control: 'number'},
  },
  render: (args) => {
    const [text, setText] = React.useState(args.value ?? '');
    React.useEffect(() => setText(args.value ?? ''), [args.value]);
    /* An app lets go of an error once the text is edited, and so do the stories. */
    const [edited, setEdited] = React.useState(false);
    React.useEffect(() => setEdited(false), [args.error, args.value]);
    const edit = (t: string) => { setText(t); setEdited(true); };
    return <Autocomplete {...args} error={args.error && !edited} value={text} onChangeText={edit} onSelect={(o) => edit(o.label)} />;
  },
} satisfies Meta<typeof Autocomplete>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Filled: Story = {args: {variant: 'filled'}};
/** The default: Enter with no highlighted option accepts the typed text and closes the menu. */
export const FreeSolo: Story = {args: {supporting: 'Any text is accepted'}};
export const MinChars: Story = {args: {minChars: 2, supporting: 'Type at least 2 characters'}};
export const WithHelperText: Story = {args: {supporting: 'Pick a fruit from the list'}};
export const Error: Story = {args: {error: true, errorText: 'Select a valid option'}};
export const Disabled: Story = {args: {disabled: true, value: 'Apple'}};
export const NoResults: Story = {args: {value: 'zzz', emptyText: 'No matches'}};

export const LongOptionsNarrow: Story = {
  args: {value: 'a', options: [{label: 'An extremely long suggestion that has to wrap inside a narrow menu', value: 'x', supporting: 'Supporting text that is also fairly long'}, ...options]},
  decorators: [(Story) => <View style={{width: 240, minHeight: 320}}><Story /></View>],
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The clear button reaches 48dp tall; sideways reach is capped at 4dp so it stays out of the field's text. Measured with real hit tests (web). */
export const HitTarget: Story = {
  args: {value: 'Apple'},
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Clear'})), {height: 48, width: 32});
  },
};
export const HitTarget200: Story = {
  args: {value: 'Apple'},
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: 'Clear'})), {height: 48, width: 32});
  },
};

/** Web: hover and press tint a suggestion with the state-layer tokens. The keyboard-active row is covered by ActiveRow. */
export const StateLayers: Story = {
  args: {value: 'a'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
    await waitFor(() => expect(canvas.getAllByRole('option').length).toBeGreaterThan(1));
    await expectPointerLayers(canvas.getAllByRole('option')[1]);
  },
};

/** Web: the clear button of a filled field shows hover, keyboard focus with the ring, and pressed. */
export const ClearButtonStateLayers: Story = {
  /* The value stays put when Clear is pressed, so the button is still there for the next check. */
  render: (args) => <Autocomplete {...args} onChangeText={() => {}} />,
  args: {value: 'Apple'},
  play: async ({canvasElement}) => {
    await expectStateLayers(within(canvasElement).getByRole('button', {name: 'Clear'}), {radius: 12, focusAfterClick: false}); // a click hands the focus to the field
  },
};

const activeRow: Story['play'] = async ({canvasElement}) => {
  const canvas = within(canvasElement);
  const input = canvas.getByRole('combobox');
  await userEvent.click(input);
  await waitFor(() => expect(canvas.getAllByRole('option').length).toBeGreaterThan(2));
  await userEvent.keyboard('{ArrowDown}{ArrowDown}');
  const rows = canvas.getAllByRole('option');
  await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant', rows[1].id));
  await expectActiveRow(rows[1]);
  await userEvent.keyboard('{ArrowDown}');
  await expectActiveRow(canvas.getAllByRole('option')[2]);
  /* The pointer moves the active row too, but paints only the hover layer. */
  await userEvent.hover(canvas.getAllByRole('option')[0]);
  await expectNoActiveIndicator(canvas.getAllByRole('option')[0]);
};

/** Web: DOM focus stays in the input, so the active row is driven by the index and shows the focus layer and a 3:1 ring after arrow keys, but not under the pointer. */
export const ActiveRow: Story = {args: {value: 'a'}, play: activeRow};
export const ActiveRowDark: Story = {args: {value: 'a'}, globals: {mode: 'dark'}, play: activeRow};

/** The same checks in dark mode: the ring is read against the dark surface and must still reach 3:1. */
export const ClearButtonStateLayersDark: Story = {...ClearButtonStateLayers, globals: {mode: 'dark'}};

/** Hovering the options does not refilter the list: the results are memoised on the query and the options (#234). */
let filterCalls = 0;
const countingFilter = (q: string, opts: AutocompleteOption[]) => { filterCalls++; return opts.filter((o) => o.label.toLowerCase().startsWith(q.toLowerCase())); };
export const FilterRunsOncePerQuery: Story = {
  args: {filter: countingFilter},
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.type(await c.findByRole('combobox'), 'ap');
    const opts = await c.findAllByRole('option');
    const before = filterCalls;
    for (const o of opts) { await userEvent.hover(o); await userEvent.unhover(o); }
    await expect(filterCalls).toBe(before);
  },
};

const optionLabels = (canvas: ReturnType<typeof within>) => canvas.getAllByRole('option', {hidden: true}).map((o: HTMLElement) => o.querySelector('[dir="auto"]')?.textContent);

/**
 * Choosing a suggestion fades the list out for the short2 hint exit (held half way here, see `holdExit`). It keeps the
 * rows it had, although the text now matches one of them only, and it is hidden from assistive technology and from the
 * pointer; the field already reports a closed list and no active option.
 */
export const ExitMotion: Story = {
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'ap');
    const list = await canvas.findByRole('listbox');
    await expect(input).toHaveAttribute('aria-controls', list.id);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    const hold = holdExit(Animated);
    try {
      await userEvent.keyboard('{Enter}');
      await expect(input).toHaveValue('Apricot');
      await step('the list is still drawn with its rows, on its way out', async () => {
        await waitFor(() => expect(hold.exits).toEqual([{duration: 100}]));
        await expect(optionLabels(canvas)).toEqual(['Apple', 'Apricot']);
      });
      await step('it is closed for assistive technology, and takes no press', async () => {
        await expect(input).toHaveAttribute('aria-expanded', 'false');
        await expect(input).not.toHaveAttribute('aria-controls');
        await expect(input).not.toHaveAttribute('aria-activedescendant');
        await expect(canvas.queryByRole('listbox')).toBeNull();
        await expect(getComputedStyle(list).pointerEvents).toBe('none');
      });
    } finally {
      hold.release();
      hold.restore();
    }
    await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
  },
};

/** Clearing the text drops the query below `minChars`: the rows stay while the list leaves, instead of turning into "No matches". */
export const ExitKeepsRowsWhenCleared: Story = {
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('combobox'), 'b');
    await waitFor(() => expect(optionLabels(canvas)).toEqual(['Banana', 'Blueberry']));
    const hold = holdExit(Animated);
    try {
      await userEvent.click(canvas.getByRole('button', {name: 'Clear'}));
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await expect(optionLabels(canvas)).toEqual(['Banana', 'Blueberry']);
      await expect(canvas.queryByText('No matches')).toBeNull();
    } finally {
      hold.release();
      hold.restore();
    }
  },
};

/** Enter on a closed list does not choose the last highlighted row again. */
export const EnterAfterChoosing: Story = {
  render: () => {
    const [text, setText] = React.useState('');
    const [picks, setPicks] = React.useState(0);
    return <Autocomplete label={`Fruit, ${picks} picked`} options={options} value={text} onChangeText={setText} onSelect={() => setPicks((n) => n + 1)} />;
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('combobox'), 'Apple');
    await canvas.findByRole('listbox');
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await waitFor(() => expect(canvas.getByRole('combobox', {name: 'Fruit, 1 picked'})).toBeInTheDocument());
    await userEvent.keyboard('{Enter}');
    await expect(canvas.getByRole('combobox', {name: 'Fruit, 1 picked'})).toBeInTheDocument();
  },
};

function InDialog(args: React.ComponentProps<typeof Autocomplete>) {
  const [open, setOpen] = React.useState(true);
  const [text, setText] = React.useState('');
  return (
    <View style={{height: 520}}>
      <Dialog open={open} headline="Add fruit" onDismiss={() => setOpen(false)}>
        <View style={{height: 300}}><Autocomplete {...args} value={text} onChangeText={setText} /></View>
      </Dialog>
    </View>
  );
}
/** Android's hardware back inside a Dialog closes the shown list first. With no list on screen the press is the Dialog's, although the field has focus. */
export const HardwareBackInDialog: Story = {
  tags: ['!autodocs'],
  beforeEach: withHardwareBack,
  render: (args) => <InDialog {...args} />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.type(await canvas.findByRole('combobox'), 'ap');
    await canvas.findByRole('listbox');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('listbox', {hidden: true})).toBeNull());
    await expect(canvas.getByRole('dialog', {name: 'Add fruit'})).toBeInTheDocument();
    await expect(canvas.getByRole('combobox')).toHaveValue('ap');
    await expect(pressHardwareBack()).toBe(true);
    await waitFor(() => expect(canvas.queryByRole('dialog', {hidden: true})).toBeNull());
  },
};

/** A field that counts the picks in its name. */
function Counted() {
  const [text, setText] = React.useState('');
  const [picks, setPicks] = React.useState(0);
  return <Autocomplete label={`Fruit, ${picks} picked`} options={options} value={text} onChangeText={setText} onSelect={() => setPicks((n) => n + 1)} />;
}
const underPointer = (el: Element) => {
  const r = el.getBoundingClientRect();
  return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)!;
};

/** A press on an option leaves the focus in the field, so a slow one is not lost to the blur that closes the list, and typing goes on after the choice. */
export const SlowPressChooses: Story = {
  tags: ['!autodocs'],
  render: () => <Counted />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'ap');
    const option = await canvas.findByRole('option', {name: /Apricot/});
    const user = userEvent.setup();
    await user.pointer({keys: '[MouseLeft>]', target: option});
    await new Promise((r) => setTimeout(r, 250)); // longer than the blur delay
    await user.pointer({keys: '[/MouseLeft]', target: underPointer(option)});
    await waitFor(() => expect(canvas.getByRole('combobox', {name: 'Fruit, 1 picked'})).toHaveFocus());
    await expect(input).toHaveValue('Apricot');
  },
};

/** An option of the leaving list chooses nothing, however it is activated. */
export const LeavingListIsInert: Story = {
  tags: ['!autodocs'],
  render: () => <Counted />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole('combobox'), 'ap');
    const option = await canvas.findByRole('option', {name: /Apricot/});
    const hold = holdExit(Animated);
    try {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await expect(option.contains(underPointer(option))).toBe(false);
      option.click();
      await new Promise((r) => setTimeout(r, 50)); // time for a choice to be drawn
      await expect(canvas.getByRole('combobox', {name: 'Fruit, 0 picked'})).toHaveValue('ap');
    } finally {
      hold.release();
      hold.restore();
    }
  },
};

/**
 * Holds the timer of the delayed blur, the one timer the component sets for 120 ms, so a story does not race it. `elapse()`
 * runs what is still waiting, as if the time had passed, and tells how many were set since the last call.
 */
function holdBlurTimer() {
  const {setTimeout: set, clearTimeout: clear} = window;
  const waiting = new Map<number, () => void>();
  let id = -1;
  let started = 0;
  window.setTimeout = ((run: () => void, ms?: number, ...rest: unknown[]) => {
    if (ms !== 120) return set(run, ms, ...rest);
    started += 1;
    waiting.set(--id, run);
    return id;
  }) as typeof window.setTimeout;
  window.clearTimeout = ((t?: number) => { if (t === undefined || !waiting.delete(t)) clear(t); }) as typeof window.clearTimeout;
  return {
    elapse: () => {
      const count = started;
      started = 0;
      for (const [key, run] of [...waiting]) { waiting.delete(key); run(); }
      return count;
    },
    restore: () => { window.setTimeout = set; window.clearTimeout = clear; },
  };
}

/** Focus that comes back to the field while the list leaves opens it for good, with the rows of the new text and no old highlight. */
export const TypedAgainWhileLeaving: Story = {
  tags: ['!autodocs'],
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'ap{ArrowDown}');
    const hold = holdExit(Animated);
    const blur = holdBlurTimer();
    try {
      await userEvent.click(canvas.getByRole('button', {name: 'Clear'}));
      await waitFor(() => expect(hold.exits).toHaveLength(1));
      await userEvent.type(input, 'b');
      await expect(blur.elapse()).toBeGreaterThan(0); // the press on Clear did blur the field
      await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
      await expect(canvas.getByRole('listbox')).toHaveAttribute('id', input.getAttribute('aria-controls')!);
      await expect(optionLabels(canvas)).toEqual(['Banana', 'Blueberry']);
      await expect(input).not.toHaveAttribute('aria-activedescendant');
    } finally {
      blur.restore();
      hold.release();
      hold.restore();
    }
  },
};

/** "No matches" is shown in the list and announced by one live region, not two. */
export const NoMatchesAnnouncedOnce: Story = {
  tags: ['!autodocs'],
  play: async ({canvasElement}) => {
    await userEvent.type(within(canvasElement).getByRole('combobox'), 'zzz');
    const spoken = () => [...canvasElement.querySelectorAll('[aria-live="polite"]')].filter((el) => el.textContent === 'No matches');
    await waitFor(() => expect(spoken()).toHaveLength(1));
    /* No options, so no listbox: the field says it is collapsed and points at nothing. */
    await expect(within(canvasElement).queryByRole('listbox')).toBeNull();
    await expect(within(canvasElement).getByRole('combobox')).toHaveAttribute('aria-expanded', 'false');
    await expect(within(canvasElement).getByRole('combobox')).not.toHaveAttribute('aria-controls');
  },
};

/** Clear removes itself, so it gives the focus back to the field. With `minChars` 0 the whole list then shows, and stays. */
export const ClearKeepsFocus: Story = {
  tags: ['!autodocs'],
  args: {minChars: 0},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    for (const [name, press] of [
      ['pointer', async () => { await userEvent.click(canvas.getByRole('button', {name: 'Clear'})); }],
      ['keyboard', async () => { await userEvent.tab(); await expect(canvas.getByRole('button', {name: 'Clear'})).toHaveFocus(); await userEvent.keyboard('{Enter}'); }],
    ] as const) {
      await step(name, async () => {
        await userEvent.type(input, 'ap');
        const blur = holdBlurTimer();
        try {
          await press();
          await expect(input).toHaveValue('');
          await expect(input).toHaveFocus();
          await expect(blur.elapse()).toBeGreaterThan(0);
          await waitFor(() => expect(optionLabels(canvas)).toHaveLength(options.length));
          await expect(input).toHaveAttribute('aria-expanded', 'true');
        } finally {
          blur.restore();
        }
      });
    }
  },
};

/** A choice and Escape close the list and leave the focus in the field, so a click there, which is no new focus, opens it again. */
export const ClickOpensAgain: Story = {
  tags: ['!autodocs'],
  args: {minChars: 0},
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    const closed = async () => { await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false')); await expect(input).toHaveFocus(); };
    await userEvent.click(input);
    await step('after a choice', async () => {
      await userEvent.click(await canvas.findByRole('option', {name: /Apricot/}));
      await closed();
      await userEvent.click(input);
      await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
    });
    await step('after Escape', async () => {
      await userEvent.keyboard('{Escape}');
      await closed();
      await userEvent.click(input);
      await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'true'));
    });
  },
};

/** An assistive technology may focus an option before it presses it. The choice still ends with the focus in the field and the list closed. */
export const FocusedOptionChooses: Story = {
  tags: ['!autodocs'],
  render: () => <Counted />,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'ap');
    const option = await canvas.findByRole('option', {name: /Apricot/});
    option.focus();
    option.click();
    await waitFor(() => expect(canvas.getByRole('combobox', {name: 'Fruit, 1 picked'})).toHaveFocus());
    await expect(input).toHaveAttribute('aria-expanded', 'false');
  },
};

/** `onSelect` may move the focus on, for example to the next field of a form: the field does not take it back. */
export const SelectMayMoveFocus: Story = {
  tags: ['!autodocs'],
  render: () => {
    const next = React.useRef<HTMLButtonElement>(null);
    const [text, setText] = React.useState('');
    return (
      <View>
        <Autocomplete label="Fruit" options={options} value={text} onChangeText={setText} onSelect={() => next.current?.focus()} />
        <button type="button" ref={next}>Next</button>
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'ap');
    await userEvent.click(await canvas.findByRole('option', {name: /Apricot/}));
    await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));
    await expect(input).toHaveValue('Apricot');
    await expect(canvas.getByRole('button', {name: 'Next'})).toHaveFocus();
  },
};

/** Tab leaves the field for the next control. A list long enough to scroll is not a stop on the way: it goes away, and the focus was lost with it. */
export const TabSkipsScrollingList: Story = {
  tags: ['!autodocs'],
  render: () => (
    <View>
      <Autocomplete label="Fruit" minChars={0} maxResults={12} options={Array.from({length: 12}, (_, i) => ({label: `Apple ${i}`, value: `a${i}`}))} />
      <button type="button">After</button>
    </View>
  ),
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole('combobox'));
    const list = await canvas.findByRole('listbox');
    await expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
    /* A browser makes a scroller with no other stop inside a tab stop by itself; user-event does not, so read the attribute that opts out. */
    await expect(list).toHaveAttribute('tabindex', '-1');
    await userEvent.tab();
    await expect(canvas.getByRole('button', {name: 'After'})).toHaveFocus();
  },
};

/** A disabled field can still take focus, clicks and keys on the web: it offers nothing and chooses nothing. */
export const DisabledOffersNothing: Story = {
  tags: ['!autodocs'],
  args: {disabled: true, value: 'ap'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    input.focus();
    await userEvent.keyboard('{ArrowDown}{Enter}');
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await expect(input).toHaveValue('ap');
    await expect(input).toHaveAttribute('aria-expanded', 'false');
    await expect(canvas.queryByRole('listbox')).toBeNull();
  },
};

const many: AutocompleteOption[] = Array.from({length: 12}, (_, i) => ({label: `Apple ${i + 1}`, value: `a${i + 1}`}));
/** A field at the foot of the window, so its list hangs below the fold and there is page left to scroll. */
const atTheFold = (Story: React.ComponentType) => <View style={{height: window.innerHeight * 2, paddingTop: window.innerHeight - 160}}><Story /></View>;

/**
 * The arrow keys keep the highlighted option in view, down to the last one and back up. Only the list scrolls, never the
 * page. The highlight stops at the last option; from the first, Up goes back to the text.
 */
export const ArrowsScrollTheList: Story = {
  tags: ['!autodocs'],
  args: {minChars: 0, maxResults: 12, options: many},
  decorators: [atTheFold],
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await canvas.findByRole('listbox');
    const page = window.scrollY;
    const press = async (key: string, label: string) => {
      await userEvent.keyboard(key);
      const row = canvas.getByRole('option', {selected: true});
      await expect(row).toHaveTextContent(new RegExp(`^${label}$`));
      await expect(input).toHaveAttribute('aria-activedescendant', row.id);
      await expectRowInView(row, page);
    };
    await step('down, and once more at the last option', async () => {
      for (const o of many) await press('{ArrowDown}', o.label);
      await press('{ArrowDown}', 'Apple 12');
    });
    await step('up, and back to the text', async () => {
      for (const o of [...many].reverse().slice(1)) await press('{ArrowUp}', o.label);
      await userEvent.keyboard('{ArrowUp}');
      await expect(input).not.toHaveAttribute('aria-activedescendant');
    });
  },
};

/** New text brings new matches, the best ones first: a list that the arrows had scrolled down starts at the top again. */
export const TypingShowsFirstMatches: Story = {
  tags: ['!autodocs'],
  args: {maxResults: 12, options: many},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.type(input, 'a{ArrowDown>10/}');
    const list = canvas.getByRole('listbox');
    await waitFor(() => expect(list.scrollTop).toBeGreaterThan(0));
    await userEvent.type(input, 'p');
    await waitFor(() => expect(list.scrollTop).toBe(0));
  },
};

/** The list that scrolls under a pointer at rest puts another option under it, and the browser reports a hover: that must not take the highlight. */
export const PointerAtRestKeepsHighlight: Story = {
  tags: ['!autodocs'],
  args: {minChars: 0, maxResults: 12, options: many},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await canvas.findByRole('listbox');
    const enter = (label: string, at: number) => canvas.getByRole('option', {name: label}).dispatchEvent(
      new PointerEvent('pointerenter', {pointerType: 'mouse', clientX: at, clientY: at, screenX: at, screenY: at}));
    const highlighted = (label: string) => waitFor(() => expect(canvas.getByRole('option', {selected: true})).toHaveTextContent(new RegExp(`^${label}$`)));
    enter('Apple 5', 40);
    await highlighted('Apple 5');
    /* It moves on inside the same option, which is no new hover, and comes to rest. */
    canvas.getByRole('option', {name: 'Apple 5'}).dispatchEvent(new MouseEvent('mousemove', {bubbles: true, clientX: 50, clientY: 50, screenX: 50, screenY: 50}));
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    enter('Apple 6', 50.7); // the same place: a pointer event has the fraction that a mouse event drops
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    await highlighted('Apple 7');
    enter('Apple 6', 51); // the pointer moved
    await highlighted('Apple 6');
  },
};

/** iOS has no live regions, so the count and "No matches" are spoken through `AccessibilityInfo`. */
export const SaysCountOnIOS: Story = {
  play: async ({canvasElement}) => {
    const input = within(canvasElement).getByRole('combobox');
    await asIOS(async (said) => {
      await userEvent.type(input, 'ap');
      await waitFor(() => expect(said.at(-1)).toBe('2 suggestions'));
      await userEvent.type(input, 'zz');
      await waitFor(() => expect(said.at(-1)).toBe('No matches'));
    });
  },
};

/** `countText` replaces the spoken count, for a translation. */
export const TranslatedCount: Story = {
  args: {countText: (n: number) => `${n} matching fruits`},
  play: async ({canvasElement}) => {
    await userEvent.type(within(canvasElement).getByRole('combobox'), 'ap');
    await waitFor(() => expect(within(canvasElement).getByText('2 matching fruits')).toBeInTheDocument());
  },
};

const eight: AutocompleteOption[] = Array.from({length: 8}, (_, i) => ({label: `Apple ${i + 1}`, value: `a${i + 1}`}));
const inList = async (row: HTMLElement) => {
  const list = row.closest('[role="listbox"]')!.getBoundingClientRect();
  const r = row.getBoundingClientRect();
  await expect(r.top).toBeGreaterThanOrEqual(list.top - 1);
  await expect(r.bottom).toBeLessThanOrEqual(list.bottom + 1);
};
const arrowsToRow = async (canvasElement: HTMLElement, presses: number) => {
  const canvas = within(canvasElement);
  await userEvent.type(canvas.getByRole('combobox'), 'a');
  for (let i = 0; i < presses; i++) await userEvent.keyboard('{ArrowDown}');
  return () => canvas.getAllByRole('option')[presses - 1]!;
};

function Grows(args: React.ComponentProps<typeof Autocomplete>) {
  const [value, setValue] = React.useState('');
  const [grown, setGrown] = React.useState(false);
  const [, rerender] = React.useState(0);
  React.useEffect(() => {
    const grow = () => setGrown(true);
    const again = () => rerender((n) => n + 1);
    window.addEventListener('grow-options', grow);
    window.addEventListener('render-again', again);
    return () => { window.removeEventListener('grow-options', grow); window.removeEventListener('render-again', again); };
  }, []);
  /* A new array on every render, as an app that maps its results inline passes. */
  return <Autocomplete {...args} value={value} onChangeText={setValue} options={eight.map((o) => (grown ? {...o, supporting: 'In season'} : {...o}))} />;
}
/** Options that change under the same text keep the highlighted row in view, and a re-render with the same ones leaves the list where it was scrolled. */
export const NewOptionsKeepHighlightInView: Story = {
  tags: ['!autodocs'],
  render: (args) => <Grows {...args} />,
  decorators: [(Story) => <View style={{height: 420}}><Story /></View>],
  play: async ({canvasElement}) => {
    const row = await arrowsToRow(canvasElement, 6);
    await inList(row());
    window.dispatchEvent(new Event('grow-options'));
    await waitFor(() => expect(row().textContent).toContain('In season'));
    await inList(row());
    const scroller = row().closest('[role="listbox"]') as HTMLElement;
    scroller.scrollTop = 0;
    window.dispatchEvent(new Event('render-again'));
    await new Promise((r) => setTimeout(r, 50));
    await expect(scroller.scrollTop).toBe(0);
  },
};

function Typed(args: React.ComponentProps<typeof Autocomplete>) {
  const [value, setValue] = React.useState('');
  return <Autocomplete {...args} value={value} onChangeText={setValue} options={eight} />;
}
const scrollsUnder = (style: object): Story => ({
  tags: ['!autodocs'],
  render: (args) => <Typed {...args} />,
  decorators: [(Story) => <View style={[{height: 420}, style]}><Story /></View>],
  play: async ({canvasElement}) => {
    const row = await arrowsToRow(canvasElement, 8);
    await inList(row());
    for (let i = 7; i >= 1; i--) {
      await userEvent.keyboard('{ArrowUp}');
      await inList(within(canvasElement).getAllByRole('option')[i - 1]!);
    }
  },
});
/** The arrows keep the row in view inside a scaled ancestor, where the measured boxes are not in the list's own pixels. */
export const ArrowsScrollInScaledAncestor: Story = scrollsUnder({transform: [{scale: 0.5}]});
/** The same inside an enlarged one (CSS `zoom`). */
export const ArrowsScrollInZoomedAncestor: Story = {
  ...scrollsUnder({}),
  decorators: [(Story) => <div style={{zoom: 0.5, display: 'flex', flexDirection: 'column', height: 420}}><Story /></div>],
};

/** New text that brings other matches shows them from the top, also after the arrows had scrolled the old ones. */
function Other(args: React.ComponentProps<typeof Autocomplete>) {
  const [value, setValue] = React.useState('');
  const prefix = value.length > 1 ? 'Apricot' : 'Apple';
  return <Autocomplete {...args} value={value} onChangeText={setValue} filter={(_q, all) => all}
    options={eight.map((o, i) => ({label: `${prefix} ${i + 1}`, value: prefix + i}))} />;
}
export const OtherMatchesStartAtTheTop: Story = {
  tags: ['!autodocs'],
  render: (args) => <Other {...args} />,
  decorators: [(Story) => <View style={{height: 420}}><Story /></View>],
  play: async ({canvasElement}) => {
    const row = await arrowsToRow(canvasElement, 8);
    const scroller = row().closest('[role="listbox"]') as HTMLElement;
    await waitFor(() => expect(scroller.scrollTop).toBeGreaterThan(0));
    await userEvent.keyboard('p');
    await waitFor(() => expect(within(canvasElement).getAllByRole('option')[0]!.textContent).toBe('Apricot 1'));
    await expect(scroller.scrollTop).toBe(0);
  },
};

/* The options change under the field while it keeps the focus and its text, as with a server-side search. The two
   buttons are pressed from the script: a pointer press would blur the field and close the list. */
const changingOptions: Story = {
  args: {value: 'a'},
  parameters: {controls: {disable: true}},
  render: (args) => {
    const [list, setList] = React.useState(options);
    return (
      <View style={{gap: 8, minHeight: 360}}>
        <Autocomplete {...args} options={list} />
        <View style={{flexDirection: 'row', gap: 8, position: 'absolute', bottom: 0}}>
          <Button onPress={() => setList([])}>Empty options</Button>
          <Button onPress={() => setList(options.slice(0, 2))}>Two options</Button>
        </View>
      </View>
    );
  },
};

/** Presses the named button without moving the focus. */
const press = (canvasElement: HTMLElement, name: string) => within(canvasElement).getByRole('button', {name}).click();

/** No options left: the highlight goes, so the field points at no option. */
export const OptionsEmptyWhileHighlighted: Story = {
  ...changingOptions,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveAttribute('aria-activedescendant');
    press(canvasElement, 'Empty options');
    await waitFor(() => expect(canvas.queryAllByRole('option')).toHaveLength(0));
    await expect(input).not.toHaveAttribute('aria-activedescendant');
  },
};

/** Fewer options than the highlighted row's place: nothing is highlighted, and the arrows start again from the top. */
export const OptionsShrinkWhileHighlighted: Story = {
  ...changingOptions,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    await expect(input).toHaveAttribute('aria-activedescendant', canvas.getAllByRole('option')[2]!.id);
    press(canvasElement, 'Two options');
    await waitFor(() => expect(canvas.getAllByRole('option')).toHaveLength(2));
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    await userEvent.keyboard('{ArrowDown}');
    await expect(input).toHaveAttribute('aria-activedescendant', canvas.getAllByRole('option')[0]!.id);
  },
};

/* As many or more rows under the same text: the highlight follows the option, not its place. */
const replacedOptions: Story = {
  args: {value: 'a', onSelect: fn()},
  parameters: {controls: {disable: true}},
  render: (args) => {
    const [list, setList] = React.useState(options);
    const fig = {label: 'Fig and date', value: 'fig', supporting: 'Fruit'};
    return (
      <View style={{gap: 8, minHeight: 360}}>
        <Autocomplete {...args} options={list} />
        <View style={{flexDirection: 'row', gap: 8, position: 'absolute', bottom: 0}}>
          <Button onPress={() => setList([...options].reverse())}>Reorder options</Button>
          <Button onPress={() => setList([fig, ...options.slice(1)])}>Replace first</Button>
          <Button onPress={() => setList(options)}>Restore options</Button>
        </View>
      </View>
    );
  },
};

const highlighted = (canvasElement: HTMLElement) =>
  within(canvasElement).queryAllByRole('option').find((o) => o.id === within(canvasElement).getByRole('combobox').getAttribute('aria-activedescendant'));

/** The options are reordered: the same option stays highlighted, and Enter chooses it. */
export const OptionsReorderedWhileHighlighted: Story = {
  ...replacedOptions,
  play: async ({canvasElement, args}) => {
    const input = within(canvasElement).getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    await expect(highlighted(canvasElement)).toHaveTextContent('Apple');
    press(canvasElement, 'Reorder options');
    await waitFor(() => expect(within(canvasElement).getAllByRole('option')[0]).toHaveTextContent('Apricot'));
    await expect(highlighted(canvasElement)).toHaveTextContent('Apple');
    await expect(highlighted(canvasElement)).toHaveAttribute('aria-selected', 'true');
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelect).toHaveBeenCalledWith(options[0]);
  },
};

/** The highlighted option is replaced by another: nothing is highlighted, also when it comes back. */
export const OptionsReplacedWhileHighlighted: Story = {
  ...replacedOptions,
  play: async ({canvasElement, args}) => {
    const canvas = within(canvasElement);
    const input = canvas.getByRole('combobox');
    await userEvent.click(input);
    await userEvent.keyboard('{ArrowDown}');
    press(canvasElement, 'Replace first');
    await waitFor(() => expect(canvas.getByText('Fig', {exact: false})).toBeTruthy());
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    press(canvasElement, 'Restore options');
    await waitFor(() => expect(canvas.getAllByRole('option')[0]).toHaveTextContent('Apple'));
    await expect(input).not.toHaveAttribute('aria-activedescendant');
    await userEvent.keyboard('{Enter}');
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};

/** The Error story lets go of the error once the text is edited. */
export const ErrorClearsOnInput: Story = {
  ...Error,
  tags: ['!autodocs'],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(c.getByText('Select a valid option')).toBeInTheDocument();
    await userEvent.type(canvasElement.querySelector('input')!, 'a');
    await waitFor(() => expect(c.queryByText('Select a valid option')).toBeNull());
  },
};
