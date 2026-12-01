# CHECK_DOCKER — Чек-лист для запуска job-crawler

Запускает владелец локально. Агент не выполняет docker-команды.

## Шаг 1: Сборка образов

```
docker compose build
```

Ожидаемый результат: 4 образа, без ошибок.

## Шаг 2: Запуск сервисов

```
docker compose up -d
```

Ожидаемый результат: 4 сервиса healthy (db — после pg_isready).

## Шаг 3: Read path — поиск вакансий

```
curl -s http://localhost:8081/api/vacancies?query=go | jq .items[].title
```

Ожидаемый результат: ≥ 3 вакансии с "Go" в названии.

## Шаг 4: Read path — валидация

```
curl -s http://localhost:8081/api/vacancies?salary_from=abc
```

Ожидаемый результат: 400, JSON, не HTML.

## Шаг 5: Frontend — nginx отдаёт статику

```
curl -s http://localhost:8080
```

Ожидаемый результат: HTML nginx (индекс фронта).

## Шаг 6: Frontend — фильтрация в браузере

Открой [localhost:8080](http://localhost:8080) в браузере.

Ожидаемый результат:
- Поиск "angular" фильтрует вакансии
- Селект "Город" фильтрует
- Сортировка работает без перезагрузки

## Шаг 7: Write path — POST успешный

```
curl -s -X POST http://localhost:8082/api/applications -H "Content-Type: application/json" -d '{"vacancy_id":1,"name":"Test","email":"test@example.com","cover_letter":"Hello"}'
```

Ожидаемый результат: 200, JSON с `{"status":"created"}`.

## Шаг 8: Write path — POST валидация

```
curl -s -X POST http://localhost:8082/api/applications -H "Content-Type: application/json" -d '{"vacancy_id":0,"name":"","email":"x"}'
```

Ожидаемый результат: 400, JSON, не HTML.

## Шаг 9: Read path — не сломан после PHP

```
curl -s http://localhost:8081/api/vacancies?query=go | jq length
```

Ожидаемый результат: ≥ 3 (read path не сломан).

## Шаг 10: Write path — GET 404/405

```
curl -s -o /dev/null -w "%{http_code}" http://localhost:8082/api/applications
```

Ожидаемый результат: 404 или 405, не HTML-страница Apache.

## Что делать, если шаг не прошёл

Записать:
1. Какой шаг не прошёл
2. Полный вывод команды
3. Статус `docker compose ps`

Отдать разработчику на следующей итерации.
