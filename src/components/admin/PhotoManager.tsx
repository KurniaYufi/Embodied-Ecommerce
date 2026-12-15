"use client";

import { useState } from "react";
import { uploadProductPhoto } from "@/app/actions/products";
import { ChevronLeftIcon, ChevronRightIcon, PhotoIcon, TrashIcon } from "@/components/Icons";
import { MAX_PRODUCT_PHOTOS, PHOTO_TYPES } from "@/lib/productForm";
import { uploadPhoto } from "./uploadPhoto";

type Props = {
  /** In display order; the first one is the main photo. */
  photos: string[];
  onChange: (update: (photos: string[]) => string[]) => void;
  onUploaded: (url: string) => void;
  /** Photos that are still being sent. */
  uploading: number;
  onUploadingChange: (update: (count: number) => number) => void;
};

const SMALL_BUTTON = "inline-flex h-9 w-9 items-center justify-center hover:bg-sunken disabled:opacity-25 disabled:hover:bg-transparent";

export default function PhotoManager({ photos, onChange, onUploaded, uploading, onUploadingChange }: Props) {
  const [errors, setErrors] = useState<string[]>([]);
  const room = MAX_PRODUCT_PHOTOS - photos.length - uploading;

  const addFiles = async (files: File[]) => {
    const accepted = files.slice(0, room);
    const problems = files.length > room ? [`You can add up to ${MAX_PRODUCT_PHOTOS} photos. The extra ones were skipped.`] : [];
    setErrors([]);
    onUploadingChange((count) => count + accepted.length);
    // One by one, so the photos keep the order they were chosen in.
    for (const file of accepted) {
      const result = await uploadPhoto(file, uploadProductPhoto);
      if (result.success) {
        onUploaded(result.url);
        onChange((current) => [...current, result.url]);
      } else {
        problems.push(result.error);
      }
      onUploadingChange((count) => count - 1);
    }
    setErrors(problems);
  };

  const move = (index: number, by: number) =>
    onChange((current) => {
      const next = [...current];
      const [photo] = next.splice(index, 1);
      next.splice(index + by, 0, photo);
      return next;
    });

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo, index) => (
          <li key={photo} className="border border-line bg-surface">
            <div className="relative aspect-[3/4] bg-sunken">
              {/* eslint-disable-next-line @next/next/no-img-element -- upload preview */}
              <img src={photo} alt={`Photo ${index + 1}`} className="h-full w-full object-cover" />
              {index === 0 && <span className="absolute top-2 left-2 bg-ink px-2 py-1 text-xs text-paper">Main photo</span>}
            </div>
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => move(index, -1)} disabled={index === 0} aria-label={`Move photo ${index + 1} earlier`} title="Move earlier" className={SMALL_BUTTON}>
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onChange((current) => current.filter((url) => url !== photo))}
                aria-label={`Remove photo ${index + 1}`}
                title="Remove"
                className={`${SMALL_BUTTON} text-danger`}
              >
                <TrashIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === photos.length - 1}
                aria-label={`Move photo ${index + 1} later`}
                title="Move later"
                className={SMALL_BUTTON}
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
        {Array.from({ length: uploading }, (_, i) => (
          <li key={`uploading-${i}`} className="skeleton flex aspect-[3/4] items-center justify-center text-sm text-muted">
            Uploading…
          </li>
        ))}
        {room > 0 && (
          <li>
            <label className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 border border-dashed border-line-strong bg-surface p-2 text-center text-sm hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
              <PhotoIcon className="h-7 w-7 text-muted" />
              Add photos
              <input
                type="file"
                accept={PHOTO_TYPES.join(",")}
                multiple
                className="sr-only"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  if (files.length > 0) addFiles(files);
                }}
              />
            </label>
          </li>
        )}
      </ul>
      <p className="field-hint">You can choose several photos at once. Use the arrows to change the order. Upright photos look best.</p>
      {errors.length > 0 && (
        <ul role="alert" className="field-error">
          {errors.map((error) => (
            <li key={error}>{error}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
