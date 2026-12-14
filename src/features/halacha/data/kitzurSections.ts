import type { Hilchos } from '../works'

/**
 * The Kitzur Shulchan Aruch by area of halacha, grouped by hand from its siman
 * titles (the Kitzur has no sections of its own), so it can be browsed like a
 * chelek of the Shulchan Aruch.
 */
export const KITZUR_SECTIONS: Hilchos[] = [
  { title: 'הנהגת האדם בבוקר', from: 1, to: 8 },
  { title: 'ציצית, תפילין ומזוזה', from: 9, to: 11 },
  { title: 'תפילה', from: 12, to: 26 },
  { title: 'תלמוד תורה וספר תורה', from: 27, to: 28 },
  { title: 'מידות ושמירת הגוף', from: 29, to: 33 },
  { title: 'צדקה וחלה', from: 34, to: 35 },
  { title: 'מליחה וטבילת כלים', from: 36, to: 38 },
  { title: 'סעודה וברכת המזון', from: 39, to: 45 },
  { title: 'מאכלות אסורות', from: 46, to: 47 },
  { title: 'ברכות', from: 48, to: 61 },
  { title: 'משא ומתן, ריבית ונדרים', from: 62, to: 67 },
  { title: 'דרך, מנחה ומעריב', from: 68, to: 71 },
  { title: 'שבת', from: 72, to: 96 },
  { title: 'ראש חודש', from: 97, to: 97 },
  { title: 'יום טוב וחול המועד', from: 98, to: 106 },
  { title: 'פסח וספירת העומר', from: 107, to: 120 },
  { title: 'תעניות ותשעה באב', from: 121, to: 127 },
  { title: 'ימים נוראים', from: 128, to: 133 },
  { title: 'סוכות', from: 134, to: 138 },
  { title: 'חנוכה ופורים', from: 139, to: 142 },
  { title: 'כיבוד אב ואם ותלמיד חכם', from: 143, to: 144 },
  { title: 'אישות וצניעות', from: 145, to: 152 },
  { title: 'נדה וטבילה', from: 153, to: 162 },
  { title: 'מילה, פדיון הבן וחינוך', from: 163, to: 165 },
  { title: 'עבודה זרה וחוקות הגויים', from: 166, to: 171 },
  { title: 'מצוות התלויות בארץ ובבהמה', from: 172, to: 178 },
  { title: 'ממונות ונזיקין', from: 179, to: 191 },
  { title: 'חולים, מיתה וקבורה', from: 192, to: 202 },
  { title: 'אבילות', from: 203, to: 221 },
]
