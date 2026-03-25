# 🤖 Sistema Híbrido de Atención Universitaria (AI + Human Handoff)

Bienvenido al repositorio principal del **Sistema de Atención Híbrida**. Este proyecto combina la inteligencia extrema de **Groq (Llama 3)**, la búsqueda semántica de documentos de **Supabase (pgvector)**, la estabilidad en WhatsApp de **Evolution API**, y un panel de control avanzado en tiempo real (Realtime) construido con **Next.js 14**.

## 🏗️ Arquitectura del Sistema

El sistema fue diseñado pensando 100% en la escalabilidad y eficiencia de memoria para operar estable en entornos como un VPS de 2GB de RAM. Se divide en 3 cerebros:

1. **La Base de Datos (Supabase):** 
   Actúa como la memoria central. Administra los websockets (`Realtime`), el registro de conversaciones y provee el motor **RAG** (Retrieval-Augmented Generation) para leer documentos oficiales sin gastar tokens de entrenamiento.
   
2. **El Bot / Cerebro Lógico (`/bot`):** 
   Un servidor **Node.js/Express** ultraligero que funge como *Webhook Receiver*. Escucha los mensajes recibidos, busca información de la universidad en la base de datos (con búsqueda vectorial), y le indica a Groq cómo formular la respuesta antes de devolverla a WhatsApp.
   
3. **El Dashboard Web (`/dashboard`):** 
   Sitio para los agentes humanos. Escucha a la base de datos mágicamente en tiempo real. Permite arrebatarle temporalmente el control a la IA (Handoff) para chatear directamente.

## 📂 Organización de Carpetas

```text
BOT-AGENTE/
├── bot/                         # Servidor Express (Webhook para Evolution API)
│   ├── src/                     # Código fuente (Servicios de DB, LLM y Handlers)
│   ├── .env.example             # Plantilla de secretos ()
│   └── package.json             # Utilidades de Node
├── dashboard/                   # Frontend Web para Asesores
│   ├── src/app                  # Next.js 14 App Router
│   ├── src/components/chat      # Componentes UI (Inbox, MessageList interactivo)
│   ├── .env.local               # Configuración frontend
│   └── package.json             # Dependencias visuales (Tailwind, Lucide)
├── schema.sql                   # Migraciones y Base de Datos (Tablas, RLS, pgvector)
├── ARCHITECTURE.md              # Diagramas de secuencia y flujos detallados
└── EVOLUTION_API_GUIDE.md       # Guía para levantar el conector de WhatsApp oficial
```

## 🚀 Guía de Arranque (Paso a Paso)

Antes de levantar el sistema, necesitas tener a mano:
- Credenciales de [Supabase](https://supabase.com).
- Tu API Key ultrarrápida de [Groq](https://groq.com).

### 1. Inyectar la Base de Datos
1. Ve a tu proyecto de Supabase.
2. Abre el "SQL Editor".
3. Copia TODO el contenido del archivo `schema.sql` y presiona **Run**. Esto creará automáticamente las reglas de seguridad, tablas e índices vectoriales necesarios.

### 2. Configurar WhatsApp
Abre el archivo `EVOLUTION_API_GUIDE.md` para correr el contenedor de Evolution API en tu servidor, generar el código QR y apuntarlo al webhook que lanzaremos en el siguiente paso.

### 3. Encender el Servidor del Inteligencia (Bot)
1. Navega a `cd bot/`.
2. Duplica el archivo `.env.example`, re-nómbralo a `.env` y rellena las 4 claves principales.
3. Instala dependencias: `npm install`.
4. Enciende el motor: `npm run dev`.
*(Verás un mensaje diciendo que el servidor Webhook se inició en el puerto 3000).*

### 4. Encender el Panel Humano (Dashboard)
1. Abre otra terminal y navega a `cd dashboard/`.
2. Actualiza el archivo `.env.local` con tu URL y Key de Supabase (Anónima).
3. Instala complementos: `npm install`.
4. Lanza el sitio web: `npm run dev`.
*(Tu navegador abrirá `http://localhost:3000` con el panel maravillosamente estilizado e interconectado).*

---

## 🌟 Funciones Mágicas Pre-programadas
- **RAG Autónomo:** Al ingresar reglas o precios de carreras en tu DB, el sistema auto-redacta respuestas perfectas sin "alucinar".
- **Adjuntar PDFs Automáticamente:** Si inyectas un atributo `url_brochure` al metadata de la base de datos, ¡la IA le mandará el PDF real al celular del estudiante!
- **Silenciador Integrado:** Cuando envías un mensaje en el Dashboard Web o interactúas en físico con el celular administrativo, la IA entra automáticamente en "Modo de Espera Silencioso" y te cede el paso amablemente.
