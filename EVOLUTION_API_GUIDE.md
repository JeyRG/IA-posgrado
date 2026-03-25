# Guía Rápida: Desplegar Evolution API en el VPS (Docker)

Evolution API actuará como el "puente" entre nuestro código de Node.js y los servidores de WhatsApp.

## 1. Instalar con Docker
Abre la terminal de tu VPS (probablemente Linux) y ejecuta:

```bash
docker run -d --name evolution-api \
  -p 8080:8080 \
  -e AUTHENTICATION_API_KEY=GlobalApiKeyParaLlamarALaApiDeEvolution \
  -v evolution_store:/evolution/store \
  atendai/evolution-api:v2.2.0
```

> **Nota:** La variable `AUTHENTICATION_API_KEY` debe ser exactamente la misma que pongas en el archivo `.env` del bot bajo el nombre `EVOLUTION_API_KEY`.

## 2. Ligar tu WhatsApp (Crear Instancia)
Abre Postman (o usa `cURL`) y haz un POST a `http://localhost:8080/instance/create` con este JSON:
```json
{
  "instanceName": "mi_universidad",
  "qrcode": true,
  "integration": "WHATSAPP-BAILEYS"
}
```
Esto te devolverá un código QR en base64 que debes escanear con la app móvil de WhatsApp.

## 3. Enchufar el Webhook al Bot Node.js
Una vez logueado, dile a Evolution API dónde debe avisar cuando lleguen nuevos mensajes (a nuestro código de Express):

Hacer POST a `http://localhost:8080/webhook/set/mi_universidad`:
```json
{
  "url": "http://localhost:3000/webhook/evolution",
  "webhook_by_events": false,
  "webhook_base64": false,
  "events": ["MESSAGES_UPSERT"]
}
```

¡Listo! A partir de ese momento, cualquier mensaje que envíen al celular llegará mágicamente a nuestro archivo `bot/src/index.ts`.
