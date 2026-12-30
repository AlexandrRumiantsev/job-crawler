import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';
const pdfMake = require('pdfmake');

@Injectable()
export class PdfService {
  private readonly logger = new Logger(PdfService.name);
  private readonly printer: any;
  private readonly fontDir: string;

  constructor() {
    const pkgDir = path.dirname(require.resolve('roboto-font/package.json'));
    this.fontDir = path.join(pkgDir, 'fonts', 'Roboto');

    const files = [
      'roboto-regular-webfont.ttf',
      'roboto-bold-webfont.ttf',
      'roboto-italic-webfont.ttf',
      'roboto-bolditalic-webfont.ttf',
    ];
    for (const f of files) {
      const p = path.join(this.fontDir, f);
      if (!fs.existsSync(p)) {
        throw new Error(`PDF font missing: ${p}`);
      }
    }

    const font = (name: string) => fs.readFileSync(path.join(this.fontDir, name));

    this.printer = new pdfMake({
      Roboto: {
        normal: font('roboto-regular-webfont.ttf'),
        bold: font('roboto-bold-webfont.ttf'),
        italics: font('roboto-italic-webfont.ttf'),
        bolditalics: font('roboto-bolditalic-webfont.ttf'),
      },
    });

    this.logger.log(`PdfService ready, fontDir=${this.fontDir}`);
  }

  async fromVacancy(v: any): Promise<Buffer> {
  const doc = this.printer.createPdfKitDocument({
    defaultStyle: { font: 'Roboto' },
    content: [
      { text: v?.name ?? '', style: 'title' },
      { text: v?.salary?.from ? `Зарплата: от ${v.salary.from}` : '', margin: [0, 8, 0, 0] },
      { text: v?.description ?? '', margin: [0, 8, 0, 0] },
    ],
    styles: { title: { fontSize: 16, bold: true }, sub: { fontSize: 12 } },
  });

  return new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    doc.on('data', (c: any) => {
      chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
    });
    doc.on('end', () => {
      const buf = Buffer.concat(chunks);
      console.log('END chunks:', chunks.length, 'buf isBuffer:', Buffer.isBuffer(buf), 'len:', buf.length);
      resolve(buf);
    });
    doc.on('error', reject);
    doc.end();
  });
}
}