import { Controller, Get, Header, NotFoundException, Param, Query, Res } from '@nestjs/common';
import { Vacancy } from './vacancy.entity';
import { VacancyRepository } from './vacancy.repository';
import { HHServise, HHVacancyItem } from './crawler/hh.service';
import { PdfService } from './pdf.service';
import type { Response } from 'express';

interface VacanciesQuery {
  q?: string;
  city?: string;
  sort?: 'salary_desc' | 'title_asc';
}

@Controller('api')
export class VacanciesController {
  constructor(
    private vacancyRepo: VacancyRepository,
    private hhService: HHServise,
    private pdfService: PdfService,
  ) {}

  @Get('/vacancies')
  async getVacancies(@Query() query: VacanciesQuery): Promise<{ items: Vacancy[]; total: number }> {
    const vacancies = await this.vacancyRepo.findWithFilters(query.q, query.city);

    if (query.sort === 'salary_desc') {
      vacancies.sort((a, b) => (b.salaryFrom ?? 0) - (a.salaryFrom ?? 0));
    } else if (query.sort === 'title_asc') {
      vacancies.sort((a, b) => (a.title ?? '').localeCompare(b.title ?? ''));
    }

    return { items: vacancies, total: vacancies.length };
  }

  @Get('/vacancy/:id')
  async getVacancy(@Param('id') id: string): Promise<HHVacancyItem | null | string> {
    return this.hhService.getVacancy(id);
  }

  @Get('/vacancy/:id/pdf')
async downloadVacancyPdf(
  @Param('id') id: string,
  @Res({ passthrough: true }) res: Response,   // passthrough — чтобы Nest не падал без return
) {
  const vacancy = await this.hhService.getVacancy(id);
  if (!vacancy) throw new NotFoundException('Вакансия не найдена');

  const v = typeof vacancy === 'string' ? JSON.parse(vacancy) : vacancy;
  const buf: Buffer = await this.pdfService.fromVacancy(v);

  res.set({
    'Content-Type': 'application/pdf',
    'Content-Disposition': 'attachment; filename="vacancy.pdf"',
  });
  res.end(buf);
}
}