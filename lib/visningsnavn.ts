// P56: fælles regler for visningsnavnet (Opret konto + Min garage).
// Databasen har sit eget værn (migration 20261130170000_p56_visningsnavn.sql):
// et navn med @ kan ikke gemmes, og handle_new_user bruger aldrig mailen.

export const NAVN_MIN = 2;
export const NAVN_MAKS = 40;

export type NavneFejl = 'navnMangler' | 'navnForKort' | 'navnForLangt' | 'navnMedSnabel';

/** null = navnet er i orden. Tjekker den trimmede værdi. */
export function tjekVisningsnavn(raa: string): NavneFejl | null {
  const navn = raa.trim();
  if (navn.length === 0) return 'navnMangler';
  if (navn.includes('@')) return 'navnMedSnabel';
  if (navn.length < NAVN_MIN) return 'navnForKort';
  if (navn.length > NAVN_MAKS) return 'navnForLangt';
  return null;
}
