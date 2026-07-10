const ACCENT_MAP: Record<string, string> = {
  á: "a",
  é: "e",
  í: "i",
  ó: "o",
  ú: "u",
  ü: "u",
  Á: "A",
  É: "E",
  Í: "I",
  Ó: "O",
  Ú: "U",
  Ü: "U",
  ñ: "n",
  Ñ: "N",
};

export function removeAccents(value: string): string {
  return value.replace(/[áéíóúüñÁÉÍÓÚÜÑ]/g, (char) => ACCENT_MAP[char] || char);
}

export function normalizeText(value: string): string {
  return removeAccents(value)
    .toLowerCase()
    .replace(/\r?\n/g, " ")
    .replace(/\s+/g, " ")
    .replace(/[\[\].,;:¿?¡!]/g, "")
    .replace(/-/g, " ")
    .trim();
}
