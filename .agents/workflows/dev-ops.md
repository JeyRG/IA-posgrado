---
description: Comandos para setup-db, rag, y debug
---

## /setup-db
Lee el esquema actual vía MCP y ejecuta las migraciones para `conversations`, `messages` (con soporte vectorial) y `users`.

## /setup-rag
Configura la extensión `pgvector` y crea una función de base de datos para búsqueda de similitud.

## /debug-connection
Analiza logs de Baileys y verifica el estado del WebSocket.

## /check-security
Escanea el código en busca de vulnerabilidades de inyección o fugas de API Keys.

## /test-llm
Envío de Prompt aislado. Simula una búsqueda vectorial (RAG) en la base de datos y envía el contexto recuperado a Groq para probar inyección rápida de contexto y evaluar la exactitud/latencia del LLM sin involucrar WhatsApp.
