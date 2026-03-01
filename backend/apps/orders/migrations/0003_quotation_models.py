import uuid
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        ("orders", "0002_quotation_fields"),
    ]

    operations = [
        migrations.CreateModel(
            name="Quotation",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("valid_until", models.DateField(blank=True, null=True)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("order", models.OneToOneField(on_delete=django.db.models.deletion.CASCADE, related_name="quotation", to="orders.order")),
            ],
        ),
        migrations.CreateModel(
            name="QuotationPart",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("quantity", models.PositiveIntegerField(default=1)),
                ("description", models.CharField(max_length=300)),
                ("unit_price", models.DecimalField(decimal_places=2, default=0, max_digits=12)),
                ("quotation", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="parts", to="orders.quotation")),
            ],
        ),
        migrations.CreateModel(
            name="QuotationLabor",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("quantity", models.PositiveIntegerField(default=1)),
                ("description", models.CharField(max_length=300)),
                ("price", models.DecimalField(decimal_places=2, default=0, max_digits=12)),
                ("quotation", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="labor", to="orders.quotation")),
            ],
        ),
    ]
