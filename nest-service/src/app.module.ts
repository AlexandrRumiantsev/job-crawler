import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Vacancy } from './vacancy.entity';
import { HHServise } from './crawler/hh.service';
import { HabrService } from './crawler/habr.service';
import { SuperJobService } from './crawler/superjob.service';
import { SchedulerService } from './scheduler/scheduler.service';
import { VacanciesController } from './vacancies.controller';
import { CrawlController } from './crawl.controller';
import { VacancyRepository } from './vacancy.repository';
import { PdfService } from './pdf.service';
import { ConfigModule } from '@nestjs/config';
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: ['.env', '.env.local'] }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST ?? 'localhost',
      port: parseInt(process.env.DB_PORT ?? '5432', 10),
      username: process.env.DB_USER ?? 'job-crawler',
      password: process.env.DB_PASSWORD ?? 'job-crawler',
      database: process.env.DB_NAME ?? 'job-crawler',
      entities: [Vacancy],
      synchronize: true,
      logging: false
    }),
    TypeOrmModule.forFeature([Vacancy])
  ],
  controllers: [VacanciesController, CrawlController],
  providers: [
    PdfService,
    HHServise,
    HabrService,
    SuperJobService,
    SchedulerService,
    VacancyRepository
  ]
})
export class AppModule {}