import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vacancy } from '../vacancy.entity';
import { HHServise } from '../crawler/hh.service';
import { HabrService } from '../crawler/habr.service';
import { SuperJobService } from '../crawler/superjob.service';

@Injectable()
export class SchedulerService implements OnModuleInit {
  private interval = 5 * 60 * 1000;

  constructor(
    @InjectRepository(Vacancy)
    private vacancyRepo: Repository<Vacancy>,
    private hhService: HHServise,
    private habrService: HabrService,
    private superJobService: SuperJobService
  ) {}

  async onModuleInit() {
    this.start();
  }

  async start() {
    setInterval(async () => {
      try {
        const vacancies = await this.crawlAll();
        await this.vacancyRepo.save(vacancies);
        console.log(`Inserted ${vacancies.length} new vacancies`);
      } catch (error) {
        console.error('Scheduler error:', error instanceof Error ? error.message : String(error));
      }
    }, this.interval);
  }

  private async crawlAll(): Promise<Vacancy[]> {
    const allVacancies: Vacancy[] = [];

    const hhVacancies = await this.hhService.search('', '');
    allVacancies.push(...hhVacancies);

    /*
     TODO Доделать
    const habrVacancies = await this.habrService.search('', '');
    allVacancies.push(...habrVacancies);

    const superjobVacancies = await this.superJobService.search('', '');
    allVacancies.push(...superjobVacancies);
    */

    return allVacancies;
  }
}