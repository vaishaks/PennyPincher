# PennyPincher: Expense Tracking Dashboard — Design Spec

## Overview

A full-stack expense tracking dashboard that reads credit card PDF statements from a local `raw_data/` folder, parses and categorizes transactions, detects shared expenses, and provides AI-powered spending insights and budget recommendations.

## Architecture

### Core Principle

The backend is the data layer. It reads PDFs, parses them, caches results, categorizes transactions, and serves clean JSON. The frontend is purely a display and interaction layer — it never sees a PDF.

### Two Processes (Dev Mode)

- **Vite dev server** (port 5173) — serves React SPA with hot reload, proxies `/api/*` to Express
- **Express API server** (port 3001) — parses PDFs, caches results, serves JSON, proxies Anthropic API, watches for new files

## Data Flow

```
raw_data/*.pdf
    ↓
Express server (on startup + chokidar watch)
    ↓
For each PDF:
    sha256(fileBuffer) → check .cache/<hash>.json
        hit  → load cached transactions
        miss → pdfjs-dist extract text → parser → categorize → flag shared → write .cache/<hash>.json
    ↓
All transactions merged, deduplicated, categorized
    ↓
REST API serves JSON to frontend
    ↓
React app renders charts, tables, filters
```

## Project Structure

```
PennyPincher/
├── raw_data/                    # credit card PDFs (already present, 20 files)
├── .cache/                      # parsed transaction cache (gitignored)
├── server/
│   ├── index.js                 # Express entry, startup parse, SSE
│   ├── pipeline.js              # orchestrates: scan → hash → parse → cache → merge
│   ├── pdfExtractor.js          # pdfjs-dist text extraction
│   ├── parsers/
│   │   ├── chaseParser.js       # Chase format (Amazon 1184, Sapphire 6965, Freedom 4227)
│   │   ├── boaParser.js         # Bank of America format (8712)
│   │   └── detect.js            # format detection, dispatch to correct parser
│   ├── categorize.js            # keyword → category mapping
│   ├── sharedDetector.js        # heuristic shared expense flagging
│   └── cache.js                 # hash, read, write .cache/<hash>.json
├── src/
│   ├── App.jsx                  # tabs, layout, global state
│   ├── hooks/
│   │   ├── useTransactions.js   # GET /api/transactions + SSE updates
│   │   └── useInsights.js       # POST /api/insights, POST /api/budget
│   ├── components/
│   │   ├── FileListPanel.jsx    # loaded statements sidebar
│   │   ├── OverviewTab.jsx      # summary cards, donut chart, bar chart
│   │   ├── TransactionsTab.jsx  # searchable/filterable/sortable transaction table
│   │   ├── SharedTab.jsx        # shared expense management + summary
│   │   ├── InsightsTab.jsx      # AI-generated spending insights
│   │   ├── BudgetTab.jsx        # AI-generated budget recommendations
│   │   └── ExportButton.jsx     # JSON export
│   └── main.jsx                 # Vite entry point
├── index.html                   # Vite HTML shell
├── vite.config.js               # proxy /api → Express
├── package.json
├── .env                         # ANTHROPIC_API_KEY
└── .gitignore
```

## Data Sources

### PDFs Present in raw_data/

| Card | Last 4 | Type | Statements | Date Range |
|------|--------|------|------------|------------|
| Chase Amazon Prime Visa | 1184 | Chase format | 7 | Sep 2025 – Mar 2026 |
| Chase Sapphire | 6965 | Chase format | 5 | Oct 2025 – Feb 2026 |
| Chase Freedom Unlimited | 4227 | Chase format | 5 | Oct 2025 – Feb 2026 |
| Bank of America | 8712 | BoA format | 3 | Dec 2025 – Feb 2026 |

Total: 20 PDF files.

## Backend

### Pipeline (`pipeline.js`)

Runs on server startup and whenever chokidar detects a new file in `raw_data/`.

1. Scan `raw_data/` for all `.pdf` files
2. For each file: `sha256(fileBuffer)` → hash
3. Check `.cache/<hash>.json` — if exists, load and skip parsing
4. If cache miss: extract text via `pdfjs-dist` → detect format → parse → categorize → flag shared → write cache
5. Merge all transactions across files
6. Deduplicate by `(date + normalizedMerchant + amount)`
7. Store in memory as the canonical dataset

### PDF Parsing

**Format Detection** (`detect.js`):
- Text contains "chase.com" or "ULTIMATE REWARDS" or "PRIME VISA" → Chase parser
- Text contains "bankofamerica.com" or "Bank of America" → BoA parser
- Fallback: attempt both, use whichever extracts more valid transactions

**Chase Parser** (`chaseParser.js`):

All 3 Chase cards share the same format. Transaction lines appear after "ACCOUNT ACTIVITY" in the "PURCHASE" section:

```
MM/DD    MERCHANT DESCRIPTION CITY ST    amount
```

- Split on "ACCOUNT ACTIVITY" to find transaction section
- Separate "PAYMENTS AND OTHER CREDITS" (negative amounts) from "PURCHASE" (positive)
- Join continuation lines (lines not starting with a date pattern belong to the previous transaction — e.g., Amazon "Order Number" lines)
- Regex: `/^(\d{2}\/\d{2})\s+(.+?)\s+([\d,]+\.\d{2})$/` per logical line
- Extract card last 4 from "Account Number: XXXX XXXX XXXX ####"
- Infer year from statement header month/year

**BoA Parser** (`boaParser.js`):

BoA statements have a multi-column layout where fields are on separate lines:

```
MM/DD    MM/DD       (transaction date, posting date)
         MERCHANT DESCRIPTION  CITY  ST
                                          refnum  acctnum  amount
```

- Find "Purchases and Adjustments" section
- Parse in groups: date pair line → description line(s) → reference/amount line
- Date pair regex: `/^(\d{2}\/\d{2})\s+(\d{2}\/\d{2})$/`
- Amount line regex: `/(\d{4})\s+(\d{4})\s+([\d,]+\.\d{2})$/`
- Stitch groups into complete transaction records
- Extract billing period from header for year context

### Cache Format (`.cache/<hash>.json`)

```json
{
  "filename": "20260302-statements-1184-.pdf",
  "hash": "a1b2c3...",
  "parsedAt": "2026-03-10T...",
  "cardType": "chase",
  "cardLast4": "1184",
  "dateRange": { "from": "2026-02-02", "to": "2026-03-02" },
  "transactions": [
    {
      "date": "2026-02-02",
      "merchant": "Amazon.com*HQ8XA3FE3 Amzn.com/bill WA",
      "amount": 31.36,
      "isCredit": false,
      "category": "Shopping",
      "sharedFlag": null
    }
  ]
}
```

Cache is keyed by content hash, not filename. Same PDF renamed = cache hit. Modified PDF = cache miss and re-parse.

### User Overrides (`.cache/overrides.json`)

Category reassignments and shared expense adjustments persist across restarts:

```json
{
  "2026-02-14|fairmont olympic hotel|221.65": {
    "category": "Travel",
    "mySharePercent": 33,
    "notShared": false
  }
}
```

Server applies overrides on top of cached base data when building the in-memory dataset.

### Categorization (`categorize.js`)

Keyword map checked in priority order. First match wins. Unknown → "Other".

| Category | Keywords (partial list) |
|----------|----------------------|
| Groceries | whole foods, trader joe, safeway, costco, kroger, instacart, mayuri foods |
| Eating Out | doordash, uber eats, grubhub, restaurant, cafe, starbucks, shake shack, qdoba, happy lemon, bindaas, momi indian, camp west |
| Transportation | gas, uber, lyft, parking, toll, 76 -, shell oil |
| Shopping | amazon, levi, nike, seattle team shop, retail |
| Entertainment | netflix, streaming, spotify, hulu, audible, kindle, prime video, calm.com, peloton |
| Health & Wellness | pharmacy, gym, doctor, ymca, cvs, walgreens |
| Home & Utilities | rent, electric, internet, seattle public utilities, simplisafe |
| Travel | hotel, flight, airbnb, vrbo, alaska air, avis rent, fairmont, stevens pass |
| Business & Professional | software, office, vfs services |
| Education | course, book, tuition, udemy |
| Other | fallback |

### Shared Expense Detection (`sharedDetector.js`)

Returns a `sharedFlag` per transaction:

```js
{ isShared: true, confidence: 'strong'|'moderate', reason: string, mySharePercent: 50 }
```

**Strong signals** (auto-flag):
- Category is Travel or Eating Out AND amount > $80
- Merchant matches: hotel, airbnb, vrbo, resort, rental car
- Round numbers over $200
- Dining > $60

**Moderate signals**:
- Eating Out $40–$60
- Travel-adjacent charges (parking at airports, travel insurance) > $50

### API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/api/transactions` | All parsed, categorized, deduplicated transactions + file metadata |
| `GET` | `/api/files` | List of processed PDFs with status, date range, tx count |
| `GET` | `/api/summary` | Pre-computed category totals, monthly trends, top merchants |
| `POST` | `/api/overrides` | Save user overrides (category, share %, dismiss flag) |
| `POST` | `/api/insights` | Proxy to Anthropic API — spending insights |
| `POST` | `/api/budget` | Proxy to Anthropic API — budget recommendations |
| `GET` | `/api/export` | Full JSON report |
| `GET` | `/api/watch` | SSE stream — pushes updates when new files are parsed |

### Anthropic API Integration

Both `/api/insights` and `/api/budget` proxy to `POST https://api.anthropic.com/v1/messages` using `claude-sonnet-4-20250514`, `max_tokens: 1500`. API key read from `ANTHROPIC_API_KEY` env var.

The server constructs prompts with the categorized transaction summary (not raw data) and asks for structured JSON responses. Graceful error handling with retry info passed to frontend.

## Frontend

### Tech Stack

- React (Vite)
- Recharts for visualizations
- Tailwind CSS for styling
- No PDF libraries — frontend only consumes JSON

### State Management

`useTransactions` hook:
- On mount: `GET /api/transactions` + `GET /api/files`
- Opens SSE to `/api/watch` — re-fetches on server push
- Manages override state locally, syncs to `POST /api/overrides`
- All computed views (adjusted amounts, category totals, monthly trends) derived via `useMemo`

`useInsights` hook:
- Calls `POST /api/insights` and `POST /api/budget`
- Manages loading/error/retry state

### Tabs

| Tab | Content |
|-----|---------|
| **Overview** | 5 summary cards (total spent, adjusted total, avg/day, largest purchase, tx count), donut chart by category (adjusted amounts), monthly bar chart with "adjusted for shared" toggle, daily spend line chart |
| **Transactions** | Searchable, filterable (category, month, shared flag), sortable table. Inline category dropdown for re-categorization. Shared badge on flagged items. |
| **Shared Expenses** | Summary panel (total flagged, personal share, reimbursement estimate). List of flagged transactions with share % input and "Not Shared" dismiss toggle. |
| **Insights** | "Generate Insights" button. Skeleton loading. Rendered insight cards with icons. |
| **Budget** | "Generate Budget" button. Category table: recommended vs actual with color-coded variance. Health score (1–10). Savings target. |

**Sidebar**: File list panel showing each processed PDF with filename, date range, transaction count, card identifier.

### Design

- Dark navy/slate background (`#0f172a`, `#1e293b`)
- Cyan accents (`#06b6d4`)
- Monospace for all numbers (`font-mono`)
- Inter/system font for text
- Skeleton loading states
- Responsive layout
- Empty state with instructions when no PDFs are present

### Export

"Export Report" button calls `GET /api/export` and downloads the JSON file. Includes all transactions, category totals (raw + adjusted), monthly trends, and shared expense breakdown.
