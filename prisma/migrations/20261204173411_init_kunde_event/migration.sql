-- CreateTable
CREATE TABLE "Kunde" (
    "kundeNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "kontakt" TEXT,
    "wiederkehrend" BOOLEAN NOT NULL DEFAULT false
);

-- CreateTable
CREATE TABLE "Event" (
    "eventNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kundeNr" INTEGER NOT NULL,
    "bezeichnung" TEXT NOT NULL,
    "eventtyp" TEXT NOT NULL,
    "eventdatum" DATETIME NOT NULL,
    "gaestezahl" INTEGER NOT NULL DEFAULT 0,
    "gesamtbudget" REAL NOT NULL DEFAULT 0,
    "nachgespraechGefuehrt" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'Anfrage',
    CONSTRAINT "Event_kundeNr_fkey" FOREIGN KEY ("kundeNr") REFERENCES "Kunde" ("kundeNr") ON DELETE RESTRICT ON UPDATE CASCADE
);
