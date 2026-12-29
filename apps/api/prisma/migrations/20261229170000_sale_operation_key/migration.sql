-- Az eladás ismétlésvédelme (TICKET-80): egy eladási szándék kulcsa stúdiónként egyszer szerepelhet.
-- `operation_hash`: a kérés tartalma; ugyanaz a kulcs más tartalommal nem használható fel.
-- A meglévő soroknál mindkettő üres, a NULL kulcsok nem ütköznek.
ALTER TABLE "payments" ADD COLUMN "operation_key" TEXT;
ALTER TABLE "payments" ADD COLUMN "operation_hash" TEXT;

CREATE UNIQUE INDEX "payments_studio_id_operation_key_key" ON "payments"("studio_id", "operation_key");
