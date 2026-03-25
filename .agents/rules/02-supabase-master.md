---
description: Configura al agente para usar el MCP postgres
---

# Supabase Master

1. **MCP**: Usa siempre el MCP postgres para las consultas y la conexión.
2. **Row Level Security (RLS)**: Toda tabla debe tener Row Level Security (RLS) habilitada.
3. **Realtime**: Activar Realtime para la tabla `messages`.
4. **pgvector**: Implementar soporte para la extensión `pgvector` para futuras búsquedas semánticas (RAG).
