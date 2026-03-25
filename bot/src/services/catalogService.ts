import fs from 'fs';
import path from 'path';

let programasCache: any = null;

/**
 * Carga el JSON de programas en memoria.
 */
function loadProgramas() {
    if (!programasCache) {
        const filePath = path.join(__dirname, '../programas.json');
        try {
            const fileContent = fs.readFileSync(filePath, 'utf-8');
            programasCache = JSON.parse(fileContent);
        } catch (error) {
            console.error('[Catalog Service] Error leyendo programas.json', error);
            programasCache = {};
        }
    }
    return programasCache;
}

/**
 * Intenta buscar un programa en todas las facultades y niveles.
 * @param query Nombre clave del programa o facultad a buscar.
 */
export function findBrochure(query: string): { url: string, description: string, name: string } | null {
    const data = loadProgramas();
    if (!data) return null;

    const normalizedQuery = query.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

    // Recorrer todas las facultades
    for (const facId in data) {
        const facultad = data[facId];
        
        // Recorrer "maestrias", "doctorados", "especialidades"
        const categories = ['maestrias', 'doctorados', 'especialidades'];
        for (const cat of categories) {
            if (facultad[cat]) {
                for (const progId in facultad[cat]) {
                    const program = facultad[cat][progId];
                    const normalizedProgName = program.nombre.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
                    
                    if (normalizedProgName.includes(normalizedQuery) || normalizedQuery.includes(normalizedProgName)) {
                        return {
                            name: program.nombre,
                            url: program.brochure,
                            description: program.descripcion
                        };
                    }
                }
            }
        }
    }

    return null;
}

/**
 * Devuelve un string comprimido SOLO con los nombres de los programas.
 * Esto ahorra el 90% de los tokens en el System Prompt.
 */
export function getCatalogPromptText(): string {
    const data = loadProgramas();
    if (!data) return '';

    let text = "LISTADO DE PROGRAMAS DISPONIBLES (Ayuda al alumno a elegir uno):\n";

    for (const facId in data) {
        const facultad = data[facId];
        text += `- ${facultad.nombre}:\n`;
        
        const categories = ['maestrias', 'doctorados', 'especialidades'];
        for (const cat of categories) {
            if (facultad[cat]) {
                const programNames = Object.values(facultad[cat] as any).map((p: any) => p.nombre);
                text += `  * ${cat.charAt(0).toUpperCase() + cat.slice(1)}: ${programNames.join(', ')}\n`;
            }
        }
    }

    return text;
}
