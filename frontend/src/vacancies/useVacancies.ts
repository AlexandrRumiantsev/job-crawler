import { useState, useEffect, useCallback } from 'react';

export interface Vacancy {
  id: number;
  title: string;
  city: string;
  salary_from: number;
  description: string;
  source: string;
}

export interface VacanciesResponse {
  items: Vacancy[];
  total: number;
}

export interface VacanciesParams {
  query?: string;
  city?: string;
  sort?: string;
  salary_from?: string;
}

function buildParams(params: VacanciesParams): string {
  const parts: string[] = [];
  if (params.query) parts.push(`query=${encodeURIComponent(params.query)}`);
  if (params.city) parts.push(`city=${encodeURIComponent(params.city)}`);
  if (params.sort) parts.push(`sort=${encodeURIComponent(params.sort)}`);
  if (params.salary_from) parts.push(`salary_from=${encodeURIComponent(params.salary_from)}`);
  return parts.join('&');
}

export function useVacancies(query?: string, city?: string, sort?: string, salary_from?: string) {
  const [vacancies, setVacancies] = useState<Vacancy[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchVacancies = useCallback(async () => {
    setLoading(true);
    try {
      const qs = buildParams({ query, city, sort, salary_from });
      const res = await fetch(`http://localhost:8081/api/vacancies?${qs}`);
      if (!res.ok) {
        setVacancies([]);
        return;
      }
      const data: VacanciesResponse = await res.json();
      setVacancies(data.items);
    } catch {
      setVacancies([]);
    } finally {
      setLoading(false);
    }
  }, [query, city, sort, salary_from]);

  useEffect(() => {
    fetchVacancies();
  }, [fetchVacancies]);

  return { vacancies, loading, refetch: fetchVacancies };
}
