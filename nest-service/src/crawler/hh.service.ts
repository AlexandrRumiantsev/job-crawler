import { Injectable } from '@nestjs/common';
import axios from 'axios';
import { Vacancy } from '../vacancy.entity';

export interface HHVacancyItem {
  id: number;
  name: string;
  area: number;
  description?: string;
  salary?: { from?: number | string | null };
  url: string;
}

@Injectable()
export class HHServise {
  async search(query: string, city: string): Promise<Vacancy[]> {
    try {
      const response = await axios.get<{ items: HHVacancyItem[] }>('https://api.hh.ru/vacancies', {
        params: { q: query || 'developer', area: this.parseCityToHHCode(city) ? String(this.parseCityToHHCode(city)) : undefined },
        headers: { 
          'User-Agent': this.getRandomUA(),
          'Authorization': `Bearer ${process.env.HH_TOKEN}`
        }
      });

      const items: HHVacancyItem[] = response.data.items ?? [];

      return items.map(item => ({
        id: item.id,
        title: item.name,
        city: this.parseHHCity(item.area),
        salaryFrom: this.parseSalary(String(item.salary?.from ?? '0')),
        description: item.description || '',
        source: 'hh.ru',
        url: item.url
      }));
    } catch (error) {
      console.error('HH search error:', error instanceof Error ? error.message : String(error));
      return [];
    }
  }

  // Получение вакансии на прямую через АПИ 
  // TODO подумать как сделать развилку, получать либо из БД, либо по АПИ
  async getVacancy(id: string): Promise<null | string> {
    // TODO Продумать стандартизацию для успешных ответов и ошибок
    try {
      // TODO Убрать урлы
      const response = await axios.get<{ items: HHVacancyItem }>(`https://api.hh.ru/vacancies/${id}`, {
        headers: { 
          'User-Agent': this.getRandomUA(),
          'Authorization': `Bearer ${process.env.HH_TOKEN}`
        }
      });

      return JSON.stringify(response.data)
    } catch (error) {
      console.error(error)
      return null
    }
  }

  private parseCityToHHCode(city: string): number | undefined {
    const cityMap: Record<string, number> = {
      'Москва': 1,
      'Санкт-Петербург': 2,
      'Казань': 31,
      'Новосибирск': 78,
      'Екатеринбург': 64,
      'Нижний Новгород': 45,
      'Самара': 92,
      'Ростов-на-Дону': 139,
      'Уфа': 85,
      'Краснодар': 107,
      'Воронеж': 61,
      'Пермь': 72
    };

    return cityMap[city] ?? undefined;
  }

  private parseHHCity(areaCode: number): string {
    const cityMap: Record<string, string> = {
      '1': 'Москва',
      '2': 'Санкт-Петербург',
      '31': 'Казань',
      '78': 'Новосибирск',
      '64': 'Екатеринбург',
      '45': 'Нижний Новгород',
      '92': 'Самара',
      '139': 'Ростов-на-Дону',
      '85': 'Уфа',
      '107': 'Краснодар',
      '61': 'Воронеж',
      '72': 'Пермь'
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

    return userAgents[Math.floor(Math.random() * userAgents.length)];
  }
}