/** Postcode area = first digit (see CONSTANTS). Labels are plain ranges, no invented region names ("Postnumre 2000–2999";
 * "Postnr." until round 3). */
export function areaLabel(area: string): string {
  return /^\d$/.test(area) ? `Postnumre ${area}000–${area}999` : "Ukendt postnummer";
}
export const AREAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
