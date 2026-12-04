# docs/architecture.md · Kleist Events

Festgehaltene Projekt-Einrichtung nach `AGENTS.md`. Diese Datei beschreibt die getroffene Stack-Wahl und wie das Projekt aufgesetzt wird. Sie ergänzt `docs/backlog.md` (Feature-Reihenfolge) und `docs/decisions.md` (Design-Richtung, entsteht mit dem ersten Feature).

## Projekt in einem Satz

Eine Verwaltungs-App für Sabine Kleist, die Events (Tagungen, Weihnachtsfeiern, Hochzeiten usw.) plant und dabei Kunden, Dienstleister, Buchungen, Zahlungen, Aufgaben und Dokumente je Event an einer Stelle im Blick behält.

## Gewählter Stack

| Baustein | Wahl | Warum |
|---|---|---|
| Framework | Next.js (App Router) | Vorgabe aus `AGENTS.md`. App Router für Server Components und spätere Server Actions. |
| Sprache | TypeScript (strict) | Typen für Datenmodell und Regeln, weniger Laufzeitfehler. |
| Verzeichnislayout | kein `src/`, Alias `@/*` | Schlankes Layout, Importe ab Repo-Root. |
| UI | Tailwind CSS v4 | Vorgabe aus `AGENTS.md`. CSS-first, kein `tailwind.config.js`. |
| Datenbank | SQLite (lokale Datei) | Vorgabe aus `AGENTS.md`, kein Server, reicht für eine Einzelplatz-App. |
| ORM | Prisma 7 | Vorgabe aus `AGENTS.md`. `prisma-client`-Generator (ESM) + SQLite-Treiber-Adapter. |
| Start | `npm run dev` auf Port 3000 | Vorgabe aus `AGENTS.md`. |

## Verzeichnisse

```
app/                 Oberfläche (App Router): layout.tsx, page.tsx, globals.css,
                     icon.svg, not-found.tsx, error.tsx, loading.tsx
lib/prisma.ts        Zentrale Prisma-Client-Instanz (mit better-sqlite3-Adapter)
prisma/schema.prisma Datenmodell (Start leer, wächst mit den Features)
prisma.config.ts     Prisma-7-Konfiguration (Schema, Migrationen, Datenquelle)
generated/prisma/    Von `prisma generate` erzeugter Client (nicht einchecken)
docs/                backlog.md, architecture.md, decisions.md
.env.example         Vorlage für die lokale Konfiguration (.env ist nicht versioniert)
```

## Aufsetz-Befehle

```bash
# 1. Abhängigkeiten installieren
npm install

# 2. Prisma-Client erzeugen und erste Migration anlegen
npx prisma generate
npx prisma migrate dev --name init

# 3. Dev-Server starten
npm run dev   # http://localhost:3000
```

## Setup-Status

- `npm install` erledigt: 380 Pakete, `package-lock.json` liegt vor.
- Install-Skripte freigegeben (`better-sqlite3` Native-Build, Prisma-Engines) und `npm rebuild` ausgeführt; `better-sqlite3` antwortet auf einen In-Memory-Test.
- `npx prisma generate` erzeugt den Client nach `generated/prisma`.
- `npx prisma migrate dev --name init` legt `prisma/dev.db` an (Schema noch leer).
- `npx next build` läuft sauber durch (Typen und Lint ohne Fehler).

Hinweis: Der Dev-Server läuft; `http://localhost:3000/` antwortet mit `200` und zeigt die Startseite. Der Produktions-Build (`npx next build`) läuft ebenfalls fehlerfrei durch.

## Wichtige Entscheidungen

- **ESM durchgehend**: `package.json` hat `"type": "module"`, Prisma 7 ist ESM-first. `tsconfig` nutzt `module: ESNext` und `moduleResolution: bundler`.
- **SQLite über Treiber-Adapter**: Prisma 7 verbindet SQLite über `@prisma/adapter-better-sqlite3`. Der Client wird in `lib/prisma.ts` einmal erzeugt und im Dev-Modus global gehalten, damit Hot-Reload keine Verbindungen häuft.
- **Datenbankdatei**: `prisma/dev.db` (siehe `.env`, `DATABASE_URL`). Nicht versioniert, nicht von Hand ändern – Schemaänderungen nur über `npx prisma migrate dev`.
- **Generierter Client**: `generated/` wird nicht eingecheckt (siehe `.gitignore`).
- **Kein eigener Setup-Backlog-Punkt**: Projekt-Setup und Layout sind laut `AGENTS.md` kein Feature; die sichtbare Gestaltung entsteht mit dem ersten Feature (F-001) und wird dann in `docs/decisions.md` festgehalten.

## Vorhandene Dateien

`SPEC.md`, `AGENTS.md`, `README.md` und `docs/backlog.md` wurden nicht verändert. Neu angelegt wurden nur Dateien, die vorher nicht existierten: Konfiguration, App-Router-Dateien, `prisma/`, `lib/prisma.ts`, `.env.example` sowie `docs/architecture.md` und `docs/decisions.md`.
