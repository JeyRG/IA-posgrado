import { supabase } from '../services/supabase';
import { queueMessage } from '../services/queueService';

/**
 * Procesa el flujo de Onboarding para nuevos usuarios.
 * Retorna `true` si el mensaje fue interceptado y respondido por el onboarding (detiene a la IA).
 * Retorna `false` si el usuario ya está registrado y debe pasar a Groq.
 */
export async function processOnboarding(conversation: any, userMessage: string, remoteJid: string): Promise<boolean> {
    // Si ya está asignado a un estudiante o lo atiende un humano, no hacer onboarding
    if (conversation.student_id || conversation.status === 'human_active') return false;

    // Verificar si el estudiante existe en la base de datos global pero no estaba en la conversación
    const { data: existingStudent } = await supabase.from('students').select('*').eq('wa_id', remoteJid).single();
    if (existingStudent) {
        // Enlazar la conversación al estudiante existente y dejar que Groq atienda
        await supabase.from('conversations').update({ student_id: existingStudent.id }).eq('id', conversation.id);
        conversation.students = existingStudent; // Para que el system prompt lo lea
        return false; 
    }

    // Iniciar máquina de estados de Onboarding
    const metadata = conversation.metadata || {};
    const step = metadata.onboarding_step || 0;
    
    let botReply = '';
    let updatedMetadata = { ...metadata };

    if (step === 0) {
        botReply = "¡Hola! Bienvenido al asistente virtual de la Universidad. Para brindarte una atención personalizada, por favor dime tu *nombre completo*.\n\n_(💡 Tip: Por favor guarda mi número en tus contactos como 'Posgrado UNAC' para asegurar que los enlaces a los PDF e imágenes te lleguen en color azul y puedas abrirlos)._";
        updatedMetadata.onboarding_step = 1;
    } 
    else if (step === 1) {
        botReply = `¡Gracias ${userMessage}! Ahora, por favor bríndame tu *número de DNI*.`;
        updatedMetadata.name = userMessage;
        updatedMetadata.onboarding_step = 2;
    }
    else if (step === 2) {
        botReply = "Perfecto. Por último, cuéntame brevemente: ¿Cuál es el *motivo* de tu consulta o a qué programa estás postulando?";
        updatedMetadata.dni = userMessage;
        updatedMetadata.onboarding_step = 3;
    }
    else if (step === 3) {
        // Confirmar registro
        const reason = userMessage;
        const name = metadata.name || 'Estudiante';
        const dni = metadata.dni || '';

        // Guardar permanentemente en tabla students
        const { data: newStudent, error: studentErr } = await supabase
            .from('students')
            .insert({
                wa_id: remoteJid,
                full_name: name,
                document_id: dni
            })
            .select()
            .single();

        if (studentErr) {
            console.error('[Onboarding Error] creando estudiante:', studentErr);
            botReply = "Ocurrió un error guardando tus datos, pero podemos continuar con tu consulta.";
        }

        const studentId = newStudent?.id;

        // Asociar el nuevo estudiante a la conversación activa
        if (studentId) {
            await supabase.from('conversations')
                .update({ student_id: studentId, metadata: { ...updatedMetadata, reason } })
                .eq('id', conversation.id);
        }

        botReply = `¡Excelente, ${name}! Ya tengo tus datos registrados. ¿En qué te puedo ayudar hoy con respecto a "${reason}"?`;
        
        // Finalizar respuesta guardando y queueando
        queueMessage(remoteJid, botReply);
        await supabase.from('messages').insert({
            conversation_id: conversation.id,
            sender_type: 'bot',
            text: botReply
        });

        return true; 
    }

    // Paso intermedio: actualizar la metadata en DB para no perder progreso
    await supabase.from('conversations').update({ metadata: updatedMetadata }).eq('id', conversation.id);

    // Enviar respuesta al usuario
    queueMessage(remoteJid, botReply);
    await supabase.from('messages').insert({
        conversation_id: conversation.id,
        sender_type: 'bot',
        text: botReply
    });

    return true; // true = indicamos al webhook principal que detenga la ejecución hacia Groq
}
