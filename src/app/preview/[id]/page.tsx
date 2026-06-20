'use client'

import { useEffect, useState } from 'react'
import { useRouter, useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  ArrowLeft, Download, Pencil, RefreshCw, Loader2, Save, X,
  CheckCircle2, Eye, EyeOff, FileText,
} from 'lucide-react'
import { toast } from 'sonner'
import type { QuestionSet, Question } from '@/types'
import type { User } from '@supabase/supabase-js'

export default function PreviewPage() {
  const params = useParams()
  const searchParams = useSearchParams()
  const router = useRouter()
  const supabase = createClient()
  const isGuest = searchParams.get('guest') === '1'

  const [data, setData] = useState<(QuestionSet & { questions: Question[] }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editForm, setEditForm] = useState({ pertanyaan: '', jawaban: '', pembahasan: '' })
  const [editPilihan, setEditPilihan] = useState<string[]>([])
  const [showKunci, setShowKunci] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [regeneratingId, setRegeneratingId] = useState<string | null>(null)
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => setUser(user))
  }, [supabase])

  useEffect(() => {
    async function loadData() {
      const res = await fetch(`/api/question-sets/${params.id}`)
      if (!res.ok) { router.push('/'); return }
      const json = await res.json()
      setData(json)
      setLoading(false)
    }
    loadData()
  }, [params.id, router])

  const handleEdit = (q: Question) => {
    setEditingId(q.id)
    setEditForm({
      pertanyaan: q.pertanyaan,
      jawaban: q.jawaban,
      pembahasan: q.pembahasan || '',
    })
    setEditPilihan(q.pilihan || [])
  }

  const handleSaveEdit = async () => {
    if (!editingId) return
    const res = await fetch(`/api/question-sets/${params.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        question_id: editingId,
        ...editForm,
        pilihan: editPilihan,
      }),
    })

    if (res.ok) {
      toast.success('Soal berhasil diupdate')
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          questions: prev.questions.map((q) =>
            q.id === editingId
              ? { ...q, pertanyaan: editForm.pertanyaan, jawaban: editForm.jawaban, pembahasan: editForm.pembahasan, pilihan: editPilihan }
              : q
          ),
        }
      })
      setEditingId(null)
    } else {
      toast.error('Gagal menyimpan')
    }
  }

  const handleRegenerate = async (q: Question) => {
    if (!data) return
    setRegeneratingId(q.id)

    try {
      const res = await fetch('/api/generate/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question_set_id: params.id,
          existing_soal: data.questions.map((sq) => ({
            id: sq.nomor, tipe: sq.tipe, tingkat: sq.tingkat,
            nomor: sq.nomor, pertanyaan: sq.pertanyaan,
            pilihan: sq.pilihan, jawaban: sq.jawaban, pembahasan: sq.pembahasan || '',
          })),
          target_nomor: q.nomor,
          jenjang: data.jenjang,
          mapel: data.mapel,
          bab: data.bab,
        }),
      })

      if (!res.ok) throw new Error('Gagal regenerate')

      const result = await res.json()
      const updatedQuestions = data.questions.map((sq) =>
        sq.id === q.id
          ? { ...sq, pertanyaan: result.soal.pertanyaan, jawaban: result.soal.jawaban, pilihan: result.soal.pilihan, pembahasan: result.soal.pembahasan }
          : sq
      )

      setData({ ...data, questions: updatedQuestions })
      toast.success('Soal diganti dengan yang baru')
    } catch {
      toast.error('Gagal regenerate soal')
    } finally {
      setRegeneratingId(null)
    }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      const res = await fetch(`/api/download/${params.id}`)
      if (!res.ok) throw new Error('Gagal download')
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = `Soal_${data?.mapel}_${data?.jenjang}.docx`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('File siap diunduh')
    } catch {
      toast.error('Gagal download')
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 text-center">
        <Loader2 className="h-8 w-8 animate-spin mx-auto text-orange-600" />
        <p className="mt-4 text-gray-500">Memuat soal...</p>
      </div>
    )
  }

  if (!data) return null

  const pgSoal = data.questions.filter((q) => q.tipe === 'pilihan_ganda')
  const isianSoal = data.questions.filter((q) => q.tipe === 'isian_singkat')
  const esaiSoal = data.questions.filter((q) => q.tipe === 'esai')

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href={user ? '/riwayat' : '/generate'}>
            <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
          </Link>
          <div>
            <h1 className="text-xl font-bold">Preview Soal</h1>
            <p className="text-sm text-gray-500">
              {data.jenjang} · {data.mapel} · {data.bab}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {!isGuest && user && (
            <Button variant="outline" size="sm" onClick={() => setShowKunci(!showKunci)}>
              {showKunci ? <EyeOff className="h-4 w-4 mr-1" /> : <Eye className="h-4 w-4 mr-1" />}
              {showKunci ? 'Sembunyikan' : 'Kunci'}
            </Button>
          )}
          <Button size="sm" onClick={handleDownload} disabled={downloading}>
            {downloading ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
            Download DOCX
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <Badge variant="secondary">{data.jenjang}</Badge>
        <Badge variant="secondary">{data.mapel}</Badge>
        <Badge variant="secondary">{data.sekolah}</Badge>
        <Badge variant="outline">{data.questions.length} soal</Badge>
      </div>

      {pgSoal.length > 0 && (
        <div className="mb-8">
          <h2 className="font-semibold text-lg mb-3 text-orange-700">A. Pilihan Ganda ({pgSoal.length})</h2>
          <Separator className="mb-4" />
          {pgSoal.map((q) => (
            <SoalCard key={q.id} q={q} editingId={editingId} editForm={editForm} setEditForm={setEditForm}
              editPilihan={editPilihan} setEditPilihan={setEditPilihan}
              isGuest={isGuest} user={user} onEdit={handleEdit} onSave={handleSaveEdit}
              onCancel={() => setEditingId(null)} onRegenerate={handleRegenerate}
              regeneratingId={regeneratingId} showKunci={showKunci} />
          ))}
        </div>
      )}

      {isianSoal.length > 0 && (
        <div className="mb-8">
          <h2 className="font-semibold text-lg mb-3 text-orange-700">B. Isian Singkat ({isianSoal.length})</h2>
          <Separator className="mb-4" />
          {isianSoal.map((q) => (
            <SoalCard key={q.id} q={q} editingId={editingId} editForm={editForm} setEditForm={setEditForm}
              editPilihan={editPilihan} setEditPilihan={setEditPilihan}
              isGuest={isGuest} user={user} onEdit={handleEdit} onSave={handleSaveEdit}
              onCancel={() => setEditingId(null)} onRegenerate={handleRegenerate}
              regeneratingId={regeneratingId} showKunci={showKunci} />
          ))}
        </div>
      )}

      {esaiSoal.length > 0 && (
        <div className="mb-8">
          <h2 className="font-semibold text-lg mb-3 text-orange-700">C. Esai/Uraian ({esaiSoal.length})</h2>
          <Separator className="mb-4" />
          {esaiSoal.map((q) => (
            <SoalCard key={q.id} q={q} editingId={editingId} editForm={editForm} setEditForm={setEditForm}
              editPilihan={editPilihan} setEditPilihan={setEditPilihan}
              isGuest={isGuest} user={user} onEdit={handleEdit} onSave={handleSaveEdit}
              onCancel={() => setEditingId(null)} onRegenerate={handleRegenerate}
              regeneratingId={regeneratingId} showKunci={showKunci} />
          ))}
        </div>
      )}

      <div className="sticky bottom-4 mt-8">
        <Button className="w-full" size="lg" onClick={handleDownload} disabled={downloading}>
          {downloading ? <Loader2 className="h-5 w-5 mr-2 animate-spin" /> : <FileText className="h-5 w-5 mr-2" />}
          Download DOCX
        </Button>
      </div>
    </div>
  )
}

function SoalCard({
  q, editingId, editForm, setEditForm, editPilihan, setEditPilihan,
  isGuest, user, onEdit, onSave, onCancel, onRegenerate, regeneratingId, showKunci,
}: {
  q: Question
  editingId: string | null
  editForm: { pertanyaan: string; jawaban: string; pembahasan: string }
  setEditForm: (f: { pertanyaan: string; jawaban: string; pembahasan: string }) => void
  editPilihan: string[]
  setEditPilihan: (p: string[]) => void
  isGuest: boolean
  user: User | null
  onEdit: (q: Question) => void
  onSave: () => void
  onCancel: () => void
  onRegenerate: (q: Question) => void
  regeneratingId: string | null
  showKunci: boolean
}) {
  const isEditing = editingId === q.id
  const isRegenerating = regeneratingId === q.id

  if (isEditing) {
    return (
      <Card className="mb-4 border-orange-200">
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-center gap-2 text-sm text-orange-600 font-medium mb-2">
            <Pencil className="h-4 w-4" /> Edit Soal #{q.nomor}
          </div>
          <div className="space-y-2">
            <Label>Pertanyaan</Label>
            <Input value={editForm.pertanyaan} onChange={(e) => setEditForm({ ...editForm, pertanyaan: e.target.value })} />
          </div>
          {q.tipe === 'pilihan_ganda' && (
            <div className="space-y-2">
              {['A', 'B', 'C', 'D'].map((label, i) => (
                <div key={label}>
                  <Label>{label}.</Label>
                  <Input value={editPilihan[i] || ''}
                    onChange={(e) => {
                      const newP = [...editPilihan]
                      newP[i] = e.target.value
                      setEditPilihan(newP)
                    }} />
                </div>
              ))}
            </div>
          )}
          <div className="space-y-2">
            <Label>Jawaban</Label>
            {q.tipe === 'pilihan_ganda' ? (
              <select className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm"
                value={editForm.jawaban} onChange={(e) => setEditForm({ ...editForm, jawaban: e.target.value })}>
                {['A', 'B', 'C', 'D'].map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            ) : (
              <Input value={editForm.jawaban} onChange={(e) => setEditForm({ ...editForm, jawaban: e.target.value })} />
            )}
          </div>
          <div className="flex gap-2 pt-2">
            <Button size="sm" onClick={onSave}><Save className="h-4 w-4 mr-1" /> Simpan</Button>
            <Button size="sm" variant="ghost" onClick={onCancel}><X className="h-4 w-4 mr-1" /> Batal</Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  const optionLabels = ['A', 'B', 'C', 'D']

  return (
    <Card className="mb-4">
      <CardContent className="pt-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-semibold text-sm">{q.nomor}.</span>
              {q.tingkat === 'hots' && (
                <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-5 bg-purple-50 text-purple-700">HOTS</Badge>
              )}
            </div>
            <p className="text-sm">{q.pertanyaan}</p>
            {q.tipe === 'pilihan_ganda' && q.pilihan && (
              <div className="mt-2 space-y-1">
                {q.pilihan.map((p, i) => (
                  <p key={i} className="text-sm text-gray-600">
                    <span className="font-medium">{optionLabels[i]}.</span> {p.replace(/^[A-D][\.\)]\s*/, '')}
                  </p>
                ))}
              </div>
            )}
            {showKunci && (
              <div className="mt-2 flex items-center gap-1 text-sm text-green-700">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-medium">Jawaban: {q.jawaban}</span>
              </div>
            )}
          </div>
          {!isGuest && user && (
            <div className="flex gap-1 shrink-0">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onEdit(q)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => onRegenerate(q)} disabled={isRegenerating}>
                {isRegenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
