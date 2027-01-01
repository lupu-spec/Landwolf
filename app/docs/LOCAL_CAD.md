# LandWolf Local CAD

Sign in as the Studio owner, then choose **Local CAD** from the sidebar in
[AI Studio](https://landwolf.ai/studio). On a phone, open the sidebar first.
Use **Back to chat** to return to your draft. Choose **Local CAD** again to
resume the same model. The editor stays in this Studio tab until you reload,
sign out or leave. Save your SCAD file before leaving. The standalone route
`/studio/cad` also works while signed in. No API key is required for CAD.

## Make a part

- Enter `12 x 4 x 2 in block saying DAN` in **Quick part** and choose **Create**.
  A block takes length, face height and thickness. The recessed label is optional.
  Use `80 x 50 x 8 mm box` for plain stock or `20 x 40 mm cylinder` for diameter
  and height. One unit applies throughout. The default is millimetres.
- Choose a built-in example, open a local `.scad` file or type OpenSCAD.
  A new part or file replaces the editor contents. Save edits before switching.
- Change dimensions under the editor, then choose **Render** or press Ctrl/⌘+Enter.
  Scalar controls come from CADAM's Customizer parser. Edit expressions, arrays,
  and more complex geometry directly in the source.
- Drag to orbit, scroll or pinch to zoom, and choose **Fit view** to reset.
  The measurements show X, Y and Z in millimetres. The block's thickness is Y.
- **Save SCAD** saves editable source. **Export STL** downloads the last successful
  3D render in millimetres. A 2D model such as the plate outline gives a DXF.
  Source edits invalidate the previous export. WebGL is needed for 3D display.

## Local processing

Opening the tool requires a signed-in LandWolf session. The page loads its assets
and an owner-protected worker from the same LandWolf service. Its first load
includes roughly 14 MiB of engine code and data. The browser computes geometry,
renders previews and creates downloads. The page and worker both block network
connections with `connect-src 'none'`. The worker gets WebAssembly permission only.
No CAD data is persisted on the server. Closing or reloading clears the editor.
A canceled, timed-out or crashed worker must reload from LandWolf.

Quick part is a limited command grammar. General natural-language AI, image-to-3D,
cloud history, Supabase, payments and remote model providers from upstream CADAM
are not enabled. The separate Studio chat retains its existing provider settings.

Use a single UTF-8 source file up to 64 KiB. The worker includes Geist, BOSL,
BOSL2 and MCAD. It cannot read your local folders or fetch URLs. Keep source
self-contained apart from these libraries. Rendering stops after 30 seconds.
Each output is limited to 16 MiB. Simplify complex models or lower `$fn` if needed.

## Source and builds

`app/vendor/cadam/` contains all 391 tracked files from
[Adam-CAD/CADAM at b85f10f](https://github.com/Adam-CAD/CADAM/tree/b85f10fafecd52d90a1bc34e4658b6c220a68c0b).
Its Git tree is `742c24a57667a71c47d1d9dc5cd4ce53a3119a8e`. It is a copy, with
no submodule or runtime GitHub dependency. The browser integration lives in
`app/web/cad*`. Build from `app/` with the normal locked LandWolf workflow.
No separate install, build or service from the upstream directory is necessary.
The Docker frontend and source package include the snapshot. The runtime
uses only the compiled assets, worker and notices.

The CAD client uses GPLv3. Retain the upstream license, OpenSCAD source offer,
library notices, Geist OFL and corresponding source with any distribution.
The public LandWolf source includes the client build scripts and lockfile.
Changes to the snapshot should be reviewed as a separate update. Verify with
`git rev-parse HEAD:app/vendor/cadam` and compare with the upstream commit's tree.
Run the application gates, including `tests/test_cad_browser.py`, after each update.
