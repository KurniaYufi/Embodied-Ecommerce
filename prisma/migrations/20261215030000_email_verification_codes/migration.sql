-- CreateTable
CREATE TABLE "email_verification_codes" (
    "email" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "email_verification_codes_pkey" PRIMARY KEY ("email")
);

-- Reset links used to be shown on screen to anyone. Invalidate every link handed out that way.
DELETE FROM "password_reset_tokens";
