from pathlib import Path

from django.core.files import File
from django.core.management.base import BaseCommand

from catalog.models import Category, Product


class Command(BaseCommand):
    def handle(self, *args, **options):
        categories = {
            "Coleccionables": "Artículos de edición especial inspirados en el cine.",
            "Accesorios": "Complementos para disfrutar y llevar el cine a todas partes.",
            "Afiches": "Diseños impresos de películas para decorar.",
        }
        saved_categories = {
            name: Category.objects.update_or_create(name=name, defaults={"description": description})[0]
            for name, description in categories.items()
        }
        products = [
            ("Vaso Interestelar", "Coleccionables", "Vaso reutilizable de la película Interestelar.", "24.90", 18),
            ("Figura astronauta", "Coleccionables", "Figura decorativa de exploración espacial.", "49.90", 7),
            ("Miniatura Batimóvil", "Coleccionables", "Modelo coleccionable del vehículo de Ciudad Gótica.", "39.90", 9),
            ("Llavero El origen", "Accesorios", "Llavero metálico inspirado en El origen.", "12.50", 32),
            ("Tote Chihiro", "Accesorios", "Bolso de tela para llevar tus libros y accesorios.", "29.90", 14),
            ("Cuaderno cinéfilo", "Accesorios", "Cuaderno de apuntes con diseño de Cine Aurora.", "18.00", 20),
            ("Afiche Matrix", "Afiches", "Afiche decorativo de Matrix en formato A3.", "22.00", 11),
            ("Afiche Duna", "Afiches", "Afiche decorativo de Duna en formato A3.", "22.00", 16),
        ]
        image_directory = Path(__file__).resolve().parents[2] / "seed_media"
        for index, (name, category_name, description, price, stock) in enumerate(products, start=1):
            product, _ = Product.objects.update_or_create(
                name=name,
                defaults={
                    "category": saved_categories[category_name],
                    "description": description,
                    "price": price,
                    "stock": stock,
                },
            )
            if not product.image:
                image_path = image_directory / f"product-{index}.png"
                with image_path.open("rb") as image_file:
                    product.image.save(image_path.name, File(image_file), save=True)
        self.stdout.write(f"Catálogo listo: {len(categories)} categorías y {len(products)} productos.")
