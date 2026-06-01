# Graph Report - .  (2026-06-02)

## Corpus Check
- Corpus is ~9,151 words - fits in a single context window. You may not need a graph.

## Summary
- 200 nodes · 388 edges · 15 communities (14 shown, 1 thin omitted)
- Extraction: 94% EXTRACTED · 6% INFERRED · 0% AMBIGUOUS · INFERRED: 23 edges (avg confidence: 0.81)
- Token cost: 91,133 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Progression & Stats Engine|Progression & Stats Engine]]
- [[_COMMUNITY_App State & Data Model|App State & Data Model]]
- [[_COMMUNITY_NPM Dependencies & Scripts|NPM Dependencies & Scripts]]
- [[_COMMUNITY_TypeScript Config|TypeScript Config]]
- [[_COMMUNITY_Icons & Navigation|Icons & Navigation]]
- [[_COMMUNITY_Product Spec & Concepts|Product Spec & Concepts]]
- [[_COMMUNITY_Core Storage Ports & Adapters|Core Storage Ports & Adapters]]
- [[_COMMUNITY_App Routing & Pages|App Routing & Pages]]
- [[_COMMUNITY_UI Components|UI Components]]
- [[_COMMUNITY_Settings & UI Controls|Settings & UI Controls]]
- [[_COMMUNITY_Date Formatting|Date Formatting]]
- [[_COMMUNITY_Icon Set|Icon Set]]

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 17 edges
2. `cn()` - 10 edges
3. `Dashboard()` - 10 edges
4. `useAppState()` - 10 edges
5. `AppStateProvider()` - 9 edges
6. `Workout Tracker full spec` - 8 edges
7. `suggestWorkingSet()` - 7 edges
8. `countsTowardProgress()` - 7 edges
9. `SetRole` - 7 edges
10. `WorkoutSession` - 7 edges

## Surprising Connections (you probably didn't know these)
- `PR detection & 1RM (Epley) estimation` --semantically_similar_to--> `sessionVolume()`  [INFERRED] [semantically similar]
  docs/workout-tracker-prompt.md → src/pages/Dashboard.tsx
- `localStorage as primary storage + JSON export/import` --rationale_for--> `AppStateProvider()`  [INFERRED]
  docs/workout-tracker-prompt.md → src/state/AppStateContext.tsx
- `Mobile-first dark design system` --rationale_for--> `Layout()`  [INFERRED]
  docs/workout-tracker-prompt.md → src/components/Layout.tsx
- `Mobile-first dark design system` --rationale_for--> `Button()`  [INFERRED]
  docs/workout-tracker-prompt.md → src/components/ui.tsx
- `index.html (HTML shell)` --references--> `main entry / React mount`  [EXTRACTED]
  index.html → src/main.tsx

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **PR detection via Epley 1RM** — core_records_markprs, core_records_beste1rm, core_stats_epley1rm, core_stats_countstowardprogress [EXTRACTED 1.00]
- **Persistence ports-and-adapters flow** — core_storage_keyvaluestore, core_storage_createrepository, lib_localstoragestore_localstoragestore, keyvaluestore_port_pattern [INFERRED 0.85]
- **AppState load/save persistence cycle** — state_appstatecontext_appstateprovider, lib_storage_loaddata, lib_storage_savedata, lib_storage_emptydata [EXTRACTED 1.00]
- **App bootstrap flow (HTML → React mount → providers → routes)** — index_html, main_main, state_appstatecontext_appstateprovider, app_app [EXTRACTED 1.00]
- **Routed screens rendered inside Layout shell** — components_layout_layout, pages_dashboard_dashboard, pages_splits_splits, pages_history_history, pages_progress_progress, pages_settings_settings [EXTRACTED 1.00]
- **Pages consuming global app state via useAppState** — state_appstatecontext_useappstate, pages_dashboard_dashboard, pages_history_history, pages_splits_splits, pages_settings_settings [EXTRACTED 1.00]

## Communities (15 total, 1 thin omitted)

### Community 0 - "Progression & Stats Engine"
Cohesion: 0.10
Nodes (38): backoffWeight(), defaultProgressionConfig, formatKg(), lastEntryForExercise(), lastPerformance(), LastSet, ProgressionConfig, setsByRole() (+30 more)

### Community 1 - "App State & Data Model"
Cohesion: 0.14
Nodes (21): createId(), index.html (HTML shell), createId(), defaultSettings, emptyData(), loadData(), saveData(), main entry / React mount (+13 more)

### Community 2 - "NPM Dependencies & Scripts"
Cohesion: 0.08
Nodes (24): dependencies, react, react-dom, react-router-dom, description, devDependencies, tailwindcss, @tailwindcss/vite (+16 more)

### Community 3 - "TypeScript Config"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, isolatedModules, jsx, lib, module, moduleDetection, moduleResolution (+11 more)

### Community 4 - "Icons & Navigation"
Cohesion: 0.20
Nodes (9): base, CalendarIcon(), ChartIcon(), DumbbellIcon(), HomeIcon(), IconProps, PlusIcon(), SlidersIcon() (+1 more)

### Community 5 - "Product Spec & Concepts"
Cohesion: 0.20
Nodes (12): AI coaching via backend proxy, free-exercise-db exercise library, localStorage as primary storage + JSON export/import, Mobile-first dark design system, Phased implementation roadmap, PR detection & 1RM (Epley) estimation, Progressive overload algorithm (double progression), Workout Tracker full spec (+4 more)

### Community 6 - "Core Storage Ports & Adapters"
Cohesion: 0.29
Nodes (10): Core portability (no React/DOM), createRepository(), defaultSettings, deserialize(), emptyData(), KeyValueStore, serialize(), AppData (+2 more)

### Community 7 - "App Routing & Pages"
Cohesion: 0.38
Nodes (9): App (root route map), Layout(), format helpers (formatLongCZ, isThisWeek, isThisMonth), Dashboard(), History(), Progress(), Settings(), Splits() (+1 more)

### Community 8 - "UI Components"
Cohesion: 0.29
Nodes (7): ButtonProps, EmptyState(), PageHeader(), Size, sizeClasses, Variant, variantClasses

### Community 9 - "Settings & UI Controls"
Cohesion: 0.33
Nodes (8): Button(), buttonClasses(), Card(), cn(), PLATE_OPTIONS, Segmented(), UNIT_OPTIONS, Unit

### Community 10 - "Date Formatting"
Cohesion: 0.39
Nodes (5): Stat(), formatLongCZ(), isThisMonth(), isThisWeek(), startOfWeek()

## Knowledge Gaps
- **71 isolated node(s):** `name`, `private`, `version`, `type`, `description` (+66 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `SetLog` connect `Progression & Stats Engine` to `App State & Data Model`?**
  _High betweenness centrality (0.150) - this node is a cross-community bridge._
- **What connects `name`, `private`, `version` to the rest of the system?**
  _72 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Progression & Stats Engine` be split into smaller, more focused modules?**
  _Cohesion score 0.09840425531914894 - nodes in this community are weakly interconnected._
- **Should `App State & Data Model` be split into smaller, more focused modules?**
  _Cohesion score 0.14245014245014245 - nodes in this community are weakly interconnected._
- **Should `NPM Dependencies & Scripts` be split into smaller, more focused modules?**
  _Cohesion score 0.08 - nodes in this community are weakly interconnected._
- **Should `TypeScript Config` be split into smaller, more focused modules?**
  _Cohesion score 0.1 - nodes in this community are weakly interconnected._