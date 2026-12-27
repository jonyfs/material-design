const NS = window.MaterialDesign_910b13;
const {
  Text,
  ThemeProvider, Icon, Card, Divider, Badge, Button, IconButton, Fab,
  TextField, Switch, Checkbox, Radio, Slider, Select,
  Tabs, Menu, NavigationBar, SegmentedButton,
  List, ListItem, Chip, ChipSet, Dialog, LinearProgress, CircularProgress,
  SearchBar, ToggleButton, SegmentedList, Carousel, MaterialShape, ShapeMorph,
  LoadingIndicator, LinearWavyProgress, CircularWavyProgress, ButtonGroup, SplitButton,
  DatePicker, TimePicker, ExpressiveTextField, FabMenu, Toolbar,
} = NS;
const useTheme = () => React.useContext(NS.ThemeContext) || {};

/* The catalogue's own inventory, grouped the way the source repo groups it. Each entry names the
   component family and the demo that stands for it — one demo per family, not a storybook. */
const GROUPS = [
  {
    key: 'actions', title: 'Actions', icon: 'touch_app',
    items: [
      {key: 'button', label: 'Button', supporting: 'Five variants, five sizes'},
      {key: 'fab', label: 'FAB', supporting: 'Small, medium, large, extended'},
      {key: 'iconbutton', label: 'Icon button', supporting: 'Standard, filled, tonal, outlined'},
      {key: 'togglebutton', label: 'Toggle button', supporting: 'Shape carries the selected state'},
    ],
  },
  {
    key: 'input', title: 'Input', icon: 'edit',
    items: [
      {key: 'textfield', label: 'Text field', supporting: 'Filled and outlined'},
      {key: 'expressivefield', label: 'Expressive field', supporting: 'Rounded, tonal, three label positions'},
      {key: 'selection', label: 'Selection', supporting: 'Checkbox, radio, switch'},
      {key: 'slider', label: 'Slider', supporting: 'Continuous and stepped'},
      {key: 'pickers', label: 'Pickers', supporting: 'Date and time'},
    ],
  },
  {
    key: 'communication', title: 'Communication', icon: 'campaign',
    items: [
      {key: 'progress', label: 'Progress', supporting: 'Linear, circular, wavy'},
      {key: 'loading', label: 'Loading indicator', supporting: 'Morphs through the shape library'},
      {key: 'badge', label: 'Badge', supporting: 'Dot and count'},
      {key: 'dialog', label: 'Dialog', supporting: 'Basic and full-screen'},
    ],
  },
  {
    key: 'containment', title: 'Containment', icon: 'inbox',
    items: [
      {key: 'card', label: 'Card', supporting: 'Elevated, filled, outlined'},
      {key: 'list', label: 'List', supporting: 'One and two line'},
      {key: 'segmentedlist', label: 'Segmented list', supporting: 'Rows as separate cards'},
      {key: 'carousel', label: 'Carousel', supporting: 'Multi-browse, hero, uncontained'},
      {key: 'chip', label: 'Chip', supporting: 'Assist, filter, input, suggestion'},
    ],
  },
  {
    key: 'round2', title: 'Layout and navigation', icon: 'dashboard',
    items: [
      {key: 'flexibleappbar', label: 'Flexible top app bar', supporting: 'Medium and large, collapses on scroll'},
      {key: 'appbarsearch', label: 'App bar with search', supporting: 'Contained pill and full-screen view'},
      {key: 'togglefab', label: 'Toggle FAB', supporting: 'Morphs between add and close'},
      {key: 'verticalslider', label: 'Vertical slider', supporting: 'Bottom is the minimum'},
      {key: 'groupedmenu', label: 'Grouped menu', supporting: 'Single and multiple choice groups'},
      {key: 'verticaltoolbar', label: 'Vertical floating toolbar', supporting: 'Upright pill of actions'},
      {key: 'draghandle', label: 'Vertical drag handle', supporting: 'Resizes side-by-side panes'},
      {key: 'navsuite', label: 'Navigation suite', supporting: 'Bar, rail or drawer by window size'},
      {key: 'nowbar', label: 'Now bar', supporting: 'What is in progress, above the navigation'},
    ],
  },
  {
    key: 'round3', title: 'States and helpers', icon: 'widgets',
    items: [
      {key: 'snackbarhost', label: 'Snackbar host', supporting: 'One at a time with a queue'},
      {key: 'loadingstate', label: 'Loading and error state', supporting: 'Skeleton, slow banner and retry'},
      {key: 'copyabletext', label: 'Copyable text', supporting: 'Identifier with a copy action'},
      {key: 'highlightcard', label: 'Highlight card', supporting: 'The one thing that matters now'},
      {key: 'listdetail', label: 'List-detail layout', supporting: 'List and detail panes by width'},
      {key: 'fittedtext', label: 'Fitted text', supporting: 'Steps down the type scale'},
      {key: 'spokentext', label: 'Spoken text', supporting: 'Shown differs from announced'},
      {key: 'statuspill', label: 'Status pill', supporting: 'Tone and optional icon'},
      {key: 'daytape', label: 'Day tape', supporting: 'One working day to scale'},
      {key: 'type', label: 'Type', supporting: 'Text in a typescale and color role'},
    ],
  },
  {
    key: 'shape', title: 'Shape', icon: 'category',
    items: [
      {key: 'shapes', label: 'Shape library', supporting: '35 shapes, real morphing'},
    ],
  },
];

const ALL_ITEMS = GROUPS.flatMap((g) => g.items.map((i) => ({...i, group: g.title})));

/* ---------------------------------------------------------------- demos */

function Row({children, wrap = true}) {
  return (
    <div style={{display: 'flex', flexWrap: wrap ? 'wrap' : 'nowrap', alignItems: 'center', gap: 10}}>
      {children}
    </div>
  );
}

function Demo({id}) {
  const {colors} = useTheme();
  const [text, setText] = React.useState('Aline Koffi');
  const [on, setOn] = React.useState(true);
  const [checked, setChecked] = React.useState(true);
  const [pick, setPick] = React.useState('a');
  const [level, setLevel] = React.useState(60);
  const [filter, setFilter] = React.useState(true);
  const [dialog, setDialog] = React.useState(false);
  const [toggle, setToggle] = React.useState(true);
  const [row, setRow] = React.useState(0);

  switch (id) {
    case 'button':
      return (
        <>
          <Row>
            <Button variant="text">Text</Button>
            <Button variant="outlined">Outlined</Button>
            <Button variant="elevated">Elevated</Button>
          </Row>
          <Row>
            <Button variant="tonal">Tonal</Button>
            <Button variant="filled">Filled</Button>
            <Button variant="filled" disabled>Disabled</Button>
          </Row>
          <Row>
            <Button size="xs" variant="tonal">xs</Button>
            <Button size="s" variant="tonal">s</Button>
            <Button size="m" variant="tonal">m</Button>
          </Row>
          <Row>
            <Button variant="filled" icon={<Icon name="add" />}>With icon</Button>
          </Row>
        </>
      );
    case 'fab':
      return (
        <Row>
          <Fab size="small" icon={<Icon name="add" />} accessibilityLabel="New" />
          <Fab icon={<Icon name="add" />} accessibilityLabel="New" />
          <Fab variant="surface" icon={<Icon name="edit" />} accessibilityLabel="Edit" />
          <Fab icon={<Icon name="add" />} label="Compose" />
        </Row>
      );
    case 'iconbutton':
      return (
        <Row>
          <IconButton icon={<Icon name="more_vert" />} accessibilityLabel="More" />
          <IconButton variant="filled" icon={<Icon name="favorite" />} accessibilityLabel="Like" />
          <IconButton variant="tonal" icon={<Icon name="share" />} accessibilityLabel="Share" />
          <IconButton variant="outlined" icon={<Icon name="edit" />} accessibilityLabel="Edit" />
        </Row>
      );
    case 'togglebutton':
      return (
        <Row>
          <ToggleButton selected={toggle} onChange={setToggle}>Save</ToggleButton>
          <ToggleButton variant="tonal" selected={!toggle} onChange={() => setToggle(!toggle)}>Notify</ToggleButton>
          <ToggleButton variant="outlined" selected={false}>Mute</ToggleButton>
        </Row>
      );
    case 'textfield':
      return (
        <>
          <TextField label="Display name" value={text} onChangeText={setText} />
          <TextField variant="outlined" label="Studio" value="Atelier Nord" supporting="Shown on shared projects" />
          <TextField variant="outlined" label="Email" value="not-an-email" error errorText="Enter a valid address" />
        </>
      );
    case 'expressivefield':
      return (
        <>
          <ExpressiveTextField label="Full name" value={text} onChangeText={setText} />
          <ExpressiveTextField label="Email" labelPosition="above" tone="plain" value="aline@studio.example" />
          <ExpressiveTextField label="Amount" labelPosition="cutout" value="240.00" />
        </>
      );
    case 'selection':
      return (
        <>
          <Row>
            <Switch value={on} onValueChange={setOn} accessibilityLabel="Notifications" />
            <Switch value={!on} onValueChange={() => setOn(!on)} icons accessibilityLabel="Dark theme" />
            <Switch value={false} disabled accessibilityLabel="Unavailable" />
          </Row>
          <Row>
            <Checkbox checked={checked} onChange={setChecked} accessibilityLabel="Subscribe" />
            <Checkbox indeterminate accessibilityLabel="Some selected" />
            <Checkbox checked={false} accessibilityLabel="Off" />
          </Row>
          <Row>
            <Radio selected={pick === 'a'} onSelect={() => setPick('a')} accessibilityLabel="Weekly" />
            <Text style={{marginRight: 12}}>Weekly</Text>
            <Radio selected={pick === 'b'} onSelect={() => setPick('b')} accessibilityLabel="Monthly" />
            <Text>Monthly</Text>
          </Row>
        </>
      );
    case 'slider':
      return (
        <>
          <Slider value={level} onValueChange={setLevel} accessibilityLabel="Level" />
          <Slider value={40} step={10} accessibilityLabel="Stepped" />
        </>
      );
    case 'pickers':
      return (
        <div style={{display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'flex-start'}}>
          <DatePicker value="2026-08-18" />
          <TimePicker hour={9} minute={30} period="AM" />
        </div>
      );
    case 'progress':
      return (
        <>
          <LinearProgress value={0.45} />
          <LinearProgress indeterminate />
          <Row>
            <CircularProgress value={0.7} />
            <CircularProgress indeterminate />
            <CircularWavyProgress value={0.7} />
            <CircularWavyProgress />
          </Row>
          <LinearWavyProgress value={0.55} width={280} />
          <LinearWavyProgress width={280} />
        </>
      );
    case 'loading':
      return (
        <Row>
          <LoadingIndicator size={48} />
          <LoadingIndicator size={48} contained />
        </Row>
      );
    case 'badge':
      return (
        <Row>
          <div style={{position: 'relative', padding: 4}}>
            <Icon name="mail" size={28} />
            <div style={{position: 'absolute', top: 0, right: 0}}><Badge label="unread messages" count={3} /></div>
          </div>
          <div style={{position: 'relative', padding: 4}}>
            <Icon name="notifications" size={28} />
            <div style={{position: 'absolute', top: 2, right: 2}}><Badge label="new activity" /></div>
          </div>
          <Badge count={1284} max={99} label="items" />
        </Row>
      );
    case 'dialog':
      return (
        <>
          <Button variant="tonal" onPress={() => setDialog(true)}>Open dialog</Button>
          <Dialog
            open={dialog}
            onDismiss={() => setDialog(false)}
            icon={<Icon name="delete" color={colors.primary} />}
            headline="Delete this project?"
            supporting="Its files and version history are removed for everyone in the studio. This cannot be undone."
            actions={
              <>
                <Button variant="text" onPress={() => setDialog(false)}>Cancel</Button>
                <Button variant="filled" onPress={() => setDialog(false)}>Delete</Button>
              </>
            }
          />
        </>
      );
    case 'card':
      return (
        <>
          <Card><span style={{color: colors.onSurface}}>Elevated</span></Card>
          <Card variant="filled"><span style={{color: colors.onSurface}}>Filled</span></Card>
          <Card variant="outlined"><span style={{color: colors.onSurface}}>Outlined</span></Card>
        </>
      );
    case 'list':
      return (
        <Card variant="outlined" style={{padding: 4}}>
          <List style={{backgroundColor: 'transparent'}}>
            <ListItem leading={<Icon name="folder" />} headline="Design" supporting="12 files" onPress={() => {}} />
            <Divider variant="inset" />
            <ListItem leading={<Icon name="image" />} headline="hero.webp" supporting="1.2 MB" onPress={() => {}} />
            <Divider variant="inset" />
            <ListItem leading={<Icon name="description" />} headline="Brief" onPress={() => {}} />
          </List>
        </Card>
      );
    case 'segmentedlist':
      return (
        <SegmentedList
          selectedIndex={row}
          onSelect={setRow}
          accessibilityLabel="Connections"
          items={[
            {headline: 'Wi-Fi', supporting: 'Connected to Studio', leading: <Icon name="wifi" />},
            {headline: 'Bluetooth', supporting: '2 devices', leading: <Icon name="bluetooth" />},
            {headline: 'Hotspot', supporting: 'Off', leading: <Icon name="wifi_tethering" />},
          ]}
        />
      );
    case 'carousel':
      return (
        <Carousel
          label="Recent work"
          items={['cookie6', 'clover4', 'sunny', 'flower', 'gem', 'burst', 'pill', 'cookie12'].map((s, i) => ({
            label: ['Coastal walk', 'Studio session', 'Night market', 'Rooftop', 'Harbour', 'Meridian', 'Kestrel', 'Basin'][i],
            supporting: `${4 + i * 3} photos`,
            media: (
              <div style={{width: '100%', height: '100%', display: 'grid', placeItems: 'center',
                background: `linear-gradient(140deg, ${colors.primaryContainer}, ${colors.tertiaryContainer})`}}>
                <MaterialShape name={s} size={90} color={colors.primary} />
              </div>
            ),
          }))}
        />
      );
    case 'chip':
      return (
        <ChipSet>
          <Chip variant="assist" icon="event" label="Add to calendar" />
          <Chip variant="filter" label="Unread" selected={filter} onPress={() => setFilter(!filter)} />
          <Chip variant="input" label="aline@studio.example" onClose={() => {}} />
          <Chip variant="suggestion" label="Suggested" />
        </ChipSet>
      );
    case 'shapes':
      return (
        <>
          <Row>
            {['cookie4', 'cookie9', 'clover4', 'clover8', 'softBurst', 'sunny'].map((n) => (
              <MaterialShape key={n} name={n} size={44} />
            ))}
          </Row>
          <Row>
            {['gem', 'pill', 'arch', 'flower', 'puffy', 'heart'].map((n) => (
              <MaterialShape key={n} name={n} size={44} color={colors.tertiary} />
            ))}
          </Row>
          <Row>
            <ShapeMorph from="circle" to="cookie7" trigger="loop" size={56} />
            <ShapeMorph from="squircle" to="clover4" trigger="loop" size={56} color={colors.secondary} />
            <ShapeMorph from="oval" to="softBurst" trigger="loop" size={56} color={colors.tertiary} />
          </Row>
        </>
      );
    case 'flexibleappbar': case 'appbarsearch': case 'togglefab': case 'verticalslider':
    case 'groupedmenu': case 'verticaltoolbar': case 'draghandle': case 'navsuite':
    case 'snackbarhost':
    case 'loadingstate':
    case 'copyabletext':
    case 'highlightcard':
    case 'listdetail':
    case 'fittedtext':
    case 'spokentext':
    case 'nowbar':
    case 'statuspill':
    case 'daytape':
    case 'type':
      return <NotInBundle id={id} />;
    default:
      return null;
  }
}

/* These components ship in the Storybook (src/components), not in the prebuilt namespace bundle this kit loads,
   so the entry says so instead of rendering nothing. Rebuild the bundle to demo them here. */
const BUNDLE_NAMES = {
  flexibleappbar: 'FlexibleTopAppBar', appbarsearch: 'AppBarWithSearch', togglefab: 'ToggleFab',
  verticalslider: 'VerticalSlider', groupedmenu: 'GroupedMenu', verticaltoolbar: 'VerticalFloatingToolbar',
  draghandle: 'VerticalDragHandle', navsuite: 'NavigationSuite',
  snackbarhost: 'SnackbarHost',
  daytape: 'DayTape',
  loadingstate: 'LoadingState',
  copyabletext: 'CopyableText',
  highlightcard: 'HighlightCard',
  listdetail: 'ListDetailLayout',
  fittedtext: 'FittedText',
  spokentext: 'SpokenText',
  nowbar: 'NowBar',
  statuspill: 'StatusPill',
  type: 'Type',
};
function NotInBundle({id}) {
  const {colors = {}, typescale = {}} = useTheme();
  const name = BUNDLE_NAMES[id];
  return (
    <Text style={{...(typescale.bodyMedium || {}), color: colors.onSurfaceVariant}}>
      {NS[name] ? `${name} is available in this bundle.` : `${name} is in the Storybook; this bundle predates it.`}
    </Text>
  );
}

Object.assign(window, {GROUPS, ALL_ITEMS, Demo, Row});
