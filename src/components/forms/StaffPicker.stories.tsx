import React from 'react';
import {expectDisabledTones} from '../../testing/expectDisabledTones';
import {withToneProbes, toneOf} from '../../testing/ToneProbes';
import type {Meta, StoryObj} from '@storybook/react-native-web-vite';
import {expect, fn, userEvent, waitFor, within} from 'storybook/test';
import {expectStateLayers} from '../../testing/expectStateLayer';
import {Button} from '../buttons/Button';
import {View} from '../../rn';
import {StaffPicker} from './StaffPicker';

const staff = [
  {id: 'ana', name: 'Ana Souza', role: 'Stylist'},
  {id: 'bruno', name: 'Bruno Lima', role: 'Barber'},
  {id: 'carla', name: 'Carla Dias', role: 'Colorist', unavailable: 'On leave'},
  {id: 'diego', name: 'Diego Reis', role: 'Stylist'},
];

const meta = {
  title: 'Forms/StaffPicker',
  tags: ['autodocs'],
  component: StaffPicker,
  args: {staff, selected: null, anyLabel: 'Anyone', allowAny: true},
  argTypes: {
    selected: {control: 'select', options: [null, ...staff.map((s) => s.id)]},
    lastStaffId: {control: 'select', options: [undefined, ...staff.map((s) => s.id)]},
    allowAny: {control: 'boolean'},
    anyLabel: {control: 'text'},
    labels: {control: 'object'},
    onSelect: {action: 'select'},
  },
  render: (args) => {
    const [sel, setSel] = React.useState<string | null>(args.selected ?? null);
    React.useEffect(() => setSel(args.selected ?? null), [args.selected]);
    return <StaffPicker {...args} selected={sel} onSelect={setSel} />;
  },
} satisfies Meta<typeof StaffPicker>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Selected: Story = {args: {selected: 'bruno'}};
/** An unavailable professional follows the M3 disabled tones with no root opacity (#210): avatar, name and
 *  reason are on-surface content at 38%, each faded once. */
export const Unavailable: Story = {
  decorators: [withToneProbes],
  play: async ({canvasElement}) => {
    const carla = await within(canvasElement).findByRole('radio', {name: /Carla/});
    const {content} = await expectDisabledTones(carla, {content: 3});
    const on = toneOf(canvasElement, 'onSurface');
    for (const n of content.slice(1)) await expect(getComputedStyle(n).color).toBe(on);
  },
};
export const WithLastStaff: Story = {args: {lastStaffId: 'ana'}};
export const CustomLabels: Story = {args: {anyLabel: 'First available', labels: {firstFree: 'First free', yourLast: 'Your last'}, lastStaffId: 'diego'}};

/** Roving focus: one tab stop for the group, arrows move between radios, Space selects. */
export const RovingFocusInteraction: Story = {
  play: async ({canvasElement, step}) => {
    const canvas = within(canvasElement);
    const radios = await canvas.findAllByRole('radio');
    await step('only one radio is a tab stop', async () => {
      await expect(radios.filter((r) => r.getAttribute('tabindex') === '0')).toHaveLength(1);
    });
    await step('Tab enters the group on the first radio', async () => {
      await userEvent.tab();
      await expect(radios[0]).toHaveFocus();
    });
    await step('ArrowRight moves focus to the next radio', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await expect(radios[1]).toHaveFocus();
    });
    await step('ArrowLeft moves back', async () => {
      await userEvent.keyboard('{ArrowLeft}');
      await expect(radios[0]).toHaveFocus();
    });
    await step('Space selects the focused radio', async () => {
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard(' ');
      await expect(radios[1]).toHaveAttribute('aria-checked', 'true');
      await expect(radios[0]).toHaveAttribute('aria-checked', 'false');
    });
  },
};

const stopsIn = (radios: HTMLElement[]) => radios.filter((r) => r.getAttribute('tabindex') === '0');
/** When the choice changes while focus is elsewhere, Tab comes back to the new choice, not to the person last focused. */
export const TabReturnsToTheChoice: Story = {
  render: (args) => {
    const [sel, setSel] = React.useState<string | null>(args.selected ?? null);
    React.useEffect(() => setSel(args.selected ?? null), [args.selected]);
    return <View style={{gap: 16}}><StaffPicker {...args} selected={sel} onSelect={setSel} /><Button onPress={() => setSel('diego')}>Pick Diego</Button></View>;
  },
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    await userEvent.tab();
    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[1]).toHaveFocus();
    await userEvent.click(canvas.getByRole('button', {name: 'Pick Diego'}));
    await waitFor(() => expect(radios[4]).toHaveAttribute('aria-checked', 'true'));
    await expect(stopsIn(radios)).toEqual([radios[4]]);
  },
};
/** Focus landing on an unavailable professional does not take the group's tab stop away. */
export const UnavailableFocus: Story = {
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    radios[3]!.focus();
    /* Let the focus handler's state update render before reading the tab stops. */
    await new Promise((r) => setTimeout(r, 50));
    await expect(stopsIn(radios)).toEqual([radios[0]]);
  },
};
/** A chosen professional who became unavailable cannot be the tab stop: Tab enters on the first choice instead. */
export const UnavailableChoice: Story = {
  args: {selected: 'carla'},
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    await expect(stopsIn(radios)).toEqual([radios[0]]);
  },
};
/** Web: each person shows the shared hover, focus and pressed layer. */
export const StateLayers: Story = {
  play: async ({canvas}) => expectStateLayers(canvas.getByRole('radio', {name: /Bruno/}), {radius: 12, programmaticFocus: true}),
};

/** The row leaves room above and below for the focus ring, so it is drawn outside the item and replaces the browser outline. */
export const FocusRingOutside: Story = {
  play: async ({canvas}) => {
    const item = canvas.getByRole('radio', {name: /Bruno/});
    await userEvent.keyboard('{Shift}');
    item.focus();
    await waitFor(() => expect(item.querySelector('[data-focus-ring]')).toHaveAttribute('data-focus-ring', 'outer-visible'));
  },
};

const away = (id: string) => staff.map((p) => (p.id === id ? {...p, unavailable: 'On leave'} : p));
/** `allowAny={false}`: only the staff, for flows where a person has to be picked first. Nothing is checked until one is,
 *  the tab stop is the first available person, and arrows, Home and End skip whoever is off. */
export const StaffOnly: Story = {
  args: {allowAny: false, staff: away('ana'), onSelect: fn()},
  render: (args) => {
    const [sel, setSel] = React.useState<string | null>(args.selected ?? null);
    React.useEffect(() => setSel(args.selected ?? null), [args.selected]);
    return <StaffPicker {...args} selected={sel} onSelect={(id) => { setSel(id); args.onSelect?.(id); }} />;
  },
  play: async ({canvas, args}) => {
    const radios = canvas.getAllByRole('radio');
    await expect(radios).toHaveLength(staff.length);
    await expect(canvas.queryByRole('radio', {name: /Anyone/})).toBeNull();
    await expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(0);
    await expect(stopsIn(radios)).toEqual([radios[1]]);
    await expect(args.onSelect).not.toHaveBeenCalled();
    await userEvent.tab();
    await expect(radios[1]).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[3]).toHaveFocus();
    await expect(args.onSelect).toHaveBeenLastCalledWith('diego');
    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[1]).toHaveFocus();
    await userEvent.keyboard('{End}');
    await expect(radios[3]).toHaveFocus();
    await userEvent.keyboard('{Home}');
    await expect(radios[1]).toHaveFocus();
    await expect(radios[1]).toHaveAttribute('aria-checked', 'true');
    await expect(args.onSelect).not.toHaveBeenCalledWith(null);
  },
};
/** Without "Anyone", the tab stop is the selected person. */
export const StaffOnlySelected: Story = {
  args: {allowAny: false, selected: 'diego'},
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    await expect(radios[3]).toHaveAttribute('aria-checked', 'true');
    await expect(stopsIn(radios)).toEqual([radios[3]]);
  },
};
/** A chosen person who is off cannot be the tab stop: it goes to the first available one. */
export const StaffOnlyUnavailableChoice: Story = {
  args: {allowAny: false, staff: away('ana'), selected: 'carla'},
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    await expect(stopsIn(radios)).toEqual([radios[1]]);
  },
};
/** Everyone is off and there is no "Anyone": nothing is checked and no radio is a tab stop, so tell the user why nearby.
 *  The row fits here, so it is not a tab stop either. */
export const StaffOnlyAllUnavailable: Story = {
  args: {allowAny: false, staff: staff.slice(0, 3).map((p) => ({...p, unavailable: 'Off today'}))},
  play: async ({canvas}) => {
    const radios = canvas.getAllByRole('radio');
    await expect(radios).toHaveLength(3);
    await expect(stopsIn(radios)).toEqual([]);
    await expect(canvas.getByRole('radiogroup')).not.toHaveAttribute('tabindex');
    for (const r of radios) await expect(r).toHaveAttribute('aria-checked', 'false');
  },
};
/** Everyone is off in a row too narrow for them: no radio can take focus, so the row itself does, and can be scrolled. */
export const StaffOnlyAllUnavailableScrolls: Story = {
  args: {allowAny: false, staff: staff.concat(staff.map((p) => ({...p, id: p.id + '-2'}))).map((p) => ({...p, unavailable: 'Off today'}))},
  decorators: [(S) => <View style={{width: 240}}><S /></View>],
  play: async ({canvas}) => {
    const group = canvas.getByRole('radiogroup');
    await expect(group.scrollWidth - group.clientWidth).toBeGreaterThan(15);
    await waitFor(() => expect(group).toHaveAttribute('tabindex', '0'));
    await expect(group).toHaveAccessibleName('Professionals');
    await userEvent.tab();
    await expect(group).toHaveFocus();
    await expect(getComputedStyle(group).outlineStyle).not.toBe('none');
  },
};
/** A row that overflows but has someone to pick keeps its single tab stop, on a radio. */
export const StaffOnlyScrollsWithAChoice: Story = {
  args: {allowAny: false, staff: away('ana')},
  decorators: [(S) => <View style={{width: 240}}><S /></View>],
  play: async ({canvas}) => {
    const group = canvas.getByRole('radiogroup');
    await expect(group.scrollWidth - group.clientWidth).toBeGreaterThan(15);
    await userEvent.tab();
    await expect(canvas.getAllByRole('radio')[1]).toHaveFocus();
    await expect(group).not.toHaveAttribute('tabindex');
    await expect(group).toHaveAccessibleName('Professionals');
  },
};
/** The chosen person has left the list: nothing is checked and the tab stop is the first available person. */
export const StaffOnlyRemovedChoice: Story = {
  args: {allowAny: false, staff: away('ana'), selected: 'gone', onSelect: fn()},
  play: async ({canvas, args}) => {
    const radios = canvas.getAllByRole('radio');
    await expect(radios.filter((r) => r.getAttribute('aria-checked') === 'true')).toHaveLength(0);
    await expect(stopsIn(radios)).toEqual([radios[1]]);
    await expect(args.onSelect).not.toHaveBeenCalled();
  },
};

/** The radio group is named whether or not the row takes focus. */
export const GroupName: Story = {
  tags: ['!autodocs'],
  play: async ({canvas}) => {
    await expect(canvas.getByRole('radiogroup', {name: 'Professionals'})).not.toHaveAttribute('tabindex');
  },
};

/* Lets a play test mark someone off without clicking anything, which would move the focus by itself. */
let takeOff: (id: string) => void;
/** A focused professional who goes off hands the tab stop on, and the arrows still leave them. */
export const FocusedPersonGoesOff: Story = {
  tags: ['!autodocs'],
  parameters: {controls: {disable: true}},
  args: {onSelect: fn()},
  render: (args) => {
    const [off, setOff] = React.useState<string>();
    takeOff = setOff;
    return <StaffPicker {...args} staff={staff.map((p) => (p.id === off ? {...p, unavailable: 'Just left'} : p))} />;
  },
  play: async ({args, canvas}) => {
    const radios = canvas.getAllByRole('radio');
    radios[2]!.focus();
    takeOff('bruno');
    await waitFor(() => expect(radios[2]).toHaveAttribute('aria-disabled', 'true'));
    await expect(stopsIn(radios)).toEqual([radios[0]]);
    await userEvent.keyboard(' ');
    await expect(args.onSelect).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowRight}');
    await expect(radios[4]).toHaveFocus();
    await expect(args.onSelect).toHaveBeenLastCalledWith('diego');
  },
};
