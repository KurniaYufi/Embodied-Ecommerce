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
