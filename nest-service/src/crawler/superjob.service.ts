import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { Vacancy } from '../vacancy.entity';

interface SuperJobVacancyItem {
  id: number;
  profession: string;
  town: string;
  payment_from?: number | string | null;
  description?: string;
  url: string;
}

@Injectable()
export class SuperJobService {
  async search(query: string, city: string): Promise<Vacancy[]> {
    try {
      const response = await axios.get<{ objects: SuperJobVacancyItem[] }>(
        'https://www.superjob.ru/find/vacancy/',
        {
          params: { q: query || 'developer', area: this.parseCityToSuperJobCode(city) },
          headers: { 'User-Agent': this.getRandomUA() }
        }
      );

      const items: SuperJobVacancyItem[] = response.data.objects ?? [];

      return items.map(item => ({
        id: item.id,
        title: item.profession,
        city: this.parseSuperJobCity(item.town),
        salaryFrom: this.parseSalary(String(item.payment_from ?? '0')),
        description: item.description || '',
        source: 'superjob.ru',
        url: item.url
      }));
    } catch (error) {
      console.error('SuperJob search error:', error instanceof Error ? error.message : String(error));
      return [];
    }
  }

  private parseCityToSuperJobCode(city: string): number | undefined {
    const cityMap: Record<string, number> = {
      'Москва': 1,
      'Санкт-Петербург': 2,
      'Казань': 31,
      'Новосибирск': 78,
      'Екатеринбург': 64
    };

    return cityMap[city] ?? undefined;
  }

  private parseSuperJobCity(town: string): string {
    const cityMap: Record<string, string> = {
      'Москва': 'Москва',
      'Санкт-Петербург': 'Санкт-Петербург',
      'Казань': 'Казань',
      'Новосибирск': 'Новосибирск',
      'Екатеринбург': 'Екатеринбург'
    };

    return cityMap[town] ?? 'Не указан';
  }

  private parseSalary(text: string): number {
    let result = 0;

    text = text.replace(/\s+/g, '').replace(',', '');
    const parts = text.split('-');

    if (parts.length === 1) {
      result = parseInt(parts[0]) || 0;
    } else if (parts.length >= 2) {
      result = parseInt(parts[0]) || 0;
    }

    return result;
  }

  private getRandomUA(): string {
    const userAgents = [
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
    ];

    return userAgents[Math.floor(Math.random() * userAgents.length)] ?? '';
  }
}