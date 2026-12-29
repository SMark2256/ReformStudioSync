-- A foglalási levelek a kimenő sorba kerülnek (TICKET-57). `expires_at`: eddig van értelme
-- kiküldeni a levelet (pl. emlékeztető a kezdésig). A meglévő soroknál üres, azok nem járnak le.
ALTER TABLE "message_logs" ADD COLUMN "expires_at" TIMESTAMP(3);
