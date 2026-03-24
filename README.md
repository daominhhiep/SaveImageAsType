# Save Image As Type

A Manifest V3 Chrome extension that adds a right-click menu for saving an image as `PNG`, `JPEG`, or `WebP` with real conversion.

## Files

- `manifest.json`: Extension metadata and permissions.
- `background.js`: Creates context menus, manages the offscreen document, and starts downloads.
- `offscreen.html` + `offscreen.js`: Hidden conversion document used for canvas-based image conversion.

## Load The Extension

1. Open Chrome and go to `chrome://extensions`.
2. Enable **Developer mode**.
3. Click **Load unpacked**.
4. Select this folder: `/Users/user/Documents/Playground`

## Manual Test Checklist

1. Open a page with a normal image.
2. Right-click the image and confirm the **Save image as type** submenu appears.
3. Save the same image as `PNG`, `JPEG`, and `WebP`.
4. Confirm each downloaded file opens and matches the chosen extension.
5. Try converting a transparent PNG to JPEG and confirm it gets a white background.
6. Try a broken or protected image URL and confirm the extension shows an error notification.

## Known Limitations

- Some sites block cross-origin fetching or require credentials the extension cannot use.
- Very large images may hit browser memory or canvas limits.
- SVG and protected media URLs are not guaranteed to convert correctly in this first version.
