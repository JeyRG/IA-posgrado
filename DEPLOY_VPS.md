# 🚀 Guía de Despliegue del Sistema Híbrido (Bot + Evolution)

Este documento detalla cómo llevar tu proyecto desde el entorno de pruebas local (Windows) a tu servidor en producción (Linux VPS) para que funcione 24/7 sin interrupciones.

---

## 💻 Flujo de Trabajo: ¿Windows o Linux?

Puesto que estás programando en tu PC con Windows (Microsoft) pero tu entorno de producción es un VPS Linux, el flujo de trabajo correcto es el siguiente:

1. **Desarrollo y Pruebas Iniciales (Local en Windows):**
   - Escribes tu código y pruebas los cambios usando `npm run dev`.
   - Levantas un Evolution API temporal en Windows (usando Docker Desktop) o simplemente verificas que el código compila y la BD responde bien (Supabase ya está en la nube).
   - *Nota:* Puedes avanzar un 90% del bot probando solo el backend. Cuando todo el código (RAG, Groq, DB) funcione, lo pasas al VPS.

2. **Despliegue (Producción en Linux VPS):**
   - Subes los archivos de tu bot al VPS (ya sea vía Git/GitHub, o por FTP/SCP).
   - En el VPS, usas **Docker nativo** (sin interfaz gráfica) y **PM2** para dejar todo permanentemente encendido.

---

## 🛠️ Paso 1: Levantar Evolution API en el VPS (Linux)

Evolution API es el motor que mantiene tu WhatsApp abierto. En un VPS Linux, Docker es extremadamente ligero (no necesitas Docker Desktop, solo el motor puro de Docker).

1. Instala Docker en tu VPS (si no lo tienes):
   ```bash
   sudo apt update
   sudo apt install docker.io
   ```
2. Ejecuta el contenedor de Evolution API (se iniciará automáticamente si el VPS se reinicia):
   ```bash
   docker run -d --name evolution-api -p 8080:8080 --restart always -e AUTHENTICATION_API_KEY=tu_apikey_global -v evolution_store:/evolution/store atendai/evolution-api:v2.2.0
   ```
   *(Asegúrate de cambiar `tu_apikey_global` por la misma clave que usarás en el `.env` del bot).*

---

## 🧠 Paso 2: Desplegar el Bot Node.js usando PM2

**PM2** mantendrá tu bot vivo en el fondo del VPS, reiniciándolo automáticamente si ocurre algún error fatal.

1. Instala PM2 globalmente en el VPS:
   ```bash
   sudo npm install -g pm2
   ```

2. Entra a la carpeta de tu bot e instala las dependencias:
   ```bash
   cd bot/
   npm install
   ```

3. (Opcional pero Recomendado) Compila el código de TypeScript a JavaScript para ahorrar RAM:
   ```bash
   npm run build
   ```

4. Lanza el bot con PM2:
   ```bash
   pm2 start dist/index.js --name "bot-universidad"
   ```
   *(Si no compilaste, puedes correrlo directo con `pm2 start src/index.ts --interpreter ./node_modules/.bin/ts-node --name "bot-universidad"`).*

5. Configura el Auto-Arranque (Salvavidas por si se apaga el servidor):
   ```bash
   pm2 startup
   pm2 save
   ```

---

## 🔗 Paso 3: Conectar Ambos Sistemas

Una vez que Evolution API y el Bot estén corriendo en el VPS:
1. Abre tu navegador e ingresa al **Panel de Control** del bot (protegido por contraseña) en la IP de tu VPS: `http://IP_DE_TU_VPS:3000/admin`
2. Escanea el código QR que aparecerá en pantalla con el número de WhatsApp que deseas usar como Bot.
3. (Opcional) Si usas Postman, configura el webhook como se indica en la guía rápida, apuntando a `http://localhost:3000/webhook/evolution` dentro del VPS.

---

### Comandos Útiles de Mantenimiento (PM2)
- **Ver consumo de RAM y CPU:** `pm2 monit`
- **Revisar errores o ver qué dice la Inteligencia Artificial:** `pm2 logs bot-universidad`
- **Reiniciar todo:** `pm2 restart all`
- **Actualizar código nuevo:** (Haces git pull o subes nuevos archivos) -> `npm run build` -> `pm2 restart bot-universidad`
