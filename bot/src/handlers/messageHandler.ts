import { supabase } from '../services/supabase';
import { generateResponse } from '../services/groq';
import { evolution } from '../services/evolution';
import { getEmbedding } from '../services/embeddings';
import { queueMessage } from '../services/queueService';
import { processOnboarding } from './onboardingHandler';
import { findBrochure, getCatalogPromptText } from '../services/catalogService';

/**
 * Función principal que maneja los webhooks de WhatsApp.
 */
export async function handleIncomingMessage(remoteJid: string, textMessage: string, fromMe: boolean) {
    if (!remoteJid || !textMessage) return;

    // 1. Manejar o Buscar la Conversación en DB
    let conversationId;
    let status = 'bot';

    const { data: existingConv } = await supabase
        .from('conversations')
        .select('*')
        .eq('wa_id', remoteJid)
        .single();

    if (existingConv) {
        conversationId = existingConv.id;
        status = existingConv.status;
    } else {
        const { data: newConv } = await supabase
            .from('conversations')
            .insert({ wa_id: remoteJid, status: 'bot' })
            .select()
            .single();
        if (newConv) conversationId = newConv.id;
    }

    if (!conversationId) {
        console.error('No se pudo resolver la conversación.');
        return;
    }

    // 2. Clasificar el emisor y registrar el mensaje en DB
    let senderType = 'user';
    if (fromMe) {
        // Asume que si es fromMe y llegamos aquí vía Webhook de Evolution (que no fue disparado 
        // por nuestro fetch sendText del Bot), el humano interactuó desde la app física del celular.
        senderType = 'mobile';
    }

    await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_type: senderType,
        text: textMessage
    });

    // 3. Evaluar comportamiento si no es del usuario (Mobile App o Agent no activan al IA bot)
    if (senderType !== 'user') return;

    // Obtener Conversación con Datos del Estudiante para la IA
    const { data: fullConv } = await supabase
        .from('conversations')
        .select('*, students(*)')
        .eq('id', conversationId)
        .single();

    // 4. Modo Silencioso: Si un humano en Dashboard está interactuando, el Bot ignora
    if (status === 'human_active') {
        console.log(`[Modo Silencioso] Conversación ${remoteJid} ignorada por el IA Bot.`);
        return;
    }

    // 4.5 Intercepción de Leads Externos (Brochures en < 5 min)
    const { data: pendingLead } = await supabase.from('pending_leads').select('*').eq('wa_id', remoteJid).single();
    if (pendingLead) {
        console.log(`[Lead Web] ${remoteJid} ha escrito dentro del límite de 5 mins. Enviando material...`);
        const brochureData = findBrochure(pendingLead.program_name);
        const greeting = `¡Hola! Vemos que te registraste correctamente interesado en *${pendingLead.program_name}*. Aquí tienes la información oficial.\n\n_(💡 Tip: Guarda nuestro número como 'Posgrado UNAC' en tus contactos para que puedas darle clic y abrir el catálogo PDF de forma segura)._`;
        
        queueMessage(remoteJid, greeting);

        if (brochureData && brochureData.url) {
            await evolution.sendMedia(remoteJid, brochureData.url, `Catálogo Oficial - ${brochureData.name}`);
        }

        // Registrar inmediatamente al Lead como estudiante (sin onboarding)
        const { data: leadStudent } = await supabase.from('students').upsert({ wa_id: remoteJid, full_name: 'Lead Web', document_id: null }, { onConflict: 'wa_id' }).select().single();
        if (leadStudent) {
            await supabase.from('conversations').update({ student_id: leadStudent.id, metadata: { reason: pendingLead.program_name } }).eq('id', conversationId);
        }

        // Borrar el Lead Web Pendiente para que no dispare el auto-outreach de los 5 min de index.ts
        await supabase.from('pending_leads').delete().eq('wa_id', remoteJid);
        
        return; // Interceptado: Misión Cumplida, no pasa a IA por hoy
    }

    // 5. Interceptar con Flujo de Registro (Onboarding) si es un usuario nuevo
    const isOnboarding = await processOnboarding(fullConv, textMessage, remoteJid);
    if (isOnboarding) {
        console.log(`[Onboarding] Interceptado para ${remoteJid}`);
        return; // Detenemos la ejecución, no pasa a la IA
    }

    // --- FLUJO RAG & LLM (Modo Bot IA) ---
    console.log(`[Bot IA] Razonando respuesta para ${remoteJid}...`);

    // A. Recuperar Historial Reciente de la DB (Memoria de corto plazo, últimos 6 mensajes)
    const { data: historialRes } = await supabase
        .from('messages')
        .select('sender_type, text')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: false })
        .limit(6);

    const memoryContext = (historialRes?.reverse() || []).map(msg => ({
        role: msg.sender_type === 'user' ? 'user' : 'assistant',
        content: msg.text || ''
    }));

    // B. Preparar llamadas a Base de Conocimientos (pgvector RAG)
    // TODO: Inyectar un servicio real de embeddings (OpenAI, HuggingFace) para crear un vector real
    // const queryVector = await getEmbeddings(textMessage); 
    // const { data: ragDocs } = await supabase.rpc('match_documents', { query_embedding: queryVector, match_threshold: 0.5, match_count: 2});
    
    // Placeholder de sistema base con saludo personalizado
    const studentName = fullConv?.students?.full_name || 'Estudiante';
    const studentReason = fullConv?.metadata?.reason;
    
    // 6. Detección Activa de Intención (Ahorro Masivo de Tokens)
    const requestedProgram = findBrochure(textMessage);
    let dynamicContext = "";

    if (requestedProgram) {
        // Encontramos que el usuario menciona un programa específico
        console.log(`[Bot IA] Programa "${requestedProgram.name}" detectado en la consulta. Preparando envío de brochure nativo.`);
        dynamicContext = `El estudiante te acaba de preguntar por el programa: ${requestedProgram.name}.
Descripción oficial para que le expliques: ${requestedProgram.description}
IMPORTANTE: Dile amablemente que le estás adjuntando el brochure PDF en este mismo mensaje. NO le des una URL, dile que el documento PDF oficial va adjunto aquí mismo.`;
    } else {
        // Consulta general, le pasamos solo los nombres para que sepa qué existe (pesa casi nada)
        const catalogData = getCatalogPromptText();
        dynamicContext = `Si te preguntan qué programas existen, aquí tienes la lista oficial (solo nombres):
${catalogData}
Dile al estudiante que si le interesa alguno en específico te lo mencione para enviarle el Brochure PDF oficial de inmediato.`;
    }

    const systemPrompt = {
        role: 'system',
        content: `Eres un Asesor Académico experto de la Escuela de Posgrado de la Universidad. 
Estás hablando con el candidato ${studentName}.${studentReason ? ' Su interés principal es: ' + studentReason : ''}
Tu objetivo es ser muy persuasivo, paciente y sumamente profesional. 
Reglas:
1. Responde con empatía y claridad, destacando el prestigio y valor de nuestros programas.
2. Si el estudiante tiene dudas, ten paciencia y utiliza un tono alentador y corporativo.
3. Brinda respuestas concisas (máximo 3 párrafos cortos).

${dynamicContext}
`
    };

    const groqMessages = [systemPrompt, ...memoryContext];

    // C. Generar Respuesta (con lógica de Caché Semántico)
    let botReply = '';
    
    console.log(`[Cache] Generando vector de la pregunta...`);
    try {
        // Convertir a JSON string el array del vector para que supabase/pgvector lo acepte
        const queryVector = await getEmbedding(textMessage);
        const vectorString = JSON.stringify(queryVector);

        const { data: cacheMatch, error: cacheErr } = await supabase.rpc('match_semantic_cache', { 
            query_embedding: vectorString, 
            match_threshold: 0.95 
        });

        if (cacheErr) console.error('[Cache Error]', cacheErr);

        if (cacheMatch && cacheMatch.length > 0 && cacheMatch[0].answer) {
            console.log(`[Cache Hit] Coincidencia encontrada con ${Math.round(cacheMatch[0].similarity * 100)}% de certeza. Ahorrando tokens de Groq.`);
            botReply = cacheMatch[0].answer;
        } else {
            console.log(`[Cache Miss] No hay respuesta guardada. Llamando a Llama 3 en Groq...`);
            
            botReply = await generateResponse(groqMessages);

            // Guardar la nueva pregunta, respuesta y vector en el caché para el futuro
            const { error: insertErr } = await supabase.from('semantic_cache').insert({
                question: textMessage,
                answer: botReply,
                embedding: vectorString
            });
            if (insertErr) console.error('[Cache Error: Guardando]', insertErr);

            // Telemetría simple
            await supabase.from('bot_logs').insert({
                conversation_id: conversationId,
                prompt_tokens: 0, 
                completion_tokens: 0,
                latency_ms: 0
            });
        }
    } catch (error: any) {
        console.error('[IA/Embedding Error]', error);
        await supabase.from('conversations').update({ status: 'human_active' }).eq('id', conversationId);
        botReply = "En este momento estoy teniendo problemas técnicos 😓. Te transferiré con un asesor humano en breve.";
        
        await supabase.from('bot_logs').insert({
            conversation_id: conversationId,
            error_message: error.message || 'Error desconocido'
        });
    }

    // D. Registrar y Enviar Respuesta (Usando Cola)
    queueMessage(remoteJid, botReply);
    
    // D.2. Enviar el Brochure PDF nativo a WhatsApp si corresponde!
    if (requestedProgram && requestedProgram.url) {
        // Usamos delay en la cola del evolution o enviamos directo
        setTimeout(async () => {
            console.log(`[Bot IA] Enviando archivo adjunto PDF para ${remoteJid}...`);
            await evolution.sendMedia(remoteJid, requestedProgram.url, `Brochure Oficial - ${requestedProgram.name}`);
        }, 1500); // 1.5s delay para que llegue después del texto principal
    }

    await supabase.from('messages').insert({
        conversation_id: conversationId,
        sender_type: 'bot',
        text: botReply
    });
}
