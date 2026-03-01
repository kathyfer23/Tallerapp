from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("orders", "0001_initial"),
    ]

    operations = [
        migrations.AddField(
            model_name="order",
            name="quotation_approved_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="order",
            name="quotation_sent_at",
            field=models.DateTimeField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name="order",
            name="quotation_valid_until",
            field=models.DateField(blank=True, null=True),
        ),
        migrations.AlterField(
            model_name="order",
            name="status",
            field=models.CharField(
                choices=[
                    ("ingresado", "Ingresado"),
                    ("diagnostico", "En diagnóstico"),
                    ("esperando_aprobacion", "Esperando aprobación"),
                    ("reparacion", "En reparación"),
                    ("listo", "Listo"),
                    ("entregado", "Entregado"),
                ],
                default="ingresado",
                max_length=25,
            ),
        ),
    ]
