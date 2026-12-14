-- AlterTable
ALTER TABLE "products" ADD COLUMN     "images" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "size_chart" JSONB;

-- Replace the demo catalog with the first womenswear collection.
-- Order history keeps its product name/price snapshot (order_items.product_id is set to NULL).
DELETE FROM "products";
DELETE FROM "sizes";

INSERT INTO "sizes" ("label", "sort_order", "updated_at") VALUES
  ('S-M', 1, CURRENT_TIMESTAMP),
  ('M-L', 2, CURRENT_TIMESTAMP);

INSERT INTO "categories" ("name", "slug", "updated_at")
VALUES ('Women', 'women', CURRENT_TIMESTAMP)
ON CONFLICT ("slug") DO NOTHING;

INSERT INTO "products" ("category_id", "slug", "name", "description", "price", "gradient", "stock", "image", "images", "size_chart", "is_bestseller", "is_new", "created_at", "updated_at")
SELECT c."id", v."slug", v."name", v."description", v."price", 'from-stone-200 to-stone-400', 10, v."image", v."images", v."size_chart", false, true, v."created_at", CURRENT_TIMESTAMP
FROM (VALUES
  (
    'the-eden-set',
    'The Eden Set',
    'A two-piece in soft champagne: a camisole with floral embroidered lace cups, thin straps and a tie front, paired with an asymmetric midi skirt layered with a sheer overlay at the hip. Wear it together, or style each piece on its own.',
    750000,
    '/images/products/the-eden-set/01.jpg',
    ARRAY['/images/products/the-eden-set/02.jpg', '/images/products/the-eden-set/03.jpg', '/images/products/the-eden-set/04.jpg', '/images/products/the-eden-set/05.jpg', '/images/products/the-eden-set/06.jpg'],
    NULL::jsonb,
    CURRENT_TIMESTAMP - INTERVAL '2 seconds'
  ),
  (
    'monroe-pants',
    'Monroe Pants',
    'Ivory wide-leg trousers with a fluid, satin-like drape, finished with a deep scalloped black lace hem. They sit at the waist and fall straight to the floor — made to pair with the Fleur Lace Top.',
    500000,
    '/images/products/monroe-pants/01.jpg',
    ARRAY['/images/products/monroe-pants/02.jpg', '/images/products/monroe-pants/03.jpg', '/images/products/monroe-pants/04.jpg'],
    NULL::jsonb,
    CURRENT_TIMESTAMP - INTERVAL '1 second'
  ),
  (
    'fleur-lace-top',
    'Fleur Lace Top',
    'A fitted black top with a sheer floral lace yoke that frames the neckline and falls into soft cap sleeves. Gently ruched at the centre front and cut to skim the body — wear it with the Monroe Pants for evening, or with denim by day.',
    350000,
    '/images/products/fleur-lace-top/01.jpg',
    ARRAY['/images/products/fleur-lace-top/02.jpg', '/images/products/fleur-lace-top/03.jpg', '/images/products/fleur-lace-top/04.jpg'],
    '[{"size":"S-M","bust":38,"waist":26,"length":56},{"size":"M-L","bust":40,"waist":28,"length":57}]'::jsonb,
    CURRENT_TIMESTAMP
  )
) AS v("slug", "name", "description", "price", "image", "images", "size_chart", "created_at")
CROSS JOIN (SELECT "id" FROM "categories" WHERE "slug" = 'women') AS c;

INSERT INTO "product_size" ("product_id", "size_id")
SELECT p."id", s."id" FROM "products" p CROSS JOIN "sizes" s;
