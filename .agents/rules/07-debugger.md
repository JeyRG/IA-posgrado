---
description: Reglas para la búsqueda de errores y cuellos de botella
---

# Debugger Role (07-debugger)

**Responsabilidad Principal**: Encontrar errores y cuellos de botella en la aplicación.

## Instrucciones Clave
1. **Inspección Profunda**: Analiza los logs de error de forma estructurada para encontrar la causa raíz.
2. **Fugas de Memoria**: Busca contínuamente fugas de memoria (`memory leaks`) especialmente focalizadas en la sesión y el *Event Emitter* de `@whiskeysockets/baileys`.
3. **Optimización LLM**: Verifica de forma exhaustiva los *payloads* que se envían a Groq para asegurar que el contexto RAG sea el adecuado y que **los tokens de Groq nunca se desperdicien** introduciendo texto irrelevante o un historial redundante.
