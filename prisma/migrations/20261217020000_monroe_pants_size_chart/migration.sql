-- Measurements supplied by the shop, in cm. Widths are the full circumference; the waist is elastic.
UPDATE "products" SET "size_chart" = '{
  "basis": "around",
  "rows": [
    {"size": "S-M", "waist": 80, "waistMin": 70, "hip": 100, "length": 98},
    {"size": "M-L", "waist": 86, "waistMin": 76, "hip": 106, "length": 100}
  ]
}'::jsonb WHERE "slug" = 'monroe-pants';
