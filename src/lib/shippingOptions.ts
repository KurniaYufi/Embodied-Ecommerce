/** Shipping types and lists shared by the browser and the server. */

/** off: shipping is not charged. live: courier rates. fallback: the shop's own rate per province. */
export type ShippingMode = "off" | "live" | "fallback";

export type ShippingArea = { id: number; label: string };
export type ShippingOption = { id: string; courier: string; etd: string | null; cost: number };

/** What checkout sends back. The server recalculates the cost and only uses this one to spot a change. */
export type ShippingChoice =
  | { type: "live"; areaId: number; optionId: string; cost: number }
  | { type: "fallback"; province: string; cost: number };

/** Courier codes RajaOngkir supports for domestic rates. */
export const COURIERS = [
  { code: "jne", name: "JNE" },
  { code: "jnt", name: "J&T Express" },
  { code: "sicepat", name: "SiCepat" },
  { code: "spx", name: "SPX" },
  { code: "tiki", name: "TIKI" },
  { code: "pos", name: "POS Indonesia" },
  { code: "lion", name: "Lion Parcel" },
  { code: "ide", name: "IDExpress" },
  { code: "sap", name: "SAP Express" },
  { code: "wahana", name: "Wahana Express" },
  { code: "rex", name: "Royal Express Asia" },
  { code: "sentral", name: "Sentral Cargo" },
];

export const PROVINCES = [
  "Aceh",
  "Bali",
  "Banten",
  "Bengkulu",
  "DI Yogyakarta",
  "DKI Jakarta",
  "Gorontalo",
  "Jambi",
  "Jawa Barat",
  "Jawa Tengah",
  "Jawa Timur",
  "Kalimantan Barat",
  "Kalimantan Selatan",
  "Kalimantan Tengah",
  "Kalimantan Timur",
  "Kalimantan Utara",
  "Kepulauan Bangka Belitung",
  "Kepulauan Riau",
  "Lampung",
  "Maluku",
  "Maluku Utara",
  "Nusa Tenggara Barat",
  "Nusa Tenggara Timur",
  "Papua",
  "Papua Barat",
  "Papua Barat Daya",
  "Papua Pegunungan",
  "Papua Selatan",
  "Papua Tengah",
  "Riau",
  "Sulawesi Barat",
  "Sulawesi Selatan",
  "Sulawesi Tengah",
  "Sulawesi Tenggara",
  "Sulawesi Utara",
  "Sumatera Barat",
  "Sumatera Selatan",
  "Sumatera Utara",
];

export const isPostalCode = (value: string) => /^\d{5}$/.test(value);

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/^\s*(kecamatan|kec\.?)\s+/, "")
    .replace(/[^a-z0-9]/g, "");

/** "Kec. Denpasar Selatan" and "DENPASAR SELATAN" are the same district. */
export const sameDistrict = (a: string, b: string) => normalize(a) !== "" && normalize(a) === normalize(b);

const titleCase = (value: string) => value.toLowerCase().replace(/(^|[\s\-/(.])([a-z])/g, (_, before, letter) => before + letter.toUpperCase());

/** RajaOngkir writes some provinces differently, e.g. "NUSA TENGGARA BARAT (NTB)". */
function toProvince(name: string): string | null {
  const plain = name.replace(/\(.*?\)/g, "").trim().toLowerCase();
  const exact = PROVINCES.find((province) => province.toLowerCase() === plain);
  if (exact) return exact;
  const keyword = ["Aceh", "Bangka", "Jakarta", "Yogyakarta"].find((word) => plain.includes(word.toLowerCase()));
  return keyword ? (PROVINCES.find((province) => province.includes(keyword)) ?? null) : null;
}

/** Splits "PANJER, DENPASAR SELATAN, DENPASAR, BALI, 80225" into the parts of an address. */
export function parseArea(label: string) {
  const parts = label.split(",").map((part) => part.trim());
  if (parts.length < 5) return null;
  const [district, city, province, postalCode] = parts.slice(-4);
  return { district: titleCase(district), city: titleCase(city), province: toProvince(province), postalCode };
}
