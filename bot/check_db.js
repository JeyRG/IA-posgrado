const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function check() {
  const { data: logs, error: errLogs } = await supabase.from('bot_logs').select('*');
  console.log("Logs Error:", errLogs);
  console.log("Logs:", logs);

  const { data: conv, error: errConv } = await supabase.from('conversations').select('*');
  console.log("Conv Error:", errConv);
  console.log("Conversations:", conv);
}
check();
