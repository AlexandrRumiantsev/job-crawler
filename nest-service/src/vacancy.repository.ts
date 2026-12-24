import { Repository } from 'typeorm';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Vacancy } from './vacancy.entity';

@Injectable()
export class VacancyRepository {
  constructor(
    @InjectRepository(Vacancy)
    private readonly repo: Repository<Vacancy>
  ) {}

  async findWithFilters(query?: string, city?: string): Promise<Vacancy[]> {
    const qb = this.repo.createQueryBuilder('vacancy');

    if (query) {
      qb.where(`vacancy.title ILIKE :q OR vacancy.description ILIKE :q`, { q: `%${query}%` });
    }

    if (city) {
      qb.andWhere(`vacancy.city = :city`, { city });
    }

    return qb.getMany();
  }
}