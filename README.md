# FileSure Company Search

A search application for finding Indian companies from an incomplete or misspelt name, a former name, or a
company identification number (CIN). It is built for chartered accountants, lawyers and business owners.

The application runs entirely in the browser. The 600 fictional companies from the assignment are bundled with
the code, so there is no backend, database or external search service.

> **Demo data.** All 600 companies are fictional. The application says so on every page and is not an official
> Ministry of Corporate Affairs record.

## Features

- **Search** by current name, former name, or full or partial CIN.
- **Forgiving matching:** abbreviations (Pvt Ltd, Private Limited), letter case, punctuation, accents, misspellings
  (one or two letters), swapped letters, and partial names.
- **Results you can tell apart:** every result shows its CIN (with a copy button), state, incorporation date,
  paid-up capital and status. Companies that share a name and state are flagged.
- **Match explanations:** each result says why it appeared, for example "Matched former name" or
  "Typo-tolerant match: quilon matched quillon".
- **Filters** by state and company status, combined with the search.
- **Clear states:** a loading state, a guided empty state with examples, a no-results panel with suggestions,
  messages for invalid or over-long input, and an error panel with a retry button.
- **Responsive layout** for phones, tablets and desktops, with keyboard-accessible controls and visible focus.

## Quick start

Requirements: **Node.js 20 or later** (tested with Node 22.24.0) and npm.

```bash
npm install
npm run dev          # opens the app at http://localhost:5173
```

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the development server |
| `npm test` | Runs all 142 automated tests once |
| `npm run test:watch` | Runs tests in watch mode |
| `npm run build` | Type-checks, then builds the production app into `dist/` |
| `npm run preview` | Serves the production build locally |
| `npm run evaluate` | Measures search quality on the real dataset and writes `reports/evaluation.json` |
| `npm run validate:data` | Prints a validation report for `data/companies.csv` |

## How searching works

Each search runs through these steps, implemented as separate modules in `src/search/`:

1. **Clean the query.** Control characters are removed, and empty, symbol-only, too-short, too-long and
   too-generic input is rejected with a clear message (`query.ts`).
2. **Detect a CIN.** A full CIN, or a prefix of at least six characters, is matched directly against the CIN
   (`cin.ts`).
3. **Normalise and tokenise.** Text is lower-cased, accents and punctuation are removed, and `Pvt` and `Ltd` are
   expanded (`normalise.ts`, `abbreviations.ts`, `tokenise.ts`).
4. **Weight the words.** Legal suffixes such as "Private" and "Limited" count for nothing. Words that appear in
   more than 20% of company names count for less. The weights are measured from the data (`weights.ts`).
5. **Match each word.** A word matches exactly, as a prefix (only for the last word, which may be unfinished), or
   with a small number of edits. Edits are limited by word length, and swapped letters count as one edit
   (`tokenMatch.ts`, `editDistance.ts`).
6. **Score and rank.** Companies are placed in the strongest tier they qualify for, in this order:
   1. exact CIN
   2. CIN prefix
   3. exact current name
   4. exact former name
   5. all query words matched in the current name (including typo-tolerant matches)
   6. all query words matched in a former name
   7. partial match (at least two words, a distinctive word, and coverage of at least 60%)

   Within a tier, ties are broken by score, then by fewer unmatched words, then by whether the company type
   matches a suffix the user typed, then by status (Active first), then by older incorporation date, then by CIN
   (`tiers.ts`, `scoring.ts`, `rank.ts`).

Status is never a tier. An Active company never outranks a stronger match, and the app never assumes which of
several identical companies the user meant.

Every threshold and tunable value is in `src/search/config.ts`, with a comment explaining it.

## Quality and test results

Measured with `npm run evaluate` on the 600-company dataset. The full output is in
`reports/evaluation-report.txt`, and the machine-readable version is in `reports/evaluation.json`.

| Query type | Queries | Recall@5 | MRR |
|---|---|---|---|
| Exact current name | 600 | 100.0% | 0.833 |
| Lowercase | 600 | 100.0% | 0.833 |
| Abbreviated (Pvt Ltd) | 600 | 100.0% | 0.833 |
| Suffix dropped | 600 | 99.8% | 0.788 |
| Typo (letter substituted) | 600 | 100.0% | 0.833 |
| Typo (letter deleted) | 600 | 100.0% | 0.833 |
| Swapped letters | 600 | 100.0% | 0.833 |
| Full CIN | 600 | 100.0% | 1.000 |
| Partial CIN (first 8 characters) | 600 | 100.0% | 1.000 |
| Partial name plus unknown word | 600 | 98.3% | 0.616 |
| Former name | 90 | 100.0% | 0.646 |

Overall, 6,079 of 6,090 generated queries (99.8%) put the correct company in the top five.

**Negative queries.** Of 33 queries that should return nothing, one returned a result: "Kaveriya Solar Foods",
which matches "Kaveriya Foods Private Limited" as a partial match, labelled "2 of 3 words found". This is the
accepted trade-off of the partial-match threshold.

**Known misses, explained.** The 14 misses are not random. Seven companies share the core name "Manthan
Logistics" and differ only in suffix, state and date. Six tie exactly on every rule, so the target can sit at
position six. The full list is in `reports/evaluation-report.txt`.

**Limitations of these numbers.** The query variants are generated from the data and reflect assumptions about
how people make mistakes. They measure the engine against those assumptions, not against real user behaviour.
The thresholds were chosen for this dataset and may not transfer to other data.

**Test suite.** `npm test` runs 142 tests across 13 files, covering:
- every module in isolation (normalisation, abbreviations, edit distance, token matching, CIN, weights,
  query validation, ranking, explanations)
- the real dataset: all 600 companies found by exact name and by CIN, all 90 former names found, abbreviations,
  lowercase, misspellings, swapped letters, partial names, duplicate names, filter combinations and
  nonsense queries
- the user interface, rendered in a browser-like environment: loading, empty, results, no-results, error,
  filters, copy button and invalid input
- display formatting for all 600 records

The latest run output is in `reports/test-results.txt`.

## Project structure

```
filesure-company-search/
├── README.md                                      
├── package.json, package-lock.json
├── index.html                    application entry page
├── vite.config.ts                build and test configuration
├── tsconfig.json
├── tailwind.config.js, postcss.config.js
├── .gitignore
├── data/
│   └── companies.csv             the 600-company dataset, bundled into the app
├── src/
│   ├── main.tsx                  React entry point
│   ├── App.tsx                   application state, dataset loading, page layout
│   ├── index.css                 Tailwind base styles
│   ├── format.ts                 display formatting (rupees, dates)
│   ├── types/company.ts          the Company type and the required CSV columns
│   ├── data/
│   │   ├── companies.ts          loads the bundled CSV
│   │   ├── loadCompanies.ts      parses CSV text into validated records (PapaParse)
│   │   └── validateRow.ts        checks each row and converts its types
│   ├── search/                   the search engine (no React code)
│   │   ├── config.ts             every tunable value, with its reason
│   │   ├── normalise.ts, abbreviations.ts, tokenise.ts
│   │   ├── weights.ts, editDistance.ts, tokenMatch.ts, cin.ts
│   │   ├── query.ts, filter.ts, searchIndex.ts
│   │   ├── tiers.ts, scoring.ts, rank.ts, explain.ts
│   │   └── search.ts             the public search() function
│   └── components/               the interface
│       ├── Header.tsx            header and footer
│       ├── SearchBar.tsx, FilterBar.tsx
│       ├── ResultsList.tsx, ResultCard.tsx, StatusBadge.tsx, CopyButton.tsx
│       ├── EmptyState.tsx, NoResults.tsx, ErrorPanel.tsx, Panels.tsx
├── tests/
│   ├── helpers/bundled.ts        loads the real dataset for tests
│   ├── data/                     loading and validation tests
│   ├── search/                   search-engine tests, including dataset tests
│   └── ui/                       interface tests (jsdom, React Testing Library)
├── scripts/
│   ├── evaluate.ts               search-quality measurement
│   └── validateDataset.ts        dataset validation report
├── reports/
    ├── evaluation-report.txt, evaluation.json
    ├── test-results.txt
    └── build-output.txt

```

## Deployment

The application is a static site, so any static host works. It has been built successfully
(`npm run build`), but **it has not been deployed from this repository by the author's tools**. To deploy it
yourself on Vercel (free tier):

1. Push this repository to GitHub (see below).
2. Sign in to [vercel.com](https://vercel.com) with GitHub and choose **Add New → Project**.
3. Select the repository. Vercel detects Vite automatically. Use these settings if asked:
   - Build command: `npm run build`
   - Output directory: `dist`
   - Install command: `npm install`
4. Click **Deploy**. The live URL appears when the build finishes.

To publish the code on GitHub:

```bash
git init
git add .
git commit -m "FileSure company search"
git branch -M main
git remote add origin https://github.com/<your-username>/<repository-name>.git
git push -u origin main
```

Create the empty repository on GitHub first. The commit author should be set to your own name and email, for
example with `git config user.name` and `git config user.email`, before committing.

## Limitations

- The companies are fictional, and the page states this.
- The search covers only the seven fields in the dataset. It does not show directors, financials or filings,
  because the dataset does not contain them.
- Identical companies (the same name in the same state) cannot be separated by text. The app shows their CIN,
  date and status, and asks the user to compare them.
- Partial matching works in whole-word steps. Two of three words is the strongest partial match the threshold
  distinguishes for three-word queries.
- A misspelling in the last word while the user is still typing may not match, because prefix matching is
  exact, and typo tolerance does not apply to incomplete words.
- Accessibility was checked by code review and automated tests. It was not checked with a screen reader.
- Visual layout at each screen size was reviewed in the code, not in screenshots.


