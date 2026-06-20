'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationLink,
} from '@/components/ui/pagination'
import { History, FileText, Download, Trash2, Eye, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import type { User } from '@supabase/supabase-js'

interface SetListItem {
  id: string
  jenjang: string
  mapel: string
  bab: string
  sekolah: string
  tanggal: string
  total_soal_biasa: number
  total_soal_hots: number
  created_at: string
}

export default function RiwayatPage() {
  const [sets, setSets] = useState<SetListItem[]>([])
  const [loading, setLoading] = useState(true)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const router = useRouter()
  const supabase = createClient()
  const [user, setUser] = useState<User | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) { router.push('/auth/login'); return }
      setUser(user)
    })
  }, [supabase, router])

  useEffect(() => {
    let cancelled = false
    queueMicrotask(() => { if (!cancelled) setLoading(true) })
    const load = async () => {
      try {
        const res = await fetch(`/api/question-sets?page=${page}&limit=10`)
        const json = await res.json()
        if (cancelled) return
        setSets(json.data || [])
        setTotalPages(json.totalPages || 1)
        setTotal(json.total || 0)
      } catch {
        if (!cancelled) toast.error('Gagal memuat riwayat')
      }
      if (!cancelled) setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [page])

  const handleDelete = async (id: string) => {
    setDeletingId(id)
    const res = await fetch(`/api/question-sets/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setSets((prev) => prev.filter((s) => s.id !== id))
      setTotal((prev) => prev - 1)
      toast.success('Soal berhasil dihapus')
    } else {
      toast.error('Gagal menghapus')
    }
    setDeletingId(null)
  }

  const handleDownload = async (id: string) => {
    try {
      const res = await fetch(`/api/download/${id}`)
      if (!res.ok) throw new Error()
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      const a = window.document.createElement('a')
      a.href = url
      a.download = `Soal_${sets.find((s) => s.id === id)?.mapel || 'soal'}.docx`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('File diunduh')
    } catch {
      toast.error('Gagal download')
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold mb-6 flex items-center gap-2"><History className="h-6 w-6" /> Riwayat Soal</h1>
        {[1, 2, 3].map((i) => (
          <Card key={i} className="mb-3"><CardContent className="py-4"><Skeleton className="h-16 w-full" /></CardContent></Card>
        ))}
      </div>
    )
  }

  if (!user) return null

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <History className="h-6 w-6 text-orange-600" />
            Riwayat Soal
          </h1>
          <p className="text-sm text-gray-400">{total} set soal</p>
        </div>
        <Link href="/generate">
          <Button size="sm"><FileText className="h-4 w-4 mr-1" /> Buat Baru</Button>
        </Link>
      </div>

      {sets.length === 0 ? (
        <div className="text-center py-16">
          <FileText className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h2 className="text-lg font-medium text-gray-500 mb-2">Belum ada soal</h2>
          <p className="text-sm text-gray-400 mb-6">Buat soal pertama Anda sekarang!</p>
          <Link href="/generate"><Button>Buat Soal Sekarang</Button></Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {sets.map((set) => (
              <Card key={set.id}>
                <CardContent className="py-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold truncate">{set.mapel} - {set.bab}</h3>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-2">
                        <Badge variant="secondary" className="text-[10px]">{set.jenjang}</Badge>
                        <Badge variant="outline" className="text-[10px]">{set.sekolah}</Badge>
                        <span className="text-xs text-gray-400">
                          {new Date(set.created_at).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400">
                        {set.total_soal_biasa + set.total_soal_hots} soal
                        {set.total_soal_hots > 0 && ` (${set.total_soal_hots} HOTS)`}
                      </p>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      <Link href={`/preview/${set.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => handleDownload(set.id)}>
                        <Download className="h-4 w-4" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500"
                        onClick={() => {
                          if (window.confirm(`Hapus soal "${set.mapel} - ${set.bab}"?`)) {
                            handleDelete(set.id)
                          }
                        }}
                        disabled={deletingId === set.id}>
                        {deletingId === set.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {totalPages > 1 && (
            <Pagination className="mt-6">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    onClick={() => setPage(Math.max(1, page - 1))}
                    className={page <= 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <PaginationItem key={p}>
                    <PaginationLink
                      onClick={() => setPage(p)}
                      isActive={p === page}
                      className="cursor-pointer"
                    >
                      {p}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    onClick={() => setPage(Math.min(totalPages, page + 1))}
                    className={page >= totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </>
      )}
    </div>
  )
}
