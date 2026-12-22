/** Strips nukta, joiners and Latin accents, so NFC, NFD and "ज़/ज" spellings all compare equal. */
export function normaliseWord(word: string): string {
  return word
    .normalize("NFD")
    .replace(/[\u093c\u200c\u200d\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Merges Devanagari spellings that never tell two number words apart. */
export function foldDevanagari(word: string): string {
  return normaliseWord(word)
    .replace(/[ँं]/g, "") // पाँच, पांच, पाच
    .replace(/[टठ]्ठ/g, "ठ") // अट्ठाईस, अठ्ठाईस, अठाईस
    .replace(/(\p{L})्\1/gu, "$1") // सत्तावन, सतावन
    .replace(/ई/g, "इ"); // बाईस, बाइस
}

/** Merges the common ways of typing Hindi in Latin letters: chhihattar/chihatar, hazaar/hajar. */
export function foldRoman(word: string): string {
  return normaliseWord(word)
    .replace(/chh/g, "ch")
    .replace(/w/g, "v")
    .replace(/z/g, "j")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/([a-z])\1+/g, "$1");
}
