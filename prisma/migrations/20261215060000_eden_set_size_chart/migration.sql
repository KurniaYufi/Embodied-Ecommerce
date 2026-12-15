-- Measurements supplied by the shop, in cm. Widths are the full circumference.
UPDATE "products" SET "size_chart" = '{
  "basis": "around",
  "rows": [
    {"part": "Top", "size": "S-M", "bust": 82, "waist": 67, "length": 50},
    {"part": "Top", "size": "M-L", "bust": 88, "waist": 73, "length": 51},
    {"part": "Skirt", "size": "S-M", "waist": 80, "hip": 95, "length": 80, "lengthMin": 65},
    {"part": "Skirt", "size": "M-L", "waist": 86, "hip": 101, "length": 81, "lengthMin": 66}
  ]
}'::jsonb WHERE "slug" = 'the-eden-set';
