# Veloce Mobile — мобильный клиент покупателя (React Native + Expo)

Мобильный клиент интернет-магазина автозапчастей **«Veloce» (вариант Д11-М1)** для iOS и Android на базе **Expo SDK 58 + Expo Router + TypeScript**. Подключается к общему REST API в `../backend/`.

## Реализованные требования (Часть 16)

- **МБ1:** Expo SDK 58 (TypeScript), проверки `npx expo lint` и `npx expo-doctor`.
- **МБ2:** Навигация Expo Router — 3 вкладки (`Каталог`, `Корзина` с badge, `Профиль`), стек экранов (`/product/[id]`), модальные экраны (`/login`, `/register`) и защищённые маршруты через `Stack.Protected` (`/checkout`, `/orders/[id]`, `/garage`).
- **МБ3:** JWT-аутентификация (`X-Client-Type: mobile`), хранение `access` и `refresh` токенов в `expo-secure-store`, восстановление сессии при запуске и автоматическое обновление `access` по `401`.
- **МБ4:** Каталог на `FlatList` с поиском (debounce), фильтрацией по категориям и по личному гаражу, pull-to-refresh и состояниями загрузки/ошибки с кнопкой «Повторить».
- **МБ5:** Формы входа, регистрации, добавления автомобиля в гараж, отзыва и оформления заказа с `FormScreen` (`KeyboardAvoidingView`), подходящими типами клавиатуры и отображением ошибок DRF.
- **МБ6:** Бизнес-правила сервера — проверка диапазона лет выпуска авто в гараже (Д11), предупреждение и обязательное подтверждение при заказе несовместимых деталей (Д11), запрет отзыва без выполненного заказа (М1).
- **МБ7:** Области нажатия ≥ 44 pt, главные действия прижаты к низу экрана с учётом `useSafeAreaInsets`, системные диалоги `Alert.alert` для необратимых действий.
- **МБ8:** Тайм-аут запросов 10 секунд (`AbortController`) и понятное сообщение при недоступном сервере.
- **Выбранные расширения:**
  1. **TypeScript** во всём проекте `mobile/`.
  2. **Бесконечная прокрутка (`onEndReached`)** с постраничной подгрузкой каталога с сервера.

---

## Демо-пользователь

- **Покупатель:** логин `buyer`, пароль `buyer123` (в гараже есть *Toyota Camry 2018* и выполненный заказ).

---

## Запуск с Expo Go (телефон или эмулятор)

### 1. Запустите Django на всех сетевых интерфейсах

Телефон обращается к компьютеру по IP в локальной сети (для `localhost` телефон видит сам себя):

```bash
cd ../backend
python manage.py runserver 0.0.0.0:8000
```

Узнайте локальный IP компьютера:
- **Windows:** `ipconfig` → «IPv4-адрес» Wi-Fi-адаптера (например, `192.168.1.10`)
- **macOS:** `ipconfig getifaddr en0`
- **Linux:** `hostname -I`

### 2. Запустите Expo

```bash
cd mobile
npm ci
npx expo start
```

> По умолчанию `src/config.ts` сам подставляет IP из `Constants.expoConfig.hostUri` и порт `8000`. При необходимости можно задать адрес явно в `.env.local`:
> ```env
> EXPO_PUBLIC_API_URL=http://192.168.1.10:8000
> ```
> Для эмулятора Android с `adb reverse`:
> ```bash
> adb reverse tcp:8081 tcp:8081
> adb reverse tcp:8000 tcp:8000
> ```

Отсканируйте QR-код приложением **Expo Go** на Android (или камерой на iPhone).

---

## Сборка APK (МБ9)

В `app.json` уже включён `expo-build-properties` с `usesCleartextTraffic: true`, чтобы учебная сборка могла обращаться к локальному Django по `http://`.

### Вариант 1: В облаке EAS Build (без Android Studio)

1. Задайте IP вашего компьютера в `eas.json` (`build.preview.env.EXPO_PUBLIC_API_URL`).
2. Выполните:
   ```bash
   npm install --global eas-cli
   eas login
   eas build --platform android --profile preview
   ```
3. Скачайте готовый `.apk` по ссылке или QR-коду и установите на телефон.

### Вариант 2: Локально через Android Studio

1. Создайте `.env.local` с `EXPO_PUBLIC_API_URL=http://<ВАШ_IP>:8000` (или `http://10.0.2.2:8000` для эмулятора).
2. Выполните:
   ```bash
   npx expo prebuild --platform android
   cd android
   ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
   ```
3. Готовый файл: `android/app/build/outputs/apk/release/app-release.apk`. Установка: `adb install app/build/outputs/apk/release/app-release.apk`.

---

## Проверки кода

```bash
npx tsc --noEmit
npx expo lint
npx expo-doctor
```
