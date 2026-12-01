import { formatDistanceStrict } from "date-fns";
import { ptBR } from "date-fns/locale";

/**
 * Pages render on the server (UTC on most hosts); the audience is Brazilian,
 * so absolute dates are shown in Brasília time.
 */
export const DISPLAY_TIME_ZONE = "America/Sao_Paulo";

/**
 * Relative date in pt-BR, e.g. "há 2 dias". Anything under a minute (or a
 * timestamp slightly ahead of the server clock) reads as "agora mesmo".
 */
export function formatRelativeDate(iso: string, now: Date): string {
  const date = new Date(iso);
  if (now.getTime() - date.getTime() < 60_000) return "agora mesmo";
  return formatDistanceStrict(date, now, { addSuffix: true, locale: ptBR });
}

const fullDateFormat = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: DISPLAY_TIME_ZONE,
});

/** Full date for tooltips, e.g. "28 de novembro de 2026 às 07:00". */
export function formatFullDate(iso: string): string {
  return fullDateFormat.format(new Date(iso));
}
