export type ParsedCard = {
  name: string;
  title: string;
  company: string;
  email: string;
  phone: string;
  address: string;
};

const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const PHONE_RE = /(\+?\d[\d\s().-]{7,}\d)/;
const URL_RE = /(https?:\/\/\S+|www\.\S+|\b[a-zA-Z0-9-]+\.(com|io|co|org|net|ai)\b\S*)/i;
const TITLE_WORDS =
  /\b(CEO|CTO|CFO|COO|founder|co-founder|president|director|manager|engineer|developer|designer|partner|VP|vice president|head of|lead|consultant|analyst|investor|advisor)\b/i;
const ADDRESS_HINT = /\d{1,5}\s+\w+.*(street|st\.|avenue|ave\.|road|rd\.|blvd|suite|floor|drive|dr\.|lane|way)/i;

/**
 * Turns raw OCR text (one line per row, roughly) into best-guess structured
 * fields. Business cards vary wildly in layout, so this leans on common
 * patterns (email/phone regex, title keywords, line position for name)
 * rather than trying to be a full NLP pipeline. It's built to be quick to
 * correct in the UI, not to be perfect on the first pass.
 */
export function parseCardText(rawText: string): ParsedCard {
  const lines = rawText
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 1);

  const result: ParsedCard = {
    name: "",
    title: "",
    company: "",
    email: "",
    phone: "",
    address: "",
  };

  const usedLines = new Set<number>();

  lines.forEach((line, i) => {
    const emailMatch = line.match(EMAIL_RE);
    if (emailMatch && !result.email) {
      result.email = emailMatch[0];
      usedLines.add(i);
    }
  });

  lines.forEach((line, i) => {
    if (usedLines.has(i)) return;
    const phoneMatch = line.match(PHONE_RE);
    const digitCount = (line.match(/\d/g) || []).length;
    if (phoneMatch && digitCount >= 7 && !result.phone) {
      result.phone = phoneMatch[0].trim();
      usedLines.add(i);
    }
  });

  lines.forEach((line, i) => {
    if (usedLines.has(i)) return;
    if (TITLE_WORDS.test(line) && !result.title) {
      result.title = line;
      usedLines.add(i);
    }
  });

  lines.forEach((line, i) => {
    if (usedLines.has(i)) return;
    if (ADDRESS_HINT.test(line) && !result.address) {
      result.address = line;
      usedLines.add(i);
    }
  });

  // Company: a remaining line that looks like a URL/domain, or an
  // all-caps / short line that isn't the first (likely-name) line.
  lines.forEach((line, i) => {
    if (usedLines.has(i)) return;
    if (URL_RE.test(line) && !result.company) {
      result.company = line;
      usedLines.add(i);
    }
  });

  // Name: prefer the first untouched line — cards conventionally lead
  // with the person's name in the largest type, which OCR reads first.
  for (let i = 0; i < lines.length; i++) {
    if (!usedLines.has(i)) {
      result.name = lines[i];
      usedLines.add(i);
      break;
    }
  }

  // Company: if still empty, take the next remaining short line.
  if (!result.company) {
    for (let i = 0; i < lines.length; i++) {
      if (!usedLines.has(i)) {
        result.company = lines[i];
        usedLines.add(i);
        break;
      }
    }
  }

  // Address: fold in any leftover lines that look like locations.
  const leftover = lines.filter((_, i) => !usedLines.has(i));
  if (leftover.length && !result.address) {
    result.address = leftover.join(", ");
  } else if (leftover.length) {
    result.address = [result.address, ...leftover].filter(Boolean).join(", ");
  }

  return result;
}
