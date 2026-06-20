import { NextResponse } from 'next/server'
import { regenerateSoal } from '@/lib/ai/client'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { question_set_id, existing_soal, target_nomor, jenjang, mapel, bab } = body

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
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: set } = await supabase
      .from('question_sets')
      .select('user_id')
      .eq('id', question_set_id)
      .single()

    if (!set) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    if (set.user_id !== user.id) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const newSoal = await regenerateSoal(existing_soal, target_nomor, { jenjang, mapel, bab })

    const { error } = await supabase
      .from('questions')
      .update({
        pertanyaan: newSoal.pertanyaan,
        pilihan: newSoal.pilihan || null,
        jawaban: newSoal.jawaban,
        pembahasan: newSoal.pembahasan || null,
      })
      .eq('question_set_id', question_set_id)
      .eq('nomor', target_nomor)

    if (error) {
      return NextResponse.json({ error: 'Gagal update database' }, { status: 500 })
    }

    return NextResponse.json({ soal: newSoal })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Terjadi kesalahan'
    return NextResponse.json({ error: msg }, { status: 500 })
  }
}
