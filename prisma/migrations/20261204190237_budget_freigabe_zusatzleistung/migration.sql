-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Buchung" (
    "buchungNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventNr" INTEGER NOT NULL,
    "dienstleisterNr" INTEGER NOT NULL,
    "gewerk" TEXT NOT NULL,
    "vereinbarteLeistung" TEXT NOT NULL,
    "vereinbarteMenge" TEXT,
    "preis" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'angefragt',
    "istZusatzleistung" BOOLEAN NOT NULL DEFAULT false,
    "kundenFreigabe" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Buchung_eventNr_fkey" FOREIGN KEY ("eventNr") REFERENCES "Event" ("eventNr") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Buchung_dienstleisterNr_fkey" FOREIGN KEY ("dienstleisterNr") REFERENCES "Dienstleister" ("dienstleisterNr") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Buchung" ("buchungNr", "dienstleisterNr", "eventNr", "gewerk", "preis", "status", "vereinbarteLeistung", "vereinbarteMenge") SELECT "buchungNr", "dienstleisterNr", "eventNr", "gewerk", "preis", "status", "vereinbarteLeistung", "vereinbarteMenge" FROM "Buchung";
DROP TABLE "Buchung";
ALTER TABLE "new_Buchung" RENAME TO "Buchung";
CREATE TABLE "new_Event" (
    "eventNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kundeNr" INTEGER NOT NULL,
    "bezeichnung" TEXT NOT NULL,
    "eventtyp" TEXT NOT NULL,
    "eventdatum" DATETIME NOT NULL,
    "gaestezahl" INTEGER NOT NULL DEFAULT 0,
    "gesamtbudget" REAL NOT NULL DEFAULT 0,
    "budgetFreigabe" BOOLEAN NOT NULL DEFAULT false,
    "budgetFreigabeAm" DATETIME,
    "nachgespraechGefuehrt" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'Anfrage',
    CONSTRAINT "Event_kundeNr_fkey" FOREIGN KEY ("kundeNr") REFERENCES "Kunde" ("kundeNr") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Event" ("bezeichnung", "eventNr", "eventdatum", "eventtyp", "gaestezahl", "gesamtbudget", "kundeNr", "nachgespraechGefuehrt", "status") SELECT "bezeichnung", "eventNr", "eventdatum", "eventtyp", "gaestezahl", "gesamtbudget", "kundeNr", "nachgespraechGefuehrt", "status" FROM "Event";
DROP TABLE "Event";
ALTER TABLE "new_Event" RENAME TO "Event";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
