import DOMPurify from "dompurify";

const ALLOWED_TAGS = [
  "p", "br", "b", "i", "u", "strong", "em", "strike", "s",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "li",
  "blockquote", "pre", "code",
  "a",
  "table", "thead", "tbody", "tr", "th", "td",
  "hr",
];

const ALLOWED_ATTR = [
  "href", "alt", "title",
  "target", "rel",
  "colspan", "rowspan",
];

export function sanitizeHtml(dirty: string): string {
  return DOMPurify.sanitize(dirty, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    ALLOW_DATA_ATTR: false,
    FORBID_TAGS: [
      "style", "form", "input", "textarea", "button", "iframe",
      "img", "svg", "math",
    ],
    FORBID_ATTR: [
      "style", "formaction", "src",
      "onerror", "onload", "onclick", "onmouseover", "onfocus", "onblur",
    ],
    ADD_ATTR: ["target"],
  });
}

export function sanitizeUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "";
    }
    return parsed.href;
  } catch {
    try {
      const parsed = new URL(`https://${url}`);
      return parsed.href;
    } catch {
      return "";
    }
  }
}

const ALLOWED_IMAGE_PROTOCOLS = ["http:", "https:", "data:"];
const FORBIDDEN_IMAGE_PATTERNS = [
  /<svg/i,
  /<script/i,
  /onerror\s*=/i,
  /onload\s*=/i,
  /javascript:/i,
];

export function sanitizeEvidenceImage(image: string): string {
  if (!image) return "";

  // Block SVGs (potential XSS vector even in data URIs)
  if (FORBIDDEN_IMAGE_PATTERNS.some((p) => p.test(image))) {
    return "";
  }

  try {
    const parsed = new URL(image);
    if (!ALLOWED_IMAGE_PROTOCOLS.includes(parsed.protocol)) {
      return "";
    }
    // For data URIs, only allow image/png, image/jpeg, image/gif, image/webp
    if (parsed.protocol === "data:") {
      const validTypes = ["image/png", "image/jpeg", "image/gif", "image/webp"];
      if (!validTypes.some((t) => image.startsWith(`data:${t}`))) {
        return "";
      }
    }
    return image;
  } catch {
    return "";
  }
}