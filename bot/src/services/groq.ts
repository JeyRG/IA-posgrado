import Groq from 'groq-sdk';
import { ENV } from '../config/env';

// Lista de llaves API disponibles desde las variables de entorno
const apiKeys = [
    ENV.GROQ_API_KEY || process.env.GROQ_API_KEY,
    process.env.GROQ_API_KEY_2,
    process.env.GROQ_API_KEY_3
].filter(Boolean) as string[];

if (apiKeys.length === 0) {
  console.warn('⚠️ Falta GROQ_API_KEY en .env');
}

let activeKeyIndex = 0;
export let groq = new Groq({ apiKey: apiKeys[activeKeyIndex] });

/**
 * Genera una respuesta usando el modelo de Llama3 en Groq.
 * Incluye un sistema de Failover/Rotación si la llave gratuita falla.
 */
export async function generateResponse(messages: any[]): Promise<string> {
    try {
        const chatCompletion = await groq.chat.completions.create({
            messages,
            model: "llama3-8b-8192", // Modelo optimizado para velocidad y razonamiento
            temperature: 0.3, // Temperatura baja para respuestas factibles institucionales
            max_tokens: 1024,
        });
        return chatCompletion.choices[0]?.message?.content || "";
    } catch (error: any) {
        // Verificar si es un error de límite de cuota/API (Status 429) o autorización
        if (error.status === 429 || error.status === 401 || error.status === 403) {
            console.error(`[Groq Warning] Llave API ${activeKeyIndex + 1} falló o se agotó. Verificando repuestos...`);
            
            // Si hay más llaves disponibles, rotar y reintentar
            if (activeKeyIndex < apiKeys.length - 1) {
                activeKeyIndex++;
                console.log(`[Groq Failover] Cambiando automáticamente a la Llave de Respaldo ${activeKeyIndex + 1}...`);
                
                // Instanciar nuevo cliente con la nueva llave
                groq = new Groq({ apiKey: apiKeys[activeKeyIndex] });
                
                // Reintentar la llamada de forma recursiva
                return generateResponse(messages);
            } else {
                console.error('[Groq Error] Todas las llaves de repuesto se han agotado.');
            }
        }
        
        console.error('[Groq Error Base]', error);
        return "Lo siento, tuve un problema procesando la información. Por favor, intenta de nuevo o comunícate directamente con la escuela.";
    }
}
