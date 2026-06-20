import { z } from 'zod/v4'

export const generateFormSchema = z.object({
  jenjang: z.enum(['SD', 'SMP', 'SMA']),
  mapel: z.string().min(1, 'Mata pelajaran wajib diisi'),
  bab: z.string().min(1, 'Bab wajib diisi'),
  sub_bab: z.string().default(''),
  jumlah_biasa: z.coerce.number().int().min(0),
  jumlah_hots: z.coerce.number().int().min(0),
  jumlah_pg: z.coerce.number().int().min(0),
  jumlah_isian: z.coerce.number().int().min(0),
  jumlah_esai: z.coerce.number().int().min(0),
  sekolah: z.string().min(1, 'Nama sekolah wajib diisi'),
  tanggal: z.string().min(1, 'Tanggal wajib diisi'),
}).refine(
  (data) => {
    const total = data.jumlah_biasa + data.jumlah_hots
    return total > 0
  },
  { message: 'Minimal 1 soal', path: ['jumlah_biasa'] }
).refine(
  (data) => {
    const total = data.jumlah_pg + data.jumlah_isian + data.jumlah_esai
    return total > 0
  },
  { message: 'Minimal 1 soal', path: ['jumlah_pg'] }
).refine(
  (data) => {
    const totalPerTipe = data.jumlah_pg + data.jumlah_isian + data.jumlah_esai
    const totalPerTingkat = data.jumlah_biasa + data.jumlah_hots
    return totalPerTipe === totalPerTingkat && totalPerTipe <= 50
  },
  { message: 'Total soal maksimal 50. Jumlah PG + Isian + Esai harus sama dengan jumlah Biasa + HOTS', path: ['jumlah_pg'] }
)

export type GenerateFormValues = z.infer<typeof generateFormSchema>

export const editSoalSchema = z.object({
  pertanyaan: z.string().min(1, 'Pertanyaan tidak boleh kosong'),
  pilihan: z.array(z.string()).nullable(),
  jawaban: z.string().min(1, 'Jawaban tidak boleh kosong'),
  pembahasan: z.string().nullable(),
})
