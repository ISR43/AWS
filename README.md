# Reto Verde 🌱

Una aplicación web para convertir pequeños hábitos cotidianos en retos sostenibles. Explora ideas, registra tus avances y suma puntos con la comunidad.

## Requisitos

- Node.js 20.9 o posterior
- npm

## Empezar en local

```bash
npm install
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000). Sin credenciales de Supabase, la web se ejecuta en modo de prueba y guarda los retos completados en el navegador actual.

## Conectar Supabase (cuentas reales y datos persistentes)

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En **SQL Editor**, ejecuta el contenido de `supabase/migrations/202612030001_reto_verde.sql`.
3. Copia `.env.example` a `.env.local` y completa la URL del proyecto y su clave publicable/anon:

   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publicable
   ```

4. Reinicia `npm run dev`.

La aplicación usa Supabase Auth con correo y contraseña. La función `complete_challenge` registra cada reto una sola vez y suma los puntos en PostgreSQL. RLS limita las lecturas de avances al usuario autenticado; los puntos no se pueden modificar desde el navegador. **No pongas la `service_role` key en variables `NEXT_PUBLIC_*` ni la subas a Git.**

Para desplegar en Vercel, importa el repositorio y agrega allí las mismas dos variables de entorno. Los datos y la autenticación permanecen en Supabase.

## Comprobaciones

```bash
npm run typecheck
npm run build
```
