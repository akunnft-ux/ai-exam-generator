export function formatSoalNumber(index: number, tipe: string, pgCount: number, isianCount: number): number {
  if (tipe === 'pilihan_ganda') return index + 1
  if (tipe === 'isian_singkat') return pgCount + index + 1
  return pgCount + isianCount + index + 1
}
