# План разработки — job-crawler (вертикальный срез + PHP write path)

Фиксирую: три порта — nginx-фронт 8080, Go 8081, Apache PHP 8082. Шаг 3 остаётся как есть, шаг 5 не трогает frontend/. Ниже — полный план целиком, с PHP (свой веб-сервер) и тремя портами, одной версией, без отсылок к прошлым вариантам. Это финальный документ для README.

План разработки — job-crawler (вертикальный срез + PHP write path)

Приложение поиска работы: Angular 20 (фронт, nginx, 8080) → Go 1.24 (read path, 8081) → Postgres 16 (db). PHP 8.4 (write path, отклики, Apache, 8082). Три опубликованных порта, одна БД, один контракт ошибок. Всё в docker compose, одна команда up.

1. Что делаем и зачем

Один самый короткий путь до работающего среза: открыл страницу → увидел вакансии → отфильтровал (read path, Go). Потом — отклики (write path, PHP), отдельным шагом после закрытого среза, чтобы не отлаживать два нестабильных слоя сразу. Поиск и фильтрация — только Go, единственный источник правды по вакансиям. PHP не дублирует поиск: два источника правды разойдутся через месяц.

В README — одна строка: "Go — read path (поиск, фильтрация, ранжирование), PHP — write path (отклики, статусы), одно хранилище, разные таблицы".

Стек зафиксирован версиями, не latest: Angular 20 standalone, Go 1.24 (bookworm → alpine 3.21), Postgres 16-alpine, nginx:alpine, node:22-bookworm (сборка фронта), php:8.4-apache-alpine.

2. Структура репозитория
Копировать
job-crawler/
  docker-compose.yml
  .env.example
  CHECK_DOCKER.md
  frontend/Dockerfile
  frontend/package.json
  frontend/proxy.conf.json
  frontend/src/app/vacancies/
  go-service/Dockerfile
  go-service/main.go
  go-service/seed.sql
  php-service/Dockerfile
  php-service/public/index.php        (заглушка до шага 5)
  php-service/composer.json           (заглушка, без зависимостей)
  db/                                 (пустой, том — в compose)

Один репозиторий, не три. php-service/ до шага 5 — только заглушки (Dockerfile, public/index.php, composer.json), ничего внутри не пишется до шага 5.

3. Шаги (порядок обязателен, не перескакивать)
Шаг 1 — Go-сервис + сид (без compose, без фронта)
go-service/main.go — один файл, ~120 строк. GET /api/vacancies, query: query, city, salary_from, sort (salary_desc|title_asc, дефолт salary_desc). salary_from=abc → 400, {"error":"salary_from must be integer"}, Content-Type: application/json; charset=utf-8, никогда HTML. Один параметризованный SQL ($1, $2), без конкатенации. Пустая база → {"items":[],"total":0}. DATABASE_URL/API_PORT — os.Getenv с дефолтами (postgres://job-crawler:job-crawler@db:5432/job-crawler?sslmode=disable, 8080), без panic.
go-service/seed.sql — 30–50 INSERT в vacancies (id SERIAL PK, title TEXT NOT NULL, city TEXT, salary_from INT, description TEXT, source TEXT). 6–8 городов, 80000–450000, 3–4 источника. Реальные названия.
go-service/Dockerfile — build golang:1.24-bookworm, итог alpine:3.21 с одним бинарником. Go в рантайм не тащить.
Критерий: go build -o /tmp/job-crawler-api . без ошибок → бинарник стартует, слушает 8080, не падает 30 сек → ?salary_from=abc → 400 JSON. Без БД не падает.
Не делает: compose, фронт, nginx, PHP-каталог кроме заглушек, Redis, миграции, пакеты/интерфейсы, тесты, README, логгер, пагинацию, кэш, hh.ru. Ни одной docker-команды.
Шаг 2 — docker-compose.yml + .env.example (файлами, без запуска)
3 сервиса (не 4 — PHP добавляется в шаге 5):
frontend — build ./frontend, ports: ["8080:80"], depends_on: api;
api — build ./go-service, ports: ["8081:8080"], depends_on: db: condition: service_healthy;
db — image: postgres:16-alpine, том pgdata, healthcheck test: ["CMD-SHELL", "pg_isready -U job-crawler"], interval 5s, timeout 3s, retries 10, start_period 10s.
Одна сеть job-crawler_net, bridge, все 3 сервиса в ней. Ни одного latest. Имена хостов — api/db, не localhost.
.env.example — ровно 5 ключей: POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB, DATABASE_URL, API_PORT. Без реальных паролей.
Проверка — 9 пунктов глазами (не docker compose config — Docker у агента может отсутствовать): 1) 3 сервиса; 2) frontend: build + 8080:80 + depends_on api; 3) api: build + 8081:8080 + depends_on db с condition; 4) db: image + том + healthcheck с pg_isready; 5) одна сеть, все 3 в ней; 6) ни одного latest; 7) имена хостов api/db; 8) grep на хардкод postgres:// в go-service/ и frontend/ — пусто, os.Getenv есть; 9) .env.example — ровно 5 ключей.
Не делает: ни одной docker-команды, up/build/config не выполняет, фронт не пишет, main.go не меняет, php-service/ не трогает кроме заглушек, Redis/миграции/второй сервис/README не добавляет. Не публикует порт 8082 (шаг 5).
Шаг 3 — Фронт (nginx, 8080; без Go-запуска, без up)
frontend/package.json — скрипт build (ng build --configuration production), без husky/prettier, без глобальных установок.
frontend/Dockerfile — двухэтапный: build node:22-bookworm (npm ci → npm run build) → nginx:alpine со статикой из /usr/share/nginx/html. Не Apache — Apache в шаге 5, это другой сервис и другой порт.
frontend/src/app/vacancies/ — один standalone-компонент + VacanciesService (provideIn root, без сторов, без DI вне root): строка query, селект city (из сида + "Все"), селект sort, карточки (title, city, salary_from, source). HttpClient — только через сервис.
frontend/proxy.conf.json — /api → http://localhost:8081 (для ng serve без compose; только read path — /api/vacancies). environment.ts — apiUrl: '/api', не полный URL.
Критерий: npm ci && npm run build без ошибок, strict не ослаблять. ng serve/docker build/up не выполняются.
Не делает: не запускает ng serve/Docker, не трогает compose и Go, не добавляет сторы/RxJS сверх map, не трогает PHP/Redis/миграции/тесты/README.
Шаг 4 — Стыковка среза (владелец локально, агент — только CHECK_DOCKER.md)
Агент не запускает Docker (нет у агента). Готовит CHECK_DOCKER.md в job-crawler/ — чек-лист для владельца, ровно 6 шагов + раздел "Что делать, если шаг не прошёл", ни одной docker-команды вне блока кода:
docker compose build — 3 образа, без ошибок;
docker compose up -d — 3 сервиса healthy (db — после pg_isready);
curl -s http://localhost:8081/api/vacancies?query=go | jq .items[].title — ≥ 3 с "Go";
curl -s http://localhost:8081/api/vacancies?salary_from=abc — 400, JSON, не HTML;
curl -s http://localhost:8080 — HTML nginx (индекс фронта);
браузер localhost:8080 — поиск "angular" фильтрует, селект города фильтрует, сортировка без перезагрузки.
Не прошёл шаг → не править код, записать: какой шаг, вывод команды, статус docker compose ps — отдать агенту на следующей итерации шага 1.
Критерий для агента: файл существует, 6 шагов + раздел, только команды с ожидаемым выводом, ни одного "проверь глазами".
Не делает: не запускает Docker, не пишет код, не правит найденное, не добавляет PHP/Redis/миграции/README сверх файла.
Шаг 5 — PHP: отклики (write path, свой веб-сервер, порт 8082)
php-service/Dockerfile — FROM php:8.4-apache-alpine. Один public/index.php (DocumentRoot = /var/www/html/public — Apache туда смотрит по умолчанию, vhost-файл не нужен). mod_rewrite не включать — роутинга нет, один файл = один путь. Единственное расширение — pdo_pgsql (docker-php-ext-install pdo_pgsql). Без composer, без зависимостей. Не php:8.4-fpm-* — FPM-вариант исключён из плана полностью.
Один endpoint: POST /api/applications в public/index.php (не роутер — один файл, REQUEST_URI не разбирать). Тело: {vacancy_id, name, email, cover_letter?}. Валидация: vacancy_id int > 0, email не пустой + содержит @, name не пустой ≤ 200 символов. Ошибка → 400, {"error":"..."}, JSON, не HTML — тот же контракт, что в шаге 1 для Go (единый формат на обоих входах).
Запись в ту же db (шаг 2), таблица applications (id SERIAL PK, vacancy_id INT NOT NULL, name TEXT NOT NULL, email TEXT NOT NULL, cover_letter TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT now()). Не своя БД, не второй контейнер Postgres. Подключение — pgsql:host=db;... из getenv, не хардкод.
docker-compose.yml — 4-й сервис applications: build: ./php-service, ports: ["8082:80"], depends_on: db: condition: service_healthy. Не depends_on api. Не публиковать 9000 (FPM-порта не существует в этом варианте). Сеть — та же job-crawler_net, не новая.
go-service/main.go — не трогать. Никакого reverse proxy, никакого /api/applications/* в Go. Go отдаёт только /api/vacancies. Два независимых входа.
frontend/ — не трогать. Ни proxy.conf.json (dev), ни nginx-конфиг (prod), ни компонент. Прокси для /api/applications/* во фронт добавляется в шаге 8, не здесь. Шаг 5 проверяется только curl'ом на 8082, не через фронт.
Критерий (владелец локально; агент — файлы + php -l если PHP есть, иначе глазами):
агент: index.php синтаксис валиден; compose — 4 сервиса, 1 сеть, 1 db, у applications ports: ["8082:80"] + depends_on db healthy, в compose нет 9000; main.go не изменён (grep: нет applications, нет ReverseProxy — пусто); git diff по frontend/ пуст;
владелец (up -d после шага 4): POST 200 ({"vacancy_id":1,...}), POST 400 (vacancy_id:0, name:"", email:"x" — JSON, не HTML), ?query=go на 8081 — по-прежнему ≥ 3 (read path не сломан; db одна на двоих, если 4-й сервис положил db — read упадёт), GET /api/applications на 8082 — 404/405, не HTML-страница Apache по умолчанию (если HTML — index.php не подхватился, DocumentRoot не тот).
Не делает: не трогает main.go и frontend/ (проверка — git diff пуст по обоим). Не добавляет GET-список откликов, статусы, авторизацию. Не создаёт вторую БД. Не публикует 9000. Не включает mod_rewrite/роутинг. Не добавляет composer-зависимости. Не трогает seed.sql/vacancies. Не добавляет Redis/миграции/индексы (шаги 6–7). Не пишет README сверх обновления CHECK_DOCKER.md (добавить шаг 5: 4 curl'а — 2 POST, 1 read-path, 1 GET-404).
Формат результата: 1) файлы (4 строки: Dockerfile, public/index.php, изменённый docker-compose.yml; main.go — НЕ изменён, это строка результата, не файл; frontend/ — git diff пуст, строка результата), 2) 4 проверки глазами с цитатами строк, 3) что сломалось при стыковке Apache (index.php не подхватился / DocumentRoot не тот / pdo_pgsql не включился / 4-й сервис положил db и read path упал / сеть applications:80 не ответила) и как починил — 3–5 строк, обязательный пункт, 4) запрещённое — пустым списком.
Шаг 6 — Индексы Postgres (ускорение read path, после write path)
(city, salary_from) и GIN на tsvector из title + description. Добавлять, когда EXPLAIN покажет seq scan на сиде ≥ 5k строк (через generate_series), не на 50 строках. Показать "до/после" в README. Не трогает applications (write path не двигается после шага 5).
Шаг 7 — Redis-кэш (только когда замерил, что на 5k медленно)
redis:7-alpine в compose (5-й сервис), Go пишет search:{md5(query+params)} на 60s. На 5k строках без кэша 8–15 мс — кэш не нужен, добавлять на 100k. Не трогает PHP.
Шаг 8 — Форма отклика во фронте (единственное касание frontend/ после шага 3)
Компонент формы + прокси /api/applications/* в proxy.conf.json (dev → localhost:8082) и nginx-конфиге фронта (prod → http://applications:80). До шага 8 фронт ходит только в Go. Не шаг 5.

Порядок 5→6→7→8 фиксирован: write path до оптимизаций read (иначе индексы зафиксируют схему под read, а отклики её двинут). Форма — последняя: фронт не трогается 4 шага подряд.

4. Правила (не нарушать на любом шаге)
Ни одной docker-команды в критериях шагов 1–3 и 5 (агент без Docker). Docker запускает владелец в шагах 4 и 5.
Ни одного latest. Ни одного http.Error/HTML-ошибки ни в Go, ни в PHP. Никакой конкатенации SQL. Никаких хардкодов строк соединения — только os.Getenv/getenv + compose + .env.example.
До шага 5: compose — 3 сервиса, порт 8082 не публикуется, php-service/ — заглушки. Шаг 2, добавивший 4-й сервис или 8082, не закрыт.
Шаг 5 не трогает main.go и frontend/ (git diff пуст — пункт критерия, не пожелание). FPM не возвращается в план ни в каком шаге.
Следующий шаг — только когда "запрещённое" пусто и критерий пройден дословно. Агент шага 1, добавивший логгер/пагинацию "на всякий случай", — шаг 1 не закрыт, шаг 2 не отдаётся.
5. Что НЕ входит в этот план

Второй контейнер БД, второй веб-сервер кроме Apache шага 5, FPM, hh.ru/внешние API, очереди, вебсокеты, авторизация, статусы откликов, GET-список откликов, миграции (golang-migrate), тесты, CI, линтеры, README-архитектура сверх CHECK_DOCKER.md. Всё это — после шага 8, отдельным планом.

6. Критерий готовности всего плана

docker compose up -d (владелец, после шага 5) → docker compose ps — 4 сервиса healthy (db, api, frontend, applications; applications — с опубликованным 8082) → 7 curl'ов проходят дословно: 3 из шага 4 (query=go ≥ 3; salary_from=abc → 400 JSON; 8080 → HTML nginx) + 4 из шага 5 (POST 200, POST 400 JSON не HTML, read path на 8081 всё ещё ≥ 3, GET /api/applications на 8082 → 404/405 не-HTML) → браузер localhost:8080 фильтрует без перезагрузки (шаг 4). Форма отклика — не в критерии плана (шаг 8 отдельно).

Хоть один curl не прошёл → план не выполнен; код правит агент на следующей итерации шага 1 или 5 (по тому, какой curl упал), не владелец.

Зафиксировано до шага 1: три порта (8080 nginx / 8081 Go / 8082 Apache), шаг 3 остаётся, шаг 5 не трогает frontend/ и main.go, FPM исключён. Что не зафиксировано и спросит агент шага 2, если не задать сейчас: порт 8082 в dev-прокси фронта — шаг 8 добавит /api/applications/* → localhost:8082 в proxy.conf.json, но сам proxy.conf.json пишется в шаге 3. Если в шаге 3 прокси уже знает про 8082 — шаг 8 не трогает dev-прокси, только nginx-конфиг prod. Если шаг 3 не знает — шаг 8 правит оба. Реши до шага 3: прокси в шаге 3 знает про 8082 заранее (одна строка-заглушка) или нет? Одна строка в шаге 3 — и шаг 8 трогает только nginx; без неё — шаг 8 трогает два файла. На срез и критерии шагов 1–5 это не влияет, влияет только на то, сколько файлов правит шаг 8.