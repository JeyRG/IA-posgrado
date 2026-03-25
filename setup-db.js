const fs = require('fs');
const { Client } = require('pg');
const path = require('path');

// Obtener la URL de Supabase desde los config de MCP de Antigravity
const mcpConfigPath = path.join(require('os').homedir(), '.gemini', 'antigravity', 'mcp_config.json');
const mcpConfig = JSON.parse(fs.readFileSync(mcpConfigPath, 'utf-8'));
const databaseUrl = mcpConfig.mcpServers.postgres.env.DATABASE_URL;

const client = new Client({
  connectionString: databaseUrl,
});

async function runMigrations() {
  try {
    await client.connect();
    console.log('✅ Conectado a Postgres');
    
    const schemaPath = path.join(__dirname, 'schema.sql');
    const sql = fs.readFileSync(schemaPath, 'utf8');
    
    console.log('🚀 Ejecutando esquema...');
    await client.query(sql);
    console.log('✅ Esquema creado exitosamente con RAG y Tablas');
  } catch (err) {
    console.error('❌ Error ejecutando migración:', err);
  } finally {
    await client.end();
  }
}

runMigrations();
