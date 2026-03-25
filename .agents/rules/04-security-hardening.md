---
description: Prioridad Máxima para validación y seguridad
---

# Security Hardening (Prioridad Máxima)

1. **Validación de Inputs**: El agente debe validar todos los inputs de usuario antes de enviarlos a Groq para prevenir Prompt Injection.
2. **Credenciales**: Prohibir estrictamente el hardcoding de credenciales o keys en el código; deben ir por entorno.
3. **Logs Estructurados**: Implementar logs estructurados usando `pino` o `winston` para trazabilidad.
