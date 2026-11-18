/** Postcode area = first digit (see CONSTANTS). Labels are plain ranges, no invented region names. */
export function areaLabel(area: string): string {
  return /^\d$/.test(area) ? `Postnr. ${area}000-${area}999` : "Ukendt postnummer";
}
export const AREAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
