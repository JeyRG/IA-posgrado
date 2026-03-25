import { evolution } from './evolution';

interface QueueItem {
    remoteJid: string;
    text: string;
}

const messageQueue: QueueItem[] = [];
let isProcessing = false;

export function queueMessage(remoteJid: string, text: string) {
    messageQueue.push({ remoteJid, text });
    if (!isProcessing) {
        processQueue();
    }
}

async function processQueue() {
    if (messageQueue.length === 0) {
        isProcessing = false;
        return;
    }

    isProcessing = true;
    const item = messageQueue.shift();

    if (item) {
        // Delay aleatorio simulando humanos tecleando (1.5 - 3.5 segundos)
        const delay = Math.floor(Math.random() * 2000) + 1500;
        console.log(`[Queue] Esperando ${delay}ms para enviar a ${item.remoteJid}...`);
        
        await new Promise(resolve => setTimeout(resolve, delay));
        
        try {
            await evolution.sendText(item.remoteJid, item.text);
            console.log(`[Queue] ✅ Enviado a ${item.remoteJid}`);
        } catch (error) {
            console.error(`[Queue Error] ❌ Error enviando a ${item.remoteJid}:`, error);
        }
    }

    // Continuar procesando la cola
    processQueue();
}
