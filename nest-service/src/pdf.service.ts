import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
const pdfMake = require('pdfmake');

const FONT_DIR = path.join(__dirname, '..', 'node_modules', 'roboto-font', 'fonts', 'Roboto');

@Injectable()
export class PdfService {
  async fromVacancy(v: any): Promise<Buffer> {
    const printer = new pdfMake({
      Roboto: {
        normal: fs.readFileSync(path.join(FONT_DIR, 'roboto-regular-webfont.ttf')),
        bold: fs.readFileSync(path.join(FONT_DIR, 'roboto-medium-webfont.ttf')),
        italics: fs.readFileSync(path.join(FONT_DIR, 'roboto-italic-webfont.ttf')),
        bolditalics: fs.readFileSync(path.join(FONT_DIR, 'roboto-mediumitalic-webfont.ttf')),
      },
    });

    const doc = printer.createPdfKitDocument({
      defaultStyle: { font: 'Roboto' },
      content: [
        { text: v.name, style: 'title' },
        { text: v.salary?.from ? `Зарплата: от ${v.salary.from}` : '', margin: [0, 8, 0, 0] },
        { text: v.description ?? '', margin: [0, 8, 0, 0] },
      ],
      styles: { title: { fontSize: 16, bold: true }, sub: { fontSize: 12 } },
    });

    return new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      doc.on('data', (c: any) => chunks.push(c));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', (e: any) => reject(e));
      doc.end();
    });
  }
}