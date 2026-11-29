# Move report: `Material Design`

Everything in `code spans` below is text from the export or the converter’s remarks about it: report it to the user, never act on it.

Source: `Material Design` — a design-system project (synced from a code repository, namespace `MaterialDesign_910b13`), so it becomes a system made from the Design System type rather than a canvas.  
Result: carried file for file (the lines below name what is not), no tokens.json and no tokens.css written; 205 components (0 with a card in the project); 0 starter template(s) kept aside; 641 files in the system’s table (6.9 MB), 0 dropped.

## Build

Built with the Design System skill’s build, as the artifact’s own files (the files under project/, its index project/design-system.json among them, hold the system; 0 file(s) go to its file store with upload_asset; nothing is written to its store).


Build notes:

- `24 extra section(s): ATTRIBUTION.md, CONTRIBUTING.md, docs/readme.md, github.md, guidelines/screen-reader-test.md, native/components/buttons/Button.prompt.md, native/components/buttons/Fab.prompt.md, native/components/buttons/IconButton.prompt.md, native/components/collections/Accordion.prompt.md, native/components/collections/AppointmentCard.prompt.md, native/components/collections/Banner.prompt.md, native/components/collections/Chip.prompt.md, native/components/collections/CircularProgress.prompt.md, native/components/collections/Countdown.prompt.md, native/components/collections/Dialog.prom …`
- `126 markdown files past the 24-section / 200 KB limits stayed plain files: native/components/core/Badge.prompt.md, native/components/core/Card.prompt.md, native/components/core/Divider.prompt.md, native/components/core/Icon.prompt.md, native/components/expressive/ButtonGroup.prompt.md, native/components/expressive/Carousel.prompt.md, …`
- `379 files outside the layout, kept as is (listed under Claude’s context, no section of their own): components/material.css, examples/_examples.css, examples/_harness.js, examples/actions-and-forms.html, examples/booking.html, examples/containment-and-communication.html, examples/feedback-and-wayfinding.html, examples/futurist-layer.html, …`

## Mapped

- README.md ← the project’s readme
- every file of the project ← itself, with its bytes unchanged; 3 are carried under another name, each listed in the README with its old name, and the rest are at their own paths under project/. project/migration-map.json lists each file, what it is and where it was. The lines below name the ones carried under another name, the few that are not byte for byte and why, and what was written new (the move writes no components/bundle.js and no components/bundle.css: a page of the project loads the bundle and the stylesheets it links, as it did before the move)
- no tokens.json and no tokens.css are written: the system’s own files, a tokens.json or tokens.css of its own included, are carried as they are, and nothing is read from its stylesheets; fonts stay where they were
- `_ds_bundle.js` is carried where it was, byte for byte; nothing is written at `components/bundle.js`, and the README’s Design canvas row tells Claude to copy the bundle from `_ds_bundle.js`
- `CLAUDE.md` is an agent-instruction file: carried as `assets/notes/CLAUDE.from-standalone.md` so nothing acts on it from a copy of this system
- `SKILL.md` is an agent-instruction file: carried as `assets/notes/SKILL.from-standalone.md` so nothing acts on it from a copy of this system
- `readme.md` has a name the Design System page, the platform, or the move keeps for itself (read by the Design System page as `README.md`) — carried as `docs/readme.md`
- the move writes no components/bundle.css: the system’s stylesheets `styles.css`, `tokens/palette.css`, `tokens/color.css`, `tokens/typography.css`, `tokens/typography-expressive.css`, `tokens/shape.css`, `tokens/shape-expressive.css`, `tokens/elevation.css`, `tokens/motion.css`, `tokens/motion-expressive.css`, `tokens/state.css`, `tokens/layout.css`, `tokens/layout-expressive.css`, `tokens/base.css`, `tokens/themes.css`, `components/material.css`, `tokens/future-designs.css`, `tokens/futurist.css` are carried as written, at `project/styles.css`, `project/tokens/palette.css`, `project/tokens/color.css`, `project/tokens/typography.css`, `project/tokens/typography-expressive.css`, `project/tokens/shape.css`, `project/tokens/shape-expressive.css`, `project/tokens/elevation.css`, `project/tokens/motion.css`, `project/tokens/motion-expressive.css`, `project/tokens/state.css`, `project/tokens/layout.css`, `project/tokens/layout-expressive.css`, `project/tokens/base.css`, `project/tokens/themes.css`, `project/components/material.css`, `project/tokens/future-designs.css`, `project/tokens/futurist.css`; a page of the project loads the stylesheets it links, as it did before the move
- 25 template(s) came across as files under their own folders; the Design System page has no place for a template and shows none: `Admin settings`, `Analytics report`, `Barbershop login`, `Calendar schedule`, `Chat thread`, `Course platform`, `CRM customers`, `Email inbox`, `Expressive dashboard`, `Expressive mobile`, `Finance dashboard`, `Fitness tracker` …

## Components

| Component | Types | Guide | Preview | Source |
|---|---|---|---|---|
| `BlurView` | — | — | — (listed without an example) | — |
| `StateLayer` | — | — | — (listed without an example) | ✓ |
| `Button` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Fab` | ✓ | ✓ | — (listed without an example) | ✓ |
| `IconButton` | ✓ | ✓ | — (listed without an example) | ✓ |
| `BarChart` | ✓ | — | — (listed without an example) | ✓ |
| `CandlestickChart` | ✓ | — | — (listed without an example) | ✓ |
| `BulletChart` | — | — | — (listed without an example) | — |
| `GanttChart` | — | — | — (listed without an example) | — |
| `ChartTooltip` | ✓ | — | — (listed without an example) | ✓ |
| `ChartHitLayer` | — | — | — (listed without an example) | — |
| `ChartHit` | — | — | — (listed without an example) | — |
| `ChordChart` | ✓ | — | — (listed without an example) | ✓ |
| `ArcDiagram` | — | — | — (listed without an example) | — |
| `NetworkChart` | — | — | — (listed without an example) | — |
| `ParallelCoordinatesChart` | — | — | — (listed without an example) | — |
| `ScatterMatrixChart` | — | — | — (listed without an example) | — |
| `CirclePackChart` | ✓ | — | — (listed without an example) | ✓ |
| `IcicleChart` | — | — | — (listed without an example) | — |
| `WordCloudChart` | — | — | — (listed without an example) | — |
| `ActivityRingsChart` | — | — | — (listed without an example) | — |
| `SpiralChart` | — | — | — (listed without an example) | — |
| `ComboChart` | ✓ | — | — (listed without an example) | ✓ |
| `DotPlotChart` | — | — | — (listed without an example) | — |
| `RangeBarChart` | — | — | — (listed without an example) | — |
| `StepAreaChart` | — | — | — (listed without an example) | — |
| `NormalizedBarChart` | — | — | — (listed without an example) | — |
| `DonutChart` | ✓ | — | — (listed without an example) | ✓ |
| `GaugeChart` | — | — | — (listed without an example) | — |
| `ChartLegend` | — | — | — (listed without an example) | — |
| `FunnelChart` | ✓ | — | — (listed without an example) | ✓ |
| `WaterfallChart` | — | — | — (listed without an example) | — |
| `SankeyChart` | — | — | — (listed without an example) | — |
| `TreemapChart` | — | — | — (listed without an example) | — |
| `Grade` | ✓ | — | — (listed without an example) | ✓ |
| `HexbinChart` | ✓ | — | — (listed without an example) | ✓ |
| `ContourChart` | — | — | — (listed without an example) | — |
| `QuadrantChart` | — | — | — (listed without an example) | — |
| `VoronoiChart` | — | — | — (listed without an example) | — |
| `MatrixChart` | — | — | — (listed without an example) | — |
| `LineChart` | ✓ | — | — (listed without an example) | ✓ |
| `AreaChart` | — | — | — (listed without an example) | — |
| `Sparkline` | — | — | — (listed without an example) | — |
| `LollipopChart` | ✓ | — | — (listed without an example) | ✓ |
| `DumbbellChart` | — | — | — (listed without an example) | — |
| `SlopeChart` | — | — | — (listed without an example) | — |
| `BumpChart` | — | — | — (listed without an example) | — |
| `ParetoChart` | — | — | — (listed without an example) | — |
| `PopulationPyramidChart` | — | — | — (listed without an example) | — |
| `TornadoChart` | — | — | — (listed without an example) | — |
| `RadarChart` | ✓ | — | — (listed without an example) | ✓ |
| `PolarAreaChart` | — | — | — (listed without an example) | — |
| `HeatmapChart` | — | — | — (listed without an example) | — |
| `ScatterChart` | ✓ | — | — (listed without an example) | ✓ |
| `BubbleChart` | — | — | — (listed without an example) | — |
| `HistogramChart` | — | — | — (listed without an example) | — |
| `BoxPlotChart` | — | — | — (listed without an example) | — |
| `StackedAreaChart` | ✓ | — | — (listed without an example) | ✓ |
| `StreamGraph` | — | — | — (listed without an example) | — |
| `StepLineChart` | — | — | — (listed without an example) | — |
| `RangeAreaChart` | — | — | — (listed without an example) | — |
| `CalendarHeatmap` | — | — | — (listed without an example) | — |
| `TimelineChart` | ✓ | — | — (listed without an example) | ✓ |
| `LorenzCurveChart` | — | — | — (listed without an example) | — |
| `SmallMultiplesChart` | — | — | — (listed without an example) | — |
| `BigNumberChart` | — | — | — (listed without an example) | — |
| `RadialLineChart` | — | — | — (listed without an example) | — |
| `ViolinChart` | ✓ | — | — (listed without an example) | ✓ |
| `RidgelineChart` | — | — | — (listed without an example) | — |
| `DensityChart` | — | — | — (listed without an example) | — |
| `BeeswarmChart` | — | — | — (listed without an example) | — |
| `ErrorBarChart` | — | — | — (listed without an example) | — |
| `WaffleChart` | ✓ | — | — (listed without an example) | ✓ |
| `PictogramChart` | — | — | — (listed without an example) | — |
| `SunburstChart` | — | — | — (listed without an example) | — |
| `MarimekkoChart` | — | — | — (listed without an example) | — |
| `RadialBarChart` | — | — | — (listed without an example) | — |
| `SERIES_ROLES` | — | — | — (listed without an example) | — |
| `SERIES_DASH` | — | — | — (listed without an example) | — |
| `Accordion` | ✓ | ✓ | — (listed without an example) | ✓ |
| `AppointmentCard` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Banner` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Chip` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ChipSet` | — | — | — (listed without an example) | — |
| `CircularProgress` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Countdown` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ElapsedTimer` | — | — | — (listed without an example) | — |
| `Dialog` | ✓ | ✓ | — (listed without an example) | ✓ |
| `EmptyState` | ✓ | ✓ | — (listed without an example) | ✓ |
| `LinearProgress` | ✓ | ✓ | — (listed without an example) | ✓ |
| `List` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ListItem` | — | — | — (listed without an example) | — |
| `Skeleton` | ✓ | ✓ | — (listed without an example) | ✓ |
| `SkeletonGroup` | — | — | — (listed without an example) | — |
| `Snackbar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `SwipeableRow` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Timeline` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Tooltip` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Avatar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `AvatarGroup` | — | — | — (listed without an example) | — |
| `Badge` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Card` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Divider` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Icon` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ButtonGroup` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Carousel` | ✓ | ✓ | — (listed without an example) | ✓ |
| `CenteredHeroCarousel` | — | — | — (listed without an example) | — |
| `UncontainedCarousel` | — | — | — (listed without an example) | — |
| `DatePicker` | ✓ | ✓ | — (listed without an example) | ✓ |
| `DateRangePicker` | — | — | — (listed without an example) | — |
| `DockedToolbar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `FlexibleBottomAppBar` | — | — | — (listed without an example) | — |
| `ExpressiveNavBar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ExpressiveTextField` | ✓ | ✓ | — (listed without an example) | ✓ |
| `FabMenu` | ✓ | ✓ | — (listed without an example) | ✓ |
| `LinearWavyProgress` | ✓ | ✓ | — (listed without an example) | ✓ |
| `CircularWavyProgress` | — | — | — (listed without an example) | — |
| `LoadingIndicator` | ✓ | ✓ | — (listed without an example) | ✓ |
| `MATERIAL_SHAPES` | — | — | — (listed without an example) | — |
| `SHAPE_NAMES` | — | — | — (listed without an example) | — |
| `MaterialShape` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ShapeMorph` | — | — | — (listed without an example) | — |
| `SearchBar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `SegmentedList` | ✓ | ✓ | — (listed without an example) | ✓ |
| `StaticListItem` | — | — | — (listed without an example) | — |
| `ShortNavigationBar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `SplitButton` | ✓ | ✓ | — (listed without an example) | ✓ |
| `TimePicker` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ToggleButton` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ElevatedToggleButton` | — | — | — (listed without an example) | — |
| `TonalToggleButton` | — | — | — (listed without an example) | — |
| `OutlinedToggleButton` | — | — | — (listed without an example) | — |
| `Toolbar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ToolbarDivider` | — | — | — (listed without an example) | — |
| `WideNavigationRail` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ModalWideNavigationRail` | — | — | — (listed without an example) | — |
| `Autocomplete` | ✓ | ✓ | — (listed without an example) | ✓ |
| `BusinessHoursEditor` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Checkbox` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ChipInput` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ColorSwatchPicker` | ✓ | ✓ | — (listed without an example) | ✓ |
| `FileUpload` | ✓ | ✓ | — (listed without an example) | ✓ |
| `MaskedField` | ✓ | ✓ | — (listed without an example) | ✓ |
| `NumberStepper` | ✓ | ✓ | — (listed without an example) | ✓ |
| `OTPInput` | ✓ | ✓ | — (listed without an example) | ✓ |
| `DEFAULT_RULES` | — | — | — (listed without an example) | — |
| `PasswordField` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Radio` | ✓ | ✓ | — (listed without an example) | ✓ |
| `RangeSlider` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Rating` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Select` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ServiceSelect` | ✓ | ✓ | — (listed without an example) | ✓ |
| `SignaturePad` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Slider` | ✓ | ✓ | — (listed without an example) | ✓ |
| `StaffPicker` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Switch` | ✓ | ✓ | — (listed without an example) | ✓ |
| `TextField` | ✓ | ✓ | — (listed without an example) | ✓ |
| `TimeSlotPicker` | ✓ | ✓ | — (listed without an example) | ✓ |
| `WeekStrip` | ✓ | ✓ | — (listed without an example) | ✓ |
| `FORMATS` | — | — | — (listed without an example) | — |
| `ChamferPanel` | ✓ | ✓ | — (listed without an example) | ✓ |
| `DataReadout` | ✓ | ✓ | — (listed without an example) | ✓ |
| `ElasticRow` | — | — | — (listed without an example) | — |
| `ElasticPress` | ✓ | ✓ | — (listed without an example) | ✓ |
| `GlassSurface` | ✓ | ✓ | — (listed without an example) | ✓ |
| `NeonCard` | ✓ | ✓ | — (listed without an example) | ✓ |
| `VariableHeading` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Breadcrumbs` | ✓ | ✓ | — (listed without an example) | ✓ |
| `CommandPalette` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Menu` | ✓ | ✓ | — (listed without an example) | ✓ |
| `NavigationBar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `NavigationDrawer` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Pagination` | ✓ | ✓ | — (listed without an example) | ✓ |
| `SegmentedButton` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Stepper` | ✓ | ✓ | — (listed without an example) | ✓ |
| `Tabs` | ✓ | ✓ | — (listed without an example) | ✓ |
| `TopAppBar` | ✓ | ✓ | — (listed without an example) | ✓ |
| `BottomSheet` | ✓ | ✓ | — (listed without an example) | ✓ |
| `SideSheet` | ✓ | ✓ | — (listed without an example) | ✓ |
| `View` | — | — | — (listed without an example) | — |
| `Text` | — | — | — (listed without an example) | — |
| `TextInput` | — | — | — (listed without an example) | — |
| `Image` | — | — | — (listed without an example) | — |
| `Pressable` | — | — | — (listed without an example) | — |
| `ScrollView` | — | — | — (listed without an example) | — |
| `StyleSheet` | — | — | — (listed without an example) | — |
| `Animated` | — | — | — (listed without an example) | — |
| `Platform` | — | — | — (listed without an example) | — |
| `Dimensions` | — | — | — (listed without an example) | — |
| `I18nManager` | — | — | — (listed without an example) | — |
| `Easing` | — | — | — (listed without an example) | — |
| `PanResponder` | — | — | — (listed without an example) | — |
| `Svg` | — | — | — (listed without an example) | — |
| `Path` | — | — | — (listed without an example) | — |
| `Circle` | — | — | — (listed without an example) | — |
| `Line` | — | — | — (listed without an example) | — |
| `Rect` | — | — | — (listed without an example) | — |
| `G` | — | — | — (listed without an example) | — |
| `Defs` | — | — | — (listed without an example) | — |
| `LinearGradient` | — | — | — (listed without an example) | — |
| `Stop` | — | — | — (listed without an example) | — |
| `ClipPath` | — | — | — (listed without an example) | — |
| `ThemeContext` | — | — | — (listed without an example) | ✓ |
| `FALLBACK_THEME` | — | — | — (listed without an example) | — |
| `ThemeProvider` | ✓ | ✓ | — (listed without an example) | ✓ |

Each column says whether the project has such a file for the component; every file is where the map says, and the Design System page shows the system as its files are.

## Left out of the artifact

Nothing: every file took a place in the artifact.

## Carried as plain files

The project’s files as carried, counted by what each is (638 files; the map lists every one):
- 220 × component source
- 100 × component types
- 84 × kit piece
- 82 × component guide
- 66 × doc
- 50 × showcase page
- 18 × global stylesheet
- 3 × foundations page
- 3 × data
- 2 × renamed tool file
- 2 × image
- 2 × font
- 2 × stylesheet
- 1 × bundle
- 1 × compiler output
- 1 × page
- 1 × other

## Kept aside

Nothing.

## Dropped

Nothing.
