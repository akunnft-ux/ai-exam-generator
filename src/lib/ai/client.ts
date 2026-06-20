import { GoogleGenAI } from '@google/genai'
import type { Soal } from '@/types'

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! })

const soalSchema = {
  type: 'object',
  properties: {
    soal: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'number' },
          tipe: { type: 'string', enum: ['pilihan_ganda', 'isian_singkat', 'esai'] },
          tingkat: { type: 'string', enum: ['biasa', 'hots'] },
          nomor: { type: 'number' },
          pertanyaan: { type: 'string' },
          pilihan: {
            type: 'array',
            items: { type: 'string' },
          },
          jawaban: { type: 'string' },
          pembahasan: { type: 'string' },
        },
        required: ['id', 'tipe', 'tingkat', 'nomor', 'pertanyaan', 'jawaban', 'pembahasan'],
      },
    },
  },
  required: ['soal'],
}

function buildGeneratePrompt(params: {
  jenjang: string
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
}): string {
  const total = params.jumlah_biasa + params.jumlah_hots
  return `Kamu adalah pembuat soal ujian Kurikulum Merdeka untuk jenjang ${params.jenjang} di Indonesia.

Buat ${total} soal ${params.mapel} tentang "${params.bab}"${params.sub_bab ? ` (sub bab: ${params.sub_bab})` : ''}.

RINCIAN SOAL:
- Soal Biasa (LOTS): ${params.jumlah_biasa} soal
- Soal HOTS: ${params.jumlah_hots} soal
- Pilihan Ganda: ${params.jumlah_pg} soal
- Isian Singkat: ${params.jumlah_isian} soal
- Esai: ${params.jumlah_esai} soal

KETENTUAN:
1. Gunakan BAHASA INDONESIA baku dan formal seperti soal ujian sekolah
2. Sesuaikan tingkat kesulitan dengan jenjang ${params.jenjang}
3. Soal Biasa (LOTS): mengingat, memahami, menerapkan
4. Soal HOTS: menganalisis, mengevaluasi, mencipta
5. Soal harus bisa dikerjakan dan memiliki jawaban yang jelas dan benar
6. Untuk pilihan ganda: berikan 4 opsi (A, B, C, D) dengan SATU jawaban benar
7. Untuk isian singkat: jawaban maksimal 3-5 kata
8. Untuk esai: berikan pedoman jawaban/pembahasan
9. Sertakan pembahasan untuk setiap soal
10. Beri nomor soal secara berurutan

Informasi tambahan:
- Sekolah: ${params.sekolah}
- Tanggal: ${params.tanggal}`
}

function buildReviewPrompt(soal: Soal[]): string {
  return `Review setiap soal berikut. Untuk setiap soal:
1. Apakah pertanyaan jelas dan bisa dipahami?
2. Apakah jawaban benar dan masuk akal?
3. Apakah tingkat kesulitan (biasa/HOTS) sudah sesuai?
4. Apakah ada konten yang tidak valid atau hallucination?

Untuk soal yang TIDAK VALID: buat soal pengganti yang lebih baik dan benar.
Untuk soal yang VALID: pertahankan (kembalikan dalam output dengan data yang sama).

Output: array "soal" dengan format yang sama seperti input, berisi soal valid + soal pengganti.

Soal yang akan direview:
${JSON.stringify(soal, null, 2)}`
}

export async function generateSoal(params: {
  jenjang: string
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
}): Promise<Soal[]> {
  const generatePrompt = buildGeneratePrompt(params)

  const generateResponse = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: generatePrompt,
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: soalSchema,
      temperature: 0.7,
    },
  })

  const generateText = generateResponse.text
  if (!generateText) {
    throw new Error('Gemini returned empty response')
  }

  const generated = JSON.parse(generateText) as { soal: Soal[] }

  if (!generated.soal || !Array.isArray(generated.soal) || generated.soal.length === 0) {
    throw new Error('Gemini returned invalid soal format')
  }

  const reviewPrompt = buildReviewPrompt(generated.soal)

  const reviewResponse = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: reviewPrompt,
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: soalSchema,
      temperature: 0.3,
    },
  })

  const reviewText = reviewResponse.text
  if (!reviewText) {
    throw new Error('Gemini review returned empty response')
  }

  const reviewed = JSON.parse(reviewText) as { soal: Soal[] }

  if (!reviewed.soal || !Array.isArray(reviewed.soal)) {
    throw new Error('Gemini review returned invalid format')
  }

  return reviewed.soal
}

export async function regenerateSoal(
  existingSoal: Soal[],
  targetNomor: number,
  params: { jenjang: string; mapel: string; bab: string }
): Promise<Soal> {
  const prompt = `Konteks: Soal ${params.mapel} untuk ${params.jenjang} tentang "${params.bab}".

Soal yang sudah ada (nomor ${targetNomor} perlu diganti):
${JSON.stringify(existingSoal, null, 2)}

Buat SATU soal baru untuk menggantikan nomor ${targetNomor}.
Soal baru harus berbeda dari soal yang sudah ada.
Gunakan format yang sama (tipe dan tingkat yang sama dengan soal yang diganti).`

  const singleSoalSchema = {
    type: 'object',
    properties: {
      soal: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            id: { type: 'number' },
            tipe: { type: 'string', enum: ['pilihan_ganda', 'isian_singkat', 'esai'] },
            tingkat: { type: 'string', enum: ['biasa', 'hots'] },
            nomor: { type: 'number' },
            pertanyaan: { type: 'string' },
            pilihan: { type: 'array', items: { type: 'string' } },
            jawaban: { type: 'string' },
            pembahasan: { type: 'string' },
          },
          required: ['id', 'tipe', 'tingkat', 'nomor', 'pertanyaan', 'jawaban', 'pembahasan'],
        },
      },
    },
    required: ['soal'],
  }

  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: singleSoalSchema,
      temperature: 0.7,
    },
  })

  const text = response.text
  if (!text) throw new Error('Gemini returned empty response')

  const result = JSON.parse(text) as { soal: Soal[] }
  const newSoal = result.soal?.[0]
  if (!newSoal) throw new Error('Gemini returned invalid format')

  return { ...newSoal, nomor: targetNomor }
}
