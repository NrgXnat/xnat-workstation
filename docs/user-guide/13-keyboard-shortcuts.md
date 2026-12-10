# 13. Keyboard shortcuts

> **Draft status.** From `src/renderer/lib/hotkeys/defaultHotkeyMap.ts` and the code that
> handles keys in particular situations (`main`, 2026-12-10). The viewing keys, layout keys,
> annotation keys, undo, copy, paste and delete, the ⌘K finder and naming by typing were
> checked in the built app (chapters 5 and 8). Not checked: Space and Shift+Space during a
> flythrough, Q, the Interpolate anchor keys, and Esc in an extension's full-window view.

Shortcuts act on the **active viewport**. None of them fire while you are typing in a text field
— a filter, a name, a number — so typing never sets off a tool. Every shortcut in the first
table can be changed in **Settings › Hotkeys** ([chapter 12](12-settings.md#hotkeys)); the
*Settings name* column is how the action is listed there.

**Ctrl means Ctrl on every computer, macOS included** — undo is Ctrl+Z on a Mac too, not ⌘Z.
The one exception is the tool finder, which answers to both ⌘K and Ctrl+K.

## Shortcuts you can change

### Moving around

| Key | Action | Settings name |
|---|---|---|
| **↑** or **←** | Previous slice | Slice Prev |
| **↓** or **→** | Next slice | Slice Next |
| **Page Up** / **Page Down** | Ten slices back / forward | Slice Prev Page / Slice Next Page |
| **Home** / **End** | First / last slice | Slice First / Slice Last |
| **Tab** (also **Shift+Tab**) | Make the next viewport active | Panel Next Viewport |
| **1** / **2** / **3** / **4** | Layout 1×1 / 1×2 / 2×1 / 2×2 | Layout 1x1 … Layout 2x2 |

### Viewing tools and display

| Key | Action | Settings name |
|---|---|---|
| **W**, **Esc** | Window/Level tool | Tool Window Level |
| **P** | Pan tool | Tool Pan |
| **Z** | Zoom tool | Tool Zoom |
| **C** | Crosshairs tool | Tool Crosshairs |
| **S** | Scroll tool (left-drag moves through slices) | Tool Stack Scroll |
| **=** (or **+**) / **−** | Zoom in / out | Viewport Zoom In / Viewport Zoom Out |
| **R** | Reset the viewport | Viewport Reset |
| **Shift+R** | Rotate 90° | Viewport Rotate90 |
| **H** / **V** | Flip horizontal / vertical | Viewport Flip H / Viewport Flip V |
| **I** | Invert the greyscale | Viewport Toggle Invert |
| **Ctrl+1** … **Ctrl+5** | CT window presets: Soft Tissue, Lung, Bone, Brain, Abdomen | Preset Wl 0 … Preset Wl 4 |
| **Space** | Start / stop cine | Viewport Toggle Cine |
| **Q** (hold) | Show the intensity under the cursor | Probe Hold |
| **Shift+H** | Hide / show identifying fields (PHI) | View Toggle Hide Phi |
| **G** | Show / hide the Annotations side panel | Panel Toggle Segmentation |

### Annotating

| Key | Action | Settings name |
|---|---|---|
| **⌘K** / **Ctrl+K** | Find a tool, mode or operation by name | Panel Find Tool |
| **B** | Brush | Tool Brush |
| **F** | Fill | Tool Paint Fill |
| **O** | Contour (press again for the next boundary: Freehand, Spline, Live wire) | Tool Labelmap Edit With Contour |
| **E** | Switch between Fill and Erase | Annotation Toggle Edit Mode |
| **[** / **]** | Smaller / larger brush | Brush Decrease / Brush Increase |
| **M** | Hide / show the active Segmentation's masks | Segmentation Toggle Masks |
| **X** | Open Cleanup | Operation Cleanup |
| **L** | Length measurement | Tool Length |
| **A** | Angle measurement | Tool Angle |
| **D** | Probe (intensity at a point) | Tool Probe |
| **T** | Arrow with a label | Tool Arrow Annotate |
| **Shift+Space** | Start / stop the review flythrough | Review Flythrough |

### Editing

| Key | Action | Settings name |
|---|---|---|
| **Ctrl+Z** | Undo (in the active container) | Edit Undo |
| **Ctrl+Shift+Z** | Redo | Edit Redo |
| **Ctrl+C** | Copy the selection | Edit Copy |
| **Ctrl+V** | Paste onto the slice on screen | Edit Paste |
| **Delete**, **Backspace** | Delete the selection | Edit Delete |

## Keys in particular situations

These are not in **Settings › Hotkeys**; they apply only at the moment described, and take
priority over the table above.

| When | Key | Does |
|---|---|---|
| Just after creating an annotation | Letters, digits, **Backspace** | Type its name (chapter 8) |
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
| The *Save before leaving…?* dialog | **Enter**, **Esc** | Cancel (stay where you are) |

## The mouse

| | Does |
|---|---|
| Left button | The selected tool (Window/Level unless you choose another) |
| Middle button, drag | Pan |
| Right button, drag | Zoom |
| Wheel | Previous / next slice; in MPR's 3D view, zoom |
| Double-click a name in the Annotations side panel | Rename it |
