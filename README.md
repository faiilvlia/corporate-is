# Интернет-магазин автозапчастей «Veloce» (Django + React)

Учебный проект курса «Корпоративные информационные системы» (лабораторные работы №0.2–0.8, вариант **Д11-М1**: автозапчасти + гараж пользователя + отзывы и рейтинг).

---

## Структура репозитория

- `autoparts_shop/` — бэкенд на **Django 6.1** и **Django REST Framework** (модели каталога, гараж совместимости, корзина, транзакционные заказы, отзывы с премодерацией, JWT-аутентификация с `HttpOnly` refresh-cookie, админ-панель и серверные шаблоны).
- `shop-react/` — фронтенд SPA на **React 19 + Vite 8 + React Router 8** в фирменном дизайне **Veloce** (каталог, подбор по авто/гаражу, корзина, оформление и отмена заказов, профиль покупателя, отзывы и рейтинг).

---

## Теги лабораторных работ

В истории Git сохранены состояния каждого этапа:

| Тег | Лабораторная | Основное содержание |
|---|---|---|
| `lab-0.4` | №0.4 | Первый проект на Vite, витрина, компоненты, `oldPrice`/скидки, `Footer`, `toSorted` |
| `lab-0.5` | №0.5 | Дизайн Veloce, `useReducer` (`cartReducer`), ввод количества, `FREE_DELIVERY_FROM`, промокод `STUDENT10`, списание остатков |
| `lab-0.6` | №0.6 | `json-server`, `useEffect` + `fetch`, `useFetch` с `AbortController`, `ProductSkeleton`, `localStorage`/`sessionStorage`, debounce-поиск, похожие товары, проверка остатков |
| `lab-0.7` | №0.7 | `CatalogProvider`/`GarageProvider`/`CartProvider`, React Router 8 Data Mode (`createBrowserRouter`, `loader`, `errorElement`), URL-фильтры, пагинация `?page=`, хлебные крошки, «Вы смотрели», lazy chunks (`CheckoutPage`, `OrderPage`) |
| `lab-0.8` | №0.8 | Интеграция Django REST API + React SPA через прокси Vite `/api` и `/media`, CORS, JWT (`HttpOnly` refresh-cookie + единый `refreshPromise` на параллельные 401), профиль `PATCH /api/auth/me/`, отмена заказа `POST /api/orders/<id>/cancel/`, серверная пагинация и поиск, отзывы и рейтинг |

---

## Демонстрационный доступ

| Роль | Логин | Пароль | Доступ |
|---|---|---|---|
| **Администратор** | `admin` | `admin123` | Полный доступ к `/admin/` |
| **Менеджер** | `manager` | `manager123` | Управление заказами, каталогом и модерацией отзывов |
| **Покупатель** | `buyer` | `buyer123` | Покупатель с авто *Toyota Camry (2018)* в гараже и выполненным заказом |

---

## Запуск локально

### 1. Бэкенд (`autoparts_shop`)

```bash
cd autoparts_shop
python3 -m venv venv
source venv/bin/activate        # Windows: .\venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_demo
python manage.py runserver
```

Проверка и тесты бэкенда (28 тестов):
```bash
python manage.py check
python manage.py test
```

### 2. Фронтенд (`shop-react`)

Во втором терминале:
```bash
cd shop-react
npm install
npm run dev
```

Приложение откроется по адресу [http://localhost:5173/](http://localhost:5173/) (запросы `/api/...` и `/media/...` проксируются на `http://127.0.0.1:8000`).

Проверка линтером и сборка:
```bash
npm run lint
npm run build
```
