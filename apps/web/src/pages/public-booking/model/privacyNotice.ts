/**
 * Az online foglaló adatkezelési tájékoztatója (`/adatkezeles`, TICKET-57). TERVEZET: a leírtak a
 * rendszer tényleges működését követik, de a végleges szöveget a Megrendelő adja, jogi
 * ellenőrzés után. Akkor `PRIVACY_NOTICE_IS_DRAFT` legyen `false`, így eltűnik a figyelmeztetés.
 */
export const PRIVACY_NOTICE_IS_DRAFT = true;

export interface PrivacyNoticeSection {
  title: string;
  paragraphs?: string[];
  items?: string[];
}

export const PRIVACY_NOTICE: PrivacyNoticeSection[] = [
  {
    title: 'Ki kezeli az adataidat?',
    paragraphs: [
      'Mozdulj az egészségedért! Non-Profit Kft., a Re-Form Stúdió üzemeltetője. Kérdéseddel vagy kéréseddel a stúdió recepcióját keresheted.',
    ],
  },
  {
    title: 'Milyen adatokat kezelünk a foglaláshoz?',
    items: [
      'név, e-mail cím és telefonszám;',
      'a választott kezelés, az időpont és a foglalás állapota;',
      'a megjegyzés, ha írsz ilyet (egészségügyi adatot ne adj meg benne);',
      'ha van nálunk bérleted: a bérlet neve, a fennmaradó alkalmak és a lejárat.',
    ],
  },
  {
    title: 'Mire használjuk?',
    items: [
      'a foglalásod rögzítésére, módosítására és lemondására;',
      'a foglalással kapcsolatos e-mailekre: visszaigazolás, emlékeztető, módosítás, lemondás, várólistás ajánlat és belépőkód;',
      'a bérleted alkalmainak nyilvántartására.',
    ],
    paragraphs: ['Hírlevelet és ajánlatot csak külön hozzájárulással küldünk, és bármikor leiratkozhatsz róla.'],
  },
  {
    title: 'Kik segítenek a működtetésben?',
    items: [
      'Supabase: adatbázis és dokumentumtárolás;',
      'Render: a foglalási rendszer kiszolgálója;',
      'Cloudflare: a weboldal kiszolgálása;',
      'SendPulse: e-mailek küldése.',
    ],
  },
  {
    title: 'Milyen jogaid vannak?',
    paragraphs: [
      'Kérheted, hogy tájékoztassunk a rólad tárolt adatokról, adjunk hozzáférést, javítsuk, töröljük vagy korlátozzuk őket, vagy adjuk át hordozható formában. Tiltakozhatsz az adatkezelés ellen, és visszavonhatod a hozzájárulásodat.',
      'Panaszt a Nemzeti Adatvédelmi és Információszabadság Hatóságnál (NAIH) tehetsz.',
    ],
  },
];
