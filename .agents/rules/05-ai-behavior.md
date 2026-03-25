---
description: Reglas de comportamiento y conexión interactiva con Groq y RAG (pgvector)
---

# AI Behavior & RAG Integration

1. **Uso Exclusivo de Groq + pgvector**: El agente debe usar exclusivamente Groq como su LLM principal. Para dotarlo de contexto a largo plazo, toda consulta clave debe ser primero enriquecida mediante una búsqueda de similitud (vectores) en la tabla `messages` vía `pgvector` de Supabase.
2. **Streaming Exigido**: Para contrarrestar la asincronía y mejorar la percepción de velocidad en WhatsApp, habilitar la generación de respuestas mediante *streaming* de Groq si es viable en la arquitectura del bot.
3. **Manejo de Contexto**: Para evitar exceder la ventana de tokens (Token Window Limit) y degradar la calidad/contexto con RAG, truncar el historial manteniéndose solo en los `X` mensajes semánticamente más relevantes traídos desde la base de datos (Supabase RAG).
4. **Tono del Bot (System Persona)**: Mantener un *System Prompt* robusto, siendo siempre directo, cordial y supremamente conciso para la interfaz de WhatsApp, no extendiendo las respuestas con información no relevante a la última consulta.
