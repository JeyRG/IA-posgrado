import { ENV } from '../config/env';

export const evolution = {
    /**
     * Envía texto a un contacto usando Evolution API
     */
    async sendText(remoteJid: string, text: string) {
        try {
            const url = `${ENV.EVOLUTION_API_URL}/message/sendText/${ENV.INSTANCIA_WHATSAPP}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'apikey': ENV.EVOLUTION_API_KEY,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    number: remoteJid,
                    options: { delay: 1200, presence: 'composing' },
                    textMessage: { text: text }
                })
            });
            if (!response.ok) throw new Error(await response.text());
        } catch (error) {
            console.error('[Evolution API] Error enviando texto:', error);
        }
    },
    
    /**
     * Envía un documento o PDF (brochure)
     */
    async sendMedia(remoteJid: string, mediaUrl: string, caption: string = '') {
        try {
            const url = `${ENV.EVOLUTION_API_URL}/message/sendMedia/${ENV.INSTANCIA_WHATSAPP}`;
            const response = await fetch(url, {
                method: 'POST',
                headers: {
                    'apikey': ENV.EVOLUTION_API_KEY,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    number: remoteJid,
                    options: { delay: 1000, presence: 'composing' },
                    mediaMessage: {
                        mediatype: 'document',
                        caption: caption,
                        media: mediaUrl
                    }
                })
            });
            if (!response.ok) throw new Error(await response.text());
        } catch (error) {
            console.error('[Evolution API] Error enviando media:', error);
        }
    }
};
