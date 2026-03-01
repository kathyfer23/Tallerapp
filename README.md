# TallerApp - Gestión de Taller Mecánico

Aplicación web full-stack para la gestión integral de un taller mecánico: clientes, vehículos, órdenes de trabajo, inventario de repuestos, agenda y directorio.

## Stack

- **Frontend**: React 18, TypeScript, Vite, TailwindCSS, React Query, Zustand
- **Backend**: Django 4.x, Django REST Framework, Simple JWT, PostgreSQL (o SQLite en dev)
- **Base de datos**: PostgreSQL (recomendado) o SQLite para desarrollo rápido

## Requisitos

- Node.js 18+
- Python 3.10+
- PostgreSQL 15+ (opcional; se puede usar SQLite con variable de entorno)

## Inicio rápido

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
# source .venv/bin/activate  # Linux/macOS
pip install -r requirements.txt
```

Para usar **SQLite** (sin PostgreSQL):

```bash
set DJANGO_USE_SQLITE=1   # Windows
# export DJANGO_USE_SQLITE=1  # Linux/macOS
python manage.py migrate
python manage.py createsuperuser  # email + password para el admin
```

Para crear un usuario con rol (vía shell o admin):

```bash
python manage.py shell
# from apps.accounts.models import User
# User.objects.create_user(email='admin@taller.com', password='...', role='admin')
```

Arrancar el servidor:

```bash
python manage.py runserver
```

API disponible en `http://localhost:8000/api/v1/`. Documentación OpenAPI (si se instala drf-spectacular): `http://localhost:8000/api/schema/swagger-ui/`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. El proxy de Vite redirige `/api` y `/media` al backend en el puerto 8000.

### Primer uso

1. Crea un usuario desde el backend (admin o `createsuperuser` + asignar rol en BD).
2. Inicia sesión en la app con ese email y contraseña.
3. Crea clientes, vehículos, órdenes, repuestos y citas desde el menú.

## Estructura del proyecto

- `backend/`: Django + DRF, apps (accounts, customers, vehicles, orders, parts, appointments, suppliers, dashboard).
- `frontend/`: SPA React en `src/` (api, components, layouts, pages, stores).
- `docs/`: Documentación adicional (opcional).

## Variables de entorno (backend)

| Variable | Descripción | Por defecto |
|----------|-------------|-------------|
| DJANGO_USE_SQLITE | Usar SQLite en lugar de PostgreSQL | - |
| PG_DATABASE | Nombre de la base PostgreSQL | tallerapp |
| PG_USER | Usuario PostgreSQL | postgres |
| PG_PASSWORD | Contraseña PostgreSQL | postgres |
| PG_HOST | Host PostgreSQL | localhost |
| PG_PORT | Puerto PostgreSQL | 5432 |
| CORS_ORIGINS | Orígenes permitidos CORS | http://localhost:5173 |

## Licencia

Uso interno / proyecto propio.
