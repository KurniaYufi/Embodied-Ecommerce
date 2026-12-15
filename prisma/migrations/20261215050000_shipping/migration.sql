-- AlterTable
ALTER TABLE "products" ADD COLUMN "weight" INTEGER;

-- AlterTable
ALTER TABLE "orders" ADD COLUMN "shipping_cost" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "shipping_courier" TEXT,
ADD COLUMN "shipping_etd" TEXT,
ADD COLUMN "shipping_area" TEXT;

-- CreateTable
CREATE TABLE "shipping_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "origin_id" INTEGER,
    "origin_label" TEXT,
    "couriers" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "default_weight" INTEGER NOT NULL,
    "fallback_rate" INTEGER NOT NULL,
    "fallback_rates" JSONB NOT NULL DEFAULT '{}',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipping_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipping_cache" (
    "key" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipping_cache_pkey" PRIMARY KEY ("key")
);
