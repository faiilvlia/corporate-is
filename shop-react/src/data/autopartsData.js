export const brands = [
  {
    id: 'toyota',
    name: 'Toyota',
    models: [
      { id: 'Toyota_Camry', name: 'Camry', yearFrom: 2011, yearTo: 2024 },
      { id: 'Toyota_Corolla', name: 'Corolla', yearFrom: 2013, yearTo: 2024 },
      { id: 'Toyota_RAV4', name: 'RAV4', yearFrom: 2012, yearTo: 2024 },
    ],
  },
  {
    id: 'bmw',
    name: 'BMW',
    models: [
      { id: 'BMW_3 Series', name: '3 Series', yearFrom: 2012, yearTo: 2024 },
      { id: 'BMW_5 Series', name: '5 Series', yearFrom: 2010, yearTo: 2024 },
      { id: 'BMW_X5', name: 'X5', yearFrom: 2013, yearTo: 2024 },
    ],
  },
  {
    id: 'honda',
    name: 'Honda',
    models: [
      { id: 'Honda_Civic', name: 'Civic', yearFrom: 2012, yearTo: 2023 },
      { id: 'Honda_CR-V', name: 'CR-V', yearFrom: 2012, yearTo: 2024 },
      { id: 'Honda_Accord', name: 'Accord', yearFrom: 2013, yearTo: 2023 },
    ],
  },
  {
    id: 'lada',
    name: 'LADA',
    models: [
      { id: 'LADA_Vesta', name: 'Vesta', yearFrom: 2015, yearTo: 2025 },
      { id: 'LADA_Granta', name: 'Granta', yearFrom: 2011, yearTo: 2025 },
    ],
  },
  {
    id: 'vw',
    name: 'Volkswagen',
    models: [
      { id: 'Volkswagen_Polo', name: 'Polo', yearFrom: 2010, yearTo: 2022 },
      { id: 'Volkswagen_Tiguan', name: 'Tiguan', yearFrom: 2011, yearTo: 2024 },
    ],
  },
]

export const manufacturers = [
  { id: 'Brembo', name: 'Brembo', country: 'Италия' },
  { id: 'Mann-Filter', name: 'Mann-Filter', country: 'Германия' },
  { id: 'Bosch', name: 'Bosch', country: 'Германия' },
  { id: 'Denso', name: 'Denso', country: 'Япония' },
  { id: 'Febi Bilstein', name: 'Febi Bilstein', country: 'Германия' },
]

export const categoriesList = [
  { slug: '', name: 'ВСЕ АВТОЗАПЧАСТИ', sub: 'ПОЛНЫЙ КАТАЛОГ КОМПЛЕКТУЮЩИХ' },
  { slug: 'engine', name: 'Двигатель и выхлоп', sub: 'Поршневая группа и ГРМ' },
  { slug: 'brakes', name: 'Тормозная система', sub: 'Диски, колодки и суппорты' },
  { slug: 'suspension', name: 'Подвеска и рулевое', sub: 'Амортизаторы, рычаги и тяги' },
  { slug: 'electrics', name: 'Электрика и свет', sub: 'Зажигание, датчики и оптика' },
  { slug: 'filters', name: 'Фильтры и масла', sub: 'Масляные, воздушные и ТО' },
]
