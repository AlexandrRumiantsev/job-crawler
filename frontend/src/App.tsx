import { useState } from 'react';
import { useVacancies, Vacancy } from './vacancies/useVacancies';

const CITIES = [
  'Москва',
  'Санкт-Петербург',
  'Казань',
  'Новосибирск',
  'Екатеринбург',
];

export default function App() {
  const [query, setQuery] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('salary_desc');

  const { vacancies, loading } = useVacancies({ query, city, sort });

  return (
    <div className="container">
      <h1>Job Crawler</h1>

      <div className="filters">
        <input
          type="text"
          placeholder="Поиск..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select value={city} onChange={(e) => setCity(e.target.value)}>
          <option value="">Все города</option>
          {CITIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="salary_desc">Зарплата ↓</option>
          <option value="title_asc">Название ↑</option>
        </select>
      </div>

      {loading && <p className="empty">Загрузка...</p>}

      {!loading && vacancies.length === 0 && (
        <p className="empty">Ничего не найдено</p>
      )}

      {!loading && vacancies.map((v) => (
        <div key={v.id} className="vacancy-card">
          <div className="vacancy-title">{v.title}</div>
          <div className="vacancy-meta">
            <span>{v.city}</span>
            <span>
              {v.salary_from ? `${v.salary_from.toLocaleString('ru-RU')} ₽` : 'Зарплата не указана'}
            </span>
            <span className="vacancy-source">{v.source}</span>
          </div>
          {v.description && (
            <div className="vacancy-description">{v.description}</div>
          )}
        </div>
      ))}
    </div>
  );
}
