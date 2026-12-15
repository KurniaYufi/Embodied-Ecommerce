import { PHOTO_TYPES } from "@/lib/productForm";
import { MAX_UPLOAD_BYTES, shrinkImage } from "@/lib/shrinkImage";

type UploadResult = { success: true; url: string } | { success: false; error: string };

/** Checks and shrinks a chosen photo, then sends it. Problems come back as a message that names the file. */
export async function uploadPhoto(file: File, action: (data: FormData) => Promise<UploadResult>): Promise<UploadResult> {
  const fail = (error: string): UploadResult => ({ success: false, error });
  if (!PHOTO_TYPES.includes(file.type)) return fail(`${file.name} is not a JPG, PNG or WEBP photo.`);
  const image = await shrinkImage(file);
  if (image.size > MAX_UPLOAD_BYTES) return fail(`${file.name} is too large.`);
  const data = new FormData();
  data.set("photo", image);
  try {
    const result = await action(data);
    return result.success ? result : fail(`${file.name}: ${result.error}`);
  } catch {
    return fail(`${file.name} could not be uploaded. Check your connection and try again.`);
  }
}
