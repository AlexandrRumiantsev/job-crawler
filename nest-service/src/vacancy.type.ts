export interface Vacancy {
  id: number;
  title: string;
  company: string;
  location: string;
  url: string;
  publishedAt: Date;
}

// Типы для сервисов
export interface SearchParams {
  query?: string;
  location?: string;
}

export interface ServiceResponse {
  vacancies: Vacancy[];
  totalCount?: number;
}