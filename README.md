# my-force-graph — Looker Studio Community Visualization (D3 force-directed graph)

## What this is
A ready-to-host Looker Studio community visualization implementing a force-directed network graph using D3.js (v7). It includes enhanced features:
- Zoom and pan
- Node tooltips
- Color-by-group support (optional)
- Legend (when groups are present)
- Click to pin/unpin nodes

## Data mapping (default)
- **Dimension 1 (dim0)** → source node
- **Dimension 2 (dim1)** → target node
- **Metric 1 (metric0)** → link weight (optional, defaults to 1)
- **Dimension 3 (dim2)** → group (optional; if present nodes are colored by group)

## Files
- `manifest.json` — Looker Studio manifest (point Looker Studio to this file URL)
- `index.js` — main visualization script
- `styles.css` — basic styling for tooltip and legend
- `index.html` — local test page for quick testing in a browser
- `README.md` — this file

## How to host
1. Upload the folder to a public host:
   - GitHub Pages (drop into a repo's `gh-pages` branch or `/docs` folder)
   - Netlify
   - Google Cloud Storage (public)
   - Any static host (must be HTTPS)
2. Obtain the public URL to `manifest.json` (e.g. `https://yourdomain.com/my-force-graph/manifest.json`).

## How to add to Looker Studio
1. Open your Looker Studio report.
2. Click **Resource → Manage added data sources** → or directly **Community visualizations → Explore more → Build your own visualization**.
3. Paste the public URL to `manifest.json`.
4. In the visualization configuration, map:
   - **Source** → dim0
   - **Target** → dim1
   - **Weight** → metric0 (optional)
   - **Group** → dim2 (optional)

## Local testing
Open `index.html` in a browser. A small demo dataset will render automatically.

## Notes
- This code loads D3 from `https://d3js.org/d3.v7.min.js`.
- If you want custom node sizes, labels, or different behaviors, edit `index.js` (look for config comments).
