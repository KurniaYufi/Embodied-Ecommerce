-- Stock counted by the shop on 17 December 2026.
UPDATE "product_size" ps
SET "stock" = counted.stock
FROM (VALUES
  ('the-eden-set', 'S-M', 9),
  ('the-eden-set', 'M-L', 11),
  ('fleur-lace-top', 'S-M', 9),
  ('fleur-lace-top', 'M-L', 12),
  ('monroe-pants', 'S-M', 10),
  ('monroe-pants', 'M-L', 12)
) AS counted(slug, size, stock)
JOIN "products" p ON p."slug" = counted.slug
JOIN "sizes" s ON s."label" = counted.size
WHERE ps."product_id" = p."id" AND ps."size_id" = s."id";

-- The product total is always the sum of its sizes.
UPDATE "products" p
SET "stock" = totals.stock
FROM (SELECT "product_id", SUM("stock")::int AS stock FROM "product_size" GROUP BY "product_id") totals
WHERE totals."product_id" = p."id";
