# 🤖 Misión 28: El Candado del Dueño

**Módulo:** Backend — Datos reales y usuarios (cierre de módulo)
**Dificultad:** 🔴 Avanzado
**Rango:** Custodio de Datos

---

## 🌌 Premisa

La Base Estelar tiene un problema. Cada piloto puede iniciar sesión, eso ya funciona. Pero una vez adentro, cualquiera puede ver, editar o desmantelar las mechas de cualquier otro piloto — el sistema confirma quién eres, pero nunca revisa qué es tuyo.

Tu trabajo hoy es ponerle candado a cada puerta del hangar. Que cada piloto solo pueda tocar lo suyo. Y que exista un rango especial, el de **Comandante**, capaz de inspeccionar la flota completa de la base — algo que ningún piloto normal puede hacer.

---

## 💡 ¿Por qué vale la pena?

Ya sabes construir CRUD (Misión 26) y ya sabes quién es quién con JWT (Misión 27). Hoy conectas las dos piezas: usas el `req.piloto.id` que el middleware ya te regala en cada petición para decidir qué datos le llegan a cada quien.

Si logras que un piloto jamás pueda tocar el hangar de otro — ni por accidente, ni a propósito probando ids — vas a tener el backend más cercano a algo real que has construido hasta ahora. Esto cierra Módulo 2 completo: Auth + CRUD + DB + propiedad de datos.

---

## 🎯 Tickets

- **Ticket 1** (ya resuelto, úsalo de guía) — `POST /mechas`: crear una mecha nueva
- **Ticket 2** — `GET /mechas`: listar SOLO las mechas del piloto que inició sesión
- **Ticket 3** — `PUT /mechas/:id`: editar una mecha, verificando que sea tuya antes de tocarla
- **Ticket 4** (ya resuelto, léelo y compáralo con tu Ticket 3) — `DELETE /mechas/:id`: mismo patrón de verificación, aplicado a desmantelar
- **Ticket 5** — `GET /mechas/todas`: solo el rango Comandante puede ver la flota completa
- **🔥 Bonus** — `GET /auth/perfil` está devolviendo el hash de la contraseña en la respuesta. Corrígelo para que nunca viaje.

---

## 🗄️ Base de datos (SQL para Supabase)

Corre esto en el **SQL Editor** de tu proyecto de Supabase antes de empezar:

```sql
CREATE TABLE IF NOT EXISTS pilotos (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  nombre TEXT NOT NULL,
  correo TEXT UNIQUE NOT NULL,
  clave TEXT NOT NULL,
  rol TEXT NOT NULL DEFAULT 'piloto'
);

CREATE TABLE IF NOT EXISTS mechas (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  piloto_id BIGINT REFERENCES pilotos(id) ON DELETE CASCADE,
  nombre TEXT NOT NULL,
  clase TEXT NOT NULL CHECK (clase IN ('Asalto', 'Brawler', 'Sigilo', 'Sniper', 'Soporte')),
  potencia INTEGER NOT NULL CHECK (potencia BETWEEN 1 AND 100),
  blindaje INTEGER NOT NULL CHECK (blindaje BETWEEN 1 AND 100),
  velocidad INTEGER NOT NULL CHECK (velocidad BETWEEN 1 AND 100),
  creado_en TIMESTAMPTZ DEFAULT NOW()
);
```

Si ya tienes la tabla `pilotos` de misiones pasadas, solo agrégale la columna nueva:

```sql
ALTER TABLE pilotos ADD COLUMN IF NOT EXISTS rol TEXT NOT NULL DEFAULT 'piloto';
```

---

## 🚀 Cómo correr el proyecto

```bash
pnpm install
cp .env.example .env
```

Completa tu `.env` con tus credenciales de Supabase (`SUPABASE_SECRET_KEY`) y tu propio `JWT_SECRET`.

```bash
pnpm dev
```

Abre `http://localhost:3000` — te redirige al login.

---

## 🧪 Cómo probar

Usa `test.http` con REST Client. Corre las peticiones en orden: registro y login de dos pilotos distintos, creación de mechas, y luego los intentos de un piloto tocando las mechas del otro — deberías ver `403` en todos esos casos.

Para el ticket 5, asciende a un piloto manualmente desde el SQL Editor de Supabase:

```sql
UPDATE pilotos SET rol = 'comandante' WHERE correo = 'el_correo_que_registraste@ejemplo.com';
```

Vuelve a iniciar sesión con ese piloto (el token viejo no tiene el rol nuevo) y ya deberías poder ver la flota completa.