# LandWolf Local CAD

Sign in as the Studio owner, then choose **Local CAD** from the sidebar in
[AI Studio](https://landwolf.ai/studio). On a phone, open the sidebar first.
Use **Back to chat** to return to your draft. Choose **Local CAD** again to
resume the same model. The editor stays in this Studio tab until you reload,
sign out or leave. Save your SCAD file before leaving. The standalone route
`/studio/cad` also works while signed in. No API key is required for CAD.

## Generate a model in Studio chat

Open [AI Studio](https://landwolf.ai/studio) and choose **CAD** beside Chat,
Image and Video. Describe the part in the message box and send it. No API key
is needed. **/cad** also selects CAD for a message. Regular Chat recognizes
clear CAD requests such as the first example. Select **CAD** before typing
whenever you want to guarantee local processing for an unusual description.

- Make a 12 × 4 × 2 inch wooden block that says DAN on the side.
- Make it 14 inches long.
- Change the text to "RIVER".
- Make a 100 × 60 × 5 mm mounting plate with four 6 mm holes and 4 mm rounded corners.
- Design a washer with a 30 mm outer diameter, 10 mm inner diameter and 3 mm thickness.
- Put a 20 × 40 mm cylinder on top of a 100 × 50 × 10 mm plate.

Drag the model to orbit, zoom with the wheel or pinch, and choose **Fit view**
to reset the camera. Dimensions are X × Y × Z in millimetres. **Export STL**
downloads the current mesh. **Save SCAD** downloads editable source that you
can open in the full Local CAD editor. Open **OpenSCAD source** to check
parameters and defaults before fabrication. Each edit adds a reply. One model
is interactive at a time to limit graphics memory. **Show 3D** rebuilds an
older reply and selects it for edits. Switching to **Chat** resumes normal
messaging. Save your work before leaving or refreshing Studio.

The local parser handles blocks, plates, cubes, trays, L-brackets, cylinders,
cones, tubes, washers and spheres. Give block dimensions in length × face
height × thickness, plates in length × width × thickness, cylinders in
diameter × height and washers in outside diameter × bore × thickness.
Use mm, cm, m, inches or feet. Bare values default to mm for a new part.
Missing dimensions use example values. Blocks, plates and cubes can have a
recessed label, rounded corners or one, two or four through holes.
A second solid can be centered on a flat block, plate, cube or cylinder.
Follow-up edits work best on single parts. Check the result, especially
engraving placement, small features and omitted dimensions.

For descriptions the parser cannot handle, Studio can use an **already
installed** browser language model if the device exposes one. Availability
depends on browser, OS and hardware. Studio never requests a model download.
The fallback generates a limited OpenSCAD program locally. Unsupported requests
and invalid geometry return an explanation in chat. Complex parts can still
require manual OpenSCAD work. CAD mode accepts text only, with no Web search
or attachments. The current limit is 1,800 characters.

Studio uses the bundled model directory at startup. Connecting a hosted model,
refreshing the catalog or using online features remains separate. CAD prompts
and replies are excluded from later provider context, file replies and handoff
exports. The CAD worker loads from LandWolf on the first render. It runs on
the device and blocks outgoing connections. Once the engine is loaded, edits
and exports work offline in the open tab. Reloading, signing back in, or
restarting a canceled worker requires LandWolf again.

## Make a part in the full editor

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
renders previews and creates downloads. The full editor page and worker both block network
connections with `connect-src 'none'`. The worker gets WebAssembly permission only.
No CAD data is persisted on the server. Closing or reloading clears the editor.
A canceled, timed-out or crashed worker must reload from LandWolf.

The full editor's Quick part accepts simple commands. Hosted CAD generation, image-to-3D,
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
