# Apps research: 20 showcase applications

## 1. Methodology and sources
- Searched (generic queries only): M3 canonical layouts, Compose samples (Jetnews, Reply, Jetsnack, Owl, Now in Android), Play Store category lists. Search summaries treated as data; page bodies not deep-read; m3.material.io pages referenced, not fetched.
- Takeaways: three canonical layouts (list-detail, supporting pane, feed) drive phone-vs-desktop adaptation; Reply = list/detail inbox, Jetsnack = ordering with custom layout, Now in Android = feed + topics, Owl = brand-expressive study.
- Each app: 4-6 sections, fictional data, no real brands. Every component name below was verified by script against `src/components/*/*.tsx`.
- Shell for every app (counted in coverage): NavigationBar, WideNavigationRail, TopAppBar, Icon, IconButton, Badge, Fab and NavigationDrawer (all imported by AppShell), plus Button, Card, Avatar and Divider (assumed in every app, not imported by AppShell). Phone: NavigationBar (or ShortNavigationBar / ExpressiveNavBar where listed); desktop: WideNavigationRail.

Source keys:
- C: https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts
- S: https://github.com/android/compose-samples
- L: https://developer.android.com/design/ui/large-screens/samples
- N: https://github.com/android/nowinandroid
- P: https://serpapi.com/google-play-apps-categories
- M: https://m3.material.io/components
- A: https://developer.android.com/codelabs/adaptive-material-guidance

Seed changes: dropped video streaming, news reader (overlap with podcast/feed), marketplace, grocery (food/recipe cover), car sharing, teen banking, library, clinic scheduling (merged into telehealth), ride hailing (map-centric, no map component). Added investing, coworking, restaurant POS.

## 2. The 20 apps
| # | Batch | Story name | Target users | Sections | Feature components (beyond shell) | Sources |
|---|---|---|---|---|---|---|
| 1 | A | Apps/Neobank "Lumen Bank" | Retail banking customers | Home, Cards, Pay & Transfer, Insights, Profile | DonutChart, BarChart, SegmentedButton, List, Snackbar, Switch, LinearProgress, Banner, TextField, Chip | [P](https://serpapi.com/google-play-apps-categories) [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [S](https://github.com/android/compose-samples) |
| 2 | A | Apps/Food ordering "Fork & Go" | Hungry urban diners | Discover, Restaurant, Cart, Orders, Account | SearchBar, Chip, Carousel, Rating, LinearProgress, Timeline, FabMenu, Banner, Radio, Checkbox, TextField, Tabs, EmptyState, SegmentedButton, Snackbar, List, Switch | [S](https://github.com/android/compose-samples) [P](https://serpapi.com/google-play-apps-categories) [M](https://m3.material.io/components) |
| 3 | A | Apps/Podcast player "Echo Cast" | Podcast listeners | Home, Library, Search, Now Playing, Downloads | Slider, LinearWavyProgress, GlassSurface, Fab, ToggleButton, Carousel, SwipeableRow, Menu, Tooltip, SegmentedList, LoadingIndicator, SearchBar, Tabs, CircularProgress, Banner, EmptyState, LinearProgress, List, Switch, Snackbar | [S](https://github.com/android/compose-samples) [N](https://github.com/android/nowinandroid) [L](https://developer.android.com/design/ui/large-screens/samples) |
| 4 | A | Apps/Recipe & meal planner "Plate Plan" | Home cooks | Recipes, Meal Plan, Shopping List, Pantry, Settings | WeekStrip, Calendar, Accordion, Checkbox, NumberStepper, ChipInput, Autocomplete, Rating, Chip, WaffleChart, Dialog, Breadcrumbs, Pagination, Select, SegmentedButton, Banner, EmptyState, LinearProgress, List, Switch, TextField, Radio, Snackbar, SearchBar | [S](https://github.com/android/compose-samples) [P](https://serpapi.com/google-play-apps-categories) [M](https://m3.material.io/components) |
| 5 | A | Apps/Pet care "Paw Pal" | Pet owners | Pets, Care Schedule, Vet Visits, Shop, Community | ServiceSelect, StaffPicker, AppointmentCard, Timeline, ColorSwatchPicker, FileUpload, Select, TimeSlotPicker, SideSheet, Banner, MaterialShape, Rating, Chip, Checkbox, Radio, Tabs, TextField, EmptyState, CircularProgress, SearchBar, Snackbar | [S](https://github.com/android/compose-samples) [M](https://m3.material.io/components) [A](https://developer.android.com/codelabs/adaptive-material-guidance) |
| 6 | B | Apps/Telehealth "Clinic Link" | Patients and care teams | Home, Book a Visit, Visits, Records, Messages | AppointmentCard, TimeSlotPicker, StaffPicker, ServiceSelect, DatePicker, SignaturePad, Stepper, Accordion, Dialog, RadarChart, Rating, TextField, FileUpload, SideSheet, Banner, Chip, Snackbar, Timeline, SegmentedButton, List, LineChart | [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [L](https://developer.android.com/design/ui/large-screens/samples) [A](https://developer.android.com/codelabs/adaptive-material-guidance) |
| 7 | B | Apps/Fitness tracker "Pulse Track" | Athletes and casual exercisers | Today, Workouts, Progress, Goals, Community | CircularProgress, RangeSlider, Slider, DataReadout, GlassSurface, LineChart, RadarChart, HexbinChart, Timeline, DockedToolbar, ButtonGroup, SplitButton, Countdown, FabMenu, ToggleButton, Chip, Menu, Snackbar, List | [S](https://github.com/android/compose-samples) [N](https://github.com/android/nowinandroid) [P](https://serpapi.com/google-play-apps-categories) |
| 8 | B | Apps/Language learning "Lingo Lane" | Self-directed learners | Learn, Practice, Leaderboard, Review, Profile | LinearProgress, Stepper, VariableHeading, Radio, OTPInput, Rating, Grade, LollipopChart, Badge, Countdown, MaterialShape, ExpressiveTextField, SegmentedButton, Snackbar, Carousel, Chip | [S](https://github.com/android/compose-samples) [P](https://serpapi.com/google-play-apps-categories) [M](https://m3.material.io/components) |
| 9 | B | Apps/Event ticketing "Gate Pass" | Concert and festival goers | Explore, Event, Tickets, Wallet, Organizer | Carousel, Calendar, Countdown, NeonCard, NumberStepper, SearchBar, Chip, BottomSheet, Stepper, MaskedField, SignaturePad, Banner, SegmentedList, Menu, DataReadout, SegmentedButton, LinearProgress, Snackbar, EmptyState, TextField | [L](https://developer.android.com/design/ui/large-screens/samples) [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [P](https://serpapi.com/google-play-apps-categories) |
| 10 | B | Apps/Coworking booking "Desk Hub" | Freelancers and teams | Spaces, Book, My Bookings, Members, Admin | BusinessHoursEditor, Fab, TimePicker, DatePicker, Calendar, TimeSlotPicker, Select, Tabs, SideSheet, Switch, Toolbar, Tooltip, AppointmentCard, SwipeableRow, Pagination, Banner, Chip, EmptyState, Snackbar, TextField | [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [L](https://developer.android.com/design/ui/large-screens/samples) [A](https://developer.android.com/codelabs/adaptive-material-guidance) |
| 11 | C | Apps/Energy dashboard "Watt Watch" | Households and facility managers | Overview, Usage, Devices, Costs, Alerts | LineChart, StackedAreaChart, ComboChart, DonutChart, WaffleChart, ChartTooltip, DataReadout, GlassSurface, RangeSlider, SegmentedButton, Banner, LinearProgress, Switch, DatePicker | [L](https://developer.android.com/design/ui/large-screens/samples) [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [P](https://serpapi.com/google-play-apps-categories) |
| 12 | C | Apps/Investing "Candle Folio" | Retail investors | Portfolio, Markets, Trade, Watchlist, Activity | CandlestickChart, LineChart, LollipopChart, Grade, ScatterChart, ChartTooltip, DataReadout, NeonCard, VariableHeading, ToggleButton, ElasticPress, CommandPalette, Autocomplete, RangeSlider, Dialog | [L](https://developer.android.com/design/ui/large-screens/samples) [P](https://serpapi.com/google-play-apps-categories) [S](https://github.com/android/compose-samples) |
| 13 | C | Apps/Smart home "Hearth Hub" | Connected-home owners | Rooms, Devices, Scenes, Automations, Security | Switch, Slider, ColorSwatchPicker, NeonCard, GlassSurface, ChamferPanel, DataReadout, ElasticPress, VariableHeading, TimePicker, Accordion, Banner, MaterialShape, LoadingIndicator | [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [N](https://github.com/android/nowinandroid) [M](https://m3.material.io/components) |
| 14 | C | Apps/Logistics tracking "Route Radar" | Dispatchers and couriers | Shipments, Map & Route, Fleet, Analytics, Exceptions | TimelineChart, Timeline, HexbinChart, ScatterChart, BarChart, Chip, SegmentedList, Pagination, Breadcrumbs, Autocomplete, SideSheet, Tooltip, EmptyState, LinearProgress, Menu, SwipeableRow | [L](https://developer.android.com/design/ui/large-screens/samples) [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [N](https://github.com/android/nowinandroid) |
| 15 | C | Apps/Project management "Task Tide" | Product and delivery teams | Board, Backlog, Timeline, Reports, Team | CommandPalette, Tabs, Chip, ChipInput, Checkbox, TimelineChart, StackedAreaChart, CirclePackChart, Badge, SideSheet, Menu, SegmentedButton, NavigationDrawer, Select, LinearProgress, Toolbar, Breadcrumbs | [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [L](https://developer.android.com/design/ui/large-screens/samples) [N](https://github.com/android/nowinandroid) |
| 16 | D | Apps/CRM "Deal Desk" | Sales teams | Pipeline, Contacts, Deals, Reports, Tasks | FunnelChart, BarChart, ChordChart, CirclePackChart, SegmentedList, SwipeableRow, CommandPalette, Autocomplete, Accordion, MaskedField, Select, Pagination, Tabs, NavigationDrawer, Dialog, Stepper, Checkbox, Snackbar, TextField | [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [L](https://developer.android.com/design/ui/large-screens/samples) [M](https://m3.material.io/components) |
| 17 | D | Apps/HR & recruiting "Hire Harbor" | Recruiters and hiring managers | Talent, Jobs, Interviews, People, Analytics | Stepper, ViolinChart, RadarChart, TimelineChart, FileUpload, SignaturePad, Calendar, AppointmentCard, StaffPicker, ChipInput, Rating, RangeSlider, Accordion, PasswordField, Radio, Banner, TimeSlotPicker | [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [L](https://developer.android.com/design/ui/large-screens/samples) [P](https://serpapi.com/google-play-apps-categories) |
| 18 | D | Apps/Restaurant POS "Table Top" | Servers and managers | Floor, Orders, Menu, Kitchen, Reports | BusinessHoursEditor, NumberStepper, SplitButton, ButtonGroup, ComboChart, BarChart, WaffleChart, Countdown, Snackbar, SwipeableRow, Dialog, DockedToolbar, Chip, ExpressiveNavBar, Skeleton | [S](https://github.com/android/compose-samples) [L](https://developer.android.com/design/ui/large-screens/samples) [M](https://m3.material.io/components) |
| 19 | D | Apps/Real estate "Maple Door" | Buyers, renters, agents | Search, Listing, Saved, Tours, Mortgage | Carousel, RangeSlider, Slider, Select, Chip, DonutChart, LineChart, TimeSlotPicker, SignaturePad, FileUpload, ScatterChart, ShortNavigationBar, SideSheet, Accordion, Rating, Tooltip | [S](https://github.com/android/compose-samples) [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) [N](https://github.com/android/nowinandroid) |
| 20 | D | Apps/Travel booking "Trip Loom" | Leisure and business travellers | Explore, Trips, Itinerary, Bookings, Wallet | DatePicker, Banner, ExpressiveTextField, Autocomplete, Carousel, Stepper, Timeline, Accordion, MaskedField, Rating, NumberStepper, FabMenu, Tooltip, Snackbar, CircularProgress, MaterialShape | [P](https://serpapi.com/google-play-apps-categories) [L](https://developer.android.com/design/ui/large-screens/samples) [C](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) |

## 3. Batches (effort-balanced; A starts with the simplest app)
| Batch | Apps | Rationale |
|---|---|---|
| A | 1. Neobank "Lumen Bank"; 2. Food ordering "Fork & Go"; 3. Podcast player "Echo Cast"; 4. Recipe & meal planner "Plate Plan"; 5. Pet care "Paw Pal" | Forms, lists, cards; one light chart app. Neobank first (simplest flow). |
| B | 6. Telehealth "Clinic Link"; 7. Fitness tracker "Pulse Track"; 8. Language learning "Lingo Lane"; 9. Event ticketing "Gate Pass"; 10. Coworking booking "Desk Hub" | Booking/scheduling and pickers; gamified progress. |
| C | 11. Energy dashboard "Watt Watch"; 12. Investing "Candle Folio"; 13. Smart home "Hearth Hub"; 14. Logistics tracking "Route Radar"; 15. Project management "Task Tide" | Chart- and futurist-heavy dashboards; highest effort. |
| D | 16. CRM "Deal Desk"; 17. HR & recruiting "Talent Loop"; 18. Restaurant POS "Table Top"; 19. Real estate "Home Finder"; 20. Travel booking "Trip Loom" | Dense enterprise/commerce UIs with command palette, drawers, signatures. |

## 3b. Flagship (not one of the 20)
Ledgerline ERP is a flagship that covers the whole library in one app: 112 of 116 components are imported by its own code and 4 are rendered by the shared shell (see apps/ledgerline-coverage.md). It is not a 21st row of the table above because the coverage script requires exactly 20 plan rows. Its coverage is computed from imports, not from a plan.

## 4. Coverage
Generated by `node scripts/apps-coverage.mjs`. The per-app lists in section 2 are plans; the counts follow them, not the code.
### By category (shell included)
| Category | Components | Used | Apps using category |
|---|---|---|---|
| buttons | 4 | 3/4 | 20 |
| charts | 18 | 18/18 | 13 |
| collections | 17 | 15/17 | 20 |
| core | 9 | 5/9 | 20 |
| expressive | 20 | 19/20 | 20 |
| forms | 23 | 22/23 | 20 |
| futurist | 6 | 6/6 | 7 |
| navigation | 17 | 10/17 | 20 |
| sheets | 2 | 2/2 | 7 |

### Components by app
| Component | Category | #apps | App numbers |
|---|---|---|---|
| Accordion | collections | 7 | 4,6,13,16,17,19,20 |
| AppointmentCard | collections | 4 | 5,6,10,17 |
| Autocomplete | forms | 5 | 4,12,14,16,20 |
| Avatar | core | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| Badge | core | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| Banner | collections | 12 | 1,2,3,4,5,6,9,10,11,13,17,20 |
| BarChart | charts | 4 | 1,14,16,18 |
| BottomSheet | sheets | 1 | 9 |
| Breadcrumbs | navigation | 3 | 4,14,15 |
| BusinessHoursEditor | forms | 2 | 10,18 |
| Button | buttons | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| ButtonGroup | expressive | 2 | 7,18 |
| Calendar | expressive | 4 | 4,9,10,17 |
| CandlestickChart | charts | 1 | 12 |
| Card | core | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| Carousel | expressive | 6 | 2,3,8,9,19,20 |
| ChamferPanel | futurist | 1 | 13 |
| ChartTooltip | charts | 2 | 11,12 |
| Checkbox | forms | 5 | 2,4,5,15,16 |
| Chip | collections | 13 | 1,2,4,5,6,7,8,9,10,14,15,18,19 |
| ChipInput | forms | 3 | 4,15,17 |
| ChordChart | charts | 1 | 16 |
| CirclePackChart | charts | 2 | 15,16 |
| CircularProgress | collections | 4 | 3,5,7,20 |
| ColorSwatchPicker | forms | 2 | 5,13 |
| ComboChart | charts | 2 | 11,18 |
| CommandPalette | navigation | 3 | 12,15,16 |
| Countdown | collections | 4 | 7,8,9,18 |
| DataReadout | futurist | 5 | 7,9,11,12,13 |
| DatePicker | expressive | 4 | 6,10,11,20 |
| Dialog | collections | 5 | 4,6,12,16,18 |
| Divider | core | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| DockedToolbar | expressive | 2 | 7,18 |
| DonutChart | charts | 3 | 1,11,19 |
| ElasticPress | futurist | 2 | 12,13 |
| EmptyState | collections | 7 | 2,3,4,5,9,10,14 |
| ExpressiveNavBar | expressive | 1 | 18 |
| ExpressiveTextField | expressive | 2 | 8,20 |
| Fab | buttons | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| FabMenu | expressive | 3 | 2,7,20 |
| FileUpload | forms | 4 | 5,6,17,19 |
| FunnelChart | charts | 1 | 16 |
| GlassSurface | futurist | 4 | 3,7,11,13 |
| Grade | charts | 2 | 8,12 |
| HexbinChart | charts | 2 | 7,14 |
| Icon | core | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| IconButton | buttons | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| LinearProgress | collections | 9 | 1,2,3,4,8,9,11,14,15 |
| LinearWavyProgress | expressive | 1 | 3 |
| LineChart | charts | 5 | 6,7,11,12,19 |
| List | collections | 6 | 1,2,3,4,6,7 |
| LoadingIndicator | expressive | 2 | 3,13 |
| LollipopChart | charts | 2 | 8,12 |
| MaskedField | forms | 3 | 9,16,20 |
| MaterialShape | expressive | 4 | 5,8,13,20 |
| Menu | navigation | 5 | 3,7,9,14,15 |
| NavigationBar | navigation | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| NavigationDrawer | navigation | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| NeonCard | futurist | 3 | 9,12,13 |
| NumberStepper | forms | 4 | 4,9,18,20 |
| OTPInput | forms | 1 | 8 |
| Pagination | navigation | 4 | 4,10,14,16 |
| PasswordField | forms | 1 | 17 |
| RadarChart | charts | 3 | 6,7,17 |
| Radio | forms | 5 | 2,4,5,8,17 |
| RangeSlider | forms | 5 | 7,11,12,17,19 |
| Rating | forms | 8 | 2,4,5,6,8,17,19,20 |
| ScatterChart | charts | 3 | 12,14,19 |
| SearchBar | expressive | 5 | 2,3,4,5,9 |
| SegmentedButton | navigation | 8 | 1,2,4,6,8,9,11,15 |
| SegmentedList | expressive | 4 | 3,9,14,16 |
| Select | forms | 6 | 4,5,10,15,16,19 |
| ServiceSelect | forms | 2 | 5,6 |
| ShortNavigationBar | expressive | 1 | 19 |
| SideSheet | sheets | 6 | 5,6,10,14,15,19 |
| SignaturePad | forms | 4 | 6,9,17,19 |
| Skeleton | collections | 1 | 18 |
| Slider | forms | 4 | 3,7,13,19 |
| Snackbar | collections | 13 | 1,2,3,4,5,6,7,8,9,10,16,18,20 |
| SplitButton | expressive | 2 | 7,18 |
| StackedAreaChart | charts | 2 | 11,15 |
| StaffPicker | forms | 3 | 5,6,17 |
| Stepper | navigation | 6 | 6,8,9,16,17,20 |
| SwipeableRow | collections | 5 | 3,10,14,16,18 |
| Switch | forms | 7 | 1,2,3,4,10,11,13 |
| Tabs | navigation | 6 | 2,3,5,10,15,16 |
| TextField | forms | 8 | 1,2,4,5,6,9,10,16 |
| Timeline | collections | 6 | 2,5,6,7,14,20 |
| TimelineChart | charts | 3 | 14,15,17 |
| TimePicker | expressive | 2 | 10,13 |
| TimeSlotPicker | forms | 5 | 5,6,10,17,19 |
| ToggleButton | expressive | 3 | 3,7,12 |
| Toolbar | expressive | 2 | 10,15 |
| Tooltip | collections | 5 | 3,10,14,19,20 |
| TopAppBar | navigation | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |
| VariableHeading | futurist | 3 | 8,12,13 |
| ViolinChart | charts | 1 | 17 |
| WaffleChart | charts | 3 | 4,11,18 |
| WeekStrip | forms | 1 | 4 |
| WideNavigationRail | expressive | 20 | 1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20 |

### Uncovered components
AppBarRow, AppBarWithSearch, CopyableText, FittedText, FlexibleTopAppBar, GroupedMenu, ListDetailLayout, LoadingState, NavigationSuite, SnackbarHost, SpokenText, StatusPill, ToggleFab, VerticalDragHandle, VerticalFloatingToolbar, VerticalSlider
