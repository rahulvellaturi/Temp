ALTER TABLE "documents" ADD COLUMN "isFavorite" BOOLEAN NOT NULL DEFAULT FALSE;

-- Only what is needed to recognise a card; the full number and security code are never sent or stored
CREATE TABLE "payment_methods" (
    "id" TEXT PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "nickname" TEXT NOT NULL,
    "lastFour" TEXT NOT NULL,
    "expiryMonth" INTEGER NOT NULL,
    "expiryYear" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
