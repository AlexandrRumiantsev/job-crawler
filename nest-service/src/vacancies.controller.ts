import { Controller, Get, Header, NotFoundException, Param, Query } from '@nestjs/common';
import { Vacancy } from './vacancy.entity';
import { VacancyRepository } from './vacancy.repository';
import { HHServise, HHVacancyItem } from './crawler/hh.service';
import { PdfService } from './pdf.service';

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
  @Header('Content-Type', 'application/pdf')
  @Header('Content-Disposition', 'attachment; filename="vacancy.pdf"')
  async downloadVacancyPdf(@Param('id') id: string): Promise<Buffer> {
    const vacancy = await this.hhService.getVacancy(id);
    if (!vacancy) throw new NotFoundException('Вакансия не найдена');

    return this.pdfService.fromVacancy(JSON.parse(vacancy));
  }
}