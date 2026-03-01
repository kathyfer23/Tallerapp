# Inicio rápido TallerApp

## 1. Backend (Django)

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
set DJANGO_USE_SQLITE=1
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

En `createsuperuser` usa un **email** como usuario. Luego en Django admin (`http://localhost:8000/admin/`) asigna el rol **Admin** al usuario en la sección Accounts > Users.

## 2. Frontend (React)

```bash
cd frontend
npm install
npm run dev
```

Abre `http://localhost:5173`, inicia sesión con el email y contraseña del superusuario.

## 3. Flujo típico

1. **Clientes** → Crear cliente (nombre, teléfono, email, etc.).
2. **Vehículos** → Crear vehículo asociado a un cliente (marca, modelo, placa, año).
3. **Órdenes** → Nueva orden: selecciona cliente y vehículo, descripción del problema, mecánico asignado (opcional).
4. **Repuestos** → Dar de alta repuestos (código, stock, precios). En una orden puedes agregar repuestos usados (el stock se descuenta).
5. **Agenda** → Crear citas (cliente, vehículo, motivo, fecha/hora).
6. **Directorio** → Ver mecánicos (usuarios con rol Mecánico) y proveedores.

## API

- Login: `POST /api/v1/auth/login/` con `{ "email": "...", "password": "..." }`.
- El resto de endpoints requieren cabecera `Authorization: Bearer <access_token>`.
