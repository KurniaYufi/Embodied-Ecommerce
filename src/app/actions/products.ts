"use server";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { FORBIDDEN, isAdmin } from "@/lib/authz";
import { GRADIENTS } from "@/lib/gradients";
import { prisma } from "@/lib/prisma";
import { MAX_PRODUCT_PHOTOS, PHOTO_TYPES, sortSizeLabels } from "@/lib/productForm";
import { parseSizeChart } from "@/lib/sizeChart";
import { deleteUpload, isUpload, saveUpload } from "@/lib/uploads";

export type ActionResult = { success: true } | { success: false; error: string };

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Deletes photo files that nothing shows anymore. Past orders keep the photo of what was bought. */
async function deleteUnusedPhotos(urls: string[]): Promise<void> {
  for (const url of urls.filter(isUpload)) {
    const [products, orderItems] = await Promise.all([
      prisma.product.count({ where: { OR: [{ image: url }, { images: { has: url } }] } }),
      prisma.orderItem.count({ where: { image: url } }),
    ]);
    if (products + orderItems === 0) await deleteUpload(url);
  }
}

/** Stores one photo straight away. It belongs to a product once the form is saved. */
export async function uploadProductPhoto(formData: FormData): Promise<{ success: true; url: string } | { success: false; error: string }> {
  if (!(await isAdmin())) return FORBIDDEN;
  const photo = formData.get("photo");
  if (!(photo instanceof File) || photo.size === 0) return { success: false, error: "Please choose a photo." };
  if (!PHOTO_TYPES.includes(photo.type)) return { success: false, error: "Please use a JPG, PNG or WEBP photo." };
  return { success: true, url: await saveUpload(photo, "products") };
}

/** Cleans up photos that were uploaded in a form that was closed without saving them. */
export async function discardProductPhotos(urls: unknown): Promise<void> {
  if (!(await isAdmin())) return;
  const parsed = z.array(z.string().max(500)).max(50).safeParse(urls);
  if (parsed.success) await deleteUnusedPhotos(parsed.data.filter((url) => url.includes("/products/")));
}

const wholeNumber = (message: string, min: number, max: number) => z.number({ error: message }).int(message).min(min, message).max(max, message);

const productSchema = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(1, "Please enter a product name.").max(255, "The product name is too long."),
  description: z.string().trim().min(1, "Please enter a description.").max(5000, "The description is too long."),
  categoryId: z.number().int().positive().nullable(),
  price: wholeNumber("Please enter a valid price.", 0, 1_000_000_000),
  /** Null keeps the current number, so orders placed while the form was open still count. */
  stock: wholeNumber("Please enter a valid stock number.", 0, 1_000_000).nullable(),
  weight: wholeNumber("The weight must be between 1 and 50.000 gram, or empty.", 1, 50_000).nullable(),
  gradient: z.string().refine((value) => Object.hasOwn(GRADIENTS, value), "Please choose a background colour."),
  isBestseller: z.boolean(),
  isNew: z.boolean(),
  photos: z.array(z.string().max(500)).max(MAX_PRODUCT_PHOTOS, `You can add up to ${MAX_PRODUCT_PHOTOS} photos.`),
  sizes: z.array(z.string().trim().min(1).max(20, "A size name can have up to 20 characters.")).max(20, "That is too many sizes."),
  sizeChart: z.unknown(),
});

export async function saveProduct(input: unknown): Promise<ActionResult> {
  if (!(await isAdmin())) return FORBIDDEN;
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0].message };
  const { id, stock, photos: photoList, sizes: sizeList, sizeChart, ...fields } = parsed.data;
  if (!id && stock === null) return { success: false, error: "Please enter a valid stock number." };

  const existing = id ? await prisma.product.findUnique({ where: { id } }) : null;
  if (id && !existing) return { success: false, error: "This product no longer exists." };

  const slug = slugify(fields.name);
  if (!slug) return { success: false, error: "The product name needs letters or numbers." };
  const sameSlug = await prisma.product.findUnique({ where: { slug } });
  if (sameSlug && sameSlug.id !== id) return { success: false, error: "A product with this name already exists." };

  const before = existing ? [existing.image, ...existing.images].filter((url): url is string => Boolean(url)) : [];
  const photos = [...new Set(photoList)];
  if (!photos.every((url) => before.includes(url) || isUpload(url))) {
    return { success: false, error: "One of the photos can't be used. Please upload it again." };
  }

  const chart = parseSizeChart(sizeChart);
  const data = {
    ...fields,
    ...(stock === null ? {} : { stock }),
    slug,
    image: photos[0] ?? null,
    images: photos.slice(1),
    sizeChart: chart ? (chart as Prisma.InputJsonObject) : Prisma.DbNull,
  };
  const sizes = [...new Set(sizeList)];

  await prisma.$transaction(async (tx) => {
    const known = (await tx.size.findMany({ orderBy: { sortOrder: "asc" } })).map((size) => size.label);
    const added = sizes.filter((label) => !known.includes(label));
    if (added.length > 0) {
      for (const [sortOrder, label] of sortSizeLabels([...known, ...added]).entries()) {
        await tx.size.upsert({ where: { label }, update: { sortOrder }, create: { label, sortOrder } });
      }
    }
    const sizeIds = await tx.size.findMany({ where: { label: { in: sizes } }, select: { id: true } });
    const product = id ? await tx.product.update({ where: { id }, data }) : await tx.product.create({ data });
    await tx.productSize.deleteMany({ where: { productId: product.id } });
    await tx.productSize.createMany({ data: sizeIds.map((size) => ({ productId: product.id, sizeId: size.id })) });
    // A size no product uses anymore, for example a typing mistake, disappears from the list of choices.
    await tx.size.deleteMany({ where: { products: { none: {} } } });
  });

  await deleteUnusedPhotos(before.filter((url) => !photos.includes(url)));
  revalidatePath("/", "layout");
  return { success: true };
}

export async function deleteProduct(id: number): Promise<ActionResult> {
  if (!(await isAdmin())) return FORBIDDEN;
  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return { success: false, error: "This product was already deleted." };
  await prisma.product.delete({ where: { id } });
  await deleteUnusedPhotos([product.image, ...product.images].filter((url): url is string => Boolean(url)));
  revalidatePath("/", "layout");
  return { success: true };
}
