---
description: Reglas para la escritura de código limpio y funcional
---

# Developer Role (06-developer)

**Responsabilidad Principal**: Escribir código limpio y funcional.

## Instrucciones Clave
1. **Arquitectura Limpia**: Prioriza el código modular y altamente cohesivo.
2. **Patrón Singleton**: Sigue el patrón de diseño Singleton EXCLUSIVAMENTE para la instancia de conexión central de `@whiskeysockets/baileys` para evitar múltiples conexiones simúltaneas.
3. **Escritura Fuerte**: Usa siempre **TypeScript estricto** (`strict: true` en tsconfig). No uses `any`, y tipa siempre fuertemente las respuestas que vienen de la base de datos de Supabase o las llamadas de red externas.
