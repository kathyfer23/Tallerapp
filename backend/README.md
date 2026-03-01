# Backend TallerApp (Django + DRF)

## Instalación

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

## Base de datos

**Con PostgreSQL**: crea una base `tallerapp` y configura `PG_*` en el entorno o en `config/settings.py`.

**Con SQLite** (desarrollo):

```bash
set DJANGO_USE_SQLITE=1
python manage.py migrate
```

## Usuario inicial

```bash
python manage.py createsuperuser
```

Usa el **email** como nombre de usuario (el modelo User usa `USERNAME_FIELD = "email"`). Luego en Django admin (`/admin/`) o en shell asigna el rol:

```python
from apps.accounts.models import User
u = User.objects.get(email='tu@email.com')
u.role = 'admin'  # o 'mechanic'
u.save()
```

## Ejecutar

```bash
python manage.py runserver
```

API en `http://localhost:8000/api/v1/`:

- `POST /auth/login/` – login (email, password) → access + refresh + user
- `POST /auth/refresh/` – refresh token
- `GET /auth/me/` – usuario actual
- CRUD: `/customers/`, `/vehicles/`, `/orders/`, `/parts/`, `/appointments/`, `/suppliers/`
- `GET /users/mechanics/` – lista de mecánicos
- `GET /dashboard/summary/` – resumen para el dashboard
