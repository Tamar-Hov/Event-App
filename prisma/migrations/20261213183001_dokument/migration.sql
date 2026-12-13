-- CreateTable
CREATE TABLE "Dokument" (
    "dokumentNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventNr" INTEGER NOT NULL,
    "buchungNr" INTEGER,
    "bezeichnung" TEXT NOT NULL,
    "dokumentart" TEXT NOT NULL,
    "ablageart" TEXT NOT NULL,
    "ablageort" TEXT,
    CONSTRAINT "Dokument_eventNr_fkey" FOREIGN KEY ("eventNr") REFERENCES "Event" ("eventNr") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Dokument_buchungNr_fkey" FOREIGN KEY ("buchungNr") REFERENCES "Buchung" ("buchungNr") ON DELETE SET NULL ON UPDATE CASCADE
);
