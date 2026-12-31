import React from 'react';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {AppFrame, appArgs, appArgTypes, appParameters, type Device} from '../_shared';
import {LedgerlineApp} from './App';
import {Login} from './screens/Login';
import {CtlContext, createCtl, sim, SEED} from './store';
import {expect, userEvent, waitFor, within} from 'storybook/test';
import {ThemeProvider} from '../../theme/ThemeProvider';
import {palette} from '../../theme/tokens';
import {RoleSwatchPicker} from './ui';
import {Animated, Text} from '../../rn';
import {holdExit} from '../../testing/holdExit';
import {useTheme} from '../../theme/ThemeContext';

const meta = {
  title: 'Apps/Ledgerline ERP',
  tags: ['autodocs'],
  parameters: {...appParameters, docs: {...appParameters.docs, description: {component: 'A complete fictional ERP for a wholesale distributor (Harbor & Pine Supply Co.): sign in, workspace picker, then Home, Finance, Operations, People and Admin with a live, seeded simulation. Demo access is shown on the sign-in screen. Demo data, not real accounting or financial advice.'}}},
  argTypes: appArgTypes,
  args: appArgs,
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp /></AppFrame>,
} satisfies Meta<{device: Device}>;
export default meta;

type Story = StoryObj<typeof meta>;
export const Default: Story = {};
export const Phone: Story = {args: {device: 'phone'}};
export const Tablet: Story = {args: {device: 'tablet'}};
export const Desktop: Story = {args: {device: 'desktop'}};

/** The sign-in flow on its own: password rules, lockout after three tries, two-step code, password reset and workspace picker. */
export const SignIn: Story = {
  args: {device: 'phone'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><CtlContext.Provider value={createCtl()}><Login /></CtlContext.Provider></AppFrame>,
};

/** The app with the sign-in skipped and Live on, for quick reviews. */
export const Live: Story = {
  args: {device: 'auto'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', live: true, workspace: 'Harbor & Pine Supply Co.', tourDone: true}} /></AppFrame>,
};

/** The operations wall-board: futurist components over the live numbers. */
export const ControlRoom: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', live: true, tourDone: true, tabs: {home: 'room'}}} /></AppFrame>,
};

/* Every swatch dot of a colour picker paints a real colour (role names such as 'primary' are not CSS colours and
   drew transparent dots), and the stored choice shows as checked. */
async function expectPaintedSwatches(canvasElement: HTMLElement, group: string) {
  const c = within(canvasElement);
  const picker = await c.findByRole('radiogroup', {name: group}, {timeout: 5000});
  const radios = within(picker).getAllByRole('radio');
  await expect(radios.length).toBeGreaterThan(1);
  for (const r of radios) {
    const dot = r.querySelector('[data-md-touch-target]')?.nextElementSibling as HTMLElement;
    await expect(getComputedStyle(dot).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  }
  await expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(1);
}

/** Admin, Settings: the brand colour swatches paint the theme's colours and the saved one is checked. */
export const BrandColourSwatches: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', workspace: 'Harbor & Pine Supply Co.', tourDone: true, tabs: {admin: 'settings'}}} /></AppFrame>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Admin'))[0]!);
    await expectPaintedSwatches(canvasElement, 'Accent for printed documents');
    // Picking another swatch moves the check to it.
    const picker = c.getByRole('radiogroup', {name: 'Accent for printed documents'});
    await userEvent.click(within(picker).getByRole('radio', {name: 'Rose'}));
    await waitFor(() => expect(within(picker).getByRole('radio', {name: 'Rose'})).toHaveAttribute('aria-checked', 'true'));
  },
};

/** Admin, Settings on a phone: every navigation landmark has its own name, the preview's bar included. */
export const SettingsLandmarks: Story = {
  args: {device: 'phone'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', workspace: 'Harbor & Pine Supply Co.', tourDone: true, tabs: {admin: 'settings'}}} /></AppFrame>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Admin'))[0]!);
    await c.findByText('Navigation preview', {}, {timeout: 5000});
    const names = c.getAllByRole('navigation').map((n) => n.getAttribute('aria-label') ?? '');
    await expect(names.length).toBeGreaterThan(1);
    await expect(new Set(names).size).toBe(names.length);
    await expect(names).not.toContain('');
  },
};

/** Operations, product detail: the shelf label swatches paint the theme's colours and the chosen one is checked. */
export const ShelfLabelSwatches: Story = {
  args: {device: 'desktop'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', workspace: 'Harbor & Pine Supply Co.', tourDone: true}} /></AppFrame>,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Operations'))[0]!);
    const sku = sim.createState(SEED).products[0]!.sku;
    await userEvent.click((await c.findAllByText(sku, {}, {timeout: 5000}))[0]!);
    await expectPaintedSwatches(canvasElement, 'Shelf label colour');
  },
};

/** Operations, product detail: a stock change of one reads "1 unit" in the stepper too. */
export const AdjustStockByOne: Story = {
  args: {device: 'desktop'},
  render: ShelfLabelSwatches.render,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Operations'))[0]!);
    const sku = sim.createState(SEED).products[0]!.sku;
    await userEvent.click((await c.findAllByText(sku, {}, {timeout: 5000}))[0]!);
    await userEvent.click(await c.findByRole('button', {name: 'Adjust stock'}));
    const stepper = within(await within(document.body).findByRole('group', {name: 'Change in units'}));
    const change = stepper.getByRole('spinbutton');
    await expect(stepper.getByText('units')).toBeInTheDocument();
    await userEvent.clear(change);
    await userEvent.type(change, '1{Enter}');
    await expect(change).toHaveValue('1');
    await expect(stepper.getByText('unit')).toBeInTheDocument();
  },
};

/* A theme where two roles resolve to one colour (here tertiary is primary; the monochrome and fidelity variants do
   this at some contrast levels). The picker must still have exactly one checked swatch, and the stored role must not
   jump to the other role of the same colour. */
const sameColourScheme = {
  light: {...palette.light, tertiary: palette.light.primary},
  dark: {...palette.dark, tertiary: palette.dark.primary},
};
function StoredRole({role}: {role: string}) {
  const {colors} = useTheme();
  return <Text testID="stored-role" style={{color: colors.onSurface}}>{role}</Text>;
}
function RolePickerHarness() {
  const [role, setRole] = React.useState<string>('tertiary');
  return (
    <ThemeProvider scheme={sameColourScheme} mode="light">
      <RoleSwatchPicker label="Accent" value={role} onChange={setRole} roles={[{role: 'primary', name: 'Blue'}, {role: 'secondary', name: 'Grey'}, {role: 'tertiary', name: 'Rose'}]} />
      <StoredRole role={role} />
    </ThemeProvider>
  );
}

/** Two roles of one colour: one swatch is checked, and picking it keeps the stored role. */
export const RoleSwatchesSharedColour: Story = {
  args: {device: 'desktop'},
  render: () => <RolePickerHarness />,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    const picker = await c.findByRole('radiogroup', {name: 'Accent'});
    const checked = () => within(picker).getAllByRole('radio').filter((r) => r.getAttribute('aria-checked') === 'true');
    await expect(checked()).toHaveLength(1);
    await userEvent.click(checked()[0]!);
    await expect(c.getByTestId('stored-role')).toHaveTextContent('tertiary');
    await userEvent.click(within(picker).getByRole('radio', {name: 'Grey'}));
    await waitFor(() => expect(c.getByTestId('stored-role')).toHaveTextContent('secondary'));
    await expect(checked()).toHaveLength(1);
  },
};

/** The account menu stays mounted, so it can fade out, and Escape gives focus back to its button. */
export const AccountMenu: Story = {
  ...Live,
  args: {device: 'desktop'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Account menu'});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    const menu = await canvas.findByRole('menu', {name: 'Account'});
    const hold = holdExit(Animated);
    try {
      await userEvent.keyboard('{Escape}');
      await waitFor(() => expect(hold.exits.length).toBeGreaterThan(0));
      await expect(menu.isConnected).toBe(true);
      hold.release();
      await waitFor(() => expect(menu.isConnected).toBe(false));
    } finally {
      hold.restore();
    }
    await expect(trigger).toHaveFocus();
  },
};

/** The app's own menus navigate through the screen on show. A detail that has left must not take that navigation with it. */
export const NavigatesAgainAfterBack: Story = {
  args: {device: 'phone'},
  render: (args: {device: Device}) => <AppFrame device={args.device}><LedgerlineApp start={{phase: 'app', workspace: 'Harbor & Pine Supply Co.', tourDone: false}} /></AppFrame>,
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    for (let i = 0; i < 2; i++) {
      await userEvent.click(await canvas.findByRole('button', {name: 'Take the tour'}));
      await userEvent.click((await canvas.findAllByRole('button', {name: 'Back'}))[0]!); // the top bar's; the tour has its own
      await waitFor(() => expect(canvas.getByRole('button', {name: 'Take the tour'})).toBeVisible());
      await waitFor(() => expect(canvas.queryByRole('region', {name: 'Help and tour', hidden: true})).toBeNull());
    }
  },
};

/** "Reset demo data" opens its dialog from the account menu; Escape there gives focus back to the account button. */
export const AccountMenuDialogReturnsFocus: Story = {
  ...Live,
  args: {device: 'desktop'},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    const trigger = await canvas.findByRole('button', {name: 'Account menu'});
    trigger.focus();
    await userEvent.keyboard('{Enter}');
    (await canvas.findByRole('menuitem', {name: 'Reset demo data'})).focus();
    await userEvent.keyboard('{Enter}');
    const dialog = await canvas.findByRole('dialog', {name: 'Reset demo data?'});
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(dialog.isConnected).toBe(false));
    await expect(trigger).toHaveFocus();
  },
};

/** "Preferences" pushes a screen from the account menu; going back gives focus to the account button, not to the page. */
const menuPushReturnsFocus = (device: Device, back: string): Story => ({
  ...Live,
  args: {device},
  play: async ({canvasElement}) => {
    const canvas = within(canvasElement);
    (await canvas.findByRole('button', {name: 'Account menu'})).focus();
    await userEvent.keyboard('{Enter}');
    (await canvas.findByRole('menuitem', {name: 'Preferences'})).focus();
    await userEvent.keyboard('{Enter}');
    const close = await canvas.findByRole('button', {name: back});
    await waitFor(() => expect(canvas.queryByRole('menu', {hidden: true})).toBeNull());
    await userEvent.click(close);
    await waitFor(() => expect(canvas.queryByRole('button', {name: back})).toBeNull());
    await waitFor(() => expect(canvas.getByRole('button', {name: 'Account menu'})).toHaveFocus());
  },
});
/** Compact: the detail covers the section, whose app-bar actions are hidden meanwhile. */
export const MenuPushReturnsFocusPhone = menuPushReturnsFocus('phone', 'Back');
/** Expanded: the detail opens in the pane, beside the section. */
export const MenuPushReturnsFocusPane = menuPushReturnsFocus('desktop', 'Close detail');

/** A partly typed statement date is no date: the text asks for one instead of keeping the old day. */
export const PartialStatementDate: Story = {
  ...BrandColourSwatches,
  tags: ['!autodocs'],
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Admin'))[0]!);
    const toggle = await c.findAllByRole('button', {name: 'Switch to keyboard entry'}, {timeout: 5000});
    await userEvent.click(toggle[0]!);
    await userEvent.type(c.getByRole('textbox', {name: 'Date'}), '{Backspace}{Backspace}');
    await expect(await c.findByText('Pick a statement date.')).toBeInTheDocument();
    await expect(c.queryByText(/^Statements are cut on/)).toBeNull();
  },
};

/** The same for the expected delivery date of a purchase order. */
export const PartialDeliveryDate: Story = {
  tags: ['!autodocs'],
  args: {device: 'desktop'},
  render: ShelfLabelSwatches.render,
  play: async ({canvasElement}) => {
    const c = within(canvasElement);
    await userEvent.click((await c.findAllByText('Operations'))[0]!);
    await userEvent.click((await c.findAllByText('Purchasing'))[0]!);
    await userEvent.click(await c.findByRole('button', {name: 'Send order'}, {timeout: 5000}));
    await userEvent.click((await c.findAllByText(/^PO-?\d+ /, {}, {timeout: 5000}))[0]!);
    await userEvent.click(await c.findByRole('button', {name: 'Switch to keyboard entry'}));
    await userEvent.type(c.getByRole('textbox', {name: 'Date'}), '{Backspace}{Backspace}');
    await expect(await c.findByText('Pick a delivery date.')).toBeInTheDocument();
    await expect(c.queryByText(/^Expected on/)).toBeNull();
  },
};
