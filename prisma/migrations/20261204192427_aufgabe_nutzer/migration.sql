-- CreateTable
CREATE TABLE "Nutzer" (
    "nutzerNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "rolle" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Aufgabe" (
    "aufgabeNr" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "eventNr" INTEGER NOT NULL,
    "titel" TEXT NOT NULL,
    "art" TEXT NOT NULL DEFAULT 'Aufgabe',
    "faelligkeit" DATETIME,
    "tageVorEvent" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'offen',
    "verantwortlichNr" INTEGER,
    CONSTRAINT "Aufgabe_eventNr_fkey" FOREIGN KEY ("eventNr") REFERENCES "Event" ("eventNr") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Aufgabe_verantwortlichNr_fkey" FOREIGN KEY ("verantwortlichNr") REFERENCES "Nutzer" ("nutzerNr") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "_EventToNutzer" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL,
    CONSTRAINT "_EventToNutzer_A_fkey" FOREIGN KEY ("A") REFERENCES "Event" ("eventNr") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "_EventToNutzer_B_fkey" FOREIGN KEY ("B") REFERENCES "Nutzer" ("nutzerNr") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateIndex
CREATE UNIQUE INDEX "_EventToNutzer_AB_unique" ON "_EventToNutzer"("A", "B");

-- CreateIndex
CREATE INDEX "_EventToNutzer_B_index" ON "_EventToNutzer"("B");
