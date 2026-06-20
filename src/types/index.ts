export type Jenjang = 'SD' | 'SMP' | 'SMA'
export type Mapel = string
export type SoalTipe = 'pilihan_ganda' | 'isian_singkat' | 'esai'
export type SoalTingkat = 'biasa' | 'hots'

export interface GenerateFormData {
  jenjang: Jenjang
  mapel: string
  bab: string
  sub_bab: string
  jumlah_biasa: number
  jumlah_hots: number
  jumlah_pg: number
  jumlah_isian: number
  jumlah_esai: number
  sekolah: string
  tanggal: string
}

export interface Soal {
  id: number
  tipe: SoalTipe
  tingkat: SoalTingkat
  nomor: number
  pertanyaan: string
  pilihan: string[] | null
  jawaban: string
  pembahasan: string
}

export interface QuestionSet {
  id: string
  user_id: string | null
  jenjang: Jenjang
  mapel: string
  bab: string
  sub_bab: string | null
  sekolah: string
  tanggal: string
  total_soal_biasa: number
  total_soal_hots: number
  total_pg: number
  total_isian: number
  total_esai: number
  created_at: string
  updated_at: string
}

export interface Question {
  id: string
  question_set_id: string
  tipe: SoalTipe
  tingkat: SoalTingkat
  nomor: number
  pertanyaan: string
  pilihan: string[] | null
  jawaban: string
  pembahasan: string | null
  created_at: string
}
