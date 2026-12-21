## 0.15.0 (chips and cards, as in Form Studio 0.31.0)
Bill, 12/21: the same clean-up on both designers.
- CHANGE (designer, field properties): Client question is a card like Client data, with Unlink in its corner.
- CHANGE (designer, field list): a field linked to a client question shows the question's name and "Client question". It said "Text field".
- CHANGE: "Selected field" has a normal size; the duplicate button beside it has the duplicate sign; Snap lines up with the toolbar buttons.
- No widget XML change.

## 0.14.0 (client data: staff can change it, as in Form Studio)
Bill, 12/18: the two designers must offer the same options. Form Studio 0.30.0 has one Client data list and one switch on the placed item; this designer had the list but no way to let staff change the value.
- NEW (designer, field properties): a placed client data item (a text that holds one client data value and nothing else) has the switch "Staff can change this on the document", off by default. Off: it prints the client's value and nobody answers it, as before. On: it becomes a text field (a date field for the date of birth) that starts with the client's value when the document opens; a change stays on the document and does not update the client's chart. Switching keeps the item's place and size; the key changes (`tokentext_1` <-> `client_city_1`).
- The switch is disabled, with the reason as a tooltip and as text, on a value that does not come from the chart (dates, document details), on the chart ID, record ID and masked SSN, and when the same item is already on the template as a field staff can change.
- The field stores the client data key as `prefillTokenKey`, the name Form Studio uses, so publishing and the prefill at document open (model side) treat both designers alike. Linking the field to a client question clears it.
- CHANGE (designer, toolbox): the "auto-filled" tag on the Client data group is gone, as in Form Studio.
- A text that mixes words and client data ("Text with client data") shows no switch.
- NEW (designer, toolbox): group "Client questions", as in Form Studio: one tool per active question (chip Q, or KPI), with its answer type under the name. It places a field of the kind that fits the answer (Yes / No: checkbox; Date: date; Pick one: drop-down with the question's choices; everything else: text), linked to the question, for the signer chosen under "Placing for". A question can be on a template once ("Already on this template"); a pick-several question is listed but cannot be placed on a PDF template, and says so.
- REMOVED (designer, field properties): the "Client question" list on a regular field. Bill, 12/18: a question is added from the toolbox. A field that has a question shows its wording and "Unlink".
- NEW (designer, field properties): "Default from token" on a regular text or date field, the list Form Studio has under "Value & prefill": None, the current date and time, then client and document data. The field starts with that value when the document opens, while it has no answer. Stored as `prefillTokenKey`, so a field set this way and a client data item switched to "Staff can change this" are the same thing. Not offered on a field linked to a client question.
- No widget XML change.
- CHANGE (designer, toolbox): Client questions shows the first five; "More client questions…" opens the rest with a search, as in Form Studio. A toolbox search lists every match.

## 0.13.0 (client questions on fixed-layout templates)
Bill + Heather, 12/18: a customer's own question is defined once (Admin Center > Client questions) and reported the same way wherever it is asked. The same link as Form Studio 0.29.0, so both designers work alike.
- NEW (designer, field properties): "Client question" on a text, date, checkbox, drop-down or radio field. The list holds the active questions whose answer type fits the field (checkbox: Yes / No; date: Date; text: short text, long text, numbers; drop-down / radio: Pick one), each once per template. Picking one stores its name on the field as `clientQuestion`; a drop-down or radio field takes the question's choices. "None (regular field)" takes the link off. The key, label and position stay the template's.
- Publishing links the field snapshot row to the question, and the answer row of a linked field is kept for reporting (model side).
- Pick-several questions cannot be linked on a fixed layout (no field of that kind).
- A field linked to a question that is switched off shows "Not an actively tracked question", with a tooltip that explains it. Form Studio shows the same.
- NEW widget XML properties (group Client Data): `clientQuestionsSource`, `clientQuestionNameAttr`, `clientQuestionLabelAttr`, `clientQuestionTypeAttr`, `clientQuestionChoicesAttr`, `clientQuestionKpiExpr`. Update the widget in Studio Pro after copying the mpk.

## 0.12.1 (answers are fixed once the signer signs)
Bill, dev stand-up 12/8, the same change as Form Studio 0.24.4, so both designers sign alike.
- CHANGE (the signer's own turn): from the first signature or initials box signed, the signer's own questions on the PDF are disabled. A tap on a signed box takes the signature back, as before; with no box signed the questions can be changed again. On a locked question the bar says "<label>: signed, so it can no longer be changed. To change it, tap your signature to take it back."
- CHANGE: a tap on a box is refused while a required question of that signer has no answer: the turn goes to the question and says "Please answer this question before you sign."
- The staff-started walk is unchanged.
- No widget XML change.

## 0.12.0 (initials-only signers)
Decision of 12/7, the same change as Form Studio 0.23.0, so both designers check and sign alike.
- CHANGE (designer, Check): a signer may have initials boxes only. A signer needs at least one signature or initials box (was: a signature box); a signer with only a date, printed name or title (or only fields) is still a problem. Texts: "... has no signature or initials box on the template. Every signer needs one before the template can be published." and "... has places on the template but no signature or initials box. ...".
- CHANGE (signing turn): a signer whose only boxes are initials is asked for the initials alone ("Draw your initials", one pad, "Use these initials"); it asked for a signature drawing too. The turn then sends an empty `signature`, the `initials` drawing and the tapped places (`{"initials.1":"<time>", ...}`). The bar offers "Draw new initials", the count has no "to sign", and the signer's date place shows today's date after the first initials. Initials drawn without a signature are not kept for the next document of the sitting (the kept drawing needs a signature).
- No widget XML change.

## 0.11.0 (the signer's own turn starts in the document)
Dev stand-up 12/4, the same step cut as Form Studio 0.21.0, so a flexible layout and a fixed layout document sign alike.
- CHANGE (the signer's own turn: client signing, portal; `turnStart` = auto): no "Ready to sign?" bar and no "Start signing". The places are live as soon as the document waits for the signer. A tap on a box (or the bar's Sign) with no drawing yet opens "Draw your signature" as a small window over the document (the document is no longer hidden); "Use this signature" fills the box that was tapped. After that a tap signs and the turn moves to the next open place.
- NEW: one drawing for a sitting. The drawing is kept in the page for the same client for 20 minutes and shared with the Form Studio widget (`window.__olariTurnInk`), so a hand-over with both kinds of document asks for one drawing. `window.olariForgetSignature()` clears it. "Draw a new signature" is in the bar on the first place.
- CHANGE: the bar's last button is "Next" (was "Finish"); it goes to what still waits and sends the turn when nothing does. The instruction is dark and semi-bold. With one place the "1 of 1" count is left out.
- NEW: a signer with no place and no field on the PDF gets a bar "Read the document, then tap Sign." and a small window over the document: the signer's statement, the drawing of this sitting (or the pad) and Sign. A page button with class `fs-turn-autostart` opens that window at once when it was pressed in the last 30 seconds.
- NEW: signer states with a key `sigline.page.N` are read (their kind comes from the state's `kind`); a state may carry `statement`.
- The staff-started walk (`turnStart` = trigger) is unchanged: it still hides the document while drawing and ends with Finish.
- CHANGE (designer, Check): a signer without a signature box reads "has no signature box on the template. Every signer needs one before the template can be published." (publish rule of 12/4), no longer "will print on the Signatures page at the end".
- FIX: "Draw a new signature" in the bar opens empty pads (the old drawing stayed on the pad and new strokes went on top of it). Cancel keeps the earlier drawing.
- CHANGE: when the signature of this sitting is kept and only the initials are missing (an earlier document had none), the window is "Draw your initials" with the initials pad alone and "Use these initials". It showed both pads under "Draw your signature".
- No widget XML change.

# Release Notes

## 0.10.7 - 2026-12-03

- CHANGE (designer wording, with FormStudioBuilder 0.20.0): what the designer builds is a "template". Check template (was Check form), "Nothing to fix. The template is ready to publish.", the field list heading "On this template", the toolbox group and the field list's sub line "Template content" (was Form content), "Nothing on the template yet. Prints on the Signatures page.", the signer Check messages ("has no place on the template", "a signer this template no longer has"), and the field-layout download tooltip ("to copy it to another template"). Text about filling in keeps "form": the Preview button ("Fill in the form as staff or a client would"), "Shown on the form exactly as the client's record has it" and the signature pad notice. No XML change.

## 0.10.6 - 2026-12-03

- FIX (designer): a tool's tooltip opens under the tool, inside the toolbox. It opened to the right of the panel, where the panel's clipping hid it (only a dark sliver showed). No XML change.

## 0.10.5 - 2026-12-03

- CHANGE (designer): the toolbox panel matches Form Studio's (FormStudioBuilder 0.18.2): 240 px wide (was 190, "Anyone, not tracked" was cut off), light card with 12 px corners and padding, the same font. No XML change.

## 0.10.4 - 2026-12-01

- CHANGE (designer): Check form moved from the toolbar to the right end of the hint line under it, so the toolbar (Design | Preview, Template, View, Edit) stays on one line when the side panels are open. Two lines above the page: toolbar, hint + Check form.
- CHANGE (Preview): the page box in the toolbar is narrow (48px), like the designer's.
- No widget XML change.

## 0.10.3 - 2026-12-01

Bill, 12/1: "can we stick it somewhere else so we don't lose more vertical space. Ideally condense most of this to one line or at least 2 lines" (and the same in Form Studio, FormStudioBuilder 0.17.2).

- CHANGE (designer): Design | Preview is the first item of the toolbar line (Template, View, Edit), and Check form moved to the right end of that line; its row of its own is gone. The hint line below now also carries "N signature boxes are not tracked. Select it" (was a bar of its own). Designer: two lines above the page instead of four.
- CHANGE (Preview): the switch, Desktop | Phone width, Start again and "Sample data, not saved" (details in its tooltip) lead the viewer's own toolbar line (page, zoom, required fields): one line. Phone width now caps the pages at 390px and keeps the toolbar full width.
- No widget XML change.

## 0.10.2 - 2026-12-01

Bill, 12/1: "Form Studio has a preview, but the PDF form page doesn't."

- NEW (designer): a Design | Preview switch above the canvas, the same head as Form Studio's designer. Preview shows the PDF form as the person filling it in sees it: the viewer on the template being designed (unsaved changes included), with every question, date, dropdown, checkbox and signer place working, and client data filled from the token list's examples (`tokenCatalogSampleAttr`, the samples the token picker already shows). Desktop | Phone width (the pages fit a 390px frame like on a phone) and Start again (empties every answer) sit beside it, with the note "Sample client data from the token list. Nothing you type or sign here is saved."
- Preview never writes: no Data JSON attribute value, no Save, On change or turn action runs, and the designer's keyboard shortcuts are off while it shows. Design brings back the designer as it was (same selection, same undo history).
- No widget XML change.

## 0.10.1 - 2026-11-30

- FIX (designer): while placing, only one hint shows: the placing row ("Placing <signer> <tool>. Click the page to place it. Esc stops placing."), which follows Placing for. The generic "Placing <tool>. Click the page to place." line above it is gone (it repeated the hint and could name the wrong signer). The shortcuts line still shows when no tool is picked and shortcut hints are on.
- No widget XML change.

## 0.10.0 - 2026-11-30

One toolbox for both designers, empty places say why, "Ready to sign?" first, and real shapes (decided by Bill 11/30; Form Studio 0.16.0 builds the same).

- Palette (designer): "Find a tool…" search at the top (matches a tool's name, its group and its earlier name: Select finds Dropdown, Date field finds Date, Check box finds Checkbox, Radio finds Radio buttons, Paragraph finds Fixed text, Divider finds Line; "No tools match your search." when nothing does; Client data items are searched too). Groups in the shared order: Placing for, Fills in, Signs, Form content, Client data, Pages. Fills in: Text field, Date (was Date field), Time (page setting), Dropdown (was Select), Radio buttons (was Radio), Checkbox (was Check box). Form content: Fixed text, Line, Table, Rectangle, Circle, Link, then the page-setting tools (Image, Signature pad, QR code, Barcode, Wide barcode). "Text with client data" moved to the Client data group (it stays under Form content when no client data catalog is bound). Placing for, its default and every showPaletteTool* setting are unchanged. Names only: tool ids, field types, keys and seed labels are as before, so a placed field is stored exactly as in 0.9.0. The inspector Type list and the field list say Text field, Dropdown, Radio buttons, Checkbox, Date.
- Shapes: Line, Rectangle and Circle draw their shape on the designer canvas and in the viewer (they used to show as labelled text boxes and take typed text in the viewer; Heather 11/30: "I don't see a circle"). Nothing new is stored: a text field keyed line_n / box_n / circle_n is a shape, the same rule as the finished PDF (GenerateFlattenedPdfImpl.shapeOf, which now draws them too). A shape is never a required answer. A line taller than wide is drawn upright. Renaming such a field's key turns it back into a text field.
- Empty places say why (viewer): once nobody can sign a place any more, an empty place shows a reason in small grey italic text instead of a prompt or a blank: "Not signed" (a signature box that belongs to no signer, after drafting; a signer the document has no line for; a signed line whose signature place is empty; an open line when no line has its turn any more), "Waived" (a waived line, also its date / name / title), "Not initialed" (a signed line's initials place left empty). No word while drafting (no signer rows), with Sign like paper ("__paper"), for a signed line's empty date / name / title, or for a line that still has or will get a turn (that place keeps its prompt and fading). Same rule as Form Studio and the finished PDF (OverlayDocuments.emptyPlaceReasons).
- Guided turn: a turn that starts by itself (turnStart auto: client signing mode, portal) first shows the bar "Ready to sign{, name}?" / "Read the document first. N to fill in · N to initial · N to sign." with "Start signing", which opens the draw step. A staff-started turn (".pdf-turn-start", turnStart trigger) still goes straight to drawing. The bar carries the turn-bar class, so the pages' one-bar CSS applies as before.
- No widget XML change.

## 0.9.0 - 2026-11-20

Signers, places and steps (see src/signers.ts).

- Designer: "Placing for" picker; palette grouped into Signs (Signature, Initials, Date signed, Printed name), Fills in and Form content; places carry the colour of their signer; the list and the inspector show signer and kind, never a key; Shift+click selects several places, "Move to" gives them to a signer; "Check form".
- New field keys: `<signer>.initials.<k>`. New field property `owner` (a signer key): the field is filled in by that signer during their turn.
- Viewer: places in signer colour, later steps faded; signer states come from the `__lines` member of the token context.
- Guided turn (new properties `turnFor`, `onTurnFinish` with action variables signature, initials, places, answers): draw once, tap each place, Finish.

## 0.8.1 - 2026-11-19

- Palette: the tool "Signature field" is now called "Signature line" (caption and tooltip only; no XML property change).

## 0.8.0 - 2026-11-13

### PDF form documents in Form Studio
- Signature-line fields: a field whose key starts with `sigline.` (`sigline.client`, `sigline.staff`, `sigline.other`, a second line `sigline.staff.2`, and the text keys `.name`, `.date`, `.title`) belongs to the document's signature lines. In the viewer it is read-only, shows the signature (or text) from the token context once the line is signed, is never written to Data JSON and never counts as a missing required field.
- Viewer on a read-only Data JSON attribute (read-only data view, no write access): fields are shown but cannot be changed.
- No XML property change.

## 0.7.3 - 2026-11-12

### Fixes
- SigWeb: touch devices (no hover, coarse pointer: iPads, phones) never load or probe SigWeb and show no SigWeb message. Elsewhere, a failed SigWeb start on open is silent; the red alert appears only when the user starts a pad signature and the pad cannot be started. Behaviour with a working pad is unchanged.

## 0.2.0 - 2026-07-13

### Highlights
- **Mendix 11.12 compatibility:** fixed base-PDF loading by awaiting `mx.data.getDocumentUrl`, resolving documents that failed to render on newer runtimes.
- **Import Template** toolbar button: load an existing template JSON directly into the Designer.
- **Replace PDF** toolbar button: swap the underlying base PDF without rebuilding the template.
- Added a configurable **header checkbox** field/control.

### Maintenance
- Normalized all text files to LF line endings and added `.gitattributes` (`eol=lf`) to keep diffs clean across platforms.
- Merged the `Release-2026-02-23` line into `main`.
- Build artifacts (`dist/`) are now tracked in the repository, and the `dist/0.2.0` MPK is attached to this release.

## 0.1.13 - 2026-04-01

### Fixes
- Added viewer-only required-field validation on Save so configured required fields must be filled before a template can be saved.
- Kept Viewer and Read-only mode on a shared scrollable-document layout with a sticky toolbar for modal use.
- Eliminated Java action drift by converting `GenerateFlattenedPdfDelegate` into a thin wrapper that delegates to `GenerateFlattenedPdf`.
- Improved viewer date/time behavior:
  - time-only date formats now use a time input path
  - date+time formats now use text input to avoid browser datetime rendering inconsistencies
- Improved datasource key type mapping:
  - `DateTime`/`Time` now map to `date` field type
  - mapped date fields now receive a default format based on source datatype (`MM/dd/yyyy`, `HH:mm`, or `MM/dd/yyyy HH:mm`)
- Preserved multiline text intent in flattened output by keeping line breaks during bounded text layout.

## 0.1.10 - 2026-02-20

### Highlights
- Simplified finalization flow to a single action by removing `FinalizePdfToFlattened` from the module/docs.
- Flattened PDF renderer now honors field appearance styling (`textColor`, `backgroundColor`, and `transparentBackground`) instead of always defaulting to black text on white.

### Technical Changes
- Removed `mendix-module/Document/javasource/document/actions/FinalizePdfToFlattened.java`.
- Updated `Document.GenerateFlattenedPdf` rendering path to:
  - apply configured text color when drawing text and labels
  - apply configured background color when clearing field content areas
  - keep transparent fields unfilled when `transparentBackground = true`
- Updated READMEs to document the single-step `GenerateFlattenedPdf` finalization architecture.

## 0.1.9 - 2026-02-20

### Highlights
- Hardened Java flattening for date/time formats so `date` fields with time-only (`HH:mm`) or datetime patterns no longer fail formatting.
- Synchronized signature/image payload extraction behavior across generation paths to reduce runtime inconsistencies.

### Technical Changes
- Updated `Document.GenerateFlattenedPdf` date/time parsing and formatter handling for:
  - date-only patterns
  - time-only patterns
  - datetime patterns
- Updated `Document.GenerateFlattenedPdfDelegate` with matching parser/formatter logic to keep behavior aligned (this was before the later thin-wrapper refactor noted in Unreleased).

## Initial Release

### Highlights
- Added Mendix pluggable widget: `PdfTemplateDesigner`.
- Implemented PDF.js script/worker URL configuration with text-template support.
- Added drag/drop, click-to-place, page thumbnails, quick page jump, alignment guides, and snap-to-grid.
- Added field editor with text/checkbox/date/signature support and JSON persistence.
- Added undo/redo, duplicate, delete, and keyboard nudging behavior.

### New Configuration Options
- `Show shortcut hints` (Behavior): show/hide shortcut help text.
- `Enable keyboard shortcuts` (Behavior): enable/disable keyboard shortcuts.
- `On change` (Actions): trigger a microflow/nanoflow when template JSON changes.
- `On save` (Actions): trigger a microflow/nanoflow from Save JSON.

### Module Assets
- Included Mendix module guidance and Java action stub for flattened PDF generation.
