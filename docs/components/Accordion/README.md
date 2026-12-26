# Accordion

```tsx
<Accordion
  items={[
    {key: 'cancel', title: 'Can I cancel a booking?', content: 'Up to 2 hours before, from Appointments.'},
    {key: 'pay', title: 'How do I pay?', content: 'In the shop, or by card when you book.'},
  ]}
/>
```

For independent sections where the user wants **one** of them — FAQs, settings groups, details under a
summary. If they'll read every section, an accordion only adds taps; use a plain page.

`multiple` lets several stay open. Leave it off for FAQs (each answer is read alone) and turn it on for
settings, where comparing two groups is the point.

`separated` draws each item as its own rounded surface; `divided` (default) is a flat list with
dividers. Use `separated` on a plain background and `divided` inside a card that already has edges.

String `content` is styled for you. Pass a node for anything richer.

A panel the user opens fades in with a short downward movement. Panels open at mount, or opened through `open`
without a press, appear at once. A press is remembered for one second, so a controlled parent may open the panel
late, for example inside a transition or after a quick load; one it opens after that appears at once too. Reduced
motion keeps only the fade. The height is not animated.
