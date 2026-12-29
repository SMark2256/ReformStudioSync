-- A Reformer-bérletek és a napijegy a Reformer Pilatesre szólnak (TICKET-78, Márk döntése,
-- 2026-12-29). Eddig nem volt szolgáltatásuk, ezért bármelyik kezelésre levonhatók voltak.
-- Csak a még hozzárendelés nélküli sablonokat érinti, ismételve sem változtat mást. Az eladott
-- bérletek nem módosulnak.
UPDATE "pass_templates" pt
SET "service_id" = s."id"
FROM "services" s
WHERE pt."service_id" IS NULL
  AND s."studio_id" = pt."studio_id"
  AND s."name" = 'Reformer Pilates'
  AND pt."name" IN (
    '1 Alkalmas Napijegy',
    '5 Alkalmas Reformer Bérlet',
    '10 Alkalmas Reformer Bérlet',
    'Havi Korlátlan Reformer Bérlet'
  );
