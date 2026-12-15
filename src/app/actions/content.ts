"use server";

import { revalidatePath } from "next/cache";
import { FORBIDDEN, isAdmin } from "@/lib/authz";
import { prisma } from "@/lib/prisma";
import { PHOTO_TYPES } from "@/lib/productForm";
import { CONTENT_SCHEMAS, isContentKey } from "@/lib/siteContent";
import { deleteUpload, isUpload, saveUpload } from "@/lib/uploads";

export type ActionResult = { success: true } | { success: false; error: string };

const IMAGE_FIELDS = ["desktop", "mobile", "image", "headerDesktop", "headerMobile"];

/** Every photo address used anywhere in a section. */
function findImages(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(findImages);
  if (typeof value !== "object" || value === null) return [];
  return Object.entries(value).flatMap(([field, child]) =>
    typeof child === "string" ? (IMAGE_FIELDS.includes(field) && child ? [child] : []) : findImages(child),
  );
}

export async function uploadSitePhoto(formData: FormData): Promise<{ success: true; url: string } | { success: false; error: string }> {
  if (!(await isAdmin())) return FORBIDDEN;
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return { success: false, error: "Please choose a photo." };
  if (!PHOTO_TYPES.includes(photo.type)) return { success: false, error: "Please use a JPG, PNG or WEBP photo." };
  return { success: true, url: await saveUpload(photo, "site") };
}

export async function saveSiteContent(key: unknown, input: unknown): Promise<ActionResult> {
  if (!(await isAdmin())) return FORBIDDEN;
  if (!isContentKey(key)) return { success: false, error: "Unknown section." };
  const parsed = CONTENT_SCHEMAS[key].safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };

  const data = parsed.data;
  if (!findImages(data).every((url) => isUpload(url) || /^\/images\/[\w./-]+$/.test(url))) {
    return { success: false, error: "One of the photos can't be used. Please upload it again." };
  }

  const previous = await prisma.siteContent.findUnique({ where: { key } });
  await prisma.siteContent.upsert({ where: { key }, update: { data }, create: { key, data } });

  // Remove uploaded photos that were just replaced, unless another section still shows them.
  const inUse = new Set((await prisma.siteContent.findMany()).flatMap((row) => findImages(row.data)));
  for (const url of findImages(previous?.data).filter((url) => isUpload(url) && !inUse.has(url))) await deleteUpload(url);

  revalidatePath("/", "layout");
  return { success: true };
}
