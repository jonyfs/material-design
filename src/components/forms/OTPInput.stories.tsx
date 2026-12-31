import React from 'react';
import {View} from '../../rn';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {OTPInput} from './OTPInput';
import {asIOS} from '../../testing/asIOS';
import {expectGrowsWithText} from '../../testing/expectGrowsWithText';

const meta = {
  title: 'Forms/OTPInput',
  tags: ['autodocs'],
  component: OTPInput,
  args: {length: 6, label: 'Verification code', alphanumeric: false, secure: false, error: false, disabled: false},
  argTypes: {
    variant: {control: 'select', options: ['cells', 'single']},
    length: {control: {type: 'range', min: 3, max: 8, step: 1}},
    alphanumeric: {control: 'boolean'},
    secure: {control: 'boolean'},
    error: {control: 'boolean'},
    disabled: {control: 'boolean'},
  },
  render: (args) => {
    const [code, setCode] = React.useState(args.value ?? '');
    React.useEffect(() => setCode(args.value ?? ''), [args.value]);
    /* An app lets go of an error on the next keystroke, and so do the stories. */
    const [edited, setEdited] = React.useState(false);
    React.useEffect(() => setEdited(false), [args.error, args.value]);
    return <OTPInput {...args} error={args.error && !edited} value={code} onChangeText={(t) => { setCode(t); setEdited(true); }} />;
  },
} satisfies Meta<typeof OTPInput>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const FourDigits: Story = {args: {length: 4}};
export const Alphanumeric: Story = {args: {alphanumeric: true}};
export const Secure: Story = {args: {secure: true, value: '1234'}};
export const Error: Story = {args: {error: true, errorText: 'The code is incorrect', value: '123456'}};
export const Disabled: Story = {args: {disabled: true}};
/** Eight cells in a 300dp column: the cells shrink and the error wraps, the page never scrolls sideways. */
export const NarrowEightCells: Story = {
  args: {length: 8, error: true, errorText: 'That code has expired. Request a new one and try again.', value: '1234'},
  decorators: [(Story) => <View style={{width: 300}}><Story /></View>],
};
/** One visible field (variant single): paste a whole code or let a password manager fill it. */
export const SingleField: Story = {args: {variant: 'single'}};
export const SingleFieldError: Story = {args: {variant: 'single', error: true, errorText: 'The code is incorrect', value: '123456'}};
export const SingleAlphanumericSecure: Story = {args: {variant: 'single', alphanumeric: true, secure: true, length: 8}};

/** Pasting into the single field: spaces, dashes and letters are dropped, then the code is cut to length, and `onComplete` fires once. */
export const SingleFieldPaste: Story = {
  args: {variant: 'single', onComplete: fn()},
  play: async ({canvasElement, args, step}) => {
    const input = within(canvasElement).getByLabelText(/Verification code, 6 digits/) as HTMLInputElement;
    const paste = async (text: string) => {
      await userEvent.clear(input);
      await userEvent.click(input);
      await userEvent.paste(text);
    };
    await step('a code with a space keeps all six digits', async () => {
      await paste('123 456');
      await expect(input.value).toBe('123456');
      // negative control: the old native maxLength produced 12345 here
      await expect(input.value).not.toBe('12345');
      await expect(args.onComplete).toHaveBeenCalledWith('123456');
    });
    await step('a dashed code', async () => {
      await paste('987-654');
      await expect(input.value).toBe('987654');
    });
    await step('letters are dropped before the cut', async () => {
      await paste('12a34b56');
      await expect(input.value).toBe('123456');
    });
    await step('a code longer than the length is cut to length', async () => {
      await paste('1234567890');
      await expect(input.value).toBe('123456');
    });
    await step('a paste with no digits leaves it empty and does not complete', async () => {
      (args.onComplete as ReturnType<typeof fn>).mockClear();
      await paste('abc');
      await expect(input.value).toBe('');
      await expect(args.onComplete).not.toHaveBeenCalled();
    });
  },
};

/** The cells take a pasted code the same way: the browser must not cut it to 6 characters before the space or dash is dropped. */
export const CellsPaste: Story = {...SingleFieldPaste, args: {onComplete: fn()}};
/** A digit typed after the last one changes nothing and does not complete the code again. */
export const CellsFull: Story = {
  tags: ['!autodocs'],
  args: {onComplete: fn()},
  play: async ({canvasElement, args}) => {
    const input = within(canvasElement).getByLabelText(/Verification code, 6 digits/);
    await userEvent.type(input, '1234567');
    await expect(input).toHaveValue('123456');
    await expect(args.onComplete).toHaveBeenCalledTimes(1);
  },
};

/** The caret is not drawn, so a digit typed into a full code away from its end must not push the others along and send another code. A new code over a selection still replaces it. */
export const FullCodeStays: Story = {
  tags: ['!autodocs'],
  args: {onComplete: fn(), onChangeText: fn()},
  render: ({onComplete, onChangeText}) => {
    const [code, setCode] = React.useState('123456');
    return <OTPInput value={code} onChangeText={(c) => { onChangeText?.(c); setCode(c); }} onComplete={onComplete} />;
  },
  play: async ({canvasElement, args}) => {
    const input = within(canvasElement).getByLabelText<HTMLInputElement>(/Verification code, 6 digits/);
    for (const at of [0, 3, 6]) {
      await userEvent.type(input, '9', {initialSelectionStart: at, initialSelectionEnd: at});
      await expect(input).toHaveValue('123456');
    }
    await expect(args.onChangeText).not.toHaveBeenCalled();
    await expect(args.onComplete).not.toHaveBeenCalled();
    input.setSelectionRange(0, 6);
    await userEvent.paste('654 321');
    await expect(input).toHaveValue('654321');
    await expect(args.onComplete).toHaveBeenCalledTimes(1);
  },
};

/** Web: the live region is in the DOM, empty, before any error text arrives; the text then arrives in that SAME node, so it is announced. */
export const LiveRegionMounted: Story = {
  args: {error: false, errorText: 'The code is incorrect'},
  render: (args) => {
    const [failed, setFailed] = React.useState(false);
    return (
      <View>
        <OTPInput {...args} error={failed} value="123456" onChangeText={() => {}} />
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
      await waitFor(() => expect(region.textContent).toBe('The code is incorrect'));
      await expect(canvasElement.querySelector('[aria-live="polite"]')).toBe(region);
    });
  },
};

/** Text scale 2x (toolbar global): the cells are 56dp at least and grow with the digits instead of clipping them. */
export const TextScale2x: Story = {
  globals: {textScale: '2'},
  args: {value: '123456'},
  play: async ({canvasElement}) => {
    const digit = within(canvasElement).getByText('1');
    await expectGrowsWithText(digit.parentElement as HTMLElement, digit, 56);
  },
};

/** Text scale 2x, single-field variant: the one field is 56dp at least and grows with the digits instead of clipping them. */
export const SingleField2x: Story = {
  globals: {textScale: '2'},
  args: {variant: 'single', value: '123456'},
  play: async ({canvasElement}) => {
    const field = within(canvasElement).getByRole('textbox');
    await expectGrowsWithText(field, field, 56);
  },
};

/** iOS has no live regions, so an error that appears is spoken there, once, in both variants. */
export const ErrorSpokenOnIOS: Story = {
  tags: ['!autodocs'],
  render: () => {
    const [cells, setCells] = React.useState('');
    const [single, setSingle] = React.useState('');
    return (
      <View style={{gap: 16}}>
        <OTPInput length={4} label="Cells" value={cells} onChangeText={setCells} error={cells === '1'} errorText="Cells code is wrong" />
        <OTPInput length={4} variant="single" label="Single" value={single} onChangeText={setSingle} error={single === '1'} errorText="Single code is wrong" />
      </View>
    );
  },
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    await asIOS(async (said) => {
      await userEvent.type(canvas.getByRole('textbox', {name: /^Cells/}), '1');
      await waitFor(() => expect(said).toEqual(['Cells code is wrong']));
      await userEvent.type(canvas.getByRole('textbox', {name: /^Single/}), '1');
      await waitFor(() => expect(said).toEqual(['Cells code is wrong', 'Single code is wrong']));
    });
  },
};

/**
 * `secure` hides the code from assistive technology too, in both variants: the input is a password field, and no text, name
 * or live region holds the digits. It is still a numeric one-time code field for the keyboard and for SMS autofill.
 */
export const SecureIsNotSpoken: Story = {
  tags: ['!autodocs'],
  args: {onComplete: fn()},
  render: ({onComplete}) => {
    const [cells, setCells] = React.useState('');
    const [single, setSingle] = React.useState('');
    return (
      <View style={{gap: 16}}>
        <OTPInput secure label="Cells" value={cells} onChangeText={setCells} onComplete={onComplete} error={cells.length === 6} errorText="The code is incorrect" />
        <OTPInput secure variant="single" label="Single" value={single} onChangeText={setSingle} onComplete={onComplete} error={single.length === 6} errorText="The code is incorrect" />
      </View>
    );
  },
  play: async ({canvasElement, args, step}) => {
    const canvas = within(canvasElement);
    for (const name of ['Cells', 'Single']) {
      await step(name, async () => {
        const input = canvas.getByLabelText(new RegExp(`^${name}, 6 digits`));
        await userEvent.type(input, '482915');
        await expect(input).toHaveValue('482915');
        await expect(args.onComplete).toHaveBeenLastCalledWith('482915');
        await expect(input).toHaveAttribute('type', 'password');
        await expect(input).toHaveAttribute('inputmode', 'numeric');
        await expect(input).toHaveAttribute('autocomplete', 'one-time-code');
      });
    }
    /* The label says "6 digits", so look for the digits that are only in the code. */
    const spoken = [canvasElement.textContent, ...[...canvasElement.querySelectorAll('*')].flatMap((el) => [...el.attributes])
      .filter((a) => /^(aria-|title$|alt$|placeholder$)/.test(a.name)).map((a) => a.value)].join(' ');
    await expect(spoken).toContain('The code is incorrect');
    await expect(spoken).not.toMatch(/[482915]/);
  },
};

/** The Error story lets go of the error on the next keystroke, as an app does. */
export const ErrorClearsOnInput: Story = {
  ...Error,
  tags: ['!autodocs'],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await expect(c.getByText('The code is incorrect')).toBeInTheDocument();
    c.getByRole('textbox').focus();
    await userEvent.keyboard('{Backspace}');
    await waitFor(() => expect(c.queryByText('The code is incorrect')).toBeNull());
  },
};

/** Text scale 2x in a narrow column: an even code wraps into two lines of three and nothing scrolls sideways (#197). */
export const TextScale2xNarrow: Story = {
  tags: ['!autodocs'],
  globals: {textScale: '2'},
  args: {value: '123456'},
  decorators: [(Story) => <View testID="column" style={{width: 260}}><Story /></View>],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const column = c.getByTestId('column');
    const tops = [...'123456'].map((d) => Math.round(c.getByText(d).getBoundingClientRect().top));
    await expect(new Set(tops.slice(0, 3)).size).toBe(1);
    await expect(new Set(tops.slice(3)).size).toBe(1);
    await expect(tops[3]!).toBeGreaterThan(tops[0]!);
    await expect(column.scrollWidth).toBeLessThanOrEqual(column.clientWidth);
  },
};
