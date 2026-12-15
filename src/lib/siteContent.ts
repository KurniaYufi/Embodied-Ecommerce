import { z } from "zod";
import { FIND_US_PAGE, RETURNS_PAGE, SHIPPING_PAGE, TERMS_PAGE } from "./policyDefaults";

/** Website texts and photos the shop can change on the admin Website page. Anything not changed yet uses DEFAULTS. */

const line = (max: number, message: string) => z.string().trim().min(1, message).max(max, `This text is too long. Please use up to ${max} characters.`);
const paragraphs = z.string().trim().max(5000, "This text is too long.");
/** Uploaded photos, or images that ship with the website. Checked again on the server when saving. */
const image = (message: string) => z.string().min(1, message).max(500);

const header = { headerDesktop: image("Please add the top photo."), headerMobile: z.string().max(500) };

/** Shipping Information, Terms and Conditions, Returns and Exchanges. */
const policySchema = z.object({
  ...header,
  greeting: z.string().trim().max(100, "The greeting is too long."),
  intro: line(600, "Please enter the introduction."),
  sections: z
    .array(
      z.object({
        title: line(100, "Every part needs a title."),
        body: z.string().trim().min(1, "Every part needs some text.").max(5000, "One of the parts is too long."),
      }),
    )
    .max(20, "You can add up to 20 parts."),
  closing: paragraphs,
  signOff: z.string().trim().max(200, "The sign-off is too long."),
});
export type PolicyContent = z.infer<typeof policySchema>;

const username = z
  .string()
  .trim()
  .regex(/^@?[\w.]{0,30}$/, "Please enter only the username, for example embodied.official.")
  .transform((value) => value.replace(/^@/, ""));

export const CONTENT_SCHEMAS = {
  announcement: z.object({
    enabled: z.boolean(),
    text: line(120, "Please enter the announcement."),
    shortText: line(60, "Please enter the announcement for phones."),
    linkLabel: z.string().trim().max(30, "Please keep the link text under 30 characters."),
  }),
  hero: z.object({
    slides: z
      .array(
        z.object({
          desktop: image("Every banner needs a photo for computers."),
          /** Empty = the computer photo is used on phones too. */
          mobile: z.string().max(500),
          tone: z.enum(["dark", "light"]),
        }),
      )
      .min(1, "Keep at least one banner photo.")
      .max(8, "You can add up to 8 banner photos."),
  }),
  ticker: z.object({ items: z.array(line(60, "One of the lines is empty.")).max(12, "You can add up to 12 lines.") }),
  lookbook: z.object({
    items: z
      .array(z.object({ image: image("Every lookbook item needs a photo."), caption: line(100, "Every lookbook photo needs a caption.") }))
      .max(8, "You can add up to 8 lookbook photos."),
  }),
  about: z.object({
    ...header,
    intro: line(400, "Please enter the first sentence."),
    story: paragraphs,
    photos: z
      .array(z.object({ image: image("Every photo row needs a photo."), alt: z.string().trim().max(200, "Please shorten the photo description.") }))
      .max(9, "You can add up to 9 photos."),
  }),
  help: z.object({ sizing: paragraphs, contact: paragraphs }),
  shippingInfo: policySchema,
  terms: policySchema,
  returnsInfo: policySchema,
  findUs: z.object({
    ...header,
    intro: line(400, "Please enter the introduction."),
    email: z.union([z.literal(""), z.email("Please enter a valid email address.")]),
    whatsapp: z.string().trim().regex(/^[\d\s+()-]{0,25}$/, "Please enter a valid WhatsApp number."),
    instagram: username,
    tiktok: username,
    address: z.string().trim().max(300, "The address is too long."),
    mapsUrl: z.union([z.literal(""), z.url({ protocol: /^https$/, error: "Please paste the full Google Maps link, starting with https." })]),
  }),
};

export type ContentKey = keyof typeof CONTENT_SCHEMAS;
export type SiteContent = { [K in ContentKey]: z.infer<(typeof CONTENT_SCHEMAS)[K]> };

export const isContentKey = (value: unknown): value is ContentKey => typeof value === "string" && Object.hasOwn(CONTENT_SCHEMAS, value);

/** A blank line starts a new paragraph. */
export const toParagraphs = (text: string): string[] =>
  text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

export const DEFAULT_CONTENT: SiteContent = {
  announcement: {
    enabled: true,
    text: "The new collection is here. Discover pieces made to move with you.",
    shortText: "The new collection is here.",
    linkLabel: "Shop now",
  },
  hero: {
    slides: [
      { desktop: "/images/hero-letter-desktop.jpg", mobile: "/images/hero-letter-mobile.jpg", tone: "light" },
      { desktop: "/images/hero-1-desktop.jpg", mobile: "/images/hero-1-mobile.jpg", tone: "dark" },
      { desktop: "/images/hero-3-desktop.jpg", mobile: "/images/hero-3-mobile.jpg", tone: "dark" },
      { desktop: "/images/hero-4-desktop.jpg", mobile: "/images/hero-4-mobile.jpg", tone: "dark" },
    ],
  },
  ticker: { items: ["modern · feminine · quietly elegant", "made to move with you", "day to night", "feels like yourself", "new arrival"] },
  lookbook: {
    items: [
      { image: "/images/lookbook-3.jpg", caption: "Day to night · Fleur Lace Top" },
      { image: "/images/lookbook-4.jpg", caption: "Slow mornings · The Eden Set" },
    ],
  },
  about: {
    headerDesktop: "/images/about/header-desktop.jpg",
    headerMobile: "/images/about/header-mobile.jpg",
    intro:
      "Established in 2026, EMBODIED is a contemporary womenswear brand defined by modern femininity and understated elegance.",
    story: [
      "Through refined silhouettes, delicate embroidery, thoughtful embellishments, and subtle influences of local fabrics, the brand brings together contemporary design and artisanal craftsmanship.",
      "Rooted in individuality and a timeless approach to dressing, EMBODIED creates pieces that celebrate the modern woman through confidence, femininity, and effortless elegance.",
    ].join("\n\n"),
    photos: [
      { image: "/images/about/left.jpg", alt: "Woman wearing The Eden Set beside a brass wall lamp" },
      { image: "/images/about/center.jpg", alt: "Two women by a bed, one in The Eden Set and one in the Fleur Lace Top" },
      { image: "/images/about/right.jpg", alt: "Close-up of the lace shoulder on the Fleur Lace Top" },
    ],
  },
  help: {
    sizing:
      "Garment measurements per size. Some pieces are measured flat and others all the way around, as noted under each table.",
    contact:
      "Questions about sizing, an order or a return? Send us a message. If it's about an order, please include your order number.",
  },
  shippingInfo: SHIPPING_PAGE,
  terms: TERMS_PAGE,
  returnsInfo: RETURNS_PAGE,
  findUs: FIND_US_PAGE,
};
