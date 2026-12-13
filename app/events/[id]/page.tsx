import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getEvent,
  getEventBudget,
  getZahlungsuebersicht,
  istAnzahlungBezahlt,
  listAufgaben,
  listBuchungen,
  listDokumente,
  listKunden,
  listZahlungen,
} from "@/lib/event-data";
import {
  EVENTSTATUS,
  EVENTSTATUS_LABEL,
  type Eventstatus,
} from "@/lib/events";
import {
  pruefeBuchungsfrist,
  type Buchungsstatus,
} from "@/lib/buchungen";
import {
  AUFGABENSTATUS_LABEL,
  AUFGABENSTATUS,
  sortiereAufgaben,
  pruefeFrist,
} from "@/lib/aufgaben";
import {
  ZAHLUNGSART_LABEL,
  ZAHLUNGSRICHTUNG_LABEL,
  pruefeZahlungsfrist,
  type Zahlungsart,
  type Zahlungsrichtung,
} from "@/lib/zahlungen";
import {
  istPhysischesOriginal,
  istRechnungOffen,
  originalHinweis,
  sortiereDokumente,
  zaehleOffeneRechnungen,
} from "@/lib/dokumente";
import { formatDate, formatDateLong, formatEuro, formatNumber } from "@/lib/format";
import { EventForm } from "@/app/components/EventForm";
import { DatumAendernForm } from "@/app/components/DatumAendernForm";
import { StatusBadge } from "@/app/components/StatusBadge";
import { BuchungStatusBadge } from "@/app/components/BuchungStatusBadge";
import { AufgabenStatusBadge } from "@/app/components/AufgabenStatusBadge";
import { BudgetCard } from "@/app/components/BudgetCard";
import { ZahlungStatusBadge } from "@/app/components/ZahlungStatusBadge";
import { BuchungStatusWechsel } from "@/app/components/BuchungStatusWechsel";
import { DokumentartBadge } from "@/app/components/DokumentartBadge";
import { AblageartBadge } from "@/app/components/AblageartBadge";
import { updateEventAction, updateStatusAction } from "@/app/events/actions";
import { changeEventDateAction } from "@/app/events/datum-actions";
import { ermittleDatumsauswirkung } from "@/lib/datumsaenderung";
import {
  setKundenFreigabeAction,
  updateBuchungStatusAction,
} from "@/app/events/buchung-actions";
import { updateAufgabeStatusAction } from "@/app/events/aufgabe-actions";
import { updateZahlungStatusAction } from "@/app/events/zahlung-actions";

export const dynamic = "force-dynamic";

function toDateInputValue(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export default async function EventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    gespeichert?: string;
    buchung?: string;
    aufgabe?: string;
    zahlung?: string;
    dokument?: string;
    datumGeaendert?: string;
    vorher?: string;
  }>;
}) {
  const { id } = await params;
  const {
    gespeichert,
    buchung,
    aufgabe,
    zahlung,
    dokument,
    datumGeaendert,
    vorher,
  } = await searchParams;

  const eventNr = Number(id);
  if (!Number.isInteger(eventNr) || eventNr <= 0) notFound();

  const event = await getEvent(eventNr);
  if (!event) notFound();

  const [
    kunden,
    buchungen,
    budget,
    aufgabenRoh,
    zahlungen,
    anzahlungBezahlt,
    dokumenteRoh,
  ] = await Promise.all([
    listKunden(),
    listBuchungen(eventNr),
    getEventBudget(eventNr),
    listAufgaben(eventNr),
    listZahlungen(eventNr),
    istAnzahlungBezahlt(eventNr),
    listDokumente(eventNr),
  ]);

  const aufgaben = sortiereAufgaben(aufgabenRoh);
  const dokumente = sortiereDokumente(dokumenteRoh);
  const offeneRechnungen = zaehleOffeneRechnungen(
    dokumenteRoh.map((d) => ({
      dokumentart: d.dokumentart,
      buchungNr: d.buchungNr,
      buchungStatus: d.buchungStatus,
    })),
  );
  const physischeOriginale = dokumenteRoh.filter(istPhysischesOriginal).length;
  const zahlungsuebersicht = await getZahlungsuebersicht(eventNr);

  const update = updateEventAction.bind(null, eventNr);
  const setStatus = updateStatusAction.bind(null, eventNr);
  const changeDate = changeEventDateAction.bind(null, eventNr);
  const status = event.status as Eventstatus;

  const datumAuswirkung =
    datumGeaendert && vorher
      ? ermittleDatumsauswirkung({
          eventdatumAlt: new Date(`${vorher}T00:00:00`),
          eventdatumNeu: event.eventdatum,
          aufgaben: aufgabenRoh.map((a) => ({
            titel: a.titel,
            tageVorEvent: a.tageVorEvent,
            faelligkeit: a.faelligkeit,
          })),
          zahlungen: zahlungen.map((z) => ({ zahlungsart: z.zahlungsart })),
        })
      : null;

  const frist = pruefeBuchungsfrist(
    event.eventdatum,
    buchungen.map((b) => ({
      buchungNr: b.buchungNr,
      dienstleisterName: b.dienstleisterName,
      status: b.status as Buchungsstatus,
    })),
  );

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link
        href="/"
        className="text-sm font-medium text-muted transition hover:text-accent"
      >
        ← Zurück zur Übersicht
      </Link>

      {gespeichert ? (
        <p
          className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
          role="status"
        >
          Änderungen gespeichert.
        </p>
      ) : null}

      {buchung ? (
        <p
          className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
          role="status"
        >
          Buchung gespeichert.
        </p>
      ) : null}

      {aufgabe ? (
        <p
          className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
          role="status"
        >
          Aufgabe gespeichert.
        </p>
      ) : null}

      {zahlung ? (
        <p
          className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
          role="status"
        >
          Zahlung gespeichert.
        </p>
      ) : null}

      {dokument ? (
        <p
          className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
          role="status"
        >
          Dokument abgelegt.
        </p>
      ) : null}

      {datumAuswirkung ? (
        <section className="mt-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
          <p className="text-sm font-medium text-success" role="status">
            Datum geändert.
          </p>

          {datumAuswirkung.verschiebungen.length > 0 ? (
            <div className="mt-4">
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                Automatisch mitverschoben
              </h3>
              <ul className="mt-2 space-y-1 text-sm">
                {datumAuswirkung.verschiebungen.map((v) => (
                  <li
                    key={v.bezeichnung}
                    className="flex flex-wrap justify-between gap-2 border-b border-border/60 py-1 last:border-b-0"
                  >
                    <span>{v.bezeichnung}</span>
                    <span className="tabular-nums text-muted">
                      {formatDate(v.alt)} →{" "}
                      <span className="text-foreground">{formatDate(v.neu)}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          <div className="mt-4">
            <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
              Hinweise
            </h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted">
              {datumAuswirkung.hinweise.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-accent">
            Event #{event.eventNr}
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight">
            {event.bezeichnung}
          </h1>
          <p className="mt-2 text-muted">{formatDateLong(event.eventdatum)}</p>
        </div>
        <StatusBadge status={status} />
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-3">
        <Summary label="Kunde" value={event.kunde.name} />
        <Summary label="Gäste" value={formatNumber(event.gaestezahl)} />
        <Summary label="Geplantes Budget" value={formatEuro(event.gesamtbudget)} />
      </dl>

      {budget ? <BudgetCard eventNr={eventNr} budget={budget} /> : null}

      <section className="mt-6 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-medium text-muted">Status schnell ändern</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {EVENTSTATUS.map((option) => {
            const active = option === status;
            return (
              <form key={option} action={setStatus}>
                <input type="hidden" name="status" value={option} />
                <button
                  type="submit"
                  disabled={active}
                  className={
                    active
                      ? "rounded-full bg-foreground px-4 py-1.5 text-xs font-medium text-background"
                      : "rounded-full border border-border px-4 py-1.5 text-xs font-medium transition hover:border-accent hover:text-accent"
                  }
                >
                  {EVENTSTATUS_LABEL[option]}
                </button>
              </form>
            );
          })}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-border bg-surface p-5">
        <h2 className="text-sm font-medium text-muted">Datum ändern</h2>
        {status === "Abgeschlossen" ? (
          <p className="mt-3 text-sm text-muted">
            Abgeschlossene Events können nicht verschoben werden.
          </p>
        ) : (
          <>
            <p className="mt-2 text-sm text-muted">
              Beim Verschieben werden rechnerische Fristen (Restzahlung, Cutoff,
              „X Tage vor Event“) automatisch mitgezogen. Feste Termine und
              andere Zahlungen bleiben unverändert. Es wird keine Nachricht nach
              außen gesendet.
            </p>
            <DatumAendernForm
              action={changeDate}
              aktuellesDatum={toDateInputValue(event.eventdatum)}
            />
          </>
        )}
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Dienstleister &amp; Buchungen
            </h2>
            <p className="mt-1 text-sm text-muted">
              Alle gebuchten Dienstleister müssen spätestens 21 Tage vor dem
              Event schriftlich bestätigt sein.
            </p>
          </div>
          <Link
            href={`/events/${eventNr}/buchungen/neu`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
          >
            <span aria-hidden>+</span> Buchung hinzufügen
          </Link>
        </div>

        <FristHinweis
          zustand={frist.zustand}
          frist={frist.frist}
          tageBisFrist={frist.tageBisFrist}
          offene={frist.offene}
        />

        {!anzahlungBezahlt ? (
          <p
            className="mt-4 rounded-lg bg-accent-soft px-4 py-3 text-sm text-accent"
            role="status"
          >
            Noch keine bezahlte Anzahlung. Buchungen ab Status „zugesagt“
            brauchen die Anzahlung von 30 %; ohne Anzahlung keine verbindliche
            Buchung.
          </p>
        ) : null}

        {buchungen.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-xl text-accent">
              ✶
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">
              Noch keine Dienstleister gebucht
            </h3>
            <p className="mt-2 max-w-md text-sm text-muted">
              Füge den ersten Dienstleister mit Gewerk, Leistung und Preis
              hinzu.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Gewerk</th>
                  <th className="px-5 py-3 font-medium">Dienstleister</th>
                  <th className="px-5 py-3 font-medium">Leistung</th>
                  <th className="px-5 py-3 text-right font-medium">Preis</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {buchungen.map((b) => (
                  <tr
                    key={b.buchungNr}
                    className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                  >
                    <td className="px-5 py-4 font-medium">{b.gewerk}</td>
                    <td className="px-5 py-4">{b.dienstleisterName}</td>
                    <td className="px-5 py-4 text-muted">
                      {b.vereinbarteLeistung}
                      {b.vereinbarteMenge ? (
                        <span className="block text-xs text-muted/80">
                          {b.vereinbarteMenge}
                        </span>
                      ) : null}
                      {b.istZusatzleistung ? (
                        <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
                          Zusatzleistung
                        </span>
                      ) : null}
                    </td>
                    <td className="px-5 py-4 text-right tabular-nums">
                      {formatEuro(b.preis)}
                    </td>
                    <td className="px-5 py-4">
                      <BuchungStatusBadge status={b.status} />
                      {b.istZusatzleistung ? (
                        <form
                          action={setKundenFreigabeAction.bind(
                            null,
                            eventNr,
                            b.buchungNr,
                          )}
                          className="mt-2"
                        >
                          <input
                            type="hidden"
                            name="kundenFreigabe"
                            value={b.kundenFreigabe ? "0" : "1"}
                          />
                          <button
                            type="submit"
                            className={
                              b.kundenFreigabe
                                ? "rounded-full bg-success-soft px-2.5 py-0.5 text-[11px] font-medium text-success"
                                : "rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent"
                            }
                            title="Kundenzustimmung für diese Zusatzleistung umschalten"
                          >
                            {b.kundenFreigabe
                              ? "Kunde hat zugestimmt"
                              : "Kundenzustimmung offen"}
                          </button>
                        </form>
                      ) : null}
                      <BuchungStatusWechsel
                        action={updateBuchungStatusAction.bind(
                          null,
                          eventNr,
                          b.buchungNr,
                        )}
                        aktuellerStatus={b.status}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Aufgaben &amp; Termine
            </h2>
            <p className="mt-1 text-sm text-muted">
              Aufgaben mit Fälligkeit und Verantwortlicher. Termine wie
              Begehung, Briefing oder Eventtag sind Aufgaben der Art „Termin“.
            </p>
          </div>
          <Link
            href={`/events/${eventNr}/aufgaben/neu`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
          >
            <span aria-hidden>+</span> Aufgabe hinzufügen
          </Link>
        </div>

        {aufgaben.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-xl text-accent">
              ✶
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">
              Noch keine Aufgaben
            </h3>
            <p className="mt-2 max-w-md text-sm text-muted">
              Lege die erste Aufgabe oder einen Termin mit Fälligkeit und
              verantwortlicher Person an.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Titel</th>
                  <th className="px-5 py-3 font-medium">Art</th>
                  <th className="px-5 py-3 font-medium">Verantwortlich</th>
                  <th className="px-5 py-3 font-medium">Fälligkeit</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {aufgaben.map((a) => {
                  const frist = pruefeFrist({
                    faelligkeit: a.faelligkeit,
                    status: a.status,
                  });
                  const istTermin = a.art === "Termin";
                  return (
                    <tr
                      key={a.aufgabeNr}
                      className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                    >
                      <td className="px-5 py-4">
                        <span className="font-medium">{a.titel}</span>
                        {a.tageVorEvent !== null ? (
                          <span className="mt-1 block text-xs text-muted">
                            {a.tageVorEvent} Tage vor dem Event
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={
                            istTermin
                              ? "rounded-full bg-info-soft px-2.5 py-1 text-xs font-medium text-info"
                              : "rounded-full bg-surface-muted px-2.5 py-1 text-xs font-medium text-muted"
                          }
                        >
                          {a.art}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {a.verantwortlichName ?? "—"}
                        {a.verantwortlichRolle ? (
                          <span className="block text-xs text-muted/80">
                            {a.verantwortlichRolle}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 tabular-nums">
                        {a.faelligkeit ? (
                          <span
                            className={
                              frist.zustand === "ueberfaellig"
                                ? "font-medium text-danger"
                                : ""
                            }
                          >
                            {formatDate(a.faelligkeit)}
                            {frist.zustand === "ueberfaellig" ? (
                              <span className="block text-xs">
                                überfällig
                              </span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-muted">ohne Datum</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <AufgabenStatusBadge status={a.status} />
                        <div className="mt-2 flex flex-wrap gap-1">
                          {AUFGABENSTATUS.map((option) => {
                            if (option === a.status) return null;
                            const setAufgabeStatus =
                              updateAufgabeStatusAction.bind(
                                null,
                                eventNr,
                                a.aufgabeNr,
                              );
                            return (
                              <form key={option} action={setAufgabeStatus}>
                                <input
                                  type="hidden"
                                  name="status"
                                  value={option}
                                />
                                <button
                                  type="submit"
                                  title={`Status auf „${AUFGABENSTATUS_LABEL[option]}“ setzen`}
                                  className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent"
                                >
                                  {AUFGABENSTATUS_LABEL[option]}
                                </button>
                              </form>
                            );
                          })}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Zahlungen
            </h2>
            <p className="mt-1 text-sm text-muted">
              Anzahlung 30 % nach Bestätigung, Restzahlung 14 Tage vor dem
              Event. Eingehende Zahlungen kommen vom Kunden, ausgehende gehen an
              Dienstleister.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/events/${eventNr}/zahlungen/neu?art=Anzahlung`}
              className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
            >
              <span aria-hidden>+</span> Anzahlung (30 %)
            </Link>
            <Link
              href={`/events/${eventNr}/zahlungen/neu?art=Restzahlung`}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:border-accent hover:text-accent"
            >
              Restzahlung
            </Link>
            <Link
              href={`/events/${eventNr}/zahlungen/neu`}
              className="inline-flex items-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium transition hover:border-accent hover:text-accent"
            >
              Andere Zahlung
            </Link>
          </div>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-4">
          <Kennzahl
            label="Eingehend geplant"
            value={formatEuro(zahlungsuebersicht.erwartetEingehend)}
          />
          <Kennzahl
            label="Vom Kunden erhalten"
            value={formatEuro(zahlungsuebersicht.bezahltEingehend)}
          />
          <Kennzahl
            label="Noch offen (Kunde)"
            value={formatEuro(zahlungsuebersicht.offenEingehend)}
            muted
          />
          <Kennzahl
            label="Offen (Dienstleister)"
            value={formatEuro(zahlungsuebersicht.offenAusgehend)}
            muted
          />
        </dl>

        {zahlungen.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-xl text-accent">
              ✶
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">
              Noch keine Zahlungen
            </h3>
            <p className="mt-2 max-w-md text-sm text-muted">
              Lege die Anzahlung an, sobald der Kunde bestätigt hat. Ohne
              Anzahlung ist keine verbindliche Dienstleisterbuchung möglich.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Art</th>
                  <th className="px-5 py-3 font-medium">Richtung</th>
                  <th className="px-5 py-3 text-right font-medium">Betrag</th>
                  <th className="px-5 py-3 font-medium">Fälligkeit</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {zahlungen.map((z) => {
                  const frist = pruefeZahlungsfrist({
                    faelligkeit: z.faelligkeit,
                    status: z.status,
                  });
                  return (
                    <tr
                      key={z.zahlungNr}
                      className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                    >
                      <td className="px-5 py-4 font-medium">
                        {ZAHLUNGSART_LABEL[z.zahlungsart as Zahlungsart] ??
                          z.zahlungsart}
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {ZAHLUNGSRICHTUNG_LABEL[
                          z.richtung as Zahlungsrichtung
                        ] ?? z.richtung}
                      </td>
                      <td className="px-5 py-4 text-right tabular-nums">
                        {formatEuro(z.betrag)}
                      </td>
                      <td className="px-5 py-4 tabular-nums">
                        {z.faelligkeit ? (
                          <span
                            className={
                              frist.zustand === "ueberfaellig"
                                ? "font-medium text-danger"
                                : ""
                            }
                          >
                            {formatDate(z.faelligkeit)}
                            {frist.zustand === "ueberfaellig" ? (
                              <span className="block text-xs">überfällig</span>
                            ) : null}
                          </span>
                        ) : (
                          <span className="text-muted">ohne Datum</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <ZahlungStatusBadge status={z.status} />
                        <div className="mt-2 flex flex-wrap gap-1">
                          {z.status !== "bezahlt" ? (
                            <form
                              action={updateZahlungStatusAction.bind(
                                null,
                                eventNr,
                                z.zahlungNr,
                              )}
                            >
                              <input type="hidden" name="status" value="bezahlt" />
                              <button
                                type="submit"
                                className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent"
                              >
                                Als bezahlt markieren
                              </button>
                            </form>
                          ) : (
                            <form
                              action={updateZahlungStatusAction.bind(
                                null,
                                eventNr,
                                z.zahlungNr,
                              )}
                            >
                              <input type="hidden" name="status" value="offen" />
                              <button
                                type="submit"
                                className="rounded-full border border-border px-2.5 py-0.5 text-[11px] font-medium text-muted transition hover:border-accent hover:text-accent"
                              >
                                Wieder auf offen
                              </button>
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight">
              Dokumente
            </h2>
            <p className="mt-1 text-sm text-muted">
              Verträge, Angebote, Bestätigungen und Rechnungen am Event.
              Physische Originale sind mit Ablageort vermerkt.
            </p>
          </div>
          <Link
            href={`/events/${eventNr}/dokumente/neu`}
            className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-contrast transition hover:brightness-110"
          >
            <span aria-hidden>+</span> Dokument hinzufügen
          </Link>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-3">
          <Kennzahl
            label="Dokumente"
            value={formatNumber(dokumenteRoh.length)}
          />
          <Kennzahl
            label="Offene Rechnungen"
            value={formatNumber(offeneRechnungen)}
            muted={offeneRechnungen === 0}
          />
          <Kennzahl
            label="Physische Originale"
            value={formatNumber(physischeOriginale)}
            muted={physischeOriginale === 0}
          />
        </dl>

        {offeneRechnungen > 0 ? (
          <p
            className="mt-4 rounded-lg bg-accent-soft px-4 py-3 text-sm text-accent"
            role="status"
          >
            {offeneRechnungen} offene{" "}
            {offeneRechnungen === 1 ? "Rechnung" : "Rechnungen"}: die zugehörige
            Buchung ist noch nicht bezahlt.
          </p>
        ) : null}

        {dokumenteRoh.length === 0 ? (
          <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-xl text-accent">
              ✶
            </div>
            <h3 className="mt-4 font-display text-lg font-semibold">
              Noch keine Dokumente
            </h3>
            <p className="mt-2 max-w-md text-sm text-muted">
              Lege Verträge, Angebote, Bestätigungen und Rechnungen hier ab –
              digital oder als physisches Original mit Ablageort.
            </p>
          </div>
        ) : (
          <div className="mt-6 overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 font-medium">Bezeichnung</th>
                  <th className="px-5 py-3 font-medium">Art</th>
                  <th className="px-5 py-3 font-medium">Ablage</th>
                  <th className="px-5 py-3 font-medium">Zuordnung</th>
                </tr>
              </thead>
              <tbody>
                {dokumente.map((d) => {
                  const istRechnung = d.dokumentart === "Rechnung";
                  const offen = istRechnungOffen({
                    dokumentart: d.dokumentart,
                    buchungNr: d.buchungNr,
                    buchungStatus: d.buchungStatus,
                  });
                  const rechnungOhneZuordnung = istRechnung && d.buchungNr === null;
                  const original = originalHinweis(d);
                  return (
                    <tr
                      key={d.dokumentNr}
                      className="border-b border-border/60 transition last:border-0 hover:bg-surface-muted/60"
                    >
                      <td className="px-5 py-4">
                        <span className="font-medium">{d.bezeichnung}</span>
                        {istRechnung ? (
                          <span
                            className={
                              rechnungOhneZuordnung
                                ? "mt-1 block text-[11px] font-medium text-muted"
                                : offen
                                  ? "mt-1 inline-flex items-center rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent"
                                  : "mt-1 inline-flex items-center rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-medium text-success"
                            }
                          >
                            {rechnungOhneZuordnung
                              ? "Ohne Zuordnung"
                              : offen
                                ? "Offen"
                                : "Bezahlt"}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-4">
                        <DokumentartBadge dokumentart={d.dokumentart} />
                      </td>
                      <td className="px-5 py-4">
                        <AblageartBadge ablageart={d.ablageart} />
                        <span className="mt-1 block text-xs text-muted">
                          {d.ablageort ?? "ohne Ablageort"}
                        </span>
                        {original ? (
                          <span className="mt-1 block text-[11px] font-medium text-accent">
                            {original}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-5 py-4 text-muted">
                        {d.buchungLabel ?? "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="mt-12">
        <h2 className="font-display text-2xl font-semibold tracking-tight">
          Event-Daten
        </h2>
        <div className="mt-6">
          <EventForm
            action={update}
            initialValues={{
              kundeNr: String(event.kundeNr),
              kundeName: event.kunde.name,
              kundeKontakt: event.kunde.kontakt ?? "",
              kundeWiederkehrend: event.kunde.wiederkehrend,
              bezeichnung: event.bezeichnung,
              eventtyp: event.eventtyp,
              eventdatum: toDateInputValue(event.eventdatum),
              gaestezahl: String(event.gaestezahl),
              gesamtbudget: String(event.gesamtbudget),
              status,
            }}
            kunden={kunden.map((k) => ({ kundeNr: k.kundeNr, name: k.name }))}
            submitLabel="Änderungen speichern"
            cancelHref="/"
            datumFest
          />
        </div>
      </div>
    </main>
  );
}

function FristHinweis({
  zustand,
  frist,
  tageBisFrist,
  offene,
}: {
  zustand: "erfuellt" | "offen" | "bald" | "ueberfaellig";
  frist: Date;
  tageBisFrist: number;
  offene: { buchungNr: number; dienstleisterName: string; status: Buchungsstatus }[];
}) {
  if (offene.length === 0 && zustand === "erfuellt") {
    return (
      <p
        className="mt-6 rounded-lg bg-success-soft px-4 py-3 text-sm text-success"
        role="status"
      >
        Alle Dienstleister sind schriftlich bestätigt.
      </p>
    );
  }

  if (zustand === "ueberfaellig") {
    return (
      <div
        className="mt-6 rounded-lg bg-danger-soft px-4 py-3 text-sm text-danger"
        role="alert"
      >
        <p className="font-medium">
          Frist überschritten: {offene.length}{" "}
          {offene.length === 1 ? "Dienstleister ist" : "Dienstleister sind"} noch
          nicht schriftlich bestätigt.
        </p>
        <p className="mt-1">
          Frist war am {formatDate(frist)} (21 Tage vor dem Event).{" "}
          {offene.map((o) => o.dienstleisterName).join(", ")}
        </p>
      </div>
    );
  }

  if (zustand === "bald") {
    return (
      <div
        className="mt-6 rounded-lg bg-accent-soft px-4 py-3 text-sm text-accent"
        role="status"
      >
        <p className="font-medium">
          Frist am {formatDate(frist)}: noch {tageBisFrist}{" "}
          {tageBisFrist === 1 ? "Tag" : "Tage"}. {offene.length}{" "}
          {offene.length === 1 ? "Dienstleister ist" : "Dienstleister sind"} noch
          nicht schriftlich bestätigt.
        </p>
        <p className="mt-1">{offene.map((o) => o.dienstleisterName).join(", ")}</p>
      </div>
    );
  }

  return (
    <p className="mt-6 rounded-lg bg-surface-muted px-4 py-3 text-sm text-muted">
      Frist zur schriftlichen Bestätigung: {formatDate(frist)} (21 Tage vor dem
      Event).
    </p>
  );
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function Kennzahl({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted?: boolean;
}) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-muted">{label}</dt>
      <dd
        className={`mt-1 text-lg font-medium tabular-nums ${muted ? "text-muted" : ""}`}
      >
        {value}
      </dd>
    </div>
  );
}
