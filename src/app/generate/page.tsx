'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Sparkles, Loader2, AlertCircle } from 'lucide-react'
import { toast } from 'sonner'
import type { Jenjang } from '@/types'

const MAPEL = ['Matematika', 'IPA', 'IPS', 'Bahasa Indonesia', 'Bahasa Inggris', 'PKN']

export default function GeneratePage() {
  const router = useRouter()
  const supabase = createClient()

  const [jenjang, setJenjang] = useState<Jenjang>('SD')
  const [mapel, setMapel] = useState('')
  const [bab, setBab] = useState('')
  const [subBab, setSubBab] = useState('')
  const [jumlahBiasa] = useState(10)
  const [jumlahHots, setJumlahHots] = useState(5)
  const [jumlahPg, setJumlahPg] = useState(10)
  const [jumlahIsian, setJumlahIsian] = useState(3)
  const [jumlahEsai, setJumlahEsai] = useState(2)
  const [sekolah, setSekolah] = useState('')
  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const totalPerTipe = jumlahPg + jumlahIsian + jumlahEsai
  const totalPerTingkat = jumlahBiasa + jumlahHots

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!mapel) { setError('Pilih mata pelajaran'); return }
    if (!bab.trim()) { setError('Bab wajib diisi'); return }
    if (!sekolah.trim()) { setError('Nama sekolah wajib diisi'); return }
    if (totalPerTingkat === 0) { setError('Minimal 1 soal'); return }
    if (totalPerTingkat > 50) { setError('Maksimal 50 soal'); return }
    if (totalPerTipe !== totalPerTingkat) {
      setError('Jumlah PG + Isian + Esai harus sama dengan jumlah Biasa + HOTS')
      return
    }

    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()

    const body = {
      jenjang,
      mapel,
      bab: bab.trim(),
      sub_bab: subBab.trim(),
      jumlah_biasa: jumlahBiasa,
      jumlah_hots: jumlahHots,
      jumlah_pg: jumlahPg,
      jumlah_isian: jumlahIsian,
      jumlah_esai: jumlahEsai,
      sekolah: sekolah.trim(),
      tanggal,
    }

    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const data = await res.json()

      if (!res.ok) {
        if (res.status === 429) {
          setError('Batas harian tercapai. Login untuk melanjutkan.')
          toast.error('Batas harian tercapai. Login untuk melanjutkan.')
          return
        }
        throw new Error(data.error || 'Gagal generate soal')
      }

      if (user) {
        router.push(`/preview/${data.id}`)
      } else {
        router.push(`/preview/${data.id}?guest=1`)
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Terjadi kesalahan'
      setError(msg)
      toast.error(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-orange-600" />
            Buat Soal Baru
          </CardTitle>
          <p className="text-sm text-gray-500">Isi parameter untuk membuat soal otomatis dengan AI</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-2">
              <Label>Jenjang</Label>
              <div className="flex gap-2">
                {(['SD', 'SMP', 'SMA'] as Jenjang[]).map((j) => (
                  <Badge
                    key={j}
                    variant={jenjang === j ? 'default' : 'outline'}
                    className="cursor-pointer px-4 py-2 text-sm"
                    onClick={() => setJenjang(j)}
                  >
                    {j}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="mapel">Mata Pelajaran</Label>
              <Select value={mapel} onValueChange={(v) => v && setMapel(v)}>
                <SelectTrigger><SelectValue placeholder="Pilih mapel" /></SelectTrigger>
                <SelectContent>
                  {MAPEL.map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="bab">Bab</Label>
              <Input id="bab" placeholder="Contoh: Bab 3 - Pecahan" value={bab} onChange={(e) => setBab(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="sub_bab">Sub Bab (opsional)</Label>
              <Input id="sub_bab" placeholder="Contoh: Penjumlahan Pecahan" value={subBab} onChange={(e) => setSubBab(e.target.value)} />
            </div>

            <div className="space-y-3">
              <Label>Jumlah Soal</Label>
              <div className="grid grid-cols-3 gap-3">
                <div><Label className="text-xs text-gray-500">Tipe</Label></div>
                <div><Label className="text-xs text-gray-500 text-center block">Biasa</Label></div>
                <div><Label className="text-xs text-gray-500 text-center block">HOTS</Label></div>

                <Label className="text-sm">PG</Label>
                <Input type="number" min={0} max={50} value={jumlahPg} onChange={(e) => setJumlahPg(Number(e.target.value))} />
                <Input type="number" min={0} max={50} value={jumlahHots} onChange={(e) => {
                  const hots = Number(e.target.value)
                  setJumlahHots(hots)
                  setJumlahPg(Math.max(0, jumlahBiasa + hots - jumlahIsian - jumlahEsai))
                }} />

                <Label className="text-sm">Isian</Label>
                <Input type="number" min={0} max={50} value={jumlahIsian} onChange={(e) => setJumlahIsian(Number(e.target.value))} />
                <Input type="number" min={0} max={50} disabled value={0} />

                <Label className="text-sm">Esai</Label>
                <Input type="number" min={0} max={50} value={jumlahEsai} onChange={(e) => setJumlahEsai(Number(e.target.value))} />
                <Input type="number" min={0} max={50} disabled value={0} />
              </div>

              <div className="flex items-center gap-2 text-sm">
                <span>Total: <strong>{totalPerTipe}</strong></span>
                <span className="text-gray-400">/</span>
                <span>maks 50</span>
                {totalPerTipe !== totalPerTingkat && (
                  <span className="text-red-500 text-xs ml-2">
                    (PG+Isian+Esai ≠ Biasa+HOTS)
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="sekolah">Nama Sekolah</Label>
              <Input id="sekolah" placeholder="Contoh: SD Negeri 1 Jakarta" value={sekolah} onChange={(e) => setSekolah(e.target.value)} />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tanggal">Tanggal</Label>
              <Input id="tanggal" type="date" value={tanggal} onChange={(e) => setTanggal(e.target.value)} />
            </div>

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            <Button type="submit" className="w-full" size="lg" disabled={loading}>
              {loading ? (
                <><Loader2 className="h-5 w-5 mr-2 animate-spin" /> AI sedang membuat soal...</>
              ) : (
                <><Sparkles className="h-5 w-5 mr-2" /> Buat Soal</>
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
