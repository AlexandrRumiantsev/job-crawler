import { Controller, Get, Query } from '@nestjs/common';
import { Vacancy } from './vacancy.entity';
import { VacancyRepository } from './vacancy.repository';

interface VacanciesQuery {
  q?: string;
  city?: string;
  sort?: 'salary_desc' | 'title_asc';
}

@Controller('api')
export class VacanciesController {
  constructor(
    private vacancyRepo: VacancyRepository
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
}