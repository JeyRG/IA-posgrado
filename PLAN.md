# Plan de Implementación Técnica (Sistema de Atención Híbrida)

Este documento registra los pasos técnicos inmediatos a ejecutarse para completar las fases del proyecto.

## Paso 1: Configurar DB 
- [x] Ejecutar el schema definido en el planning contra el servidor MCP (o panel SUPABASE).
- [x] Verificar RLS y Publication configurados.

## Paso 2: Infraestructura Node.js (Bot) y Evolution API
- [x] Opcional: Desplegar la imagen Docker de Evolution API en el VPS (si no está ya viva).
- [x] Inicializar carpeta `/bot`.
- [x] Construir setup de TS (`tsc --init`), instalar Express (para recibir Webhooks) y variables de entorno.
- [x] Crear middleware de validación para `WEBHOOK_SECRET` que verifique las peticiones.
- [x] Crear el endpoint POST `/webhook/evolution` para escuchar mensajes.

## Paso 3: Middleware Logic (Bot)
- [x] Programar un servicio `handleMessage(message)` que lo primero obtenga el `status` del MSISDN y actualice o cree en `conversations`.
- [x] Configurar un sistema de colas temporizado (Queue/Delay) para aplicar "Rate Limiting" y evitar bloqueos por SPAM en WhatsApp.
- [x] Condicional `if (status === 'bot')` -> Revisa `semantic_cache`. Si no hay hit, llama a Groq con RAG.
  - *Fallback:* Si Groq falla, catch error, guarda en `bot_logs` y transfiere la sesión a `human_active`.
- [x] Escribir a PostgreSQL usando el JS driver de Supabase tanto entradas de usario como BOT.
- [x] Configurar el listener Realtime en Node.js que capture los inserts en `messages` on `sender_type = dashboard` y emita el endpoint de Evolution API.

## Paso 4: Frontend (Dashboard)
- [ ] `npx create-next-app@14 ./dashboard` con TS y Tailwind.
- [ ] UI base en Tailwind con lista de clientes (Suscripción a la tabla).
- [ ] UI de Chat que actualiza al ver Realtime de `messages`.
- [ ] Toggle Button: Mutation Update para `status` entre 'bot' y 'human_active'.

*El estado de avance global estará en la vista detallada por los agentes.*
