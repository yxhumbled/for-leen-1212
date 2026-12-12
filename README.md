# For Leen on 12/12

A scrapbook from Amer to Leen, made with plain HTML, CSS and JavaScript. Open `index.html` directly in a browser. The site works offline using fallback fonts. With an internet connection it uses Caprasimo and Gaegu from Google Fonts.

## Check or edit the copy

All visitor-facing text lives in `copy.js`. Keep the object JSON-compatible, including double quotes around keys and strings. Run the checker from this folder after an edit.

    python check_text.py

On Windows, `py check_text.py` also works with the Python launcher and a Python installation. The checker reads all copy values and checks HTML text and visitor-facing attributes. It skips machine-readable fields such as the viewport and element IDs used by ARIA.

The envelope opens and closes with a tap, Enter or Space. Tap the dotted paper or activate its button to draw a few floating shapes. Stickers can be dragged or moved with the arrow keys while focused. Drops stay in place and are remembered across reloads when browser storage is available. The button below the stickers restores their starting positions.

## Host a copy

Publish only the contents of `leen-site`, with `index.html` at the deployment root. On Vercel, use the **Other** framework preset and leave the build command empty. On GitHub Pages, put the files at the root of a dedicated repository and select that branch and `/ (root)` under **Settings → Pages**.
