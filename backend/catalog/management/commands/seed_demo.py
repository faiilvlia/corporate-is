from decimal import Decimal
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from django.core.management.base import BaseCommand
from catalog.models import CarBrand, CarModel, Category, Garage, Manufacturer, Product
from orders.models import Order, OrderItem
from reviews.models import Review

User = get_user_model()


class Command(BaseCommand):
    help = "Заполняет базу данных демонстрационными данными (пользователи, каталог автозапчастей, заказы, отзывы)"

    def handle(self, *args, **options):
        self.stdout.write("Начинаем генерацию демо-данных...")

        # 1. Создание суперпользователя / Администратора
        admin_user, created = User.objects.get_or_create(
            username="admin",
            defaults={"email": "admin@autoparts.ru", "is_staff": True, "is_superuser": True},
        )
        if created:
            admin_user.set_password("admin123")
            admin_user.save()
            self.stdout.write(self.style.SUCCESS("Создан суперпользователь: admin / admin123"))

        # 2. Роль Менеджера и права
        manager_group, _ = Group.objects.get_or_create(name="Менеджеры")
        target_models = [Order, OrderItem, Product, Category, Review]
        for model in target_models:
            ct = ContentType.objects.get_for_model(model)
            perms = Permission.objects.filter(
                content_type=ct, codename__in=[f"view_{model._meta.model_name}", f"change_{model._meta.model_name}"]
            )
            manager_group.permissions.add(*perms)

        manager_user, created = User.objects.get_or_create(
            username="manager",
            defaults={"email": "manager@autoparts.ru", "is_staff": True, "is_superuser": False},
        )
        if created:
            manager_user.set_password("manager123")
            manager_user.save()
            manager_user.groups.add(manager_group)
            self.stdout.write(self.style.SUCCESS("Создан менеджер: manager / manager123"))

        # 3. Демонстрационный покупатель
        buyer_user, created = User.objects.get_or_create(
            username="buyer",
            defaults={
                "email": "buyer@autoparts.ru",
                "first_name": "Иван",
                "last_name": "Петров",
                "phone": "+7 913 111-22-33",
            },
        )
        if created:
            buyer_user.set_password("buyer123")
            buyer_user.save()
            self.stdout.write(self.style.SUCCESS("Создан покупатель: buyer / buyer123"))

        # 4. Марки и модели автомобилей
        brands_data = {
            "Toyota": [("Camry", 2011, 2024), ("Corolla", 2013, 2024), ("RAV4", 2012, 2024)],
            "BMW": [("3 Series", 2012, 2024), ("5 Series", 2010, 2024), ("X5", 2013, 2024)],
            "Honda": [("Civic", 2012, 2023), ("CR-V", 2012, 2024), ("Accord", 2013, 2023)],
            "LADA": [("Vesta", 2015, 2025), ("Granta", 2011, 2025)],
            "Volkswagen": [("Polo", 2010, 2022), ("Tiguan", 2011, 2024)],
        }

        created_models = {}
        for brand_name, models_list in brands_data.items():
            brand, _ = CarBrand.objects.get_or_create(name=brand_name)
            for model_name, y_from, y_to in models_list:
                cmodel, _ = CarModel.objects.get_or_create(
                    brand=brand, name=model_name, defaults={"year_from": y_from, "year_to": y_to}
                )
                created_models[f"{brand_name}_{model_name}"] = cmodel

        # Добавим авто в гараж покупателя buyer (Toyota Camry 2018)
        camry = created_models.get("Toyota_Camry")
        if camry:
            Garage.objects.get_or_create(user=buyer_user, car_model=camry, defaults={"year": 2018})

        # 5. Производители запчастей
        manufacturers_data = [
            ("Bosch", "Германия"),
            ("Brembo", "Италия"),
            ("Mann-Filter", "Германия"),
            ("Denso", "Япония"),
            ("Febi Bilstein", "Германия"),
        ]
        created_mf = {}
        for mf_name, country in manufacturers_data.items() if isinstance(manufacturers_data, dict) else manufacturers_data:
            mf, _ = Manufacturer.objects.get_or_create(name=mf_name, defaults={"country": country})
            created_mf[mf_name] = mf

        # 6. Категории запчастей
        categories_data = [
            ("Тормозная система", "brakes", "Тормозные колодки, диски, шланги и суппорты"),
            ("Фильтры и масла", "filters", "Масляные, воздушные, салонные и топливные фильтры"),
            ("Двигатель и выхлоп", "engine", "Свечи зажигания, ремни ГРМ, прокладки и датчики"),
            ("Подвеска и рулевое", "suspension", "Амортизаторы, рычаги, сайлентблоки, стойки"),
            ("Электрика и свет", "electrics", "Лампы, генераторы, аккумуляторы, катушки зажигания"),
        ]
        created_cat = {}
        for cat_name, cat_slug, cat_desc in categories_data:
            cat, _ = Category.objects.get_or_create(
                slug=cat_slug, defaults={"name": cat_name, "description": cat_desc}
            )
            created_cat[cat_slug] = cat

        # 7. Запчасти (не менее 20 штук)
        product_images = {
            # Тормоза
            "BP-001": "products/BP-001.jpg",
            "BD-102": "products/BD-102.jpg",
            "BP-003": "products/BP-003.jpg",
            "BD-104": "products/BD-104.jpg",
            # BC-201 без фото (чистый плейсхолдер)
            # Фильтры
            "MF-010": "products/MF-010.jpg",
            "AF-020": "products/AF-020.jpg",
            "CF-030": "products/CF-030.jpg",
            # FF-040 без фото (чистый плейсхолдер)
            "MF-015": "products/MF-015.jpg",
            # Двигатель
            "SP-501": "products/SP-501.png",
            "TB-602": "products/TB-602.jpg",
            "EG-701": "products/EG-701.jpg",
            "IC-801": "products/IC-801.png",
            "CS-901": "products/CS-901.jpg",
            # Подвеска
            "SA-101": "products/SA-101.jpg",
            "SA-102": "products/SA-102.jpg",
            "SL-201": "products/SL-201.jpg",
            "CA-301": "products/CA-301.jpg",
            "SM-401": "products/SM-401.jpg",
            # Электрика
            "LT-001": "products/LT-001.jpg",
            "BA-060": "products/BA-060.jpg",
            "ST-101": "products/ST-101.webp",
        }

        parts_data = [
            # Тормоза
            ("Колодки тормозные передние", "BP-001", "brakes", "Brembo", "2890", 25, ["Toyota_Camry", "Toyota_RAV4"]),
            ("Диск тормозной вентилируемый", "BD-102", "brakes", "Brembo", "4590", 12, ["Toyota_Camry"]),
            ("Колодки тормозные задние", "BP-003", "brakes", "Bosch", "1990", 30, ["BMW_3 Series", "BMW_5 Series"]),
            ("Диск тормозной задний", "BD-104", "brakes", "Febi Bilstein", "3890", 8, ["BMW_3 Series"]),
            ("Суппорт тормозной передний правый", "BC-201", "brakes", "Bosch", "8990", 4, ["Honda_Civic", "Honda_CR-V"]),
            # Фильтры
            ("Фильтр масляный W68/3", "MF-010", "filters", "Mann-Filter", "690", 80, ["Toyota_Camry", "Toyota_Corolla", "Toyota_RAV4"]),
            ("Фильтр воздушный C25004", "AF-020", "filters", "Mann-Filter", "1190", 45, ["Toyota_Camry", "Toyota_RAV4"]),
            ("Фильтр салонный угольный", "CF-030", "filters", "Bosch", "1390", 50, ["BMW_3 Series", "BMW_X5"]),
            ("Фильтр топливный тонкой очистки", "FF-040", "filters", "Denso", "2490", 18, ["Honda_CR-V", "Honda_Accord"]),
            ("Фильтр масляный для Vesta", "MF-015", "filters", "Mann-Filter", "550", 100, ["LADA_Vesta", "LADA_Granta"]),
            # Двигатель
            ("Свеча зажигания иридиевая Iridium TT", "SP-501", "engine", "Denso", "1490", 60, ["Toyota_Camry", "Honda_Civic"]),
            ("Комплект ремня ГРМ с роликами", "TB-602", "engine", "Bosch", "6890", 10, ["Volkswagen_Polo", "Volkswagen_Tiguan"]),
            ("Прокладка клапанной крышки", "EG-701", "engine", "Febi Bilstein", "990", 22, ["Toyota_Corolla", "Toyota_Camry"]),
            ("Катушка зажигания", "IC-801", "engine", "Denso", "3990", 15, ["BMW_3 Series", "BMW_5 Series"]),
            ("Датчик положения коленвала", "CS-901", "engine", "Bosch", "2190", 14, ["LADA_Vesta", "LADA_Granta"]),
            # Подвеска
            ("Амортизатор передний газомасляный", "SA-101", "suspension", "Febi Bilstein", "5490", 16, ["Toyota_Camry"]),
            ("Амортизатор задний", "SA-102", "suspension", "Febi Bilstein", "4290", 14, ["Toyota_Camry", "Toyota_RAV4"]),
            ("Стойка стабилизатора передняя", "SL-201", "suspension", "Febi Bilstein", "1290", 40, ["Honda_Civic", "Honda_CR-V"]),
            ("Рычаг подвески нижний левый", "CA-301", "suspension", "Febi Bilstein", "6990", 6, ["BMW_3 Series"]),
            ("Опора амортизатора верхняя", "SM-401", "suspension", "Bosch", "1890", 28, ["Volkswagen_Polo"]),
            # Электрика
            ("Лампа ксеноновая D4S", "LT-001", "electrics", "Denso", "3190", 35, ["Toyota_Camry", "BMW_5 Series"]),
            ("Аккумулятор 60 Ач 540A", "BA-060", "electrics", "Bosch", "7990", 9, ["Toyota_Camry", "Volkswagen_Polo", "LADA_Vesta"]),
            ("Стартер редукторный", "ST-101", "electrics", "Bosch", "11990", 5, ["Toyota_Corolla", "Toyota_Camry"]),
        ]

        created_parts = []
        for name, sku, cat_slug, mf_name, price, stock, compat_list in parts_data:
            img_rel = product_images.get(sku, "")
            part, part_created = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name,
                    "slug": sku.lower(),
                    "category": created_cat[cat_slug],
                    "manufacturer": created_mf[mf_name],
                    "price": Decimal(price),
                    "stock": stock,
                    "image": img_rel,
                    "description": f"Оригинальная автозапчасть высокого качества от бренда {mf_name}. Гарантия 12 месяцев.",
                    "is_active": True,
                },
            )
            if part.image.name != img_rel:
                part.image = img_rel
            for cm_key in compat_list:
                cm = created_models.get(cm_key)
                if cm:
                    part.compatible_models.add(cm)
            part.save()
            created_parts.append(part)

        self.stdout.write(self.style.SUCCESS(f"Создано / проверено запчастей: {len(created_parts)}"))

        # 8. Демо-заказы для покупателя (выполненный для М1 и новый для демонстрации рабочего места)
        first_part = created_parts[0]
        second_part = created_parts[1]
        order, order_created = Order.objects.get_or_create(
            user=buyer_user,
            status=Order.Status.DONE,
            defaults={
                "full_name": "Иван Петров",
                "phone": "+7 913 111-22-33",
                "address": "г. Новосибирск, Красный проспект, д. 50",
                "comment": "Позвонить перед доставкой",
            },
        )
        if order_created:
            OrderItem.objects.create(
                order=order, product=first_part, price=first_part.price, quantity=1
            )
            OrderItem.objects.create(
                order=order, product=second_part, price=second_part.price, quantity=1
            )
            self.stdout.write(self.style.SUCCESS(f"Создан выполненный демо-заказ №{order.pk} для buyer"))

        new_order, new_order_created = Order.objects.get_or_create(
            user=buyer_user,
            status=Order.Status.NEW,
            defaults={
                "full_name": "Иван Петров",
                "phone": "+7 913 111-22-33",
                "address": "г. Новосибирск, ул. Гоголя, д. 15",
                "comment": "Ожидает подтверждения менеджера",
            },
        )
        if new_order_created:
            OrderItem.objects.create(
                order=new_order, product=created_parts[5], price=created_parts[5].price, quantity=2
            )
            self.stdout.write(self.style.SUCCESS(f"Создан новый демо-заказ №{new_order.pk} для buyer"))

        # 9. Демо-отзывы (одобренные и на премодерации для рабочего места менеджера)
        Review.objects.get_or_create(
            product=first_part,
            author=buyer_user,
            defaults={
                "rating": 5,
                "text": "Отличные тормозные колодки! Не скрипят, торможение идеальное на Camry.",
                "is_approved": True,
            },
        )
        Review.objects.get_or_create(
            product=created_parts[5],  # Масляный фильтр
            author=admin_user,
            defaults={
                "rating": 5,
                "text": "Качественный оригинальный фильтр Mann. Рекомендую к покупке.",
                "is_approved": True,
            },
        )
        Review.objects.get_or_create(
            product=created_parts[6],  # Воздушный фильтр
            author=buyer_user,
            defaults={
                "rating": 4,
                "text": "Хороший воздушный фильтр, встал в штатный короб без зазоров.",
                "is_approved": False,
            },
        )
        Review.objects.get_or_create(
            product=created_parts[10],  # Свеча зажигания
            author=manager_user,
            defaults={
                "rating": 5,
                "text": "Двигатель стал запускаться мягче, проверено на личном авто.",
                "is_approved": False,
            },
        )
        self.stdout.write(self.style.SUCCESS("Созданы демонстрационные отзывы (одобренные и на модерации)."))

        self.stdout.write(self.style.SUCCESS("Заполнение демонстрационными данными успешно завершено!"))
