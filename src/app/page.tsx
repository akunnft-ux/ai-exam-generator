import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Sparkles, Zap, Download, School, BookOpen, GraduationCap } from 'lucide-react'

export default function Home() {
  return (
    <div className="flex flex-col">
      <section className="py-20 md:py-28 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-50 text-orange-700 text-sm font-medium mb-6">
            <Sparkles className="h-4 w-4" />
            Powered by Google Gemini AI
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight mb-6">
            Buat Soal Ulangan
            <span className="text-orange-600"> Otomatis dengan AI</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Hemat waktu berjam-jam. Cukup masukkan parameter, AI akan membuat soal
            lengkap dengan kunci jawaban dalam format DOCX siap cetak.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/generate">
              <Button size="lg" className="text-base px-8">
                <Zap className="h-5 w-5 mr-2" />
                Buat Soal Sekarang
              </Button>
            </Link>
            <Link href="/auth/daftar">
              <Button variant="outline" size="lg" className="text-base px-8">
                Daftar Gratis
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-gray-50">
        <div className="max-w-5xl mx-auto">
          <div className="grid md:grid-cols-3 gap-8">
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <div className="h-12 w-12 rounded-lg bg-orange-100 flex items-center justify-center mb-4">
                <Zap className="h-6 w-6 text-orange-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Cepat</h3>
              <p className="text-gray-600 text-sm">
                50 soal siap dalam hitungan menit, bukan jam. AI bekerja cepat
                sesuai parameter yang Anda tentukan.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <div className="h-12 w-12 rounded-lg bg-green-100 flex items-center justify-center mb-4">
                <Sparkles className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Akurat</h3>
              <p className="text-gray-600 text-sm">
                AI mereview setiap soal secara otomatis. Soal yang tidak valid
                akan diperbaiki sebelum sampai ke Anda.
              </p>
            </div>
            <div className="bg-white rounded-xl p-6 shadow-sm border">
              <div className="h-12 w-12 rounded-lg bg-blue-100 flex items-center justify-center mb-4">
                <Download className="h-6 w-6 text-blue-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2">Siap Cetak</h3>
              <p className="text-gray-600 text-sm">
                Format DOCX formal dengan kop sekolah, header soal, dan kunci
                jawaban. Siap digunakan langsung.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 px-4">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-center mb-12">Cara Kerja</h2>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              { icon: BookOpen, step: '1', title: 'Isi Parameter', desc: 'Pilih jenjang, mapel, bab, dan jumlah soal' },
              { icon: Sparkles, step: '2', title: 'AI Bekerja', desc: 'AI generate + review semua soal otomatis' },
              { icon: School, step: '3', title: 'Preview & Edit', desc: 'Lihat hasil, edit jika perlu (login)' },
              { icon: GraduationCap, step: '4', title: 'Download DOCX', desc: 'Soal siap cetak dengan format formal' },
            ].map((item) => (
              <div key={item.step} className="text-center">
                <div className="h-14 w-14 rounded-full bg-orange-100 flex items-center justify-center mx-auto mb-4">
                  <item.icon className="h-7 w-7 text-orange-600" />
                </div>
                <div className="text-2xl font-bold text-orange-600 mb-1">{item.step}</div>
                <h3 className="font-semibold mb-1">{item.title}</h3>
                <p className="text-sm text-gray-500">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 px-4 bg-orange-600 text-white text-center">
        <div className="max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold mb-4">Siap Mencoba?</h2>
          <p className="text-orange-100 mb-8">
            Tanpa perlu daftar. Langsung buat soal dan download.
          </p>
          <Link href="/generate">
            <Button size="lg" variant="secondary" className="text-base px-8 bg-white text-orange-600 hover:bg-orange-50">
              <Zap className="h-5 w-5 mr-2" />
              Buat Soal Sekarang
            </Button>
          </Link>
        </div>
      </section>

      <footer className="py-6 px-4 border-t text-center text-sm text-gray-500">
        © 2026 AI Exam Generator. Dibuat untuk guru Indonesia.
      </footer>
    </div>
  )
}
