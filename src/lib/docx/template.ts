import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  Header,
  Footer,
  AlignmentType,
  PageNumber,
  WidthType,
  BorderStyle,
} from 'docx'
import type { Soal } from '@/types'

interface TemplateParams {
  sekolah: string
  mapel: string
  jenjang: string
  bab: string
  tanggal: string
  pgSoal: Soal[]
  isianSoal: Soal[]
  esaiSoal: Soal[]
}

export async function generateDocx(params: TemplateParams): Promise<Buffer> {
  const { sekolah, mapel, jenjang, bab, tanggal, pgSoal, isianSoal, esaiSoal } = params

  type Block = Paragraph | Table
  function buildSoalSection(): Block[] {
    const p: Block[] = []

    p.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({ text: 'PENILAIAN HASIL BELAJAR', bold: true, size: 28, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 100 },
        children: [
          new TextRun({ text: sekolah, bold: true, size: 24, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 400 },
        children: [
          new TextRun({ text: 'TAHUN PELAJARAN 2025/2026', size: 22, font: 'Times New Roman' }),
        ],
      }),
    )

    const infoRows = [
      ['Mata Pelajaran', mapel],
      ['Jenjang/Kelas', jenjang],
      ['Bab', bab],
      ['Tanggal', tanggal],
      ['Waktu', '90 Menit'],
    ].map(
      ([label, value]) =>
        new TableRow({
          children: [
            new TableCell({
              width: { size: 3000, type: WidthType.DXA },
              children: [new Paragraph({ children: [new TextRun({ text: label, bold: true, font: 'Times New Roman', size: 22 })] })],
            }),
            new TableCell({
              width: { size: 300, type: WidthType.DXA },
              children: [new Paragraph({ children: [new TextRun({ text: ':', font: 'Times New Roman', size: 22 })] })],
            }),
            new TableCell({
              width: { size: 8700, type: WidthType.DXA },
              children: [new Paragraph({ children: [new TextRun({ text: value, font: 'Times New Roman', size: 22 })] })],
            }),
          ],
        })
    )

    p.push(
      new Table({
        rows: infoRows,
        width: { size: 100, type: WidthType.PERCENTAGE },
      }),
      new Paragraph({ spacing: { before: 200, after: 200 } }),
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: [
          new TextRun({ text: 'PETUNJUK UMUM', bold: true, size: 22, font: 'Times New Roman' }),
        ],
      }),
      ...[
        '1. Berdoalah sebelum mengerjakan soal.',
        '2. Tulislah nama dan kelas pada lembar jawaban yang disediakan.',
        '3. Periksa dan bacalah soal-soal sebelum menjawab.',
        '4. Dahulukan menjawab soal-soal yang dianggap mudah.',
        '5. Periksa kembali pekerjaanmu sebelum diserahkan.',
      ].map(
        (t) =>
          new Paragraph({
            spacing: { after: 60 },
            children: [new TextRun({ text: t, size: 22, font: 'Times New Roman' })],
          })
      ),
    )

    if (pgSoal.length > 0) {
      p.push(
        new Paragraph({
          spacing: { before: 300, after: 200 },
          border: {
            top: { style: BorderStyle.SINGLE, size: 6 },
            bottom: { style: BorderStyle.SINGLE, size: 6 },
          },
          children: [
            new TextRun({ text: 'A. Pilihan Ganda', bold: true, size: 24, font: 'Times New Roman' }),
          ],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({
              text: 'Pilihlah salah satu jawaban yang paling benar dengan memberi tanda silang (X) pada huruf A, B, C, atau D!',
              size: 22,
              font: 'Times New Roman',
            }),
          ],
        }),
      )

      const optionLabels = ['A', 'B', 'C', 'D']
      for (const soal of pgSoal) {
        p.push(
          new Paragraph({
            spacing: { before: 200, after: 80 },
            children: [
              new TextRun({ text: `${soal.nomor}. `, bold: true, size: 22, font: 'Times New Roman' }),
              new TextRun({ text: soal.pertanyaan, size: 22, font: 'Times New Roman' }),
            ],
          }),
          ...(soal.pilihan || []).map((pil, i) =>
            new Paragraph({
              indent: { left: 720 },
              spacing: { after: 40 },
              children: [
                new TextRun({ text: `${optionLabels[i]}. ${pil.replace(/^[A-D][\.\)]\s*/, '')}`, size: 22, font: 'Times New Roman' }),
              ],
            })
          )
        )
      }
    }

    if (isianSoal.length > 0) {
      p.push(
        new Paragraph({
          spacing: { before: 400, after: 200 },
          border: {
            top: { style: BorderStyle.SINGLE, size: 6 },
            bottom: { style: BorderStyle.SINGLE, size: 6 },
          },
          children: [
            new TextRun({ text: 'B. Isian Singkat', bold: true, size: 24, font: 'Times New Roman' }),
          ],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({ text: 'Jawablah pertanyaan berikut dengan singkat dan jelas!', size: 22, font: 'Times New Roman' }),
          ],
        }),
        ...isianSoal.map(
          (s) =>
            new Paragraph({
              spacing: { before: 150, after: 80 },
              children: [
                new TextRun({ text: `${s.nomor}. `, bold: true, size: 22, font: 'Times New Roman' }),
                new TextRun({ text: s.pertanyaan, size: 22, font: 'Times New Roman' }),
              ],
            })
        )
      )
    }

    if (esaiSoal.length > 0) {
      p.push(
        new Paragraph({
          spacing: { before: 400, after: 200 },
          border: {
            top: { style: BorderStyle.SINGLE, size: 6 },
            bottom: { style: BorderStyle.SINGLE, size: 6 },
          },
          children: [
            new TextRun({ text: 'C. Esai/Uraian', bold: true, size: 24, font: 'Times New Roman' }),
          ],
        }),
        new Paragraph({
          spacing: { after: 200 },
          children: [
            new TextRun({ text: 'Jawablah pertanyaan berikut dengan uraian yang jelas dan benar!', size: 22, font: 'Times New Roman' }),
          ],
        }),
        ...esaiSoal.map(
          (s) =>
            new Paragraph({
              spacing: { before: 150, after: 80 },
              children: [
                new TextRun({ text: `${s.nomor}. `, bold: true, size: 22, font: 'Times New Roman' }),
                new TextRun({ text: s.pertanyaan, size: 22, font: 'Times New Roman' }),
              ],
            })
        )
      )
    }

    p.push(
      new Paragraph({
        spacing: { before: 400 },
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: '— Selamat Mengerjakan —', italics: true, size: 22, font: 'Times New Roman' }),
        ],
      }),
    )

    return p
  }

  function buildJawabanSection(): Block[] {
    const p: Block[] = []

    p.push(
      new Paragraph({
        spacing: { after: 200 },
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: 'KUNCI JAWABAN', bold: true, size: 28, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: `${sekolah}`, size: 22, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({
        spacing: { after: 60 },
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: `${mapel} - ${jenjang}`, size: 22, font: 'Times New Roman' }),
        ],
      }),
      new Paragraph({ spacing: { after: 300 } }),
    )

    if (pgSoal.length > 0) {
      p.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: 'A. Pilihan Ganda', bold: true, size: 22, font: 'Times New Roman' })],
        }),
      )

      const pgRows: TableRow[] = []
      for (let i = 0; i < pgSoal.length; i += 5) {
        const row = pgSoal.slice(i, i + 5)
        pgRows.push(
          new TableRow({
            children: row.map(
              (s) =>
                new TableCell({
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ text: `${s.nomor}. ${s.jawaban}`, size: 22, font: 'Times New Roman' })],
                    }),
                  ],
                })
            ),
          })
        )
      }

      p.push(
        new Table({ rows: pgRows, width: { size: 100, type: WidthType.PERCENTAGE } }),
        new Paragraph({ spacing: { after: 200 } }),
      )
    }

    if (isianSoal.length > 0) {
      p.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: 'B. Isian Singkat', bold: true, size: 22, font: 'Times New Roman' })],
        }),
        ...isianSoal.map(
          (s) =>
            new Paragraph({
              spacing: { after: 60 },
              children: [
                new TextRun({ text: `${s.nomor}. `, bold: true, size: 22, font: 'Times New Roman' }),
                new TextRun({ text: s.jawaban, size: 22, font: 'Times New Roman' }),
              ],
            })
        ),
        new Paragraph({ spacing: { after: 200 } }),
      )
    }

    if (esaiSoal.length > 0) {
      p.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: 'C. Esai/Uraian', bold: true, size: 22, font: 'Times New Roman' })],
        }),
        ...esaiSoal.flatMap((s) => [
          new Paragraph({
            spacing: { before: 100, after: 40 },
            children: [
              new TextRun({ text: `${s.nomor}. `, bold: true, size: 22, font: 'Times New Roman' }),
              new TextRun({ text: `Jawaban: ${s.jawaban}`, size: 22, font: 'Times New Roman' }),
            ],
          }),
          ...(s.pembahasan
            ? [
                new Paragraph({
                  indent: { left: 360 },
                  spacing: { after: 80 },
                  children: [
                    new TextRun({ text: `Pembahasan: ${s.pembahasan}`, italics: true, size: 20, font: 'Times New Roman' }),
                  ],
                }),
              ]
            : []),
        ])
      )
    }

    return p
  }

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: 'Times New Roman',
            size: 22,
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: `${sekolah} - ${mapel}`, size: 18, font: 'Times New Roman', color: '666666' }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Halaman ', size: 18, font: 'Times New Roman' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 18, font: 'Times New Roman' }),
                ],
              }),
            ],
          }),
        },
        children: buildSoalSection(),
      },
      {
        properties: {
          page: {
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: 'KUNCI JAWABAN', size: 18, font: 'Times New Roman', color: '666666' }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({ text: 'Halaman ', size: 18, font: 'Times New Roman' }),
                  new TextRun({ children: [PageNumber.CURRENT], size: 18, font: 'Times New Roman' }),
                ],
              }),
            ],
          }),
        },
        children: buildJawabanSection(),
      },
    ],
  })

  const buffer = await Packer.toBuffer(doc)
  return Buffer.from(buffer)
}
