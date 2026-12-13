import { prisma } from "@/lib/prisma";
import type { ParsedEvent, Eventstatus } from "@/lib/events";
import { GEWERKE, type ParsedBuchung, type Buchungsstatus } from "@/lib/buchungen";
import { mergeGewerke } from "@/lib/gewerke";
import {
  berechneFaelligkeit,
  type ParsedAufgabe,
  type Aufgabenstatus,
  type Nutzerrolle,
} from "@/lib/aufgaben";
import { berechneBudget, type BudgetKennzahlen } from "@/lib/budget";
import {
  berechneBuchungStatusAusZahlungen,
  berechneRestzahlungFaelligkeit,
  type ParsedZahlung,
  type Zahlungsstatus,
} from "@/lib/zahlungen";
import {
  ermittleDatumsauswirkung,
  type Datumsauswirkung,
} from "@/lib/datumsaenderung";
import {
  zaehleOffeneRechnungen,
  istPhysischesOriginal,
  type ParsedDokument,
  type OffeneRechnungInput,
} from "@/lib/dokumente";
import type { ParsedDienstleister } from "@/lib/dienstleister";
import type { ParsedKunde } from "@/lib/kunden";

export type OverviewEvent = {
  eventNr: number;
  bezeichnung: string;
  eventtyp: string;
  eventdatum: Date;
  gaestezahl: number;
  gesamtbudget: number;
  status: string;
  kundeName: string;
  kundeWiederkehrend: boolean;
};

export async function listEvents(): Promise<OverviewEvent[]> {
  const rows = await prisma.event.findMany({
    orderBy: [{ eventdatum: "asc" }],
    select: {
      eventNr: true,
      bezeichnung: true,
      eventtyp: true,
      eventdatum: true,
      gaestezahl: true,
      gesamtbudget: true,
      status: true,
      kunde: { select: { name: true, wiederkehrend: true } },
    },
  });
  return rows.map((row) => ({
    eventNr: row.eventNr,
    bezeichnung: row.bezeichnung,
    eventtyp: row.eventtyp,
    eventdatum: row.eventdatum,
    gaestezahl: row.gaestezahl,
    gesamtbudget: row.gesamtbudget,
    status: row.status,
    kundeName: row.kunde.name,
    kundeWiederkehrend: row.kunde.wiederkehrend,
  }));
}

export function getEvent(eventNr: number) {
  return prisma.event.findUnique({
    where: { eventNr },
    include: { kunde: true },
  });
}

/** BR3: Kennzahlen (geplant/verplant/ausgegeben/offen) fuer ein Event. */
export async function getEventBudget(
  eventNr: number,
): Promise<BudgetKennzahlen | null> {
  const event = await prisma.event.findUnique({
    where: { eventNr },
    select: {
      gesamtbudget: true,
      budgetFreigabe: true,
      buchungen: {
        select: {
          preis: true,
          status: true,
          istZusatzleistung: true,
          kundenFreigabe: true,
        },
      },
    },
  });
  if (!event) return null;
  return berechneBudget(event);
}

export function listKunden() {
  return prisma.kunde.findMany({ orderBy: { name: "asc" } });
}

export function createKunde(input: {
  name: string;
  kontakt: string | null;
  wiederkehrend: boolean;
}) {
  return prisma.kunde.create({ data: input });
}

export type KundeUebersicht = {
  kundeNr: number;
  name: string;
  kontakt: string | null;
  wiederkehrend: boolean;
  anzahlEvents: number;
};

/** F-008: Alle Kunden mit Kontakt, Kennzeichen "wiederkehrend" und Event-Anzahl. */
export async function listKundenUebersicht(): Promise<KundeUebersicht[]> {
  const rows = await prisma.kunde.findMany({
    orderBy: { name: "asc" },
    select: {
      kundeNr: true,
      name: true,
      kontakt: true,
      wiederkehrend: true,
      _count: { select: { events: true } },
    },
  });
  return rows.map((row) => ({
    kundeNr: row.kundeNr,
    name: row.name,
    kontakt: row.kontakt,
    wiederkehrend: row.wiederkehrend,
    anzahlEvents: row._count.events,
  }));
}

/** F-008: Einzelner Kunde fuer die Stammdatenseite. */
export function getKunde(kundeNr: number) {
  return prisma.kunde.findUnique({ where: { kundeNr } });
}

/** F-008: Stammdaten eines Kunden aktualisieren. */
export async function updateKunde(
  kundeNr: number,
  value: ParsedKunde,
): Promise<void> {
  await prisma.kunde.update({
    where: { kundeNr },
    data: {
      name: value.name,
      kontakt: value.kontakt,
      wiederkehrend: value.wiederkehrend,
    },
  });
}

export type KundeEventRow = {
  eventNr: number;
  bezeichnung: string;
  eventtyp: string;
  eventdatum: Date;
  status: string;
};

/** F-008: Events eines Kunden, in denen er übernommen ist. */
export async function listKundenEvents(
  kundeNr: number,
): Promise<KundeEventRow[]> {
  const rows = await prisma.event.findMany({
    where: { kundeNr },
    orderBy: [{ eventdatum: "desc" }],
    select: {
      eventNr: true,
      bezeichnung: true,
      eventtyp: true,
      eventdatum: true,
      status: true,
    },
  });
  return rows;
}

export async function createEvent(value: ParsedEvent): Promise<number> {
  const created = await prisma.event.create({
    data: {
      bezeichnung: value.bezeichnung,
      eventtyp: value.eventtyp,
      eventdatum: value.eventdatum,
      gaestezahl: value.gaestezahl,
      gesamtbudget: value.gesamtbudget,
      status: value.status,
      kunde:
        value.kundeNr !== null
          ? { connect: { kundeNr: value.kundeNr } }
          : {
              create: {
                name: value.kundeName,
                kontakt: value.kundeKontakt,
                wiederkehrend: value.kundeWiederkehrend,
              },
            },
    },
  });
  return created.eventNr;
}

export async function updateEvent(
  eventNr: number,
  value: ParsedEvent,
): Promise<void> {
  const data = {
    bezeichnung: value.bezeichnung,
    eventtyp: value.eventtyp,
    eventdatum: value.eventdatum,
    gaestezahl: value.gaestezahl,
    gesamtbudget: value.gesamtbudget,
    status: value.status,
  };

  if (value.kundeNr !== null) {
    await prisma.event.update({
      where: { eventNr },
      data: { ...data, kunde: { connect: { kundeNr: value.kundeNr } } },
    });
    return;
  }

  await prisma.event.update({
    where: { eventNr },
    data: {
      ...data,
      kunde: {
        update: {
          name: value.kundeName,
          kontakt: value.kundeKontakt,
          wiederkehrend: value.kundeWiederkehrend,
        },
      },
    },
  });
}

export type DatumsAenderungErgebnis =
  | { ok: true; auswirkung: Datumsauswirkung }
  | { ok: false; grund: string };

/**
 * F-009 / BR5: Eventdatum aendern. Nur erlaubt, solange das Event nicht
 * "Abgeschlossen" ist. Rechnerische Fristen werden mitverschoben: die
 * Faelligkeit der Restzahlung wird neu gesetzt (14 Tage vor dem neuen Datum);
 * "X Tage vor Event"-Termine und der Cutoff berechnen sich beim Lesen aus dem
 * Eventdatum. Feste Daten bleiben unveraendert.
 */
export async function aendereEventdatum(
  eventNr: number,
  neuesDatum: Date,
): Promise<DatumsAenderungErgebnis> {
  const event = await prisma.event.findUnique({
    where: { eventNr },
    select: { eventdatum: true, status: true },
  });
  if (!event) return { ok: false, grund: "Das Event wurde nicht gefunden." };
  if (event.status === "Abgeschlossen") {
    return {
      ok: false,
      grund: "Abgeschlossene Events können nicht verschoben werden.",
    };
  }

  const [aufgaben, zahlungen] = await Promise.all([
    prisma.aufgabe.findMany({
      where: { eventNr },
      select: { titel: true, tageVorEvent: true, faelligkeit: true },
    }),
    prisma.zahlung.findMany({
      where: { eventNr },
      select: { zahlungsart: true },
    }),
  ]);

  const auswirkung = ermittleDatumsauswirkung({
    eventdatumAlt: event.eventdatum,
    eventdatumNeu: neuesDatum,
    aufgaben,
    zahlungen,
  });

  const restzahlungFaellig = berechneRestzahlungFaelligkeit(neuesDatum);

  await prisma.$transaction([
    prisma.event.update({
      where: { eventNr },
      data: { eventdatum: neuesDatum },
    }),
    prisma.zahlung.updateMany({
      where: { eventNr, zahlungsart: "Restzahlung" },
      data: { faelligkeit: restzahlungFaellig },
    }),
  ]);

  return { ok: true, auswirkung };
}

export async function updateEventStatus(
  eventNr: number,
  status: Eventstatus,
): Promise<void> {
  await prisma.event.update({ where: { eventNr }, data: { status } });
}

export async function getEventStatus(
  eventNr: number,
): Promise<Eventstatus | null> {
  const event = await prisma.event.findUnique({
    where: { eventNr },
    select: { status: true },
  });
  return event ? (event.status as Eventstatus) : null;
}

export type DienstleisterUebersicht = {
  dienstleisterNr: number;
  name: string;
  kontakt: string | null;
  gewerke: string | null;
  bewertung: number | null;
  notiz: string | null;
  zahlungsbedingungen: string | null;
  stornobedingungen: string | null;
  anzahlBuchungen: number;
};

export async function listDienstleister(): Promise<DienstleisterUebersicht[]> {
  const rows = await prisma.dienstleister.findMany({
    orderBy: { name: "asc" },
    select: {
      dienstleisterNr: true,
      name: true,
      kontakt: true,
      gewerke: true,
      bewertung: true,
      notiz: true,
      zahlungsbedingungen: true,
      stornobedingungen: true,
      _count: { select: { buchungen: true } },
    },
  });
  return rows.map((row) => ({
    dienstleisterNr: row.dienstleisterNr,
    name: row.name,
    kontakt: row.kontakt,
    gewerke: row.gewerke,
    bewertung: row.bewertung,
    notiz: row.notiz,
    zahlungsbedingungen: row.zahlungsbedingungen,
    stornobedingungen: row.stornobedingungen,
    anzahlBuchungen: row._count.buchungen,
  }));
}

/**
 * F-007: Auswahlliste der Gewerke = Standard-Gewerke plus alle eigenen, die
 * bereits an Dienstleistern oder Buchungen vorkommen.
 */
export async function listGewerke(): Promise<string[]> {
  const [dienstleister, buchungen] = await Promise.all([
    prisma.dienstleister.findMany({ select: { gewerke: true } }),
    prisma.buchung.findMany({ select: { gewerk: true } }),
  ]);
  const eigene = [
    ...dienstleister.flatMap((d) => (d.gewerke ? d.gewerke.split(",") : [])),
    ...buchungen.map((b) => b.gewerk),
  ];
  return mergeGewerke(GEWERKE, eigene);
}

export type BuchungRow = {
  buchungNr: number;
  gewerk: string;
  vereinbarteLeistung: string;
  vereinbarteMenge: string | null;
  preis: number;
  status: string;
  dienstleisterNr: number;
  dienstleisterName: string;
  istZusatzleistung: boolean;
  kundenFreigabe: boolean;
};

export async function listBuchungen(eventNr: number): Promise<BuchungRow[]> {
  const rows = await prisma.buchung.findMany({
    where: { eventNr },
    orderBy: [{ gewerk: "asc" }, { buchungNr: "asc" }],
    select: {
      buchungNr: true,
      gewerk: true,
      vereinbarteLeistung: true,
      vereinbarteMenge: true,
      preis: true,
      status: true,
      dienstleisterNr: true,
      istZusatzleistung: true,
      kundenFreigabe: true,
      dienstleister: { select: { name: true } },
    },
  });
  return rows.map((row) => ({
    buchungNr: row.buchungNr,
    gewerk: row.gewerk,
    vereinbarteLeistung: row.vereinbarteLeistung,
    vereinbarteMenge: row.vereinbarteMenge,
    preis: row.preis,
    status: row.status,
    dienstleisterNr: row.dienstleisterNr,
    dienstleisterName: row.dienstleister.name,
    istZusatzleistung: row.istZusatzleistung,
    kundenFreigabe: row.kundenFreigabe,
  }));
}

export async function createBuchung(
  eventNr: number,
  value: ParsedBuchung,
): Promise<number> {
  const created = await prisma.buchung.create({
    data: {
      event: { connect: { eventNr } },
      gewerk: value.gewerk,
      vereinbarteLeistung: value.vereinbarteLeistung,
      vereinbarteMenge: value.vereinbarteMenge,
      preis: value.preis,
      status: value.status,
      istZusatzleistung: value.istZusatzleistung,
      kundenFreigabe: value.kundenFreigabe,
      dienstleister:
        value.dienstleisterNr !== null
          ? { connect: { dienstleisterNr: value.dienstleisterNr } }
          : {
              create: {
                name: value.dienstleisterName,
                kontakt: value.dienstleisterKontakt,
              },
            },
    },
  });
  return created.buchungNr;
}

export async function updateBuchungStatus(
  buchungNr: number,
  status: Buchungsstatus,
): Promise<void> {
  await prisma.buchung.update({ where: { buchungNr }, data: { status } });
}

export async function getBuchungStatus(
  buchungNr: number,
): Promise<Buchungsstatus | null> {
  const buchung = await prisma.buchung.findUnique({
    where: { buchungNr },
    select: { status: true },
  });
  return buchung ? (buchung.status as Buchungsstatus) : null;
}

/** Setzt die Kundenzustimmung fuer eine Zusatzleistung. */
export async function setBuchungKundenFreigabe(
  buchungNr: number,
  kundenFreigabe: boolean,
): Promise<void> {
  await prisma.buchung.update({ where: { buchungNr }, data: { kundenFreigabe } });
}

/** BR3: Inhaberin hebt die 100-%-Sperre fuer ein Event auf. */
export async function setBudgetFreigabe(
  eventNr: number,
  freigabe: boolean,
): Promise<void> {
  await prisma.event.update({
    where: { eventNr },
    data: { budgetFreigabe: freigabe, budgetFreigabeAm: freigabe ? new Date() : null },
  });
}

/** F-007: Legt einen Dienstleister mit den gepflegten Stammdaten an. */
export function createDienstleister(input: {
  name: string;
  kontakt: string | null;
  gewerke?: string | null;
  bewertung?: number | null;
  notiz?: string | null;
  zahlungsbedingungen?: string | null;
  stornobedingungen?: string | null;
}) {
  return prisma.dienstleister.create({ data: input });
}

/** F-007: Einzelner Dienstleister fuer die Stammdatenseite. */
export function getDienstleister(dienstleisterNr: number) {
  return prisma.dienstleister.findUnique({ where: { dienstleisterNr } });
}

/** F-007: Stammdaten eines Dienstleisters aktualisieren. */
export async function updateDienstleister(
  dienstleisterNr: number,
  value: ParsedDienstleister,
): Promise<void> {
  await prisma.dienstleister.update({
    where: { dienstleisterNr },
    data: {
      name: value.name,
      kontakt: value.kontakt,
      gewerke: value.gewerke,
      bewertung: value.bewertung,
      notiz: value.notiz,
      zahlungsbedingungen: value.zahlungsbedingungen,
      stornobedingungen: value.stornobedingungen,
    },
  });
}

export type DienstleisterBuchungRow = {
  buchungNr: number;
  eventNr: number;
  eventBezeichnung: string;
  eventdatum: Date;
  gewerk: string;
  vereinbarteLeistung: string;
  preis: number;
  status: string;
};

/** F-007: Buchungen eines Dienstleisters mit ihrem Event. */
export async function listDienstleisterBuchungen(
  dienstleisterNr: number,
): Promise<DienstleisterBuchungRow[]> {
  const rows = await prisma.buchung.findMany({
    where: { dienstleisterNr },
    orderBy: [{ buchungNr: "desc" }],
    select: {
      buchungNr: true,
      eventNr: true,
      gewerk: true,
      vereinbarteLeistung: true,
      preis: true,
      status: true,
      event: { select: { bezeichnung: true, eventdatum: true } },
    },
  });
  return rows.map((row) => ({
    buchungNr: row.buchungNr,
    eventNr: row.eventNr,
    eventBezeichnung: row.event.bezeichnung,
    eventdatum: row.event.eventdatum,
    gewerk: row.gewerk,
    vereinbarteLeistung: row.vereinbarteLeistung,
    preis: row.preis,
    status: row.status,
  }));
}

export function listNutzer() {
  return prisma.nutzer.findMany({ orderBy: { name: "asc" } });
}

export function createNutzer(input: { name: string; rolle: Nutzerrolle }) {
  return prisma.nutzer.create({ data: input });
}

export type AufgabeRow = {
  aufgabeNr: number;
  titel: string;
  art: string;
  faelligkeit: Date | null;
  tageVorEvent: number | null;
  status: string;
  verantwortlichNr: number | null;
  verantwortlichName: string | null;
  verantwortlichRolle: string | null;
};

/**
 * BR5: Ist tageVorEvent gesetzt, wird die Faelligkeit aus dem Eventdatum
 * berechnet; sonst gilt das fest gespeicherte Datum.
 */
export async function listAufgaben(eventNr: number): Promise<AufgabeRow[]> {
  const event = await prisma.event.findUnique({
    where: { eventNr },
    select: { eventdatum: true },
  });
  if (!event) return [];

  const rows = await prisma.aufgabe.findMany({
    where: { eventNr },
    orderBy: [{ aufgabeNr: "asc" }],
    select: {
      aufgabeNr: true,
      titel: true,
      art: true,
      faelligkeit: true,
      tageVorEvent: true,
      status: true,
      verantwortlichNr: true,
      verantwortlich: { select: { name: true, rolle: true } },
    },
  });

  return rows.map((row) => ({
    aufgabeNr: row.aufgabeNr,
    titel: row.titel,
    art: row.art,
    faelligkeit:
      row.tageVorEvent !== null
        ? berechneFaelligkeit(event.eventdatum, row.tageVorEvent)
        : row.faelligkeit,
    tageVorEvent: row.tageVorEvent,
    status: row.status,
    verantwortlichNr: row.verantwortlichNr,
    verantwortlichName: row.verantwortlich?.name ?? null,
    verantwortlichRolle: row.verantwortlich?.rolle ?? null,
  }));
}

export async function createAufgabe(
  eventNr: number,
  value: ParsedAufgabe,
): Promise<number> {
  const created = await prisma.aufgabe.create({
    data: {
      event: { connect: { eventNr } },
      titel: value.titel,
      art: value.art,
      faelligkeit: value.faelligkeit,
      tageVorEvent: value.tageVorEvent,
      status: value.status,
      verantwortlich:
        value.verantwortlichNr !== null
          ? { connect: { nutzerNr: value.verantwortlichNr } }
          : value.verantwortlichName
            ? {
                create: {
                  name: value.verantwortlichName,
                  rolle: value.verantwortlichRolle ?? "Helferin",
                },
              }
            : undefined,
    },
  });
  return created.aufgabeNr;
}

export async function updateAufgabeStatus(
  aufgabeNr: number,
  status: Aufgabenstatus,
): Promise<void> {
  await prisma.aufgabe.update({ where: { aufgabeNr }, data: { status } });
}

export async function getAufgabeStatus(
  aufgabeNr: number,
): Promise<Aufgabenstatus | null> {
  const aufgabe = await prisma.aufgabe.findUnique({
    where: { aufgabeNr },
    select: { status: true },
  });
  return aufgabe ? (aufgabe.status as Aufgabenstatus) : null;
}

export type ZahlungRow = {
  zahlungNr: number;
  buchungNr: number | null;
  richtung: string;
  zahlungsart: string;
  betrag: number;
  faelligkeit: Date | null;
  status: string;
  bezahltAm: Date | null;
};

export async function listZahlungen(eventNr: number): Promise<ZahlungRow[]> {
  const rows = await prisma.zahlung.findMany({
    where: { eventNr },
    orderBy: [{ faelligkeit: "asc" }, { zahlungNr: "asc" }],
    select: {
      zahlungNr: true,
      buchungNr: true,
      richtung: true,
      zahlungsart: true,
      betrag: true,
      faelligkeit: true,
      status: true,
      bezahltAm: true,
    },
  });
  return rows;
}

export type Zahlungsuebersicht = {
  /** Summe der eingehenden Zahlungen (Kunde an uns). */
  erwartetEingehend: number;
  /** Summe der bereits bezahlten eingehenden Zahlungen. */
  bezahltEingehend: number;
  /** Offene eingehende Zahlungen (Kunde schuldet noch). */
  offenEingehend: number;
  /** Summe der ausgehenden Zahlungen (wir an Dienstleister). */
  erwartetAusgehend: number;
  /** Summe der bereits bezahlten ausgehenden Zahlungen. */
  bezahltAusgehend: number;
  /** Offene ausgehende Zahlungen (wir schulden noch). */
  offenAusgehend: number;
  /** Anzahl der Zahlungen mit Status "offen". */
  anzahlOffen: number;
};

function summe(zahlen: ZahlungRow[]): number {
  return Math.round(zahlen.reduce((sum, z) => sum + z.betrag, 0) * 100) / 100;
}

export async function getZahlungsuebersicht(
  eventNr: number,
): Promise<Zahlungsuebersicht> {
  const zahlungen = await listZahlungen(eventNr);
  const eingehend = zahlungen.filter((z) => z.richtung === "eingehend");
  const ausgehend = zahlungen.filter((z) => z.richtung === "ausgehend");
  const bezahlt = (rows: ZahlungRow[]) =>
    rows.filter((z) => z.status === "bezahlt");

  return {
    erwartetEingehend: summe(eingehend),
    bezahltEingehend: summe(bezahlt(eingehend)),
    offenEingehend: summe(
      eingehend.filter((z) => z.status !== "bezahlt"),
    ),
    erwartetAusgehend: summe(ausgehend),
    bezahltAusgehend: summe(bezahlt(ausgehend)),
    offenAusgehend: summe(
      ausgehend.filter((z) => z.status !== "bezahlt"),
    ),
    anzahlOffen: zahlungen.filter((z) => z.status !== "bezahlt").length,
  };
}

/** true, wenn mindestens eine Anzahlung (eingehend) bezahlt ist. */
export async function istAnzahlungBezahlt(eventNr: number): Promise<boolean> {
  const anzahlung = await prisma.zahlung.findFirst({
    where: { eventNr, zahlungsart: "Anzahlung", status: "bezahlt" },
    select: { zahlungNr: true },
  });
  return anzahlung !== null;
}

/**
 * F-005/BR1: Ist die eingehende Anzahlung bezahlt, wandert das Event von
 * "Anfrage" nach "Planung". Nur vorwaerts – spaetere Status bleiben unberuehrt.
 */
async function befoerdereEventAufPlanung(eventNr: number): Promise<void> {
  await prisma.event.updateMany({
    where: { eventNr, status: "Anfrage" },
    data: { status: "Planung" },
  });
}

/**
 * "Eine Wahrheit" zwischen ausgehenden Zahlungen und Buchung:
 * Eine Buchung ist bezahlt, wenn sie mindestens eine ausgehende Zahlung hat
 * und alle ihre ausgehenden Zahlungen bezahlt sind. Sonst "geleistet".
 * Buchungen ohne ausgehende Zahlungen werden nicht verändert.
 */
async function syncBuchungStatusAusZahlungen(buchungNr: number): Promise<void> {
  const zahlungen = await prisma.zahlung.findMany({
    where: { buchungNr, richtung: "ausgehend" },
    select: { status: true },
  });
  const neuerStatus = berechneBuchungStatusAusZahlungen(zahlungen);
  if (neuerStatus === null) return;
  await prisma.buchung.update({
    where: { buchungNr },
    data: { status: neuerStatus },
  });
}

export async function createZahlung(
  eventNr: number,
  value: ParsedZahlung,
): Promise<number> {
  const created = await prisma.zahlung.create({
    data: {
      event: { connect: { eventNr } },
      buchung:
        value.buchungNr !== null
          ? { connect: { buchungNr: value.buchungNr } }
          : undefined,
      richtung: value.richtung,
      zahlungsart: value.zahlungsart,
      betrag: value.betrag,
      faelligkeit: value.faelligkeit,
      status: value.status,
      bezahltAm: value.status === "bezahlt" ? new Date() : null,
    },
  });
  if (value.buchungNr !== null) {
    await syncBuchungStatusAusZahlungen(value.buchungNr);
  }
  if (
    value.status === "bezahlt" &&
    value.richtung === "eingehend" &&
    value.zahlungsart === "Anzahlung"
  ) {
    await befoerdereEventAufPlanung(eventNr);
  }
  return created.zahlungNr;
}

export async function updateZahlungStatus(
  zahlungNr: number,
  status: Zahlungsstatus,
): Promise<void> {
  const zahlung = await prisma.zahlung.update({
    where: { zahlungNr },
    data: { status, bezahltAm: status === "bezahlt" ? new Date() : null },
  });
  if (zahlung.buchungNr !== null) {
    await syncBuchungStatusAusZahlungen(zahlung.buchungNr);
  }
  if (
    status === "bezahlt" &&
    zahlung.richtung === "eingehend" &&
    zahlung.zahlungsart === "Anzahlung"
  ) {
    await befoerdereEventAufPlanung(zahlung.eventNr);
  }
}

export async function getZahlungStatus(
  zahlungNr: number,
): Promise<Zahlungsstatus | null> {
  const zahlung = await prisma.zahlung.findUnique({
    where: { zahlungNr },
    select: { status: true },
  });
  return zahlung ? (zahlung.status as Zahlungsstatus) : null;
}

export type DokumentRow = {
  dokumentNr: number;
  buchungNr: number | null;
  /** Status der verknüpften Buchung, null ohne Buchung. */
  buchungStatus: string | null;
  /** Anzeigetext der verknüpften Buchung, null ohne Buchung. */
  buchungLabel: string | null;
  bezeichnung: string;
  dokumentart: string;
  ablageart: string;
  ablageort: string | null;
};

export async function listDokumente(eventNr: number): Promise<DokumentRow[]> {
  const rows = await prisma.dokument.findMany({
    where: { eventNr },
    orderBy: [{ dokumentNr: "asc" }],
    select: {
      dokumentNr: true,
      buchungNr: true,
      bezeichnung: true,
      dokumentart: true,
      ablageart: true,
      ablageort: true,
      buchung: {
        select: {
          status: true,
          gewerk: true,
          vereinbarteLeistung: true,
          dienstleister: { select: { name: true } },
        },
      },
    },
  });
  return rows.map((row) => ({
    dokumentNr: row.dokumentNr,
    buchungNr: row.buchungNr,
    buchungStatus: row.buchung?.status ?? null,
    buchungLabel: row.buchung
      ? `${row.buchung.dienstleister.name} · ${row.buchung.gewerk} · ${row.buchung.vereinbarteLeistung}`
      : null,
    bezeichnung: row.bezeichnung,
    dokumentart: row.dokumentart,
    ablageart: row.ablageart,
    ablageort: row.ablageort,
  }));
}

export type Dokumentuebersicht = {
  gesamt: number;
  offeneRechnungen: number;
  physischeOriginale: number;
};

export async function getDokumentuebersicht(
  eventNr: number,
): Promise<Dokumentuebersicht> {
  const dokumente = await listDokumente(eventNr);
  const offene: OffeneRechnungInput[] = dokumente.map((d) => ({
    dokumentart: d.dokumentart,
    buchungNr: d.buchungNr,
    buchungStatus: d.buchungStatus,
  }));
  return {
    gesamt: dokumente.length,
    offeneRechnungen: zaehleOffeneRechnungen(offene),
    physischeOriginale: dokumente.filter(istPhysischesOriginal).length,
  };
}

export async function createDokument(
  eventNr: number,
  value: ParsedDokument,
): Promise<number> {
  const created = await prisma.dokument.create({
    data: {
      event: { connect: { eventNr } },
      buchung:
        value.buchungNr !== null
          ? { connect: { buchungNr: value.buchungNr } }
          : undefined,
      bezeichnung: value.bezeichnung,
      dokumentart: value.dokumentart,
      ablageart: value.ablageart,
      ablageort: value.ablageort,
    },
  });
  return created.dokumentNr;
}
