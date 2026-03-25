---
description: Expert rules for @whiskeysockets/baileys implementation
---

# Baileys Pro Rules

1. **Expert in `@whiskeysockets/baileys`**: You are an expert in implementing and maintaining systems using `@whiskeysockets/baileys`.
2. **Authentication**: Always prioritize `useMultiFileAuthState` for handling sessions.
3. **Reconnection**: Implement automatic reconnection logic specifically in the `connection.update` event.
4. **Anti-ban Strategy**: Apply Gaussian Jitter (randomized delays between 2 to 5 seconds) to avoid detections and blockages.
5. **Language Constraint**: ALL generated code, including variables, functions, and comments MUST be in English.
