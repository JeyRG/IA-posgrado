import { pipeline } from '@xenova/transformers';

// Singleton para mantener el modelo en memoria y que no se recargue en cada mensaje
let extractor: any = null;

export async function getEmbedding(text: string): Promise<number[]> {
    if (!extractor) {
        // all-MiniLM-L6-v2 es un modelo de 384 dimensiones.
        // Es súper ligero (aprox 80MB), rápido y genera vectores compatibles con la configuración de pgvector de tu db.
        console.log('Cargando modelo de embeddings en memoria (solo la primera vez)...');
        extractor = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
    }

    const output = await extractor(text, { pooling: 'mean', normalize: true });
    
    // Xenova devuelve un Tensor, lo convertimos a un array de números de 384 dimensiones
    return Array.from(output.data);
}
