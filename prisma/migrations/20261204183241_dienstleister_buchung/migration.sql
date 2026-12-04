-- CreateTable
CREATE TABLE "Dienstleister" (
    "dienstleisterNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "kontakt" TEXT,
    "gewerke" TEXT,
    "bewertung" INTEGER,
    "notiz" TEXT,
    "zahlungsbedingungen" TEXT,
    "stornobedingungen" TEXT
);

-- CreateTable
CREATE TABLE "Buchung" (
    "buchungNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventNr" INTEGER NOT NULL,
    "dienstleisterNr" INTEGER NOT NULL,
    "gewerk" TEXT NOT NULL,
    "vereinbarteLeistung" TEXT NOT NULL,
    "vereinbarteMenge" TEXT,
    "preis" REAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'angefragt',
    CONSTRAINT "Buchung_eventNr_fkey" FOREIGN KEY ("eventNr") REFERENCES "Event" ("eventNr") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Buchung_dienstleisterNr_fkey" FOREIGN KEY ("dienstleisterNr") REFERENCES "Dienstleister" ("dienstleisterNr") ON DELETE RESTRICT ON UPDATE CASCADE
);
