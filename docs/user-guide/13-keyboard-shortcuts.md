# 13. Keyboard shortcuts

> **Draft status.** From `src/renderer/lib/hotkeys/defaultHotkeyMap.ts` and the code that
> handles keys in particular situations (`main`, 2026-12-10). The viewing keys, layout keys,
> annotation keys, undo, copy, paste and delete, the ⌘K finder and naming by typing were
> checked in the built app (chapters 5 and 8). Not checked: Space and Shift+Space during a
> flythrough, Q, the Interpolate anchor keys, and Esc in an extension's full-window view.

Shortcuts act on the **active viewport**. None of them fire while you are typing in a text field
— a filter, a name, a number — so typing never sets off a tool. Every shortcut in the first
table can be changed in **Settings › Hotkeys** ([chapter 12](12-settings.md#hotkeys)); the
*Settings name* column is how the action is listed there, and the group it is under.

On macOS, undo, redo, copy, paste and the tool finder also answer to ⌘ (⌘Z, ⌘⇧Z, ⌘C, ⌘V, ⌘K);
the Ctrl forms work everywhere.

## Shortcuts you can change

### Moving around

| Key | Action | Settings name |
|---|---|---|
| **↑** or **←** | Previous slice | Navigation › Previous slice |
| **↓** or **→** | Next slice | Navigation › Next slice |
| **Page Up** / **Page Down** | Ten slices back / forward | Navigation › Back 10 slices / Forward 10 slices |
| **Home** / **End** | First / last slice | Navigation › First slice / Last slice |
| **Tab** / **Shift+Tab** | Make the next / previous viewport active (clockwise; in MPR, its four viewports) | Navigation › Next viewport / Previous viewport |
| **1** / **2** / **3** / **4** | Layout 1×1 / 1×2 / 2×1 / 2×2 | Layout › Layout 1 x 1 … Layout 2 x 2 |

### Viewing tools and display

| Key | Action | Settings name |
|---|---|---|
| **W**, **Esc** | Window/Level tool | Tools › Window/Level |
| **P** | Pan tool | Tools › Pan |
| **Z** | Zoom tool | Tools › Zoom |
| **C** | Crosshairs tool | Tools › Crosshairs |
| **S** | Scroll tool (left-drag moves through slices) | Tools › Scroll |
| **=** (or **+**) / **−** | Zoom in / out | Viewport › Zoom in / Zoom out |
| **R** | Reset the viewport | Viewport › Reset viewport |
| **Shift+R** | Rotate 90° | Viewport › Rotate 90° |
| **H** / **V** | Flip horizontal / vertical | Viewport › Flip horizontal / Flip vertical |
| **I** | Invert the greyscale | Viewport › Invert grayscale |
| **Ctrl+1** … **Ctrl+5** | Window presets 1–5 of the scan's modality, in menu order (CT: Soft Tissue, Lung, Bone, Brain, Abdomen); a number with no preset for that modality does nothing | Window presets › Window preset 1 … 5 |
| **Space** | Start / stop cine | Viewport › Play / pause cine |
| **Q** (hold) | Show the intensity under the cursor | Tools › Probe while held |
| **Shift+H** | Hide / show identifying fields (PHI) | Viewport › Hide / show PHI |
| **G** | Show / hide the Annotations side panel | Panels › Annotations panel |

### Annotating

| Key | Action | Settings name |
|---|---|---|
| **⌘K** / **Ctrl+K** | Find a tool, mode or operation by name | Panels › Find a tool or operation |
| **B** | Brush | Annotation › Brush |
| **F** | Fill | Annotation › Paint Fill |
| **O** | Contour (press again for the next boundary: Freehand, Spline, Live wire) | Annotation › Contour Fill (again: next boundary) |
| **E** | Switch between Fill and Erase | Annotation › Fill / Erase mode |
| **[** / **]** | Smaller / larger brush | Annotation › Smaller brush / Larger brush |
| **M** | Hide / show the active Segmentation's masks | Annotation › Hide / show masks |
| **X** | Open Cleanup | Annotation › Cleanup |
| **L** | Length measurement | Annotation › Length |
| **A** | Angle measurement | Annotation › Angle |
| **D** | Probe (intensity at a point) | Tools › Probe |
| **T** | Arrow with a label | Annotation › Arrow |
| **Shift+Space** | Start / stop the review flythrough | Annotation › Review flythrough |

### Editing

| Key | Action | Settings name |
|---|---|---|
| **Ctrl+Z** (**⌘Z**) | Undo (in the active container) | Edit › Undo |
| **Ctrl+Shift+Z** (**⌘⇧Z**) | Redo | Edit › Redo |
| **Ctrl+C** (**⌘C**) | Copy the selection | Edit › Copy selection |
| **Ctrl+V** (**⌘V**) | Paste onto the slice on screen | Edit › Paste |
| **Delete**, **Backspace** | Delete the selection | Edit › Delete selection |

## Keys in particular situations

These are not in **Settings › Hotkeys**; they apply only at the moment described, and take
priority over the table above.

| When | Key | Does |
|---|---|---|
| Just after creating an annotation or adding a member | Letters, digits, **Backspace** | Type its name (chapter 8) |
| | **Enter** | Accept the name and move on to the first member's name |
| | **Esc** | Stop naming; the rest keep their default names |
| Placing the points of a contour | **Backspace**, **Delete** | Remove the last point |
| | **Esc** | Discard the contour being drawn (the tool stays selected) |
| An operation or module preview is showing | **Enter** | Commit it |
| | **Esc** | Discard it |
| | **\\** (hold) | Show the segment as it was, for comparison |
| Level Trace preview is showing | **Enter** | Add it to the segment |
| Interpolate is open | **Alt+A** / **Alt+B** (⌥A / ⌥B) | Set anchor A / B at the slice on screen |
| | **Alt+Shift+A** / **Alt+Shift+B** | Clear that anchor |
| | **Alt+Shift+C** | Clear both anchors |
| A flythrough is running | **Space** | Pause / resume |
| | **Shift+Space** | Stop |
| Shape tools (circle, rectangle, sphere) and the Brush | **Shift** (held while drawing) | Erase instead of fill, or fill instead of erase |
| Select tool | **Shift** (held while clicking) | Add to or remove from the selection |
| Pan or Zoom tool | **Shift** (held while dragging) | Do the other one |
| The ⌘K finder is open | **↑** / **↓**, **Enter**, **Esc** | Move, choose, close |
| An extension's full-window view is open | **Esc** | Back to the viewer |
| Any dialog is open | **Esc** | Close it (as Cancel); no other shortcut reaches the image while a dialog is open |
| The *Save before leaving…?* dialog | **Enter**, **Esc** | Cancel (stay where you are) |

## The mouse

| | Does |
|---|---|
| Left button | The selected tool (Window/Level unless you choose another) |
| Middle button, drag | Pan |
| Right button, drag | Zoom |
| Wheel | Previous / next slice; in MPR's 3D view, zoom |
| Double-click a name in the Annotations side panel | Rename it |
