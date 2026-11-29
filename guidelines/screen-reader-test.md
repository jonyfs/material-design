# Screen reader test script

Every accessibility defect I found in this library came out of **reading code**. None of it was
heard. That matters because the two categories of failure do not overlap: reading code catches a
missing label and a wrong role; listening catches focus order, duplicate announcements, and what is
in practice impossible to operate. This script covers the second.

Each block has its **expected result** written out. Where what you hear diverges, note the exact text
that was announced — that is what lets me fix it.

The expected strings below match the English labels the kits now ship. If you hear a label that is
not in English anywhere, that is a defect in its own right: report it.

---

## Setup

**iOS · VoiceOver** — Settings › Accessibility › VoiceOver. Shortcut: triple-click the side button.
Navigation: swipe right/left (next/previous), double tap (activate), two-finger swipe up (read all
from the top).

**Android · TalkBack** — Settings › Accessibility › TalkBack. Navigation: swipe right/left, double
tap (activate), two-finger swipe down (read from the top).

Open `ui_kits/native-catalog/` — it is the native surface and covers 18 component families.

---

## 1. Icons must not be announced

This is the change I made without being able to verify it, and the one most likely to be wrong
somewhere.

An icon's glyph **is text** — that is how an icon font works. Without `aria-hidden` that text is
pulled up into the parent's accessible name. I made icons hidden by default; `accessibilityLabel`
opts into the labelled-image case.

**Do:** navigate the component list on the home screen, item by item.

**Expect:** "Buttons", "Text fields", "Chips" — the label, nothing more.

**Report as a failure:** any announcement like "folder Buttons", "checklist Text fields", or a stray
word before the label. That means an icon escaped the hidden default. **Note which row.**

---

## 2. Icon-only controls must have a name

**Do:** navigate to the top bar of any demo screen and move through the icon buttons.

**Expect:** "Back, button". "More options, button". Each with a name and a role.

**Failure:** "button" with no name, or silence. An `IconButton` without `accessibilityLabel` is
invisible to a screen reader — I made the prop required in the type, but TypeScript does not run at
runtime.

---

## 3. Text fields — does the label reach the input?

RN has no label-association mechanism. A sibling `<Text>` never becomes the input's name; it has to
be passed as `accessibilityLabel` on the `TextInput` itself. I fixed that on both fields.

**Do:** go to Text fields. Navigate to each field. Double tap to focus and type.

**Expect:** "Full name, text field". As you type, the text is echoed.

**Failure:** "text field" with no name — the label stayed visual and never reached the input. Or the
label is announced **twice** (once as loose text, once as the field's name), which is the inverse
defect.

---

## 4. Switches and checkboxes — state and change

**Do:** Switch, Checkbox and Radio. On each one: navigate to it, listen, double tap, listen again.

**Expect:** "Notifications, on, switch" → double tap → "off". The **state** comes with it, and the
change is announced without you navigating away and back.

**Failure:** state missing ("Notifications, switch" and nothing else); or the state does not change
in the announcement after the tap; or the state is announced but the label is not.

---

## 5. Bottom navigation — active destination

**Do:** navigate the bottom bar, passing through every destination.

**Expect:** "Components, tab, selected" on the active one; "Themes, tab" on the others.

**Failure:** no item marked as selected, or more than one. The active pill is visual; if the state is
not announced, a screen reader user does not know where they are.

---

## 6. Dialog — focus and escape

This is the most likely to fail, because modal focus is what RN does least like the web.

**Do:** Dialog › open the dialog.

**Expect:** focus **enters** the dialog on open. Navigating does not leave it for the content behind.
Closing returns focus to the button that opened it.

**Report as a failure, and it is serious:** focus stays on the content behind; or you can navigate to
elements behind the scrim; or on close the focus goes to the top of the screen instead of back to the
trigger.

---

## 7. Focus order

**Do:** on a dense screen (Text fields or Chips), navigate top to bottom without skipping.

**Expect:** the order follows the visual reading order — top to bottom, left to right.

**Failure:** a control turns up out of order. That usually points at an absolutely-positioned element
(the FAB is the prime suspect).

---

## 8. Progress and loading

**Do:** Progress indicators.

**Expect:** determinate progress announces the value ("60 percent"). Indeterminate announces that
something is happening, **once** — not repeatedly.

**Failure:** an announcement looping on every animation frame. That makes the screen unusable and is
a real failure mode of `accessibilityLiveRegion` applied badly.

---

## 9. System font scale

Not a screen reader, but the same family of problem and it takes a minute.

**Do:** set the system font to its largest size (iOS: Settings › Display › Text Size; Android:
Settings › Display › Font size). Come back to the kit.

**Expect:** the text grows. Nothing is cut off.

**Failure:** a label truncated with "…" in a button, or text escaping its container. This area has
moved since the script was first written: `numberOfLines={1}` was on six fixed-height controls to
stop a label wrapping and blowing out the layout, and the consequence was that it elided at large
font sizes. Seven of those clamps have since been removed — `NavigationBar`, `ShortNavigationBar`,
`SegmentedButton`, `Button`, `Chip`, `Fab` and `Tooltip` — because their label boxes are content-sized
and the ellipsis could only ever fire spuriously. Clamps that remain are on labels whose box **can**
genuinely compress (chart axis labels with an explicit `width`, list headlines inside `flex: 1`, the
`TopAppBar` title sharing a row with leading and trailing actions), and there truncating is the
intent. So: truncation on a chart label is expected, truncation on a chip or a nav item is a defect.
Tell me where it hurts most.

---

## How to report back

For each failure, three things are enough:

1. **Where** — screen and component.
2. **What was announced** — the exact text, in quotes.
3. **What you expected** — if different from what is written above.

An example of the most useful format:

> Text fields, the "Studio" field. Announced "text field, Atelier Nord". Expected the label "Studio"
> before the value.

You do not have to do it all at once. Blocks 1, 3 and 6 pay off most — they hold the changes I made
without being able to listen.
