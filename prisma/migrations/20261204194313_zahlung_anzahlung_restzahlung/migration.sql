-- CreateTable
CREATE TABLE "Zahlung" (
    "zahlungNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventNr" INTEGER NOT NULL,
    "buchungNr" INTEGER,
    "richtung" TEXT NOT NULL,
    "zahlungsart" TEXT NOT NULL,
    "betrag" REAL NOT NULL DEFAULT 0,
    "faelligkeit" DATETIME,
    "status" TEXT NOT NULL DEFAULT 'offen',
    "bezahltAm" DATETIME,
    CONSTRAINT "Zahlung_eventNr_fkey" FOREIGN KEY ("eventNr") REFERENCES "Event" ("eventNr") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Zahlung_buchungNr_fkey" FOREIGN KEY ("buchungNr") REFERENCES "Buchung" ("buchungNr") ON DELETE SET NULL ON UPDATE CASCADE
);
