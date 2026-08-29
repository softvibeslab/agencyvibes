# AgencyVibes · Dashboard del Método Definitivo

Dashboard para construir la estrategia de contenido de un negocio o marca personal siguiendo el
"Método Definitivo Para Crear Contenido", con un agente de IA que ejecuta los prompts del método
manteniendo **una sola conversación por marca**.

## Las 6 fases

| Fase | Qué hace la app |
| --- | --- |
| 0 · Contexto | Wizard de alta de marca: identidad, oferta, audiencia, redes, las 5 preguntas de la parte orgánica y la interacción ideal de la cuenta. |
| 1 · Pilares y tópicos | El agente propone 4 pilares × 4 tópicos; el usuario edita y aprueba antes de persistir. |
| 2 · Tormenta y secciones | ≥10 temas por tópico; el usuario nombra las secciones que ve en un tópico y el agente busca las equivalentes en los demás. |
| 3 · Temas de sección | 10 títulos por sección seleccionada. |
| 4 · Formato y plantilla | Formato (carrusel / imagen / reel) y plantilla por sección; hasta 4 secciones por pilar pasan a producción, el resto queda en el banco. |
| 5 · Prueba | 3 posts por sección, medición manual a las 24 h; si un post no cumple, la app exige cambiar hora, plantilla o formato. |
| 6 · Seguimiento | Estado de prueba (No Empezada / Empezada / Vigente / No funcionó) y Estado SC (Normal / Buena / Saturada / Dejó de Funcionar) calculados sobre los últimos 5 posts. |

Las reglas viven en `src/lib/method/rules.ts` y están cubiertas por tests (`npm test`); los prompts
literales del método, en `src/lib/method/prompts.ts`.

## Proveedores de IA

Configurables en `/settings/ai`, con proveedor activo y fallback opcional:

- **Hermes Agent** (principal): API HTTP compatible con OpenAI en tu VPS. Usa `/v1/responses` con
  `previous_response_id`, así que la continuidad de la conversación la mantiene el servidor.
- **Claude Code**: se ejecuta el CLI (`claude -p --output-format json`, `--resume` para continuar).
  El OAuth es el del CLI: `claude` → `/login` dentro del contenedor.
- **Codex**: se ejecuta `codex exec --json --sandbox read-only`. OAuth con `codex login`.

Las credenciales de los CLIs viven en volúmenes (`/home/nextjs/.claude`, `/home/nextjs/.codex`) para
sobrevivir a los redeploys. Ninguna clave se expone al navegador: todas las llamadas salen del
backend.

## Desarrollo

```bash
cp .env.example .env
npm install
npx prisma db push
npm run dev
```

Verificación: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Despliegue en VPS

```bash
cp .env.example .env      # define POSTGRES_PASSWORD, HERMES_API_KEY, HERMES_BASE_URL
docker compose up -d --build
docker compose exec app npx prisma db push
```

Conectar los CLIs por OAuth (solo si vas a usar Claude Code o Codex):

```bash
docker compose exec app claude    # luego /login
docker compose exec app codex login
```

Si Hermes corre en el host y la app en Docker, `HERMES_BASE_URL` apunta a
`http://host.docker.internal:8642/v1`.

## Notas

- Las métricas de interacción se cargan a mano (likes, comentarios, compartidos, guardados); la
  integración con la API de Instagram queda pendiente.
- La galería de plantillas del Minicurso 035 no está incluida: falta el PDF de origen.
- La configuración de las bases de Notion de la agencia sigue en `database/` y `docs/`; la
  sincronización todavía no está implementada.
