'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { Menu, FileText, History, LogOut, User, LogIn } from 'lucide-react'
import type { User as SupabaseUser } from '@supabase/supabase-js'

export function Nav() {
  const [user, setUser] = useState<SupabaseUser | null>(null)
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user)
      setLoading(false)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })

    return () => subscription.unsubscribe()
  }, [supabase])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  if (loading) {
    return (
      <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
          <Link href="/" className="font-bold text-lg text-orange-600">ExamAI</Link>
        </div>
      </nav>
    )
  }

  return (
    <nav className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="font-bold text-lg text-orange-600 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          ExamAI
        </Link>

        <div className="hidden md:flex items-center gap-4">
          <Link href="/generate" className="text-sm text-gray-600 hover:text-orange-600 transition-colors">
            Buat Soal
          </Link>
          {user && (
            <Link href="/riwayat" className="text-sm text-gray-600 hover:text-orange-600 transition-colors flex items-center gap-1">
              <History className="h-4 w-4" />
              Riwayat
            </Link>
          )}
          {user ? (
            <div className="flex items-center gap-3 ml-4 pl-4 border-l">
              <span className="text-sm text-gray-500 flex items-center gap-1">
                <User className="h-4 w-4" />
                {user.email?.split('@')[0]}
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4 mr-1" />
                Keluar
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 ml-4 pl-4 border-l">
              <Link href="/auth/login">
                <Button variant="ghost" size="sm">Masuk</Button>
              </Link>
              <Link href="/auth/daftar">
                <Button size="sm">Daftar</Button>
              </Link>
            </div>
          )}
        </div>

        <Sheet>
          <SheetTrigger className="md:hidden">
            <Button variant="ghost" size="icon">
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="right">
            <div className="flex flex-col gap-4 mt-8">
              <Link href="/generate" className="text-lg py-2 px-3 hover:bg-gray-100 rounded-lg transition-colors">
                Buat Soal
              </Link>
              {user && (
                <Link href="/riwayat" className="text-lg py-2 px-3 hover:bg-gray-100 rounded-lg transition-colors">
                  Riwayat
                </Link>
              )}
              <hr className="my-2" />
              {user ? (
                <>
                  <span className="text-sm text-gray-500 px-3">{user.email}</span>
                  <Button variant="ghost" onClick={handleLogout} className="justify-start">
                    <LogOut className="h-4 w-4 mr-2" />
                    Keluar
                  </Button>
                </>
              ) : (
                <>
                  <Link href="/auth/login" className="py-2 px-3 hover:bg-gray-100 rounded-lg transition-colors flex items-center gap-2">
                    <LogIn className="h-4 w-4" />
                    Masuk
                  </Link>
                  <Link href="/auth/daftar">
                    <Button className="w-full">Daftar</Button>
                  </Link>
                </>
              )}
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  )
}
