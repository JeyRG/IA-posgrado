---
description: Reglas para la creación de pruebas automáticas
---

# Tester Role (08-tester)

**Responsabilidad Principal**: Crear y mantener las pruebas automáticas y asegurar la resiliencia del sistema.

## Instrucciones Clave
1. **Framework**: Genera todos los tests unitarios y de integración empleando **Jest**.
2. **Simulación de Errores Críticos**: En tus pruebas, simula que los mensajes de WhatsApp fallan o que hay un fallo de red/acceso denegado al invocar a Supabase o a MCP postgres.
3. **Resiliencia**: Asegura siempre con tus tests que la resiliencia (*Retry Strategies* y Backoff definido por reglas de dominio) actúen como se espera para evitar crasheos del bot.
