/* Signers, places and steps (v0.9.0).
 *
 * A signer is one signature line of the form (Az_Configuration.SignatureOptions): key "sigline.<client|staff|other>[.n]".
 * A place is a field that belongs to a signer:
 *   <signer>                  a signature (the same key may sit on several fields: every one shows the signature)
 *   <signer>.initials.<k>     initials, each place on its own (the signer may leave an optional one empty)
 *   <signer>.date             date signed, fills itself
 *   <signer>.name             printed name, fills itself
 *   <signer>.title            the signer's title on the form, fills itself
 * A field with any other key and owner = <signer> is filled in by that signer during their turn (check box, text ...).
 * Everything else is "Anyone, not tracked": filled in by whoever has the document open while drafting.
 */

export type SignerKind = "client" | "staff" | "other";
export type PlacePart = "signature" | "initials" | "date" | "name" | "title";

export interface SignerRef {
  /** "sigline.client", "sigline.staff.2" */
  key: string;
  kind: SignerKind;
  /** the name the customer gave the signer ("Client", "Witness") */
  title: string;
}

export interface PlaceRef {
  signerKey: string;
  kind: SignerKind;
  part: PlacePart;
  /** the k of an initials place; 0 for the other parts */
  index: number;
}

/** What the server tells the fill view about each signer of this document (token context member "__lines"). */
export interface LineState {
  key: string;
  kind: SignerKind;
  title: string;
  /** who signs, for the greeting ("Arial"); may be empty */
  name: string;
  step: number;
  /** "open" | "signed" | "waived" */
  status: string;
  /** true when the line may be signed now (its step is open) */
  turn: boolean;
  /** place id -> when it was done, e.g. {"initials.3": "10:42 AM", "signature": "10:43 AM"} */
  places?: Record<string, string>;
}

const PLACE_KEY = /^(sigline\.(client|staff|other)(?:\.\d+)?)(?:\.(name|date|datetime|title)|\.(initials)(?:\.(\d+))?)?$/;

export function parsePlaceKey(key: string | undefined): PlaceRef | null {
  if (typeof key !== "string") {
    return null;
  }
  const match = PLACE_KEY.exec(key.trim());
  if (!match) {
    return null;
  }
  const kind = match[2] as SignerKind;
  if (match[4]) {
    return { signerKey: match[1], kind, part: "initials", index: match[5] ? Number(match[5]) : 0 };
  }
  const companion = match[3];
  const part: PlacePart = companion === "name" ? "name" : companion === "title" ? "title" : companion ? "date" : "signature";
  return { signerKey: match[1], kind, part, index: 0 };
}

export function signerKindOfKey(signerKey: string | undefined): SignerKind | null {
  const place = parsePlaceKey(signerKey);
  return place ? place.kind : null;
}

export const PART_LABEL: Record<PlacePart, string> = {
  signature: "Signature",
  initials: "Initials",
  date: "Date signed",
  name: "Printed name",
  title: "Title"
};

export const PART_LABEL_LOWER: Record<PlacePart, string> = {
  signature: "signature",
  initials: "initials",
  date: "date signed",
  name: "printed name",
  title: "title"
};

export const KIND_LABEL: Record<SignerKind, string> = { client: "Client", staff: "Staff", other: "Other" };

/** The form's signers, in their order, out of the key options the designer already gets (DS_OverlayKeySchema). */
export function signersFromKeyOptions(options: Array<{ value: string; label: string }>): SignerRef[] {
  const signers: SignerRef[] = [];
  for (const option of options) {
    const place = parsePlaceKey(option.value);
    if (!place || place.part !== "signature" || option.value !== place.signerKey) {
      continue;
    }
    const title =
      (option.label || "")
        .replace(/^Signature line \d+\s*·\s*/i, "")
        .replace(/\s*\(String\)\s*$/i, "")
        .trim() || KIND_LABEL[place.kind];
    signers.push({ key: place.signerKey, kind: place.kind, title });
  }
  return signers;
}

export interface PlaceCountField {
  key: string;
  type: string;
  owner?: string;
}

/** "1 signature · 10 initials · 1 date signed · 2 fields" for one signer; "" when the signer has nothing on the form. */
export function describeSignerPlaces(signerKey: string, fields: PlaceCountField[]): string {
  const counts: Record<string, number> = { signature: 0, initials: 0, date: 0, name: 0, title: 0, fields: 0 };
  for (const field of fields) {
    const place = parsePlaceKey(field.key);
    if (place && place.signerKey === signerKey) {
      counts[place.part] += 1;
    } else if (!place && field.owner === signerKey) {
      counts.fields += 1;
    }
  }
  const parts: string[] = [];
  const add = (count: number, one: string, many: string): void => {
    if (count > 0) {
      parts.push(`${count} ${count === 1 ? one : many}`);
    }
  };
  add(counts.signature, "signature", "signatures");
  add(counts.initials, "initials", "initials");
  add(counts.date, "date signed", "dates signed");
  add(counts.name, "printed name", "printed names");
  add(counts.title, "title", "titles");
  add(counts.fields, "field", "fields");
  return parts.join(" · ");
}

/** The next free initials key of a signer: "<signer>.initials.<k>". */
export function nextInitialsKey(signerKey: string, fields: Array<{ key: string }>): string {
  let highest = 0;
  for (const field of fields) {
    const place = parsePlaceKey(field.key);
    if (place && place.signerKey === signerKey && place.part === "initials") {
      highest = Math.max(highest, place.index);
    }
  }
  return `${signerKey}.initials.${highest + 1}`;
}

export function parseLineStates(raw: unknown): LineState[] {
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch (_error) {
      return [];
    }
  }
  if (!Array.isArray(list)) {
    return [];
  }
  const lines: LineState[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") {
      continue;
    }
    const record = item as Record<string, unknown>;
    const key = typeof record.key === "string" ? record.key : "";
    const kind = signerKindOfKey(key);
    if (!kind) {
      continue;
    }
    const places: Record<string, string> = {};
    if (record.places && typeof record.places === "object" && !Array.isArray(record.places)) {
      for (const [placeId, when] of Object.entries(record.places as Record<string, unknown>)) {
        places[placeId] = when === null || when === undefined ? "" : String(when);
      }
    }
    lines.push({
      key,
      kind,
      title: typeof record.title === "string" && record.title.trim() ? record.title.trim() : KIND_LABEL[kind],
      name: typeof record.name === "string" ? record.name.trim() : "",
      step: Number(record.step) || 1,
      status: typeof record.status === "string" ? record.status : "open",
      turn: record.turn === true || record.turn === "true",
      places
    });
  }
  return lines;
}

/** The id a place has inside a signer's record: "signature", "signature.2", "initials.3". */
export function placeIdOf(place: PlaceRef, ordinalAmongSameKey: number): string {
  if (place.part === "initials") {
    return `initials.${place.index || ordinalAmongSameKey}`;
  }
  return ordinalAmongSameKey > 1 ? `${place.part}.${ordinalAmongSameKey}` : place.part;
}

export interface CheckIssue {
  fieldId?: string;
  text: string;
}

export interface CheckField {
  id: string;
  key: string;
  type: string;
  label: string;
  required: boolean;
  page: number;
  owner?: string;
}

/** "Check form": what an admin should look at before publishing. An empty list means nothing was found. */
export function checkForm(fields: CheckField[], signers: SignerRef[]): CheckIssue[] {
  const issues: CheckIssue[] = [];
  const known = new Set(signers.map((signer) => signer.key));
  let free = 0;
  for (const signer of signers) {
    const hasSignature = fields.some((field) => {
      const place = parsePlaceKey(field.key);
      return place !== null && place.signerKey === signer.key && place.part === "signature";
    });
    if (!hasSignature) {
      const other = fields.some((field) => {
        const place = parsePlaceKey(field.key);
        return (place !== null && place.signerKey === signer.key) || field.owner === signer.key;
      });
      issues.push({
        text: other
          ? `${signer.title} has places on the template but no signature. The signature will print on the Signatures page at the end.`
          : `${signer.title} has no place on the template. The signature will print on the Signatures page at the end.`
      });
    }
  }
  for (const field of fields) {
    const place = parsePlaceKey(field.key);
    const page = `page ${field.page + 1}`;
    if (place && !known.has(place.signerKey)) {
      issues.push({ fieldId: field.id, text: `A ${PART_LABEL_LOWER[place.part]} on ${page} belongs to a signer this template no longer has. Give it to another signer or remove it.` });
    } else if (!place && field.owner && !known.has(field.owner)) {
      issues.push({ fieldId: field.id, text: `A field on ${page} is filled in by a signer this template no longer has.` });
    } else if (!place && field.type === "signature") {
      free += 1;
    }
    if (place && place.part === "initials" && place.index === 0) {
      issues.push({ fieldId: field.id, text: `An initials place on ${page} has no number of its own. Place it again with the Initials tool.` });
    }
    if (!place && field.owner && field.required && !field.label.trim() && field.type !== "checkbox") {
      issues.push({ fieldId: field.id, text: `A required field on ${page} that a signer fills in has no caption, so the signer is not told what it is for.` });
    }
  }
  if (free > 0) {
    issues.push({
      text: `${free} signature ${free === 1 ? "box is" : "boxes are"} not tracked: anyone with the document open can sign ${free === 1 ? "it" : "them"} while drafting, with no rights and no order. Select ${free === 1 ? "it" : "them"} and move ${free === 1 ? "it" : "them"} to a signer if ${free === 1 ? "it" : "they"} should be tracked.`
    });
  }
  return issues;
}
