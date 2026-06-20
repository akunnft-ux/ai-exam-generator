import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { generateSoal } from '@/lib/ai/client'
import { generateFormSchema } from '@/lib/validators/soal'
import type { Soal, SoalTipe, SoalTingkat } from '@/types'

export async function POST(request: Request) {
  try {
    const body = await request.json()

    const parsed = generateFormSchema.safeParse(body)
    if (!parsed.success) {
      const firstError = parsed.error.issues?.[0]?.message || 'Data tidak valid'
      return NextResponse.json({ error: firstError }, { status: 400 })
    }

    const { jenjang, mapel, bab, sub_bab, jumlah_biasa, jumlah_hots, jumlah_pg, jumlah_isian, jumlah_esai, sekolah, tanggal } = parsed.data

    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() { return cookieStore.getAll() },
          setAll(cookiesToSet) {
            for (const { name, value, options } of cookiesToSet) {
              cookieStore.set(name, value, options)
            }
          },
        },
      }
    )

    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      const ip = request.headers.get('x-forwarded-for') || 'unknown'
      const today = new Date().toISOString().split('T')[0]

      const adminSupabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!,
        {
          cookies: {
            getAll() { return [] },
            setAll() {},
          },
        }
      )

      const { data: usage } = await adminSupabase
        .from('guest_usage')
        .select('count')
        .eq('ip_address', ip)
        .eq('date', today)
        .maybeSingle()

      if (usage && usage.count >= 5) {
        return NextResponse.json({ error: 'Batas harian tercapai' }, { status: 429 })
      }

      await adminSupabase
        .from('guest_usage')
        .upsert(
          { ip_address: ip, date: today, count: (usage?.count || 0) + 1 },
          { onConflict: 'ip_address,date' }
        )
    }

    const soal = await generateSoal({
      jenjang, mapel, bab, sub_bab: sub_bab || '',
      jumlah_biasa: jumlah_biasa || 0,
      jumlah_hots: jumlah_hots || 0,
      jumlah_pg: jumlah_pg || 0,
      jumlah_isian: jumlah_isian || 0,
      jumlah_esai: jumlah_esai || 0,
      sekolah, tanggal,
    })

    const pgCount = soal.filter((s: Soal) => s.tipe === 'pilihan_ganda').length
    const isianCount = soal.filter((s: Soal) => s.tipe === 'isian_singkat').length

    const numberedSoal = soal.map((s: Soal, i: number) => {
      let nomor: number
      if (s.tipe === 'pilihan_ganda') {
        nomor = soal.filter((s2: Soal, j: number) => s2.tipe === 'pilihan_ganda' && j < i).length + 1
      } else if (s.tipe === 'isian_singkat') {
        nomor = pgCount + soal.filter((s2: Soal, j: number) => s2.tipe === 'isian_singkat' && j < i).length + 1
      } else {
        nomor = pgCount + isianCount + soal.filter((s2: Soal, j: number) => s2.tipe === 'esai' && j < i).length + 1
      }
      return { ...s, nomor }
    })

    const { data: questionSet, error: insertError } = await supabase
      .from('question_sets')
      .insert({
        user_id: user?.id || null,
        jenjang,
        mapel,
        bab,
        sub_bab: sub_bab || null,
        sekolah,
        tanggal,
        total_soal_biasa: jumlah_biasa || 0,
        total_soal_hots: jumlah_hots || 0,
        total_pg: jumlah_pg || 0,
        total_isian: jumlah_isian || 0,
        total_esai: jumlah_esai || 0,
      })
      .select('id')
      .single()

    if (insertError || !questionSet) {
      return NextResponse.json({ error: 'Gagal menyimpan soal' }, { status: 500 })
    }

    const questionsToInsert = numberedSoal.map((s: Soal) => ({
      question_set_id: questionSet.id,
      tipe: s.tipe as SoalTipe,
      tingkat: s.tingkat as SoalTingkat,
      nomor: s.nomor,
      pertanyaan: s.pertanyaan,
      pilihan: s.pilihan || null,
      jawaban: s.jawaban,
      pembahasan: s.pembahasan || null,
    }))

    const { error: questionsError } = await supabase
      .from('questions')
      .insert(questionsToInsert)

    if (questionsError) {
      return NextResponse.json({ error: 'Gagal menyimpan soal' }, { status: 500 })
    }

    return NextResponse.json({ id: questionSet.id, questions: numberedSoal })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan internal'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
