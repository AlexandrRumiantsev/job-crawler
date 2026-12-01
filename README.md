# job-crawler

Приложение поиска работы с тремя сервисами в Docker Compose:

- **React 19** (фронтенд, nginx, порт **8080**)
- **Go 1.24** (read path — поиск и фильтрация вакансий, порт **8081**)
- **PHP 8.4** (write path — отклики на вакансии, Apache, порт **8082**)
- **Postgres 16** (общая база данных)

Один `docker compose up` — всё запускается.

## Архитектура

```
браузер → nginx:8080 → React 19
              ↓ /api
          Go API:8081 → Postgres:5432
              ↓
          PHP/Apache:8082 → Postgres:5432
```

- **Go** — единственный источник правды по вакансиям. `GET /api/vacancies` с фильтрами.
- **PHP** — только отклики. `POST /api/applications`.
- **React** — карточки вакансий, фильтры по городу/зарплате, сортировка.
- Один Postgres, одна сеть `job-crawler_net`, один контракт ошибок (`{"error":"..."}`).

## Структура

```
job-crawler/
├── docker-compose.yml          # 4 сервиса, 1 сеть
├── docker-compose.dev.yml      # только DB для dev-режима
├── .env.example                # переменные окружения
├── CHECK_DOCKER.md             # чек-лист для запуска
├── scripts/
│   └── dev.sh                  # запуск dev-режима
├── frontend/                   # React 19 + Vite
│   ├── Dockerfile
│   ├── vite.config.ts
│   ├── src/App.tsx
│   └── src/vacancies/useVacancies.ts
├── go-service/                 # Go API
│   ├── main.go
│   ├── go.mod
│   ├── seed.sql                # 50 вакансий
│   └── Dockerfile
├── php-service/                # PHP отклики
│   ├── public/index.php
│   ├── Dockerfile
│   └── composer.json
└── db/                         # том Postgres
```

## Dev mode

Полный dev-режим: DB в Docker, Go и React локально.

```bash
./scripts/dev.sh
```

Запускает:
- **DB** — Docker (порт 5432)
- **Go API** — `go run main.go` (порт 8081)
- **React** — Vite dev (порт 5173)

Ctrl+C — останавливает всё.

Или по отдельности:

```bash
# 1. DB
docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d

# 2. Go (в другом терминале)
cd go-service
DATABASE_URL="postgres://job-crawler:job-crawler@localhost:5432/job-crawler?sslmode=disable" API_PORT=8081 go run main.go

# 3. Frontend (ещё один терминал)
cd frontend
npm install
npm run dev
```

| Что | URL |
|-----|-----|
| Frontend | http://localhost:5173 |
| Go API | http://localhost:8081 |
| DB | localhost:5432 |

## Запуск

### 1. Подготовка

```bash
cp .env.example .env
```

### 2. Сборка и запуск

```bash
docker compose build
docker compose up -d
```

Через 10–15 секунд все 4 сервиса будут healthy.

### 3. Проверка

| Что | Команда | Ожидаемый результат |
|-----|---------|---------------------|
| Frontend | `curl -s http://localhost:8080` | HTML nginx |
| Поиск | `curl -s http://localhost:8081/api/vacancies?query=go` | ≥ 3 вакансий |
| Валидация | `curl -s http://localhost:8081/api/vacancies?salary_from=abc` | 400 `{"error":"salary_from must be integer"}` |
| Отклик | `curl -s -X POST http://localhost:8082/api/applications -H "Content-Type: application/json" -d '{"vacancy_id":1,"name":"Test","email":"test@example.com"}'` | 200 `{"status":"created","vacancy_id":1}` |
| Статус сервисов | `docker compose ps` | 4 healthy |

Или открой [localhost:8080](http://localhost:8080) в браузере.

### 4. Разработка (только фронтенд)

```bash
cd frontend
npm install
npm run dev
```

Vite запустится на `localhost:5173`, прокси `/api` → `localhost:8081`.

## API

### Go — вакансии

```
GET /api/vacancies?query=&city=&salary_from=&sort=
```

| Параметр | Описание | Пример |
|----------|----------|--------|
| `query` | Поиск по названию и описанию | `query=go` |
| `city` | Фильтр по городу | `city=Москва` |
| `salary_from` | Минимальная зарплата | `salary_from=200000` |
| `sort` | Сортировка | `salary_desc` (по умолчанию), `title_asc` |

**Ответ:**
```json
{
  "items": [
    {
      "id": 1,
      "title": "Go-разработчик",
      "city": "Москва",
      "salary_from": 250000,
      "description": "...",
      "source": "hh.ru"
    }
  ],
  "total": 42
}
```

**Ошибки:**
```json
{"error": "salary_from must be integer"}
```

### PHP — отклики

```
POST /api/applications
```

**Тело:**
```json
{
  "vacancy_id": 1,
  "name": "Иван Иванов",
  "email": "ivan@example.com",
  "cover_letter": "Хочу работать у вас"
}
```

| Поле | Обязательное | Ограничение |
|------|-------------|-------------|
| `vacancy_id` | да | int > 0 |
| `name` | да | строка, ≤ 200 символов |
| `email` | да | содержит `@` |
| `cover_letter` | нет | строка |

**Ответ 200:**
```json
{"status": "created", "vacancy_id": 1}
```

**Ошибки 400:**
```json
{"error": "vacancy_id must be a positive integer"}
```

## Переменные окружения

| Ключ | По умолчанию | Описание |
|------|-------------|----------|
| `POSTGRES_USER` | `job-crawler` | Пользователь БД |
| `POSTGRES_PASSWORD` | `job-crawler` | Пароль БД |
| `POSTGRES_DB` | `job-crawler` | Имя БД |
| `DATABASE_URL` | `postgres://...` | URL подключения |
| `API_PORT` | `8081` | Порт Go API |

## Утилитарные команды

```bash
# Остановить всё
docker compose down

# Остановить и удалить данные
docker compose down -v

# Пересобрать и запустить
docker compose up -d --build

# Логи
docker compose logs -f

# Логи конкретного сервиса
docker compose logs -f api
```
