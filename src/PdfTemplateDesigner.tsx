import { loadSharedPdfjs } from "./sharedPdfjs";
import {
  createElement,
  Fragment,
  ReactElement,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import type {
  ChangeEvent as ReactChangeEvent,
  DragEvent as ReactDragEvent,
  PointerEvent as ReactPointerEvent
} from "react";
import type { CSSProperties } from "react";
import type {
  ActionValue,
  DynamicValue,
  EditableValue,
  IconValue,
  ListAttributeValue,
  ListExpressionValue,
  ListValue
} from "mendix";
import { Big } from "big.js";
import "./ui/PdfTemplateDesigner.css";

import {
  KIND_LABEL,
  LineState,
  PART_LABEL,
  PART_LABEL_LOWER,
  SignerRef,
  checkForm,
  describeSignerPlaces,
  nextInitialsKey,
  parseLineStates,
  parsePlaceKey,
  placeIdOf,
  recallTurnInk,
  rememberTurnInk,
  signerKindOfKey,
  signersFromKeyOptions,
  turnAutoStartAsked,
  turnInkOwner
} from "./signers";

interface PdfDesignerCoreDataSourceItem {
  templateJsonAttr?: EditableValue<string>;
  dataJsonAttr?: EditableValue<string>;
  fieldKeySchemaJsonAttr?: EditableValue<string>;
  tokenContextJsonAttr?: EditableValue<string>;
  basePdfSource?: ListValue;
  onChangeAction?: ActionValue;
  onSaveAction?: ActionValue;
}

export interface PdfDesignerCoreProps {
  name: string;
  class: string;
  style?: CSSProperties;
  tabIndex?: number;
  dataSource?: PdfDesignerCoreDataSourceItem[];
  fieldKeySourceMode?: "manual" | "datasource" | "json";
  fieldKeyOptionsSource?: ListValue;
  fieldKeyOptionAttribute?: ListAttributeValue<string | Big>;
  tokenCatalogSource?: ListValue;
  tokenCatalogKeyAttr?: ListAttributeValue<string>;
  tokenCatalogLabelAttr?: ListAttributeValue<string>;
  tokenCatalogKindAttr?: ListAttributeValue<string>;
  tokenCatalogSampleAttr?: ListAttributeValue<string>;
  clientQuestionsSource?: ListValue;
  clientQuestionNameAttr?: ListAttributeValue<string>;
  clientQuestionLabelAttr?: ListAttributeValue<string>;
  clientQuestionTypeAttr?: ListAttributeValue<string>;
  clientQuestionChoicesAttr?: ListAttributeValue<string>;
  clientQuestionKpiExpr?: ListExpressionValue<string>;
  paletteTokenKeys?: string;
  pdfJsWorkerUrl?: DynamicValue<string>;
  pdfJsScriptUrl?: DynamicValue<string>;
  sigWebScriptUrl?: DynamicValue<string>;
  showShortcutHints?: boolean;
  enableKeyboardShortcuts?: boolean;
  showFieldProperties?: boolean;
  showPaletteSection?: boolean;
  showFieldsSection?: boolean;
  showPagesSection?: boolean;
  showPropertyKey?: boolean;
  showPropertyLabel?: boolean;
  showPropertyShowLabel?: boolean;
  showPropertyType?: boolean;
  showPropertyPage?: boolean;
  showPropertyPosition?: boolean;
  showPropertySize?: boolean;
  showPropertyFontSize?: boolean;
  showPropertyAlignment?: boolean;
  showPropertyRequired?: boolean;
  showPropertyDuplicateAction?: boolean;
  showPropertyDeleteAction?: boolean;
  showHeaderCheckbox?: boolean;
  headerCheckboxAttribute?: EditableValue<boolean>;
  headerCheckboxLabel?: string;
  headerCheckboxShowLabel?: boolean;
  headerCheckboxVisible?: DynamicValue<boolean>;
  headerCheckboxEditable?: DynamicValue<boolean>;
  headerCheckboxOnChangeAction?: ActionValue;
  showSaveButton?: boolean;
  saveButtonText?: string;
  saveButtonTooltip?: string;
  saveButtonIcon?: IconValue;
  saveButtonRenderMode?: "button" | "link";
  saveButtonStyle?:
    | "default"
    | "primary"
    | "success"
    | "info"
    | "warning"
    | "danger"
    | "link";
  saveButtonTabIndex?: number;
  saveButtonVisible?: DynamicValue<boolean>;
  saveButtonEnabled?: boolean;
  saveButtonAction?: ActionValue;
  showPrintButton?: boolean;
  showImportTemplateButton?: boolean;
  showReplacePdfButton?: boolean;
  showCustomActionButton1?: boolean;
  customActionButton1Text?: string;
  customActionButton1Tooltip?: string;
  customActionButton1Icon?: IconValue;
  customActionButton1RenderMode?: "button" | "link";
  customActionButton1Style?:
    | "default"
    | "primary"
    | "success"
    | "info"
    | "warning"
    | "danger"
    | "link";
  customActionButton1TabIndex?: number;
  customActionButton1Visible?: DynamicValue<boolean>;
  customActionButton1Enabled?: boolean;
  customActionButton1Action?: ActionValue;
  showCustomActionButton2?: boolean;
  customActionButton2Text?: string;
  customActionButton2Tooltip?: string;
  customActionButton2Icon?: IconValue;
  customActionButton2RenderMode?: "button" | "link";
  customActionButton2Style?:
    | "default"
    | "primary"
    | "success"
    | "info"
    | "warning"
    | "danger"
    | "link";
  customActionButton2TabIndex?: number;
  customActionButton2Visible?: DynamicValue<boolean>;
  customActionButton2Enabled?: boolean;
  customActionButton2Action?: ActionValue;
  showCustomActionButton3?: boolean;
  customActionButton3Text?: string;
  customActionButton3Tooltip?: string;
  customActionButton3Icon?: IconValue;
  customActionButton3RenderMode?: "button" | "link";
  customActionButton3Style?:
    | "default"
    | "primary"
    | "success"
    | "info"
    | "warning"
    | "danger"
    | "link";
  customActionButton3TabIndex?: number;
  customActionButton3Visible?: DynamicValue<boolean>;
  customActionButton3Enabled?: boolean;
  customActionButton3Action?: ActionValue;
  viewMode?: "designer" | "viewer" | "readOnly";
  pageLayout?: "continuous" | "single";
  requiredHighlight?: DynamicValue<boolean>;
  turnFor?: "none" | "client";
  onTurnFinish?: ActionValue;
  showPaletteToolText?: boolean;
  showPaletteToolMultiVariableText?: boolean;
  showPaletteToolSignature?: boolean;
  showPaletteToolTable?: boolean;
  showPaletteToolLine?: boolean;
  showPaletteToolBox?: boolean;
  showPaletteToolCircle?: boolean;
  showPaletteToolImage?: boolean;
  showPaletteToolLink?: boolean;
  showPaletteToolSignaturePad?: boolean;
  showPaletteToolQr?: boolean;
  showPaletteToolDate?: boolean;
  showPaletteToolTime?: boolean;
  showPaletteToolSelect?: boolean;
  showPaletteToolCheckbox?: boolean;
  showPaletteToolRadio?: boolean;
  showPaletteToolBarcode?: boolean;
  showPaletteToolBarcodeWide?: boolean;
}

type FieldType =
  | "text"
  | "checkbox"
  | "date"
  | "signature"
  | "multiVariableText"
  | "select"
  | "radio"
  | "image";
type FieldAlign = "left" | "center" | "right";
/** A shape placed with the Line, Rectangle or Circle tool: a text field that draws the shape and holds no value. */
type FieldShape = "" | "line" | "box" | "circle";
/* Those tools place text fields keyed line_1, box_2, circle_3 (keyBase + number). The key is what makes a field a
   shape, here and in the finished PDF (document.actions.GenerateFlattenedPdfImpl.shapeOf, the same rule). */
const SHAPE_KEY = /^(line|box|circle)_\d+$/;

/** The shape a field draws ("" = an ordinary field). */
function fieldShapeOf(field: { type: string; key: string }): FieldShape {
  if (field.type !== "text") {
    return "";
  }
  const match = SHAPE_KEY.exec(field.key || "");
  return match ? (match[1] as FieldShape) : "";
}

/** Classes of a shape field on the canvas and in the viewer; a line taller than wide is drawn upright (as in the PDF). */
function shapeClass(field: { type: string; key: string; w: number; h: number }): string {
  const shape = fieldShapeOf(field);
  return shape ? ` is-shape is-shape-${shape}${shape === "line" && field.h > field.w ? " is-shape-vertical" : ""}` : "";
}

type FieldOrientation = "horizontal" | "vertical";
type FieldKeySourceMode = "manual" | "datasource" | "json";
type ViewMode = "designer" | "viewer" | "readOnly";
type ToolbarButtonRenderMode = "button" | "link";
type ToolbarButtonStyle =
  | "default"
  | "primary"
  | "success"
  | "info"
  | "warning"
  | "danger"
  | "link";

interface KeyOption {
  value: string;
  label: string;
  dataType?: string;
  options?: string[];
}

interface ToolbarButtonConfig {
  key: string;
  visible: boolean;
  text: string;
  tooltip?: string;
  icon?: IconValue;
  className: string;
  tabIndex?: number;
  disabled: boolean;
  onClick: () => void;
}

interface TemplateField {
  id: string;
  key: string;
  label: string;
  variablesSampleData: string;
  format: string;
  options: string[];
  imageDataUrl: string;
  labelOrientation: FieldOrientation;
  optionsOrientation: FieldOrientation;
  showLabel: boolean;
  transparentBackground: boolean;
  textColor: string;
  backgroundColor: string;
  type: FieldType;
  page: number;
  x: number;
  y: number;
  w: number;
  h: number;
  fontSize: number;
  align: FieldAlign;
  required: boolean;
  /** signer key ("sigline.client") of the signer who fills this field in during their turn; "" = anyone while drafting */
  owner: string;
  /** FieldName of the client question (Az_Configuration.CustomFieldDefinition) this field answers; "" = a regular field */
  clientQuestion: string;
  /** Client data key ("client.city") this field starts with when the document opens (0.14.0, as Form Studio's
      prefillTokenKey); "" = a regular field. Staff can change the value; the change stays on the document. */
  prefillTokenKey: string;
}

type SerializedTemplateField = Omit<TemplateField, "id" | "owner" | "clientQuestion" | "prefillTokenKey"> & {
  owner?: string;
  clientQuestion?: string;
  prefillTokenKey?: string;
};

/* 0.14.0: one switch on a placed client data item, the same as Form Studio 0.30.0. Off: the item prints the client's
   value (a text with one {token}). On: it is a text or date field that starts with the client's value. */
const CLIENT_DATA_EDIT_LABEL = "Staff can change this on the document";
const CLIENT_DATA_SINGLE_TOKEN = /^\s*\{\s*([A-Za-z0-9_.-]+)\s*\}\s*$/;
/** The client data key a placed item prints, when the item is that one value and nothing else; "" otherwise. */
function clientDataTokenOfField(field: { type: string; variablesSampleData: string }): string {
  if (field.type !== "multiVariableText") {
    return "";
  }
  const match = CLIENT_DATA_SINGLE_TOKEN.exec(field.variablesSampleData || "");
  return match ? match[1] : "";
}
/** Why staff cannot be allowed to change this client data item on a document ("" when they can). */
function clientDataEditBlockedReason(tokenKey: string): string {
  // 0.30.0 / 0.14.0: the staff name values (OLA-2054) can be changed on a document too, e.g. "Completed by".
  if (
    !tokenKey.startsWith("client.") &&
    !tokenKey.startsWith("user.") &&
    tokenKey !== "doc.provider_name" &&
    tokenKey !== "doc.provider_signature_name"
  ) {
    return "This value is a date or a detail of the document, so there is nothing for staff to change. It always prints the current value.";
  }
  if (tokenKey === "client.record_id" || tokenKey === "client.chart_id" || tokenKey === "client.ssn_masked") {
    return "This value identifies the client, so it always prints as it is on the chart.";
  }
  return "";
}

/* Client questions: the customer's own questions (Admin Center > Client questions). A field linked to one stores the
   question's name as "clientQuestion"; publishing links the field snapshot row to the question and the answer is then
   reported with the intake answers to the same question. Same rule as the Form Studio designer. */
interface ClientQuestionEntry {
  name: string;
  label: string;
  /** normalized answer type: text, textarea, date, integer, decimal, boolean, singleselect, multipleselect */
  dataType: string;
  choices: string[];
  kpi: string;
}
function normalizeClientQuestionType(raw: unknown): string {
  return String(raw ?? "")
    .trim()
    .replace(/^_+/, "")
    .toLowerCase();
}
/* Same wording and tooltip as the Form Studio designer: keep the two alike. */
const CLIENT_QUESTION_INACTIVE_TIP =
  "This client question is switched off on the Client questions page, or it does not exist in this environment. The field stays on this template and keeps working. If the question is only switched off, answers are still reported with it; it just cannot be added to other fields. Switch it back on there, or unlink the field to make it a regular field.";

function clientQuestionTypeText(dataType: string): string {
  switch (dataType) {
    case "boolean":
      return "Yes / No";
    case "date":
      return "Date";
    case "integer":
      return "Whole number";
    case "decimal":
      return "Number";
    case "singleselect":
      return "Pick one";
    case "multipleselect":
      return "Pick several";
    case "textarea":
      return "Long text";
    default:
      return "Short text";
  }
}

interface TemplateDefinition {
  basePdf?: { fileId?: string };
  fields: SerializedTemplateField[];
  meta: { units: "pt"; createdWith: string; outputMode: "flattened" };
}

interface PdfjsViewport {
  width: number;
  height: number;
}

interface PdfjsRenderTask {
  promise: Promise<void>;
  cancel?: () => void;
}

interface PdfjsPageProxy {
  getViewport: (options: { scale: number }) => PdfjsViewport;
  render: (options: {
    canvasContext: CanvasRenderingContext2D;
    viewport: PdfjsViewport;
  }) => PdfjsRenderTask;
}

interface PdfjsDocumentProxy {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfjsPageProxy>;
  getFieldObjects?: () => Promise<Record<string, unknown>>;
}

interface LoadedImage {
  url: string;
  width: number;
  height: number;
}

interface PageSize {
  width: number;
  height: number;
}

interface DragState {
  fieldId: string;
  mode: "move" | "resize";
  startX: number;
  startY: number;
  startField: TemplateField;
  /** scroll position of the page area when the drag started (it may scroll while dragging) */
  startScrollTop: number;
  startScrollLeft: number;
}

/** walk9: how far the page area scrolls per tick while the pointer is within EDGE px of its top or bottom edge */
const DRAG_SCROLL_EDGE = 56;
const DRAG_SCROLL_STEP = 22;
function dragScrollStep(host: HTMLElement | null, clientY: number): number {
  if (!host) {
    return 0;
  }
  const rect = host.getBoundingClientRect();
  if (clientY < rect.top + DRAG_SCROLL_EDGE && host.scrollTop > 0) {
    return -DRAG_SCROLL_STEP;
  }
  if (clientY > rect.bottom - DRAG_SCROLL_EDGE && host.scrollTop + host.clientHeight < host.scrollHeight - 1) {
    return DRAG_SCROLL_STEP;
  }
  return 0;
}

interface GuideLine {
  axis: "x" | "y";
  value: number;
}

type ViewerFieldValue = string | boolean;

interface InlineSignatureCanvasProps {
  value?: string;
  width: number;
  height: number;
  onChange: (value: string) => void;
  onFocus?: (canvas: HTMLCanvasElement) => void;
  placeholderText?: string;
}

const DEFAULT_PAGE_SIZE: PageSize = { width: 612, height: 792 };
const SNAP_SIZE = 5;
const HISTORY_LIMIT = 100;
const ALIGN_TOLERANCE = 4;
const PALETTE_TYPE_DRAG_TYPE = "application/x-pdf-field-type";
/* Client data (tokens): catalog rows come from the tokenCatalogSource datasource
   (FormStudio.TokenDef). A token field is a multiVariableText whose content holds
   {token.key} placeholders; admins only ever see the catalog label. */
const TOKEN_TOOL_ID_PREFIX = "token:";
const TOKEN_FIELD_KEY_BASE = "tokenText";
const TOKEN_RECENT_STORAGE_KEY = "pdfTemplateDesigner.recentTokens";
const TOKEN_PLACEHOLDER_PATTERN = /\{\s*([^{}]+?)\s*\}/g;
type TokenKind = "client" | "doc" | "computed" | "other";
interface TokenCatalogEntry {
  sample: string;
  key: string;
  label: string;
  kind: TokenKind;
}
type TokenContentSegment =
  | { kind: "text"; value: string }
  | { kind: "token"; key: string };
function normalizeTokenKind(raw: unknown, key: string): TokenKind {
  const value = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  if (value === "client") {
    return "client";
  }
  if (value === "doc" || value === "document") {
    return "doc";
  }
  if (value === "computed" || value === "sys") {
    return "computed";
  }
  const prefix = key.split(".")[0].toLowerCase();
  if (prefix === "client") {
    return "client";
  }
  if (prefix === "doc") {
    return "doc";
  }
  if (prefix === "sys" || key.startsWith("__")) {
    return "computed";
  }
  return "other";
}
function parseTokenContentSegments(text: string): TokenContentSegment[] {
  const segments: TokenContentSegment[] = [];
  let last = 0;
  const source = text || "";
  TOKEN_PLACEHOLDER_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = TOKEN_PLACEHOLDER_PATTERN.exec(source)) !== null) {
    segments.push({ kind: "text", value: source.slice(last, match.index) });
    segments.push({ kind: "token", key: match[1].trim() });
    last = match.index + match[0].length;
  }
  segments.push({ kind: "text", value: source.slice(last) });
  return segments;
}
function serializeTokenContentSegments(segments: TokenContentSegment[]): string {
  return segments
    .map((segment) =>
      segment.kind === "token" ? `{${segment.key}}` : segment.value
    )
    .join("");
}
function contentHasTokens(text: string): boolean {
  TOKEN_PLACEHOLDER_PATTERN.lastIndex = 0;
  return TOKEN_PLACEHOLDER_PATTERN.test(text || "");
}
function appendTokenToContent(text: string, key: string): string {
  const base = text || "";
  const needsSpace = base.length > 0 && !/\s$/.test(base);
  return `${base}${needsSpace ? " " : ""}{${key}}`;
}
function readRecentTokenKeys(): string[] {
  try {
    const raw = window.localStorage.getItem(TOKEN_RECENT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch (_error) {
    return [];
  }
}
function rememberRecentTokenKey(key: string): string[] {
  const next = [key, ...readRecentTokenKeys().filter((item) => item !== key)].slice(0, 5);
  try {
    window.localStorage.setItem(TOKEN_RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch (_error) {
    /* storage unavailable: recents are a convenience only */
  }
  return next;
}
function tokenGlyph(kind: TokenKind): ReactElement {
  if (kind === "computed") {
    return (
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    );
  }
  if (kind === "doc") {
    return (
      <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M6 3h8l4 4v14H6z" />
        <path d="M9 12h6M9 16h6" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c0-4 4-6 8-6s8 2 8 6" />
    </svg>
  );
}
/** Shown (as a soft notice, not an error) when no Topaz pad is detected. The form stays fully usable. */
const SIGWEB_NO_PAD_MESSAGE =
  "No signature pad detected. You can still fill out this form. To capture a signature, plug in the Topaz pad, make sure SigWeb is running, and allow the browser's connection prompt if one appears.";
const SIGWEB_CAPTURE_FUNCTION_CANDIDATES = [
  "GetSigImageB64",
  "GetSigImageBase64",
  "GetSigImage"
];
let fieldIdCounter = 0;

const FIELD_DEFAULTS: Record<
  FieldType,
  Pick<TemplateField, "w" | "h" | "fontSize" | "align">
> = {
  text: { w: 180, h: 22, fontSize: 10, align: "left" },
  checkbox: { w: 16, h: 16, fontSize: 10, align: "center" },
  date: { w: 120, h: 20, fontSize: 10, align: "left" },
  signature: { w: 200, h: 30, fontSize: 10, align: "left" },
  multiVariableText: { w: 220, h: 28, fontSize: 10, align: "left" },
  select: { w: 160, h: 24, fontSize: 10, align: "left" },
  radio: { w: 160, h: 36, fontSize: 10, align: "left" },
  image: { w: 140, h: 90, fontSize: 10, align: "center" }
};
const DATE_FIELD_FORMAT_OPTIONS: Array<{ value: string; label: string }> = [
  { value: "MM/dd/yyyy", label: "MM/dd/yyyy (Date)" },
  { value: "HH:mm", label: "HH:mm (24h Time)" },
  { value: "MM/dd/yyyy HH:mm", label: "MM/dd/yyyy HH:mm (24h DateTime)" },
  { value: "MM/dd/yyyy hh:mm a", label: "MM/dd/yyyy hh:mm a (12h DateTime)" }
];
const DEFAULT_DATE_FIELD_FORMAT = DATE_FIELD_FORMAT_OPTIONS[0].value;
const DEFAULT_FIELD_TEXT_COLOR = "#111827";
const DEFAULT_FIELD_BACKGROUND_COLOR = "#ffffff";
const BUILTIN_COMPUTED_KEY_OPTIONS: KeyOption[] = [
  {
    value: "__currentDate",
    label: "__currentDate (alias __today)",
    dataType: "Date"
  },
  {
    value: "__currentTime",
    label: "__currentTime (alias __nowTime)",
    dataType: "Time"
  },
  {
    value: "__currentDateTime",
    label: "__currentDateTime (alias __now)",
    dataType: "DateTime"
  },
  {
    value: "__signature",
    label: "__signature (signature placeholder)",
    dataType: "Signature"
  }
];
const TOOL_RAIL_ITEMS: Array<{
  id: string;
  glyph: string;
  tooltip: string;
  label: string;
  type: FieldType;
  keyBase?: string;
  seedLabel?: string;
  seedVariablesSampleData?: string;
  format?: string;
  w?: number;
  h?: number;
  align?: FieldAlign;
  showLabel?: boolean;
  /** a place of the signer chosen under "Placing for" */
  place?: "signature" | "initials" | "date" | "name";
  /** earlier names of the tool, found by the palette search ("Select" finds Dropdown) */
  aliases?: string;
  /** a Client questions tool (0.14.0): the question the new field answers, and its choices */
  clientQuestion?: string;
  seedOptions?: string[];
  /** second line of the tool (the answer type of a client question) */
  sub?: string;
}> = [
  {
    id: "text",
    type: "text",
    glyph: "T",
    tooltip: "Text field",
    label: "Text field",
    keyBase: "text",
    aliases: "Text input"
  },
  {
    id: "multiVariableText",
    type: "multiVariableText",
    glyph: "MVT",
    tooltip: "Text with client data (fills itself)",
    label: "Text with client data",
    keyBase: "multiVariableText",
    seedLabel: "Multi-variable text",
    w: 220,
    h: 28
  },
  {
    id: "fixedText",
    type: "multiVariableText",
    glyph: "FX",
    tooltip: "Fixed text (output-only: section headers, instructions)",
    label: "Fixed text",
    keyBase: "fixedText",
    aliases: "Paragraph",
    seedLabel: "",
    seedVariablesSampleData: "Fixed text - edit this in Content",
    showLabel: false,
    w: 260,
    h: 22
  },
  {
    id: "tokenText",
    type: "multiVariableText",
    glyph: "TK",
    tooltip: "Token (output-only: resolved from client/document data, not editable when filling)",
    label: "Token",
    keyBase: "tokenText",
    seedLabel: "",
    seedVariablesSampleData: "{client.full_name}",
    showLabel: false,
    w: 220,
    h: 22
  },
  {
    id: "signature",
    type: "signature",
    glyph: "SIG",
    tooltip: "Signature of the signer chosen under Placing for",
    label: "Signature",
    keyBase: "signature",
    place: "signature"
  },
  {
    id: "sigInitials",
    type: "signature",
    glyph: "INI",
    tooltip: "Initials of the signer chosen under Placing for",
    label: "Initials",
    keyBase: "initials",
    place: "initials",
    w: 36,
    h: 18
  },
  {
    id: "sigDate",
    type: "text",
    glyph: "DT",
    tooltip: "Date signed: fills itself when the signer signs",
    label: "Date signed",
    keyBase: "dateSigned",
    place: "date",
    showLabel: false,
    w: 110,
    h: 18
  },
  {
    id: "sigName",
    type: "text",
    glyph: "NM",
    tooltip: "Printed name: fills itself when the signer signs",
    label: "Printed name",
    keyBase: "printedName",
    place: "name",
    showLabel: false,
    w: 170,
    h: 18
  },
  {
    id: "table",
    type: "text",
    glyph: "TB",
    tooltip: "Table",
    label: "Table",
    keyBase: "table",
    seedLabel: "Table",
    w: 220,
    h: 28
  },
  {
    id: "line",
    type: "text",
    glyph: "LN",
    tooltip: "Line",
    label: "Line",
    keyBase: "line",
    seedLabel: "Line",
    aliases: "Divider",
    w: 180,
    h: 12
  },
  {
    id: "box",
    type: "text",
    glyph: "BOX",
    tooltip: "Rectangle",
    label: "Rectangle",
    keyBase: "box",
    seedLabel: "Rectangle",
    aliases: "Box",
    w: 140,
    h: 80
  },
  {
    id: "circle",
    type: "text",
    glyph: "O",
    tooltip: "Circle",
    label: "Circle",
    keyBase: "circle",
    seedLabel: "Circle",
    w: 64,
    h: 64,
    align: "center"
  },
  {
    id: "image",
    type: "image",
    glyph: "IMG",
    tooltip: "Image",
    label: "Image",
    keyBase: "image",
    seedLabel: "Image",
    w: 140,
    h: 90
  },
  {
    id: "link",
    type: "text",
    glyph: "LNK",
    tooltip: "Link",
    label: "Link",
    keyBase: "link",
    seedLabel: "Link",
    w: 180,
    h: 22
  },
  {
    id: "signaturePad",
    type: "signature",
    glyph: "SG",
    tooltip: "Signature pad",
    label: "Signature pad",
    keyBase: "signaturePad"
  },
  {
    id: "qr",
    type: "text",
    glyph: "QR",
    tooltip: "QR code",
    label: "QR code",
    keyBase: "qr",
    seedLabel: "QR Code",
    w: 86,
    h: 86,
    align: "center"
  },
  {
    id: "date",
    type: "date",
    glyph: "CAL",
    tooltip: "Date",
    label: "Date",
    keyBase: "date",
    aliases: "Date field"
  },
  {
    id: "time",
    type: "date",
    glyph: "CLK",
    tooltip: "Time",
    label: "Time",
    aliases: "Time field",
    keyBase: "time",
    seedLabel: "Time",
    format: "HH:mm",
    w: 120,
    h: 20
  },
  {
    id: "select",
    type: "select",
    glyph: "SEL",
    tooltip: "Dropdown",
    label: "Dropdown",
    keyBase: "select",
    aliases: "Select",
    seedLabel: "Select",
    w: 140,
    h: 24
  },
  {
    id: "checkbox",
    type: "checkbox",
    glyph: "CHK",
    tooltip: "Checkbox",
    label: "Checkbox",
    keyBase: "checkbox",
    aliases: "Check box"
  },
  {
    id: "radio",
    type: "radio",
    glyph: "RAD",
    tooltip: "Radio buttons",
    label: "Radio buttons",
    keyBase: "radio",
    aliases: "Radio, Radio group",
    seedLabel: "Radio",
    w: 160,
    h: 36
  },
  {
    id: "barSmall",
    type: "text",
    glyph: "BAR",
    tooltip: "Barcode",
    label: "Barcode",
    keyBase: "barcode",
    seedLabel: "Barcode",
    w: 160,
    h: 24,
    align: "center"
  },
  {
    id: "barWide",
    type: "text",
    glyph: "BAR2",
    tooltip: "Wide barcode",
    label: "Wide barcode",
    keyBase: "barcodeWide",
    seedLabel: "Wide Barcode",
    w: 220,
    h: 24,
    align: "center"
  }
];
/* Palette groups: what a signer signs, what someone fills in, and plain form content. */
const TOOL_GROUP_SIGNS = ["signature", "sigInitials", "sigDate", "sigName"];
const TOOL_GROUP_FILLS = ["text", "date", "time", "select", "radio", "checkbox"];
/* Form content in palette order; "Text with client data" sits under Client data when the client data catalog is there. */
const TOOL_GROUP_CONTENT = ["fixedText", "line", "table", "box", "circle", "link", "image", "signaturePad", "qr", "barSmall", "barWide", "multiVariableText", "tokenText"];
const FILL_FIELD_TYPES: FieldType[] = ["checkbox", "text", "date", "select", "radio"];
const ANYONE_LABEL = "Anyone, not tracked";
const TOOL_VISIBILITY_PROP_BY_ID: Record<string, keyof PdfDesignerCoreProps> = {
  text: "showPaletteToolText",
  multiVariableText: "showPaletteToolMultiVariableText",
  signature: "showPaletteToolSignature",
  sigInitials: "showPaletteToolSignature",
  sigDate: "showPaletteToolSignature",
  sigName: "showPaletteToolSignature",
  table: "showPaletteToolTable",
  line: "showPaletteToolLine",
  box: "showPaletteToolBox",
  circle: "showPaletteToolCircle",
  image: "showPaletteToolImage",
  link: "showPaletteToolLink",
  signaturePad: "showPaletteToolSignaturePad",
  qr: "showPaletteToolQr",
  date: "showPaletteToolDate",
  time: "showPaletteToolTime",
  select: "showPaletteToolSelect",
  checkbox: "showPaletteToolCheckbox",
  radio: "showPaletteToolRadio",
  barSmall: "showPaletteToolBarcode",
  barWide: "showPaletteToolBarcodeWide"
};

function toNumber(value: unknown, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function createFieldId(): string {
  fieldIdCounter += 1;
  return `field_${fieldIdCounter}`;
}

function isFieldType(value: unknown): value is FieldType {
  return (
    value === "text" ||
    value === "checkbox" ||
    value === "date" ||
    value === "signature" ||
    value === "multiVariableText" ||
    value === "select" ||
    value === "radio" ||
    value === "image"
  );
}

function normalizeFieldTypeInput(value: unknown): FieldType | undefined {
  if (isFieldType(value)) {
    return value;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  const normalized = value.trim().toLowerCase();
  if (
    normalized === "multivariabletext" ||
    normalized === "multi_variable_text" ||
    normalized === "multi-variable-text"
  ) {
    return "multiVariableText";
  }
  if (
    normalized === "text" ||
    normalized === "checkbox" ||
    normalized === "date" ||
    normalized === "signature" ||
    normalized === "select" ||
    normalized === "radio" ||
    normalized === "image"
  ) {
    return normalized as FieldType;
  }
  return undefined;
}

function isAlign(value: unknown): value is FieldAlign {
  return value === "left" || value === "center" || value === "right";
}

function isFieldOrientation(value: unknown): value is FieldOrientation {
  return value === "horizontal" || value === "vertical";
}

function isFieldKeySourceMode(value: unknown): value is FieldKeySourceMode {
  return value === "manual" || value === "datasource" || value === "json";
}

function normalizeFieldFormat(type: FieldType, value: unknown): string {
  const text = typeof value === "string" ? value.trim() : "";
  if (type === "date") {
    return text || DEFAULT_DATE_FIELD_FORMAT;
  }
  return text;
}

function isViewMode(value: unknown): value is ViewMode {
  return value === "designer" || value === "viewer" || value === "readOnly";
}

function normalizeViewMode(value: unknown): ViewMode {
  if (isViewMode(value)) {
    return value;
  }

  const text = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (text === "readonly" || text === "read-only" || text === "read_only") {
    return "readOnly";
  }
  if (text === "viewer") {
    return "viewer";
  }
  return "designer";
}

function normalizeToolbarButtonRenderMode(
  value: unknown
): ToolbarButtonRenderMode {
  return value === "link" ? "link" : "button";
}

function normalizeToolbarButtonStyle(value: unknown): ToolbarButtonStyle {
  if (
    value === "primary" ||
    value === "success" ||
    value === "info" ||
    value === "warning" ||
    value === "danger" ||
    value === "link"
  ) {
    return value;
  }
  return "default";
}

function resolveBooleanProperty(
  value: DynamicValue<boolean> | boolean | undefined,
  fallback: boolean
): boolean {
  if (typeof value === "boolean") {
    return value;
  }
  if (!value) {
    return fallback;
  }
  const dynamicValue = value as any;
  if (dynamicValue.status === "available") {
    return Boolean(dynamicValue.value);
  }
  return fallback;
}

function getToolbarButtonClassName(
  renderMode: ToolbarButtonRenderMode,
  style: ToolbarButtonStyle
): string {
  const classes = [
    "pdf-template-designer__button",
    "pdf-template-designer__toolbar-action"
  ];
  const resolvedStyle =
    renderMode === "link" ? "link" : style === "default" ? "" : style;
  if (resolvedStyle) {
    classes.push(`pdf-template-designer__button--${resolvedStyle}`);
  }
  return classes.join(" ");
}

function renderToolbarButtonIcon(
  icon: IconValue | undefined
): ReactElement | null {
  if (!icon) {
    return null;
  }

  if (
    (icon as any).type === "image" &&
    typeof (icon as any).iconUrl === "string"
  ) {
    return (
      <img
        className="pdf-template-designer__toolbar-button-icon-image"
        src={(icon as any).iconUrl}
        alt=""
        aria-hidden="true"
      />
    );
  }

  if (
    ((icon as any).type === "glyph" || (icon as any).type === "icon") &&
    typeof (icon as any).iconClass === "string"
  ) {
    return (
      <span
        className={`pdf-template-designer__toolbar-button-icon ${
          (icon as any).iconClass
        }`}
        aria-hidden="true"
      />
    );
  }

  return null;
}

function normalizeStatus(
  value: unknown
): "available" | "loading" | "unavailable" {
  const text = typeof value === "string" ? value.toLowerCase() : "";
  if (text === "available") {
    return "available";
  }
  if (text === "loading") {
    return "loading";
  }
  return "unavailable";
}

function toTrimmedString(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).trim();
}

function toObjectId(value: unknown): string | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? trimmed : undefined;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    return String(value);
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  const asRecord = value as Record<string, unknown>;
  if (asRecord && typeof asRecord === "object") {
    return toObjectId(asRecord.id);
  }
  return undefined;
}

function resolveContextObjectId(
  item: PdfDesignerCoreDataSourceItem | undefined
): string | undefined {
  if (!item) {
    return undefined;
  }
  const record = item as unknown as Record<string, unknown>;
  const directId = toObjectId(record.id);
  if (directId) {
    return directId;
  }
  const nestedCandidates = [
    record.value,
    record.object,
    record.obj,
    record._object
  ];
  for (const candidate of nestedCandidates) {
    const nestedId = toObjectId(candidate);
    if (nestedId) {
      return nestedId;
    }
  }
  return undefined;
}

function resolveFirstDatasourceObjectId(
  source?: ListValue
): string | undefined {
  if (
    !source ||
    normalizeStatus((source as any).status) !== "available" ||
    !source.items ||
    source.items.length === 0
  ) {
    return undefined;
  }
  return toObjectId(source.items[0]);
}

function mapDataTypeToFieldType(dataType?: string): FieldType | undefined {
  if (!dataType) {
    return undefined;
  }

  const normalized = dataType.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }
  if (normalized.includes("signature")) {
    return "signature";
  }
  if (
    normalized.includes("image") ||
    normalized.includes("photo") ||
    normalized.includes("picture")
  ) {
    return "image";
  }
  if (normalized.includes("multivariable")) {
    return "multiVariableText";
  }
  if (normalized.includes("boolean")) {
    return "checkbox";
  }
  if (normalized.includes("enum")) {
    return "select";
  }
  if (
    normalized.includes("datetime") ||
    normalized.includes("timestamp") ||
    normalized.includes("time")
  ) {
    return "date";
  }
  if (normalized.includes("date")) {
    return "date";
  }
  return undefined;
}

function mapDataTypeToDateFormat(dataType?: string): string | undefined {
  if (!dataType) {
    return undefined;
  }
  const normalized = dataType.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }
  if (normalized.includes("datetime") || normalized.includes("timestamp")) {
    return "MM/dd/yyyy HH:mm";
  }
  if (normalized.includes("time") && !normalized.includes("date")) {
    return "HH:mm";
  }
  if (normalized.includes("date")) {
    return DEFAULT_DATE_FIELD_FORMAT;
  }
  return undefined;
}

function normalizeOptionStrings(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const seen = new Set<string>();
  const options: string[] = [];
  for (const item of value) {
    if (item === null || item === undefined) {
      continue;
    }
    let text = "";
    if (
      typeof item === "string" ||
      typeof item === "number" ||
      typeof item === "boolean"
    ) {
      text = String(item).trim();
    } else if (typeof item === "object") {
      const record = item as Record<string, unknown>;
      text = toTrimmedString(record.label ?? record.value ?? record.key);
    }
    if (!text || seen.has(text)) {
      continue;
    }
    seen.add(text);
    options.push(text);
  }
  return options;
}

function defaultOptionsForFieldType(type: FieldType): string[] {
  if (type === "select" || type === "radio") {
    return ["option1", "option2"];
  }
  return [];
}

function defaultLabelOrientationForFieldType(
  _type: FieldType
): FieldOrientation {
  return "horizontal";
}

function defaultOptionsOrientationForFieldType(
  type: FieldType
): FieldOrientation {
  return type === "radio" ? "vertical" : "horizontal";
}

function supportsTransparentBackground(type: FieldType): boolean {
  return (
    type === "text" ||
    type === "date" ||
    type === "multiVariableText" ||
    type === "select" ||
    type === "radio"
  );
}

function normalizeHexColor(value: unknown, fallback: string): string {
  const fallbackHex = /^#[0-9a-fA-F]{6}$/.test(fallback)
    ? fallback.toLowerCase()
    : "#000000";
  if (typeof value !== "string") {
    return fallbackHex;
  }
  const trimmed = value.trim();
  const fullHex = /^#[0-9a-fA-F]{6}$/.exec(trimmed);
  if (fullHex) {
    return fullHex[0].toLowerCase();
  }
  const shortHex = /^#[0-9a-fA-F]{3}$/.exec(trimmed);
  if (shortHex) {
    const digits = shortHex[0].slice(1).split("");
    return `#${digits.map((char) => `${char}${char}`).join("")}`.toLowerCase();
  }
  return fallbackHex;
}

function normalizeBackgroundColor(value: unknown, fallback: string): string {
  if (
    typeof value === "string" &&
    value.trim().toLowerCase() === "transparent"
  ) {
    return "transparent";
  }
  return normalizeHexColor(value, fallback);
}

function colorPickerValue(color: string, fallback: string): string {
  if (color === "transparent") {
    return normalizeHexColor(fallback, fallback);
  }
  return normalizeHexColor(color, fallback);
}

function areStringArraysEqual(left: string[], right: string[]): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}

function isEnumerationDataType(dataType?: string): boolean {
  if (!dataType) {
    return false;
  }
  return dataType.toLowerCase().includes("enum");
}

function isEnumerationKeyOption(option?: KeyOption): boolean {
  if (!option) {
    return false;
  }
  return (
    isEnumerationDataType(option.dataType) ||
    Boolean(option.options && option.options.length > 0)
  );
}

function dedupeKeyOptions(options: KeyOption[]): KeyOption[] {
  const seen = new Set<string>();
  const result: KeyOption[] = [];
  for (const option of options) {
    if (!option.value || seen.has(option.value)) {
      continue;
    }
    seen.add(option.value);
    result.push(option);
  }
  return result;
}

function withComputedKeyOptions(options: KeyOption[]): KeyOption[] {
  return dedupeKeyOptions([...options, ...BUILTIN_COMPUTED_KEY_OPTIONS]);
}

function normalizeSchemaPropertyType(value: unknown): string | undefined {
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized || undefined;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item !== "string") {
        continue;
      }
      const normalized = item.trim().toLowerCase();
      if (!normalized || normalized === "null") {
        continue;
      }
      return normalized;
    }
  }
  return undefined;
}

function parseOneOfEnumOptions(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const options: string[] = [];
  for (const item of value) {
    if (item === null || item === undefined) {
      continue;
    }
    if (
      typeof item === "string" ||
      typeof item === "number" ||
      typeof item === "boolean"
    ) {
      options.push(String(item));
      continue;
    }
    if (typeof item !== "object") {
      continue;
    }
    const record = item as Record<string, unknown>;
    if (record.const !== undefined && record.const !== null) {
      options.push(String(record.const));
      continue;
    }
    const enumValues = normalizeOptionStrings(record.enum);
    if (enumValues.length > 0) {
      options.push(...enumValues);
    }
  }
  return normalizeOptionStrings(options);
}

function inferSchemaPropertyDataType(
  key: string,
  propertyRecord: Record<string, unknown>,
  enumOptions: string[]
): string | undefined {
  if (enumOptions.length > 0) {
    return "Enumeration";
  }

  const schemaType = normalizeSchemaPropertyType(propertyRecord.type);
  const format = toTrimmedString(propertyRecord.format).toLowerCase();
  const contentEncoding = toTrimmedString(
    propertyRecord.contentEncoding
  ).toLowerCase();
  const contentMediaType = toTrimmedString(
    propertyRecord.contentMediaType ?? propertyRecord.mediaType
  ).toLowerCase();
  const keyAndTitle = `${key} ${toTrimmedString(
    propertyRecord.title
  )}`.toLowerCase();
  const hasImageNameHint = /(photo|image|picture|avatar|signature)/.test(
    keyAndTitle
  );

  if (contentMediaType.startsWith("image/")) {
    return "Image";
  }
  if (format === "data-url" && contentMediaType.startsWith("image/")) {
    return "Image";
  }
  if (
    contentEncoding === "base64" &&
    (hasImageNameHint || contentMediaType.startsWith("image/"))
  ) {
    return "Image";
  }

  if (schemaType === "boolean") {
    return "Boolean";
  }
  if (schemaType === "integer") {
    return "Integer";
  }
  if (schemaType === "number") {
    return "Number";
  }
  if (schemaType === "string") {
    if (format === "date-time") {
      return "DateTime";
    }
    if (format === "date") {
      return "Date";
    }
    if (format === "time") {
      return "Time";
    }
    return "String";
  }
  return schemaType
    ? schemaType.charAt(0).toUpperCase() + schemaType.slice(1)
    : undefined;
}

function normalizeKeyOptionFromJsonSchemaProperty(
  key: string,
  value: unknown
): KeyOption | undefined {
  if (
    !key ||
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    return undefined;
  }
  const propertyRecord = value as Record<string, unknown>;
  const enumOptions = normalizeOptionStrings(propertyRecord.enum);
  const oneOfOptions = parseOneOfEnumOptions(propertyRecord.oneOf);
  const options = enumOptions.length > 0 ? enumOptions : oneOfOptions;
  const label = toTrimmedString(propertyRecord.title) || key;
  const dataType = inferSchemaPropertyDataType(key, propertyRecord, options);
  return {
    value: key,
    label,
    dataType,
    options: options.length > 0 ? options : undefined
  };
}

function parseFieldKeyOptionsJson(text?: string): {
  options: KeyOption[];
  error?: string;
} {
  if (!text || !text.trim()) {
    return { options: [] };
  }

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) {
      return {
        options: [],
        error:
          "Legacy array format is no longer supported. Provide a JSON Schema object with type='object' and properties."
      };
    }
    if (!parsed || typeof parsed !== "object") {
      return {
        options: [],
        error: "Field key schema JSON must be a JSON Schema object."
      };
    }

    const schema = parsed as Record<string, unknown>;
    const schemaType = normalizeSchemaPropertyType(schema.type);
    if (schemaType && schemaType !== "object") {
      return { options: [], error: "JSON Schema root type must be 'object'." };
    }

    if (
      !schema.properties ||
      typeof schema.properties !== "object" ||
      Array.isArray(schema.properties)
    ) {
      return {
        options: [],
        error: "JSON Schema must include an object 'properties' section."
      };
    }

    const properties = schema.properties as Record<string, unknown>;
    const options = dedupeKeyOptions(
      Object.entries(properties)
        .map(([key, property]) =>
          normalizeKeyOptionFromJsonSchemaProperty(key, property)
        )
        .filter((item): item is KeyOption => Boolean(item))
    );
    if (options.length === 0) {
      return {
        options: [],
        error: "No usable fields were found in JSON Schema properties."
      };
    }
    return { options };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON";
    return { options: [], error: message };
  }
}

function normalizeField(input: any, index: number): TemplateField {
  const type: FieldType = normalizeFieldTypeInput(input?.type) || "text";
  const defaults = FIELD_DEFAULTS[type];
  const id = createFieldId();
  const key =
    typeof input?.key === "string" && input.key.trim().length > 0
      ? input.key.trim()
      : `field_${index + 1}`;
  const label = typeof input?.label === "string" ? input.label : "";
  const variablesSampleData =
    typeof input?.variablesSampleData === "string"
      ? input.variablesSampleData
      : typeof input?.variableSampleData === "string"
      ? input.variableSampleData
      : "";
  const format = normalizeFieldFormat(type, input?.format);
  const options = normalizeOptionStrings(
    input?.options ?? input?.enumOptions ?? input?.values
  );
  const imageDataUrl =
    typeof input?.imageDataUrl === "string"
      ? input.imageDataUrl
      : typeof input?.imageData === "string"
      ? input.imageData
      : "";
  const labelOrientation = isFieldOrientation(input?.labelOrientation)
    ? input.labelOrientation
    : defaultLabelOrientationForFieldType(type);
  const optionsOrientation = isFieldOrientation(input?.optionsOrientation)
    ? input.optionsOrientation
    : defaultOptionsOrientationForFieldType(type);
  const showLabel = input?.showLabel !== false;
  const transparentBackground = supportsTransparentBackground(type)
    ? Boolean(input?.transparentBackground)
    : false;
  const textColor = normalizeHexColor(
    input?.textColor,
    DEFAULT_FIELD_TEXT_COLOR
  );
  const backgroundColor = normalizeBackgroundColor(
    input?.backgroundColor,
    DEFAULT_FIELD_BACKGROUND_COLOR
  );
  const page = Math.max(0, Math.floor(toNumber(input?.page, 0)));
  const x = Math.max(0, toNumber(input?.x, 48));
  const y = Math.max(0, toNumber(input?.y, 48));
  const w = Math.max(8, toNumber(input?.w, defaults.w));
  const h = Math.max(8, toNumber(input?.h, defaults.h));
  const fontSize = Math.max(6, toNumber(input?.fontSize, defaults.fontSize));
  const align = isAlign(input?.align) ? input.align : defaults.align;
  const required = Boolean(input?.required);
  const owner = typeof input?.owner === "string" ? input.owner.trim() : "";
  const clientQuestion = typeof input?.clientQuestion === "string" ? input.clientQuestion.trim() : "";
  const prefillTokenKey =
    !clientQuestion && (type === "text" || type === "date") && typeof input?.prefillTokenKey === "string"
      ? input.prefillTokenKey.trim()
      : "";

  return {
    id,
    key,
    label,
    variablesSampleData,
    format,
    options: options.length > 0 ? options : defaultOptionsForFieldType(type),
    imageDataUrl,
    labelOrientation,
    optionsOrientation,
    showLabel,
    transparentBackground,
    textColor,
    backgroundColor,
    type,
    page,
    x,
    y,
    w,
    h,
    fontSize,
    align,
    required,
    owner,
    clientQuestion,
    prefillTokenKey
  };
}

function parseTemplateJson(text?: string): {
  fields: TemplateField[];
  error?: string;
} {
  if (!text || !text.trim()) {
    return { fields: [] };
  }

  try {
    const parsed = JSON.parse(text);
    const fields = Array.isArray(parsed?.fields)
      ? parsed.fields.map((field: any, index: number) =>
          normalizeField(field, index)
        )
      : [];
    return { fields };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON";
    return { fields: [], error: message };
  }
}

function parseDataJson(text?: string): {
  values: Record<string, unknown>;
  error?: string;
} {
  if (!text || !text.trim()) {
    return { values: {} };
  }

  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { values: {}, error: "Data JSON must be an object." };
    }
    return { values: parsed as Record<string, unknown> };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON";
    return { values: {}, error: message };
  }
}

function buildDataPayload(
  fields: TemplateField[],
  values: Record<string, ViewerFieldValue>,
  existingValues?: Record<string, unknown>
): Record<string, unknown> {
  const payload: Record<string, unknown> = { ...(existingValues || {}) };
  const handledKeys = new Set<string>();
  for (const field of fields) {
    if (!field.key || handledKeys.has(field.key)) {
      continue;
    }
    handledKeys.add(field.key);
    if (isSignatureLineKey(field.key)) {
      continue;
    }
    const rawValue = values[field.key];
    if (field.type === "checkbox") {
      payload[field.key] = Boolean(rawValue);
      continue;
    }
    if (field.type === "multiVariableText") {
      continue;
    }
    if (field.type === "image") {
      // Static template images are stored on the field definition, not in Data JSON.
      continue;
    }
    payload[field.key] = typeof rawValue === "string" ? rawValue : "";
  }
  return payload;
}

function buildDataJson(
  fields: TemplateField[],
  values: Record<string, ViewerFieldValue>,
  existingValues?: Record<string, unknown>
): string {
  const payload = buildDataPayload(fields, values, existingValues);
  return JSON.stringify(payload, null, 2);
}

function buildTemplateJson(
  fields: TemplateField[],
  basePdfId: string | undefined
): string {
  const payload: TemplateDefinition = {
    basePdf: basePdfId ? { fileId: basePdfId } : undefined,
    fields: fields.map((field) => ({
      key: field.key,
      label: field.label,
      variablesSampleData: field.variablesSampleData,
      format: field.format,
      options: normalizeOptionStrings(field.options),
      imageDataUrl: field.imageDataUrl,
      labelOrientation: field.labelOrientation,
      optionsOrientation: field.optionsOrientation,
      showLabel: field.showLabel,
      transparentBackground: field.transparentBackground,
      textColor: field.textColor,
      backgroundColor: field.backgroundColor,
      type: field.type,
      page: field.page,
      x: field.x,
      y: field.y,
      w: field.w,
      h: field.h,
      fontSize: field.fontSize,
      align: field.align,
      required: field.required,
      ...(field.owner ? { owner: field.owner } : {}),
      ...(field.clientQuestion ? { clientQuestion: field.clientQuestion } : {}),
      ...(field.prefillTokenKey ? { prefillTokenKey: field.prefillTokenKey } : {})
    })),
    meta: {
      units: "pt",
      createdWith: "pdftemplatedesigner",
      outputMode: "flattened"
    }
  };

  return JSON.stringify(payload, null, 2);
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

function snapValue(value: number, enabled: boolean): number {
  if (!enabled) {
    return value;
  }

  return Math.round(value / SNAP_SIZE) * SNAP_SIZE;
}

function nextFieldKey(type: FieldType, fields: TemplateField[]): string {
  const base =
    type === "checkbox"
      ? "check"
      : type === "multiVariableText"
      ? "multiVariableText"
      : type;
  let index = 1;
  let candidate = `${base}_${index}`;
  const keys = new Set(fields.map((field) => field.key));
  while (keys.has(candidate)) {
    index += 1;
    candidate = `${base}_${index}`;
  }

  return candidate;
}

function nextPrefixedFieldKey(prefix: string, fields: TemplateField[]): string {
  const normalizedBase =
    prefix
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "") || "field";
  let index = 1;
  let candidate = `${normalizedBase}_${index}`;
  const keys = new Set(fields.map((field) => field.key));
  while (keys.has(candidate)) {
    index += 1;
    candidate = `${normalizedBase}_${index}`;
  }
  return candidate;
}

function cloneFields(fields: TemplateField[]): TemplateField[] {
  return fields.map((field) => ({ ...field, options: [...field.options] }));
}

function areFieldsEqual(
  left: TemplateField[],
  right: TemplateField[]
): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    const a = left[index];
    const b = right[index];
    if (
      a.id !== b.id ||
      a.key !== b.key ||
      a.label !== b.label ||
      a.variablesSampleData !== b.variablesSampleData ||
      a.format !== b.format ||
      a.imageDataUrl !== b.imageDataUrl ||
      a.options.length !== b.options.length ||
      a.labelOrientation !== b.labelOrientation ||
      a.optionsOrientation !== b.optionsOrientation ||
      a.showLabel !== b.showLabel ||
      a.transparentBackground !== b.transparentBackground ||
      a.textColor !== b.textColor ||
      a.backgroundColor !== b.backgroundColor ||
      a.type !== b.type ||
      a.page !== b.page ||
      a.x !== b.x ||
      a.y !== b.y ||
      a.w !== b.w ||
      a.h !== b.h ||
      a.fontSize !== b.fontSize ||
      a.align !== b.align ||
      a.required !== b.required ||
      a.owner !== b.owner ||
      a.clientQuestion !== b.clientQuestion ||
      a.prefillTokenKey !== b.prefillTokenKey
    ) {
      return false;
    }
    for (
      let optionIndex = 0;
      optionIndex < a.options.length;
      optionIndex += 1
    ) {
      if (a.options[optionIndex] !== b.options[optionIndex]) {
        return false;
      }
    }
  }
  return true;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  if (target.isContentEditable) {
    return true;
  }
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    tagName === "button"
  );
}

function fieldVerticalLines(field: TemplateField): number[] {
  return [field.x, field.x + field.w / 2, field.x + field.w];
}

function fieldHorizontalLines(field: TemplateField): number[] {
  return [field.y, field.y + field.h / 2, field.y + field.h];
}

function findClosestReference(
  line: number,
  refs: number[],
  tolerance: number
): number | undefined {
  let bestRef: number | undefined;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const ref of refs) {
    const distance = Math.abs(line - ref);
    if (distance <= tolerance && distance < bestDistance) {
      bestDistance = distance;
      bestRef = ref;
    }
  }
  return bestRef;
}

function snapPositionToReferences(
  position: number,
  size: number,
  refs: number[],
  tolerance: number
): { position: number; guide?: number } {
  const offsets = [0, size / 2, size];
  let bestDelta = Number.POSITIVE_INFINITY;
  let guide: number | undefined;

  for (const offset of offsets) {
    const line = position + offset;
    const ref = findClosestReference(line, refs, tolerance);
    if (ref === undefined) {
      continue;
    }
    const delta = ref - line;
    if (Math.abs(delta) < Math.abs(bestDelta)) {
      bestDelta = delta;
      guide = ref;
    }
  }

  if (guide === undefined) {
    return { position };
  }

  return { position: position + bestDelta, guide };
}

function resolveWorkerUrlValue(value: unknown): string | undefined {
  if (typeof value !== "string") {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function loadExternalScript(scriptSrc: string): Promise<void> {
  if (typeof document === "undefined") {
    return Promise.reject(new Error("Document is not available."));
  }

  const existing = document.querySelector(
    `script[src="${scriptSrc}"]`
  ) as HTMLScriptElement | null;
  if (existing) {
    if ((existing as any).dataset?.loaded === "true") {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const handleLoad = () => {
        existing.removeEventListener("load", handleLoad);
        existing.removeEventListener("error", handleError);
        resolve();
      };
      const handleError = () => {
        existing.removeEventListener("load", handleLoad);
        existing.removeEventListener("error", handleError);
        reject(new Error(`Failed to load script from ${scriptSrc}.`));
      };
      existing.addEventListener("load", handleLoad);
      existing.addEventListener("error", handleError);
    });
  }

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = scriptSrc;
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = "true";
      resolve();
    };
    script.onerror = () =>
      reject(new Error(`Failed to load script from ${scriptSrc}.`));
    document.head.appendChild(script);
  });
}

type SigWebCaptureFunction = (...args: unknown[]) => unknown;

function resolveSigWebCaptureFunction(
  globalObject: any
): SigWebCaptureFunction | undefined {
  for (const functionName of SIGWEB_CAPTURE_FUNCTION_CANDIDATES) {
    const candidate = globalObject?.[functionName];
    if (typeof candidate === "function") {
      return candidate.bind(globalObject);
    }
  }
  return undefined;
}

function extractStringFromUnknown(value: unknown): string | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (!value || typeof value !== "object") {
    return undefined;
  }
  const record = value as Record<string, unknown>;
  const candidateKeys = [
    "value",
    "dataUrl",
    "imageData",
    "signature",
    "result",
    "data"
  ];
  for (const key of candidateKeys) {
    const extracted = extractStringFromUnknown(record[key]);
    if (extracted) {
      return extracted;
    }
  }
  return undefined;
}

function normalizeSignatureImageDataUrl(value: string): string | undefined {
  const trimmed = value.trim().replace(/^['"]|['"]$/g, "");
  if (!trimmed) {
    return undefined;
  }
  if (/^data:image\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^image\/\w+;base64,/i.test(trimmed)) {
    return `data:${trimmed}`;
  }

  const commaIndex = trimmed.indexOf(",");
  const candidateBase64 =
    commaIndex >= 0 && /base64/i.test(trimmed.slice(0, commaIndex))
      ? trimmed.slice(commaIndex + 1)
      : trimmed;
  const normalizedBase64 = candidateBase64.replace(/\s+/g, "");
  if (/^[A-Za-z0-9+/=]+$/.test(normalizedBase64)) {
    return `data:image/png;base64,${normalizedBase64}`;
  }
  return undefined;
}

function normalizeSignatureImageFromUnknown(
  value: unknown
): string | undefined {
  const extracted = extractStringFromUnknown(value);
  return extracted ? normalizeSignatureImageDataUrl(extracted) : undefined;
}

function normalizeImageDataFromUnknown(value: unknown): string {
  if (typeof value === "string") {
    return normalizeSignatureImageDataUrl(value) || "";
  }
  return normalizeSignatureImageFromUnknown(value) || "";
}

function rasterizeImageDataUrlToPng(dataUrl: string): Promise<string> {
  if (!dataUrl || typeof document === "undefined") {
    return Promise.resolve(dataUrl);
  }
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      try {
        const width = Math.max(1, image.naturalWidth || image.width || 1);
        const height = Math.max(1, image.naturalHeight || image.height || 1);
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          resolve(dataUrl);
          return;
        }
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/png"));
      } catch (_error) {
        resolve(dataUrl);
      }
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}

/** The drawing cut down to its ink (plus a small margin): a signature then fills its box instead of a corner of it. */
function cropInkDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    if (!dataUrl || typeof document === "undefined") {
      resolve(dataUrl);
      return;
    }
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d");
        if (!context || !canvas.width || !canvas.height) {
          resolve(dataUrl);
          return;
        }
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let left = canvas.width;
        let top = canvas.height;
        let right = -1;
        let bottom = -1;
        for (let y = 0; y < canvas.height; y += 1) {
          for (let x = 0; x < canvas.width; x += 1) {
            const offset = (y * canvas.width + x) * 4;
            const inked = pixels[offset + 3] > 40 && pixels[offset] + pixels[offset + 1] + pixels[offset + 2] < 600;
            if (inked) {
              if (x < left) left = x;
              if (x > right) right = x;
              if (y < top) top = y;
              if (y > bottom) bottom = y;
            }
          }
        }
        if (right < left || bottom < top) {
          resolve(dataUrl);
          return;
        }
        const margin = 6;
        const sx = Math.max(0, left - margin);
        const sy = Math.max(0, top - margin);
        const sw = Math.min(canvas.width, right + margin + 1) - sx;
        const sh = Math.min(canvas.height, bottom + margin + 1) - sy;
        const out = document.createElement("canvas");
        out.width = sw;
        out.height = sh;
        const outContext = out.getContext("2d");
        if (!outContext) {
          resolve(dataUrl);
          return;
        }
        outContext.drawImage(canvas, sx, sy, sw, sh, 0, 0, sw, sh);
        resolve(out.toDataURL("image/png"));
      } catch (_error) {
        resolve(dataUrl);
      }
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}

function renderTypedSignatureDataUrl(
  text: string,
  width: number,
  height: number
): string {
  if (typeof document === "undefined") {
    return "";
  }

  const trimmed = text.trim();
  if (!trimmed) {
    return "";
  }

  const safeWidth = Math.max(160, Math.round(width * 2));
  const safeHeight = Math.max(72, Math.round(height * 2));
  const canvas = document.createElement("canvas");
  canvas.width = safeWidth;
  canvas.height = safeHeight;
  const context = canvas.getContext("2d");
  if (!context) {
    return "";
  }

  context.clearRect(0, 0, safeWidth, safeHeight);
  context.fillStyle = "#111827";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `${Math.max(
    28,
    Math.round(safeHeight * 0.56)
  )}px "Segoe Script", "Snell Roundhand", "Brush Script MT", "Lucida Handwriting", cursive`;
  context.fillText(trimmed, safeWidth / 2, safeHeight / 2, safeWidth - 24);

  return canvas.toDataURL("image/png");
}

function exportCanvasToNormalizedPng(canvas: HTMLCanvasElement): string {
  const targetWidth = Math.max(
    1,
    Math.round(canvas.clientWidth || parseFloat(canvas.style.width) || canvas.width)
  );
  const targetHeight = Math.max(
    1,
    Math.round(
      canvas.clientHeight || parseFloat(canvas.style.height) || canvas.height
    )
  );
  const exportCanvas = document.createElement("canvas");
  exportCanvas.width = targetWidth;
  exportCanvas.height = targetHeight;
  const exportContext = exportCanvas.getContext("2d");
  if (!exportContext) {
    return canvas.toDataURL("image/png");
  }
  exportContext.clearRect(0, 0, targetWidth, targetHeight);
  exportContext.drawImage(canvas, 0, 0, targetWidth, targetHeight);
  return exportCanvas.toDataURL("image/png");
}

function drawSignatureImageOnCanvas(
  canvas: HTMLCanvasElement,
  value?: string
): Promise<void> {
  if (!value) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const context = canvas.getContext("2d");
    if (!context) {
      resolve();
      return;
    }

    const targetWidth = Math.max(
      1,
      Math.round(
        canvas.clientWidth || parseFloat(canvas.style.width) || canvas.width
      )
    );
    const targetHeight = Math.max(
      1,
      Math.round(
        canvas.clientHeight || parseFloat(canvas.style.height) || canvas.height
      )
    );
    const image = new Image();
    image.onload = () => {
      context.setTransform(1, 0, 0, 1, 0, 0);
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, targetWidth, targetHeight);
      resolve();
    };
    image.onerror = () => resolve();
    image.src = value;
  });
}

function getSigWebPointCount(globalObject: any): number | undefined {
  const numberOfPointsFn = globalObject?.NumberOfTabletPoints;
  if (typeof numberOfPointsFn !== "function") {
    return undefined;
  }
  try {
    const value = Number(numberOfPointsFn());
    return Number.isFinite(value) ? value : undefined;
  } catch (_error) {
    return undefined;
  }
}

function getSigWebNumericValue(
  globalObject: any,
  functionName: string
): number | undefined {
  const fn = globalObject?.[functionName];
  if (typeof fn !== "function") {
    return undefined;
  }
  try {
    const value = Number(fn());
    return Number.isFinite(value) ? value : undefined;
  } catch (_error) {
    return undefined;
  }
}

/** Phones and tablets (no hover, coarse pointer) never have a Topaz pad: SigWeb is not loaded or probed there. */
function isTouchOnlyDevice(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  try {
    return window.matchMedia("(hover: none) and (pointer: coarse)").matches;
  } catch (_error) {
    return false;
  }
}

function activateSigWebTablet(globalObject: any): string | undefined {
  const captureFunction = resolveSigWebCaptureFunction(globalObject);
  if (!captureFunction) {
    return "SigWeb capture function was not found. Verify that SigWebTablet.js is loaded.";
  }

  const setTabletState = globalObject?.SetTabletState;
  if (typeof setTabletState === "function") {
    try {
      setTabletState(1);
    } catch (_error) {
      return "The signature pad software (SigWeb) is installed but could not start. Please restart the SigWeb service, or contact support if the problem continues.";
    }
  }

  const tabletState = getSigWebNumericValue(globalObject, "GetTabletState");
  if (tabletState !== undefined && tabletState !== 1) {
    return SIGWEB_NO_PAD_MESSAGE;
  }

  return undefined;
}

function deactivateSigWebTablet(globalObject: any): void {
  callOptionalSigWebFunction(globalObject, "SetTabletState", 0);
}

function clearSigWebTablet(globalObject: any): void {
  callOptionalSigWebFunction(globalObject, "ClearTablet");
  callOptionalSigWebFunction(globalObject, "ClearSigWindow", 1);
  callOptionalSigWebFunction(globalObject, "ClearSigWindow", 0);
}

function clearSignatureCanvasElement(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
}

function prepareCanvasForSigWebCapture(canvas: HTMLCanvasElement): void {
  const targetWidth = Math.max(
    1,
    Math.round(canvas.clientWidth || parseFloat(canvas.style.width) || canvas.width)
  );
  const targetHeight = Math.max(
    1,
    Math.round(
      canvas.clientHeight || parseFloat(canvas.style.height) || canvas.height
    )
  );
  const sizeChanged = canvas.width !== targetWidth || canvas.height !== targetHeight;
  if (canvas.width !== targetWidth) {
    canvas.width = targetWidth;
  }
  if (canvas.height !== targetHeight) {
    canvas.height = targetHeight;
  }
  canvas.style.width = `${targetWidth}px`;
  canvas.style.height = `${targetHeight}px`;
  const context = canvas.getContext("2d");
  if (!context) {
    return;
  }
  context.setTransform(1, 0, 0, 1, 0, 0);
  if (sizeChanged) {
    context.clearRect(0, 0, targetWidth, targetHeight);
  }
  context.lineJoin = "round";
  context.lineCap = "round";
  context.lineWidth = Math.max(1.5, targetHeight * 0.05);
  context.strokeStyle = "#111827";
  context.fillStyle = "#111827";
}

function startSigWebLiveCapture(
  globalObject: any,
  canvas: HTMLCanvasElement,
  clearExisting: boolean
): { timer?: unknown; error?: string } {
  const context = canvas.getContext("2d");
  const setTabletState = globalObject?.SetTabletState;
  if (!context || typeof setTabletState !== "function") {
    return {
      error:
        "SigWeb live capture could not start because the signature canvas is unavailable."
    };
  }

  prepareCanvasForSigWebCapture(canvas);
  if (clearExisting) {
    clearSignatureCanvasElement(canvas);
  }

  try {
    const timer = setTabletState(1, context, 50);
    const tabletState = getSigWebNumericValue(globalObject, "GetTabletState");
    if (tabletState !== undefined && tabletState !== 1) {
      return {
        error: SIGWEB_NO_PAD_MESSAGE
      };
    }
    return { timer };
  } catch (_error) {
    return {
      error:
        "The signature pad could not start capturing. Please check that the Topaz pad is plugged in and SigWeb is running, then try again."
    };
  }
}

function stopSigWebLiveCapture(globalObject: any, timer?: unknown): void {
  const setTabletState = globalObject?.SetTabletState;
  if (typeof setTabletState === "function" && timer !== undefined) {
    try {
      setTabletState(0, timer);
      return;
    } catch (_error) {
      // Fall back to standard deactivation below.
    }
  }
  deactivateSigWebTablet(globalObject);
}

function callOptionalSigWebFunction(
  globalObject: any,
  functionName: string,
  ...args: unknown[]
): void {
  const fn = globalObject?.[functionName];
  if (typeof fn !== "function") {
    return;
  }
  try {
    fn(...args);
  } catch (_error) {
    // Optional SigWeb tuning helpers vary by device/driver; ignore failures.
  }
}

function applySigWebImageDefaults(globalObject: any): void {
  callOptionalSigWebFunction(globalObject, "SetSigCompressionMode", 1);
  callOptionalSigWebFunction(globalObject, "SetImageXSize", 500);
  callOptionalSigWebFunction(globalObject, "SetImageYSize", 120);
  callOptionalSigWebFunction(globalObject, "SetImagePenWidth", 4);
}

/** walk11: any image as a PNG data URL whose near-white pixels are clear (so it sits on the form like a drawing). */
function padImageToInkPng(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth || 500;
        canvas.height = image.naturalHeight || 120;
        const context = canvas.getContext("2d");
        if (!context) {
          resolve(dataUrl);
          return;
        }
        context.drawImage(image, 0, 0);
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
        const data = pixels.data;
        for (let i = 0; i < data.length; i += 4) {
          if (data[i] > 235 && data[i + 1] > 235 && data[i + 2] > 235) {
            data[i + 3] = 0;
          }
        }
        context.putImageData(pixels, 0, 0);
        resolve(canvas.toDataURL("image/png"));
      } catch (_error) {
        resolve(dataUrl);
      }
    };
    image.onerror = () => resolve(dataUrl);
    image.src = dataUrl;
  });
}

function captureSignatureFromSigWeb(
  captureFunction: SigWebCaptureFunction
): Promise<string | undefined> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result?: unknown) => {
      if (settled) {
        return;
      }
      settled = true;
      resolve(normalizeSignatureImageFromUnknown(result));
    };

    const timeoutId = setTimeout(() => finish(undefined), 2000);
    const callback = (result: unknown) => {
      clearTimeout(timeoutId);
      finish(result);
    };

    try {
      captureFunction(callback);
    } catch (_error) {
      clearTimeout(timeoutId);
      finish(undefined);
    }
  });
}

function normalizeDateInputValue(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value;
  }
  const parsed = Date.parse(value);
  if (Number.isNaN(parsed)) {
    return "";
  }
  return new Date(parsed).toISOString().slice(0, 10);
}

function normalizeTimeInputValue(value: string): string {
  if (/^\d{2}:\d{2}$/.test(value)) {
    return value;
  }
  const trimmed = value.trim();
  if (!trimmed) {
    return "";
  }
  const direct24h = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(trimmed);
  if (direct24h) {
    const hours = Number(direct24h[1]);
    const minutes = Number(direct24h[2]);
    if (
      Number.isFinite(hours) &&
      Number.isFinite(minutes) &&
      hours >= 0 &&
      hours <= 23 &&
      minutes >= 0 &&
      minutes <= 59
    ) {
      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(
        2,
        "0"
      )}`;
    }
  }
  const parsed = Date.parse(`1970-01-01T${trimmed}`);
  if (!Number.isNaN(parsed)) {
    const parsedDate = new Date(parsed);
    return `${String(parsedDate.getHours()).padStart(2, "0")}:${String(
      parsedDate.getMinutes()
    ).padStart(2, "0")}`;
  }
  return "";
}

function stripQuotedDatePatternTokens(pattern: string): string {
  let inQuote = false;
  let sanitized = "";
  for (const character of pattern) {
    if (character === "'") {
      inQuote = !inQuote;
      continue;
    }
    if (!inQuote) {
      sanitized += character;
    }
  }
  return sanitized;
}

function patternContainsDateTokens(pattern: string): boolean {
  if (!pattern.trim()) {
    return true;
  }
  const stripped = stripQuotedDatePatternTokens(pattern);
  return /[yYMdD]/.test(stripped);
}

function patternContainsTimeTokens(pattern: string): boolean {
  if (!pattern.trim()) {
    return false;
  }
  const stripped = stripQuotedDatePatternTokens(pattern);
  return /[HhKkmsS]/.test(stripped);
}

function isComputedTokenKey(tokenKey: string): boolean {
  const normalized = tokenKey.trim().toLowerCase();
  return (
    normalized === "__currentdate" ||
    normalized === "__today" ||
    normalized === "__currenttime" ||
    normalized === "__nowtime" ||
    normalized === "__currentdatetime" ||
    normalized === "__now"
  );
}

function formatDateByPattern(date: Date, pattern: string): string | undefined {
  const safePattern = pattern.trim();
  if (!safePattern) {
    return undefined;
  }
  const datePart = date.toLocaleDateString("en-US");
  const time24 = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
  const time12 = date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
  if (safePattern === "MM/dd/yyyy") {
    return datePart;
  }
  if (safePattern === "HH:mm") {
    return time24;
  }
  if (safePattern === "MM/dd/yyyy HH:mm") {
    return `${datePart} ${time24}`;
  }
  if (safePattern === "MM/dd/yyyy hh:mm a") {
    return `${datePart} ${time12}`;
  }
  return undefined;
}

function resolveComputedTokenValue(
  tokenKey: string,
  configuredFormat?: string
): string | undefined {
  const normalized = tokenKey.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }
  const now = new Date();
  const formatted = configuredFormat
    ? formatDateByPattern(now, configuredFormat)
    : undefined;
  if (formatted) {
    return formatted;
  }
  if (normalized === "__currentdate" || normalized === "__today") {
    return now.toLocaleDateString("en-US");
  }
  if (normalized === "__currenttime" || normalized === "__nowtime") {
    return now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    });
  }
  if (normalized === "__currentdatetime" || normalized === "__now") {
    return `${now.toLocaleDateString("en-US")} ${now.toLocaleTimeString(
      "en-US",
      { hour: "2-digit", minute: "2-digit", hour12: false }
    )}`;
  }
  return undefined;
}

function stringifyTemplateTokenValue(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string") {
    return value;
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  return "";
}

function resolveMultiVariableText(
  template: string,
  values: Record<string, unknown>
): string {
  if (!template || !template.trim()) {
    return "";
  }
  return template.replace(
    /\{([^{}]+)\}/g,
    (_match: string, tokenName: string) => {
      const key = String(tokenName || "").trim();
      if (!key) {
        return "";
      }
      const raw = values[key];
      const text = stringifyTemplateTokenValue(raw);
      if (text.trim()) {
        return text;
      }
      const computed = resolveComputedTokenValue(key);
      return computed || "";
    }
  );
}

function toBooleanLike(value: unknown): boolean | undefined {
  if (typeof value === "boolean") {
    return value;
  }
  if (typeof value === "number") {
    return Math.abs(value) > 0.0000001;
  }
  if (typeof value !== "string") {
    return undefined;
  }
  const normalized = value.trim().toLowerCase();
  if (!normalized) {
    return undefined;
  }
  if (["true", "1", "yes", "y", "on", "checked", "x"].includes(normalized)) {
    return true;
  }
  if (["false", "0", "no", "n", "off", "unchecked"].includes(normalized)) {
    return false;
  }
  return undefined;
}

function normalizeViewerValueFromPdfField(
  field: TemplateField,
  rawValue: unknown
): ViewerFieldValue | undefined {
  if (rawValue === undefined || rawValue === null) {
    return undefined;
  }
  if (field.type === "checkbox") {
    return toBooleanLike(rawValue) ?? false;
  }
  if (field.type === "signature" || field.type === "image") {
    const signatureImage = normalizeSignatureImageFromUnknown(rawValue);
    if (signatureImage) {
      return signatureImage;
    }
    return typeof rawValue === "string" ? rawValue : "";
  }
  return String(rawValue);
}

function initialViewerFieldValue(
  field: TemplateField,
  previousValue: ViewerFieldValue | undefined
): ViewerFieldValue {
  if (field.type === "checkbox") {
    return typeof previousValue === "boolean" ? previousValue : false;
  }
  if (field.type === "image") {
    if (typeof previousValue === "string") {
      return previousValue;
    }
    return normalizeImageDataFromUnknown(field.imageDataUrl);
  }
  if (field.type === "select" || field.type === "radio") {
    if (typeof previousValue === "string") {
      return previousValue;
    }
    return field.options[0] || "";
  }
  if (typeof previousValue === "string") {
    return previousValue;
  }
  if (isComputedTokenKey(field.key)) {
    return (
      resolveComputedTokenValue(
        field.key,
        field.type === "date" ? field.format : undefined
      ) || ""
    );
  }
  return "";
}

/** Staff-facing name for a required field: its label, else its kind (template keys are internal). */
function describeRequiredField(field: TemplateField): string {
  const kinds: Partial<Record<FieldType, string>> = {
    signature: "Signature",
    checkbox: "Checkbox",
    date: "Date",
    select: "Choice",
    radio: "Choice",
    image: "Image"
  };
  const name = field.label.trim() || kinds[field.type] || "Text field";
  return `${name}, page ${field.page + 1}`;
}

/**
 * Signature-line fields (key "sigline.<client|staff|other>[.n]", plus ".name" / ".date" / ".title") belong to the
 * document's signature lines, not to the answers: read-only in the viewer, filled from the token context once the
 * line is signed, never written to Data JSON and never "missing".
 */
function isSignatureLineKey(key: string | undefined): boolean {
  return typeof key === "string" && key.startsWith("sigline.");
}

function isViewerRequiredFieldMissing(
  field: TemplateField,
  viewerFieldValues: Record<string, ViewerFieldValue>,
  viewerTemplateValues: Record<string, unknown>
): boolean {
  // a signer's place is filled by signing; a field a signer fills in is checked when that signer finishes the turn;
  // a shape holds no value
  if (!field.required || isSignatureLineKey(field.key) || field.owner || fieldShapeOf(field)) {
    return false;
  }

  if (field.type === "checkbox") {
    return !Boolean(viewerFieldValues[field.key]);
  }

  if (field.type === "multiVariableText") {
    return !resolveMultiVariableText(
      field.variablesSampleData || "",
      viewerTemplateValues
    ).trim();
  }

  if (field.type === "image") {
    return (
      !normalizeImageDataFromUnknown(viewerFieldValues[field.key]) &&
      !normalizeImageDataFromUnknown(field.imageDataUrl)
    );
  }

  const rawValue = viewerFieldValues[field.key];
  const displayValue =
    typeof rawValue === "string" ? rawValue.trim() : String(rawValue || "");
  const computedFallback = isComputedTokenKey(field.key)
    ? resolveComputedTokenValue(
        field.key,
        field.type === "date" ? field.format : undefined
      ) || ""
    : "";

  return !displayValue && !computedFallback.trim();
}

interface ContinuousPageCanvasProps {
  pdfDoc: PdfjsDocumentProxy;
  pageNumber: number;
  scale: number;
  scrollRoot: HTMLElement | null;
}

/** One page of the continuous viewer. Renders its canvas once it is near the visible area. */
function ContinuousPageCanvas({
  pdfDoc,
  pageNumber,
  scale,
  scrollRoot
}: ContinuousPageCanvasProps): ReactElement {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || isNear) {
      return;
    }
    if (typeof IntersectionObserver === "undefined") {
      setIsNear(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNear(true);
        }
      },
      { root: scrollRoot, rootMargin: "800px 0px" }
    );
    // Watch the full-size page box: until it renders, the canvas is a small default-size box
    // at the page's top, which never intersects when the user lands mid-page (jump, field focus).
    observer.observe(canvas.parentElement ?? canvas);
    return () => observer.disconnect();
  }, [scrollRoot, isNear]);

  useEffect(() => {
    if (!isNear) {
      return;
    }
    let cancelled = false;
    let task: PdfjsRenderTask | null = null;
    (async () => {
      try {
        const page = await pdfDoc.getPage(pageNumber);
        const canvas = canvasRef.current;
        const context = canvas?.getContext("2d");
        if (cancelled || !canvas || !context) {
          return;
        }
        const viewport = page.getViewport({ scale });
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;
        task = page.render({ canvasContext: context, viewport });
        await task.promise;
      } catch (_error) {
        // Cancelled or superseded renders are expected while zooming or resizing.
      }
    })();
    return () => {
      cancelled = true;
      try {
        task?.cancel?.();
      } catch (_error) {
        // Ignore render cancellation failures.
      }
    };
  }, [pdfDoc, pageNumber, scale, isNear]);

  return <canvas className="pdf-template-designer__canvas-surface" ref={canvasRef} />;
}

function InlineSignatureCanvas(
  props: InlineSignatureCanvasProps
): ReactElement {
  const {
    value,
    width,
    height,
    onChange,
    onFocus,
    placeholderText
  } = props;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const movedRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  const drawValue = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const safeWidth = Math.max(20, Math.round(width));
    const safeHeight = Math.max(20, Math.round(height));
    canvas.width = Math.max(1, safeWidth);
    canvas.height = Math.max(1, safeHeight);
    canvas.style.width = `${safeWidth}px`;
    canvas.style.height = `${safeHeight}px`;
    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.lineJoin = "round";
    context.lineCap = "round";
    context.lineWidth = Math.max(1.5, safeHeight * 0.05);
    context.strokeStyle = "#111827";
    context.fillStyle = "#111827";

    if (value) {
      const image = new Image();
      image.onload = () => {
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          return;
        }
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, safeWidth, safeHeight);
      };
      image.src = value;
    }
  }, [value, width, height]);

  useEffect(() => {
    drawValue();
  }, [drawValue]);

  const pointFromEvent = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ): { x: number; y: number } => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top
    };
  };

  const commitCurrentStroke = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    onChange(exportCanvasToNormalizedPng(canvas));
  }, [onChange]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) {
      return;
    }
    onFocus?.(canvas);
    event.preventDefault();
    event.stopPropagation();
    canvas.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    movedRef.current = false;
    const point = pointFromEvent(event);
    lastPointRef.current = point;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) {
      return;
    }
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const lastPoint = lastPointRef.current;
    if (!canvas || !context || !lastPoint) {
      return;
    }
    event.preventDefault();
    const point = pointFromEvent(event);
    movedRef.current = true;
    context.beginPath();
    context.moveTo(lastPoint.x, lastPoint.y);
    context.lineTo(point.x, point.y);
    context.stroke();
    lastPointRef.current = point;
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) {
      return;
    }
    drawingRef.current = false;
    lastPointRef.current = null;
    event.preventDefault();
    if (!movedRef.current) {
      return;
    }
    commitCurrentStroke();
  };

  return (
    <div className="pdf-template-designer__signature-canvas-shell">
      {!value && placeholderText ? (
        <div className="pdf-template-designer__signature-placeholder">
          {placeholderText}
        </div>
      ) : null}
      <canvas
        ref={canvasRef}
        className="pdf-template-designer__signature-canvas"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
      />
    </div>
  );
}

function loadImageFromBlob(blob: Blob): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    if (typeof URL === "undefined" || typeof Image === "undefined") {
      reject(new Error("Image preview is not supported in this browser."));
      return;
    }

    const objectUrl = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      if (width <= 0 || height <= 0) {
        URL.revokeObjectURL(objectUrl);
        reject(new Error("Image has invalid dimensions."));
        return;
      }
      resolve({ url: objectUrl, width, height });
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to load image preview."));
    };
    image.src = objectUrl;
  });
}

function resolveTextTemplateValue(
  property: unknown,
  templateItem?: unknown
): { value?: string; isLoading: boolean } {
  if (!property) {
    return { isLoading: false };
  }

  if (typeof property === "string") {
    return { value: resolveWorkerUrlValue(property), isLoading: false };
  }

  const dynamicProperty = property as any;
  if (typeof dynamicProperty.status === "string") {
    if (dynamicProperty.status === "loading") {
      return { isLoading: true };
    }
    if (dynamicProperty.status === "available") {
      return {
        value: resolveWorkerUrlValue(dynamicProperty.value),
        isLoading: false
      };
    }
    return { isLoading: false };
  }

  if (templateItem && typeof dynamicProperty.get === "function") {
    const expressionValue = dynamicProperty.get(templateItem);
    if (!expressionValue || expressionValue.status === "unavailable") {
      return { isLoading: false };
    }
    if (expressionValue.status === "loading") {
      return { isLoading: true };
    }
    return {
      value: resolveWorkerUrlValue(expressionValue.value),
      isLoading: false
    };
  }

  return { isLoading: false };
}

export default function PdfDesignerCore(
  props: PdfDesignerCoreProps
): ReactElement {
  const className = ["pdf-template-designer", props.class]
    .filter(Boolean)
    .join(" ");
  const showShortcutHints = props.showShortcutHints !== false;
  const enableKeyboardShortcuts = props.enableKeyboardShortcuts !== false;
  const showFieldProperties = props.showFieldProperties !== false;
  const showPaletteSection = props.showPaletteSection !== false;
  const showFieldsSection = props.showFieldsSection !== false;
  const showPagesSection = props.showPagesSection !== false;
  const showPropertyKey = props.showPropertyKey !== false;
  const showPropertyLabel = props.showPropertyLabel !== false;
  const showPropertyShowLabel = props.showPropertyShowLabel !== false;
  const showPropertyType = props.showPropertyType !== false;
  const showPropertyPage = props.showPropertyPage !== false;
  const showPropertyPosition = props.showPropertyPosition !== false;
  const showPropertySize = props.showPropertySize !== false;
  const showPropertyFontSize = props.showPropertyFontSize !== false;
  const showPropertyAlignment = props.showPropertyAlignment !== false;
  const showPropertyRequired = props.showPropertyRequired !== false;
  const showPropertyDuplicateAction =
    props.showPropertyDuplicateAction !== false;
  const showPropertyDeleteAction = props.showPropertyDeleteAction !== false;
  const showHeaderCheckbox = props.showHeaderCheckbox === true;
  const headerCheckboxLabel =
    (props.headerCheckboxLabel || "").trim() || "Checkbox";
  const headerCheckboxShowLabel = props.headerCheckboxShowLabel !== false;
  const showSaveButton = props.showSaveButton !== false;
  const saveButtonText = (props.saveButtonText || "").trim() || "Save JSON";
  const saveButtonTooltip = (props.saveButtonTooltip || "").trim();
  const showPrintButton = props.showPrintButton === true;
  const showImportTemplateButton = props.showImportTemplateButton !== false;
  const showReplacePdfButton = props.showReplacePdfButton !== false;
  const baseViewMode = normalizeViewMode((props as any).viewMode);
  // Designer Preview (0.10.2): the designer shows the form as the person
  // filling it in sees it (the viewer, on the template being designed, with
  // the token list's sample client data). Nothing typed or signed there is
  // saved and no page action runs. Same head as Form Studio's designer.
  const [designPreview, setDesignPreview] = useState(false);
  const [designPreviewPhone, setDesignPreviewPhone] = useState(false);
  const [designPreviewReset, setDesignPreviewReset] = useState(0);
  const isDesignPreview = baseViewMode === "designer" && designPreview;
  const designPreviewRef = useRef(false);
  designPreviewRef.current = isDesignPreview;
  const viewMode: typeof baseViewMode = isDesignPreview
    ? "viewer"
    : baseViewMode;
  const isViewerMode = viewMode === "viewer";
  const isReadOnlyMode = viewMode === "readOnly";
  const isContinuousLayout =
    (isViewerMode || isReadOnlyMode) && (props as any).pageLayout !== "single";
  const customActionButtons = useMemo(
    (): ToolbarButtonConfig[] =>
      [
        {
          key: "custom-action-1",
          visible:
            props.showCustomActionButton1 === true &&
            resolveBooleanProperty(props.customActionButton1Visible, true),
          text: (props.customActionButton1Text || "").trim() || "Action 1",
          tooltip: (props.customActionButton1Tooltip || "").trim(),
          icon: props.customActionButton1Icon,
          className: getToolbarButtonClassName(
            normalizeToolbarButtonRenderMode(
              props.customActionButton1RenderMode
            ),
            normalizeToolbarButtonStyle(props.customActionButton1Style)
          ),
          tabIndex:
            typeof props.customActionButton1TabIndex === "number"
              ? props.customActionButton1TabIndex
              : undefined,
          disabled:
            props.customActionButton1Enabled === false ||
            !props.customActionButton1Action?.canExecute,
          onClick: () => props.customActionButton1Action?.execute()
        },
        {
          key: "custom-action-2",
          visible:
            props.showCustomActionButton2 === true &&
            resolveBooleanProperty(props.customActionButton2Visible, true),
          text: (props.customActionButton2Text || "").trim() || "Action 2",
          tooltip: (props.customActionButton2Tooltip || "").trim(),
          icon: props.customActionButton2Icon,
          className: getToolbarButtonClassName(
            normalizeToolbarButtonRenderMode(
              props.customActionButton2RenderMode
            ),
            normalizeToolbarButtonStyle(props.customActionButton2Style)
          ),
          tabIndex:
            typeof props.customActionButton2TabIndex === "number"
              ? props.customActionButton2TabIndex
              : undefined,
          disabled:
            props.customActionButton2Enabled === false ||
            !props.customActionButton2Action?.canExecute,
          onClick: () => props.customActionButton2Action?.execute()
        },
        {
          key: "custom-action-3",
          visible:
            props.showCustomActionButton3 === true &&
            resolveBooleanProperty(props.customActionButton3Visible, true),
          text: (props.customActionButton3Text || "").trim() || "Action 3",
          tooltip: (props.customActionButton3Tooltip || "").trim(),
          icon: props.customActionButton3Icon,
          className: getToolbarButtonClassName(
            normalizeToolbarButtonRenderMode(
              props.customActionButton3RenderMode
            ),
            normalizeToolbarButtonStyle(props.customActionButton3Style)
          ),
          tabIndex:
            typeof props.customActionButton3TabIndex === "number"
              ? props.customActionButton3TabIndex
              : undefined,
          disabled:
            props.customActionButton3Enabled === false ||
            !props.customActionButton3Action?.canExecute,
          onClick: () => props.customActionButton3Action?.execute()
        }
      ].filter((item) => item.visible),
    [
      props.showCustomActionButton1,
      props.customActionButton1Text,
      props.customActionButton1Tooltip,
      props.customActionButton1Icon,
      props.customActionButton1RenderMode,
      props.customActionButton1Style,
      props.customActionButton1TabIndex,
      props.customActionButton1Visible,
      props.customActionButton1Enabled,
      props.customActionButton1Action,
      props.showCustomActionButton2,
      props.customActionButton2Text,
      props.customActionButton2Tooltip,
      props.customActionButton2Icon,
      props.customActionButton2RenderMode,
      props.customActionButton2Style,
      props.customActionButton2TabIndex,
      props.customActionButton2Visible,
      props.customActionButton2Enabled,
      props.customActionButton2Action,
      props.showCustomActionButton3,
      props.customActionButton3Text,
      props.customActionButton3Tooltip,
      props.customActionButton3Icon,
      props.customActionButton3RenderMode,
      props.customActionButton3Style,
      props.customActionButton3TabIndex,
      props.customActionButton3Visible,
      props.customActionButton3Enabled,
      props.customActionButton3Action
    ]
  );
  const hasSidebarSections = showPaletteSection || showPagesSection;
  const hasRightPanelSections = showFieldProperties || showFieldsSection;
  const paletteToolVisibilityById = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const tool of TOOL_RAIL_ITEMS) {
      const propName = TOOL_VISIBILITY_PROP_BY_ID[tool.id];
      const raw = propName ? props[propName] : undefined;
      map[tool.id] = raw !== false;
    }
    return map;
  }, [props]);
  const [questionMoreOpen, setQuestionMoreOpen] = useState(false);
  const [questionMoreSearch, setQuestionMoreSearch] = useState("");
  const tokenCatalog = useMemo<TokenCatalogEntry[]>(() => {
    const source = props.tokenCatalogSource;
    const keyAttr = props.tokenCatalogKeyAttr;
    if (!source || source.status !== "available" || !keyAttr) {
      return [];
    }
    const entries: TokenCatalogEntry[] = [];
    const seen = new Set<string>();
    for (const item of source.items || []) {
      const key = String(keyAttr.get(item).value ?? "").trim();
      if (!key || seen.has(key)) {
        continue;
      }
      seen.add(key);
      const label = String(props.tokenCatalogLabelAttr?.get(item).value ?? "").trim();
      const kindRaw = props.tokenCatalogKindAttr?.get(item).value;
      const sample = String(props.tokenCatalogSampleAttr?.get(item).value ?? "").trim();
      entries.push({
        key,
        label: label || key,
        kind: normalizeTokenKind(kindRaw, key),
        sample
      });
    }
    return entries;
  }, [
    props.tokenCatalogSource,
    props.tokenCatalogSource?.status,
    props.tokenCatalogSource?.items,
    props.tokenCatalogKeyAttr,
    props.tokenCatalogLabelAttr,
    props.tokenCatalogKindAttr,
    props.tokenCatalogSampleAttr
  ]);
  const clientQuestionCatalog = useMemo<ClientQuestionEntry[]>(() => {
    const source = props.clientQuestionsSource;
    const nameAttr = props.clientQuestionNameAttr;
    if (!source || source.status !== "available" || !nameAttr) {
      return [];
    }
    const entries: ClientQuestionEntry[] = [];
    const seen = new Set<string>();
    for (const item of source.items || []) {
      const name = String(nameAttr.get(item).value ?? "").trim();
      if (!name || seen.has(name)) {
        continue;
      }
      seen.add(name);
      const label = String(props.clientQuestionLabelAttr?.get(item).value ?? "").trim();
      const choices = String(props.clientQuestionChoicesAttr?.get(item).value ?? "")
        .split(",")
        .map((choice) => choice.trim())
        .filter((choice) => choice.length > 0);
      entries.push({
        name,
        label: label || name,
        dataType: normalizeClientQuestionType(props.clientQuestionTypeAttr?.get(item).value),
        choices,
        kpi: String(props.clientQuestionKpiExpr?.get(item).value ?? "").trim()
      });
    }
    return entries;
  }, [
    props.clientQuestionsSource,
    props.clientQuestionsSource?.status,
    props.clientQuestionsSource?.items,
    props.clientQuestionNameAttr,
    props.clientQuestionLabelAttr,
    props.clientQuestionTypeAttr,
    props.clientQuestionChoicesAttr,
    props.clientQuestionKpiExpr
  ]);
  const tokenLabelByKey = useMemo(() => {
    const map: Record<string, string> = {};
    for (const entry of tokenCatalog) {
      map[entry.key] = entry.label;
    }
    return map;
  }, [tokenCatalog]);
  const hasTokenCatalog = tokenCatalog.length > 0;
  const tokenToolItems = useMemo<(typeof TOOL_RAIL_ITEMS)[number][]>(() => {
    if (!hasTokenCatalog) {
      return [];
    }
    const wanted = (props.paletteTokenKeys || "")
      .split(",")
      .map((key) => key.trim())
      .filter(Boolean);
    return wanted
      .map((key) => tokenCatalog.find((entry) => entry.key === key))
      .filter((entry): entry is TokenCatalogEntry => Boolean(entry))
      .map((entry) => ({
        id: `${TOKEN_TOOL_ID_PREFIX}${entry.key}`,
        type: "multiVariableText" as FieldType,
        glyph: "",
        tooltip: `${entry.label} (filled automatically)`,
        label: entry.label,
        keyBase: TOKEN_FIELD_KEY_BASE,
        seedLabel: "",
        seedVariablesSampleData: `{${entry.key}}`,
        showLabel: false,
        w: 220,
        h: 22
      }));
  }, [hasTokenCatalog, props.paletteTokenKeys, tokenCatalog]);
  /* Client questions (0.14.0, as the Form Studio toolbox group): a tool per active question places a field of the kind
     that fits its answer. A pick-several question has no field of that kind on a fixed layout: listed, not placeable. */
  const questionToolItems = useMemo<(typeof TOOL_RAIL_ITEMS)[number][]>(
    () =>
      clientQuestionCatalog.map((entry) => ({
        id: `question:${entry.name}`,
        type: (entry.dataType === "boolean"
          ? "checkbox"
          : entry.dataType === "date"
          ? "date"
          : entry.dataType === "singleselect"
          ? "select"
          : "text") as FieldType,
        glyph: entry.kpi ? "KPI" : "Q",
        tooltip: entry.kpi
          ? `Client question. Answers count toward the KPI "${entry.kpi}".`
          : "Client question. Answers on any template are reported together.",
        label: entry.label || entry.name,
        keyBase: entry.name,
        seedLabel: entry.label || entry.name,
        clientQuestion: entry.name,
        seedOptions: entry.choices,
        sub: entry.kpi ? `KPI: ${entry.kpi}` : clientQuestionTypeText(entry.dataType),
        aliases: `question custom field kpi ${entry.name} ${entry.kpi}`
      })),
    [clientQuestionCatalog]
  );
  const visibleToolRailItems = useMemo(
    () =>
      TOOL_RAIL_ITEMS.filter(
        (tool) =>
          paletteToolVisibilityById[tool.id] !== false &&
          // the generic Token item is replaced by the Client data group
          !(hasTokenCatalog && tool.id === TOKEN_FIELD_KEY_BASE)
      ),
    [hasTokenCatalog, paletteToolVisibilityById]
  );
  const placementToolCandidates = useMemo(
    () => [...visibleToolRailItems, ...tokenToolItems, ...questionToolItems],
    [tokenToolItems, visibleToolRailItems, questionToolItems]
  );
  const hasVisibleFieldPropertyControls =
    showPropertyKey ||
    showPropertyLabel ||
    showPropertyShowLabel ||
    showPropertyType ||
    showPropertyPage ||
    showPropertyPosition ||
    showPropertySize ||
    showPropertyFontSize ||
    showPropertyAlignment ||
    showPropertyRequired ||
    showPropertyDuplicateAction ||
    showPropertyDeleteAction;
  const viewerRef = useRef<HTMLDivElement>(null);
  const lastDragPointRef = useRef<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const activePageRenderTaskRef = useRef<PdfjsRenderTask | null>(null);
  const fieldsRef = useRef<TemplateField[]>([]);
  const selectedFieldIdRef = useRef<string | null>(null);
  const undoStackRef = useRef<TemplateField[][]>([]);
  const redoStackRef = useRef<TemplateField[][]>([]);
  const lastLoadedJsonRef = useRef<string | undefined>(undefined);
  const previousLoadedJsonRef = useRef<string | undefined>(undefined);
  const lastLoadedDataJsonRef = useRef<string | undefined>(undefined);
  const lastParsedDataJsonRef = useRef<Record<string, unknown>>({});
  const viewerFieldValuesDirtyRef = useRef(false);
  const activeSigWebCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeSigWebFieldKeyRef = useRef<string | null>(null);
  const sigWebLiveTimerRef = useRef<unknown>(undefined);
  const sigWebEventTimerRef = useRef<number | null>(null);
  const previousSigWebPenUpHandlerRef = useRef<unknown>(undefined);
  const isPersistingSigWebRef = useRef(false);
  const persistSigWebCanvasValueRef = useRef<(() => void) | null>(null);

  const [fields, setFields] = useState<TemplateField[]>([]);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [placementToolId, setPlacementToolId] = useState<string | null>(null);
  // Insert client data picker: "insert" appends to the selected field's content,
  // "add" drops a new token field on the page.
  const [tokenPicker, setTokenPicker] = useState<
    { mode: "insert" | "add"; tab: TokenKind; anchor?: { x: number; y: number } } | null
  >(null);
  const [tokenSearch, setTokenSearch] = useState("");
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [resetArmed, setResetArmed] = useState(false);
  const [recentTokenKeys, setRecentTokenKeys] = useState<string[]>(() =>
    readRecentTokenKeys()
  );
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const [snapEnabled, setSnapEnabled] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [pdfDoc, setPdfDoc] = useState<PdfjsDocumentProxy | null>(null);
  const [imageBackgroundUrl, setImageBackgroundUrl] = useState<string | null>(
    null
  );
  const [imageNaturalSize, setImageNaturalSize] = useState<PageSize | null>(
    null
  );
  const [pageSize, setPageSize] = useState<PageSize>(DEFAULT_PAGE_SIZE);
  const [renderScale, setRenderScale] = useState(1);
  const [containerWidth, setContainerWidth] = useState<number | null>(null);
  const [pageSizes, setPageSizes] = useState<PageSize[]>([]);
  const [visiblePage, setVisiblePage] = useState(1);
  const [scrollHost, setScrollHost] = useState<HTMLDivElement | null>(null);
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [pdfRefreshCounter, setPdfRefreshCounter] = useState(0);
  const importTemplateInputRef = useRef<HTMLInputElement | null>(null);
  const replacePdfInputRef = useRef<HTMLInputElement | null>(null);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [dataJsonError, setDataJsonError] = useState<string | null>(null);
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [viewerFieldValues, setViewerFieldValues] = useState<
    Record<string, ViewerFieldValue>
  >({});
  const [activeViewerSignatureFieldId, setActiveViewerSignatureFieldId] =
    useState<string | null>(null);
  const [showTypedSignatureEditor, setShowTypedSignatureEditor] = useState(false);
  const [typedSignatureDraft, setTypedSignatureDraft] = useState("");
  const [viewerSignatureMessage, setViewerSignatureMessage] = useState<
    string | null
  >(null);
  const [viewerSaveAttempted, setViewerSaveAttempted] = useState(false);
  const [sigWebState, setSigWebState] = useState<
    "idle" | "loading" | "ready" | "error"
  >("idle");
  const [sigWebError, setSigWebError] = useState<string | null>(null);
  const [pageThumbs, setPageThumbs] = useState<Record<number, string>>({});
  const [isBuildingThumbs, setIsBuildingThumbs] = useState(false);
  const [pageJumpInput, setPageJumpInput] = useState("1");
  const [draggedFieldListItemId, setDraggedFieldListItemId] = useState<
    string | null
  >(null);
  const [fieldListDropTargetId, setFieldListDropTargetId] = useState<
    string | null
  >(null);
  const [optionDraft, setOptionDraft] = useState("");
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  /* signers (v0.9): who the next place is for ("" = anyone, not tracked; null = not chosen yet, the first signer) */
  const [placingForChoice, setPlacingForChoice] = useState<string | null>(null);
  /* palette search ("Find a tool…"): view state only */
  const [paletteSearch, setPaletteSearch] = useState("");
  const [extraSelectedIds, setExtraSelectedIds] = useState<string[]>([]);
  const [checkIssues, setCheckIssues] = useState<Array<{ fieldId?: string; text: string }> | null>(null);
  const imageObjectUrlRef = useRef<string | null>(null);
  const dataSourceItem = useMemo(
    () => props.dataSource?.[0],
    [props.dataSource]
  );
  const configuredSaveAction = props.saveButtonAction ?? dataSourceItem?.onSaveAction;
  const fieldKeySourceMode: FieldKeySourceMode = isFieldKeySourceMode(
    props.fieldKeySourceMode
  )
    ? props.fieldKeySourceMode
    : "manual";
  const fieldKeyOptionsSource = props.fieldKeyOptionsSource;
  const fieldKeyOptionAttribute = props.fieldKeyOptionAttribute;
  const fieldKeySchemaJsonValue = dataSourceItem?.fieldKeySchemaJsonAttr;
  const tokenContextJsonValue = dataSourceItem?.tokenContextJsonAttr;
  const tokenContextValues = useMemo<Record<string, unknown>>(() => {
    if (isDesignPreview) {
      // Designer Preview: the token list's examples stand in for a client.
      const samples: Record<string, unknown> = {};
      for (const entry of tokenCatalog) {
        if (entry.sample) {
          samples[entry.key] = entry.sample;
        }
      }
      return samples;
    }
    const raw =
      tokenContextJsonValue && tokenContextJsonValue.status === "available"
        ? tokenContextJsonValue.value || ""
        : "";
    if (!raw.trim()) {
      return {};
    }
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch (_error) {
      return {};
    }
  }, [
    tokenContextJsonValue,
    tokenContextJsonValue?.status,
    tokenContextJsonValue?.value,
    isDesignPreview,
    tokenCatalog
  ]);

  const revokeImageObjectUrl = useCallback(() => {
    if (imageObjectUrlRef.current) {
      URL.revokeObjectURL(imageObjectUrlRef.current);
      imageObjectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    fieldsRef.current = fields;
  }, [fields]);

  useEffect(() => {
    if (!isViewerMode) {
      setViewerSaveAttempted(false);
    }
  }, [isViewerMode]);

  useEffect(() => {
    selectedFieldIdRef.current = selectedFieldId;
  }, [selectedFieldId]);

  useEffect(() => {
    return () => {
      revokeImageObjectUrl();
    };
  }, [revokeImageObjectUrl]);

  const sigWebUrlResolution = useMemo(
    () => resolveTextTemplateValue((props as any).sigWebScriptUrl),
    [(props as any).sigWebScriptUrl]
  );
  const configuredSigWebUrl = sigWebUrlResolution.value;
  // pdf.js comes from the app's single pinned copy (sharedPdfjs.ts), shared with
  // olari.PdfViewer. The pdfJsScriptUrl / pdfJsWorkerUrl props are ignored since 0.4.0.
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    loadSharedPdfjs().catch(() => undefined);
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !isViewerMode) {
      setSigWebState("idle");
      setSigWebError(null);
      return;
    }

    if (isTouchOnlyDevice()) {
      setSigWebState("idle");
      setSigWebError(null);
      return;
    }

    if (sigWebUrlResolution.isLoading) {
      setSigWebState("loading");
      setSigWebError(null);
      return;
    }

    const initializeSigWeb = () => {
      const activationError = activateSigWebTablet(window as any);
      if (activationError) {
        // Opening the page is not an error: a failed start stays silent. The red alert is shown only when
        // the user starts a pad signature (prepareSigWebForField / importSignatureFromSigWeb).
        setSigWebState("error");
        setSigWebError(null);
        return;
      }
      setSigWebState("ready");
      setSigWebError(null);
    };

    const existingCaptureFunction = resolveSigWebCaptureFunction(window as any);
    if (!configuredSigWebUrl) {
      if (existingCaptureFunction) {
        initializeSigWeb();
        return () => {
          if (sigWebEventTimerRef.current !== null) {
            window.clearInterval(sigWebEventTimerRef.current);
            sigWebEventTimerRef.current = null;
          }
          (window as any).onSigPenUp = previousSigWebPenUpHandlerRef.current;
          stopSigWebLiveCapture(window as any, sigWebLiveTimerRef.current);
          sigWebLiveTimerRef.current = undefined;
        };
      } else {
        setSigWebState("idle");
        setSigWebError(null);
      }
      return;
    }

    let cancelled = false;
    setSigWebState("loading");
    setSigWebError(null);
    loadExternalScript(configuredSigWebUrl)
      .then(() => {
        if (cancelled) {
          return;
        }
        const captureFunction = resolveSigWebCaptureFunction(window as any);
        if (!captureFunction) {
          setSigWebState("error");
          setSigWebError(null);
          return;
        }
        initializeSigWeb();
      })
      .catch((_error) => {
        if (cancelled) {
          return;
        }
        // No SigWeb on this device: silent on open; the form can still be filled out.
        setSigWebState("error");
        setSigWebError(null);
      });

    return () => {
      cancelled = true;
      if (sigWebEventTimerRef.current !== null) {
        window.clearInterval(sigWebEventTimerRef.current);
        sigWebEventTimerRef.current = null;
      }
      (window as any).onSigPenUp = previousSigWebPenUpHandlerRef.current;
      stopSigWebLiveCapture(window as any, sigWebLiveTimerRef.current);
      sigWebLiveTimerRef.current = undefined;
    };
  }, [isViewerMode, configuredSigWebUrl, sigWebUrlResolution.isLoading]);

  /* ---------------------------------------------------------------- signers on a document (v0.9) */
  const lineStates = useMemo<LineState[]>(
    () => parseLineStates(tokenContextValues.__lines),
    [tokenContextValues]
  );
  const lineByKey = useMemo(() => {
    const map: Record<string, LineState> = {};
    for (const line of lineStates) {
      map[line.key] = line;
    }
    return map;
  }, [lineStates]);
  /** The line whose turn the widget guides: the first open line of the wanted kind whose step is open. */
  const turnCandidate = useMemo<LineState | null>(() => {
    if (!isViewerMode || !props.turnFor || props.turnFor === "none") {
      return null;
    }
    return (
      lineStates.find((line) => line.kind === props.turnFor && line.status === "open" && line.turn) || null
    );
  }, [isViewerMode, lineStates, props.turnFor]);
  /* walk10: with turnStart "trigger" the turn waits until someone clicks a ".pdf-turn-start" element on the page */
  const turnStartMode: "auto" | "trigger" = (props as any).turnStart === "trigger" ? "trigger" : "auto";
  const [turnTriggered, setTurnTriggered] = useState(false);
  const turnCandidateKey = turnCandidate ? turnCandidate.key : "";
  const turnCandidateNeedsWalk = useMemo(
    () =>
      turnCandidateKey !== "" &&
      fields.some((field) => {
        const place = parsePlaceKey(field.key);
        return place
          ? place.signerKey === turnCandidateKey && place.part === "initials"
          : field.owner === turnCandidateKey;
      }),
    [fields, turnCandidateKey]
  );
  useEffect(() => {
    setTurnTriggered(false);
  }, [turnCandidateKey]);
  useEffect(() => {
    if (turnStartMode !== "trigger" || !turnCandidateNeedsWalk || turnTriggered) {
      return;
    }
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || !target.closest || !target.closest(".pdf-turn-start")) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      setTurnTriggered(true);
      window.setTimeout(() => {
        const host = document.querySelector(".pdf-template-designer__turn-draw");
        if (host && (host as HTMLElement).scrollIntoView) {
          (host as HTMLElement).scrollIntoView({ block: "center", behavior: "smooth" });
        }
      }, 80);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [turnStartMode, turnCandidateNeedsWalk, turnTriggered]);
  const turnLine = turnStartMode === "trigger" && !turnTriggered ? null : turnCandidate;
  /* walk11: the signature pad in the staff-started walk. "" = pad off; otherwise the box the pad is signing for. */
  const [turnPadTarget, setTurnPadTarget] = useState<"" | "signature" | "initials">("");
  const [turnPadNote, setTurnPadNote] = useState<string | null>(null);
  const turnPadOffered = turnStartMode === "trigger" && typeof window !== "undefined" && !isTouchOnlyDevice();
  const turnPadSettersRef = useRef<{ signature: (value: string) => void; initials: (value: string) => void } | null>(null);
  const armTurnPad = useCallback(
    (target: "signature" | "initials") => {
      const globalObject = window as any;
      const start = () => {
        const problem = activateSigWebTablet(globalObject);
        if (problem) {
          setTurnPadTarget("");
          setTurnPadNote(problem);
          return;
        }
        clearSigWebTablet(globalObject);
        setTurnPadTarget(target);
        setTurnPadNote(
          target === "signature"
            ? "Sign on the pad, then click Take from pad."
            : "Write your initials on the pad, then click Take from pad."
        );
      };
      if (resolveSigWebCaptureFunction(globalObject)) {
        start();
        return;
      }
      const scriptUrl = resolveTextTemplateValue((props as any).sigWebScriptUrl).value || "/resources/SigWebTablet.js";
      setTurnPadNote("Looking for the signature pad...");
      loadExternalScript(scriptUrl)
        .then(() => {
          if (resolveSigWebCaptureFunction(globalObject)) {
            start();
          } else {
            setTurnPadNote(SIGWEB_NO_PAD_MESSAGE);
          }
        })
        .catch(() => setTurnPadNote(SIGWEB_NO_PAD_MESSAGE));
    },
    [(props as any).sigWebScriptUrl]
  );
  const stopTurnPad = useCallback(() => {
    if (typeof window !== "undefined") {
      try {
        clearSigWebTablet(window as any);
        deactivateSigWebTablet(window as any);
      } catch (_error) {
        // the pad may already be gone
      }
    }
    setTurnPadTarget("");
  }, []);
  const takeFromTurnPad = useCallback(async () => {
    const target = turnPadTarget;
    if (!target || typeof window === "undefined") {
      return;
    }
    const globalObject = window as any;
    const captureFunction = resolveSigWebCaptureFunction(globalObject);
    const points = getSigWebPointCount(globalObject);
    if (!captureFunction || (points !== undefined && points <= 0)) {
      setTurnPadNote("Nothing on the pad yet. Sign on the pad first, then click Take from pad.");
      return;
    }
    applySigWebImageDefaults(globalObject);
    const captured = await captureSignatureFromSigWeb(captureFunction);
    if (!captured) {
      setTurnPadNote("The pad returned no signature. Sign on the pad again, then click Take from pad.");
      return;
    }
    const ink = await padImageToInkPng(captured);
    const setters = turnPadSettersRef.current;
    if (setters) {
      (target === "signature" ? setters.signature : setters.initials)(ink);
    }
    stopTurnPad();
    setTurnPadNote(null);
  }, [turnPadTarget, stopTurnPad]);
  useEffect(() => {
    // the walk ended or was cancelled: switch the pad off
    if (!turnLine && turnPadTarget) {
      stopTurnPad();
      setTurnPadNote(null);
    }
  }, [turnLine, turnPadTarget, stopTurnPad]);
  /* "Sign like paper": the document type has no steps, so the server sends "__paper". A signer's box is then an
     ordinary answer of whoever has the document open, stored under "paper.<key>"; the PDF prints it in the same box. */
  const paperMode = isViewerMode && String(tokenContextValues.__paper) === "true";
  useEffect(() => {
    if (!paperMode) {
      return;
    }
    setFields((previous) =>
      previous.some((field) => isSignatureLineKey(field.key))
        ? previous.map((field) => (isSignatureLineKey(field.key) ? { ...field, key: `paper.${field.key}` } : field))
        : previous
    );
  }, [paperMode, fields]);
  /* 0.10.0: once nobody can sign a place any more, an empty place says why (same words and rules as Form Studio and the
     finished PDF, formstudio.overlay.OverlayDocuments.emptyPlaceReasons). Signer rows exist from "Send for signature" on. */
  const signingPastDrafting = isViewerMode && !paperMode && lineStates.length > 0;
  const signingAnyTurn = lineStates.some((line) => line.status === "open" && line.turn);
  const emptyPlaceReason = useCallback(
    (field: TemplateField): string => {
      if (!signingPastDrafting || fieldShapeOf(field)) {
        return "";
      }
      const place = parsePlaceKey(field.key);
      if (!place) {
        // a signature box that belongs to no signer: answers are locked once the document left drafting
        return field.type === "signature" && !field.key.startsWith("paper.") ? "Not signed" : "";
      }
      const line = lineByKey[place.signerKey];
      if (!line) {
        return "Not signed";
      }
      if (line.status === "waived") {
        return "Waived";
      }
      if (line.status === "signed") {
        return place.part === "initials" ? "Not initialed" : place.part === "signature" ? "Not signed" : "";
      }
      return signingAnyTurn ? "" : "Not signed";
    },
    [signingPastDrafting, signingAnyTurn, lineByKey]
  );
  /* 0.11.0 (as Form Studio 0.21.0): a turn that starts by itself (client signing, portal) begins in the document. No
     "Ready to sign?" bar and no "Start signing": the places are live at once; a tap on one asks for the drawing when
     there is none yet and fills that place. "draw" first when staff started it with "Sign here with the client". */
  const turnDirect = turnStartMode !== "trigger";
  const [turnPhase, setTurnPhase] = useState<"draw" | "walk" | "sending">(turnDirect ? "walk" : "draw");
  /* the place whose tap asked for the drawing (null = none, -1 = redraw only) */
  const [turnPendingTap, setTurnPendingTap] = useState<number | null>(null);
  /* the signer asked to draw again instead of using the drawing of this sitting */
  const [turnRedraw, setTurnRedraw] = useState(false);
  const turnWalking = turnPhase === "walk" || turnPhase === "sending";
  const [turnSignature, setTurnSignature] = useState("");
  const [turnInitials, setTurnInitials] = useState("");
  const [turnTypedName, setTurnTypedName] = useState("");
  // "Draw a new signature" opens empty pads; Cancel puts the drawing back
  const turnPadBackup = useRef<{ signature: string; initials: string; typedName: string } | null>(null);
  /* the drawings cut down to their ink: what the places show and what is sent */
  const [turnSignatureInk, setTurnSignatureInk] = useState("");
  const [turnInitialsInk, setTurnInitialsInk] = useState("");
  const [turnUseTyped, setTurnUseTyped] = useState(false);
  turnPadSettersRef.current = { signature: setTurnSignature, initials: setTurnInitials };
  const [turnDone, setTurnDone] = useState<Record<string, string>>({});
  const [turnAnswers, setTurnAnswers] = useState<Record<string, ViewerFieldValue>>({});
  const [turnIndex, setTurnIndex] = useState(0);
  const [turnMessage, setTurnMessage] = useState<string | null>(null);
  const turnLineKey = turnLine ? turnLine.key : "";
  useEffect(() => {
    // another signer, or the turn ended: start clean
    setTurnPhase(turnStartMode === "trigger" ? "draw" : "walk");
    setTurnPendingTap(null);
    setTurnRedraw(false);
    setTurnSignature("");
    setTurnInitials("");
    setTurnTypedName("");
    setTurnSignatureInk("");
    setTurnInitialsInk("");
    setTurnUseTyped(false);
    setTurnDone({});
    setTurnAnswers({});
    setTurnIndex(0);
    setTurnMessage(null);
    // the drawing of an earlier document of this sitting is ready at once
    const kept = turnStartMode === "trigger" ? null : recallTurnInk(turnInkOwner(tokenContextValues, turnLine));
    if (!kept) {
      return undefined;
    }
    let alive = true;
    setTurnSignature(kept.signature);
    setTurnInitials(kept.initials || "");
    void Promise.all([
      cropInkDataUrl(kept.signature),
      kept.initials ? cropInkDataUrl(kept.initials) : Promise.resolve("")
    ]).then(([signatureInk, initialsInk]) => {
      if (alive) {
        setTurnSignatureInk(signatureInk);
        setTurnInitialsInk(initialsInk);
      }
    });
    return () => {
      alive = false;
    };
  }, [turnLineKey]);

  const templateJsonValue = useMemo(() => {
    return dataSourceItem?.templateJsonAttr;
  }, [dataSourceItem]);
  const dataJsonValue = useMemo(() => {
    return dataSourceItem?.dataJsonAttr;
  }, [dataSourceItem]);
  // Viewer on a read-only Data JSON attribute (read-only data view, no write access, locked document): show, do not edit.
  const isViewerLocked =
    isViewerMode &&
    Boolean(
      dataJsonValue &&
        dataJsonValue.status === "available" &&
        dataJsonValue.readOnly
    );
  const isViewerLockedRef = useRef(false);
  isViewerLockedRef.current = isViewerLocked;

  const basePdfSource = useMemo(
    () => dataSourceItem?.basePdfSource,
    [dataSourceItem]
  );
  const contextObjectId = useMemo(
    () => resolveContextObjectId(dataSourceItem),
    [dataSourceItem]
  );
  const basePdfFromDatasourceId = useMemo(
    () => resolveFirstDatasourceObjectId(basePdfSource),
    [basePdfSource]
  );

  const basePdfId = basePdfFromDatasourceId || contextObjectId;
  const templateJsonText =
    templateJsonValue && templateJsonValue.status === "available"
      ? templateJsonValue.value || ""
      : "";
  const dataJsonText =
    dataJsonValue && dataJsonValue.status === "available"
      ? dataJsonValue.value || ""
      : "";
  const fieldKeySchemaJsonText =
    fieldKeySchemaJsonValue && fieldKeySchemaJsonValue.status === "available"
      ? fieldKeySchemaJsonValue.value || ""
      : "";
  const isDataJsonBound = Boolean(
    dataJsonValue && dataJsonValue.status === "available"
  );
  // Designer Preview says itself that nothing is saved.
  const showViewerDataJsonBindingWarning =
    isViewerMode && !isDataJsonBound && !isDesignPreview;
  const jsonKeyOptionsState = useMemo(
    () => parseFieldKeyOptionsJson(fieldKeySchemaJsonText),
    [fieldKeySchemaJsonText]
  );
  const datasourceKeyOptionsState = useMemo(() => {
    if (!fieldKeyOptionsSource) {
      return { options: [] as KeyOption[], loading: false };
    }
    if (!fieldKeyOptionAttribute) {
      return {
        options: [] as KeyOption[],
        loading: false,
        error: "Configure 'Field key option attribute' for datasource mode."
      };
    }

    const sourceStatus = normalizeStatus((fieldKeyOptionsSource as any).status);
    const items = fieldKeyOptionsSource.items || [];
    const options: KeyOption[] = [];

    for (const item of items) {
      const attributeValue = fieldKeyOptionAttribute.get(item);
      if (
        !attributeValue ||
        normalizeStatus((attributeValue as any).status) !== "available"
      ) {
        continue;
      }
      const raw = toTrimmedString((attributeValue as any).value);
      if (!raw) {
        continue;
      }
      options.push({ value: raw, label: raw });
    }

    return {
      options: dedupeKeyOptions(options),
      loading: sourceStatus === "loading",
      error:
        sourceStatus !== "loading" && items.length > 0 && options.length === 0
          ? "Datasource returned no usable key values."
          : undefined
    };
  }, [fieldKeyOptionsSource, fieldKeyOptionAttribute]);

  useEffect(() => {
    if (!templateJsonValue || templateJsonValue.status !== "available") {
      return;
    }

    const incoming = templateJsonValue.value || "";
    if (incoming === lastLoadedJsonRef.current) {
      return;
    }
    // After commitTemplate, Mendix re-renders once with the attribute's previous value
    // before the new one lands. That echo is not an external change: ignoring it keeps
    // the undo/redo history (and the just-edited fields) intact.
    if (incoming === previousLoadedJsonRef.current) {
      return;
    }

    const parsed = parseTemplateJson(incoming);
    if (parsed.error) {
      setJsonError(parsed.error);
      return;
    }

    setJsonError(null);
    setFields(parsed.fields);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setGuides([]);
    lastLoadedJsonRef.current = incoming;
    if (!selectedFieldId && parsed.fields.length > 0) {
      setSelectedFieldId(parsed.fields[0].id);
    }
  }, [templateJsonText, templateJsonValue, selectedFieldId]);

  useEffect(() => {
    setViewerFieldValues((previousValues) => {
      const nextValues: Record<string, ViewerFieldValue> = {};
      for (const field of fields) {
        nextValues[field.key] = initialViewerFieldValue(
          field,
          previousValues[field.key]
        );
      }
      const previousKeys = Object.keys(previousValues);
      const nextKeys = Object.keys(nextValues);
      if (previousKeys.length === nextKeys.length) {
        let hasChanged = false;
        for (const key of nextKeys) {
          if (previousValues[key] !== nextValues[key]) {
            hasChanged = true;
            break;
          }
        }
        if (!hasChanged) {
          return previousValues;
        }
      }
      return nextValues;
    });

    setActiveViewerSignatureFieldId((previousFieldId) =>
      previousFieldId &&
      fields.some(
        (field) => field.type === "signature" && field.id === previousFieldId
      )
        ? previousFieldId
        : null
    );
  }, [fields]);

  useEffect(() => {
    if (!isViewerMode || !isDataJsonBound) {
      setDataJsonError(null);
      lastLoadedDataJsonRef.current = undefined;
      lastParsedDataJsonRef.current = {};
      viewerFieldValuesDirtyRef.current = false;
      setViewerFieldValues((previousValues) => {
        const nextValues: Record<string, ViewerFieldValue> = {};
        for (const field of fields) {
          nextValues[field.key] = initialViewerFieldValue(field, undefined);
        }
        const previousKeys = Object.keys(previousValues);
        const nextKeys = Object.keys(nextValues);
        if (
          previousKeys.length === nextKeys.length &&
          nextKeys.every((key) => previousValues[key] === nextValues[key])
        ) {
          return previousValues;
        }
        return nextValues;
      });
      return;
    }

    const incoming = dataJsonText || "";
    lastLoadedDataJsonRef.current = incoming;

    const parsed = parseDataJson(incoming);
    if (parsed.error) {
      setDataJsonError(parsed.error);
      lastParsedDataJsonRef.current = {};
      viewerFieldValuesDirtyRef.current = false;
      setViewerFieldValues((previousValues) => {
        const nextValues: Record<string, ViewerFieldValue> = {};
        for (const field of fields) {
          nextValues[field.key] = initialViewerFieldValue(field, undefined);
        }
        const previousKeys = Object.keys(previousValues);
        const nextKeys = Object.keys(nextValues);
        if (
          previousKeys.length === nextKeys.length &&
          nextKeys.every((key) => previousValues[key] === nextValues[key])
        ) {
          return previousValues;
        }
        return nextValues;
      });
      return;
    }

    setDataJsonError(null);
    lastParsedDataJsonRef.current = parsed.values;
    viewerFieldValuesDirtyRef.current = false;
    setViewerFieldValues((previousValues) => {
      const nextValues: Record<string, ViewerFieldValue> = {};
      for (const field of fields) {
        const normalized = normalizeViewerValueFromPdfField(
          field,
          parsed.values[field.key]
        );
        const shouldUseComputedDefault =
          isComputedTokenKey(field.key) &&
          typeof normalized === "string" &&
          normalized.trim().length === 0;
        nextValues[field.key] =
          normalized === undefined || shouldUseComputedDefault
            ? initialViewerFieldValue(field, undefined)
            : normalized;
      }
      const previousKeys = Object.keys(previousValues);
      const nextKeys = Object.keys(nextValues);
      if (
        previousKeys.length === nextKeys.length &&
        nextKeys.every((key) => previousValues[key] === nextValues[key])
      ) {
        return previousValues;
      }
      return nextValues;
    });
  }, [isViewerMode, isDataJsonBound, dataJsonText, fields, designPreviewReset]);

  useEffect(() => {
    setPageJumpInput(String(isContinuousLayout ? visiblePage : pageIndex + 1));
  }, [pageIndex, visiblePage, isContinuousLayout]);

  useEffect(() => {
    if (!pdfDoc || !isContinuousLayout) {
      setPageSizes([]);
      return;
    }
    let cancelled = false;
    (async () => {
      const sizes: PageSize[] = [];
      for (let n = 1; n <= pdfDoc.numPages; n++) {
        const page = await pdfDoc.getPage(n);
        const viewport = page.getViewport({ scale: 1 });
        sizes.push({ width: viewport.width, height: viewport.height });
      }
      if (!cancelled) {
        setPageSizes(sizes);
        setVisiblePage(1);
      }
    })().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, isContinuousLayout]);

  useEffect(() => {
    if (!viewerRef.current) {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      if (!entries.length) {
        return;
      }
      const width = entries[0].contentRect.width;
      setContainerWidth(width);
    });

    observer.observe(viewerRef.current);
    return () => observer.disconnect();
    // The designer and the viewer (Designer Preview) draw the pages in
    // different elements: observe the one on screen.
  }, [isViewerMode, isReadOnlyMode]);

  useEffect(() => {
    if (!basePdfId) {
      setPdfDoc(null);
      setImageBackgroundUrl(null);
      setImageNaturalSize(null);
      setRenderError(null);
      revokeImageObjectUrl();
      return;
    }
    let cancelled = false;
    const loadPdf = async () => {
      setLoadingPdf(true);
      setRenderError(null);
      try {
        const mxGlobal = (window as any).mx;
        if (!mxGlobal?.data?.getDocumentUrl) {
          throw new Error("mx.data.getDocumentUrl is not available.");
        }
        // Mendix 11.12 changed mx.data.getDocumentUrl to return a Promise<string>
        // (previously a synchronous string). Await handles both shapes; without it
        // the Promise stringifies to "[object Promise]" and fetch 400s.
        const url = await mxGlobal.data.getDocumentUrl(basePdfId);
        const response = await fetch(url);
        if (!response.ok) {
          throw new Error(`Failed to load PDF. HTTP ${response.status}.`);
        }
        const blob = await response.blob();
        const data = await blob.arrayBuffer();

        try {
          const pdfjs = await loadSharedPdfjs();
          // Untrusted uploads (pentest F-2026-18787): no eval'd font programs, no XFA.
          const doc = await pdfjs.getDocument({
            data,
            isEvalSupported: false,
            enableXfa: false
          }).promise as unknown as PdfjsDocumentProxy;
          if (!cancelled) {
            setPdfDoc(doc);
            setPageIndex(0);
            setImageBackgroundUrl(null);
            setImageNaturalSize(null);
            revokeImageObjectUrl();
          }
          return;
        } catch (pdfError) {
          try {
            const loadedImage = await loadImageFromBlob(blob);
            if (!cancelled) {
              revokeImageObjectUrl();
              imageObjectUrlRef.current = loadedImage.url;
              setImageBackgroundUrl(loadedImage.url);
              setImageNaturalSize({
                width: loadedImage.width,
                height: loadedImage.height
              });
              setPdfDoc(null);
              setPageIndex(0);
            } else {
              URL.revokeObjectURL(loadedImage.url);
            }
          } catch (imageError) {
            const pdfMessage =
              pdfError instanceof Error
                ? pdfError.message
                : "Unknown PDF parse error.";
            const imageMessage =
              imageError instanceof Error
                ? imageError.message
                : "Unknown image parse error.";
            throw new Error(
              `Failed to load base document as PDF (${pdfMessage}) or image (${imageMessage}).`
            );
          }
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to load PDF.";
        if (!cancelled) {
          setRenderError(message);
          setPdfDoc(null);
          setImageBackgroundUrl(null);
          setImageNaturalSize(null);
          revokeImageObjectUrl();
        }
      } finally {
        if (!cancelled) {
          setLoadingPdf(false);
        }
      }
    };

    loadPdf();
    return () => {
      cancelled = true;
    };
  }, [
    basePdfId,
    revokeImageObjectUrl,
    pdfRefreshCounter
  ]);

  useEffect(() => {
    if (!pdfDoc) {
      return;
    }
    if (pageIndex > pdfDoc.numPages - 1) {
      setPageIndex(0);
    }
  }, [pdfDoc, pageIndex]);

  useEffect(() => {
    if (!imageBackgroundUrl) {
      return;
    }
    if (pageIndex !== 0) {
      setPageIndex(0);
    }
  }, [imageBackgroundUrl, pageIndex]);

  useEffect(() => {
    if (!pdfDoc) {
      if (activePageRenderTaskRef.current?.cancel) {
        try {
          activePageRenderTaskRef.current.cancel();
        } catch (_error) {
          // Ignore render cancellation failures.
        }
      }
      activePageRenderTaskRef.current = null;
      return;
    }

    let cancelled = false;
    const renderPage = async () => {
      try {
        if (!cancelled) {
          setRenderError(null);
        }
        if (activePageRenderTaskRef.current?.cancel) {
          try {
            activePageRenderTaskRef.current.cancel();
          } catch (_error) {
            // Ignore render cancellation failures.
          }
          activePageRenderTaskRef.current = null;
        }
        const page = await pdfDoc.getPage(pageIndex + 1);
        const viewport = page.getViewport({ scale: 1 });
        const fitScale = containerWidth
          ? Math.min(containerWidth / viewport.width, 2)
          : 1;
        const nextScale = fitScale * zoom;
        if (!cancelled) {
          setPageSize({ width: viewport.width, height: viewport.height });
          setRenderScale(nextScale);
        }
        const canvas = canvasRef.current;
        if (!canvas) {
          return;
        }
        const context = canvas.getContext("2d");
        if (!context) {
          return;
        }
        const scaledViewport = page.getViewport({ scale: nextScale });
        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;
        canvas.style.width = `${scaledViewport.width}px`;
        canvas.style.height = `${scaledViewport.height}px`;
        const renderTask = page.render({
          canvasContext: context,
          viewport: scaledViewport
        });
        activePageRenderTaskRef.current = renderTask;
        await renderTask.promise;
        if (activePageRenderTaskRef.current === renderTask) {
          activePageRenderTaskRef.current = null;
        }
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Failed to render page.";
        const normalizedMessage = message.toLowerCase();
        if (
          normalizedMessage.includes("renderingcancelledexception") ||
          normalizedMessage.includes("rendering cancelled")
        ) {
          return;
        }
        if (
          normalizedMessage.includes(
            "cannot use the same canvas during multiple render"
          )
        ) {
          return;
        }
        if (!cancelled) {
          setRenderError(message);
        }
      }
    };

    renderPage();
    return () => {
      cancelled = true;
      const activeTask = activePageRenderTaskRef.current;
      if (activeTask?.cancel) {
        try {
          activeTask.cancel();
        } catch (_error) {
          // Ignore render cancellation failures.
        }
      }
      if (activePageRenderTaskRef.current === activeTask) {
        activePageRenderTaskRef.current = null;
      }
    };
  }, [pdfDoc, pageIndex, containerWidth, zoom]);

  useEffect(() => {
    if (pdfDoc || !imageNaturalSize) {
      return;
    }

    const fitScale = containerWidth
      ? Math.min(containerWidth / imageNaturalSize.width, 2)
      : 1;
    setPageSize({
      width: imageNaturalSize.width,
      height: imageNaturalSize.height
    });
    setRenderScale(fitScale * zoom);
  }, [pdfDoc, imageNaturalSize, containerWidth, zoom]);

  useEffect(() => {
    if (!pdfDoc) {
      if (imageBackgroundUrl) {
        setPageThumbs({ 0: imageBackgroundUrl });
      } else {
        setPageThumbs({});
      }
      setIsBuildingThumbs(false);
      return;
    }

    let cancelled = false;
    setPageThumbs({});
    setIsBuildingThumbs(true);

    const buildThumbs = async () => {
      const thumbWidth = 120;
      for (let page = 1; page <= pdfDoc.numPages; page += 1) {
        try {
          const proxy = await pdfDoc.getPage(page);
          const baseViewport = proxy.getViewport({ scale: 1 });
          const scale = thumbWidth / baseViewport.width;
          const viewport = proxy.getViewport({ scale });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) {
            continue;
          }
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await proxy.render({ canvasContext: context, viewport }).promise;
          const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
          if (!cancelled) {
            setPageThumbs((prev) => ({ ...prev, [page - 1]: dataUrl }));
          }
        } catch (_error) {
          if (cancelled) {
            return;
          }
        }
      }
      if (!cancelled) {
        setIsBuildingThumbs(false);
      }
    };

    buildThumbs();
    return () => {
      cancelled = true;
    };
  }, [pdfDoc, imageBackgroundUrl]);

  const runConfiguredAction = useCallback(
    (actionValue?: { canExecute: boolean; execute: () => void }) => {
      // Designer Preview never runs a page action (Save, On change, turn).
      if (designPreviewRef.current) {
        return;
      }
      if (actionValue?.canExecute) {
        actionValue.execute();
      }
    },
    []
  );

  const handleHeaderCheckboxChange = useCallback(
    (nextChecked: boolean) => {
      const attribute = props.headerCheckboxAttribute;
      if (!attribute || attribute.status !== "available" || attribute.readOnly) {
        return;
      }

      try {
        attribute.setValue(nextChecked);
      } catch (error) {
        console.warn("Failed to update header checkbox attribute.", error);
        return;
      }

      runConfiguredAction(props.headerCheckboxOnChangeAction);
    },
    [
      props.headerCheckboxAttribute,
      props.headerCheckboxOnChangeAction,
      runConfiguredAction
    ]
  );

  const commitDataJson = useCallback(
    (
      nextViewerValues: Record<string, ViewerFieldValue>,
      options: {
        runSaveAction?: boolean;
        runOnChangeAction?: boolean;
      } = {}
    ) => {
      // Designer Preview: answers stay in the widget, nothing is written.
      if (designPreviewRef.current) {
        return;
      }
      const { runSaveAction = false, runOnChangeAction = false } = options;
      const attribute = dataSourceItem?.dataJsonAttr;
      if (attribute && attribute.status === "available") {
        const payloadObject = buildDataPayload(
          fieldsRef.current,
          nextViewerValues,
          lastParsedDataJsonRef.current
        );
        const payload = buildDataJson(
          fieldsRef.current,
          nextViewerValues,
          lastParsedDataJsonRef.current
        );
        if ((attribute.value || "") !== payload) {
          try {
            attribute.setValue(payload);
            lastLoadedDataJsonRef.current = payload;
            lastParsedDataJsonRef.current = payloadObject;
          } catch (error) {
            console.warn("Failed to update Data JSON attribute.", error);
          }
        }
      }

      if (runOnChangeAction) {
        runConfiguredAction(dataSourceItem?.onChangeAction);
      }

      if (runSaveAction) {
        runConfiguredAction(configuredSaveAction);
      }
    },
    [dataSourceItem, configuredSaveAction, runConfiguredAction]
  );

  useEffect(() => {
    if (
      !isViewerMode ||
      !isDataJsonBound ||
      !viewerFieldValuesDirtyRef.current
    ) {
      return;
    }
    viewerFieldValuesDirtyRef.current = false;
    commitDataJson(viewerFieldValues);
  }, [isViewerMode, isDataJsonBound, viewerFieldValues, commitDataJson]);

  const commitTemplate = useCallback(
    (
      nextFields: TemplateField[],
      options: {
        runSaveAction?: boolean;
        runOnChangeAction?: boolean;
      } = {}
    ) => {
      const { runSaveAction = false, runOnChangeAction = true } = options;
      const payload = buildTemplateJson(nextFields, basePdfId);
      previousLoadedJsonRef.current = lastLoadedJsonRef.current;
      lastLoadedJsonRef.current = payload;

      const attribute = dataSourceItem?.templateJsonAttr;
      if (attribute && attribute.status === "available") {
        try {
          attribute.setValue(payload);
        } catch (error) {
          // Best-effort update; avoid crashing the widget when Mendix marks the attribute read-only.
          console.warn("Failed to update Template JSON attribute.", error);
        }
      }

      if (runOnChangeAction) {
        runConfiguredAction(dataSourceItem?.onChangeAction);
      }

      if (runSaveAction) {
        runConfiguredAction(configuredSaveAction);
      }
    },
    [dataSourceItem, basePdfId, configuredSaveAction, runConfiguredAction]
  );

  const viewerTemplateValues = useMemo(() => {
    const payload = buildDataPayload(
      fields,
      viewerFieldValues,
      lastParsedDataJsonRef.current
    );
    if (Object.keys(tokenContextValues).length === 0) {
      return payload;
    }
    // Tokens are fallback values: user/data values win unless blank.
    const merged: Record<string, unknown> = { ...tokenContextValues };
    Object.entries(payload).forEach(([key, value]) => {
      const isBlank =
        value === null ||
        value === undefined ||
        (typeof value === "string" && !value.trim());
      if (isBlank && key in merged) {
        return;
      }
      merged[key] = value;
    });
    return merged;
  }, [fields, viewerFieldValues, tokenContextValues]);
  const missingViewerRequiredFields = useMemo(
    () =>
      fields.filter((field) =>
        isViewerRequiredFieldMissing(
          field,
          viewerFieldValues,
          viewerTemplateValues
        )
      ),
    [fields, viewerFieldValues, viewerTemplateValues]
  );
  const missingViewerRequiredFieldIds = useMemo(
    () => new Set(missingViewerRequiredFields.map((field) => field.id)),
    [missingViewerRequiredFields]
  );
  const hasMissingViewerRequiredFields = missingViewerRequiredFields.length > 0;
  // The page can switch the red highlight on (e.g. after a refused Lock), as Save always did.
  const requiredHighlightFromPage =
    (props as any).requiredHighlight?.status === "available" &&
    (props as any).requiredHighlight?.value === true;
  const showRequiredHighlight = viewerSaveAttempted || requiredHighlightFromPage;
  const viewerValidationMessage =
    isViewerMode && showRequiredHighlight && hasMissingViewerRequiredFields
      ? `Required fields still empty: ${missingViewerRequiredFields
          .map(describeRequiredField)
          .join("; ")}.`
      : null;
  const requiredFieldTotal = useMemo(
    () => fields.filter((field) => field.required).length,
    [fields]
  );

  const pushUndoSnapshot = useCallback((snapshot?: TemplateField[]) => {
    const source = snapshot || fieldsRef.current;
    undoStackRef.current.push(cloneFields(source));
    if (undoStackRef.current.length > HISTORY_LIMIT) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
  }, []);

  const applyFieldUpdate = useCallback(
    (
      updater: (prev: TemplateField[]) => TemplateField[],
      options: { commit?: boolean; history?: boolean } = {}
    ) => {
      const { commit = true, history = true } = options;
      setFields((prev) => {
        const next = cloneFields(updater(prev));
        if (areFieldsEqual(prev, next)) {
          return prev;
        }
        if (history) {
          pushUndoSnapshot(prev);
        }
        if (commit) {
          commitTemplate(next);
        }
        return next;
      });
    },
    [commitTemplate, pushUndoSnapshot]
  );

  const createField = useCallback(
    (
      type: FieldType,
      x: number,
      y: number,
      overrides?: Partial<
        Pick<
          TemplateField,
          | "key"
          | "label"
          | "variablesSampleData"
          | "format"
          | "options"
          | "imageDataUrl"
          | "labelOrientation"
          | "optionsOrientation"
          | "w"
          | "h"
          | "fontSize"
          | "align"
          | "showLabel"
          | "transparentBackground"
          | "textColor"
          | "backgroundColor"
          | "required"
          | "owner"
          | "clientQuestion"
        >
      >
    ): TemplateField => {
      const defaults = FIELD_DEFAULTS[type];
      const width = pageSize.width || DEFAULT_PAGE_SIZE.width;
      const height = pageSize.height || DEFAULT_PAGE_SIZE.height;
      const key =
        overrides?.key?.trim() || nextFieldKey(type, fieldsRef.current);
      const fieldWidth = Math.max(8, toNumber(overrides?.w, defaults.w));
      const fieldHeight = Math.max(8, toNumber(overrides?.h, defaults.h));
      const fontSize = Math.max(
        6,
        toNumber(overrides?.fontSize, defaults.fontSize)
      );
      const align =
        overrides?.align && isAlign(overrides.align)
          ? overrides.align
          : defaults.align;
      const format = normalizeFieldFormat(type, overrides?.format);
      const snappedX = snapValue(
        clamp(x - fieldWidth / 2, 0, width - fieldWidth),
        snapEnabled
      );
      const snappedY = snapValue(
        clamp(y - fieldHeight / 2, 0, height - fieldHeight),
        snapEnabled
      );
      return {
        id: createFieldId(),
        key,
        label: overrides?.label ?? "",
        variablesSampleData: overrides?.variablesSampleData ?? "",
        format,
        options: overrides?.options
          ? [...overrides.options]
          : defaultOptionsForFieldType(type),
        imageDataUrl: overrides?.imageDataUrl ?? "",
        labelOrientation:
          overrides?.labelOrientation &&
          isFieldOrientation(overrides.labelOrientation)
            ? overrides.labelOrientation
            : defaultLabelOrientationForFieldType(type),
        optionsOrientation:
          overrides?.optionsOrientation &&
          isFieldOrientation(overrides.optionsOrientation)
            ? overrides.optionsOrientation
            : defaultOptionsOrientationForFieldType(type),
        showLabel: overrides?.showLabel ?? true,
        transparentBackground: supportsTransparentBackground(type)
          ? overrides?.transparentBackground ?? true
          : false,
        textColor: normalizeHexColor(
          overrides?.textColor,
          DEFAULT_FIELD_TEXT_COLOR
        ),
        backgroundColor: normalizeBackgroundColor(
          overrides?.backgroundColor,
          DEFAULT_FIELD_BACKGROUND_COLOR
        ),
        type,
        page: pageIndex,
        x: snappedX,
        y: snappedY,
        w: fieldWidth,
        h: fieldHeight,
        fontSize,
        align,
        required: overrides?.required ?? false,
        owner: overrides?.owner ?? "",
        clientQuestion: overrides?.clientQuestion ?? "",
        prefillTokenKey: ""
      };
    },
    [pageIndex, pageSize, snapEnabled]
  );

  const addFieldAt = useCallback(
    (
      type: FieldType,
      x: number,
      y: number,
      overrides?: Partial<
        Pick<
          TemplateField,
          | "key"
          | "label"
          | "variablesSampleData"
          | "format"
          | "options"
          | "imageDataUrl"
          | "labelOrientation"
          | "optionsOrientation"
          | "w"
          | "h"
          | "fontSize"
          | "align"
          | "showLabel"
          | "transparentBackground"
          | "textColor"
          | "backgroundColor"
          | "required"
          | "owner"
          | "clientQuestion"
        >
      >
    ) => {
      const field = createField(type, x, y, overrides);
      applyFieldUpdate((prev) => [...prev, field]);
      setSelectedFieldId(field.id);
    },
    [createField, applyFieldUpdate]
  );

  const addFieldCentered = useCallback(
    (
      type: FieldType,
      overrides?: Partial<
        Pick<
          TemplateField,
          | "key"
          | "label"
          | "variablesSampleData"
          | "format"
          | "options"
          | "imageDataUrl"
          | "labelOrientation"
          | "optionsOrientation"
          | "w"
          | "h"
          | "fontSize"
          | "align"
          | "showLabel"
          | "transparentBackground"
          | "textColor"
          | "backgroundColor"
          | "required"
          | "owner"
          | "clientQuestion"
        >
      >
    ) => {
      const width = pageSize.width || DEFAULT_PAGE_SIZE.width;
      const height = pageSize.height || DEFAULT_PAGE_SIZE.height;
      addFieldAt(type, width / 2, height / 2, overrides);
    },
    [addFieldAt, pageSize]
  );

  const updateField = useCallback(
    (
      fieldId: string,
      changes: Partial<TemplateField>,
      options?: { commit?: boolean; history?: boolean }
    ) => {
      applyFieldUpdate(
        (prev) =>
          prev.map((field) =>
            field.id === fieldId ? { ...field, ...changes } : field
          ),
        options
      );
    },
    [applyFieldUpdate]
  );

  const deleteField = useCallback(
    (fieldId: string, options?: { commit?: boolean; history?: boolean }) => {
      applyFieldUpdate(
        (prev) => prev.filter((field) => field.id !== fieldId),
        options
      );
      if (selectedFieldIdRef.current === fieldId) {
        setSelectedFieldId(null);
      }
    },
    [applyFieldUpdate]
  );

  const clearFields = useCallback(() => {
    applyFieldUpdate(() => []);
    setSelectedFieldId(null);
  }, [applyFieldUpdate]);

  const undo = useCallback(() => {
    const previous = undoStackRef.current.pop();
    if (!previous) {
      return;
    }
    redoStackRef.current.push(cloneFields(fieldsRef.current));
    const next = cloneFields(previous);
    setFields(next);
    commitTemplate(next);
    setGuides([]);
    const activeFieldId = selectedFieldIdRef.current;
    if (activeFieldId && !next.some((field) => field.id === activeFieldId)) {
      setSelectedFieldId(next[0]?.id || null);
    }
  }, [commitTemplate]);

  const redo = useCallback(() => {
    const nextSnapshot = redoStackRef.current.pop();
    if (!nextSnapshot) {
      return;
    }
    undoStackRef.current.push(cloneFields(fieldsRef.current));
    const next = cloneFields(nextSnapshot);
    setFields(next);
    commitTemplate(next);
    setGuides([]);
    const activeFieldId = selectedFieldIdRef.current;
    if (activeFieldId && !next.some((field) => field.id === activeFieldId)) {
      setSelectedFieldId(next[0]?.id || null);
    }
  }, [commitTemplate]);

  const duplicateSelectedField = useCallback(() => {
    const activeFieldId = selectedFieldIdRef.current;
    if (!activeFieldId) {
      return;
    }
    const source = fieldsRef.current.find(
      (field) => field.id === activeFieldId
    );
    if (!source) {
      return;
    }
    const width = pageSize.width || DEFAULT_PAGE_SIZE.width;
    const height = pageSize.height || DEFAULT_PAGE_SIZE.height;
    const field: TemplateField = {
      ...source,
      id: createFieldId(),
      x: snapValue(clamp(source.x + 12, 0, width - source.w), snapEnabled),
      y: snapValue(clamp(source.y + 12, 0, height - source.h), snapEnabled)
    };
    applyFieldUpdate((prev) => [...prev, field]);
    setSelectedFieldId(field.id);
  }, [applyFieldUpdate, pageSize, snapEnabled]);

  const nudgeSelectedField = useCallback(
    (deltaX: number, deltaY: number) => {
      const activeFieldId = selectedFieldIdRef.current;
      if (!activeFieldId) {
        return;
      }
      const width = pageSize.width || DEFAULT_PAGE_SIZE.width;
      const height = pageSize.height || DEFAULT_PAGE_SIZE.height;
      applyFieldUpdate((prev) => {
        let changed = false;
        const next = prev.map((field) => {
          if (field.id !== activeFieldId) {
            return field;
          }
          const x = clamp(field.x + deltaX, 0, width - field.w);
          const y = clamp(field.y + deltaY, 0, height - field.h);
          if (x === field.x && y === field.y) {
            return field;
          }
          changed = true;
          return { ...field, x, y };
        });
        return changed ? next : prev;
      });
    },
    [applyFieldUpdate, pageSize]
  );

  const selectedField = useMemo(
    () => fields.find((field) => field.id === selectedFieldId) || null,
    [fields, selectedFieldId]
  );
  const selectedFieldDateFormat =
    selectedField && selectedField.type === "date"
      ? normalizeFieldFormat("date", selectedField.format)
      : DEFAULT_DATE_FIELD_FORMAT;
  const selectedFieldHasCustomDateFormat = !DATE_FIELD_FORMAT_OPTIONS.some(
    (option) => option.value === selectedFieldDateFormat
  );
  const selectedFieldSupportsTransparentBackground = Boolean(
    selectedField && supportsTransparentBackground(selectedField.type)
  );
  const selectedFieldSupportsColorStyling =
    selectedFieldSupportsTransparentBackground;
  const selectedFieldTextColorPickerValue = selectedField
    ? colorPickerValue(selectedField.textColor, DEFAULT_FIELD_TEXT_COLOR)
    : DEFAULT_FIELD_TEXT_COLOR;
  const selectedFieldBackgroundColorPickerValue = selectedField
    ? colorPickerValue(
        selectedField.backgroundColor,
        DEFAULT_FIELD_BACKGROUND_COLOR
      )
    : DEFAULT_FIELD_BACKGROUND_COLOR;
  useEffect(() => {
    setOptionDraft("");
    setImageUploadError(null);
  }, [selectedFieldId]);

  const keyInputState = useMemo(() => {
    if (fieldKeySourceMode === "datasource") {
      return {
        mode: "dropdown" as const,
        options: withComputedKeyOptions(datasourceKeyOptionsState.options),
        loading: datasourceKeyOptionsState.loading,
        error: datasourceKeyOptionsState.error
      };
    }

    if (fieldKeySourceMode === "json") {
      return {
        mode: "dropdown" as const,
        options: withComputedKeyOptions(jsonKeyOptionsState.options),
        loading: false,
        error: jsonKeyOptionsState.error
      };
    }

    return {
      mode: "manual" as const,
      options: [] as KeyOption[],
      loading: false,
      error: undefined as string | undefined
    };
  }, [fieldKeySourceMode, datasourceKeyOptionsState, jsonKeyOptionsState]);
  const selectedFieldKeyOptions = useMemo(() => {
    if (keyInputState.mode !== "dropdown" || !selectedField) {
      return [] as KeyOption[];
    }

    const currentValue = selectedField.key;
    const hasCurrentValue = keyInputState.options.some(
      (option) => option.value === currentValue
    );
    if (hasCurrentValue || !currentValue) {
      return keyInputState.options;
    }

    return [
      { value: currentValue, label: `${currentValue} (current)` },
      ...keyInputState.options
    ];
  }, [keyInputState, selectedField]);
  const selectedFieldSourceKeyOption = useMemo(() => {
    if (keyInputState.mode !== "dropdown" || !selectedField) {
      return undefined;
    }
    return keyInputState.options.find(
      (option) => option.value === selectedField.key
    );
  }, [keyInputState, selectedField]);

  /* ---------------------------------------------------------------- signers, places (v0.9) */
  const formSigners = useMemo<SignerRef[]>(
    () => signersFromKeyOptions(keyInputState.options),
    [keyInputState.options]
  );
  const signerTitleByKey = useMemo(() => {
    const map: Record<string, string> = {};
    for (const signer of formSigners) {
      map[signer.key] = signer.title;
    }
    return map;
  }, [formSigners]);
  const keyOptionLabelByValue = useMemo(() => {
    const map: Record<string, string> = {};
    for (const option of keyInputState.options) {
      map[option.value] = option.label;
    }
    return map;
  }, [keyInputState.options]);
  const placingFor =
    placingForChoice === null
      ? formSigners[0]?.key || ""
      : formSigners.some((signer) => signer.key === placingForChoice)
      ? placingForChoice
      : "";
  const placingForRef = useRef("");
  placingForRef.current = placingFor;
  const signerTitle = useCallback(
    (signerKey: string): string => {
      if (!signerKey) {
        return "Anyone";
      }
      const kind = signerKindOfKey(signerKey);
      return signerTitleByKey[signerKey] || (kind ? `${KIND_LABEL[kind]} (removed)` : signerKey);
    },
    [signerTitleByKey]
  );
  /** Who a field belongs to: a signer key, or "" for anyone. */
  const fieldSignerKey = useCallback((field: TemplateField): string => {
    const place = parsePlaceKey(field.key);
    return place ? place.signerKey : field.owner || "";
  }, []);
  const fieldSignerClass = useCallback(
    (field: TemplateField): string => {
      const signerKey = fieldSignerKey(field);
      if (signerKey) {
        return ` is-signer is-signer-${signerKindOfKey(signerKey) || "other"}`;
      }
      return field.type === "signature" ? " is-signer is-signer-anyone" : "";
    },
    [fieldSignerKey]
  );
  /** How the field list and the page name a field: never a key. */
  const describeField = useCallback(
    (field: TemplateField): { signerKey: string; chip: string; main: string; sub: string; badge: string } => {
      const place = parsePlaceKey(field.key);
      const typeNames: Record<FieldType, string> = {
        text: "Text field",
        checkbox: "Checkbox",
        date: "Date",
        signature: "Signature",
        multiVariableText: "Text",
        select: "Dropdown",
        radio: "Radio buttons",
        image: "Image"
      };
      if (place) {
        const who = signerTitle(place.signerKey);
        const sub =
          place.part === "signature" || place.part === "initials"
            ? field.label.trim()
              ? `Shown as "${field.label.trim()}"`
              : place.part === "initials"
              ? field.required
                ? "The signer must initial here"
                : "The signer may leave it empty"
              : "Signed in the signer's step"
            : `Fills itself when ${who} signs`;
        return {
          signerKey: place.signerKey,
          chip: who,
          main: PART_LABEL[place.part],
          sub,
          badge:
            place.part === "initials"
              ? field.required
                ? "required"
                : "optional"
              : place.part === "signature"
              ? "signs"
              : "auto"
        };
      }
      if (field.type === "signature") {
        return {
          signerKey: "",
          chip: "Anyone",
          main: "Signature",
          sub: field.label.trim() || "Not tracked: signed while drafting",
          badge: "free"
        };
      }
      if (field.owner) {
        return {
          signerKey: field.owner,
          chip: signerTitle(field.owner),
          main: typeNames[field.type],
          sub: field.label.trim() || "No caption",
          badge: field.required ? "required" : "optional"
        };
      }
      const shape = fieldShapeOf(field);
      if (shape) {
        const shapeName = shape === "line" ? "Line" : shape === "box" ? "Rectangle" : "Circle";
        return { signerKey: "", chip: "", main: shapeName, sub: "Template content", badge: "shape" };
      }
      const optionLabel = keyOptionLabelByValue[field.key];
      const questionLabel = field.clientQuestion
        ? clientQuestionCatalog.find((entry) => entry.name === field.clientQuestion)?.label || field.clientQuestion
        : "";
      if (field.type === "multiVariableText") {
        const text = field.variablesSampleData.trim();
        return {
          signerKey: "",
          chip: "",
          main: text ? (text.length > 32 ? `${text.slice(0, 32)}…` : text) : "Text",
          sub: contentHasTokens(text) ? "Client data · fills itself" : "Template content",
          badge: "text"
        };
      }
      return {
        signerKey: "",
        chip: "",
        main: field.label.trim() || questionLabel || optionLabel || typeNames[field.type],
        sub: field.clientQuestion
          ? "Client question"
          : optionLabel
          ? "Client data · fills itself"
          : "Filled in while drafting",
        badge: typeNames[field.type].toLowerCase()
      };
    },
    [clientQuestionCatalog, keyOptionLabelByValue, signerTitle]
  );
  /** Give fields to a signer ("" = anyone). Signatures change their signer; fill-in fields change who fills them in. */
  const assignFieldsToSigner = useCallback(
    (fieldIds: string[], signerKey: string) => {
      const wanted = new Set(fieldIds);
      applyFieldUpdate((prev) => {
        const next: TemplateField[] = [];
        for (const field of prev) {
          if (!wanted.has(field.id)) {
            next.push(field);
            continue;
          }
          const place = parsePlaceKey(field.key);
          const others = [...next, ...prev.slice(next.length + 1)];
          if (field.type === "signature" || (place && (place.part === "signature" || place.part === "initials"))) {
            const key = signerKey
              ? place && place.part === "initials"
                ? nextInitialsKey(signerKey, others)
                : signerKey
              : nextPrefixedFieldKey("signature", others);
            next.push({ ...field, key, owner: "" });
          } else if (place) {
            next.push({
              ...field,
              key: signerKey ? `${signerKey}.${place.part}` : nextPrefixedFieldKey("text", others),
              owner: ""
            });
          } else if (FILL_FIELD_TYPES.includes(field.type)) {
            next.push({ ...field, owner: signerKey });
          } else {
            next.push(field);
          }
        }
        return next;
      });
    },
    [applyFieldUpdate]
  );
  const allSelectedIds = useMemo(
    () =>
      selectedFieldId
        ? [selectedFieldId, ...extraSelectedIds.filter((id) => id !== selectedFieldId)]
        : extraSelectedIds,
    [extraSelectedIds, selectedFieldId]
  );
  const freeSignatureIds = useMemo(
    () => fields.filter((field) => field.type === "signature" && !parsePlaceKey(field.key)).map((field) => field.id),
    [fields]
  );
  const runCheckForm = useCallback(() => {
    setCheckIssues(checkForm(fieldsRef.current, formSigners));
  }, [formSigners]);
  const selectedPlace = selectedField ? parsePlaceKey(selectedField.key) : null;
  const selectedFieldIsSignerPlace = Boolean(
    selectedField && (selectedPlace || selectedField.type === "signature")
  );
  const designerPlaceCaption = (field: TemplateField): string => {
    const place = parsePlaceKey(field.key);
    if (!place) {
      return "Anyone · signature";
    }
    return place.part === "initials"
      ? "initials"
      : `${signerTitle(place.signerKey)} · ${PART_LABEL_LOWER[place.part]}`;
  };
  const changeSelectedPlacePart = (part: string): void => {
    if (!selectedField || !selectedPlace) {
      return;
    }
    const signerKey = selectedPlace.signerKey;
    const others = fieldsRef.current.filter((field) => field.id !== selectedField.id);
    const key =
      part === "signature"
        ? signerKey
        : part === "initials"
        ? nextInitialsKey(signerKey, others)
        : `${signerKey}.${part}`;
    updateField(selectedField.id, {
      key,
      type: part === "signature" || part === "initials" ? "signature" : "text",
      showLabel: false
    });
  };
  const renderPaletteTool = (item: (typeof TOOL_RAIL_ITEMS)[number], disabledReason?: string): ReactElement => (
    <button
      key={`palette_${item.id}`}
      className={`pdf-template-designer__button pdf-template-designer__palette-tool${
        placementToolId === item.id ? " is-active" : ""
      }`}
      title={disabledReason || item.tooltip}
      aria-label={item.tooltip}
      data-tooltip={disabledReason || item.tooltip}
      onClick={() => handlePlacementSelect(item.id)}
      onDoubleClick={() => addToolFieldCentered(item)}
      draggable={!disabledReason}
      disabled={Boolean(disabledReason)}
      onDragStart={(event) => handlePaletteDragStart(event, item.id)}
      type="button"
    >
      <span className="pdf-template-designer__palette-tool-icon">{item.glyph}</span>
      <span className="pdf-template-designer__palette-tool-text">
        {item.label}
        {item.sub ? <span className="pdf-template-designer__palette-tool-sub">{item.sub}</span> : null}
      </span>
    </button>
  );
  /* Palette groups, in the order both designers share: Fills in, Signs, Form content, Client data (0.10.0). */
  const toolsInOrder = (ids: string[]): Array<(typeof TOOL_RAIL_ITEMS)[number]> =>
    ids
      .map((id) => visibleToolRailItems.find((item) => item.id === id))
      .filter((item): item is (typeof TOOL_RAIL_ITEMS)[number] => Boolean(item));
  const allSignTools = toolsInOrder(TOOL_GROUP_SIGNS);
  const allFillTools = toolsInOrder(TOOL_GROUP_FILLS);
  const allContentTools = toolsInOrder(TOOL_GROUP_CONTENT).filter(
    (item) =>
      !(item.id === "signaturePad" && allSignTools.length > 0) &&
      // with the client data catalog, "Text with client data" sits in the Client data group
      !(item.id === "multiVariableText" && hasTokenCatalog)
  );
  const clientDataTextTool = hasTokenCatalog ? visibleToolRailItems.find((item) => item.id === "multiVariableText") : undefined;
  const paletteQuery = paletteSearch.trim().toLowerCase();
  const toolMatches = (item: (typeof TOOL_RAIL_ITEMS)[number], groupLabel: string): boolean =>
    !paletteQuery ||
    `${item.label} ${item.aliases || ""} ${item.tooltip} ${groupLabel}`.toLowerCase().includes(paletteQuery);
  const paletteFillTools = allFillTools.filter((item) => toolMatches(item, "Fills in"));
  const paletteSignTools = allSignTools.filter((item) => toolMatches(item, "Signs"));
  const paletteContentTools = allContentTools.filter((item) => toolMatches(item, "Template content"));
  const paletteTokenTools = tokenToolItems.filter((item) => toolMatches(item, "Client data auto-filled"));
  const paletteClientDataText = clientDataTextTool && toolMatches(clientDataTextTool, "Client data") ? clientDataTextTool : undefined;
  const showClientDataGroup =
    hasTokenCatalog &&
    (!paletteQuery || paletteTokenTools.length > 0 || Boolean(paletteClientDataText) || "more client data".includes(paletteQuery));
  const paletteQuestionTools = questionToolItems.filter((item) => toolMatches(item, "Client questions"));
  const placedQuestions = new Set(fields.map((field) => field.clientQuestion).filter(Boolean));
  // 0.14.0: the group is the size of Client data: the first five, the rest under "More client questions…" with its
  // own search (as Form Studio). A toolbox search lists every match.
  const QUESTION_TOOLS_SHOWN = 5;
  const questionSearchText = questionMoreSearch.trim().toLowerCase();
  const shownQuestionTools = paletteQuery
    ? paletteQuestionTools
    : questionMoreOpen
    ? paletteQuestionTools.filter(
        (item) => !questionSearchText || `${item.label} ${item.clientQuestion || ""}`.toLowerCase().includes(questionSearchText)
      )
    : paletteQuestionTools.slice(0, QUESTION_TOOLS_SHOWN);
  const paletteHasMatches =
    paletteFillTools.length + paletteSignTools.length + paletteContentTools.length + paletteQuestionTools.length > 0 ||
    showClientDataGroup;
  const placingKindClass = `is-signer-${signerKindOfKey(placingFor) || "anyone"}`;
  const selectedFieldEnumOptions = useMemo(
    () => normalizeOptionStrings(selectedFieldSourceKeyOption?.options),
    [selectedFieldSourceKeyOption]
  );
  const selectedFieldIsEnumBound =
    Boolean(selectedField) &&
    (selectedField?.type === "select" || selectedField?.type === "radio") &&
    isEnumerationKeyOption(selectedFieldSourceKeyOption);
  const selectedFieldEffectiveOptions = useMemo(() => {
    if (
      !selectedField ||
      (selectedField.type !== "select" && selectedField.type !== "radio")
    ) {
      return [] as string[];
    }
    if (selectedFieldIsEnumBound && selectedFieldEnumOptions.length > 0) {
      return selectedFieldEnumOptions;
    }
    return selectedField.options.length > 0
      ? selectedField.options
      : defaultOptionsForFieldType(selectedField.type);
  }, [selectedField, selectedFieldIsEnumBound, selectedFieldEnumOptions]);
  const selectedFieldIsImageKeyBound =
    Boolean(selectedField) &&
    selectedField?.type === "image" &&
    Boolean(selectedFieldSourceKeyOption);
  const selectedFieldImagePreview = useMemo(() => {
    if (!selectedField || selectedField.type !== "image") {
      return "";
    }
    const keyedImage = normalizeImageDataFromUnknown(
      viewerFieldValues[selectedField.key]
    );
    const staticImage = normalizeImageDataFromUnknown(
      selectedField.imageDataUrl
    );
    return keyedImage || staticImage;
  }, [selectedField, viewerFieldValues]);

  useEffect(() => {
    if (
      !selectedField ||
      (selectedField.type !== "select" && selectedField.type !== "radio")
    ) {
      return;
    }
    if (!selectedFieldIsEnumBound || selectedFieldEnumOptions.length === 0) {
      return;
    }
    if (areStringArraysEqual(selectedField.options, selectedFieldEnumOptions)) {
      return;
    }
    updateField(
      selectedField.id,
      { options: [...selectedFieldEnumOptions] },
      { history: false }
    );
  }, [
    selectedField,
    selectedFieldIsEnumBound,
    selectedFieldEnumOptions,
    updateField
  ]);

  useEffect(() => {
    if (!dragState) {
      return;
    }

    const handleMove = (event: PointerEvent) => {
      if (!dragState) {
        return;
      }

      const scale = renderScale || 1;
      lastDragPointRef.current = { x: event.clientX, y: event.clientY };
      const dragHost = viewerRef.current;
      const deltaX =
        (event.clientX - dragState.startX + (dragHost ? dragHost.scrollLeft - dragState.startScrollLeft : 0)) / scale;
      const deltaY =
        (event.clientY - dragState.startY + (dragHost ? dragHost.scrollTop - dragState.startScrollTop : 0)) / scale;
      const width = pageSize.width || DEFAULT_PAGE_SIZE.width;
      const height = pageSize.height || DEFAULT_PAGE_SIZE.height;
      const relatedFields = fieldsRef.current.filter(
        (field) =>
          field.page === dragState.startField.page &&
          field.id !== dragState.fieldId
      );
      const verticalRefs = relatedFields.flatMap(fieldVerticalLines);
      const horizontalRefs = relatedFields.flatMap(fieldHorizontalLines);
      const activeGuides: GuideLine[] = [];

      const update = (field: TemplateField): TemplateField => {
        if (field.id !== dragState.fieldId) {
          return field;
        }

        if (dragState.mode === "move") {
          let nextX = clamp(
            dragState.startField.x + deltaX,
            0,
            width - field.w
          );
          let nextY = clamp(
            dragState.startField.y + deltaY,
            0,
            height - field.h
          );

          if (snapEnabled) {
            nextX = snapValue(nextX, true);
            nextY = snapValue(nextY, true);
            const snappedX = snapPositionToReferences(
              nextX,
              field.w,
              verticalRefs,
              ALIGN_TOLERANCE
            );
            const snappedY = snapPositionToReferences(
              nextY,
              field.h,
              horizontalRefs,
              ALIGN_TOLERANCE
            );
            nextX = clamp(snappedX.position, 0, width - field.w);
            nextY = clamp(snappedY.position, 0, height - field.h);
            if (snappedX.guide !== undefined) {
              activeGuides.push({ axis: "x", value: snappedX.guide });
            }
            if (snappedY.guide !== undefined) {
              activeGuides.push({ axis: "y", value: snappedY.guide });
            }
          }

          return { ...field, x: nextX, y: nextY };
        }

        const minW = field.type === "checkbox" ? 12 : 20;
        const minH = field.type === "checkbox" ? 12 : 12;
        let nextW = clamp(
          dragState.startField.w + deltaX,
          minW,
          width - field.x
        );
        let nextH = clamp(
          dragState.startField.h + deltaY,
          minH,
          height - field.y
        );
        if (snapEnabled) {
          nextW = snapValue(nextW, true);
          nextH = snapValue(nextH, true);
          const rightRef = findClosestReference(
            field.x + nextW,
            verticalRefs,
            ALIGN_TOLERANCE
          );
          const bottomRef = findClosestReference(
            field.y + nextH,
            horizontalRefs,
            ALIGN_TOLERANCE
          );
          if (rightRef !== undefined) {
            nextW = clamp(rightRef - field.x, minW, width - field.x);
            activeGuides.push({ axis: "x", value: rightRef });
          }
          if (bottomRef !== undefined) {
            nextH = clamp(bottomRef - field.y, minH, height - field.y);
            activeGuides.push({ axis: "y", value: bottomRef });
          }
        }
        return { ...field, w: nextW, h: nextH };
      };

      applyFieldUpdate(
        (prev) =>
          prev.map((field) =>
            field.id === dragState.fieldId ? update(field) : field
          ),
        { commit: false, history: false }
      );
      setGuides(activeGuides);
    };

    const handleUp = () => {
      setDragState(null);
      setGuides([]);
      const previous = undoStackRef.current[undoStackRef.current.length - 1];
      const hasChanged =
        !previous || !areFieldsEqual(previous, fieldsRef.current);
      if (!hasChanged && previous) {
        undoStackRef.current.pop();
      }
      if (hasChanged) {
        commitTemplate(fieldsRef.current);
      }
    };

    // walk9: keep scrolling while the pointer rests near the top or bottom edge of the page area
    const scrollTimer = window.setInterval(() => {
      const point = lastDragPointRef.current;
      const host = viewerRef.current;
      if (!point || !host) {
        return;
      }
      const step = dragScrollStep(host, point.y);
      if (step !== 0) {
        host.scrollTop += step;
        handleMove({ clientX: point.x, clientY: point.y } as PointerEvent);
      }
    }, 40);

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
    return () => {
      window.clearInterval(scrollTimer);
      lastDragPointRef.current = null;
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };
  }, [
    dragState,
    renderScale,
    pageSize,
    snapEnabled,
    applyFieldUpdate,
    commitTemplate
  ]);

  const handleFieldPointerDown = useCallback(
    (
      event: ReactPointerEvent<HTMLDivElement>,
      field: TemplateField,
      mode: "move" | "resize"
    ) => {
      event.stopPropagation();
      event.preventDefault();
      if (event.shiftKey && mode === "move") {
        setExtraSelectedIds((current) =>
          current.includes(field.id) ? current.filter((id) => id !== field.id) : [...current, field.id]
        );
        return;
      }
      setExtraSelectedIds([]);
      pushUndoSnapshot();
      setSelectedFieldId(field.id);
      setGuides([]);
      setDragState({
        fieldId: field.id,
        mode,
        startX: event.clientX,
        startY: event.clientY,
        startField: { ...field },
        startScrollTop: viewerRef.current ? viewerRef.current.scrollTop : 0,
        startScrollLeft: viewerRef.current ? viewerRef.current.scrollLeft : 0
      });
    },
    [pushUndoSnapshot]
  );

  const selectedPlacementTool = useMemo(
    () =>
      placementToolCandidates.find((tool) => tool.id === placementToolId) ||
      null,
    [placementToolId, placementToolCandidates]
  );
  useEffect(() => {
    if (placementToolId && !selectedPlacementTool) {
      setPlacementToolId(null);
    }
  }, [placementToolId, selectedPlacementTool]);

  const buildOverridesForTool = useCallback(
    (tool: (typeof TOOL_RAIL_ITEMS)[number]) => {
      const placing = placingForRef.current;
      if (tool.place && placing) {
        // a place of the chosen signer: the key says whose it is and what it is
        return {
          key:
            tool.place === "signature"
              ? placing
              : tool.place === "initials"
              ? nextInitialsKey(placing, fieldsRef.current)
              : `${placing}.${tool.place}`,
          label: "",
          w: tool.w,
          h: tool.h,
          showLabel: false,
          // walk9: initials must be given unless the form builder says they may be skipped
          required: tool.place === "initials"
        };
      }
      const key = nextPrefixedFieldKey(
        tool.keyBase || tool.id || tool.type,
        fieldsRef.current
      );
      return {
        key,
        owner: TOOL_GROUP_FILLS.includes(tool.id) || tool.clientQuestion ? placing : "",
        clientQuestion: tool.clientQuestion,
        options: tool.seedOptions && tool.seedOptions.length > 0 ? tool.seedOptions : undefined,
        label: tool.seedLabel || "",
        variablesSampleData:
          tool.type === "multiVariableText"
            ? tool.seedVariablesSampleData ?? "{name}"
            : undefined,
        format: tool.format,
        w: tool.w,
        h: tool.h,
        align: tool.align,
        showLabel: tool.showLabel
      } as Partial<
        Pick<
          TemplateField,
          | "key"
          | "label"
          | "variablesSampleData"
          | "format"
          | "w"
          | "h"
          | "align"
          | "showLabel"
          | "owner"
          | "clientQuestion"
          | "options"
        >
      >;
    },
    []
  );

  const placeToolAtClientPoint = useCallback(
    (
      tool: (typeof TOOL_RAIL_ITEMS)[number],
      clientX: number,
      clientY: number
    ) => {
      if (!overlayRef.current) {
        return;
      }
      const rect = overlayRef.current.getBoundingClientRect();
      const x = (clientX - rect.left) / (renderScale || 1);
      const y = (clientY - rect.top) / (renderScale || 1);
      addFieldAt(tool.type, x, y, buildOverridesForTool(tool));
    },
    [addFieldAt, buildOverridesForTool, renderScale]
  );

  const addToolFieldCentered = useCallback(
    (tool: (typeof TOOL_RAIL_ITEMS)[number]) => {
      addFieldCentered(tool.type, buildOverridesForTool(tool));
    },
    [addFieldCentered, buildOverridesForTool]
  );

  const openTokenPicker = useCallback(
    (mode: "insert" | "add", anchorElement?: HTMLElement | null) => {
      setTokenSearch("");
      // The palette sidebar clips overflow, so the "add" picker is fixed-positioned
      // beside the button that opened it.
      const rect = anchorElement?.getBoundingClientRect();
      setTokenPicker({
        mode,
        tab: "client",
        anchor: rect
          ? {
              x: Math.round(rect.right + 10),
              y: Math.round(
                Math.max(8, Math.min(rect.top, window.innerHeight - 440))
              )
            }
          : undefined
      });
    },
    []
  );
  const closeTokenPicker = useCallback(() => setTokenPicker(null), []);
  const handleTokenPick = useCallback(
    (entry: TokenCatalogEntry) => {
      setRecentTokenKeys(rememberRecentTokenKey(entry.key));
      if (tokenPicker?.mode === "add") {
        addFieldCentered("multiVariableText", {
          key: nextPrefixedFieldKey(TOKEN_FIELD_KEY_BASE, fieldsRef.current),
          label: "",
          variablesSampleData: `{${entry.key}}`,
          showLabel: false,
          w: 220,
          h: 22
        });
      } else {
        const target = fieldsRef.current.find(
          (field) => field.id === selectedFieldIdRef.current
        );
        if (target) {
          updateField(target.id, {
            variablesSampleData: appendTokenToContent(
              target.variablesSampleData,
              entry.key
            )
          });
        }
      }
      setTokenPicker(null);
    },
    [addFieldCentered, tokenPicker, updateField]
  );
  const renderTokenPicker = useCallback(() => {
    if (!tokenPicker) {
      return null;
    }
    const search = tokenSearch.trim().toLowerCase();
    const inTab = tokenCatalog.filter((entry) =>
      tokenPicker.tab === "computed"
        ? entry.kind === "computed"
        : tokenPicker.tab === "doc"
        ? entry.kind === "doc"
        : entry.kind === "client" || entry.kind === "other"
    );
    const visible = (search ? tokenCatalog : inTab).filter(
      (entry) =>
        !search ||
        entry.label.toLowerCase().includes(search) ||
        entry.key.toLowerCase().includes(search)
    );
    const recent = search
      ? []
      : recentTokenKeys
          .map((key) => tokenCatalog.find((entry) => entry.key === key))
          .filter((entry): entry is TokenCatalogEntry => Boolean(entry));
    const tabs: Array<{ id: TokenKind; label: string }> = [
      { id: "client", label: "Client" },
      { id: "doc", label: "Document" },
      { id: "computed", label: "Dates" }
    ];
    const renderRow = (entry: TokenCatalogEntry) => (
      <button
        key={`pick_${entry.key}`}
        type="button"
        className="pdf-template-designer__token-row"
        onClick={() => handleTokenPick(entry)}
      >
        <span className="pdf-template-designer__token-row-label">
          {entry.label}
        </span>
        <span className="pdf-template-designer__token-row-sample">
          {entry.sample}
        </span>
      </button>
    );
    return (
      <div
        className="pdf-template-designer__token-picker"
        role="dialog"
        aria-label="Insert client data"
        style={
          tokenPicker.anchor
            ? {
                position: "fixed",
                left: tokenPicker.anchor.x,
                top: tokenPicker.anchor.y,
                bottom: "auto"
              }
            : undefined
        }
      >
        <div className="pdf-template-designer__token-picker-head">
          <span className="pdf-template-designer__token-picker-title">
            {tokenPicker.mode === "add" ? "Add client data" : "Insert client data"}
          </span>
          <button
            type="button"
            className="pdf-template-designer__token-picker-close"
            aria-label="Close"
            onClick={closeTokenPicker}
          >
            ×
          </button>
        </div>
        <input
          className="pdf-template-designer__input"
          type="search"
          placeholder="Search…"
          value={tokenSearch}
          autoFocus
          onChange={(event) => setTokenSearch(event.target.value)}
        />
        <div className="pdf-template-designer__token-tabs" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={tokenPicker.tab === tab.id}
              className={`pdf-template-designer__token-tab${
                tokenPicker.tab === tab.id ? " is-active" : ""
              }`}
              onClick={() => setTokenPicker({ ...tokenPicker, tab: tab.id })}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="pdf-template-designer__token-list">
          {recent.length > 0 ? (
            <div className="pdf-template-designer__token-group">Recent</div>
          ) : null}
          {recent.map(renderRow)}
          {recent.length > 0 ? (
            <div className="pdf-template-designer__token-group">
              All {tabs.find((tab) => tab.id === tokenPicker.tab)?.label.toLowerCase()} data
            </div>
          ) : null}
          {visible.length === 0 ? (
            <div className="pdf-template-designer__status">Nothing matches.</div>
          ) : (
            visible.map(renderRow)
          )}
        </div>
        <div className="pdf-template-designer__token-picker-foot">
          Examples show a sample client. The real document fills in that
          client's own details.
        </div>
      </div>
    );
  }, [
    closeTokenPicker,
    handleTokenPick,
    recentTokenKeys,
    tokenCatalog,
    tokenPicker,
    tokenSearch
  ]);

  const placeAtClientPoint = useCallback(
    (type: FieldType, clientX: number, clientY: number) => {
      if (!overlayRef.current) {
        return;
      }
      const rect = overlayRef.current.getBoundingClientRect();
      const x = (clientX - rect.left) / (renderScale || 1);
      const y = (clientY - rect.top) / (renderScale || 1);
      addFieldAt(type, x, y);
    },
    [addFieldAt, renderScale]
  );

  const handlePaletteDragStart = useCallback(
    (event: ReactDragEvent<HTMLButtonElement>, toolId: string) => {
      event.dataTransfer.setData(PALETTE_TYPE_DRAG_TYPE, toolId);
      event.dataTransfer.effectAllowed = "copy";
      setPlacementToolId(toolId);
    },
    []
  );

  const handleOverlayDragOver = useCallback(
    (event: ReactDragEvent<HTMLDivElement>) => {
      if (!event.dataTransfer.types.includes(PALETTE_TYPE_DRAG_TYPE)) {
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = "copy";
      const host = viewerRef.current;
      const step = dragScrollStep(host, event.clientY);
      if (host && step !== 0) {
        host.scrollTop += step;
      }
    },
    []
  );

  const handleOverlayDrop = useCallback(
    (event: ReactDragEvent<HTMLDivElement>) => {
      const droppedToolId = event.dataTransfer
        .getData(PALETTE_TYPE_DRAG_TYPE)
        .trim();
      const droppedTool =
        placementToolCandidates.find((tool) => tool.id === droppedToolId) ||
        visibleToolRailItems.find((tool) => tool.type === droppedToolId);
      if (droppedTool) {
        event.preventDefault();
        placeToolAtClientPoint(droppedTool, event.clientX, event.clientY);
        setPlacementToolId(droppedTool.id);
        return;
      }
      if (isFieldType(droppedToolId)) {
        event.preventDefault();
        placeAtClientPoint(droppedToolId, event.clientX, event.clientY);
      }
    },
    [
      placeAtClientPoint,
      placeToolAtClientPoint,
      placementToolCandidates,
      visibleToolRailItems
    ]
  );

  const handleOverlayPointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.target !== overlayRef.current) {
        return;
      }
      if (selectedPlacementTool) {
        event.preventDefault();
        placeToolAtClientPoint(
          selectedPlacementTool,
          event.clientX,
          event.clientY
        );
        return;
      }
      setSelectedFieldId(null);
      setExtraSelectedIds([]);
    },
    [selectedPlacementTool, placeToolAtClientPoint]
  );

  useEffect(() => {
    if (isViewerMode || isReadOnlyMode || !enableKeyboardShortcuts) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const key = event.key.toLowerCase();
      const hasModifier = event.ctrlKey || event.metaKey;

      if (event.key === "Escape") {
        setPlacementToolId(null);
        setGuides([]);
        return;
      }

      if (isEditableTarget(event.target)) {
        return;
      }

      if (hasModifier && key === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          redo();
        } else {
          undo();
        }
        return;
      }

      if (hasModifier && key === "y") {
        event.preventDefault();
        redo();
        return;
      }

      if (hasModifier && key === "d") {
        event.preventDefault();
        duplicateSelectedField();
        return;
      }

      const activeFieldId = selectedFieldIdRef.current;
      if (!activeFieldId) {
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteField(activeFieldId);
        return;
      }

      const step = event.shiftKey ? 10 : 1;
      switch (event.key) {
        case "ArrowLeft":
          event.preventDefault();
          nudgeSelectedField(-step, 0);
          break;
        case "ArrowRight":
          event.preventDefault();
          nudgeSelectedField(step, 0);
          break;
        case "ArrowUp":
          event.preventDefault();
          nudgeSelectedField(0, -step);
          break;
        case "ArrowDown":
          event.preventDefault();
          nudgeSelectedField(0, step);
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    isViewerMode,
    isReadOnlyMode,
    enableKeyboardShortcuts,
    undo,
    redo,
    duplicateSelectedField,
    deleteField,
    nudgeSelectedField
  ]);

  const handleSaveClick = useCallback(() => {
    if (isReadOnlyMode) {
      return;
    }
    if (isViewerMode) {
      if (hasMissingViewerRequiredFields) {
        setViewerSaveAttempted(true);
        return;
      }
      setViewerSaveAttempted(false);
      viewerFieldValuesDirtyRef.current = false;
      commitDataJson(viewerFieldValues, {
        runSaveAction: true,
        runOnChangeAction: false
      });
      return;
    }
    commitTemplate(fieldsRef.current, {
      runSaveAction: true,
      runOnChangeAction: false
    });
  }, [
    isReadOnlyMode,
    isViewerMode,
    commitDataJson,
    hasMissingViewerRequiredFields,
    viewerFieldValues,
    commitTemplate
  ]);
  const saveToolbarButton = useMemo<ToolbarButtonConfig | null>(() => {
    if (
      isReadOnlyMode ||
      !showSaveButton ||
      !resolveBooleanProperty(props.saveButtonVisible, true)
    ) {
      return null;
    }

    return {
      key: "save",
      visible: true,
      text: saveButtonText,
      tooltip: saveButtonTooltip || undefined,
      icon: props.saveButtonIcon,
      className: getToolbarButtonClassName(
        normalizeToolbarButtonRenderMode(props.saveButtonRenderMode),
        normalizeToolbarButtonStyle(props.saveButtonStyle ?? "primary")
      ),
      tabIndex:
        typeof props.saveButtonTabIndex === "number"
          ? props.saveButtonTabIndex
          : undefined,
      disabled: props.saveButtonEnabled === false,
      onClick: handleSaveClick
    };
  }, [
    isReadOnlyMode,
    showSaveButton,
    props.saveButtonVisible,
    saveButtonText,
    saveButtonTooltip,
    props.saveButtonIcon,
    props.saveButtonRenderMode,
    props.saveButtonStyle,
    props.saveButtonTabIndex,
    props.saveButtonEnabled,
    handleSaveClick
  ]);
  const toolbarActionButtons = useMemo(
    () =>
      saveToolbarButton
        ? [saveToolbarButton, ...customActionButtons]
        : customActionButtons,
    [customActionButtons, saveToolbarButton]
  );
  const headerCheckboxControl = useMemo<ReactElement | null>(() => {
    const attribute = props.headerCheckboxAttribute;
    if (
      !showHeaderCheckbox ||
      !resolveBooleanProperty(props.headerCheckboxVisible, true) ||
      !attribute ||
      attribute.status !== "available"
    ) {
      return null;
    }

    const disabled =
      attribute.readOnly ||
      !resolveBooleanProperty(props.headerCheckboxEditable, true);

    return (
      <label className="pdf-template-designer__header-checkbox">
        <input
          type="checkbox"
          checked={Boolean(attribute.value)}
          disabled={disabled}
          onChange={(event) => handleHeaderCheckboxChange(event.target.checked)}
        />
        {headerCheckboxShowLabel ? (
          <span>{headerCheckboxLabel}</span>
        ) : null}
      </label>
    );
  }, [
    showHeaderCheckbox,
    props.headerCheckboxVisible,
    props.headerCheckboxAttribute,
    props.headerCheckboxEditable,
    headerCheckboxShowLabel,
    headerCheckboxLabel,
    handleHeaderCheckboxChange
  ]);

  const handleExportTemplateClick = useCallback(() => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }
    const payload = buildTemplateJson(fieldsRef.current, basePdfId);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `template-${new Date()
      .toISOString()
      .slice(0, 19)
      .replace(/[:T]/g, "-")}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [basePdfId]);

  const handleImportTemplateClick = useCallback(() => {
    if (isViewerMode || isReadOnlyMode) {
      return;
    }
    importTemplateInputRef.current?.click();
  }, [isViewerMode, isReadOnlyMode]);

  const handleImportTemplateFileChange = useCallback(
    (event: ReactChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      input.value = ""; // allow re-selecting the same file
      if (!file || isViewerMode || isReadOnlyMode) {
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === "string" ? reader.result : "";
        const parsed = parseTemplateJson(text);
        if (parsed.error) {
          setJsonError(`Import failed: ${parsed.error}`);
          return;
        }
        setJsonError(null);
        setFields(parsed.fields);
        undoStackRef.current = [];
        redoStackRef.current = [];
        setGuides([]);
        setSelectedFieldId(parsed.fields[0]?.id || null);
        lastLoadedJsonRef.current = text;
      };
      reader.onerror = () => {
        setJsonError("Unable to read the selected template file.");
      };
      reader.readAsText(file);
    },
    [isViewerMode, isReadOnlyMode]
  );

  const handleReplacePdfClick = useCallback(() => {
    if (isViewerMode || isReadOnlyMode || !basePdfId) {
      return;
    }
    replacePdfInputRef.current?.click();
  }, [isViewerMode, isReadOnlyMode, basePdfId]);

  const handleReplacePdfFileChange = useCallback(
    (event: ReactChangeEvent<HTMLInputElement>) => {
      const input = event.currentTarget;
      const file = input.files?.[0];
      input.value = ""; // allow re-selecting the same file
      if (!file || !basePdfId || isViewerMode || isReadOnlyMode) {
        return;
      }
      const isPdf =
        file.type.toLowerCase() === "application/pdf" ||
        file.name.toLowerCase().endsWith(".pdf");
      if (!isPdf) {
        setRenderError("Please choose a PDF file.");
        return;
      }
      if (
        typeof window !== "undefined" &&
        typeof window.confirm === "function" &&
        !window.confirm(
          "Replace the base PDF with this file? This overwrites the stored PDF and keeps your current field layout."
        )
      ) {
        return;
      }
      const mxGlobal = (window as any).mx;
      if (!mxGlobal?.data?.saveDocument) {
        setRenderError("mx.data.saveDocument is not available.");
        return;
      }
      setLoadingPdf(true);
      setRenderError(null);
      let settled = false;
      const finish = (error?: unknown) => {
        if (settled) {
          return;
        }
        settled = true;
        setLoadingPdf(false);
        if (error) {
          const message =
            error instanceof Error ? error.message : "Failed to replace PDF.";
          setRenderError(message);
          return;
        }
        // Force the PDF-load effect to re-fetch and re-render the new document.
        setPdfRefreshCounter((value) => value + 1);
      };
      try {
        // Mendix 11.12 made several mx.data APIs Promise-based; support both the
        // Promise form and the legacy (guid, name, params, blob, ok, err) callbacks.
        const maybePromise = mxGlobal.data.saveDocument(
          basePdfId,
          file.name || "document.pdf",
          {},
          file,
          () => finish(),
          (err: unknown) => finish(err || new Error("Failed to replace PDF."))
        );
        if (maybePromise && typeof maybePromise.then === "function") {
          maybePromise
            .then(() => finish())
            .catch((err: unknown) => finish(err));
        }
      } catch (error) {
        finish(error);
      }
    },
    [basePdfId, isViewerMode, isReadOnlyMode]
  );

  const handlePrintClick = useCallback(async () => {
    if (typeof window === "undefined" || typeof document === "undefined") {
      return;
    }
    const doc = pdfDoc;
    if (!doc) {
      return;
    }
    const totalPages = doc.numPages;
    const imageDataUrls: string[] = [];
    try {
      for (let i = 1; i <= totalPages; i++) {
        const page = await doc.getPage(i);
        const viewport = page.getViewport({ scale: 2 });
        const offscreen = document.createElement("canvas");
        offscreen.width = viewport.width;
        offscreen.height = viewport.height;
        const context = offscreen.getContext("2d");
        if (!context) {
          continue;
        }
        await page.render({ canvasContext: context, viewport }).promise;
        imageDataUrls.push(offscreen.toDataURL("image/png"));
      }
    } catch (_error) {
      return;
    }
    if (imageDataUrls.length === 0) {
      return;
    }
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      return;
    }
    const imgTags = imageDataUrls
      .map(
        (url) =>
          '<img src="' +
          url +
          '" style="width:100%;height:auto;display:block" />'
      )
      .join("");
    printWindow.document.write(
      "<!DOCTYPE html><html><head><title>Print</title><style>" +
        "html,body{margin:0;padding:0}" +
        "img{page-break-after:always}" +
        "img:last-child{page-break-after:avoid}" +
        "@media print{@page{margin:0}body{margin:0}}" +
        "</style></head><body>" +
        imgTags +
        "</body></html>"
    );
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    printWindow.close();
  }, [pdfDoc]);

  const reorderFieldListItem = useCallback(
    (sourceId: string, targetId: string) => {
      if (!sourceId || !targetId || sourceId === targetId) {
        return;
      }
      applyFieldUpdate((prev) => {
        const fromIndex = prev.findIndex((field) => field.id === sourceId);
        const toIndex = prev.findIndex((field) => field.id === targetId);
        if (fromIndex < 0 || toIndex < 0 || fromIndex === toIndex) {
          return prev;
        }
        const next = [...prev];
        const [moved] = next.splice(fromIndex, 1);
        next.splice(toIndex, 0, moved);
        return next;
      });
    },
    [applyFieldUpdate]
  );

  const handleFieldListDragEnd = useCallback(() => {
    setDraggedFieldListItemId(null);
    setFieldListDropTargetId(null);
  }, []);

  const setViewerFieldValue = useCallback(
    (fieldKey: string, value: ViewerFieldValue) => {
      if (isViewerLockedRef.current) {
        return;
      }
      setViewerFieldValues((previousValues) => {
        if (previousValues[fieldKey] === value) {
          return previousValues;
        }
        viewerFieldValuesDirtyRef.current = true;
        return { ...previousValues, [fieldKey]: value };
      });
    },
    []
  );

  const addOptionToSelectedField = useCallback(() => {
    if (
      !selectedField ||
      (selectedField.type !== "select" && selectedField.type !== "radio")
    ) {
      return;
    }
    if (selectedFieldIsEnumBound) {
      return;
    }
    const nextOption = optionDraft.trim();
    if (!nextOption) {
      return;
    }
    const nextOptions = [...selectedFieldEffectiveOptions];
    if (nextOptions.includes(nextOption)) {
      setOptionDraft("");
      return;
    }
    nextOptions.push(nextOption);
    updateField(selectedField.id, { options: nextOptions });
    setOptionDraft("");
  }, [
    selectedField,
    selectedFieldIsEnumBound,
    optionDraft,
    selectedFieldEffectiveOptions,
    updateField
  ]);

  const updateSelectedFieldOption = useCallback(
    (index: number, value: string) => {
      if (
        !selectedField ||
        (selectedField.type !== "select" && selectedField.type !== "radio")
      ) {
        return;
      }
      if (selectedFieldIsEnumBound) {
        return;
      }
      if (index < 0 || index >= selectedFieldEffectiveOptions.length) {
        return;
      }
      const nextOptions = [...selectedFieldEffectiveOptions];
      nextOptions[index] = value;
      updateField(selectedField.id, { options: nextOptions });
    },
    [
      selectedField,
      selectedFieldIsEnumBound,
      selectedFieldEffectiveOptions,
      updateField
    ]
  );

  const removeSelectedFieldOption = useCallback(
    (index: number) => {
      if (
        !selectedField ||
        (selectedField.type !== "select" && selectedField.type !== "radio")
      ) {
        return;
      }
      if (selectedFieldIsEnumBound) {
        return;
      }
      if (index < 0 || index >= selectedFieldEffectiveOptions.length) {
        return;
      }
      const nextOptions = selectedFieldEffectiveOptions.filter(
        (_option, optionIndex) => optionIndex !== index
      );
      updateField(selectedField.id, { options: nextOptions });
    },
    [
      selectedField,
      selectedFieldIsEnumBound,
      selectedFieldEffectiveOptions,
      updateField
    ]
  );

  const handleSelectedFieldImageUpload = useCallback(
    (event: ReactChangeEvent<HTMLInputElement>) => {
      if (
        !selectedField ||
        selectedField.type !== "image" ||
        selectedFieldIsImageKeyBound
      ) {
        return;
      }
      const selectedFieldImageId = selectedField.id;
      const file = event.currentTarget.files?.[0];
      if (!file) {
        return;
      }
      if (!file.type.toLowerCase().startsWith("image/")) {
        setImageUploadError("Please choose a valid image file.");
        event.currentTarget.value = "";
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const normalized = normalizeImageDataFromUnknown(reader.result);
        if (!normalized) {
          setImageUploadError("Unable to read the selected image.");
          return;
        }
        rasterizeImageDataUrlToPng(normalized)
          .then((rasterized) => {
            const finalImage =
              normalizeImageDataFromUnknown(rasterized) || normalized;
            setImageUploadError(null);
            updateField(selectedFieldImageId, { imageDataUrl: finalImage });
          })
          .catch(() => {
            setImageUploadError(null);
            updateField(selectedFieldImageId, { imageDataUrl: normalized });
          });
      };
      reader.onerror = () => {
        setImageUploadError("Unable to read the selected image.");
      };
      reader.readAsDataURL(file);
      event.currentTarget.value = "";
    },
    [selectedField, selectedFieldIsImageKeyBound, updateField]
  );

  const clearSelectedFieldImage = useCallback(() => {
    if (!selectedField || selectedField.type !== "image") {
      return;
    }
    setImageUploadError(null);
    updateField(selectedField.id, { imageDataUrl: "" });
  }, [selectedField, updateField]);

  const clearViewerSignature = useCallback(
    (fieldKey: string) => {
      if (typeof window !== "undefined") {
        stopSigWebLiveCapture(window as any, sigWebLiveTimerRef.current);
        sigWebLiveTimerRef.current = undefined;
        if (sigWebEventTimerRef.current !== null) {
          window.clearInterval(sigWebEventTimerRef.current);
          sigWebEventTimerRef.current = null;
        }
        (window as any).onSigPenUp = previousSigWebPenUpHandlerRef.current;
      }
      if (typeof window !== "undefined") {
        clearSigWebTablet(window as any);
      }
      if (activeSigWebCanvasRef.current) {
        clearSignatureCanvasElement(activeSigWebCanvasRef.current);
      }
      setShowTypedSignatureEditor(false);
      setTypedSignatureDraft("");
      setViewerFieldValue(fieldKey, "");
      setViewerSignatureMessage(null);
    },
    [setViewerFieldValue]
  );

  const stopSigWebForActiveField = useCallback(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (sigWebEventTimerRef.current !== null) {
      window.clearInterval(sigWebEventTimerRef.current);
      sigWebEventTimerRef.current = null;
    }
    (window as any).onSigPenUp = previousSigWebPenUpHandlerRef.current;
    stopSigWebLiveCapture(window as any, sigWebLiveTimerRef.current);
    sigWebLiveTimerRef.current = undefined;
  }, []);

  const rearmSigWebForActiveField = useCallback(
    (fieldKey: string, value: string) => {
      if (typeof window === "undefined") {
        return;
      }
      const globalObject = window as any;
      const activeCanvas = activeSigWebCanvasRef.current;
      if (!activeCanvas || activeSigWebFieldKeyRef.current !== fieldKey) {
        return;
      }

      const liveCapture = startSigWebLiveCapture(globalObject, activeCanvas, false);
      if (liveCapture.error) {
        setSigWebState("error");
        setSigWebError(liveCapture.error);
        return;
      }
      sigWebLiveTimerRef.current = liveCapture.timer;
      drawSignatureImageOnCanvas(activeCanvas, value).then(() => {
        previousSigWebPenUpHandlerRef.current = globalObject.onSigPenUp;
        globalObject.onSigPenUp = () => {
          persistSigWebCanvasValueRef.current?.();
        };
        if (typeof globalObject.SigWebEvent === "function") {
          sigWebEventTimerRef.current = window.setInterval(() => {
            try {
              globalObject.SigWebEvent();
            } catch (_error) {
              // Ignore intermittent SigWeb event polling failures.
            }
          }, 20);
        }
        setSigWebState("ready");
        setSigWebError(null);
      });
    },
    []
  );

  const persistSigWebCanvasValue = useCallback(() => {
    if (isPersistingSigWebRef.current) {
      return;
    }
    isPersistingSigWebRef.current = true;
    const fieldKey = activeSigWebFieldKeyRef.current;
    const canvas = activeSigWebCanvasRef.current;
    if (!fieldKey || !canvas) {
      isPersistingSigWebRef.current = false;
      return;
    }
    const globalObject = typeof window !== "undefined" ? (window as any) : null;
    const pointCount = globalObject ? getSigWebPointCount(globalObject) : undefined;
    if (pointCount !== undefined && pointCount <= 0) {
      isPersistingSigWebRef.current = false;
      return;
    }
    stopSigWebForActiveField();
    const persistedValue = exportCanvasToNormalizedPng(canvas);
    setViewerFieldValue(fieldKey, persistedValue);
    setViewerSignatureMessage(null);
    if (typeof window !== "undefined") {
      window.setTimeout(() => {
        isPersistingSigWebRef.current = false;
        rearmSigWebForActiveField(fieldKey, persistedValue);
      }, 0);
    } else {
      isPersistingSigWebRef.current = false;
    }
  }, [setViewerFieldValue, stopSigWebForActiveField, rearmSigWebForActiveField]);

  useEffect(() => {
    persistSigWebCanvasValueRef.current = persistSigWebCanvasValue;
    return () => {
      persistSigWebCanvasValueRef.current = null;
    };
  }, [persistSigWebCanvasValue]);

  const prepareSigWebForField = useCallback(
    (
      fieldKey: string,
      canvas?: HTMLCanvasElement | null,
      preserveExistingContent = false,
      existingValue?: string
    ): Promise<string | undefined> => {
      if (typeof window === "undefined" || isTouchOnlyDevice()) {
        return Promise.resolve(undefined);
      }
      const globalObject = window as any;
      if (canvas) {
        activeSigWebCanvasRef.current = canvas;
      }
      activeSigWebFieldKeyRef.current = fieldKey;

      stopSigWebForActiveField();

      const activeCanvas = activeSigWebCanvasRef.current;
      if (activeCanvas) {
        const captureFunction = resolveSigWebCaptureFunction(globalObject);
        if (!captureFunction) {
          const captureError =
            "SigWeb capture function was not found. Verify that SigWebTablet.js is loaded.";
          setSigWebState("error");
          setSigWebError(captureError);
          return Promise.resolve(captureError);
        }
        const liveCapture = startSigWebLiveCapture(
          globalObject,
          activeCanvas,
          !preserveExistingContent
        );
        if (liveCapture.error) {
          setSigWebState("error");
          setSigWebError(liveCapture.error);
          return Promise.resolve(liveCapture.error);
        }
        sigWebLiveTimerRef.current = liveCapture.timer;
        if (!preserveExistingContent) {
          clearSigWebTablet(globalObject);
        }
        return drawSignatureImageOnCanvas(activeCanvas, existingValue).then(() => {
          previousSigWebPenUpHandlerRef.current = globalObject.onSigPenUp;
          globalObject.onSigPenUp = () => {
            persistSigWebCanvasValue();
          };
          if (typeof globalObject.SigWebEvent === "function") {
            sigWebEventTimerRef.current = window.setInterval(() => {
              try {
                globalObject.SigWebEvent();
              } catch (_error) {
                // Ignore intermittent SigWeb event polling failures.
              }
            }, 20);
          }

          setSigWebState("ready");
          setSigWebError(null);
          return undefined;
        });
      } else {
        const activationError = activateSigWebTablet(globalObject);
        if (activationError) {
          setSigWebState("error");
          setSigWebError(activationError);
          return Promise.resolve(activationError);
        }
        if (!preserveExistingContent) {
          clearSigWebTablet(globalObject);
        }
        sigWebLiveTimerRef.current = undefined;
      }
      setSigWebState("ready");
      setSigWebError(null);
      return Promise.resolve(undefined);
    },
    [persistSigWebCanvasValue, stopSigWebForActiveField]
  );

  const importSignatureFromSigWeb = useCallback(
    async (fieldKey: string) => {
      if (typeof window === "undefined") {
        return;
      }
      const globalObject = window as any;
      const activationError = activateSigWebTablet(globalObject);
      if (activationError) {
        setSigWebState("error");
        setSigWebError(activationError);
        setViewerSignatureMessage(activationError);
        return;
      }
      setSigWebState("ready");
      setSigWebError(null);
      const captureFunction = resolveSigWebCaptureFunction(globalObject);
      if (!captureFunction) {
        setViewerSignatureMessage(
          "SigWeb capture function was not found. Verify that SigWebTablet.js is loaded and the pad service is available."
        );
        return;
      }

      const pointCountBeforeCapture = getSigWebPointCount(globalObject);
      if (
        pointCountBeforeCapture !== undefined &&
        pointCountBeforeCapture <= 0
      ) {
        setViewerSignatureMessage(
          "No pen strokes were detected on the signature pad. Please sign first, then click Use SigWeb."
        );
        return;
      }

      try {
        applySigWebImageDefaults(globalObject);
        const normalizedValue = await captureSignatureFromSigWeb(
          captureFunction
        );
        if (!normalizedValue) {
          const pointCountAfterCapture = getSigWebPointCount(globalObject);
          if (
            pointCountAfterCapture !== undefined &&
            pointCountAfterCapture <= 0
          ) {
            setViewerSignatureMessage(
              "SigWeb reported no captured points. Please sign on the pad and try again."
            );
          } else {
            setViewerSignatureMessage(
              "SigWeb returned no signature image. Verify SigWebTablet.js is connected to the pad service and try again."
            );
          }
          return;
        }
        setViewerFieldValue(fieldKey, normalizedValue);
        clearSigWebTablet(globalObject);
        setShowTypedSignatureEditor(false);
        setTypedSignatureDraft("");
        setViewerSignatureMessage(null);
      } catch (error) {
        const message =
          error instanceof Error ? error.message : "Unknown SigWeb error.";
        setViewerSignatureMessage(
          `Failed to import signature from SigWeb. ${message}`
        );
      }
    },
    [setViewerFieldValue]
  );

  const openTypedSignatureEditor = useCallback(() => {
    stopSigWebForActiveField();
    setShowTypedSignatureEditor(true);
    setViewerSignatureMessage(null);
  }, [stopSigWebForActiveField]);

  const cancelTypedSignatureEditor = useCallback(() => {
    setShowTypedSignatureEditor(false);
    setTypedSignatureDraft("");
    setViewerSignatureMessage(null);
  }, []);

  const handlePlacementSelect = useCallback((toolId: string) => {
    setPlacementToolId((current) => (current === toolId ? null : toolId));
  }, []);

  const applyPageJump = useCallback(() => {
    const maxPages = pdfDoc?.numPages || (imageBackgroundUrl ? 1 : 1);
    const requested = Math.floor(toNumber(pageJumpInput, pageIndex + 1));
    const normalized = clamp(requested, 1, maxPages);
    if (isContinuousLayout && pdfDoc) {
      const target = scrollHost?.querySelector<HTMLElement>(
        `[data-pdf-page="${normalized}"]`
      );
      if (target && scrollHost) {
        scrollHost.scrollTo({
          top: target.offsetTop - (scrollHost.firstElementChild as HTMLElement)?.offsetHeight - 8,
          behavior: "smooth"
        });
      }
      setPageJumpInput(String(normalized));
      return;
    }
    setPageIndex(normalized - 1);
  }, [
    pageJumpInput,
    pageIndex,
    pdfDoc,
    imageBackgroundUrl,
    isContinuousLayout,
    scrollHost
  ]);

  const handleContinuousScroll = useCallback(() => {
    if (!scrollHost) {
      return;
    }
    const probe = scrollHost.getBoundingClientRect().top + scrollHost.clientHeight / 3;
    const pages = scrollHost.querySelectorAll<HTMLElement>("[data-pdf-page]");
    let current = 1;
    pages.forEach((el) => {
      if (el.getBoundingClientRect().top <= probe) {
        current = Number(el.dataset.pdfPage) || current;
      }
    });
    setVisiblePage((prev) => (prev === current ? prev : current));
  }, [scrollHost]);

  const pageCount = pdfDoc?.numPages || (imageBackgroundUrl ? 1 : 1);
  const fieldsOnPage = fields.filter((field) => field.page === pageIndex);
  const undoDisabled = undoStackRef.current.length === 0;
  const redoDisabled = redoStackRef.current.length === 0;
  const hasRenderableDocument = Boolean(pdfDoc || imageBackgroundUrl);
  // Template coordinates are stored in PDF points (top-left origin). Multiply by renderScale for canvas pixels.
  const renderWidth = pageSize.width * renderScale;
  const renderHeight = pageSize.height * renderScale;
  const activeViewerSignatureField = useMemo(
    () =>
      (isContinuousLayout ? fields : fieldsOnPage).find(
        (field) =>
          field.type === "signature" &&
          activeViewerSignatureFieldId !== null &&
          field.id === activeViewerSignatureFieldId
      ),
    [isContinuousLayout, fields, fieldsOnPage, activeViewerSignatureFieldId]
  );

  useEffect(() => {
    if (activeViewerSignatureField) {
      return;
    }
    activeSigWebCanvasRef.current = null;
    activeSigWebFieldKeyRef.current = null;
    setShowTypedSignatureEditor(false);
    setTypedSignatureDraft("");
    stopSigWebForActiveField();
  }, [activeViewerSignatureField, stopSigWebForActiveField]);

  const applyTypedSignature = useCallback(() => {
    if (!activeViewerSignatureField) {
      return;
    }

    const renderedSignature = renderTypedSignatureDataUrl(
      typedSignatureDraft,
      Math.max(120, activeViewerSignatureField.w * renderScale),
      Math.max(40, activeViewerSignatureField.h * renderScale)
    );
    if (!renderedSignature) {
      setViewerSignatureMessage("Type a name before applying the signature.");
      return;
    }

    setViewerFieldValue(activeViewerSignatureField.key, renderedSignature);
    setShowTypedSignatureEditor(false);
    setTypedSignatureDraft("");
    setViewerSignatureMessage(null);
  }, [
    activeViewerSignatureField,
    typedSignatureDraft,
    renderScale,
    setViewerFieldValue
  ]);

  const renderViewerFieldControl = useCallback(
    (field: TemplateField): ReactElement => {
      if (fieldShapeOf(field)) {
        // Line, Rectangle, Circle: drawn by CSS on the field box (is-shape-*), nothing to fill in
        return <span className="pdf-template-designer__shape" aria-hidden="true" />;
      }
      if (isSignatureLineKey(field.key)) {
        const lineValue = tokenContextValues[field.key];
        if (field.type === "signature" || field.type === "image") {
          const lineImage = normalizeSignatureImageFromUnknown(lineValue);
          return lineImage ? (
            <img
              className="pdf-template-designer__viewer-image pdf-template-designer__viewer-sigline"
              src={lineImage}
              alt={field.label || "Signature"}
              draggable={false}
            />
          ) : (
            <div className="pdf-template-designer__viewer-image-placeholder pdf-template-designer__viewer-sigline-open">
              {field.label || "Signature line"}
            </div>
          );
        }
        return (
          <div className="pdf-template-designer__viewer-multi pdf-template-designer__viewer-sigline-text">
            {lineValue === null || lineValue === undefined
              ? ""
              : String(lineValue)}
          </div>
        );
      }

      if (field.type === "checkbox") {
        return (
          <label
            className={`pdf-template-designer__viewer-checkbox${
              field.labelOrientation === "vertical"
                ? " pdf-template-designer__viewer-checkbox--vertical"
                : " pdf-template-designer__viewer-checkbox--horizontal"
            }`}
          >
            <input
              type="checkbox"
              checked={Boolean(viewerFieldValues[field.key])}
              onChange={(event) =>
                setViewerFieldValue(field.key, event.target.checked)
              }
            />
            <span>{field.showLabel ? field.label || field.key : ""}</span>
          </label>
        );
      }

      if (field.type === "signature") {
        const rawSignatureValue = viewerFieldValues[field.key];
        const signatureValue =
          typeof rawSignatureValue === "string" ? rawSignatureValue : "";
        const boxReason = signatureValue ? "" : emptyPlaceReason(field);
        if (boxReason) {
          return <div className="pdf-template-designer__place-reason">{boxReason}</div>;
        }
        return (
          <InlineSignatureCanvas
            width={Math.max(20, field.w * renderScale)}
            height={Math.max(20, field.h * renderScale)}
            value={signatureValue}
            placeholderText={
              sigWebState === "ready"
                ? "Tap here to sign on the pad or use mouse"
                : "Tap here to sign on the pad or use mouse"
            }
            onFocus={(canvas) => {
              setActiveViewerSignatureFieldId(field.id);
              prepareSigWebForField(
                field.key,
                canvas,
                Boolean(signatureValue),
                signatureValue
              ).then((liveCaptureError) => {
                if (liveCaptureError) {
                  setViewerSignatureMessage(liveCaptureError);
                  return;
                }
                setViewerSignatureMessage(null);
              });
            }}
            onChange={(nextValue) => {
              setViewerFieldValue(field.key, nextValue);
              setActiveViewerSignatureFieldId(field.id);
              setViewerSignatureMessage(null);
            }}
          />
        );
      }

      if (field.type === "image") {
        const keyedImage = normalizeImageDataFromUnknown(
          viewerFieldValues[field.key]
        );
        const staticImage = normalizeImageDataFromUnknown(field.imageDataUrl);
        const imageSrc = keyedImage || staticImage;
        if (imageSrc) {
          return (
            <img
              className="pdf-template-designer__viewer-image"
              src={imageSrc}
              alt={field.label || field.key || "Image"}
              draggable={false}
            />
          );
        }
        return (
          <div className="pdf-template-designer__viewer-image-placeholder">
            {field.label || field.key || "Image"}
          </div>
        );
      }

      if (field.type === "multiVariableText") {
        const resolved = resolveMultiVariableText(
          field.variablesSampleData || "",
          viewerTemplateValues
        );
        return (
          <div className="pdf-template-designer__viewer-multi">{resolved}</div>
        );
      }

      const resolvedBackgroundColor = field.transparentBackground
        ? "transparent"
        : normalizeBackgroundColor(
            field.backgroundColor,
            DEFAULT_FIELD_BACKGROUND_COLOR
          );
      const inputStyle = {
        fontSize: Math.max(10, field.fontSize * renderScale * 0.9),
        textAlign: field.align,
        color: normalizeHexColor(field.textColor, DEFAULT_FIELD_TEXT_COLOR),
        backgroundColor: resolvedBackgroundColor
      } as CSSProperties;
      const rawValue = viewerFieldValues[field.key];
      const value = typeof rawValue === "string" ? rawValue : "";
      const computedFallback =
        isComputedTokenKey(field.key) && !value.trim()
          ? resolveComputedTokenValue(
              field.key,
              field.type === "date" ? field.format : undefined
            ) || ""
          : "";
      const tokenFallbackRaw = tokenContextValues[field.key];
      const tokenFallback =
        !value.trim() && !computedFallback && tokenFallbackRaw !== null && tokenFallbackRaw !== undefined
          ? String(tokenFallbackRaw)
          : "";
      const displayValue = value.trim() ? value : computedFallback || tokenFallback;
      if (field.type === "select") {
        const options =
          field.options.length > 0
            ? field.options
            : defaultOptionsForFieldType(field.type);
        const hasDisplayValue = displayValue.trim().length > 0;
        const hasOptionValue = options.some(
          (option) => option === displayValue
        );
        return (
          <select
            className="pdf-template-designer__viewer-input pdf-template-designer__viewer-select"
            value={displayValue}
            style={inputStyle}
            onChange={(event) =>
              setViewerFieldValue(field.key, event.target.value)
            }
          >
            {!hasDisplayValue ? <option value=""></option> : null}
            {!hasOptionValue && hasDisplayValue ? (
              <option value={displayValue}>{displayValue}</option>
            ) : null}
            {options.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        );
      }
      if (field.type === "radio") {
        const options =
          field.options.length > 0
            ? field.options
            : defaultOptionsForFieldType(field.type);
        if (options.length === 0) {
          return (
            <input
              className="pdf-template-designer__viewer-input"
              type="text"
              value={displayValue}
              style={inputStyle}
              onChange={(event) =>
                setViewerFieldValue(field.key, event.target.value)
              }
            />
          );
        }
        return (
          <div
            className={`pdf-template-designer__viewer-radio-group${
              field.optionsOrientation === "horizontal"
                ? " pdf-template-designer__viewer-radio-group--horizontal"
                : " pdf-template-designer__viewer-radio-group--vertical"
            }`}
          >
            {options.map((option) => (
              <label
                key={option}
                className="pdf-template-designer__viewer-radio-option"
              >
                <input
                  type="radio"
                  name={`radio_${field.id}`}
                  value={option}
                  checked={displayValue === option}
                  onChange={(event) => {
                    if (event.target.checked) {
                      setViewerFieldValue(field.key, option);
                    }
                  }}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );
      }

      if (field.type === "date") {
        if (isComputedTokenKey(field.key)) {
          return (
            <div
              className="pdf-template-designer__viewer-date-static"
              style={inputStyle}
            >
              {displayValue}
            </div>
          );
        }

        const configuredFormat = normalizeFieldFormat("date", field.format);
        const expectsDate = patternContainsDateTokens(configuredFormat);
        const expectsTime = patternContainsTimeTokens(configuredFormat);

        if (expectsTime && !expectsDate) {
          const normalizedTimeValue = normalizeTimeInputValue(displayValue);
          if (!normalizedTimeValue && displayValue) {
            return (
              <input
                className="pdf-template-designer__viewer-input"
                type="text"
                value={displayValue}
                style={inputStyle}
                onChange={(event) =>
                  setViewerFieldValue(field.key, event.target.value)
                }
              />
            );
          }
          return (
            <input
              className="pdf-template-designer__viewer-input"
              type="time"
              value={normalizedTimeValue}
              style={inputStyle}
              onChange={(event) =>
                setViewerFieldValue(field.key, event.target.value)
              }
            />
          );
        }

        if (expectsDate && expectsTime) {
          return (
            <input
              className="pdf-template-designer__viewer-input"
              type="text"
              value={displayValue}
              style={inputStyle}
              onChange={(event) =>
                setViewerFieldValue(field.key, event.target.value)
              }
            />
          );
        }

        const normalizedDateValue = normalizeDateInputValue(displayValue);
        if (!normalizedDateValue && displayValue) {
          return (
            <input
              className="pdf-template-designer__viewer-input"
              type="text"
              value={displayValue}
              style={inputStyle}
              onChange={(event) =>
                setViewerFieldValue(field.key, event.target.value)
              }
            />
          );
        }
        return (
          <input
            className="pdf-template-designer__viewer-input"
            type="date"
            value={normalizedDateValue}
            style={inputStyle}
            onChange={(event) =>
              setViewerFieldValue(field.key, event.target.value)
            }
          />
        );
      }

      return (
        <input
          className="pdf-template-designer__viewer-input"
          type="text"
          value={displayValue}
          style={inputStyle}
          onChange={(event) =>
            setViewerFieldValue(field.key, event.target.value)
          }
        />
      );
    },
    [
      viewerFieldValues,
      renderScale,
      setViewerFieldValue,
      viewerTemplateValues,
      tokenContextValues,
      sigWebState,
      prepareSigWebForField,
      emptyPlaceReason
    ]
  );

  if (!props.dataSource && !(isViewerMode || isReadOnlyMode)) {
    return (
      <div className={className} style={props.style} tabIndex={props.tabIndex}>
        <div className="pdf-template-designer__alert">
          Configure a data source for FormConfiguration.
        </div>
      </div>
    );
  }

  /* ---------------------------------------------------------------- the signer's turn (v0.9) */
  const turnStops = useMemo(() => {
    if (!turnLine) {
      return [] as Array<{ field: TemplateField; kind: "signature" | "initials" | "fill"; placeId: string; required: boolean }>;
    }
    const mine = fields
      .filter((field) => {
        const place = parsePlaceKey(field.key);
        if (place) {
          return place.signerKey === turnLine.key && (place.part === "signature" || place.part === "initials");
        }
        return field.owner === turnLine.key && FILL_FIELD_TYPES.includes(field.type);
      })
      .sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
    let signatures = 0;
    let initials = 0;
    return mine.map((field) => {
      const place = parsePlaceKey(field.key);
      if (!place) {
        return { field, kind: "fill" as const, placeId: "", required: field.required };
      }
      if (place.part === "initials") {
        initials += 1;
        return { field, kind: "initials" as const, placeId: placeIdOf(place, initials), required: field.required };
      }
      signatures += 1;
      return { field, kind: "signature" as const, placeId: placeIdOf(place, signatures), required: true };
    });
  }, [fields, turnLine]);
  const turnNeedsInitials = turnStops.some((stop) => stop.kind === "initials");
  /* 0.12.0: a signer whose only boxes are initials (no signature box) is asked for the initials alone and sends
     no signature drawing */
  const turnNoSignature = turnNeedsInitials && !turnStops.some((stop) => stop.kind === "signature");
  /* how wide the widget is on screen: the measured width, else the scroll area, else the window (a phone) */
  const turnHostWidth =
    containerWidth || scrollHost?.clientWidth || (typeof window !== "undefined" ? window.innerWidth : 720);
  const turnAnswerOf = (field: TemplateField): ViewerFieldValue =>
    Object.prototype.hasOwnProperty.call(turnAnswers, field.key)
      ? turnAnswers[field.key]
      : viewerFieldValues[field.key] ?? (field.type === "checkbox" ? false : "");
  const isTurnStopDone = (stop: (typeof turnStops)[number]): boolean => {
    if (stop.kind !== "fill") {
      return Boolean(turnDone[stop.field.id]);
    }
    const value = turnAnswerOf(stop.field);
    return typeof value === "boolean" ? value : String(value || "").trim().length > 0;
  };
  const turnMissing = turnStops.filter((stop) => stop.required && !isTurnStopDone(stop));
  /* 0.12.1, the signer's own turn: from the first box signed the signer's answers are fixed; taking the signature
     back (a tap on a signed box) opens them again. Same as Form Studio 0.24.4. */
  const turnFillsLocked = turnDirect && Object.keys(turnDone).length > 0;
  const revealTurnStop = (index: number): void => {
    const stop = turnStops[index];
    if (!stop) {
      return;
    }
    const reveal = (): void => {
      const host = scrollHost || viewerRef.current;
      const box = host?.querySelector<HTMLElement>(`[data-field-id="${stop.field.id}"]`);
      if (!host || !box) {
        return;
      }
      if (host.scrollHeight > host.clientHeight + 4) {
        // the widget scrolls its own pages: move only that, so the page around it stays where it is
        const delta =
          box.getBoundingClientRect().top - host.getBoundingClientRect().top - host.clientHeight / 2 + box.offsetHeight / 2;
        const sideways =
          box.getBoundingClientRect().left - host.getBoundingClientRect().left - host.clientWidth / 2 + box.offsetWidth / 2;
        host.scrollTo({ top: host.scrollTop + delta, left: Math.max(0, host.scrollLeft + sideways), behavior: "smooth" });
      } else {
        box.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    };
    if (!isContinuousLayout && stop.field.page !== pageIndex) {
      setPageIndex(stop.field.page);
      window.setTimeout(reveal, 300);
    } else {
      window.setTimeout(reveal, 60);
    }
  };
  const goToTurnStop = (index: number): void => {
    const next = Math.max(0, Math.min(turnStops.length - 1, index));
    setTurnIndex(next);
    revealTurnStop(next);
  };
  const finishTurn = (): void => {
    if (turnMissing.length > 0) {
      const first = turnStops.indexOf(turnMissing[0]);
      const questionsOnly = turnMissing.every((stop) => stop.kind === "fill");
      setTurnMessage(
        turnDirect
          ? questionsOnly
            ? turnMissing.length === 1
              ? "One question still needs your answer."
              : `${turnMissing.length} questions still need your answer.`
            : turnMissing.length === 1
            ? "One place still needs you."
            : `${turnMissing.length} places still need you.`
          : turnMissing.length === 1
          ? "One place still needs you before you can finish."
          : `${turnMissing.length} places still need you before you can finish.`
      );
      goToTurnStop(first);
      return;
    }
    const places: Record<string, string> = {};
    const answers: Record<string, ViewerFieldValue> = {};
    for (const stop of turnStops) {
      if (stop.kind === "fill") {
        answers[stop.field.key] = turnAnswerOf(stop.field);
      } else if (turnDone[stop.field.id]) {
        places[stop.placeId] = turnDone[stop.field.id];
      }
    }
    const action = props.onTurnFinish as unknown as
      | { canExecute: boolean; isExecuting: boolean; execute: (variables: Record<string, string>) => void }
      | undefined;
    if (!action || !action.canExecute) {
      setTurnMessage("This page cannot finish the signature. Please ask a staff member for help.");
      return;
    }
    setTurnMessage(null);
    setTurnPhase("sending");
    if (turnDirect) {
      rememberTurnInk(turnInkOwner(tokenContextValues, turnLine), turnSignature, turnNeedsInitials ? turnInitials : "");
    }
    action.execute({
      signature: turnNoSignature ? "" : turnSignatureInk || turnSignature,
      initials: turnNeedsInitials ? turnInitialsInk || turnInitials : "",
      places: JSON.stringify(places),
      answers: JSON.stringify(answers)
    });
    // the server signs and sends new signer states; if it refuses, the turn opens again
    window.setTimeout(() => setTurnPhase((phase) => (phase === "sending" ? "walk" : phase)), 15000);
  };
  /** the first place or question after `from` that still waits (-1 = none); `justDone` = signed a moment ago */
  const nextOpenTurnStop = (from: number, justDone?: string): number => {
    for (let at = from + 1; at < turnStops.length; at += 1) {
      if (turnStops[at].field.id !== justDone && !isTurnStopDone(turnStops[at])) {
        return at;
      }
    }
    return -1;
  };
  const startTurnWalk = (): void => {
    if (turnStops.length === 0) {
      // a signer without a place on the PDF: the one signature for the document
      if (turnDirect) {
        void cropInkDataUrl(turnSignature).then((signatureInk) => {
          setTurnSignatureInk(signatureInk);
          finishTurn();
        });
        return;
      }
      finishTurn();
      return;
    }
    void Promise.all([cropInkDataUrl(turnSignature), turnNeedsInitials ? cropInkDataUrl(turnInitials) : Promise.resolve("")]).then(
      ([signatureInk, initialsInk]) => {
        turnPadBackup.current = null;
        setTurnSignatureInk(signatureInk);
        setTurnInitialsInk(initialsInk);
        setTurnPhase("walk");
        if (turnDirect) {
          // the place whose tap asked for the drawing is signed with it
          const at = turnPendingTap;
          setTurnPendingTap(null);
          const tapped = at !== null && at >= 0 ? turnStops[at] : undefined;
          if (at !== null && tapped && tapped.kind !== "fill" && (tapped.kind === "initials" ? initialsInk : signatureInk)) {
            setTurnDone((current) =>
              current[tapped.field.id] ? current : { ...current, [tapped.field.id]: new Date().toISOString() }
            );
            const next = nextOpenTurnStop(at, tapped.field.id);
            if (next >= 0) {
              window.setTimeout(() => goToTurnStop(next), 450);
            }
          }
          return;
        }
        setTurnIndex(0);
        if (turnHostWidth < 560 && zoom < 2) {
          // a phone shows the whole page across its width: too small to read what is being signed
          setZoom(2);
          window.setTimeout(() => revealTurnStop(0), 700);
          return;
        }
        revealTurnStop(0);
      }
    );
  };
  const tapTurnPlace = (index: number): void => {
    const stop = turnStops[index];
    if (!stop || stop.kind === "fill" || turnPhase !== "walk") {
      return;
    }
    setTurnMessage(null);
    setTurnIndex(index);
    const wasDone = Boolean(turnDone[stop.field.id]);
    if (turnDirect && !wasDone) {
      // 0.12.1: signing fixes the answers, so a required one comes first
      const unanswered = turnStops.findIndex((other) => other.kind === "fill" && other.required && !isTurnStopDone(other));
      if (unanswered >= 0) {
        goToTurnStop(unanswered);
        setTurnMessage("Please answer this question before you sign.");
        return;
      }
    }
    if (turnDirect) {
      const ink = stop.kind === "initials" ? turnInitialsInk || turnInitials : turnSignatureInk || turnSignature;
      if (!ink) {
        // no drawing yet: ask for it, then this place is signed with it
        setTurnPendingTap(index);
        setTurnPhase("draw");
        return;
      }
      if (!wasDone) {
        const next = nextOpenTurnStop(index, stop.field.id);
        if (next >= 0) {
          window.setTimeout(() => goToTurnStop(next), 450);
        }
      }
    }
    setTurnDone((current) => {
      const next = { ...current };
      if (next[stop.field.id]) {
        delete next[stop.field.id];
      } else {
        next[stop.field.id] = new Date().toISOString();
      }
      return next;
    });
  };
  const turnHint = ((): string => {
    const stop = turnStops[turnIndex];
    if (!stop) {
      return "";
    }
    if (turnFillsLocked && stop.kind === "fill") {
      return `${stop.field.label.trim() || "Your answer"}: signed, so it can no longer be changed. To change it, tap your ${
        turnNoSignature ? "initials" : "signature"
      } to take ${turnNoSignature ? "them" : "it"} back.`;
    }
    if (turnDirect && turnMissing.length === 0 && nextOpenTurnStop(turnIndex) < 0 && isTurnStopDone(stop)) {
      return "All set. Tap Next.";
    }
    if (!turnDirect && turnIndex === turnStops.length - 1 && turnMissing.length === 0 && isTurnStopDone(stop)) {
      return "Check the page, then tap Finish.";
    }
    if (stop.kind === "signature") {
      if (turnDirect) {
        return isTurnStopDone(stop)
          ? turnMissing.length > 0
            ? "Signed. Tap Next for what is left."
            : "Signed. Tap the box to take it back."
          : Object.keys(turnDone).length === 0
          ? "Read the document, then tap Sign."
          : "Tap Sign, or the box, to sign here.";
      }
      return isTurnStopDone(stop) ? "Signed. Tap the box to take it back." : "Tap Sign to put your signature here.";
    }
    if (stop.kind === "initials") {
      return isTurnStopDone(stop)
        ? "Initialed. Tap the box to take it back."
        : turnDirect
        ? stop.required
          ? "Tap the box to add your initials."
          : "Tap the box to add your initials, or skip this one."
        : stop.required
        ? "Add your initials here."
        : "Add your initials here, or skip this one.";
    }
    const caption = stop.field.label.trim();
    return `${caption || "Fill this in"}${stop.required ? "" : " (you may leave it empty)"}`;
  })();
  const turnStop = turnStops[turnIndex];
  const turnIsLast = turnIndex >= turnStops.length - 1;
  /** the current stop is a place that is still empty: the bar's main button fills it */
  const turnNeedsAct = Boolean(turnStop && turnStop.kind !== "fill" && !isTurnStopDone(turnStop));
  const actOnTurnStop = (): void => {
    const index = turnIndex;
    if (turnDirect) {
      // the place may be on another page or too small to read on a phone: show it while it is signed
      if (turnHostWidth < 560 && zoom < 2) {
        setZoom(2);
        window.setTimeout(() => revealTurnStop(index), 700);
      } else {
        revealTurnStop(index);
      }
      tapTurnPlace(index);
      return;
    }
    tapTurnPlace(index);
    if (index < turnStops.length - 1) {
      window.setTimeout(() => goToTurnStop(index + 1), 450);
    }
  };
  /* the signer's own turn: Next goes to what still waits and sends the turn when nothing does */
  const turnUpNext = turnDirect ? nextOpenTurnStop(turnIndex) : -1;
  const forwardTurn = (): void => {
    if (!turnDirect) {
      if (turnIsLast) {
        finishTurn();
      } else {
        goToTurnStop(turnIndex + 1);
      }
      return;
    }
    if (turnUpNext >= 0) {
      goToTurnStop(turnUpNext);
    } else {
      finishTurn();
    }
  };
  /* a signer without a place or a field on the PDF: one signature for the whole document, in a small window over it */
  const turnWhole = turnDirect && Boolean(turnLine) && turnStops.length === 0 && hasRenderableDocument && !loadingPdf;
  const turnWholeAsked = useRef(false);
  useEffect(() => {
    turnWholeAsked.current = false;
  }, [turnLineKey]);
  useEffect(() => {
    if (!turnWhole || turnWholeAsked.current || turnPhase !== "walk") {
      return;
    }
    turnWholeAsked.current = true;
    if (turnAutoStartAsked()) {
      setTurnPhase("draw");
    }
  }, [turnWhole, turnPhase]);
  const turnKeepInk = turnWhole && !turnRedraw && Boolean(turnSignatureInk) && Boolean(turnSignature);
  const initialsOfName = (name: string): string =>
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0].toUpperCase())
      .join("")
      .slice(0, 4);
  /** Signer colour and state of a field in the fill view. */
  const viewerSignerClass = (field: TemplateField): string => {
    const place = parsePlaceKey(field.key);
    const signerKey = place ? place.signerKey : field.owner;
    if (!signerKey) {
      return "";
    }
    const line = lineByKey[signerKey];
    const mine = Boolean(turnLine && turnWalking && signerKey === turnLine.key);
    const reason = place ? emptyPlaceReason(field) : "";
    return ` is-signer-${signerKindOfKey(signerKey) || "other"}${place ? " is-place" : " is-owned"}${
      place && place.part === "initials" ? " is-initials" : ""
    }${line && line.status === "open" && !line.turn && !reason ? " is-waiting" : ""}${reason ? " is-reason" : ""}${
      place && (tokenContextValues[field.key] || (place.part === "initials" && tokenContextValues[`${place.signerKey}.initials`])) ? " is-done" : ""
    }${place && line && line.status !== "open" && !tokenContextValues[field.key] && !(place.part === "initials" && tokenContextValues[`${place.signerKey}.initials`]) ? " is-skipped" : ""}${mine ? " is-mine" : ""}`;
  };
  const renderTurnFillControl = (field: TemplateField): ReactElement => {
    const value = turnAnswerOf(field);
    const set = (next: ViewerFieldValue): void => {
      setTurnMessage(null);
      setTurnAnswers((current) => ({ ...current, [field.key]: next }));
    };
    const inputStyle = { fontSize: Math.max(8, field.fontSize * renderScale), textAlign: field.align };
    if (field.type === "checkbox") {
      return (
        <label className="pdf-template-designer__viewer-checkbox pdf-template-designer__viewer-checkbox--horizontal">
          <input
            type="checkbox"
            checked={Boolean(value)}
            disabled={turnFillsLocked}
            onChange={(event) => set(event.target.checked)}
          />
          <span>{field.showLabel ? field.label || "" : ""}</span>
        </label>
      );
    }
    if (field.type === "select") {
      return (
        <select
          className="pdf-template-designer__viewer-input pdf-template-designer__viewer-select"
          value={String(value || "")}
          style={inputStyle}
          disabled={turnFillsLocked}
          onChange={(event) => set(event.target.value)}
        >
          <option value="" />
          {field.options.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    }
    if (field.type === "radio") {
      return (
        <div className="pdf-template-designer__viewer-radio">
          {field.options.map((option) => (
            <label key={option} className="pdf-template-designer__viewer-radio-option">
              <input
                type="radio"
                name={`turn_${field.id}`}
                checked={value === option}
                disabled={turnFillsLocked}
                onChange={() => set(option)}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      );
    }
    return (
      <input
        className="pdf-template-designer__viewer-input"
        type={field.type === "date" ? "date" : "text"}
        value={String(value || "")}
        style={inputStyle}
        disabled={turnFillsLocked}
        onChange={(event) => set(event.target.value)}
      />
    );
  };
  /** A signer's place in the fill view: what it shows depends on whose turn it is. */
  const renderSignerPlaceControl = (field: TemplateField): ReactElement => {
    const place = parsePlaceKey(field.key);
    if (!place) {
      return renderTurnFillControl(field);
    }
    const line = lineByKey[place.signerKey];
    const mine = Boolean(turnLine && turnWalking && place.signerKey === turnLine.key);
    if (mine && (place.part === "signature" || place.part === "initials")) {
      const index = turnStops.findIndex((stop) => stop.field.id === field.id);
      const done = Boolean(turnDone[field.id]);
      const current = index === turnIndex;
      return (
        <button
          type="button"
          className={`pdf-template-designer__turn-place${done ? " is-done" : ""}${current ? " is-current" : ""}`}
          aria-label={place.part === "initials" ? "Add your initials here" : "Sign here"}
          disabled={turnPhase !== "walk"}
          onClick={() => tapTurnPlace(index)}
        >
          {done ? (
            <img
              src={place.part === "initials" ? turnInitialsInk || turnInitials : turnSignatureInk || turnSignature}
              alt=""
              draggable={false}
            />
          ) : current ? (
            place.part === "initials" ? "Tap" : "Tap to sign"
          ) : place.part === "initials" ? (
            ""
          ) : (
            "Sign here"
          )}
        </button>
      );
    }
    if (mine) {
      const anySigned = turnStops.some(
        (stop) =>
          (stop.kind === "signature" || (turnNoSignature && stop.kind === "initials")) && turnDone[stop.field.id]
      );
      return (
        <div className="pdf-template-designer__viewer-multi pdf-template-designer__viewer-sigline-text">
          {anySigned
            ? place.part === "date"
              ? new Date().toLocaleDateString("en-US")
              : place.part === "name"
              ? turnLine?.name || ""
              : turnLine?.title || ""
            : place.part === "date"
            ? "Date fills in"
            : ""}
        </div>
      );
    }
    // a signer who signed in one step initials every place: the server sends one value for all of them
    const value =
      tokenContextValues[field.key] ??
      (place.part === "initials" ? tokenContextValues[`${place.signerKey}.initials`] : undefined);
    if (place.part === "signature" || place.part === "initials") {
      const image = normalizeSignatureImageFromUnknown(value);
      if (image) {
        return (
          <img
            className="pdf-template-designer__viewer-image pdf-template-designer__viewer-sigline"
            src={image}
            alt={field.label || PART_LABEL[place.part]}
            draggable={false}
          />
        );
      }
      const reason = emptyPlaceReason(field);
      if (reason) {
        return <div className="pdf-template-designer__place-reason">{reason}</div>;
      }
      const caption = !line
        ? field.label || "Signature line"
        : line.status !== "open"
        ? ""
        : place.part === "initials"
        ? ""
        : line.turn
        ? `${line.title} · sign here`
        : `${line.title} · opens later`;
      return (
        <div className="pdf-template-designer__viewer-image-placeholder pdf-template-designer__viewer-sigline-open">
          {caption}
        </div>
      );
    }
    const textReason = value === null || value === undefined || value === "" ? emptyPlaceReason(field) : "";
    if (textReason) {
      return <div className="pdf-template-designer__place-reason">{textReason}</div>;
    }
    return (
      <div className="pdf-template-designer__viewer-multi pdf-template-designer__viewer-sigline-text">
        {value === null || value === undefined || value === ""
          ? line && line.status === "open"
            ? PART_LABEL[place.part]
            : ""
          : String(value)}
      </div>
    );
  };
  const turnPadWidth = Math.max(
    220,
    Math.min(640, turnHostWidth - (turnNeedsInitials && turnHostWidth >= 620 ? 250 : 36))
  );
  // 0.11.0: the signature of this sitting is kept and only the initials are missing (an earlier document had
  // none): the window asks for the initials alone
  const turnInitialsOnly =
    turnDirect &&
    !turnWhole &&
    turnNeedsInitials &&
    !turnUseTyped &&
    Boolean(turnSignatureInk) &&
    Boolean(turnSignature) &&
    !turnInitialsInk &&
    turnPadBackup.current === null;
  // ... or the signer has no signature box at all (0.12.0)
  const turnInitialsAlone = turnInitialsOnly || turnNoSignature;
  const turnInitialsWidth = turnInitialsAlone
    ? Math.min(320, turnHostWidth - 36)
    : turnHostWidth >= 620
    ? 190
    : Math.min(220, turnHostWidth - 36);
  const turnPadHeight = turnHostWidth >= 620 ? 220 : 170;

  const jumpToNextRequired = () => {
    const next = [...missingViewerRequiredFields].sort(
      (a, b) => a.page - b.page || a.y - b.y || a.x - b.x
    )[0];
    setViewerSaveAttempted(true);
    if (!next) {
      return;
    }
    const reveal = () => {
      const host = scrollHost || viewerRef.current;
      const box = host?.querySelector<HTMLElement>(`[data-field-id="${next.id}"]`);
      if (!box) {
        return;
      }
      box.scrollIntoView({ behavior: "smooth", block: "center" });
      box.querySelector<HTMLElement>("input, textarea, select, canvas")?.focus?.();
    };
    if (!isContinuousLayout && next.page !== pageIndex) {
      setPageIndex(next.page);
      window.setTimeout(reveal, 300);
    } else {
      reveal();
    }
  };

  const renderViewerOverlayContent = (
    pageFields: TemplateField[],
    pageNo: number
  ): ReactElement => (
    <Fragment>
                    {pageFields.map((field) => (
                      <div
                        key={field.id}
                        data-field-id={field.id}
                        className={`pdf-template-designer__viewer-field pdf-template-designer__viewer-field--${
                          field.type
                        }${
                          showRequiredHighlight &&
                          missingViewerRequiredFieldIds.has(field.id)
                            ? " is-required-missing"
                            : ""
                        }${
                          activeViewerSignatureFieldId === field.id
                            ? " is-active"
                            : ""
                        }${
                          isViewerLocked || isSignatureLineKey(field.key)
                            ? " is-locked"
                            : ""
                        }${viewerSignerClass(field)}${
                          shapeClass(field)
                        }`}
                        style={{
                          left: field.x * renderScale,
                          top: field.y * renderScale,
                          width: field.w * renderScale,
                          height: field.h * renderScale,
                          backgroundColor: field.transparentBackground || fieldShapeOf(field)
                            ? "transparent"
                            : normalizeBackgroundColor(
                                field.backgroundColor,
                                DEFAULT_FIELD_BACKGROUND_COLOR
                              ),
                          color: normalizeHexColor(
                            field.textColor,
                            DEFAULT_FIELD_TEXT_COLOR
                          ),
                          ...({ "--pd-place-font": `${Math.max(4, Math.min(11, 8.5 * renderScale))}px` } as CSSProperties)
                        }}
                        onPointerDown={() => {
                          if (isViewerLocked || isSignatureLineKey(field.key)) {
                            return;
                          }
                          if (field.type === "signature") {
                            setActiveViewerSignatureFieldId(field.id);
                            setViewerSignatureMessage(null);
                          } else if (activeViewerSignatureFieldId) {
                            setActiveViewerSignatureFieldId(null);
                            activeSigWebCanvasRef.current = null;
                            activeSigWebFieldKeyRef.current = null;
                            stopSigWebForActiveField();
                          }
                        }}
                      >
                        {parsePlaceKey(field.key) ||
                        (turnLine && turnWalking && field.owner === turnLine.key && FILL_FIELD_TYPES.includes(field.type))
                          ? renderSignerPlaceControl(field)
                          : renderViewerFieldControl(field)}
                      </div>
                    ))}
                    {activeViewerSignatureField &&
                    activeViewerSignatureField.page === pageNo ? (
                      <div
                        className={`pdf-template-designer__signature-actions${
                          showTypedSignatureEditor
                            ? " pdf-template-designer__signature-actions--stacked"
                            : ""
                        }`}
                        style={{
                          left: activeViewerSignatureField.x * renderScale,
                          top:
                            (activeViewerSignatureField.y +
                              activeViewerSignatureField.h) *
                              renderScale +
                            6
                        }}
                        >
                        <div className="pdf-template-designer__signature-actions-row">
                          <button
                            className="pdf-template-designer__button pdf-template-designer__button--compact"
                            type="button"
                            onClick={() =>
                              clearViewerSignature(activeViewerSignatureField.key)
                            }
                          >
                            Clear signature
                          </button>
                          <button
                            className="pdf-template-designer__button pdf-template-designer__button--compact"
                            type="button"
                            onClick={openTypedSignatureEditor}
                          >
                            Type name
                          </button>
                          {sigWebState === "ready" ? (
                            <button
                              className="pdf-template-designer__button pdf-template-designer__button--compact"
                              type="button"
                              onClick={() =>
                                importSignatureFromSigWeb(
                                  activeViewerSignatureField.key
                                )
                              }
                            >
                              Use SigWeb
                            </button>
                          ) : null}
                        </div>
                        {showTypedSignatureEditor ? (
                          <div className="pdf-template-designer__typed-signature-editor">
                            <input
                              className="pdf-template-designer__input"
                              type="text"
                              placeholder="Type your full name"
                              value={typedSignatureDraft}
                              onChange={(event) =>
                                setTypedSignatureDraft(event.target.value)
                              }
                              onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                  applyTypedSignature();
                                }
                                if (event.key === "Escape") {
                                  cancelTypedSignatureEditor();
                                }
                              }}
                            />
                            <div className="pdf-template-designer__signature-actions-row">
                              <button
                                className="pdf-template-designer__button pdf-template-designer__button--compact pdf-template-designer__button--primary"
                                type="button"
                                onClick={applyTypedSignature}
                              >
                                Apply typed signature
                              </button>
                              <button
                                className="pdf-template-designer__button pdf-template-designer__button--compact"
                                type="button"
                                onClick={cancelTypedSignatureEditor}
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : null}
    </Fragment>
  );

  // Designer Preview (0.10.2; 0.10.3 one line): the Design | Preview switch is the first item of the designer's
  // toolbar line, and in Preview the first item of the viewer's toolbar, followed by Desktop | Phone width, Start
  // again and a short note. Same controls as Form Studio's designer.
  const designPreviewSegment =
    baseViewMode === "designer" ? (
      <div
        className="pdf-template-designer__seg"
        role="group"
        aria-label="Canvas mode"
        data-pdf-canvas-head=""
      >
        <button
          type="button"
          className={`pdf-template-designer__seg-btn${
            isDesignPreview ? "" : " is-active"
          }`}
          aria-pressed={!isDesignPreview}
          data-pdf-canvas-mode="design"
          title="Place and edit the fields on the PDF"
          onClick={() => setDesignPreview(false)}
        >
          Design
        </button>
        <button
          type="button"
          className={`pdf-template-designer__seg-btn${
            isDesignPreview ? " is-active" : ""
          }`}
          aria-pressed={isDesignPreview}
          data-pdf-canvas-mode="preview"
          title="Fill in the form as staff or a client would. Nothing is saved."
          onClick={() => setDesignPreview(true)}
        >
          Preview
        </button>
      </div>
    ) : null;
  const designPreviewControls = isDesignPreview ? (
    <Fragment>
      <div
        className="pdf-template-designer__seg"
        role="group"
        aria-label="Preview width"
      >
        <button
          type="button"
          className={`pdf-template-designer__seg-btn${
            designPreviewPhone ? "" : " is-active"
          }`}
          aria-pressed={!designPreviewPhone}
          data-pdf-preview-width="desktop"
          onClick={() => setDesignPreviewPhone(false)}
        >
          Desktop
        </button>
        <button
          type="button"
          className={`pdf-template-designer__seg-btn${
            designPreviewPhone ? " is-active" : ""
          }`}
          aria-pressed={designPreviewPhone}
          data-pdf-preview-width="phone"
          onClick={() => setDesignPreviewPhone(true)}
        >
          Phone width
        </button>
      </div>
      <button
        type="button"
        className="pdf-template-designer__button"
        data-pdf-preview-reset=""
        onClick={() => setDesignPreviewReset((count) => count + 1)}
      >
        Start again
      </button>
      <span
        className="pdf-template-designer__preview-note"
        data-pdf-preview-note=""
        title="Client data comes from the token list's examples. Nothing you type or sign in Preview is saved."
      >
        Sample data, not saved
      </span>
    </Fragment>
  ) : null;

  if (isViewerMode || isReadOnlyMode) {
    const useScrollableDocumentLayout = isViewerMode || isReadOnlyMode;
    return (
      <div
        className={`${className}${
          isDesignPreview ? " pdf-template-designer--design-preview" : ""
        }${
          isDesignPreview && designPreviewPhone
            ? " pdf-template-designer--preview-phone"
            : ""
        }`}
        style={props.style}
        tabIndex={props.tabIndex}
      >
        <div
          className={`pdf-template-designer__canvas${
            useScrollableDocumentLayout
              ? " pdf-template-designer__canvas--viewer"
              : ""
          }`}
          ref={setScrollHost}
          onScroll={isContinuousLayout ? handleContinuousScroll : undefined}
        >
          <div
            className={`pdf-template-designer__toolbar${
              useScrollableDocumentLayout
                ? " pdf-template-designer__toolbar--sticky"
                : ""
            }`}
          >
            <div className="pdf-template-designer__toolbar-group">
              {designPreviewSegment}
              {designPreviewControls}
              {isContinuousLayout && pdfDoc ? (
                <div className="pdf-template-designer__status">
                  Page {visiblePage} of {pageCount}
                </div>
              ) : (
                <Fragment>
              <button
                className="pdf-template-designer__button"
                onClick={() => setPageIndex(Math.max(0, pageIndex - 1))}
                type="button"
                title="Go to the previous page of the PDF"
                disabled={pageIndex === 0}
              >
                Prev
              </button>
              <div className="pdf-template-designer__status">
                Page {pageIndex + 1} / {pageCount}
              </div>
              <button
                className="pdf-template-designer__button"
                onClick={() =>
                  setPageIndex(Math.min(pageCount - 1, pageIndex + 1))
                }
                type="button"
                title="Go to the next page of the PDF"
                disabled={pageIndex >= pageCount - 1}
              >
                Next
              </button>
                </Fragment>
              )}
              <div className="pdf-template-designer__toolbar-jump">
                <input
                  className="pdf-template-designer__input"
                  type="number"
                  min={1}
                  max={pageCount}
                  title="Type a page number and press Enter to jump to it"
                  aria-label="Go to page"
                  value={pageJumpInput}
                  onChange={(event) => setPageJumpInput(event.target.value)}
                  onBlur={applyPageJump}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      applyPageJump();
                    }
                  }}
                />
              </div>
            </div>
            <div className="pdf-template-designer__toolbar-group">
              <select
                className="pdf-template-designer__select"
                value={zoom}
                title="Zoom the page in or out. Only changes what you see, not the template."
                aria-label="Zoom"
                onChange={(event) => setZoom(Number(event.target.value))}
              >
                <option value={0.75}>75%</option>
                <option value={1}>100%</option>
                <option value={1.25}>125%</option>
                <option value={1.5}>150%</option>
                <option value={2}>200%</option>
              </select>
              {isViewerMode && requiredFieldTotal > 0 ? (
                <button
                  className={`pdf-template-designer__button pdf-template-designer__required-chip${
                    hasMissingViewerRequiredFields ? " is-missing" : " is-complete"
                  }`}
                  type="button"
                  onClick={jumpToNextRequired}
                  disabled={!hasMissingViewerRequiredFields}
                  title={
                    hasMissingViewerRequiredFields
                      ? "Go to the next required field"
                      : "All required fields are filled"
                  }
                >
                  {hasMissingViewerRequiredFields
                    ? `${missingViewerRequiredFields.length} required left`
                    : "Required fields done"}
                </button>
              ) : null}
              {headerCheckboxControl}
              {showPrintButton ? (
                <button
                  className="pdf-template-designer__button"
                  onClick={handlePrintClick}
                  type="button"
                  title="Print all pages"
                  disabled={!pdfDoc}
                >
                  Print
                </button>
              ) : null}
              {toolbarActionButtons.map((button) => (
                <button
                  key={button.key}
                  className={button.className}
                  type="button"
                  title={button.tooltip || undefined}
                  tabIndex={button.tabIndex}
                  disabled={button.disabled}
                  onClick={button.onClick}
                >
                  {renderToolbarButtonIcon(button.icon)}
                  <span>{button.text}</span>
                </button>
              ))}
            </div>
          </div>
          {sigWebState === "loading" ? (
            <div className="pdf-template-designer__status">
              Loading SigWeb integration...
            </div>
          ) : null}
          {sigWebError ? (
            <div
              className={
                sigWebError === SIGWEB_NO_PAD_MESSAGE
                  ? "pdf-template-designer__notice"
                  : "pdf-template-designer__alert"
              }
              role="status"
            >
              {sigWebError}
            </div>
          ) : null}
          {isViewerMode && showViewerDataJsonBindingWarning ? (
            <div className="pdf-template-designer__alert">
              Viewer mode Data JSON is not bound. User edits and signatures will
              not persist.
            </div>
          ) : null}
          {isViewerMode && dataJsonError ? (
            <div className="pdf-template-designer__alert">
              Data JSON is invalid. {dataJsonError}
            </div>
          ) : null}
          {isViewerMode && viewerValidationMessage ? (
            <div className="pdf-template-designer__alert">
              {viewerValidationMessage}
            </div>
          ) : null}
          {isViewerMode && viewerSignatureMessage ? (
            <div className="pdf-template-designer__alert">
              {viewerSignatureMessage}
            </div>
          ) : null}

          {turnLine && turnPhase === "draw" ? (
            <div className={`pdf-template-designer__turn-drawwrap${turnDirect ? " is-over" : ""}`}>
            <div className="pdf-template-designer__turn-draw" role={turnDirect ? "dialog" : undefined} aria-modal={turnDirect ? true : undefined}>
              <div className="pdf-template-designer__turn-title">
                {turnWhole
                  ? `Sign here${turnLine.name ? `, ${turnLine.name}` : ""}`
                  : turnInitialsAlone
                  ? `Draw your initials${turnLine.name ? `, ${turnLine.name}` : ""}`
                  : turnDirect
                  ? `Draw your signature${turnLine.name ? `, ${turnLine.name}` : ""}`
                  : `Draw your signature once${turnLine.name ? `, ${turnLine.name}` : ""}`}
              </div>
              {turnWhole ? (
                <div className="pdf-template-designer__turn-text">
                  {turnLine.statement || "Your signature goes at the end of this document."}
                </div>
              ) : turnNoSignature ? (
                <div className="pdf-template-designer__turn-text">
                  {turnDirect
                    ? turnPendingTap !== null && turnPendingTap >= 0
                      ? "You draw your initials once. The box you tapped is filled with them. After that, a tap fills a box."
                      : "You draw your initials once. A tap fills a box with them."
                    : "You will tap each place on the document to add your initials. Nothing is initialed until you tap it."}
                </div>
              ) : turnInitialsOnly ? (
                <div className="pdf-template-designer__turn-text">
                  Your signature is kept. You draw your initials once. The box you tapped is filled with them. After
                  that, a tap fills a box.
                </div>
              ) : turnDirect ? (
                <div className="pdf-template-designer__turn-text">
                  {turnNeedsInitials ? "You draw your signature and your initials once." : "You draw your signature once."}{" "}
                  {turnPendingTap !== null && turnPendingTap >= 0
                    ? "The box you tapped is filled with it. After that, a tap fills a box."
                    : "A tap fills a box with it."}
                </div>
              ) : (
                <div className="pdf-template-designer__turn-text">
                  You will tap each place on the document to add{" "}
                  {turnNeedsInitials ? "your initials or your signature" : "your signature"}. Nothing is signed until
                  you tap it.
                </div>
              )}
              {turnKeepInk ? (
                <div className="pdf-template-designer__turn-kept">
                  <div className="pdf-template-designer__turn-pad-head">
                    <span className="pdf-template-designer__turn-lab">Your signature</span>
                    <span className="pdf-template-designer__turn-pad-actions">
                      <button
                        type="button"
                        className="pdf-template-designer__turn-link"
                        onClick={() => {
                          setTurnRedraw(true);
                          setTurnSignature("");
                          setTurnTypedName("");
                        }}
                      >
                        Draw a new signature
                      </button>
                    </span>
                  </div>
                  <div className="pdf-template-designer__turn-kept-ink">
                    <img src={turnSignatureInk} alt="Your signature" draggable={false} />
                  </div>
                </div>
              ) : (
              <div className="pdf-template-designer__turn-pads">
                {turnInitialsAlone ? null : (
                <div className="pdf-template-designer__turn-pad" style={{ width: turnPadWidth }}>
                  <div className="pdf-template-designer__turn-pad-head">
                    <span className="pdf-template-designer__turn-lab">Your signature</span>
                    <span className="pdf-template-designer__turn-pad-actions">
                      <button
                        type="button"
                        className="pdf-template-designer__turn-link"
                        onClick={() => {
                          setTurnUseTyped((current) => !current);
                          setTurnSignature("");
                          setTurnTypedName("");
                          if (turnNeedsInitials) {
                            setTurnInitials("");
                          }
                        }}
                      >
                        {turnUseTyped ? "Draw instead" : "Type my name instead"}
                      </button>
                      {turnPadOffered && !turnUseTyped ? (
                        <button
                          type="button"
                          className="pdf-template-designer__turn-link"
                          onClick={() => (turnPadTarget === "signature" ? void takeFromTurnPad() : armTurnPad("signature"))}
                        >
                          {turnPadTarget === "signature" ? "Take from pad" : "Use signature pad"}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="pdf-template-designer__turn-link"
                        onClick={() => {
                          setTurnSignature("");
                          setTurnTypedName("");
                        }}
                      >
                        Clear
                      </button>
                    </span>
                  </div>
                  {turnUseTyped ? (
                    <input
                      className="pdf-template-designer__input pdf-template-designer__turn-typed"
                      type="text"
                      placeholder="Type your full name"
                      aria-label="Type your full name"
                      value={turnTypedName}
                      onChange={(event) => {
                        const name = event.target.value;
                        setTurnTypedName(name);
                        setTurnSignature(renderTypedSignatureDataUrl(name, turnPadWidth, turnPadHeight));
                        if (turnNeedsInitials) {
                          setTurnInitials(renderTypedSignatureDataUrl(initialsOfName(name), turnInitialsWidth, turnPadHeight));
                        }
                      }}
                    />
                  ) : null}
                  <div className="pdf-template-designer__turn-canvas" style={{ height: turnPadHeight }}>
                    <InlineSignatureCanvas
                      width={turnPadWidth - 4}
                      height={turnPadHeight - 4}
                      value={turnSignature}
                      onChange={setTurnSignature}
                      placeholderText={turnUseTyped ? "" : "Sign here with your finger"}
                    />
                  </div>
                </div>
                )}
                {turnNeedsInitials ? (
                  <div className="pdf-template-designer__turn-pad" style={{ width: turnInitialsWidth }}>
                    <div className="pdf-template-designer__turn-pad-head">
                      <span className="pdf-template-designer__turn-lab">Your initials</span>
                      <span className="pdf-template-designer__turn-pad-actions">
                        {turnPadOffered && !turnUseTyped ? (
                          <button
                            type="button"
                            className="pdf-template-designer__turn-link"
                            onClick={() => (turnPadTarget === "initials" ? void takeFromTurnPad() : armTurnPad("initials"))}
                          >
                            {turnPadTarget === "initials" ? "Take from pad" : "Use pad"}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="pdf-template-designer__turn-link"
                          onClick={() => setTurnInitials("")}
                        >
                          Clear
                        </button>
                      </span>
                    </div>
                    <div className="pdf-template-designer__turn-canvas" style={{ height: turnPadHeight }}>
                      <InlineSignatureCanvas
                        width={turnInitialsWidth - 4}
                        height={turnPadHeight - 4}
                        value={turnInitials}
                        onChange={setTurnInitials}
                        placeholderText="Your initials"
                      />
                    </div>
                  </div>
                ) : null}
              </div>
              )}
              {turnMessage ? <div className="pdf-template-designer__alert">{turnMessage}</div> : null}
              {turnPadNote ? <div className="pdf-template-designer__turn-padnote">{turnPadNote}</div> : null}
              <div className="pdf-template-designer__turn-foot">
                <span className="pdf-template-designer__turn-text">
                  {[
                    turnStops.filter((stop) => stop.kind === "fill").length
                      ? `${turnStops.filter((stop) => stop.kind === "fill").length} to fill in`
                      : "",
                    turnStops.filter((stop) => stop.kind === "initials").length
                      ? `${turnStops.filter((stop) => stop.kind === "initials").length} to initial`
                      : "",
                    turnNoSignature
                      ? ""
                      : `${Math.max(1, turnStops.filter((stop) => stop.kind === "signature").length)} to sign`
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
                <button
                  type="button"
                  className="pdf-template-designer__turn-btn"
                  onClick={() => {
                    if (turnDirect) {
                      setTurnMessage(null);
                      setTurnPendingTap(null);
                      if (turnPadBackup.current) {
                        setTurnSignature(turnPadBackup.current.signature);
                        setTurnInitials(turnPadBackup.current.initials);
                        setTurnTypedName(turnPadBackup.current.typedName);
                        turnPadBackup.current = null;
                      }
                      setTurnPhase("walk");
                    } else {
                      setTurnTriggered(false);
                    }
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className="pdf-template-designer__turn-btn pdf-template-designer__turn-btn--primary"
                  disabled={turnNoSignature ? !turnInitials : !turnSignature || (turnNeedsInitials && !turnInitials)}
                  onClick={startTurnWalk}
                >
                  {turnWhole ? "Sign" : turnInitialsAlone && turnDirect ? "Use these initials" : turnDirect ? "Use this signature" : "Start"}
                </button>
              </div>
            </div>
            </div>
          ) : null}
          <div
            className={`pdf-template-designer__viewer${
              useScrollableDocumentLayout
                ? " pdf-template-designer__viewer--scrolling"
                : ""
            }${turnLine && turnPhase === "draw" && !turnDirect ? " is-turn-hidden" : ""}`}
            ref={viewerRef}
          >
            {!basePdfId ? (
              <div className="pdf-template-designer__status">
                No base PDF linked.
              </div>
            ) : null}
            {loadingPdf ? (
              <div className="pdf-template-designer__status">
                Loading document...
              </div>
            ) : null}
            {renderError ? (
              <div className="pdf-template-designer__alert">{renderError}</div>
            ) : null}
            {hasRenderableDocument && isContinuousLayout && pdfDoc ? (
              <div className="pdf-template-designer__pages">
                {Array.from({ length: pageCount }, (_, idx) => {
                  const size = pageSizes[idx] || pageSize;
                  return (
                    <div
                      key={`page_${idx}`}
                      className="pdf-template-designer__page"
                      data-pdf-page={idx + 1}
                      style={{
                        width: size.width * renderScale,
                        height: size.height * renderScale
                      }}
                    >
                      <ContinuousPageCanvas
                        pdfDoc={pdfDoc}
                        pageNumber={idx + 1}
                        scale={renderScale}
                        scrollRoot={scrollHost}
                      />
                      {!isReadOnlyMode ? (
                        <div className="pdf-template-designer__overlay pdf-template-designer__overlay--viewer">
                          {renderViewerOverlayContent(
                            fields.filter((field) => field.page === idx),
                            idx
                          )}
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : null}
            {hasRenderableDocument && !(isContinuousLayout && pdfDoc) ? (
              <div
                className="pdf-template-designer__page"
                style={{ width: renderWidth, height: renderHeight }}
              >
                {pdfDoc ? (
                  <canvas
                    className="pdf-template-designer__canvas-surface"
                    ref={canvasRef}
                  />
                ) : imageBackgroundUrl ? (
                  <img
                    className="pdf-template-designer__image-surface"
                    src={imageBackgroundUrl}
                    alt="Base document"
                    style={{ width: renderWidth, height: renderHeight }}
                    draggable={false}
                  />
                ) : null}
                {!isReadOnlyMode ? (
                  <div className="pdf-template-designer__overlay pdf-template-designer__overlay--viewer">
                    {renderViewerOverlayContent(fieldsOnPage, pageIndex)}
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
          {turnLine && turnWalking && turnWhole ? (
            <div className="pdf-template-designer__turn-bar pdf-template-designer__turn-bar--direct" role="group" aria-label="Signing">
              <div className="pdf-template-designer__turn-bar-info">
                <b>{turnLine.title}</b>
                <span className={`pdf-template-designer__turn-hint${turnMessage ? " is-warning" : ""}`}>
                  {turnPhase === "sending" ? "Saving your signature…" : turnMessage || "Read the document, then tap Sign."}
                </span>
              </div>
              <div className="pdf-template-designer__turn-bar-btns">
                <button
                  type="button"
                  className="pdf-template-designer__turn-btn pdf-template-designer__turn-btn--primary"
                  disabled={turnPhase === "sending"}
                  onClick={() => {
                    setTurnMessage(null);
                    setTurnRedraw(false);
                    setTurnPhase("draw");
                  }}
                >
                  Sign
                </button>
              </div>
            </div>
          ) : null}
          {turnLine && turnWalking && !turnWhole && (turnStops.length > 0 || !turnDirect) ? (
            <div
              className={`pdf-template-designer__turn-bar${turnDirect ? " pdf-template-designer__turn-bar--direct" : ""}`}
              role="group"
              aria-label="Signing steps"
            >
              <div className="pdf-template-designer__turn-bar-info">
                {!turnDirect || turnStops.length > 1 ? (
                  <b>
                    {Math.min(turnIndex + 1, turnStops.length)} of {turnStops.length}
                  </b>
                ) : null}
                {!turnDirect || turnStops.length > 1 ? (
                  <span className="pdf-template-designer__turn-meter">
                    <i
                      style={{
                        width: `${turnStops.length ? Math.round(((turnIndex + 1) / turnStops.length) * 100) : 100}%`
                      }}
                    />
                  </span>
                ) : null}
                <span className={`pdf-template-designer__turn-hint${turnMessage ? " is-warning" : ""}`}>
                  {turnPhase === "sending"
                    ? turnNoSignature
                      ? "Saving your initials…"
                      : "Saving your signature…"
                    : turnMessage || turnHint}
                </span>
              </div>
              <div className="pdf-template-designer__turn-bar-btns">
                {turnDirect ? (
                  turnIndex === 0 ? (
                    (turnNoSignature ? turnInitialsInk : turnSignatureInk) ? (
                      <button
                        type="button"
                        className="pdf-template-designer__turn-btn pdf-template-designer__turn-btn--quiet"
                        disabled={turnPhase === "sending"}
                        onClick={() => {
                          setTurnMessage(null);
                          // a new drawing starts on empty pads (the old drawing stayed on the pad before)
                          turnPadBackup.current = { signature: turnSignature, initials: turnInitials, typedName: turnTypedName };
                          setTurnSignature("");
                          setTurnInitials("");
                          setTurnTypedName("");
                          setTurnPendingTap(-1);
                          setTurnPhase("draw");
                        }}
                      >
                        {turnNoSignature ? "Draw new initials" : "Draw a new signature"}
                      </button>
                    ) : null
                  ) : (
                    <button
                      type="button"
                      className="pdf-template-designer__turn-btn"
                      disabled={turnPhase === "sending"}
                      onClick={() => goToTurnStop(turnIndex - 1)}
                    >
                      Back
                    </button>
                  )
                ) : (
                  <button
                    type="button"
                    className="pdf-template-designer__turn-btn"
                    disabled={turnPhase === "sending"}
                    onClick={() => (turnIndex === 0 ? setTurnPhase("draw") : goToTurnStop(turnIndex - 1))}
                  >
                    Back
                  </button>
                )}
                {turnNeedsAct && turnStop && !turnStop.required ? (
                  <button
                    type="button"
                    className="pdf-template-designer__turn-btn"
                    disabled={turnPhase === "sending"}
                    onClick={forwardTurn}
                  >
                    {!turnDirect && turnIsLast ? "Finish" : "Skip"}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="pdf-template-designer__turn-btn pdf-template-designer__turn-btn--primary"
                  disabled={turnPhase === "sending"}
                  onClick={() => (turnNeedsAct ? actOnTurnStop() : forwardTurn())}
                >
                  {turnNeedsAct
                    ? turnStop && turnStop.kind === "initials"
                      ? "Add initials"
                      : "Sign"
                    : !turnDirect && turnIsLast
                    ? "Finish"
                    : "Next"}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div className={className} style={props.style} tabIndex={props.tabIndex}>
      {jsonError ? (
        <div className="pdf-template-designer__alert">
          Template JSON is invalid. {jsonError}
        </div>
      ) : null}
      <div
        className={`pdf-template-designer__layout${
          hasRightPanelSections
            ? ""
            : " pdf-template-designer__layout--no-properties"
        }${
          hasSidebarSections ? "" : " pdf-template-designer__layout--no-sidebar"
        }`}
      >
        {hasSidebarSections ? (
          <aside className="pdf-template-designer__sidebar">
            {showPaletteSection ? (
              <div>
                <div className="pdf-template-designer__palette">
                  <input
                    type="search"
                    className="pdf-template-designer__input pdf-template-designer__palette-search"
                    placeholder="Find a tool…"
                    aria-label="Find a tool"
                    value={paletteSearch}
                    onChange={(event) => setPaletteSearch(event.target.value)}
                  />
                  {allSignTools.length > 0 || allFillTools.length > 0 ? (
                    <Fragment>
                      <div className="pdf-template-designer__palette-head">Placing for</div>
                      <div className={`pdf-template-designer__placing-for ${placingKindClass}`}>
                        <span className="pdf-template-designer__signer-dot" />
                        <select
                          className="pdf-template-designer__select"
                          value={placingFor}
                          aria-label="Placing for"
                          title="Who the next thing you place belongs to"
                          onChange={(event) => setPlacingForChoice(event.target.value)}
                        >
                          {formSigners.map((signer) => (
                            <option key={signer.key} value={signer.key}>
                              {signer.title}
                            </option>
                          ))}
                          <option value="">{ANYONE_LABEL}</option>
                        </select>
                      </div>
                      <div className="pdf-template-designer__placing-count">
                        {placingFor
                          ? describeSignerPlaces(placingFor, fields) ||
                            "Nothing on the template yet. Prints on the Signatures page."
                          : freeSignatureIds.length > 0
                          ? `${freeSignatureIds.length} signature ${
                              freeSignatureIds.length === 1 ? "box" : "boxes"
                            }, signed while drafting`
                          : "Signed while drafting. No rights, no order."}
                      </div>
                    </Fragment>
                  ) : null}
                  {paletteFillTools.length > 0 ? (
                    <div className="pdf-template-designer__palette-head">Fills in</div>
                  ) : null}
                  {paletteFillTools.map((item) => renderPaletteTool(item))}
                  {paletteSignTools.length > 0 ? (
                    <div className="pdf-template-designer__palette-head">Signs</div>
                  ) : null}
                  {paletteSignTools.map((item) =>
                    renderPaletteTool(
                      item,
                      !placingFor && item.place !== "signature"
                        ? "Choose a signer under Placing for first. Anyone, not tracked has only signature boxes."
                        : undefined
                    )
                  )}
                  {paletteContentTools.length > 0 ? (
                    <div className="pdf-template-designer__palette-head">Template content</div>
                  ) : null}
                  {paletteContentTools.map((item) => renderPaletteTool(item))}
                  {visibleToolRailItems.length === 0 ? (
                    <div className="pdf-template-designer__status">
                      No palette tools are enabled in widget settings.
                    </div>
                  ) : null}
                  {paletteQuery && !paletteHasMatches ? (
                    <div className="pdf-template-designer__status pdf-template-designer__palette-nomatch">
                      No tools match your search.
                    </div>
                  ) : null}
                  {showClientDataGroup ? (
                    <div className="pdf-template-designer__token-palette">
                      <div className="pdf-template-designer__token-palette-head">
                        Client data
                      </div>
                      {paletteTokenTools.map((item) => {
                        const entry = tokenCatalog.find(
                          (candidate) =>
                            `${TOKEN_TOOL_ID_PREFIX}${candidate.key}` === item.id
                        );
                        return (
                          <button
                            key={`palette_${item.id}`}
                            className={`pdf-template-designer__button pdf-template-designer__palette-tool pdf-template-designer__palette-tool--token${
                              placementToolId === item.id ? " is-active" : ""
                            }`}
                            title={item.tooltip}
                            aria-label={item.tooltip}
                            data-tooltip={item.tooltip}
                            onClick={() => handlePlacementSelect(item.id)}
                            onDoubleClick={() => addToolFieldCentered(item)}
                            draggable
                            onDragStart={(event) =>
                              handlePaletteDragStart(event, item.id)
                            }
                            type="button"
                          >
                            <span className="pdf-template-designer__palette-tool-icon pdf-template-designer__palette-tool-icon--token">
                              {tokenGlyph(entry?.kind || "client")}
                            </span>
                            <span className="pdf-template-designer__palette-tool-text">
                              {item.label}
                            </span>
                          </button>
                        );
                      })}
                      {paletteClientDataText ? renderPaletteTool(paletteClientDataText) : null}
                      <div className="pdf-template-designer__token-palette-more">
                        <button
                          type="button"
                          className="pdf-template-designer__button pdf-template-designer__palette-tool pdf-template-designer__palette-tool--more"
                          onClick={(event) =>
                            tokenPicker?.mode === "add"
                              ? closeTokenPicker()
                              : openTokenPicker("add", event.currentTarget)
                          }
                        >
                          <span className="pdf-template-designer__palette-tool-text">
                            More client data…
                          </span>
                        </button>
                        {tokenPicker?.mode === "add" ? renderTokenPicker() : null}
                      </div>
                    </div>
                  ) : null}
                  {paletteQuestionTools.length > 0 ? (
                    <div className="pdf-template-designer__question-palette" data-tool-group="client-questions">
                      <div className="pdf-template-designer__token-palette-head pdf-template-designer__question-palette-head">
                        Client questions
                      </div>
                      {!paletteQuery && questionMoreOpen ? (
                        <input
                          className="pdf-template-designer__input pdf-template-designer__question-search"
                          type="search"
                          placeholder="Find a client question…"
                          aria-label="Find a client question"
                          value={questionMoreSearch}
                          autoFocus
                          onChange={(event) => setQuestionMoreSearch(event.target.value)}
                        />
                      ) : null}
                      {shownQuestionTools.map((item) =>
                        renderPaletteTool(
                          item,
                          placedQuestions.has(item.clientQuestion || "")
                            ? "Already on this template"
                            : clientQuestionCatalog.find((entry) => entry.name === item.clientQuestion)?.dataType ===
                              "multipleselect"
                            ? "A pick-several question cannot be placed on a PDF template. Use a Form Studio template for it."
                            : undefined
                        )
                      )}
                      {!paletteQuery && questionMoreOpen && shownQuestionTools.length === 0 ? (
                        <div className="pdf-template-designer__status">No client question matches your search.</div>
                      ) : null}
                      {!paletteQuery && paletteQuestionTools.length > QUESTION_TOOLS_SHOWN ? (
                        <button
                          type="button"
                          className="pdf-template-designer__button pdf-template-designer__palette-tool pdf-template-designer__palette-tool--more"
                          aria-expanded={questionMoreOpen}
                          onClick={() => {
                            setQuestionMoreOpen((open) => !open);
                            setQuestionMoreSearch("");
                          }}
                        >
                          <span className="pdf-template-designer__palette-tool-text">
                            {questionMoreOpen ? "Show fewer client questions" : "More client questions…"}
                          </span>
                        </button>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {showPagesSection ? (
              <div className="pdf-template-designer__sidebar-pages">
                <div className="pdf-template-designer__section-title">
                  Pages
                </div>
                <div className="pdf-template-designer__thumb-list">
                  {Array.from({ length: pageCount }, (_, idx) => (
                    <button
                      key={`thumb_${idx}`}
                      type="button"
                      className={`pdf-template-designer__thumb${
                        idx === pageIndex ? " is-selected" : ""
                      }`}
                      onClick={() => setPageIndex(idx)}
                    >
                      <div className="pdf-template-designer__thumb-canvas">
                        {pageThumbs[idx] ? (
                          <img src={pageThumbs[idx]} alt={`Page ${idx + 1}`} />
                        ) : (
                          <span className="pdf-template-designer__thumb-placeholder">
                            {isBuildingThumbs ? "..." : idx + 1}
                          </span>
                        )}
                      </div>
                      <span>Page {idx + 1}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>
        ) : null}

        <section className="pdf-template-designer__canvas">
          <div className="pdf-template-designer__toolbar pdf-template-designer__toolbar--strip">
            {designPreviewSegment ? (
              <div className="pdf-template-designer__action-group pdf-template-designer__mode-group">
                {designPreviewSegment}
              </div>
            ) : null}
            <div className="pdf-template-designer__action-group">
              <span className="pdf-template-designer__action-label">
                Template
              </span>
              <input
                ref={importTemplateInputRef}
                type="file"
                accept="application/json,.json"
                style={{ display: "none" }}
                onChange={handleImportTemplateFileChange}
              />
              <input
                ref={replacePdfInputRef}
                type="file"
                accept="application/pdf,.pdf"
                style={{ display: "none" }}
                onChange={handleReplacePdfFileChange}
              />
              {showReplacePdfButton && !isViewerMode && !isReadOnlyMode ? (
                <button
                  className="pdf-template-designer__button"
                  onClick={handleReplacePdfClick}
                  type="button"
                  title="Swap the PDF behind this template for a new file. Your fields stay where they are."
                  disabled={!basePdfId}
                >
                  Replace PDF
                </button>
              ) : null}
              {!isViewerMode && !isReadOnlyMode ? (
                <div className="pdf-template-designer__more">
                  <button
                    className={`pdf-template-designer__button${
                      moreMenuOpen ? " is-active" : ""
                    }`}
                    type="button"
                    title="Export, import or clear this template"
                    aria-haspopup="menu"
                    aria-expanded={moreMenuOpen}
                    onClick={() => {
                      setResetArmed(false);
                      setMoreMenuOpen((open) => !open);
                    }}
                  >
                    More ▾
                  </button>
                  {moreMenuOpen ? (
                    <div className="pdf-template-designer__more-menu" role="menu">
                      <button
                        className="pdf-template-designer__more-item"
                        type="button"
                        role="menuitem"
                        title="Download this template's field layout as a JSON file, for backup or to copy it to another template"
                        onClick={() => {
                          setMoreMenuOpen(false);
                          handleExportTemplateClick();
                        }}
                      >
                        <span>Export layout</span>
                        <span className="pdf-template-designer__more-hint">
                          Download the fields as a JSON file
                        </span>
                      </button>
                      {showImportTemplateButton ? (
                        <button
                          className="pdf-template-designer__more-item"
                          type="button"
                          role="menuitem"
                          title="Replace the fields on this template with a layout JSON file exported earlier. The PDF itself is not changed."
                          onClick={() => {
                            setMoreMenuOpen(false);
                            handleImportTemplateClick();
                          }}
                        >
                          <span>Import layout…</span>
                          <span className="pdf-template-designer__more-hint">
                            Load fields from an exported JSON file
                          </span>
                        </button>
                      ) : null}
                      {resetArmed ? (
                        <div className="pdf-template-designer__more-confirm">
                          <span>Remove all {fields.length} fields from this template?</span>
                          <div>
                            <button
                              className="pdf-template-designer__button pdf-template-designer__button--danger"
                              type="button"
                              onClick={() => {
                                setResetArmed(false);
                                setMoreMenuOpen(false);
                                clearFields();
                              }}
                            >
                              Clear fields
                            </button>
                            <button
                              className="pdf-template-designer__button"
                              type="button"
                              onClick={() => setResetArmed(false)}
                            >
                              Keep them
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          className="pdf-template-designer__more-item pdf-template-designer__more-item--danger"
                          type="button"
                          role="menuitem"
                          title="Remove every field from this template. You can Undo afterwards, and nothing is saved until you click Save."
                          disabled={fields.length === 0}
                          onClick={() => setResetArmed(true)}
                        >
                          <span>Clear all fields…</span>
                          <span className="pdf-template-designer__more-hint">
                            Start the layout over (undoable)
                          </span>
                        </button>
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {showPrintButton ? (
                <button
                  className="pdf-template-designer__button"
                  onClick={handlePrintClick}
                  type="button"
                  title="Print all pages"
                  disabled={!pdfDoc}
                >
                  Print
                </button>
              ) : null}
              {toolbarActionButtons.map((button) => (
                <button
                  key={button.key}
                  className={button.className}
                  type="button"
                  title={button.tooltip || undefined}
                  tabIndex={button.tabIndex}
                  disabled={button.disabled}
                  onClick={button.onClick}
                >
                  {renderToolbarButtonIcon(button.icon)}
                  <span>{button.text}</span>
                </button>
              ))}
            </div>
            {headerCheckboxControl ? (
              <div className="pdf-template-designer__action-group">
                <span className="pdf-template-designer__action-label">
                  Header
                </span>
                {headerCheckboxControl}
              </div>
            ) : null}

            <div className="pdf-template-designer__action-group">
              <span className="pdf-template-designer__action-label">View</span>
              <button
                className="pdf-template-designer__button"
                onClick={() => setPageIndex(Math.max(0, pageIndex - 1))}
                type="button"
                title="Go to the previous page of the PDF"
                disabled={pageIndex === 0}
              >
                Prev
              </button>
              <div className="pdf-template-designer__status">
                Page {pageIndex + 1} / {pageCount}
              </div>
              <button
                className="pdf-template-designer__button"
                onClick={() =>
                  setPageIndex(Math.min(pageCount - 1, pageIndex + 1))
                }
                type="button"
                title="Go to the next page of the PDF"
                disabled={pageIndex >= pageCount - 1}
              >
                Next
              </button>
              <div className="pdf-template-designer__toolbar-jump">
                <input
                  className="pdf-template-designer__input"
                  type="number"
                  min={1}
                  max={pageCount}
                  title="Type a page number and press Enter to jump to it"
                  aria-label="Go to page"
                  value={pageJumpInput}
                  onChange={(event) => setPageJumpInput(event.target.value)}
                  onBlur={applyPageJump}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      applyPageJump();
                    }
                  }}
                />
              </div>
              <select
                className="pdf-template-designer__select"
                value={zoom}
                title="Zoom the page in or out. Only changes what you see, not the template."
                aria-label="Zoom"
                onChange={(event) => setZoom(Number(event.target.value))}
              >
                <option value={0.75}>75%</option>
                <option value={1}>100%</option>
                <option value={1.25}>125%</option>
                <option value={1.5}>150%</option>
              </select>
            </div>

            <div className="pdf-template-designer__action-group">
              <span className="pdf-template-designer__action-label">Edit</span>
              <button
                className="pdf-template-designer__button"
                type="button"
                title="Undo the last change (Ctrl+Z)"
                onClick={undo}
                disabled={undoDisabled}
              >
                Undo
              </button>
              <button
                className="pdf-template-designer__button"
                type="button"
                title="Redo the change you just undid (Ctrl+Shift+Z)"
                onClick={redo}
                disabled={redoDisabled}
              >
                Redo
              </button>
              <label
                className="pdf-template-designer__toggle"
                title="Snap fields to a grid and to the edges of nearby fields while you drag"
              >
                <input
                  type="checkbox"
                  checked={snapEnabled}
                  onChange={(event) => setSnapEnabled(event.target.checked)}
                />
                Snap
              </label>
            </div>
          </div>
          {/* 0.10.1: the placing row below says what is being placed and for whom (it follows Placing for); a second,
              generic "Placing ..." line here said it again, sometimes for the wrong signer. */}
          {!selectedPlacementTool && showShortcutHints ? (
            <div className="pdf-template-designer__status">
              Shortcuts: <code>Cmd/Ctrl+Z</code> undo,{" "}
              <code>Cmd/Ctrl+Shift+Z</code> redo, <code>Cmd/Ctrl+D</code>{" "}
              duplicate, <code>Del</code> delete, arrows nudge.
            </div>
          ) : null}

          <div className="pdf-template-designer__placing-row">
            <div className="pdf-template-designer__placing-status">
              {selectedPlacementTool ? (
                <Fragment>
                  Placing{" "}
                  <b className={`pdf-template-designer__signer-text ${placingKindClass}`}>
                    {selectedPlacementTool.place || TOOL_GROUP_FILLS.includes(selectedPlacementTool.id)
                      ? `${signerTitle(placingFor)} ${selectedPlacementTool.label.toLowerCase()}`
                      : selectedPlacementTool.label}
                  </b>
                  . Click the page to place it. Esc stops placing.
                </Fragment>
              ) : (
                "Pick a tool, then click the page. Hold Shift and click to select several places."
              )}
              {allSelectedIds.length <= 1 && freeSignatureIds.length > 0 && formSigners.length > 0 ? (
                <span className="pdf-template-designer__placing-note">
                  {freeSignatureIds.length} signature {freeSignatureIds.length === 1 ? "box is" : "boxes are"} not
                  tracked.{" "}
                  <button
                    className="pdf-template-designer__button pdf-template-designer__button--compact"
                    type="button"
                    title="Select every untracked signature box on all pages, then move them to a signer"
                    onClick={() => {
                      setSelectedFieldId(freeSignatureIds[0]);
                      setExtraSelectedIds(freeSignatureIds.slice(1));
                    }}
                  >
                    Select {freeSignatureIds.length === 1 ? "it" : "all of them"}
                  </button>
                </span>
              ) : null}
            </div>
            {/* 0.10.4: Check form closes the hint line on the right, so the toolbar above stays one line. */}
            <button
              className="pdf-template-designer__button pdf-template-designer__button--compact pdf-template-designer__check-form"
              type="button"
              title="Look for things to fix before publishing"
              onClick={runCheckForm}
            >
              Check template
            </button>
          </div>
          {allSelectedIds.length > 1 ? (
            <div className="pdf-template-designer__select-bar">
              <span>
                <b>{allSelectedIds.length}</b> selected
              </span>
              <span>Move to</span>
              <select
                className="pdf-template-designer__select"
                value="__none__"
                aria-label="Move the selected places to a signer"
                onChange={(event) => {
                  if (event.target.value !== "__none__") {
                    assignFieldsToSigner(allSelectedIds, event.target.value);
                  }
                }}
              >
                <option value="__none__">Choose a signer…</option>
                {formSigners.map((signer) => (
                  <option key={signer.key} value={signer.key}>
                    {signer.title}
                  </option>
                ))}
                <option value="">{ANYONE_LABEL}</option>
              </select>
              <button
                className="pdf-template-designer__button pdf-template-designer__button--compact"
                type="button"
                onClick={() => setExtraSelectedIds([])}
              >
                Clear
              </button>
            </div>
          ) : null}
          {checkIssues ? (
            <div
              className={`pdf-template-designer__check${
                checkIssues.length === 0 ? " pdf-template-designer__check--ok" : ""
              }`}
              role="status"
            >
              <div className="pdf-template-designer__check-head">
                <b>
                  {checkIssues.length === 0
                    ? "Nothing to fix. The template is ready to publish."
                    : `${checkIssues.length} ${checkIssues.length === 1 ? "thing" : "things"} to look at`}
                </b>
                <button
                  className="pdf-template-designer__button pdf-template-designer__button--compact"
                  type="button"
                  onClick={() => setCheckIssues(null)}
                >
                  Close
                </button>
              </div>
              {checkIssues.map((issue, index) => (
                <div key={`issue_${index}`} className="pdf-template-designer__check-item">
                  <span>{issue.text}</span>
                  {issue.fieldId ? (
                    <button
                      className="pdf-template-designer__button pdf-template-designer__button--compact"
                      type="button"
                      onClick={() => {
                        const target = fieldsRef.current.find((field) => field.id === issue.fieldId);
                        if (target) {
                          setPageIndex(target.page);
                          setSelectedFieldId(target.id);
                          setExtraSelectedIds([]);
                        }
                      }}
                    >
                      Show
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}
          <div
            className="pdf-template-designer__viewer pdf-template-designer__viewer--designer"
            ref={viewerRef}
            onDragOver={handleOverlayDragOver}
          >
            {!basePdfId ? (
              <div className="pdf-template-designer__status">
                No base PDF linked.
              </div>
            ) : null}
            {loadingPdf ? (
              <div className="pdf-template-designer__status">
                Loading PDF...
              </div>
            ) : null}
            {renderError ? (
              <div className="pdf-template-designer__alert">{renderError}</div>
            ) : null}
            {hasRenderableDocument ? (
              <div
                className="pdf-template-designer__page"
                style={{ width: renderWidth, height: renderHeight }}
              >
                {pdfDoc ? (
                  <canvas
                    className="pdf-template-designer__canvas-surface"
                    ref={canvasRef}
                  />
                ) : imageBackgroundUrl ? (
                  <img
                    className="pdf-template-designer__image-surface"
                    src={imageBackgroundUrl}
                    alt="Base document"
                    style={{ width: renderWidth, height: renderHeight }}
                    draggable={false}
                  />
                ) : null}
                <div
                  className={`pdf-template-designer__overlay${
                    snapEnabled ? " pdf-template-designer__overlay--grid" : ""
                  }${
                    selectedPlacementTool
                      ? " pdf-template-designer__overlay--placing"
                      : ""
                  }${
                    guides.length > 0
                      ? " pdf-template-designer__overlay--guides"
                      : ""
                  }`}
                  ref={overlayRef}
                  onPointerDown={handleOverlayPointerDown}
                  onDragOver={handleOverlayDragOver}
                  onDrop={handleOverlayDrop}
                  style={
                    snapEnabled
                      ? {
                          backgroundSize: `${SNAP_SIZE * renderScale}px ${
                            SNAP_SIZE * renderScale
                          }px`
                        }
                      : undefined
                  }
                >
                  {guides.map((guide, index) => (
                    <div
                      key={`${guide.axis}_${guide.value}_${index}`}
                      className={`pdf-template-designer__guide pdf-template-designer__guide--${guide.axis}`}
                      style={
                        guide.axis === "x"
                          ? { left: guide.value * renderScale }
                          : { top: guide.value * renderScale }
                      }
                    />
                  ))}
                  {fieldsOnPage.map((field) => (
                    <div
                      key={field.id}
                      className={`pdf-template-designer__field pdf-template-designer__field--${
                        field.type
                      }${
                        selectedFieldId === field.id || extraSelectedIds.includes(field.id) ? " is-selected" : ""
                      }${fieldSignerClass(field)}${
                        parsePlaceKey(field.key)?.part === "initials" ? " is-initials" : ""
                      }${shapeClass(field)}${
                        hasTokenCatalog &&
                        field.type === "multiVariableText" &&
                        contentHasTokens(field.variablesSampleData)
                          ? " is-token"
                          : ""
                      }`}
                      style={{
                        left: field.x * renderScale,
                        top: field.y * renderScale,
                        width: field.w * renderScale,
                        height: field.h * renderScale,
                        backgroundColor: fieldSignerClass(field) || fieldShapeOf(field)
                          ? undefined
                          : field.transparentBackground
                          ? "rgba(255, 255, 255, 0.18)"
                          : normalizeBackgroundColor(
                              field.backgroundColor,
                              DEFAULT_FIELD_BACKGROUND_COLOR
                            ),
                        color: normalizeHexColor(
                          field.textColor,
                          DEFAULT_FIELD_TEXT_COLOR
                        )
                      }}
                      onPointerDown={(event) =>
                        handleFieldPointerDown(event, field, "move")
                      }
                    >
                      <div className="pdf-template-designer__field-content">
                        <div className="pdf-template-designer__field-label">
                          {fieldShapeOf(field)
                            ? ""
                            : parsePlaceKey(field.key) || field.type === "signature"
                            ? designerPlaceCaption(field)
                            : field.type === "multiVariableText"
                            ? hasTokenCatalog &&
                              contentHasTokens(field.variablesSampleData)
                              ? parseTokenContentSegments(
                                  field.variablesSampleData
                                ).map((segment, index) =>
                                  segment.kind === "token" ? (
                                    <span
                                      key={`seg_${index}`}
                                      className="pdf-template-designer__field-token"
                                    >
                                      {tokenLabelByKey[segment.key] || segment.key}
                                    </span>
                                  ) : (
                                    <span key={`seg_${index}`}>{segment.value}</span>
                                  )
                                )
                              : field.variablesSampleData ||
                                field.label ||
                                field.key
                            : field.showLabel
                            ? field.label || field.key
                            : selectedFieldId === field.id
                            ? "(label hidden)"
                            : ""}
                        </div>
                      </div>
                      <div
                        className="pdf-template-designer__resize-handle"
                        onPointerDown={(event) =>
                          handleFieldPointerDown(event, field, "resize")
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </div>
        </section>

        {hasRightPanelSections ? (
          <aside className="pdf-template-designer__properties">
            {showFieldsSection ? (
              <div>
                <div className="pdf-template-designer__section-title">
                  On this template
                </div>
                <div className="pdf-template-designer__field-list">
                  {fields.length === 0 ? (
                    <div className="pdf-template-designer__status">
                      No fields yet.
                    </div>
                  ) : (
                    fields.map((field) => (
                      <button
                        key={field.id}
                        className={`pdf-template-designer__field-pill${
                          selectedFieldId === field.id || extraSelectedIds.includes(field.id) ? " is-selected" : ""
                        }${
                          fieldListDropTargetId === field.id
                            ? " is-drop-target"
                            : ""
                        }`}
                        type="button"
                        onClick={(event) => {
                          if (event.shiftKey) {
                            setExtraSelectedIds((current) =>
                              current.includes(field.id) ? current.filter((id) => id !== field.id) : [...current, field.id]
                            );
                            return;
                          }
                          setExtraSelectedIds([]);
                          setSelectedFieldId(field.id);
                          if (field.page !== pageIndex) {
                            setPageIndex(field.page);
                          }
                        }}
                        draggable
                        onDragStart={(event) => {
                          event.dataTransfer.effectAllowed = "move";
                          setDraggedFieldListItemId(field.id);
                          setFieldListDropTargetId(field.id);
                        }}
                        onDragOver={(event) => {
                          event.preventDefault();
                          if (!draggedFieldListItemId) {
                            return;
                          }
                          if (fieldListDropTargetId !== field.id) {
                            setFieldListDropTargetId(field.id);
                          }
                        }}
                        onDrop={(event) => {
                          event.preventDefault();
                          if (draggedFieldListItemId) {
                            reorderFieldListItem(
                              draggedFieldListItemId,
                              field.id
                            );
                          }
                          handleFieldListDragEnd();
                        }}
                        onDragEnd={handleFieldListDragEnd}
                      >
                        <span className="pdf-template-designer__field-pill-main">
                          <span className="pdf-template-designer__field-pill-label">
                            {describeField(field).chip ? (
                              <span
                                className={`pdf-template-designer__signer-chip is-signer-${
                                  signerKindOfKey(describeField(field).signerKey) || "anyone"
                                }`}
                              >
                                {describeField(field).chip}
                              </span>
                            ) : null}
                            {describeField(field).main}
                          </span>
                          <span className="pdf-template-designer__field-pill-key">
                            {describeField(field).sub}
                          </span>
                        </span>
                        <span className="pdf-template-designer__field-pill-badges">
                          <span className="pdf-template-designer__field-badge">
                            {describeField(field).badge}
                          </span>
                          <span className="pdf-template-designer__field-badge">
                            P{field.page + 1}
                          </span>
                        </span>
                      </button>
                    ))
                  )}
                </div>
                {fields.length > 1 ? (
                  <div className="pdf-template-designer__status">
                    Drag items to reorder.
                  </div>
                ) : null}
              </div>
            ) : null}

            {showFieldProperties ? (
              <div className="pdf-template-designer__inspector">
                <div className="pdf-template-designer__inspector-header">
                  <button
                    type="button"
                    className="pdf-template-designer__inspector-nav"
                    onClick={duplicateSelectedField}
                    disabled={!selectedField || !showPropertyDuplicateAction}
                    title="Duplicate selected field"
                  >
                    ⧉
                  </button>
                  <div className="pdf-template-designer__inspector-title">
                    {selectedFieldIsSignerPlace ? "Selected place" : "Selected field"}
                  </div>
                  <button
                    type="button"
                    className="pdf-template-designer__inspector-nav"
                    onClick={() => setSelectedFieldId(null)}
                    title="Clear selection"
                  >
                    →
                  </button>
                </div>

                {selectedField ? (
                  hasVisibleFieldPropertyControls ? (
                    <div className="pdf-template-designer__inspector-body">
                      {selectedFieldIsSignerPlace ? (
                        <div className="pdf-template-designer__inspector-grid-two">
                          <div>
                            <div className="pdf-template-designer__label">Signer</div>
                            <select
                              className="pdf-template-designer__select"
                              value={selectedPlace ? selectedPlace.signerKey : ""}
                              onChange={(event) => assignFieldsToSigner([selectedField.id], event.target.value)}
                            >
                              {selectedPlace && !formSigners.some((signer) => signer.key === selectedPlace.signerKey) ? (
                                <option value={selectedPlace.signerKey}>{signerTitle(selectedPlace.signerKey)}</option>
                              ) : null}
                              {formSigners.map((signer) => (
                                <option key={signer.key} value={signer.key}>
                                  {signer.title}
                                </option>
                              ))}
                              <option value="">{ANYONE_LABEL}</option>
                            </select>
                          </div>
                          <div>
                            <div className="pdf-template-designer__label">Kind</div>
                            <select
                              className="pdf-template-designer__select"
                              value={selectedPlace ? selectedPlace.part : "signature"}
                              disabled={!selectedPlace}
                              title={selectedPlace ? undefined : "A box that is not tracked is always a signature"}
                              onChange={(event) => changeSelectedPlacePart(event.target.value)}
                            >
                              <option value="signature">Signature</option>
                              <option value="initials">Initials</option>
                              <option value="date">Date signed</option>
                              <option value="name">Printed name</option>
                              <option value="title">Title</option>
                            </select>
                          </div>
                        </div>
                      ) : showPropertyType || showPropertyKey ? (
                        <div className="pdf-template-designer__inspector-grid-two">
                          {showPropertyType ? (
                            <div>
                              <div className="pdf-template-designer__label">
                                Type
                              </div>
                              <select
                                className="pdf-template-designer__select"
                                value={selectedField.type}
                                onChange={(event) => {
                                  const nextType = event.target
                                    .value as FieldType;
                                  const nextChanges: Partial<TemplateField> = {
                                    type: nextType
                                  };
                                  if (
                                    nextType === "select" ||
                                    nextType === "radio"
                                  ) {
                                    const nextOptions =
                                      selectedField.options.length > 0
                                        ? selectedField.options
                                        : defaultOptionsForFieldType(nextType);
                                    nextChanges.options = [...nextOptions];
                                  }
                                  if (nextType === "date") {
                                    nextChanges.format = normalizeFieldFormat(
                                      "date",
                                      selectedField.format
                                    );
                                  }
                                  if (
                                    !supportsTransparentBackground(nextType)
                                  ) {
                                    nextChanges.transparentBackground = false;
                                  }
                                  nextChanges.optionsOrientation =
                                    defaultOptionsOrientationForFieldType(
                                      nextType
                                    );
                                  updateField(selectedField.id, nextChanges);
                                }}
                              >
                                <option value="text">Text field</option>
                                <option value="multiVariableText">
                                  {hasTokenCatalog
                                    ? "Text with client data"
                                    : "Multi-Variable Text"}
                                </option>
                                <option value="checkbox">Checkbox</option>
                                <option value="date">Date</option>
                                <option value="signature">Signature</option>
                                <option value="select">Dropdown</option>
                                <option value="radio">Radio buttons</option>
                                <option value="image">Image</option>
                              </select>
                            </div>
                          ) : null}
                          {showPropertyKey ? (
                            <div>
                              <div className="pdf-template-designer__label">
                                {keyInputState.mode === "dropdown" ? "Client detail" : "Key"}
                              </div>
                              {keyInputState.mode === "dropdown" ? (
                                <select
                                  className="pdf-template-designer__select"
                                  value={selectedField.key}
                                  onChange={(event) => {
                                    const nextKey = event.target.value.trim();
                                    if (!nextKey) {
                                      return;
                                    }
                                    const selectedOption =
                                      keyInputState.options.find(
                                        (option) => option.value === nextKey
                                      );
                                    const mappedType = mapDataTypeToFieldType(
                                      selectedOption?.dataType
                                    );
                                    const mappedDateFormat =
                                      mapDataTypeToDateFormat(
                                        selectedOption?.dataType
                                      );
                                    const nextChanges: Partial<TemplateField> =
                                      mappedType
                                        ? { key: nextKey, type: mappedType }
                                        : { key: nextKey };
                                    const nextType =
                                      mappedType || selectedField.type;
                                    if (
                                      (nextType === "select" ||
                                        nextType === "radio") &&
                                      isEnumerationKeyOption(selectedOption)
                                    ) {
                                      const enumOptions =
                                        normalizeOptionStrings(
                                          selectedOption?.options
                                        );
                                      nextChanges.options =
                                        enumOptions.length > 0
                                          ? enumOptions
                                          : defaultOptionsForFieldType(
                                              nextType
                                            );
                                    }
                                    if (nextType === "date") {
                                      nextChanges.format = normalizeFieldFormat(
                                        "date",
                                        mappedDateFormat || selectedField.format
                                      );
                                    }
                                    if (
                                      !supportsTransparentBackground(nextType)
                                    ) {
                                      nextChanges.transparentBackground = false;
                                    }
                                    if (mappedType) {
                                      nextChanges.optionsOrientation =
                                        defaultOptionsOrientationForFieldType(
                                          nextType
                                        );
                                    }
                                    updateField(selectedField.id, nextChanges);
                                  }}
                                >
                                  {selectedFieldKeyOptions.length === 0 ? (
                                    <option value={selectedField.key}>
                                      {selectedField.key || "No key options"}
                                    </option>
                                  ) : null}
                                  {selectedFieldKeyOptions.map((option) => (
                                    <option
                                      key={option.value}
                                      value={option.value}
                                    >
                                      {option.dataType
                                        ? `${option.label} (${option.dataType})`
                                        : option.label}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  className="pdf-template-designer__input"
                                  value={selectedField.key}
                                  onChange={(event) => {
                                    const nextKey = event.target.value.trim();
                                    if (!nextKey) {
                                      return;
                                    }
                                    updateField(selectedField.id, {
                                      key: nextKey
                                    });
                                  }}
                                />
                              )}
                              {keyInputState.loading ? (
                                <div className="pdf-template-designer__status">
                                  Loading key options...
                                </div>
                              ) : null}
                              {keyInputState.error ? (
                                <div className="pdf-template-designer__alert">
                                  {keyInputState.error}
                                </div>
                              ) : null}
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {selectedFieldIsSignerPlace ? (
                        <div className="pdf-template-designer__status">
                          {selectedPlace
                            ? selectedPlace.part === "date" || selectedPlace.part === "name" || selectedPlace.part === "title"
                              ? `Fills itself when ${signerTitle(selectedPlace.signerKey)} signs.`
                              : selectedPlace.part === "initials"
                              ? `${signerTitle(selectedPlace.signerKey)} adds initials here in their step.`
                              : `Always filled in when ${signerTitle(selectedPlace.signerKey)} signs. Whether ${signerTitle(selectedPlace.signerKey)} must sign is set on the signer.`
                            : "Not tracked: whoever has the document open signs here while drafting. No rights, no order."}
                        </div>
                      ) : FILL_FIELD_TYPES.includes(selectedField.type) && formSigners.length > 0 ? (
                        <div>
                          <div className="pdf-template-designer__label">Filled in by</div>
                          <select
                            className="pdf-template-designer__select"
                            value={selectedField.owner}
                            onChange={(event) => updateField(selectedField.id, { owner: event.target.value })}
                          >
                            <option value="">Anyone, while drafting</option>
                            {selectedField.owner && !formSigners.some((signer) => signer.key === selectedField.owner) ? (
                              <option value={selectedField.owner}>{signerTitle(selectedField.owner)}</option>
                            ) : null}
                            {formSigners.map((signer) => (
                              <option key={signer.key} value={signer.key}>
                                {signer.title}, during their turn
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : null}
                      {(() => {
                        const printedToken = clientDataTokenOfField(selectedField);
                        const fieldToken =
                          !printedToken && !selectedField.clientQuestion ? selectedField.prefillTokenKey : "";
                        if (!printedToken && !fieldToken) {
                          return null;
                        }
                        const already = printedToken
                          ? fields.find(
                              (field) => field.id !== selectedField.id && field.prefillTokenKey === printedToken
                            )
                          : undefined;
                        const blocked = printedToken
                          ? clientDataEditBlockedReason(printedToken) ||
                            (already
                              ? `This is already on the template as a field staff can change ("${
                                  already.label || already.key
                                }", key ${already.key}). It can be there once.`
                              : "")
                          : "";
                        const entry = tokenCatalog.find((candidate) => candidate.key === (printedToken || fieldToken));
                        return (
                          <div
                            className="pdf-template-designer__client-data-switch"
                            data-client-data={printedToken || fieldToken}
                          >
                            <div className="pdf-template-designer__label">Client data</div>
                            <label
                              className={`pdf-template-designer__toggle${blocked ? " is-disabled" : ""}`}
                              title={blocked || undefined}
                            >
                              <input
                                type="checkbox"
                                checked={Boolean(fieldToken)}
                                disabled={Boolean(blocked)}
                                onChange={(event) =>
                                  event.target.checked
                                    ? updateField(selectedField.id, {
                                        type: printedToken === "client.dob" ? "date" : "text",
                                        key: nextPrefixedFieldKey(
                                          printedToken,
                                          fields.filter((field) => field.id !== selectedField.id)
                                        ),
                                        label: selectedField.label || (entry ? entry.label : printedToken),
                                        variablesSampleData: "",
                                        prefillTokenKey: printedToken
                                      })
                                    : updateField(selectedField.id, {
                                        type: "multiVariableText",
                                        key: nextPrefixedFieldKey(
                                          TOKEN_FIELD_KEY_BASE,
                                          fields.filter((field) => field.id !== selectedField.id)
                                        ),
                                        variablesSampleData: `{${fieldToken}}`,
                                        prefillTokenKey: "",
                                        required: false,
                                        owner: "",
                                        format: ""
                                      })
                                }
                              />
                              {CLIENT_DATA_EDIT_LABEL}
                            </label>
                            <div className="pdf-template-designer__status">
                              {blocked
                                ? blocked
                                : fieldToken
                                ? "On: the field starts with the client's value and staff can change it. A change made here stays on this document. It does not update the client's chart."
                                : "Off: prints the client's value as it is on the chart. Nobody answers it. Switch on to let staff change it on a document."}
                            </div>
                          </div>
                        );
                      })()}
                      {/* 0.14.0: the same "Default from token" list Form Studio has under Value & prefill, so a
                          regular text or date field can start with client data without being placed from the
                          Client data group. Stored as prefillTokenKey; the server fills it when the document opens. */}
                      {(selectedField.type === "text" || selectedField.type === "date") &&
                      !selectedField.clientQuestion ? (
                        <div className="pdf-template-designer__prefill" data-prefill={selectedField.prefillTokenKey}>
                          <div className="pdf-template-designer__label">Default from token</div>
                          <select
                            className="pdf-template-designer__select"
                            value={selectedField.prefillTokenKey}
                            onChange={(event) => updateField(selectedField.id, { prefillTokenKey: event.target.value })}
                          >
                            <option value="">None</option>
                            {selectedField.prefillTokenKey &&
                            !tokenCatalog.some((entry) => entry.key === selectedField.prefillTokenKey) ? (
                              <option value={selectedField.prefillTokenKey}>{selectedField.prefillTokenKey}</option>
                            ) : null}
                            <optgroup label="Now">
                              {tokenCatalog
                                .filter((entry) => entry.kind === "computed")
                                .map((entry) => (
                                  <option key={entry.key} value={entry.key}>
                                    {entry.label}
                                  </option>
                                ))}
                            </optgroup>
                            {tokenCatalog
                              .filter((entry) => entry.kind !== "computed")
                              .map((entry) => (
                                <option key={entry.key} value={entry.key}>
                                  {entry.label} ({entry.key})
                                </option>
                              ))}
                          </select>
                          <div className="pdf-template-designer__status">
                            Prefills this field from client or document data, or with the current date or time, when
                            the document opens. Applied only while the field has no answer.
                          </div>
                        </div>
                      ) : null}
                      {selectedField.clientQuestion
                        ? (() => {
                            const linked = clientQuestionCatalog.find(
                              (entry) => entry.name === selectedField.clientQuestion
                            );
                            return (
                              <div
                                className="pdf-template-designer__client-question"
                                data-client-question={selectedField.clientQuestion}
                              >
                                <button
                                  type="button"
                                  className="pdf-template-designer__button pdf-template-designer__client-question-unlink"
                                  title="Make this a regular field. It keeps its type, choices and answers, but new answers are no longer reported with the client question."
                                  onClick={() => updateField(selectedField.id, { clientQuestion: "" })}
                                >
                                  Unlink
                                </button>
                                <div className="pdf-template-designer__label">Client question</div>
                                <div className="pdf-template-designer__client-question-name">
                                  {linked ? linked.label || linked.name : selectedField.clientQuestion}
                                </div>
                                {linked ? (
                                  <div className="pdf-template-designer__status">
                                    {linked.kpi
                                      ? `The answer is reported with every other answer to this question and counts toward the KPI "${linked.kpi}".`
                                      : "The answer is reported with every other answer to this question, on any template and at intake."}
                                  </div>
                                ) : (
                                  <span
                                    className="pdf-template-designer__client-question-inactive"
                                    title={CLIENT_QUESTION_INACTIVE_TIP}
                                  >
                                    Not an actively tracked question
                                  </span>
                                )}
                              </div>
                            );
                          })()
                        : null}
                      {showPropertyShowLabel ||
                      showPropertyRequired ||
                      selectedFieldSupportsTransparentBackground ? (
                        <div className="pdf-template-designer__inspector-checks">
                          {showPropertyShowLabel && !selectedPlace ? (
                            <label className="pdf-template-designer__toggle">
                              <input
                                type="checkbox"
                                checked={selectedField.showLabel}
                                onChange={(event) =>
                                  updateField(selectedField.id, {
                                    showLabel: event.target.checked
                                  })
                                }
                              />
                              Show label
                            </label>
                          ) : null}
                          {showPropertyRequired && (!selectedPlace || selectedPlace.part === "initials") ? (
                            <label className="pdf-template-designer__toggle">
                              <input
                                type="checkbox"
                                checked={selectedField.required}
                                onChange={(event) =>
                                  updateField(selectedField.id, {
                                    required: event.target.checked
                                  })
                                }
                              />
                              {selectedPlace ? "Required (cannot be skipped)" : "Required"}
                            </label>
                          ) : null}
                          {selectedFieldSupportsTransparentBackground ? (
                            <label className="pdf-template-designer__toggle">
                              <input
                                type="checkbox"
                                checked={selectedField.transparentBackground}
                                onChange={(event) =>
                                  updateField(selectedField.id, {
                                    transparentBackground: event.target.checked
                                  })
                                }
                              />
                              Transparent background
                            </label>
                          ) : null}
                        </div>
                      ) : null}

                      {showPropertyLabel ? (
                        <div className="pdf-template-designer__inspector-section">
                          <div>
                            <div className="pdf-template-designer__label">
                              {selectedFieldIsSignerPlace || selectedField.owner ? "Shown to the signer as" : "Label"}
                            </div>
                            <input
                              className="pdf-template-designer__input"
                              value={selectedField.label}
                              onChange={(event) =>
                                updateField(selectedField.id, {
                                  label: event.target.value
                                })
                              }
                            />
                          </div>
                          {selectedField.showLabel ? (
                            <div>
                              <div className="pdf-template-designer__label">
                                Label orientation
                              </div>
                              <select
                                className="pdf-template-designer__select"
                                value={selectedField.labelOrientation}
                                onChange={(event) =>
                                  updateField(selectedField.id, {
                                    labelOrientation: isFieldOrientation(
                                      event.target.value
                                    )
                                      ? event.target.value
                                      : "horizontal"
                                  })
                                }
                              >
                                <option value="horizontal">
                                  Horizontal (inline)
                                </option>
                                <option value="vertical">
                                  Vertical (stacked)
                                </option>
                              </select>
                            </div>
                          ) : (
                            <div className="pdf-template-designer__status">
                              Label is hidden in output for this field.
                            </div>
                          )}
                        </div>
                      ) : null}

                      {showPropertyAlignment ? (
                        <div className="pdf-template-designer__inspector-section">
                          <div className="pdf-template-designer__label">
                            Align
                          </div>
                          <div className="pdf-template-designer__align-group">
                            <button
                              type="button"
                              className={`pdf-template-designer__align-btn${
                                selectedField.align === "left"
                                  ? " is-active"
                                  : ""
                              }`}
                              onClick={() =>
                                updateField(selectedField.id, { align: "left" })
                              }
                            >
                              L
                            </button>
                            <button
                              type="button"
                              className={`pdf-template-designer__align-btn${
                                selectedField.align === "center"
                                  ? " is-active"
                                  : ""
                              }`}
                              onClick={() =>
                                updateField(selectedField.id, {
                                  align: "center"
                                })
                              }
                            >
                              C
                            </button>
                            <button
                              type="button"
                              className={`pdf-template-designer__align-btn${
                                selectedField.align === "right"
                                  ? " is-active"
                                  : ""
                              }`}
                              onClick={() =>
                                updateField(selectedField.id, {
                                  align: "right"
                                })
                              }
                            >
                              R
                            </button>
                          </div>
                        </div>
                      ) : null}

                      {showPropertyPosition ||
                      showPropertySize ||
                      showPropertyPage ? (
                        <div className="pdf-template-designer__inspector-section">
                          {showPropertyPosition ? (
                            <div className="pdf-template-designer__inspector-grid-two">
                              <div>
                                <div className="pdf-template-designer__label">
                                  X
                                </div>
                                <input
                                  className="pdf-template-designer__input"
                                  type="number"
                                  value={selectedField.x}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      x: toNumber(
                                        event.target.value,
                                        selectedField.x
                                      )
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <div className="pdf-template-designer__label">
                                  Y
                                </div>
                                <input
                                  className="pdf-template-designer__input"
                                  type="number"
                                  value={selectedField.y}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      y: toNumber(
                                        event.target.value,
                                        selectedField.y
                                      )
                                    })
                                  }
                                />
                              </div>
                            </div>
                          ) : null}
                          {showPropertySize ? (
                            <div className="pdf-template-designer__inspector-grid-two">
                              <div>
                                <div className="pdf-template-designer__label">
                                  Width
                                </div>
                                <input
                                  className="pdf-template-designer__input"
                                  type="number"
                                  value={selectedField.w}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      w: toNumber(
                                        event.target.value,
                                        selectedField.w
                                      )
                                    })
                                  }
                                />
                              </div>
                              <div>
                                <div className="pdf-template-designer__label">
                                  Height
                                </div>
                                <input
                                  className="pdf-template-designer__input"
                                  type="number"
                                  value={selectedField.h}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      h: toNumber(
                                        event.target.value,
                                        selectedField.h
                                      )
                                    })
                                  }
                                />
                              </div>
                            </div>
                          ) : null}
                          {showPropertyPage ? (
                            <div>
                              <div className="pdf-template-designer__label">
                                Page
                              </div>
                              <input
                                className="pdf-template-designer__input"
                                type="number"
                                min={1}
                                max={pageCount}
                                value={selectedField.page + 1}
                                onChange={(event) => {
                                  const next = clamp(
                                    Math.floor(toNumber(event.target.value, 1)),
                                    1,
                                    pageCount
                                  );
                                  updateField(selectedField.id, {
                                    page: next - 1
                                  });
                                }}
                              />
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {showPropertyFontSize ? (
                        <div className="pdf-template-designer__inspector-section">
                          {showPropertyFontSize ? (
                            <div className="pdf-template-designer__inspector-grid-two">
                              <div>
                                <div className="pdf-template-designer__label">
                                  Font
                                </div>
                                <input
                                  className="pdf-template-designer__input"
                                  value="Roboto"
                                  disabled
                                />
                              </div>
                              <div>
                                <div className="pdf-template-designer__label">
                                  Size
                                </div>
                                <input
                                  className="pdf-template-designer__input"
                                  type="number"
                                  min={6}
                                  value={selectedField.fontSize}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      fontSize: toNumber(
                                        event.target.value,
                                        selectedField.fontSize
                                      )
                                    })
                                  }
                                />
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ) : null}

                      {selectedFieldSupportsColorStyling ? (
                        <div className="pdf-template-designer__inspector-section">
                          <div className="pdf-template-designer__inspector-grid-two">
                            <div>
                              <div className="pdf-template-designer__label">
                                Text Color
                              </div>
                              <div className="pdf-template-designer__color-row">
                                <input
                                  className="pdf-template-designer__color-input"
                                  type="color"
                                  value={selectedFieldTextColorPickerValue}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      textColor: normalizeHexColor(
                                        event.target.value,
                                        DEFAULT_FIELD_TEXT_COLOR
                                      )
                                    })
                                  }
                                />
                                <input
                                  className="pdf-template-designer__input"
                                  value={selectedField.textColor}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      textColor: normalizeHexColor(
                                        event.target.value,
                                        selectedField.textColor ||
                                          DEFAULT_FIELD_TEXT_COLOR
                                      )
                                    })
                                  }
                                />
                              </div>
                            </div>
                            <div>
                              <div className="pdf-template-designer__label">
                                Background Color
                              </div>
                              <div className="pdf-template-designer__color-row">
                                <input
                                  className="pdf-template-designer__color-input"
                                  type="color"
                                  value={
                                    selectedFieldBackgroundColorPickerValue
                                  }
                                  disabled={selectedField.transparentBackground}
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      transparentBackground: false,
                                      backgroundColor: normalizeHexColor(
                                        event.target.value,
                                        DEFAULT_FIELD_BACKGROUND_COLOR
                                      )
                                    })
                                  }
                                />
                                <input
                                  className="pdf-template-designer__input"
                                  value={
                                    selectedField.transparentBackground
                                      ? "transparent"
                                      : selectedField.backgroundColor
                                  }
                                  onChange={(event) => {
                                    const raw = event.target.value.trim();
                                    if (!raw) {
                                      updateField(selectedField.id, {
                                        transparentBackground: true,
                                        backgroundColor:
                                          DEFAULT_FIELD_BACKGROUND_COLOR
                                      });
                                      return;
                                    }
                                    if (raw.toLowerCase() === "transparent") {
                                      updateField(selectedField.id, {
                                        transparentBackground: true,
                                        backgroundColor:
                                          DEFAULT_FIELD_BACKGROUND_COLOR
                                      });
                                      return;
                                    }
                                    updateField(selectedField.id, {
                                      transparentBackground: false,
                                      backgroundColor: normalizeHexColor(
                                        raw,
                                        selectedField.backgroundColor ||
                                          DEFAULT_FIELD_BACKGROUND_COLOR
                                      )
                                    });
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {selectedField.type === "date" ? (
                        <div className="pdf-template-designer__inspector-section">
                          <div className="pdf-template-designer__label">
                            Format
                          </div>
                          <select
                            className="pdf-template-designer__select"
                            value={selectedFieldDateFormat}
                            onChange={(event) =>
                              updateField(selectedField.id, {
                                format: normalizeFieldFormat(
                                  "date",
                                  event.target.value
                                )
                              })
                            }
                          >
                            {selectedFieldHasCustomDateFormat ? (
                              <option value={selectedFieldDateFormat}>
                                {selectedFieldDateFormat} (Custom)
                              </option>
                            ) : null}
                            {DATE_FIELD_FORMAT_OPTIONS.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : null}

                      {selectedField.type === "multiVariableText" &&
                      hasTokenCatalog ? (
                        <div className="pdf-template-designer__inspector-section">
                          {contentHasTokens(selectedField.variablesSampleData) ? (
                            <div className="pdf-template-designer__token-type">
                              {tokenGlyph("client")}
                              <span>Client data</span>
                              <span className="pdf-template-designer__token-type-note">
                                filled automatically
                              </span>
                            </div>
                          ) : null}
                          <div className="pdf-template-designer__label">
                            Content
                          </div>
                          <div className="pdf-template-designer__token-content">
                            {parseTokenContentSegments(
                              selectedField.variablesSampleData
                            ).map((segment, index, segments) =>
                              segment.kind === "token" ? (
                                <span
                                  key={`chip_${index}`}
                                  className="pdf-template-designer__token-chip"
                                >
                                  {tokenLabelByKey[segment.key] || segment.key}
                                  <button
                                    type="button"
                                    aria-label={`Remove ${
                                      tokenLabelByKey[segment.key] || segment.key
                                    }`}
                                    onClick={() =>
                                      updateField(selectedField.id, {
                                        variablesSampleData:
                                          serializeTokenContentSegments(
                                            segments.filter(
                                              (_item, itemIndex) =>
                                                itemIndex !== index
                                            )
                                          )
                                      })
                                    }
                                  >
                                    ×
                                  </button>
                                </span>
                              ) : (
                                <input
                                  key={`gap_${index}`}
                                  className="pdf-template-designer__token-gap"
                                  type="text"
                                  value={segment.value}
                                  placeholder={
                                    segments.length === 1 ? "Type text…" : ""
                                  }
                                  size={Math.max(2, segment.value.length + 1)}
                                  aria-label="Text"
                                  onChange={(event) =>
                                    updateField(selectedField.id, {
                                      variablesSampleData:
                                        serializeTokenContentSegments(
                                          segments.map((item, itemIndex) =>
                                            itemIndex === index
                                              ? {
                                                  kind: "text",
                                                  value: event.target.value
                                                }
                                              : item
                                          )
                                        )
                                    })
                                  }
                                />
                              )
                            )}
                          </div>
                          <div className="pdf-template-designer__token-insert">
                            <button
                              type="button"
                              className="pdf-template-designer__button pdf-template-designer__button--compact pdf-template-designer__token-insert-button"
                              onClick={() =>
                                tokenPicker?.mode === "insert"
                                  ? closeTokenPicker()
                                  : openTokenPicker("insert")
                              }
                            >
                              + Insert client data
                            </button>
                            {tokenPicker?.mode === "insert"
                              ? renderTokenPicker()
                              : null}
                          </div>
                          <div className="pdf-template-designer__status">
                            Shown on the form exactly as the client's record has
                            it. Staff can't change it while filling.
                          </div>
                          <details className="pdf-template-designer__token-advanced">
                            <summary>Advanced</summary>
                            <div className="pdf-template-designer__status">
                              Key: <code>{selectedField.key}</code>
                            </div>
                            <textarea
                              className="pdf-template-designer__input pdf-template-designer__textarea"
                              rows={3}
                              value={selectedField.variablesSampleData}
                              onChange={(event) =>
                                updateField(selectedField.id, {
                                  variablesSampleData: event.target.value
                                })
                              }
                              aria-label="Raw content"
                            />
                          </details>
                        </div>
                      ) : selectedField.type === "multiVariableText" ? (
                        <div className="pdf-template-designer__inspector-section">
                          <div className="pdf-template-designer__label">
                            Variables Sample Data
                          </div>
                          <textarea
                            className="pdf-template-designer__input pdf-template-designer__textarea"
                            rows={4}
                            value={selectedField.variablesSampleData}
                            onChange={(event) =>
                              updateField(selectedField.id, {
                                variablesSampleData: event.target.value
                              })
                            }
                            placeholder="For example: {ClientFirstName} {ClientLastName}"
                          />
                          <div className="pdf-template-designer__status">
                            Add variables with curly brackets, for example{" "}
                            <code>{"{name}"}</code>.
                          </div>
                        </div>
                      ) : null}

                      {selectedField.type === "select" ||
                      selectedField.type === "radio" ? (
                        <div className="pdf-template-designer__inspector-section">
                          <div className="pdf-template-designer__label">
                            Options
                          </div>
                          {selectedField.type === "radio" ? (
                            <div>
                              <div className="pdf-template-designer__label">
                                Options orientation
                              </div>
                              <select
                                className="pdf-template-designer__select"
                                value={selectedField.optionsOrientation}
                                onChange={(event) =>
                                  updateField(selectedField.id, {
                                    optionsOrientation: isFieldOrientation(
                                      event.target.value
                                    )
                                      ? event.target.value
                                      : "vertical"
                                  })
                                }
                              >
                                <option value="vertical">Vertical</option>
                                <option value="horizontal">Horizontal</option>
                              </select>
                            </div>
                          ) : null}
                          {selectedFieldIsEnumBound ? (
                            <div className="pdf-template-designer__status">
                              Options are provided by the selected enumeration
                              key and cannot be edited here.
                            </div>
                          ) : (
                            <div className="pdf-template-designer__option-add">
                              <input
                                className="pdf-template-designer__input"
                                value={optionDraft}
                                onChange={(event) =>
                                  setOptionDraft(event.target.value)
                                }
                                onKeyDown={(event) => {
                                  if (event.key === "Enter") {
                                    event.preventDefault();
                                    addOptionToSelectedField();
                                  }
                                }}
                                placeholder="Enter an option"
                              />
                              <button
                                className="pdf-template-designer__button"
                                type="button"
                                onClick={addOptionToSelectedField}
                              >
                                +
                              </button>
                            </div>
                          )}
                          <div className="pdf-template-designer__option-list">
                            {selectedFieldEffectiveOptions.length === 0 ? (
                              <div className="pdf-template-designer__status">
                                No options configured.
                              </div>
                            ) : (
                              selectedFieldEffectiveOptions.map(
                                (option, index) => (
                                  <div
                                    className="pdf-template-designer__option-row"
                                    key={`${option}_${index}`}
                                  >
                                    <input
                                      className="pdf-template-designer__input"
                                      value={option}
                                      disabled={selectedFieldIsEnumBound}
                                      onChange={(event) =>
                                        updateSelectedFieldOption(
                                          index,
                                          event.target.value
                                        )
                                      }
                                    />
                                    {!selectedFieldIsEnumBound ? (
                                      <button
                                        className="pdf-template-designer__button"
                                        type="button"
                                        onClick={() =>
                                          removeSelectedFieldOption(index)
                                        }
                                      >
                                        x
                                      </button>
                                    ) : null}
                                  </div>
                                )
                              )
                            )}
                          </div>
                        </div>
                      ) : null}

                      {selectedField.type === "image" ? (
                        <div className="pdf-template-designer__inspector-section">
                          <div className="pdf-template-designer__label">
                            Image Source
                          </div>
                          {selectedFieldIsImageKeyBound ? (
                            <div className="pdf-template-designer__status">
                              Bound to key <code>{selectedField.key}</code>.
                              Provide a base64 image value in Data JSON for this
                              key.
                            </div>
                          ) : (
                            <input
                              className="pdf-template-designer__input"
                              type="file"
                              accept="image/*"
                              onChange={handleSelectedFieldImageUpload}
                            />
                          )}
                          {imageUploadError ? (
                            <div className="pdf-template-designer__alert">
                              {imageUploadError}
                            </div>
                          ) : null}
                          <div className="pdf-template-designer__image-preview">
                            {selectedFieldImagePreview ? (
                              <img
                                src={selectedFieldImagePreview}
                                alt={
                                  selectedField.label ||
                                  selectedField.key ||
                                  "Image preview"
                                }
                              />
                            ) : (
                              <div className="pdf-template-designer__status">
                                No image selected.
                              </div>
                            )}
                          </div>
                          {!selectedFieldIsImageKeyBound ? (
                            <button
                              className="pdf-template-designer__button"
                              type="button"
                              onClick={clearSelectedFieldImage}
                              disabled={
                                !normalizeImageDataFromUnknown(
                                  selectedField.imageDataUrl
                                )
                              }
                            >
                              Clear image
                            </button>
                          ) : null}
                        </div>
                      ) : null}

                      {showPropertyDeleteAction ||
                      showPropertyDuplicateAction ? (
                        <div className="pdf-template-designer__inspector-actions">
                          {showPropertyDuplicateAction ? (
                            <button
                              className="pdf-template-designer__button"
                              onClick={duplicateSelectedField}
                              type="button"
                            >
                              Duplicate field
                            </button>
                          ) : null}
                          {showPropertyDeleteAction ? (
                            <button
                              className="pdf-template-designer__button"
                              onClick={() => deleteField(selectedField.id)}
                              type="button"
                            >
                              Delete field
                            </button>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <div className="pdf-template-designer__status">
                      All field properties are hidden by widget configuration.
                    </div>
                  )
                ) : (
                  <div className="pdf-template-designer__status">
                    Select a field to edit.
                  </div>
                )}
              </div>
            ) : null}
          </aside>
        ) : null}
      </div>
    </div>
  );
}
