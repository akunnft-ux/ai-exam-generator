import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import { generateDocx } from '@/lib/docx/template'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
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

  const { data: set } = await supabase
    .from('question_sets')
    .select('*')
    .eq('id', id)
    .single()

  if (!set) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }

  if (set.user_id) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== set.user_id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
  }

  const { data: questions } = await supabase
    .from('questions')
    .select('*')
    .eq('question_set_id', id)
    .order('nomor')

  if (!questions) {
    return NextResponse.json({ error: 'Questions not found' }, { status: 404 })
  }

  const pgSoal = questions.filter((q) => q.tipe === 'pilihan_ganda')
  const isianSoal = questions.filter((q) => q.tipe === 'isian_singkat')
  const esaiSoal = questions.filter((q) => q.tipe === 'esai')

  const buffer = await generateDocx({
    sekolah: set.sekolah,
    mapel: set.mapel,
    jenjang: set.jenjang,
    bab: set.bab,
    tanggal: set.tanggal,
    pgSoal: pgSoal.map((q) => ({
      id: 0, tipe: 'pilihan_ganda', tingkat: 'biasa',
      nomor: q.nomor, pertanyaan: q.pertanyaan,
      pilihan: q.pilihan, jawaban: q.jawaban, pembahasan: q.pembahasan || '',
    })),
    isianSoal: isianSoal.map((q) => ({
      id: 0, tipe: 'isian_singkat', tingkat: 'biasa',
      nomor: q.nomor, pertanyaan: q.pertanyaan,
      pilihan: null, jawaban: q.jawaban, pembahasan: q.pembahasan || '',
    })),
    esaiSoal: esaiSoal.map((q) => ({
      id: 0, tipe: 'esai', tingkat: q.tingkat,
      nomor: q.nomor, pertanyaan: q.pertanyaan,
      pilihan: null, jawaban: q.jawaban, pembahasan: q.pembahasan || '',
    })),
  })

  const filename = `Soal_${set.mapel}_${set.jenjang}_${set.bab.replace(/\s+/g, '_')}.docx`

  return new Response(new Uint8Array(buffer), {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
