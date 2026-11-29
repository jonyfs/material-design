const NS = window.MaterialDesign_910b13;
const {ThemeProvider, Icon, IconButton, NavigationBar, SearchBar, Switch,
       Divider, Card, List, ListItem, Chip, ChipSet} = NS;
const useTheme = () => React.useContext(NS.ThemeContext) || {};

/**
 * Theme typescale → DOM-safe style.
 *
 * The typescale carries `lineHeight` as a NUMBER, because that is dp and what React Native wants.
 * Spread straight into a plain DOM element, React leaves it unitless — `lineHeight` is on its
 * unitless-property list — and CSS reads a unitless line-height as a MULTIPLIER of the font size. So
 * `{fontSize: 12, lineHeight: 20}` became a 240px line box, and every section header in this kit sat
 * in a 240px void. The seam's `Text` already handles this; anything using a raw `<span>` must too.
 */
/* Swatch labels have room for about 14 characters. Rather than ellipsise — "Human Interfac…",
   "Atlassian Desig…" — fall back to the company, which is shorter and is what people actually call
   these systems. */
const shortName = (t) => (t.name.length > 14 && t.company && t.company.length <= 14 ? t.company : t.name);

const type = (t) => (t && typeof t.lineHeight === 'number' ? {...t, lineHeight: t.lineHeight + 'px'} : t);

/* ------------------------------------------------------------------ chrome */

function TopBar({title, onBack, trailing}) {
  const {colors, typescale} = useTheme();
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 4, height: 64, paddingLeft: onBack ? 4 : 16,
                 paddingRight: 4, background: colors.surface, flex: '0 0 64px'}}>
      {onBack ? <IconButton icon={<Icon name="arrow_back" />} accessibilityLabel="Back" onPress={onBack} /> : null}
      <span style={{...type(typescale.titleLarge), color: colors.onSurface, flex: 1, minWidth: 0,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{title}</span>
      {trailing}
    </div>
  );
}

function Section({title, children}) {
  const {colors, typescale} = useTheme();
  return (
    <div style={{display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 16px 16px'}}>
      <span style={{...type(typescale.titleSmall), color: colors.primary, letterSpacing: '.04em',
                    textTransform: 'uppercase', fontSize: 12}}>{title}</span>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ screens */

/** Components index — the catalogue's home, grouped exactly as the source groups it. */
function ComponentsScreen({onOpen}) {
  const {colors} = useTheme();
  const [query, setQuery] = React.useState('');
  const q = query.trim().toLowerCase();
  const groups = q
    ? [{key: 'results', title: `${window.ALL_ITEMS.filter((i) => i.label.toLowerCase().includes(q)).length} results`,
        items: window.ALL_ITEMS.filter((i) => i.label.toLowerCase().includes(q))}]
    : window.GROUPS;

  return (
    <>
      <TopBar title="Material" trailing={<IconButton icon={<Icon name="more_vert" />} accessibilityLabel="More options" />} />
      <div style={{padding: '0 16px 12px'}}>
        <SearchBar placeholder="Search components" value={query} onChangeText={setQuery} />
      </div>
      <div style={{flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden'}}>
        {groups.map((g) => (
          <Section key={g.key} title={g.title}>
            <Card variant="outlined" style={{padding: 4}}>
              <List style={{backgroundColor: 'transparent'}}>
                {g.items.map((it, i) => (
                  <React.Fragment key={it.key}>
                    {i ? <Divider variant="inset" /> : null}
                    <ListItem
                      headline={it.label}
                      supporting={it.supporting}
                      trailing={<Icon name="chevron_right" size={20} />}
                      onPress={() => onOpen(it.key)}
                    />
                  </React.Fragment>
                ))}
              </List>
            </Card>
          </Section>
        ))}
        {q && !groups[0].items.length ? (
          <div style={{padding: '32px 16px', textAlign: 'center', color: colors.onSurfaceVariant, fontSize: 14}}>
            Nothing matches “{query}”.
          </div>
        ) : null}
      </div>
    </>
  );
}

/** One component family, with its demo. */
function DetailScreen({id, onBack}) {
  const {colors, typescale} = useTheme();
  const item = window.ALL_ITEMS.find((i) => i.key === id);
  if (!item) return null;
  return (
    <>
      <TopBar title={item.label} onBack={onBack} />
      <div style={{flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', padding: '0 16px 24px'}}>
        <p style={{margin: '4px 0 0', ...type(typescale.bodyMedium), color: colors.onSurfaceVariant}}>{item.supporting}</p>
        <div style={{display: 'flex', flexDirection: 'column', gap: 14, marginTop: 20}}>
          <window.Demo id={id} />
        </div>
      </div>
    </>
  );
}

/**
 * Theme picker — the screen that proves the theme layer.
 *
 * Every brand here re-tints the entire app live, including the screen you are standing on, because
 * `ThemeProvider` hands one role map down and every component reads it. There is no cascade doing
 * this quietly in the background: each component applies the value itself.
 */
function ThemesScreen({theme, onTheme, dark, onDark}) {
  const {colors, typescale} = useTheme();
  const list = window.MD_THEMES || [];
  const groups = list.reduce((acc, t) => { (acc[t.group] = acc[t.group] || []).push(t); return acc; }, {});
  return (
    <>
      <TopBar title="Themes" />
      <div style={{flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden', paddingBottom: 16}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '4px 20px 16px'}}>
          <Icon name="dark_mode" />
          <div style={{flex: 1, display: 'flex', flexDirection: 'column'}}>
            <span style={{...type(typescale.bodyLarge), color: colors.onSurface}}>Dark scheme</span>
            <span style={{...type(typescale.bodyMedium), color: colors.onSurfaceVariant}}>Overrides the system setting</span>
          </div>
          <Switch value={dark} onValueChange={onDark} accessibilityLabel="Dark scheme" />
        </div>
        <Divider variant="inset" />
        {Object.entries(groups).map(([group, items]) => (
          <Section key={group} title={group}>
            <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(96px,1fr))', gap: 10}}>
              {items.map((t) => {
                const on = t.slug === theme;
                return (
                  <button
                    key={t.slug}
                    type="button"
                    onClick={() => onTheme(t.slug)}
                    aria-pressed={on}
                    style={{
                      display: 'flex', flexDirection: 'column', gap: 6, padding: 8, cursor: 'pointer',
                      background: on ? colors.secondaryContainer : 'transparent',
                      border: `1px solid ${on ? 'transparent' : colors.outlineVariant}`,
                      borderRadius: 16, textAlign: 'left',
                    }}>
                    <div style={{display: 'flex', gap: 3}}>
                      {[t.primary, t.container, t.tertiary].map((c, i) => (
                        <span key={i} style={{flex: 1, height: 22, borderRadius: 6, background: c}} />
                      ))}
                    </div>
                    <span style={{fontSize: 11, lineHeight: '14px', color: on ? colors.onSecondaryContainer : colors.onSurfaceVariant,
                                  whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{shortName(t)}</span>
                  </button>
                );
              })}
            </div>
          </Section>
        ))}
      </div>
    </>
  );
}

/** Settings — ordinary rows, so the kit shows the components doing unremarkable work too. */
function SettingsScreen() {
  const {colors, typescale} = useTheme();
  const [sync, setSync] = React.useState(true);
  const [beta, setBeta] = React.useState(false);
  const rows = [
    {icon: 'sync', headline: 'Background sync', supporting: 'Wi-Fi only', value: sync, set: setSync},
    {icon: 'science', headline: 'Expressive preview', supporting: 'Shape morphing and springs', value: beta, set: setBeta},
  ];
  return (
    <>
      <TopBar title="Settings" />
      <div style={{flex: 1, minHeight: 0, overflowY: 'auto', overflowX: 'hidden'}}>
        <div style={{display: 'flex', alignItems: 'center', gap: 16, padding: '8px 20px 20px'}}>
          <window.AvatarShape />
          <div style={{display: 'flex', flexDirection: 'column', minWidth: 0}}>
            <span style={{...type(typescale.titleMedium), color: colors.onSurface}}>Aline Koffi</span>
            <span style={{...type(typescale.bodyMedium), color: colors.onSurfaceVariant}}>aline@studio.example</span>
          </div>
        </div>
        <Section title="Preferences">
          <Card variant="outlined" style={{padding: 4}}>
            <List style={{backgroundColor: 'transparent'}}>
              {rows.map((r, i) => (
                <React.Fragment key={r.headline}>
                  {i ? <Divider variant="inset" /> : null}
                  <ListItem
                    leading={<Icon name={r.icon} />}
                    headline={r.headline}
                    supporting={r.supporting}
                    trailing={<Switch value={r.value} onValueChange={r.set} accessibilityLabel={r.headline} />}
                  />
                </React.Fragment>
              ))}
            </List>
          </Card>
        </Section>
        <Section title="About">
          <span style={{...type(typescale.bodyMedium), color: colors.onSurfaceVariant}}>
            A React Native recreation of the Material 3 Expressive catalogue. 64 components, 101 palette
            schemes, both modes.
          </span>
        </Section>
      </div>
    </>
  );
}

Object.assign(window, {TopBar, Section, ComponentsScreen, DetailScreen, ThemesScreen, SettingsScreen});
