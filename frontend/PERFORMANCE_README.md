# HRM ERP Frontend — প্রথম load ও performance audit

পরীক্ষার তারিখ: ৩ অক্টোবর ২০২৬। রিপোর্টের ভাষা: বাংলা।

**Implementation update:** প্রধান frontend fixes এখন প্রয়োগ করা হয়েছে। বর্তমান ফলাফল ও checks নিচের [ধারা ১০](#১০-প্রয়োগ-করা-fixes-ও-বর্তমান-ফলাফল)-এ আছে। ধারা ১–৮ মূল audit-এর আগের অবস্থার snapshot; ওই অংশের code snippets ও সংখ্যা baseline বোঝায়।

এই project সাধারণ computer-এ প্রথমবার খুলতে দেরি হওয়ার সবচেয়ে বড় নিশ্চিত কারণ হলো: **production build-এ development React যাচ্ছে, অনেক route শুরুতেই import হচ্ছে, এবং PDF engine প্রথম load-এর dependency হয়ে আছে।** Login page দেখানোর জন্যও browser-কে অপ্রয়োজনীয় বড় JavaScript download, parse এবং execute করতে হচ্ছে। Dashboard খুললে অতিরিক্ত map, chart এবং widget-এর কাজ যোগ হয়।

Computer upgrade করার আগে এই frontend সমস্যাগুলো সমাধান করা উচিত। Backend response, hosting ও বাস্তব network-এর সময় আলাদাভাবে মাপতে হবে।

## ১. কী পরীক্ষা করা হয়েছে, কী এখনো মাপা হয়নি

- `src`-এর ৮২৭টি JS/JSX file-এর inventory এবং project জুড়ে import/pattern scan করা হয়েছে। সব feature-এর business logic বা প্রতিটি screen-এর runtime পরীক্ষা করা হয়নি।
- Routing, Vite configuration, application entry, Redux store, authentication, layout, dashboard, PDF dependency, CSS/font এবং representative HR table/form পরীক্ষা করা হয়েছে।
- Production build-এর Rollup module information দিয়ে entry chunk এবং তার recursive **static imports** বের করা হয়েছে। কোন chunk বড় আর কোন chunk সত্যিই first load-এর অংশ—এগুলো আলাদা করা হয়েছে।
- Source file না বদলে তিনটি পরীক্ষামূলক production build করা হয়েছে; experiment-এ `write: false` ছিল, ফলে experimental build দিয়ে `dist` overwrite হয়নি।
- আগের employees-page কাজের পরিবর্তন এই audit-এর baseline-এ অন্তর্ভুক্ত।
- Logged-in user-এর browser trace, সাধারণ computer-এর CPU profile, deployed server-এর response headers এবং backend/SQL query timing সংগ্রহ করা হয়নি। তাই “page ঠিক X second লাগে” বা “backend-ই ধীর”—এমন দাবি এই রিপোর্টে নেই।

**Size-এর নিয়ম:** নিচের MB/KB decimal units। Gzip size স্থানীয় compression দিয়ে হিসাব করা; server বাস্তবে gzip/Brotli দিচ্ছে কি না যাচাই করা হয়নি। JS size মানেই RAM usage নয়। CSS, image, font, API response ও route-specific dynamic chunk initial-JS total-এ নেই।

## ২. Build-এ পাওয়া বাস্তব সংখ্যা

| Resource                                    | Minified file size | Local gzip size | কখন প্রয়োজন হচ্ছে                                         |
| ------------------------------------------- | -----------------: | --------------: | --------------------------------------------------------- |
| Main entry JS                               |           3.964 MB |        1.073 MB | প্রথম load                                                |
| PDF chunk                                   |           1.667 MB |        0.549 MB | Main-এর static import; প্রথম load                         |
| **Initial static JS total**                 |       **5.631 MB** |    **1.622 MB** | Login-এর route chunk-এর আগেও এই dependency আছে            |
| World-map chunk                             |           1.232 MB |        0.396 MB | Dashboard-এর static dependency; login initial total-এ নেই |
| Dashboard এবং তার extra static dependencies |           1.591 MB |        0.485 MB | Initial JS-এর অতিরিক্ত, dashboard খুললে                   |
| Main CSS asset                              |             329 KB | এখানে মাপা হয়নি | HTML/application style loading                            |

Baseline audit build-এর entry ছিল `assets/index-YitVjQZe.js`, PDF ছিল `assets/pdf-O2KdQk5o.js`। পরের build-এ filename hash বদলাতে পারে।

শুধু বোঝার জন্য: 1.622 MB gzip JS 5 Mbps connection-এ transfer করতেই ideal হিসেবে প্রায় 2.6 second লাগতে পারে। এতে DNS/TLS, latency, CSS/font, API, decompression বা JS execution যোগ করা হয়নি। এটি বাস্তব page-load measurement নয়। কম শক্তিশালী CPU-তে compressed JS-এর transfer শেষ হলেও বড় code parse ও execute করতে সময় লাগে।

## ৩. সবচেয়ে বড় সমস্যা ও নির্দিষ্ট সমাধান

### P0 — Production build-এ development React যাচ্ছে

**প্রমাণ:** [vite.config.js](vite.config.js)-এ `rollupReplace` দিয়ে নিচের values সব build-এ বসানো হয়েছে:

```js
__DEV__: JSON.stringify(true),
'process.env.NODE_ENV': JSON.stringify('development')
```

এটি শুধু suspicious setting নয়: baseline production bundle-এর module list-এ `react-dom/cjs/react-dom.development.js`, `react/cjs/react.development.js` এবং `react-table/dist/react-table.development.js` পাওয়া গেছে। React DOM development module-এর rendered source প্রায় 1.025 MB, final minification-এর আগে। এই rendered-source সংখ্যা initial minified size-এর সঙ্গে যোগ করা যাবে না।

**করণীয়:** `process.env.NODE_ENV`-এর forced development replacement সরিয়ে Vite-কে production environment handle করতে দিতে হবে। `__DEV__` সত্যিই কোনো dependency-তে প্রয়োজন হলে mode অনুযায়ী set করতে হবে। Import ব্যবহার না হলে replacement plugin ও unused `reactRefresh` import সরানো যাবে।

**ফল যাচাই:** production bundle module list-এ production React থাকতে হবে, development React থাকবে না। Production build-এ login, Redux, table ও PDF export-এর smoke test লাগবে।

### P0 — অনেক HR ও print route eager import হচ্ছে

**প্রমাণ:** [src/App.jsx](src/App.jsx)-এ single-line static import scan-এ ২০৮টি import পাওয়া গেছে; এর মধ্যে ১৯৭টি `./pages/` থেকে। একই file-এ ৮৩টি `lazy()` call-ও আছে, অর্থাৎ splitting আংশিক হয়েছে। Employees list lazy হলেও employee form/details/update, payroll, attendance, print ও আরও অনেক screen সরাসরি import।

Import count একা cost প্রমাণ করে না: unused code tree-shake হতে পারে। তবে build dependency graph-এ বড় main entry এবং heavy dependency retention নিশ্চিত হয়েছে।

**করণীয়:** HR list/form/details, payroll, attendance ও print route component-গুলো প্রয়োজনমতো `React.lazy()` করতে হবে। Shared ছোট UI component যেমন Button, Textinput বা Card আলাদা lazy করার দরকার নেই। Shell/layout lazy করলে তার ওপরে `Suspense` boundary দিতে হবে; বর্তমান layout-এর outlet boundary ভেতরের page-এর জন্য ব্যবহার করা যায়।

```jsx
const PayrollIndex = lazy(() => import("./pages/payroll/PayrollIndex"));
const PrintEmployees = lazy(() => import("./pages/employees/PrintEmployees"));
```

**আরেকটি নিশ্চিত সমস্যা:** build warning-এ `invoice-preview.jsx` dynamic এবং static দুইভাবেই import হওয়ার কথা এসেছে। [invoice-ecompage.jsx](src/pages/ecommerce/invoice-ecompage.jsx)-এর static import path ঠিক না করলে শুধু App-এর lazy declaration দিয়ে এই component defer হবে না।

**ফল যাচাই:** login initial dependency-তে unrelated payroll/print/chart engine যাবে না; deep-link, refresh, permission এবং print route কাজ করবে।

### P0 — PDF engine first load-এ আছে; শুধু আলাদা chunk করলেই defer হয় না

**প্রমাণ:** baseline main entry-এর static imports-এ `pdf-O2KdQk5o.js` আছে। [SingleEmployeeAttendanceDetails.jsx](src/pages/attendance/SingleEmployeeAttendanceDetails.jsx) → [AttendanceTeamPrintPreview.jsx](src/components/attendance/AttendanceTeamPrintPreview.jsx) → [teamAttendancePdfBuild.jsx](src/components/attendance/teamAttendancePdfBuild.jsx) → `@react-pdf/renderer`/`pdf-lib` একটি concrete source import chain।

`vite.config.js` PDF package-কে manual chunk-এ রাখছে। Route lazy করার experiment-এও manual chunk বজায় থাকলে PDF initial dependency রয়ে গেছে। একই experiment-এ automatic chunking ব্যবহার করলে PDF initial dependency থেকে বের হয়েছে। তাই chunk-এর **নাম** বা আলাদা file হওয়া যথেষ্ট নয়; entry import graph পরীক্ষা করতে হবে।

**করণীয়:** print preview এবং PDF builder-কে user print/export খুললে load করার ব্যবস্থা করতে হবে। বর্তমান PDF manual chunk rule automatic chunking-এর সঙ্গে তুলনা করে ঠিক করতে হবে। অন্ধভাবে সব dependency এক vendor chunk-এ রাখা যাবে না।

```js
// User export শুরু করলে, প্রয়োজনীয় handler-এর ভেতরে:
const { buildTeamAttendancePdfBlob } =
  await import("@/components/attendance/teamAttendancePdfBuild");
```

**ফল যাচাই:** login-এর Network tab-এ PDF engine request থাকবে না। Summary/full report, font, export progress, repeat export ও cancel/close যাচাই করতে হবে।

### P1 — Dashboard-এ বড় world map ও অপ্রয়োজনীয় chart rendering

**প্রমাণ:** [most-sales.jsx](src/components/partials/widget/most-sales.jsx) একটি demo earnings widget; এটি `world-map.json` import করে। সেই map chunk প্রায় 1.232 MB। [dashboard/index.jsx](src/pages/dashboard/index.jsx)-এ এটি render হচ্ছে।

[group-chart-22.jsx](src/components/partials/widget/chart/group-chart-22.jsx)-এ ছয়টি statistic card-এর জন্য ছয়টি ApexCharts instance render হয়; বেশ কয়েকটির count placeholder এবং sparkline demo data। Dashboard-এ আরও donut/radar, calendar, customer/activity widgets আছে। Device dashboard/register component-ও dashboard module-এ static import, যদিও প্রথমে web tab visible।

**করণীয়:** HRM-এর জন্য কোন widget বাস্তব প্রয়োজন তা ঠিক করে demo earnings/map বাদ দেওয়া বা প্রয়োজন হলে lazy করা। সাধারণ count card-এর জন্য chart প্রয়োজন না হলে text/card যথেষ্ট। নিচের widget viewport-এর কাছে এলে mount/load করা; device tab-এর code tab খোলার সময় load করা। Chart library consolidation পরে করা যাবে—প্রথম কাজ eager loading কমানো।

**ফল যাচাই:** dashboard খোলা ছাড়া world map load হবে না; dashboard-এর first visible cards আগে usable হবে। CPU profile দিয়ে chart scripting/layout cost তুলনা করতে হবে।

### P1 — Filter/options-এর independent API ধারাবাহিকভাবে চলছে

**প্রমাণ:** [EmployeeFacilityIndex.jsx](src/pages/employee-facility/EmployeeFacilityIndex.jsx)-এর `getSupplements()` employee, company, sector, department, designation এবং shift—ছয়টি request একটার পরে আরেকটা `await` করে। [AttendanceIndex.jsx](src/pages/attendance/AttendanceIndex.jsx)-এ sector ও shift এবং [AttendanceWrite.jsx](src/pages/attendance/AttendanceWrite.jsx)-এ shift, sector ও leave type একই pattern।

এই helper request-গুলো list request-এর পাশাপাশি শুরু হতে পারে; ফলে সব ক্ষেত্রে table-কে সরাসরি আটকে রাখে বলা যাবে না। কিন্তু filter/options ready হতে বাড়তি অপেক্ষা হয়। ছয়টি independent request প্রতিটি 300 ms হলে illustrative sequential সময় 1.8 second; এটি measured timing নয়।

**করণীয়:** independent, প্রয়োজনীয় lookup-গুলো সীমিত concurrency-তে `Promise.all`/`Promise.allSettled` দিয়ে fetch করা। শুধু employee ও sector filter লাগে হলে প্রথমে সেটুকুই fetch করা; edit/create modal-এর জন্য company/department/designation modal খোলার সময় নেওয়া। বড় employee dropdown-এর জন্য paginated server search এবং debounce ব্যবহার করা।

**ফল যাচাই:** waterfall-এ unnecessary chain থাকবে না; request count/payload কমবে। Backend-এর rate limit বিবেচনায় একসঙ্গে অতিরিক্ত request দেওয়া যাবে না।

### P1 — Table render-এ বারবার localStorage read ও permission JSON parse

**প্রমাণ:** [Renderer.jsx](src/components/ui/authorization/Renderer.jsx) Redux থেকে user পড়েও প্রতিবার `AuthorizationService.canRender()` চালায়। [AuthorizationService.js](src/services/AuthorizationService.js)-এ `localStorage.getItem('user')` ও `JSON.parse()` আবার হয়। Sidebar-এর `hide()`/`canShow()`-তেও একই কাজ আছে।

Employees-এর ৫০টি row-এর status ও তিনটি action permission থাকলে প্রতি render-এ আনুমানিক ২০০ permission check হতে পারে, sidebar বাদ দিয়েও। এটি workload estimate; CPU timing মাপা হয়নি।

**করণীয়:** Redux user থেকেই admin flags ও normalized permission `Set` derive করা। User/permissions বদলালে recompute করতে হবে; প্রতি cell-এ storage parse নয়। Memoization দিয়ে stale permission যেন না থাকে।

**ফল যাচাই:** permission behavior একই থাকবে; login/logout, role change ও admin access যাচাই করতে হবে। React Profiler দিয়ে table commit duration তুলনা করতে হবে।

### P1 — Table cell callback-এর hook pattern বহু page-এ আছে

**প্রমাণ:** Babel AST scan-এ ৩৪টি file-এর ৬২টি `cell` callback-এর ভেতরে `useState`-এর মতো hook পাওয়া গেছে। উদাহরণ: [AttendanceIndex.jsx](src/pages/attendance/AttendanceIndex.jsx), [CandidateIndex.jsx](src/pages/candidate/CandidateIndex.jsx), [CompanyIndex.jsx](src/pages/companies/CompanyIndex.jsx)। Employees page-এর আগের fix এই count-এর বাইরে।

**করণীয়:** stateful cell-কে named React component বানানো: `cell: row => <StatusCell row={row} />`। Column definition stable রাখা; একবারের `useMemo(..., [])`-তে stale filter/reload closure ধরে রাখা যাবে না। প্রয়োজনে page-level একটি shared modal দিয়ে row selection পরিচালনা করা।

এটি correctness ও maintainability issue-ও; সব callback যে first-load delay-এর প্রধান কারণ, এমন প্রমাণ নেই।

### P1 — বড় payroll edit grid প্রতিটি keystroke-এ সব row copy করে

**প্রমাণ:** [UpdatePayrolls.jsx](src/pages/payroll/UpdatePayrolls.jsx)-এর `updatePayrollInput()` পুরো array map করে প্রতিটি row-এর নতুন object বানায়। এরপর অনেক column/input-সহ পুরো table render হয়। এখানে row pagination নেই।

**করণীয়:** পরিবর্তিত row ছাড়া অন্য object reference একই রাখা; memoized row component, stable ID key এবং প্রয়োজন অনুযায়ী pagination/virtualization ব্যবহার করা। Save-এর calculation ও complete payload অক্ষুণ্ণ রাখতে হবে।

**ফল যাচাই:** বড় payroll dataset-এ typing/scroll latency এবং save correctness মাপতে হবে। এটি মূলত page interaction-এর সমস্যা; login download delay থেকে আলাদা।

### P2 — Global event ও listener-এর অপ্রয়োজনীয় কাজ

**প্রমাণ:** [AuthService.js](src/services/AuthService.js)-এ প্রতিটি `mousemove`, `keydown`, `click`-এ synchronous `localStorage.setItem()` হয়। Listener singleton হওয়ায় duplicate attachment আটকানো আছে, কিন্তু প্রতিটি mousemove-এর write-এর খরচ থাকে।

[useWidth.js](src/hooks/useWidth.js)-এ `useMemo()`-র ভেতরে resize listener attach করে cleanup return করা হয়েছে। React `useMemo`-এর returned function-কে effect cleanup হিসেবে চালায় না; remount হলে listener জমার সম্ভাবনা আছে।

**করণীয়:** activity timestamp memory-তে update করে storage write throttle করা, inactivity semantics ঠিক রেখে। Resize subscription `useEffect`-এ নিয়ে cleanup করা; responsive layout যেখানে সম্ভব CSS/media query দিয়ে করা।

**ফল যাচাই:** repeated navigation/remount-এ listener count বাড়বে না; inactivity logout ও refresh ঠিক থাকবে।

### P2 — CSS/font/icon/network dependency ও hidden layout

**প্রমাণ:** [index.html](index.html)-এ Google Fonts stylesheet এবং সব route-এর জন্য unpkg Leaflet stylesheet load হয়। [main.jsx](src/main.jsx)-এ global SCSS, Flatpickr ও Simplebar CSS import; Toastify CSS import দুবার আছে—duplicate source import মানেই duplicate transfer নয়, bundler deduplicate করতে পারে।

`SolaimanLipi.ttf` প্রায় 250 KB; [global.css](src/assets/scss/global.css)-এ `font-display` নেই। Font সব route-এ download হবেই বলা যায় না; ব্যবহার হলে browser নেয়। SCSS-এ external Iconify URL এবং [Icon.jsx](src/components/ui/Icon.jsx)-এ string icon name আছে; cold icon cache-এর actual request waterfall যাচাই করা প্রয়োজন।

[Layout.jsx](src/layout/Layout.jsx)-এ MobileMenu hidden থাকলেও mounted, Settings-ও সবসময় mounted। Route content-এ 0.5-second entrance animation আছে, যা page ready হলেও দৃশ্যমানভাবে অপেক্ষা মনে হতে পারে।

**করণীয়:** Leaflet CSS map route-এ নেওয়া; প্রয়োজনীয় font local WOFF2/subset ও `font-display` পরিকল্পনা করা; common icon data locally bundle করা; hidden heavy menu/settings panel open হলে mount করা। Animation-এর duration/reduced-motion behavior বিবেচনা করা।

**ফল যাচাই:** first load external request count, CSS bytes ও layout shift তুলনা করতে হবে। Source assets folder-এর সব image first load-এ যায় না; শুধু folder size দেখে সমস্যা ঘোষণা করা যাবে না।

### P2 — Template/demo code এবং একাধিক UI engine

**প্রমাণ:** [rootReducer.js](src/store/rootReducer.js)-এ todo/email/chat/project/kanban/cart reducer শুরু থেকেই আছে। একাধিক store-এ demo data আছে। Production main-এর module metadata-এ পাঁচটি app store-এর rendered code প্রায় 28 KB এবং `constant/data.js` প্রায় 31 KB পাওয়া গেছে, minification-এর আগে।

Project-এ ApexCharts, Recharts, Chart.js, একাধিক table/calendar/date-input implementation আছে। সব package একই সঙ্গে initial bundle-এ আছে বলা যাবে না; অনেকগুলোর route chunk আলাদা। Source scan-এ ৭৪১টি `console.log(` occurrence ও ৪৩টি `initTheme();` occurrence পাওয়া গেছে; এর মধ্যে commented/debug code থাকতে পারে, এগুলো runtime call count নয়।

**করণীয়:** ব্যবহৃত feature-এর তালিকা করে অপ্রয়োজনীয় demo route/state সরানো, shared data/import path audit করা, table theme একবার initialize করা। Log-এ বড় API payload dump করা বন্ধ করা। Unused dependency সরানোর আগে actual import/build impact ও feature regression যাচাই করতে হবে।

## ৪. Source না বদলে করা build experiment

এই experimentগুলো download payload কতটা কমানো সম্ভব তার প্রমাণ; functional implementation বা user-device benchmark নয়। Production smoke test না করে experimental config deploy করা যাবে না।

| Build variant                                             | Initial minified JS | Initial gzip JS | Baseline থেকে gzip কমেছে | PDF initial dependency |
| --------------------------------------------------------- | ------------------: | --------------: | -----------------------: | ---------------------- |
| বর্তমান baseline                                          |            5.631 MB |        1.622 MB |                        — | আছে                    |
| Forced development replacement plugin বাদ                 |            5.168 MB |        1.483 MB |                     8.6% | আছে                    |
| উপরের পরিবর্তন + App-এর direct page imports lazy          |            2.391 MB |        0.794 MB |                    51.0% | আছে                    |
| উপরের পরিবর্তন + PDF manual rule-এর বদলে automatic chunks |            0.931 MB |        0.304 MB |                **81.2%** | **নেই**                |

Experiment-এ App-এর matching `import Name from './pages/…'` declaration in-memory transform করা হয়েছে। Shared shell, global CSS, store ও layout থেকে যেসব dependency আসে, সেগুলো তখনো থাকে। শেষ variant-এর একমাত্র initial static JS chunk ছিল `assets/index-YqX6hx_R.js`। Login/dashboard route chunk তখন প্রয়োজনমতো অতিরিক্ত আসে।

**81.2% কম gzip JS মানে page 81.2% দ্রুত হবে—এমন নয়।** API, CPU, fonts ও rendering timing পরে মাপতে হবে। তবে পরিবর্তনের অগ্রাধিকার নির্ধারণে এই ফল শক্ত প্রমাণ।

## ৫. Backend ও hosting: যাচাই বাকি

এই workspace frontend। Backend code/SQL এবং deployed server performance audit এখানে করা হয়নি।

| বিষয়                | বর্তমান evidence                                                                                | কী করতে হবে                                                                                                                                  |
| ------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Dev বনাম production | URL `localhost:5173`; script `dev` হলো Vite dev server                                          | User-facing installation-এ `npm run build`-এর `dist` proper static host-এ serve করা; dev mode-কে production benchmark ধরা যাবে না            |
| ERP URL             | [ServiceBase.js](src/services/ServiceBase.js)-এ DEV fallback remote HTTP host; env override আছে | Environment ঠিক করা। `/api` dev proxy থাকা মানেই absolute axios URL সেই proxy ব্যবহার করছে না                                                |
| Request timeout     | Shared `axios.create()`-এ timeout নেই; integration fetch-এ default deadline নেই                 | Request অনুযায়ী timeout/cancellation ও retry UI। Timeout backend দ্রুত করে না; endless অপেক্ষা সীমিত করে                                     |
| Compression/cache   | `vercel.json`-এ rewrite আছে; live headers দেখা হয়নি                                             | `Content-Encoding`, cache hit, TTFB যাচাই; hashed assets long cache, HTML revalidation পরিকল্পনা                                             |
| Slow API/query      | Authenticated TTFB/query timing নেই                                                             | Endpoint-wise p50/p95, payload bytes, DB query count ও execution plan মাপা; প্রয়োজন হলে pagination/index/eager loading/server-side aggregate |
| Cross-origin API    | ERP ও attendance আলাদা base URL                                                                 | Browser waterfall-এ DNS/TLS/CORS preflight-এর cost মাপা; প্রয়োজন হলে infrastructure routing উন্নত করা                                        |

## ৬. যেসব ভালো ব্যবস্থা আছে, সেগুলো রাখতে হবে

- `ServiceBase.js` refresh request deduplicate করে; 401 retry ও 429 handling আছে। এগুলো বাদ দিয়ে “কম request” করা যাবে না।
- `DashboardService.getSectorEmpcount()`-এ ১৫-second cache এবং in-flight deduplication আছে। Employee count-এর widget দুটো দেখেই duplicate network call ধরে নেওয়া ভুল হবে।
- ZKTeco dashboard এবং attendance poller-এ ৩০-second interval, hidden-tab pause ও 429 backoff আছে। ZKTeco dashboard-এ abort/request tracking-ও আছে। শুধু polling আছে বলেই তা first-load bottleneck বলা যায় না।
- ZKTeco register-user initial lookups `Promise.all()` ব্যবহার করে।
- Team attendance detail grid apply-filter-এর আগে heavy data fetch করে না এবং pagination আছে। তবে employee options request-এ ৫০০-item limit আছে; large dropdown-এর server search বিবেচনা করা যায়।
- PDF export ছোট chunk-এ কাজ করে UI yield/progress দেয়। Export defer করার সময় এই behavior বজায় রাখতে হবে।

## ৭. আগে কোন কাজ করা উচিত

| ধাপ             | কাজ                                                      | লাভ                                            | যাচাই                                              |
| --------------- | -------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------- |
| ১ — P0          | Production flags ঠিক করা                                 | Development runtime overhead কমবে              | Production React module, auth/table/PDF smoke test |
| ২ — P0          | HR/print route lazy, PDF graph ঠিক করা                   | First load-এর সবচেয়ে বড় payload reduction      | Entry static-import closure ও cold Network trace   |
| ৩ — P1          | Dashboard demo map/chart এবং inactive device tab defer   | Dashboard download/CPU কমবে                    | Dashboard cards usable হওয়ার সময় ও CPU profile     |
| ৪ — P1          | প্রয়োজনীয় options আগে, independent fetch parallel/cache  | Filter readiness দ্রুত হবে                     | Request waterfall/payload/429 count                |
| ৫ — P1          | Permission parse ও stateful table cell refactor          | Table rendering ও correctness উন্নতি           | Role behavior ও React Profiler                     |
| ৬ — P1/P2       | Payroll row rendering, activity throttle, resize cleanup | Normal PC-তে typing/scroll/navigation ভালো হবে | বড় dataset, remount ও inactivity check             |
| ৭ — P2          | CSS/font/icon/demo cleanup                               | অতিরিক্ত network ও কাজ কমবে                    | Cold cache, visual/font regression                 |
| ৮ — Measurement | Hosting/API/SQL timing                                   | বাকি অপেক্ষার কারণ আলাদা হবে                   | Compression/cache headers, API p95/query timings   |

প্রথম তিনটি ধাপ শেষ হওয়ার আগে শুধু RAM বাড়ানো, সব component-এ `React.memo` বসানো বা বড় vendor chunk বানানোকে প্রধান সমাধান ধরা উচিত নয়।

## ৮. সাধারণ computer-এ কীভাবে before/after যাচাই করতে হবে

```bash
npm run build
npm run preview -- --host 127.0.0.1
```

Preview URL terminal থেকে নিতে হবে; এটি স্থানীয় built app যাচাইয়ের জন্য, production hosting-এর বিকল্প নয়। RTK ব্যবহার করলে command-এর আগে `rtk` দিন।

1. একই সাধারণ computer, browser version, account ও dataset দিয়ে baseline এবং optimized build চালান। Dev server-এর সঙ্গে production build-এর ফল মেশাবেন না।
2. Login-এর cold load-এ cache disable করে Network recording নিন। Authenticated dashboard/employees-এর জন্য session রেখে asset cache disable করুন; localStorage মুছলে login state-ও মুছে যাবে।
3. Actual connection-এ পরীক্ষা করুন; অতিরিক্ত stress test হিসেবে fixed network/CPU throttling ব্যবহার করুন। প্রতিবার একই setting রাখুন।
4. Login, dashboard, employees, attendance, employee-facility, বড় payroll edit এবং PDF export আলাদা scenario হিসেবে চালান।
5. প্রতি scenario ৩–৫ বার চালিয়ে median লিখুন। Cold first load এবং warm navigation আলাদা রাখুন।
6. Network-এ transferred JS/CSS bytes, TTFB, API response size, request count, cache/compression এবং PDF/map request কখন আসে লিখুন।
7. Performance panel-এ FCP/LCP, long task, scripting/layout সময় এবং first usable UI-এর সময় নিন। React Profiler-এ table commit, typing ও filter update দেখুন।
8. Optimized login-এ PDF/map/payroll code আগাম load হবে না। Backend slow/offline হলেও page shell ও retry state দেখা যাবে।
9. Role/permission, logout/refresh, print font, export totals, pagination ও form save regression check করুন।

প্রস্তাবিত engineering budget: cold login initial static JS gzip 400 KB-এর মধ্যে রাখার চেষ্টা, unrelated PDF/map শূন্য, common list bounded server pagination। এগুলো project goal; measured user-speed guarantee নয়। শেষ bundle experiment-এর 304 KB initial gzip দেখায় প্রথম goalটি সম্ভাব্য।

## ৯. মূল audit-এর সময়কার অবস্থা

মূল audit-এর সময় performance report তৈরি এবং মূল README-তে তার link যোগ করা হয়েছিল। সে সময় optimization experiment শুধু memory-তে হয়েছিল। পরবর্তী অনুমোদিত implementation-এর ফলাফল ধারা ১০-এ আছে।

আগের employees fix-এ unused candidate request/import সরানো, pagination filter ঠিক করা, status cell আলাদা component, lazy image, applied query সংরক্ষণ ও stale request cancellation করা হয়েছিল। Build এবং mocked loading/pagination checks পাস করেছিল; এটি real-browser benchmark ছিল না।

Existing user changes in `ServiceBase.js`, `yarn.lock`, `.idea/` ও `reports/` audit-এর জন্য পরিবর্তন করা হয়নি।

## ১০. প্রয়োগ করা fixes ও বর্তমান ফলাফল

Package install/update/remove করা হয়নি। `package.json` এবং বিদ্যমান lockfile-গুলোর SHA-256 শুরু ও শেষে একই পাওয়া গেছে। `node_modules`-এর dependency/version বদলানোর কোনো command চালানো হয়নি। User-এর আগে থেকে থাকা `ServiceBase.js` ও `yarn.lock` পরিবর্তন অক্ষুণ্ণ আছে।

| বিষয়                 | বর্তমান implementation                                                                                                                                         |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Production runtime   | Forced `NODE_ENV=development` সরানো; `__DEV__` শুধু serve command-এ true; build-এ production React নিশ্চিত                                                     |
| Routing              | Direct page/route component imports lazy; named ProductDetails export-এর adapter; root Suspense boundary; সব পুরোনো Route path/element/props একই               |
| PDF                  | Manual PDF chunk rule বাদ; preview খোলার সময় builder import; close/cancel হলে দেরিতে আসা import দিয়ে build শুরু হয় না                                          |
| Dashboard            | Map, calendar, customer/activity/radar widget viewport-এর কাছে load; device tab lazy; sparkline ও datepicker আলাদা load; কোনো widget বাদ যায়নি                 |
| Permissions          | Table/sidebar/search Redux user ব্যবহার করে; repeated storage JSON parse কমানো; normalized permission lookup cache; role বদলালে search refresh                 |
| Stateful table cells | ৩৪টি page-এর ৬২টি callback আলাদা named React component; modal/action body অপরিবর্তিত; stable refresh callback latest page function ব্যবহার করে                 |
| Filter options       | Attendance, attendance write, payroll ও employee-facility-এর independent lookup parallel; facility-তে এক batch-এ সর্বোচ্চ তিনটি request                        |
| Payroll typing       | Memoized input row; শুধু edited row-এর object বদলায়; salary calculation, field value type ও save payload structure একই                                         |
| Activity/listeners   | Mouse/keyboard activity memory-তে সঙ্গে সঙ্গে tracked, storage write throttle; pagehide/visibilitychange flush; inactivity boundary একই; resize effect cleanup |
| Theme/CSS/font       | Table theme একবার তৈরি; duplicate Toastify source import সরানো; একই Leaflet stylesheet/version শুধু map route-এ; existing Bengali font-এ display swap          |

### প্রথম optimization pass-এর build comparison

| Metric                                |  Audit baseline | বর্তমান build |
| ------------------------------------- | --------------: | ------------: |
| Initial static minified JS            |        5.631 MB |      0.787 MB |
| Initial static gzip JS                |        1.622 MB |      0.268 MB |
| Initial gzip JS reduction             |               — |     **83.5%** |
| PDF/map/ApexCharts initial dependency | ছিল / আংশিক ছিল |           নেই |
| Dashboard-এর অতিরিক্ত static JS       |        1.591 MB |      0.090 MB |
| Dashboard-এর অতিরিক্ত static gzip JS  |        0.485 MB |      0.030 MB |

Dashboard-এর chart/visible widget dynamic imports, image, CSS, font ও API এই static comparison-এর বাইরে। Map/PDF এখনও নিজ নিজ feature ব্যবহার করলে load হবে। এই পরিবর্তন download/parse workload কমায়; সাধারণ computer-এর real page-load time এখনো আলাদা করে মাপতে হবে।

### Completed checks

- Production build পাস; entry dependency graph-এ production React আছে এবং PDF/world map/ApexCharts নেই।
- Original ও current Route declarations-এর AST comparison পাস: path, element এবং props অপরিবর্তিত।
- ৬২টি extracted cell body-এর AST comparison পাস; callback-এর ভেতরে hook নেই।
- পুরোনো permission behavior-এর সঙ্গে ৬০টি case তুলনা পাস: admin, super-admin, normal user, case handling ও hide rules; Redux-backed permission check-এ storage read শূন্য।
- Activity check-এ ১,০০০ mouse event-এ একটি storage write; pagehide flush ও ৬০-minute inactivity boundary পাস।
- Latest callback এবং resize cleanup checks পাস। Payroll calculation/value-type এবং unchanged row reference checks পাস।
- Isolated headless Chromium-এ **mocked API ও test session** দিয়ে login, employees, employee-create, attendance, employee-facility, payroll, dashboard, print employees ও team attendance পরীক্ষা পাস।
- পরিবর্তিত ৩৪টি table page-এর ৩৮টি Route declaration, duplicate declarations-সহ, browser smoke checks পাস; uncaught JS exception পাওয়া যায়নি।
- Employee status modal open/close, page ২-এর pagination/modal এবং read-only create/update/status restrictions পাস।
- Summary ও full-detail PDF preview তৈরি হয়েছে; summary Blob-এর `%PDF-` header যাচাই হয়েছে। Print preview না খোলা পর্যন্ত builder request আসে না।
- Dashboard-এর map scroll করার পরে render হয়; inactive device tab-এর code আগে request হয় না।
- `git diff --check` এবং dependency-file hash checks পাস।

Browser checks কোনো real backend record edit/delete করেনি। Mocked API checks real server-এর response speed, সব বাস্তব dataset-এর business outcome বা physical printer output-এর নিশ্চয়তা দেয় না।

### যেগুলো আলাদা কাজ হিসেবে বাকি

- সাধারণ user computer ও actual connection-এ cold/warm load measurements।
- Live hosting compression/cache/CDN/TTFB এবং authenticated backend/SQL timing। এই frontend task-এ backend/server configuration পরিবর্তন করা হয়নি।
- Package consolidation, demo feature removal, font format conversion ও icon asset replacement করা হয়নি—বর্তমান feature/package অক্ষুণ্ণ রাখা হয়েছে। এগুলো প্রয়োজন হলে আলাদা measured change হতে পারে।
- Hidden menu/settings এবং existing page animation একই রাখা হয়েছে; তাদের behavior না বদলিয়ে বর্তমান প্রধান payload fixes করা হয়েছে।

## ১১. অন্য computer-এ প্রথম login দেরি: অতিরিক্ত fix

User-এর দেখা ৩০–৪০ সেকেন্ড এখনও সেই computer-এ সরাসরি measure করা হয়নি। তবে login loading path-এ দুটি বাধা পাওয়া এবং ঠিক করা হয়েছে:

- Google Fonts stylesheet render-blocking ছিল। Font host-এর response আটকে থাকলে page ফাঁকা থাকতে পারে। এখন stylesheet `media="print"` দিয়ে background-এ আসে এবং load হলে `all` হয়; font আসার আগেই fallback font দিয়ে login দেখা যায়। Inter font ও weights একই আছে।
- Login-এর জন্যও dashboard Layout, header/sidebar/settings-এর dependency eager import হচ্ছিল। Layout এখন lazy; authenticated route খোলার সময় load হয়। Root Suspense আগেই আছে। Login form-এর অব্যবহৃত validation/auth-hook imports-ও সরানো হয়েছে; submit logic একই আছে।

| Initial static JavaScript | প্রথম pass | Login fix-এর পরে |
| ------------------------- | ---------: | ---------------: |
| Minified bytes            |    787,429 |          403,098 |
| Gzip bytes                |    268,171 |          129,645 |

এটি entry ও তার static dependency-এর হিসাব; login-এর dynamic chunks, CSS, image, font ও API এতে নেই।

Production build এবং `git diff --check` পাস। Isolated Chromium-এ cache disabled রেখে Google Fonts response ইচ্ছাকৃত pending রাখা হয়েছে। আগের blocking stylesheet দিয়ে ৩.৫ সেকেন্ডেও paint/login ছিল না; নতুন stylesheet দিয়ে response pending থাকলেও login form render হয়েছে এবং dashboard Layout request হয়নি। Session ছাড়া `/employees` খুললে login-এ redirect হয়েছে। Test session দিয়ে `/blank-page` খুললে lazy Layout/header render হয়েছে; uncaught exception পাওয়া যায়নি। এই test-এ external requests controlled ছিল, তাই test machine-এর সময় actual user computer-এর benchmark নয়। Package/lockfile/node_modules পরিবর্তন করা হয়নি।

অন্য computer-এ যদি `npm run dev` / `localhost:5173` দিয়ে খোলা হয়, প্রথমবার Vite-এর dependency processing ও source transformation-এর সময়ও যুক্ত হতে পারে। ব্যবহারকারীর load যাচাই করতে `npm run build`, তারপর `npm run preview -- --host 0.0.0.0` দিয়ে production build তুলনা করুন। Live hosting-এ `dist` serve করতে হবে। Hosting-এর HTML response/TTFB, compression ও caching এখনও আলাদা measurement-এর বিষয়।
