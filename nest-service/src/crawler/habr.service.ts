import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { Vacancy } from '../vacancy.entity';

interface HabrVacancyItem {
  id: number;
  name: string;
  area: number;
  description?: string;
  salary?: { from?: number | string | null };
}

@Injectable()
export class HabrService {
  async search(query: string, city: string): Promise<Vacancy[]> {
    try {
      const response = await axios.get('https://career.habr.com/api/vacancies', {
        params: { q: query || 'developer', city: this.parseCityToHabrCode(city) },
        headers: { 'User-Agent': this.getRandomUA() }
      });

      const items: HabrVacancyItem[] = response.data.vacancies ?? [];

      return items.map(item => ({
        id: item.id,
        title: item.name,
        city: this.parseHabrCity(item.area),
        salaryFrom: this.parseSalary(String(item.salary?.from ?? '0')),
        description: item.description || '',
        source: 'habr.com',
        url: `https://career.habr.com/vacancies/${item.id}`
      }));
    } catch (error) {
      console.error('Habr search error:', error instanceof Error ? error.message : String(error));
      return [];
    }
  }

  private parseCityToHabrCode(city: string): number | undefined {
    const cityMap: Record<string, number> = {
      'Москва': 1,
      'Санкт-Петербург': 2,
      'Казань': 31,
      'Новосибирск': 78,
      'Екатеринбург': 64
    };

    return cityMap[city] ?? undefined;
  }

  private parseHabrCity(areaCode: number): string {
    const cityMap: Record<string, string> = {
      '1': 'Москва',
      '2': 'Санкт-Петербург',
      '31': 'Казань',
      '78': 'Новосибирск',
      '64': 'Екатеринбург'
    };

    return cityMap[String(areaCode)] ?? 'Не указан';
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