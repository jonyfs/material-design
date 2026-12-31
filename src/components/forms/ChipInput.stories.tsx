import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {ChipInput} from './ChipInput';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {useTheme} from '../../theme/ThemeContext';
import {TextScaleContext} from '../TouchTarget';
import {expectHitTarget} from '../../testing/expectHitTarget';
import {expectStateLayers, findStateLayers} from '../../testing/expectStateLayer';
import {asIOS} from '../../testing/asIOS';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';

const meta = {
  title: 'Forms/ChipInput',
  tags: ['autodocs'],
  component: ChipInput,
  args: {label: 'Tags', value: ['design', 'react'], disabled: false},
  argTypes: {disabled: {control: 'boolean'}, error: {control: 'boolean'}, max: {control: 'number'}, validate: {control: false}},
  render: (args) => {
    const [v, setV] = React.useState<string[]>(args.value ?? []);
    React.useEffect(() => setV(args.value ?? []), [args.value]);
    return <ChipInput {...args} value={v} onChange={setV} />;
  },
} satisfies Meta<typeof ChipInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = {args: {value: []}};
export const WithHelperText: Story = {args: {supporting: 'Press Enter to add a tag'}};
export const MaxTags: Story = {args: {max: 3, value: ['a', 'b', 'c'], supporting: 'At most 3 tags'}};
export const EmailValidation: Story = {
  args: {label: 'Recipients', value: ['ana@example.com'], placeholder: 'Add an email', validate: (t: string) => /^\S+@\S+\.\S+$/.test(t), supporting: 'Invalid emails are rejected'},
};
export const Disabled: Story = {
  args: {disabled: true},
  play: async ({canvas, args}) => {
    await expect(await canvas.findByRole('group', {name: args.label ?? 'Tags'})).toHaveAttribute('aria-disabled', 'true');
  },
};

export const InvalidEntries: Story = {
  args: {label: 'Recipients', value: ['ana@example.com', 'not-an-email'], validate: (t: string) => /^\S+@\S+\.\S+$/.test(t)},
};
export const LongTagNarrow: Story = {
  args: {label: 'Tags', value: ['a-single-tag-that-is-much-longer-than-the-field-is-wide', 'short']},
  decorators: [(Story) => <View style={{width: 240}}><Story /></View>],
};

/* Paints a theme role so a play test compares a rendered colour with the active theme (#234). */
function RoleProbe({role}: {role: 'onSurface' | 'error' | 'primary'}) {
  const {colors} = useTheme();
  return <View testID={'probe-' + role} style={{width: 1, height: 1, backgroundColor: colors[role]}} />;
}
const withProbes = (Story: React.ComponentType) => <><Story /><RoleProbe role="onSurface" /><RoleProbe role="error" /></>;
const probe = (canvas: HTMLElement, role: string) => getComputedStyle(within(canvas).getByTestId('probe-' + role)).backgroundColor;
const boxOf = async (canvas: HTMLElement) => (await within(canvas).findByRole('textbox')).parentElement as HTMLElement;

/** Web: hovering the field darkens its outline to on-surface, as TextField does (#234). */
export const Hover: Story = {
  decorators: [withProbes],
  play: async ({canvasElement}) => {
    const box = await boxOf(canvasElement);
    await userEvent.hover(box);
    await waitFor(() => expect(getComputedStyle(box).borderTopColor).toBe(probe(canvasElement, 'onSurface')));
    await userEvent.unhover(box);
    await waitFor(() => expect(getComputedStyle(box).borderTopColor).not.toBe(probe(canvasElement, 'onSurface')));
  },
};

/** Web: the supporting line is linked to the input with aria-describedby, so it is read when the field is focused (#234). */
export const SupportingDescribed: Story = {
  args: {supporting: 'Press Enter to add a tag'},
  play: async ({canvasElement}) => {
    const input = await within(canvasElement).findByRole('textbox');
    const id = input.getAttribute('aria-describedby');
    await expect(id).toBeTruthy();
    await expect(canvasElement.ownerDocument.getElementById(id!)?.textContent).toBe('Press Enter to add a tag');
  },
};

/** An error state like TextField's: error outline, error supporting text, aria-invalid (#234). */
export const ErrorState: Story = {
  name: 'Error',
  args: {error: true, errorText: 'Add at least one tag', supporting: 'Press Enter to add a tag'},
  decorators: [withProbes],
  play: async ({canvasElement}) => {
    const input = await within(canvasElement).findByRole('textbox');
    await expect(input).toHaveAttribute('aria-invalid', 'true');
    await expect(getComputedStyle(input.parentElement as HTMLElement).borderTopColor).toBe(probe(canvasElement, 'error'));
    const line = canvasElement.ownerDocument.getElementById(input.getAttribute('aria-describedby')!)!;
    await expect(line.textContent).toBe('Add at least one tag');
    await expect(getComputedStyle(line).color).toBe(probe(canvasElement, 'error'));
  },
};

/** Entries that fail `validate` also mark the input invalid, not only the chip colour. */
export const InvalidEntriesAria: Story = {
  args: {label: 'Recipients', value: ['ana@example.com', 'not-an-email'], validate: (t: string) => /^\S+@\S+\.\S+$/.test(t)},
  play: async ({canvasElement}) => {
    await expect(await within(canvasElement).findByRole('textbox')).toHaveAttribute('aria-invalid', 'true');
  },
};

const atScale = (scale: number) => (Story: React.ComponentType) => <TextScaleContext.Provider value={scale}><View style={{padding: 72}}><Story /></View></TextScaleContext.Provider>;

/** The remove button is capped by the chip it sits in (6dp sideways, 11dp vertical), so it stops short of 48dp at both text sizes. Measured with real hit tests (web). */
export const HitTarget: Story = {
  decorators: [atScale(1)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: /remove design/i})), {height: 38, width: 28});
  },
};
export const HitTarget200: Story = {
  decorators: [atScale(2)],
  play: async ({canvasElement}) => {
    expectHitTarget((await within(canvasElement).findByRole('button', {name: /remove design/i})), {height: 38, width: 28});
  },
};

/** An entry that fails `validate` is announced. The live region (Android, web) is there, empty and with no height, before the text; iOS has no live regions and speaks the text once. */
export const InvalidEntryAnnounced: Story = {
  tags: ['!autodocs'],
  args: {value: [], validate: (t: string) => t.includes('@'), invalidText: 'Fix the email addresses'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const region = canvasElement.querySelector('[aria-live="polite"]') as HTMLElement;
    await expect(region).not.toBeNull();
    await expect(region.textContent).toBe('');
    await expect(region.parentElement!.getBoundingClientRect().height).toBe(0);
    await asIOS(async (said) => {
      await userEvent.type(canvas.getByRole('textbox'), 'jane{Enter}');
      await waitFor(() => expect(said).toEqual(['Fix the email addresses']));
    });
    await expect(region.textContent).toBe('Fix the email addresses');
    await expect(canvasElement.querySelector('[aria-live="polite"]')).toBe(region);
  },
};

/** Web: the remove button shows hover, keyboard focus with the ring, and pressed, on a plain chip and on one that fails `validate`. */
export const RemoveButtonStateLayers: Story = {
  args: {value: ['ana@example.com', 'not-an-email'], validate: (t: string) => t.includes('@')},
  /* The value stays put when a remove button is pressed, so the button is still there for the next check. */
  render: (args) => <ChipInput {...args} onChange={() => {}} />,
  play: async ({canvas}) => {
    for (const name of [/remove ana/i, /remove not/i]) {
      await expectStateLayers(await canvas.findByRole('button', {name}), {radius: 8, focusAfterClick: false}); // a click hands the focus to the field
    }
  },
};
export const RemoveButtonStateLayersDark: Story = {...RemoveButtonStateLayers, globals: {mode: 'dark'}};

/** The layer takes the chip's content colour: on-surface on a valid entry, on-error-container on one that fails `validate`. */
export const RemoveButtonLayerColour: Story = {
  args: {value: ['ana@example.com', 'not-an-email'], validate: (t: string) => t.includes('@')},
  decorators: [withToneProbes],
  play: async ({canvas, canvasElement, userEvent: user}) => {
    for (const [name, role] of [[/remove ana/i, 'onSurface'], [/remove not/i, 'onErrorContainer']] as const) {
      const button = await canvas.findByRole('button', {name});
      await user.hover(button);
      await waitFor(() => expect(findStateLayers(button)).toHaveLength(1));
      await expect(getComputedStyle(findStateLayers(button)[0]!).backgroundColor).toBe(toneOf(canvasElement, role));
      await user.unhover(button);
    }
  },
};
export const RemoveButtonLayerColourDark: Story = {...RemoveButtonLayerColour, globals: {mode: 'dark'}};

/** The caret is primary, and the error colour in error; react-native-web ignores `cursorColor` (#79). */
export const CaretColor: Story = {
  tags: ['!autodocs'],
  decorators: [(Story) => <><Story /><RoleProbe role="primary" /><RoleProbe role="error" /></>],
  play: async ({canvasElement}) => {
    const input = await within(canvasElement).findByRole('textbox');
    await expect(getComputedStyle(input).caretColor).toBe(probe(canvasElement, 'primary'));
  },
};
export const CaretColorError: Story = {
  ...CaretColor,
  args: {error: true, errorText: 'Add at least one tag'},
  play: async ({canvasElement}) => {
    const input = await within(canvasElement).findByRole('textbox');
    await expect(getComputedStyle(input).caretColor).toBe(probe(canvasElement, 'error'));
  },
};
