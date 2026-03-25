const API_KEY = "tu_apikey_global";
const API_URL = "http://localhost:8080";
const INSTANCE_NAME = "mi_universidad";
const WEBHOOK_URL = "http://localhost:3000/webhook/evolution";

async function setup() {
  try {
    console.log("Creando instancia...");
    const createRes = await fetch(`${API_URL}/instance/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": API_KEY
      },
      body: JSON.stringify({
        instanceName: INSTANCE_NAME,
        qrcode: true,
        integration: "WHATSAPP-BAILEYS"
      })
    });
    const createData = await createRes.json();
    console.log("Instancia creada:", createData);

    console.log("Configurando webhook...");
    const hookRes = await fetch(`${API_URL}/webhook/set/${INSTANCE_NAME}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": API_KEY
      },
      body: JSON.stringify({
        url: WEBHOOK_URL,
        webhook_by_events: false,
        webhook_base64: false,
        events: ["MESSAGES_UPSERT"]
      })
    });
    const hookData = await hookRes.json();
    console.log("Webhook configurado:", hookData);
    
    console.log("---");
    console.log("¡Hecho! Entra a la siguiente URL para escanear el QR:");
    console.log(`http://localhost:3000/admin (si configuraste esa vista) o verifica la base64 generada arriba.`);
  } catch (err) {
    console.error("Error configurando Evolution API:", err.message);
  }
}

setup();
