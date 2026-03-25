import { supabase } from '../services/supabase';
import { evolution } from '../services/evolution';

/**
 * Mantiene un WebSocket abierto contra Supabase.
 * Escucha la tabla "messages" en busca de inserciones realizadas 
 * por agentes humanos a través del Dashboard Web, para reenviarlas a WhatsApp.
 */
export function setupRealtimeListener() {
    console.log('🔌 Conectando a Supabase Realtime (Listener Dashboard)...');
    
    supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
        },
        async (payload: any) => {
          const newMessage = payload.new;
          
          if (newMessage.sender_type === 'dashboard') {
             console.log(`[Realtime] 📩 Nuevo mensaje del Dashboard para la conv ID: ${newMessage.conversation_id}`);
             
             // Buscar el número de teléfono (wa_id) atado a esta conversación
             const { data: conv } = await supabase
                .from('conversations')
                .select('wa_id')
                .eq('id', newMessage.conversation_id)
                .single();
                
             if (conv?.wa_id && newMessage.text) {
                 await evolution.sendText(conv.wa_id, newMessage.text);
                 console.log(`[Realtime] ✅ Mensaje del asesor enviado a ${conv.wa_id}`);
             }
          }
        }
      )
      .subscribe((status) => {
          if (status === 'SUBSCRIBED') {
              console.log('✅ Enganchado a Supabase Realtime.');
          }
      });
}
