-- AlterTable
ALTER TABLE "product_size" ADD COLUMN     "stock" INTEGER NOT NULL DEFAULT 0;

-- Only the total was known so far, so it is divided evenly over the sizes. The shop can correct it in admin.
UPDATE "product_size" ps
SET "stock" = split.total / split.n + CASE WHEN split.rn <= split.total % split.n THEN 1 ELSE 0 END
FROM (
  SELECT link."id",
         GREATEST(p."stock", 0) AS total,
         (COUNT(*) OVER (PARTITION BY link."product_id"))::int AS n,
         (ROW_NUMBER() OVER (PARTITION BY link."product_id" ORDER BY s."sort_order", s."id"))::int AS rn
  FROM "product_size" link
  JOIN "products" p ON p."id" = link."product_id"
  JOIN "sizes" s ON s."id" = link."size_id"
) split
WHERE split."id" = ps."id";
