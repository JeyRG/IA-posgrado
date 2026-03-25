# Arquitectura del Sistema Híbrido de Atención Escalar

## Resumen del Sistema
El sistema consta de dos módulos desacoplados (Bot en VPS y Dashboard externo) que se comunican en tiempo real mediante Supabase (PostgreSQL + Realtime).

## Componentes y Flujo de Datos

### 1. Bot (VPS - 2GB RAM. Webhooks + Evolution API)
El corazón de la integración consta de dos capas: Evolution API (se conecta a WhatsApp) y un servidor Node.js/Express (el "Cerebro") que escucha webhooks.
- **Modo Activo (RAG + Archivos + LLM + Function Calling)**: 
  1. El usuario pregunta. Evolution API capta el mensaje vía WhatsApp y dispara un Webhook (HTTP POST) a tu servidor `/bot`.
  2. Tu servidor genera un "Vector Embedding" y busca en Supabase (o llama funciones SQL si el usuario pide herramientas).
  3. Recupera los fragmentos de conocimiento o datos del alumno.
  4. Envía a **Groq (LLM)** (Si hay un error en la API, se ejecuta un *Fallback* que devuelve la sesión a `human_active` y lo registra en `bot_logs`).
  5. Pasa el mensaje por una **Cola de Rate Limiting** para añadir delays humanos progresivos (evitando baneos por spam).
  6. Envía un `POST /message/sendText` a Evolution API para que entregue la respuesta en WhatsApp, y guarda todo en DB.
- **Modo Silencioso (Dashboard/Humano)**: Si el status está en `human_active`, el Webhook simplemente anota en DB que el usuario escribió, pero omite procesarlo con Groq. El agente del dashboard inyecta filas en DB, el Bot escucha el Realtime y le avisa vía API a Evolution que despache el mensaje al celular del usuario.
- **Seguridad Webhook**: Todas las peticiones HTTP desde Evolution al backend `/webhook` son validadas contrastando un `WEBHOOK_SECRET` para prevenir inyecciones.

### 2. Base de Datos / Vector DB / Realtime (Supabase)
Maneja de manera centralizada el estado persistente de conversaciones, los WebSockets de escucha y la inteligencia de negocio.
- **`conversations`**: Contiene `status` (`bot` o `human_active`).
- **`messages`**: Única fuente de la verdad para enviar/recibir.
- **`knowledge_base` (pgvector)**: Almacena la data de la universidad (Reglamentos, costos, trámites) vectorizada para búsqueda semántica instantánea.

### 3. Dashboard Web (Next.js 14) 
Plataforma para los Agentes en cualquier otro despliegue (ej: Vercel/Netlify).
- Lee la base de datos (Supabase Client).
- **Handoff (Cambio de mando)**: Un agente hace click en "Atender Usuario", lo que acciona un `UPDATE` en la tabla `conversations` a `status = human_active`. El Bot y el Dashboard se actualizan en vivo vía Realtime.
- Envío de Mensaje: El Agente escribe "Hola, te habla un asesor". Se hace un `INSERT` en `messages`. Automáticamente, supabase inserta y emite al Bot.

## Diagrama de Secuencia 

```mermaid
sequenceDiagram
    participant User as WhatsApp
    participant Evo as Evolution API
    participant Bot as Webhook Server (Node.js)
    participant Embed as Embedding API
    participant Suppa as Supabase DB
    participant Groq as Groq (LLM)

    User->>Evo: Envía "Info maestría"
    Evo->>Bot: Webhook POST /messages-upsert
    Bot->>Suppa: Consulta `conversations` (status)
    Suppa-->>Bot: Enum: `bot`
    Bot->>Suppa: INSERT messages (sender: user)
    
    Bot->>Embed: Convertir string a Vector
    Embed-->>Bot: Vector [...]
    Bot->>Suppa: RPC: match_documents(vector)
    Suppa-->>Bot: Retorna Contexto / Brochures
    
    Bot->>Groq: Prompt Tools + Text
    Groq-->>Bot: Respuesta formulada
    Bot->>Evo: POST /message/sendText (Respuesta)
    Bot->>Evo: POST /message/sendMedia (Brochure.pdf)
    Evo-->>User: Mensajes entregados al celular
    Bot->>Suppa: INSERT messages (sender: bot)
```
