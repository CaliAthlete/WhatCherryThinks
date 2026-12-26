// Gemini occasionally emits slightly malformed JSON on long structured reports:
// code fences, unquoted or "- "-prefixed keys, smart quotes, comments, trailing
// commas, or a truncated tail. Normalize those before handing off to JSON.parse.

function stripFence(text: string): string {
  const trimmed = text.trim();
  const fence = trimmed.match(/^```(?:json)?\s*\n?([\s\S]*?)\n?```\s*$/i);
  return (fence ? fence[1] : trimmed).trim();
}

function normalizeJsonish(src: string): string {
  let out = "";
  let inStr = false;
  let esc = false;
  let i = 0;

  while (i < src.length) {
    const ch = src[i];

    if (inStr) {
      if (esc) {
        out += ch;
        esc = false;
        i++;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        esc = true;
        i++;
        continue;
      }
      if (ch === '"') {
        out += ch;
        inStr = false;
        i++;
        continue;
      }
      if (ch === "\n") {
        out += "\\n";
        i++;
        continue;
      }
      if (ch === "\r") {
        out += "\\r";
        i++;
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        i++;
        continue;
      }
      if (ch === "“" || ch === "”") {
        out += '\\"';
        i++;
        continue;
      }
      if (ch === "‘" || ch === "’") {
        out += "'";
        i++;
        continue;
      }
      const code = ch.charCodeAt(0);
      if (code < 0x20) {
        out += "\\u" + code.toString(16).padStart(4, "0");
        i++;
        continue;
      }
      out += ch;
      i++;
      continue;
    }

    if (ch === '"') {
      out += '"';
      inStr = true;
      i++;
      continue;
    }
    if (ch === "“" || ch === "”") {
      out += '"';
      inStr = true;
      i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "/") {
      while (i < src.length && src[i] !== "\n") i++;
      continue;
    }
    if (ch === "/" && src[i + 1] === "*") {
      i += 2;
      while (i < src.length && !(src[i] === "*" && src[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    if (ch === ",") {
      let j = i + 1;
      while (j < src.length && /\s/.test(src[j])) j++;
      if (src[j] === "}" || src[j] === "]") {
        i++;
        continue;
      }
    }
    // Markdown bullet before a key: "- key": ... or "- key: ..."
    if (ch === "-" && /^\s*(?:"[A-Za-z_][A-Za-z0-9_]*"|[A-Za-z_][A-Za-z0-9_]*)\s*:/.test(src.slice(i + 1))) {
      i++;
      while (i < src.length && (src[i] === " " || src[i] === "\t")) i++;
      continue;
    }
    const key = /^([A-Za-z_][A-Za-z0-9_]*)\s*:/.exec(src.slice(i));
    if (key && (out.length === 0 || /[{,\s]$/.test(out))) {
      out += `"${key[1]}":`;
      i += key[0].length;
      continue;
    }
    out += ch;
    i++;
  }

  return out;
}

function closeOpenContainers(src: string): string {
  const stack: string[] = [];
  let inStr = false;
  let esc = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") stack.push("}");
    else if (ch === "[") stack.push("]");
    else if (ch === "}" || ch === "]") stack.pop();
  }
  let out = src.replace(/,\s*$/, "");
  if (inStr) out += '"';
  return out + stack.reverse().join("");
}

function tryParse(src: string): unknown | undefined {
  try {
    return JSON.parse(src);
  } catch {
    return undefined;
  }
}

export function extractJson(text: string): unknown {
  const candidate = stripFence(text);
  const direct = tryParse(candidate);
  if (direct !== undefined) return direct;

  const start = candidate.indexOf("{");
  if (start < 0) throw new Error("Model did not return a JSON object");
  const sliced = candidate.slice(start);
  const sliceParsed = tryParse(sliced);
  if (sliceParsed !== undefined) return sliceParsed;

  const end = candidate.lastIndexOf("}");
  if (end > start) {
    const bounded = tryParse(candidate.slice(start, end + 1));
    if (bounded !== undefined) return bounded;
  }

  const normalized = normalizeJsonish(sliced);
  const normalizedParsed = tryParse(normalized);
  if (normalizedParsed !== undefined) return normalizedParsed;

  // Truncated output: drop the incomplete tail at the last safe comma boundary
  // and close whatever containers are still open.
  const cutPoints: number[] = [];
  let inStr = false;
  let esc = false;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "," || ch === "}" || ch === "]") cutPoints.push(i);
  }
  for (let k = cutPoints.length - 1; k >= 0; k--) {
    const repaired = tryParse(closeOpenContainers(normalized.slice(0, cutPoints[k])));
    if (repaired !== undefined) return repaired;
  }

  const closed = tryParse(closeOpenContainers(normalized));
  if (closed !== undefined) return closed;

  throw new Error("Model did not return valid JSON");
}
