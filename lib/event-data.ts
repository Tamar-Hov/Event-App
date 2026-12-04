import { prisma } from "@/lib/prisma";
import type { ParsedEvent, Eventstatus } from "@/lib/events";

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
