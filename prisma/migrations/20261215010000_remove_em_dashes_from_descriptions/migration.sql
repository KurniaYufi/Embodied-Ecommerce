-- Brand copy does not use em dashes. REPLACE leaves descriptions edited in the admin untouched.
UPDATE "products" SET "description" = REPLACE("description", 'to the floor — made to pair', 'to the floor, made to pair') WHERE "slug" = 'monroe-pants';
UPDATE "products" SET "description" = REPLACE("description", 'skim the body — wear it', 'skim the body. Wear it') WHERE "slug" = 'fleur-lace-top';
