# Invoice Generator

A React + TypeScript web app that lets you edit invoice information, preview the layout in real time, and export a polished PDF that matches the supplied sample.

## Features

- Two-panel layout with a live invoice preview inspired by the example screenshot
- Editable company, client, dates, and multi-line item details with automatic totals
- Currency-aware formatting (defaults to USD, accepts any ISO currency code)
- PDF export powered by html2canvas + jsPDF, producing a letter-sized document
- Sticky form panel for quick edits on large displays and responsive layout for smaller screens

## Prerequisites

- Node.js 18 or later
- npm 9 or later

Check your versions:

```bash
node --version
npm --version
```

## Local Development

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the Vite dev server:

   ```bash
   npm run dev
   ```

3. Open the URL shown in the terminal (usually `http://localhost:5173`).

4. Update any fields in the left panel. The preview updates instantly and recalculates totals.

### Exporting a PDF

1. Adjust the invoice details until the preview looks correct.
2. Click the `Download PDF` button under the preview.
3. A letter-sized PDF named `invoice-<number>.pdf` will download to your browser’s default location.

## Production Build

Create an optimized output in the `dist` folder:

```bash
npm run build
```

To verify the build locally after generating it, run:

```bash
npm run preview
```

## Project Structure

- `src/App.tsx` – main invoice form, preview, and PDF export logic
- `src/App.css` – component-level styles that recreate the invoice layout
- `src/index.css` – global resets and typography

## Notes

- Line items support quantity, unit label, unit price, and optional detail lines.
- Changing the currency code updates all totals when the PDF is generated as well as in the preview.
- The PDF export scales the preview to fit on a letter page; keep content within the visible preview area for best results.
