import { Router } from 'express';
import basicAuth from 'express-basic-auth';
import os from 'os';
import { ENV } from '../config/env';

export const adminRouter = Router();

// Middleware de autenticación
adminRouter.use(basicAuth({
    users: { [ENV.ADMIN_USER]: ENV.ADMIN_PASS },
    challenge: true,
    realm: 'Admin VPS Bot',
    unauthorizedResponse: 'Acceso Denegado. Contraseña incorrecta.'
}));

const htmlTemplate = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <title>Admin VPS - Bot Universidad</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #f3f4f6; margin: 0; padding: 2rem; color: #1f2937; }
    .card { background: white; padding: 2rem; border-radius: 12px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); max-width: 600px; margin: 0 auto; text-align: center; }
    h1 { margin-top: 0; color: #111827; border-bottom: 2px solid #e5e7eb; padding-bottom: 0.5rem; text-align: left; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; margin-top: 1.5rem; text-align: left; }
    .stat { background: #f9fafb; padding: 1rem; border-radius: 8px; border: 1px solid #e5e7eb; }
    .stat label { font-size: 0.875rem; color: #6b7280; font-weight: bold; display: block; }
    .stat span { font-size: 1.25rem; font-weight: 600; }
    .qr-container { margin-top: 2rem; padding-top: 2rem; border-top: 2px dashed #e5e7eb; display: none; }
    .status-badge { display: inline-block; padding: 0.25rem 0.75rem; border-radius: 9999px; font-size: 0.875rem; font-weight: bold; }
    .connected { background: #dcfce7; color: #166534; }
    .disconnected { background: #fee2e2; color: #991b1b; }
    .connecting { background: #fef9c3; color: #854d0e; }
    img.qr { max-width: 280px; border-radius: 12px; border: 4px solid #fff; box-shadow: 0 4px 10px rgba(0,0,0,0.1); margin-top: 1rem; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Panel de Control - VPS</h1>
    <div class="grid">
      <div class="stat"><label>Uso de RAM Libre</label><span id="ram">Cargando...</span></div>
      <div class="stat"><label>Uptime VPS</label><span id="uptime">Cargando...</span></div>
      <div class="stat"><label>WhatsApp Estado</label> <div id="wa-status" class="status-badge connecting">...</div></div>
      <div class="stat"><label>Instancia WP</label><span>${ENV.INSTANCIA_WHATSAPP}</span></div>
    </div>
    
    <div class="qr-container" id="qr-box">
      <p style="color: #4b5563;font-weight: 500;">Escanea este código con tu celular de soporte para conectar el Bot.</p>
      <img id="qr-img" class="qr" src="" />
    </div>
  </div>

  <script>
    async function loadData() {
        try {
            const res = await fetch('/admin/api/status');
            const data = await res.json();
            
            document.getElementById('ram').textContent = data.vps.freeMem + ' MB';
            document.getElementById('uptime').textContent = data.vps.uptimeHours + ' hrs';
            
            const badge = document.getElementById('wa-status');
            const wa = data.whatsapp.state;
            
            badge.className = 'status-badge';
            if (wa === 'open') {
                badge.textContent = 'CONECTADO';
                badge.classList.add('connected');
                document.getElementById('qr-box').style.display = 'none';
            } else {
                badge.textContent = 'DESCONECTADO (' + wa + ')';
                badge.classList.add('disconnected');
                
                if (data.whatsapp.qrBase64) {
                    document.getElementById('qr-box').style.display = 'block';
                    document.getElementById('qr-img').src = data.whatsapp.qrBase64;
                }
            }
        } catch (e) {
            console.error(e);
            document.getElementById('wa-status').textContent = 'Error API';
            document.getElementById('wa-status').className = 'status-badge disconnected';
        }
    }
    
    loadData();
    setInterval(loadData, 5000);
  </script>
</body>
</html>
`;

adminRouter.get('/', (req, res) => res.send(htmlTemplate));

adminRouter.get('/api/status', async (req, res) => {
    const freeMem = Math.round(os.freemem() / 1024 / 1024);
    const uptimeHours = (os.uptime() / 3600).toFixed(1);

    let waState = 'unknown';
    let qrBase64 = null;

    try {
        const urlState = `${ENV.EVOLUTION_API_URL}/instance/connectionState/${ENV.INSTANCIA_WHATSAPP}`;
        const resState = await fetch(urlState, { headers: { apikey: ENV.EVOLUTION_API_KEY } });
        
        if (resState.ok) {
            const stateData = await resState.json();
            waState = stateData?.instance?.state || 'close';

            if (waState !== 'open') {
                const urlConnect = `${ENV.EVOLUTION_API_URL}/instance/connect/${ENV.INSTANCIA_WHATSAPP}`;
                const resConnect = await fetch(urlConnect, { headers: { apikey: ENV.EVOLUTION_API_KEY } });
                if (resConnect.ok) {
                    const connectData = await resConnect.json();
                    if (connectData.base64) {
                       qrBase64 = connectData.base64;
                    }
                }
            }
        } else if (resState.status === 404) {
            waState = 'creando_instancia...';
            const urlCreate = `${ENV.EVOLUTION_API_URL}/instance/create`;
            await fetch(urlCreate, { 
                method: 'POST',
                headers: { 'apikey': ENV.EVOLUTION_API_KEY, 'Content-Type': 'application/json' },
                body: JSON.stringify({ instanceName: ENV.INSTANCIA_WHATSAPP, qrcode: true, integration: "WHATSAPP-BAILEYS" })
            });
        }
    } catch (e) {
        waState = 'evolution_offline';
    }

    res.json({
        vps: { freeMem, uptimeHours },
        whatsapp: { state: waState, qrBase64 }
    });
});
