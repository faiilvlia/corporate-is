# Платформа интернет-магазина автозапчастей «Veloce» (React + Django)

Итоговое задание блока React (вариант **Д11-М1**): полнофункциональная веб-платформа, объединяющая витрину покупателя и рабочее место персонала в одном React SPA поверх REST API на Django + DRF.

- **Домен (Д11 — Автозапчасти)**: подбор запчастей по марке, модели и году выпуска автомобиля, личный «Гараж» покупателя (хранится в базе данных), фильтрация каталога по гаражу и проверка совместимости при оформлении заказа на сервере и в интерфейсе.
- **Модуль (М1 — Отзывы и рейтинг)**: оценка от 1 до 5 (доступный с клавиатуры компонент звёздного рейтинга), отзывы разрешены только покупателям с выполненным заказом (`can_review`), обязательная премодерация менеджером в рабочем месте персонала, постраничная подгрузка отзывов («Показать ещё») и агрегация среднего рейтинга.

---

## 1. Структура репозитория

- `backend/` — серверная часть на **Django 6.1 + Django REST Framework + SimpleJWT + drf-spectacular** (модели, сервисный слой с транзакциями, ролевой доступ `IsManager`, REST API под `/api/`, OpenAPI/Swagger UI под `/api/docs/`, 36 автоматических тестов).
- `frontend/` — клиентская часть SPA на **React 19 + Vite 8 + React Router 8 (Data Mode)** (витрина покупателя, личный кабинет, защищённое рабочее место персонала `/manager/*`, 15 тестов Vitest + React Testing Library).
- `mobile/` — мобильный клиент покупателя на **React Native + Expo SDK 58 + Expo Router + TypeScript** (каталог с бесконечной прокруткой, личный «Гараж» Д11, корзина в `AsyncStorage`, JWT в `SecureStore`, заказы и отзывы М1).
- `.github/workflows/ci.yml` — автоматический конвейер CI (GitHub Actions).

---

## 2. Роли и пользовательские сценарии

### Роли в системе
1. **Гость (Анонимный посетитель)**: просматривает каталог, фильтрует по марке/модели/году, производителю, категории и наличию, ищет по названию/артикулу/OEM, собирает корзину в `localStorage`.
2. **Покупатель**: управляет автомобилями в личном «Гараже» (`/api/garage/`), оформляет заказы с проверкой совместимости Д11 и транзакционным списанием остатков, отменяет новые заказы, оставляет отзывы на полученные товары (М1).
3. **Сотрудник (Менеджер, группа «Менеджеры» / `is_manager=true`)**: работает в отдельном каркасе `/manager/*` в React — фильтрует и переводит заказы по допустимым переходам статусов, добавляет и редактирует товары с загрузкой фото (`multipart/form-data`), одобряет и отклоняет отзывы в очереди модерации.
4. **Администратор (`is_superuser`)**: имеет полный доступ ко всем разделам платформы и рабочего места персонала.

### Основные сценарии
1. Покупатель может зарегистрироваться (`POST /api/auth/register/`) и войти по JWT-токену (`HttpOnly` refresh-cookie + автоматическое обновление access-токена одним запросом при 401).
2. Покупатель может искать запчасти (в том числе кириллицей без учёта регистра) и делиться ссылкой на каталог с фильтрами, сортировкой и страницей в URL.
3. Покупатель может добавить свой автомобиль в «Гараж» с серверной валидацией допустимого диапазона годов и подобрать совместимые запчасти в один клик.
4. Покупатель получает предупреждение о несовместимых деталях при оформлении заказа; сервер требует явного подтверждения совместимости (бизнес-правило Д11).
5. Покупатель может отслеживать свои заказы в личном кабинете и отменять заказ в статусе «Новый» с автоматическим возвратом остатков на склад.
6. Покупатель может оставить отзыв (1–5 звёзд, выбор с клавиатуры) только на товар из выполненного заказа; отзыв уходит на премодерацию (`is_approved=False`).
7. Сотрудник может просматривать все заказы, фильтровать их по статусу и переводить статус только по допустимой цепочке (`new → confirmed → shipped → done`, отмена из `new`/`confirmed` возвращает остатки).
8. Сотрудник может добавлять и редактировать товары в каталоге с загрузкой фотографии и предпросмотром до отправки, а также скрывать неактивные позиции.
9. Сотрудник может модерировать очередь отзывов (одобрять или отклонять), после чего отзыв мгновенно исчезает из очереди, а одобренный сразу учитывается в рейтинге на витрине.
10. Покупатель при попытке открыть `/manager/*` получает страницу «Нет доступа» в интерфейсе и `403 Forbidden` в API; чужой заказ недоступен (`404`).

---

## 3. Демонстрационные пользователи

| Роль | Логин | Пароль | Описание доступа |
|---|---|---|---|
| **Администратор** | `admin` | `admin123` | Полный доступ к API, рабочему месту персонала и `/admin/` |
| **Менеджер** | `manager` | `manager123` | Рабочее место персонала `/manager/*` (заказы, каталог, модерация М1) |
| **Покупатель** | `buyer` | `buyer123` | Покупатель с *Toyota Camry (2018)* в гараже и выполненным заказом |

---

## 4. Запуск с нуля (локально)

### Требования
- Python 3.12+
- Node.js 22+ и npm

### 1. Бэкенд (`backend/`)

```bash
cd backend
python -m venv venv
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Linux / macOS:
# source venv/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

Бэкенд и документация Swagger UI:
- API: `http://127.0.0.1:8000/api/`
- Swagger UI (Р7): `http://127.0.0.1:8000/api/docs/`

### 2. Фронтенд (`frontend/`)

Во втором терминале:

```bash
cd frontend
# При необходимости скопируйте .env.example в .env
npm ci
npm run dev
```

Приложение откроется по адресу `http://localhost:5173/`. В режиме разработки запросы `/api/...` и `/media/...` проксируются на `http://127.0.0.1:8000` (см. `frontend/vite.config.js` и `frontend/.env.example`).

---

## 5. Автоматические проверки и тесты

### Бэкенд (`backend/`)
```bash
python manage.py check
python manage.py makemigrations --check
python manage.py test
```
*(Выполняются 34 теста: модели, транзакции, 16 API-тестов `APITestCase`.)*

### Фронтенд (`frontend/`)
```bash
npm run lint
npm test
npm run build
```
*(Выполняются 15 тестов Vitest + React Testing Library, проверка линтером `oxlint` без предупреждений и продакшен-сборка `vite build`.)*

---

## 6. Контракт REST API

| Метод | Адрес | Доступ | Назначение |
|---|---|---|---|
| `POST` | `/api/auth/register/` | Публичный | Регистрация нового покупателя с валидацией пароля |
| `POST` | `/api/auth/token/` | Публичный | Получение `access` (JWT) и установка `refresh` в `HttpOnly` cookie |
| `POST` | `/api/auth/token/refresh/` | Публичный (cookie/body) | Обновление `access`-токена |
| `POST` | `/api/auth/logout/` | Публичный | Удаление `HttpOnly` refresh-cookie |
| `GET` / `PATCH` | `/api/auth/me/` | Авторизованный | Профиль пользователя и роль (`is_manager`, `role`) |
| `GET` | `/api/catalog/categories/` | Публичный | Список категорий запчастей |
| `GET` | `/api/catalog/manufacturers/` | Публичный | Список производителей |
| `GET` | `/api/catalog/car-brands/` | Публичный | Список марок автомобилей |
| `GET` | `/api/catalog/car-models/` | Публичный | Список моделей авто (поддерживает `?brand=`) |
| `GET` | `/api/catalog/products/` | Публичный | Каталог: пагинация, поиск (`?search=`), фильтры (`category`, `manufacturer`, `brand`, `model`, `year`, `in_stock`, `garage`), сортировка (`ordering`) |
| `GET` | `/api/catalog/products/{id}/` | Публичный | Карточка товара (включая `avg_rating`, `reviews_count`, `can_review`) |
| `GET` / `POST` | `/api/catalog/products/{id}/reviews/` | GET: публичный, POST: покупатель с `done`-заказом | Постраничные одобренные отзывы / отправка отзыва на модерацию |
| `GET` / `POST` | `/api/garage/` | Авторизованный | Список автомобилей гаража / добавление авто с проверкой годов |
| `DELETE` | `/api/garage/{id}/` | Владелец (чужой → 404) | Удаление автомобиля из гаража |
| `GET` / `POST` | `/api/orders/` | Авторизованный | Список своих заказов / оформление заказа в транзакции |
| `GET` | `/api/orders/{id}/` | Владелец (чужой → 404) | Детали своего заказа |
| `POST` | `/api/orders/{id}/cancel/` | Владелец (статус `new`) | Отмена заказа покупателем с возвратом остатков |
| `GET` | `/api/manager/orders/` | Персонал (`IsManager`) | Все заказы с фильтрацией `?status=` и поиском `?search=` |
| `POST` / `PATCH` | `/api/manager/orders/{id}/status/` | Персонал (`IsManager`) | Смена статуса заказа с проверкой `ALLOWED_TRANSITIONS` |
| `GET` / `POST` | `/api/manager/products/` | Персонал (`IsManager`) | Список всех товаров (в т.ч. скрытых) / создание товара (`multipart`) |
| `GET` / `PATCH` / `DELETE` | `/api/manager/products/{id}/` | Персонал (`IsManager`) | Просмотр, редактирование (в т.ч. фото) и удаление товара |
| `GET` | `/api/manager/reviews/` | Персонал (`IsManager`) | Очередь отзывов на модерацию (`?is_approved=false`) |
| `POST` | `/api/manager/reviews/{id}/approve/` | Персонал (`IsManager`) | Одобрение отзыва |
| `POST` | `/api/manager/reviews/{id}/reject/` | Персонал (`IsManager`) | Отклонение (удаление) отзыва |
| `GET` | `/api/schema/` и `/api/docs/` | Публичный | Схема OpenAPI 3.0 и интерфейс Swagger UI |

### Примеры JSON для ключевых эндпоинтов

**1. `POST /api/auth/token/` (запрос и ответ):**
```json
// Request
{ "username": "buyer", "password": "buyer123" }

// Response 200 OK (+ Set-Cookie: veloce_refresh=...; HttpOnly)
{ "access": "eyJhbGciOiJIUzI1NiIs..." }
```

**2. `GET /api/catalog/products/?search=колодки&page=1`:**
```json
{
  "count": 2,
  "next": null,
  "previous": null,
  "results": [
    {
      "id": 1,
      "title": "Колодки тормозные передние",
      "sku": "BP-001",
      "category": "Тормозная система",
      "manufacturer": "Brembo",
      "price": 2890,
      "stock": 25,
      "avg_rating": 5.0,
      "reviews_count": 1,
      "can_review": false,
      "compat": ["Toyota_Camry", "Toyota_RAV4"]
    }
  ]
}
```

**3. `POST /api/orders/`:**
```json
// Request
{
  "full_name": "Иван Петров",
  "phone": "+7 913 111-22-33",
  "address": "Самовывоз",
  "comment": "",
  "confirm_incompatible": false,
  "items": [{ "product_id": 1, "quantity": 2 }]
}

// Response 201 Created (цены и суммы рассчитаны сервером)
{
  "id": 3,
  "username": "buyer",
  "status": "new",
  "status_display": "Новый",
  "allowed_transitions": ["confirmed", "cancelled"],
  "can_be_cancelled": true,
  "total_price": 5780,
  "items": [
    { "product_id": 1, "title": "Колодки тормозные передние", "sku": "BP-001", "price": 2890, "quantity": 2 }
  ]
}
```

**4. `POST /api/manager/orders/3/status/`:**
```json
// Request
{ "status": "confirmed" }

// Response 200 OK
{
  "id": 3,
  "status": "confirmed",
  "status_display": "Подтверждён",
  "allowed_transitions": ["shipped", "cancelled"]
}
```

---

## 7. Выбранные расширения (5 расширений: 3 базовых + 2 дополнительных)

1. **Р3 — Режим данных React Router (`createBrowserRouter`, `loader`, `action`, `errorElement`, `useNavigation`)**:
   - Карточка товара и страница заказа загружаются через `loader` ([`frontend/src/loaders.js`](frontend/src/loaders.js)).
   - Отмена заказа покупателем и смена статуса заказа менеджером выполняются через маршрутные `action` + `useFetcher` ([`frontend/src/actions.js`](frontend/src/actions.js)).
   - Ошибки маршрутов обрабатываются в `RouteErrorPage`, переходы отображаются глобальным индикатором `useNavigation()`.
2. **Р6 — Разбиение кода (`React.lazy` + `Suspense`)**:
   - В [`frontend/src/App.jsx`](frontend/src/App.jsx) страницы оформления/заказа и весь раздел рабочего места персонала (`/manager/*`) загружаются лениво отдельными чанками.
   - Замеры сборки `npm run build` (`vite build`):
     - Без разбиения все маршруты попали бы в единый бандл (~440.68 kB).
     - После разбиения основной бандл `index.js` — **402.64 kB** (gzip `121.88 kB`), а ленивые чанки подгружаются только при открытии соответствующих маршрутов: `CheckoutPage` (10.83 kB), `OrderPage` (3.27 kB), `ManagerLayout` (2.28 kB), `ManagerOrdersPage` (4.84 kB), `ManagerProductsPage` (3.58 kB), `ManagerProductFormPage` (10.16 kB), `ManagerReviewsPage` (3.08 kB).
3. **Р7 — Документация API (`drf-spectacular`)**:
   - Подключены `/api/schema/` и Swagger UI `/api/docs/` с описаниями параметров, тегов и примеров запросов на русском языке.
4. **Р4 — Тесты фронтенда (Vitest + React Testing Library)**:
   - Написано **15 тестов** в [`frontend/src/__tests__/`](frontend/src/__tests__): проверка клавиатурного звёздного рейтинга (`StarRating`), хука `useDebounce`, защиты маршрута `RequireManager`, перехвата сбоев `ErrorBoundary`, формы входа `LoginPage`, модерации отзывов `ManagerReviewsPage` и карточки товара `ProductCard`.
5. **Р14 — Непрерывная интеграция CI (GitHub Actions)**:
   - Настроен workflow [`.github/workflows/ci.yml`](.github/workflows/ci.yml), запускающий проверки и тесты бэкенда и фронтенда при каждом `push` и `pull_request`.
