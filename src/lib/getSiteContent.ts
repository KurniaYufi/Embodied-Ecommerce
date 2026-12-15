import { cache } from "react";
import { prisma } from "@/lib/prisma";
import { CONTENT_SCHEMAS, DEFAULT_CONTENT, isContentKey, type SiteContent } from "@/lib/siteContent";

/** The saved website content, with the default for every section that was never saved. */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const rows = await prisma.siteContent.findMany();
  const saved = rows.flatMap(({ key, data }) => {
    if (!isContentKey(key)) return [];
    const parsed = CONTENT_SCHEMAS[key].safeParse(data);
    return parsed.success ? [[key, parsed.data]] : [];
  });
  return { ...DEFAULT_CONTENT, ...Object.fromEntries(saved) };
});
