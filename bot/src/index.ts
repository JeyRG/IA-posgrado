import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { handleIncomingMessage } from './handlers/messageHandler';
import { setupRealtimeListener } from './core/realtime';
import { adminRouter } from './admin/adminPanel';
import { supabase } from './services/supabase';
import { findBrochure } from './services/catalogService';
import { evolution } from './services/evolution';

// Cargar variables de entorno
dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// Montar interfaz de administrador protegida por contraseña
app.use('/admin', adminRouter);

const PORT = process.env.PORT || 3000;

// Endpoint Healthcheck
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Bot Webhook Server is running' });
});

// Endpoint de Recepción de Leads Externos
app.post('/v1/enviar-mensaje', async (req, res) => {
    try {
        const { celular, programa, facultad } = req.body;
        
        if (!celular || !programa) {
            return res.status(400).json({ error: 'Faltan parámetros básicos (celular, programa)' });
        }

        // Formatear el celular asumiendo que debe llevar el sufijo (Evolution maneja automático a veces, pero para DB es mejor estándar)
        const remoteJid = celeryFormat(celular);

        // 1. Guardar en Supabase pending_leads
        await supabase.from('pending_leads').upsert({
            wa_id: remoteJid,
            program_name: programa,
            faculty_name: facultad || ''
        });

        // 2. Programar el Timeout de 5 Minutos (5 * 60 * 1000 = 300000ms)
        setTimeout(async () => {
            try {
                // Verificar si todavía sigue en pending_leads (significa que NO nos escribió)
                const { data: pending } = await supabase.from('pending_leads').select('*').eq('wa_id', remoteJid).single();
                
                if (pending) {
                    console.log(`[Auto-Outreach] Han pasado 5 minutos y ${remoteJid} no escribió. Enviando brochure...`);
                    
                    // Encontrar brochure
                    const brochureData = findBrochure(programa);
                    const greeting = `¡Hola! Vemos que estabas interesado en ${programa}. Queremos facilitarte la información que buscabas.\n\n_(💡 Tip: Para poder hacer clic y abrir el brochure PDF, asegúrate de guardar este número en tus contactos como 'Posgrado UNAC')._`;

                    // Enviar mensaje proactivo
                    await evolution.sendText(remoteJid, greeting);
                    if (brochureData && brochureData.url) {
                        await evolution.sendMedia(remoteJid, brochureData.url, `Brochure Oficial - ${brochureData.name}`);
                    }

                    // Borrar de pendientes para no duplicar en el futuro
                    await supabase.from('pending_leads').delete().eq('wa_id', remoteJid);

                    // Opcionalmente: Añadirlo a 'students' de una vez
                    await supabase.from('students').upsert({ wa_id: remoteJid, full_name: 'Lead Web', document_id: null }, { onConflict: 'wa_id' });
                }
            } catch (err) {
                console.error('[Auto-Outreach Error]', err);
            }
        }, 300000); // 5 Minutos

        return res.status(200).json({ success: true, message: 'Lead encolado exitosamente' });
    } catch (error) {
        console.error('[API Error]', error);
        return res.status(500).json({ error: 'Error procesando solicitud' });
    }
});

// Helper simple para celular
function celeryFormat(num: string) {
    let clean = num.replace(/\D/g, '');
    if (!clean.includes('@s.whatsapp.net')) clean += '@s.whatsapp.net';
    return clean;
}


// Endpoint principal para Webhooks de Evolution API
app.post('/webhook/evolution', async (req, res) => {
  try {
    const clientSecret = req.headers['x-webhook-secret'];
    const { WEBHOOK_SECRET } = process.env;
    
    // Validación de seguridad (OPCIONAL pero recomendada)
    if (WEBHOOK_SECRET && clientSecret !== WEBHOOK_SECRET) {
      console.warn('[Webhook] Petición bloqueada: x-webhook-secret inválido');
      return res.status(403).send('Forbidden');
    }

    const body = req.body;
    
    // Evolution API envia eventos, por ejemplo "messages.upsert" nos da nuevos mensajes de WP
    if (body.event === 'messages.upsert') {
        const remoteJid = body.data.key?.remoteJid;
        const fromMe = body.data.key?.fromMe;
        const textMessage = body.data.message?.conversation || body.data.message?.extendedTextMessage?.text;

        console.log(`[Webhook] Mensaje de: ${remoteJid} | Del celular: ${fromMe} | Texto: ${textMessage}`);
        
        // Ejecutar nuestro Cerebro IA / DB (Sin bloquear respuesta HTTP)
        handleIncomingMessage(remoteJid, textMessage, fromMe).catch(err => console.error(err));
    }

    // Siempre responder HTTP 200 rápido al webhook para que Evolution no dé timeout
    return res.status(200).send('OK');
  } catch (error) {
    console.error('[Webhook Error]', error);
    return res.status(500).send('Internal Server Error');
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor Webhook Node.js corriendo en http://localhost:${PORT}`);
  console.log(`Asegúrate de configurar este endpoint en tu panel Evolution API: /webhook/evolution`);
  
  // Encender escuchador de mensajes procedentes del Dashboard Web
  setupRealtimeListener();
});
