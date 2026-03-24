# Chrome Extension Plan: “Save Image As Type”

## Summary
Build a new Chrome Extension using Manifest V3 that adds a right-click action on images and lets the user save the selected image as `PNG`, `JPEG`, or `WebP` with real image conversion, not just file renaming.

## Key Changes
- Create a new extension scaffold with:
  - `manifest.json` for MV3
  - a background service worker
  - a small offscreen or hidden conversion page/script for canvas-based image conversion
  - minimal icons and extension metadata
- Add a context-menu entry that appears only when right-clicking an image.
- On click, fetch the target image URL, load it into an image/canvas pipeline, and convert it into the chosen output format.
- Save the converted blob with the Chrome downloads API using the correct file extension and MIME type.
- Support:
  - `PNG`
  - `JPEG`
  - `WebP`
- Handle CORS and unsupported-image cases gracefully:
  - show a user-facing failure notification/message
  - fall back cleanly when the source image cannot be fetched or rendered to canvas
- Public behavior/interface:
  - Context menu options:
    - `Save image as PNG`
    - `Save image as JPEG`
    - `Save image as WebP`
  - Optional default JPEG/WebP quality setting can be deferred unless needed in v1

## Implementation Notes
- Use Manifest V3 as the default architecture.
- Prefer TypeScript for maintainability, but plain JavaScript is acceptable if the goal is fastest delivery.
- Request only the minimum permissions likely needed:
  - `contextMenus`
  - `downloads`
  - host access for image fetching as required
- Use `fetch` + `blob` + `createImageBitmap`/`Image` + `canvas.toBlob()` for real conversion.
- Normalize filenames:
  - preserve the original base name when possible
  - replace or append the correct extension for the selected format
- Keep v1 focused on raster images; do not promise perfect handling for every source type such as protected URLs, SVG edge cases, or DRM/credential-bound assets.

## Test Plan
- Right-clicking a normal web image shows all three save options.
- Saving as `PNG`, `JPEG`, and `WebP` produces files that open correctly and match the selected type.
- The saved filename uses the correct extension.
- JPEG/WebP conversion works from common source formats such as PNG and JPEG.
- Transparent PNG converted to JPEG behaves predictably (background handling defined during implementation).
- Broken image URLs, blocked fetches, or CORS failures surface a clear error instead of silently failing.
- Large images do not crash the extension and fail gracefully if browser limits are hit.
- Non-image elements do not show the menu.

## Assumptions
- This is a brand-new extension project in an empty workspace.
- Chrome desktop is the primary target browser.
- v1 uses a right-click image workflow only, with no popup UI.
- v1 includes real conversion for `PNG`, `JPEG`, and `WebP`.
- Advanced settings like output quality, custom save location, batch conversion, and format-specific options are out of scope unless you want them added to the next revision.
