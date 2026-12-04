import { prisma } from "@/lib/prisma";
import type { ParsedEvent, Eventstatus } from "@/lib/events";
import type { ParsedBuchung, Buchungsstatus } from "@/lib/buchungen";
import {
  berechneFaelligkeit,
  type ParsedAufgabe,
  type Aufgabenstatus,
  type Nutzerrolle,
} from "@/lib/aufgaben";
import { berechneBudget, type BudgetKennzahlen } from "@/lib/budget";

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

export async function updateEventStatus(
  eventNr: number,
  status: Eventstatus,
): Promise<void> {
  await prisma.event.update({ where: { eventNr }, data: { status } });
}

export function listDienstleister() {
  return prisma.dienstleister.findMany({ orderBy: { name: "asc" } });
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

export function createDienstleister(input: {
  name: string;
  kontakt: string | null;
}) {
  return prisma.dienstleister.create({ data: input });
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
