import Papa from 'papaparse';

export interface PqrData {
  radicado: string;
  comuna: string;
  actividad: string;
  categoria: string;
  ejecutado: string;
  estado: string;
  fecha: string;
  responsable: string;
  programado: string;
  notificado: string;
  peticionario?: string;
  // Raw data from the sheet might have different keys, mapping later
  [key: string]: any;
}

// Map of Pereira Comunas to Coordinates
export const COMUNA_COORDINATES: Record<string, [number, number]> = {
  'CENTRO': [4.814, -75.696],
  'CUBA': [4.795, -75.728],
  'EL OSO': [4.780, -75.742],
  'PERLA DEL OTUN': [4.805, -75.715],
  'CONSOTA': [4.790, -75.755],
  'SAN JOAQUIN': [4.802, -75.735],
  'VILLAVICENCIO': [4.818, -75.685],
  'UNIVERSIDAD': [4.805, -75.688],
  'SAN NICOLAS': [4.825, -75.698],
  'BOSTON': [4.803, -75.675],
  'DEL CAFE': [4.785, -75.710],
  'EL POBLADO': [4.830, -75.720],
  'EL ROCIO': [4.775, -75.730],
  'FERROCARRIL': [4.820, -75.705],
  'JARDIN': [4.808, -75.670],
  'OLIMPICA': [4.798, -75.700],
  'ORIENTE': [4.810, -75.660],
  'RIO OTUN': [4.825, -75.710],
  'SAN JOSE': [4.815, -75.710],
  'SANTAROSA': [4.815, -75.620],
  'VILLASANTANA': [4.822, -75.678],
  'ALTAVISTA': [4.800, -75.725],
  'OTUN': [4.820, -75.715],
  'POBLADO': [4.830, -75.720],
  'COMBIA BAJA': [4.850, -75.730],
  'COMBIA ALTA': [4.870, -75.750],
  'LA BELLA': [4.750, -75.650],
  'LA FLORIDA': [4.740, -75.610],
  'ESTRELLA': [4.730, -75.680],
  'MORELIA': [4.720, -75.740],
  'ARABIA': [4.700, -75.710],
  'ALTAGRACIA': [4.690, -75.750],
  'PUERTO CALDAS': [4.830, -75.880],
  'CAIMALITO': [4.880, -75.860],
  'CERRITOS': [4.810, -75.820],
};

export const fetchPqrData = async (): Promise<PqrData[]> => {
  const CSV_URL = 'https://docs.google.com/spreadsheets/d/e/2PACX-1vQZE1UTUqHP-J8R_rTLcaFHDT8vWmvs3qxLMFUzVfxVy4UIcT9jE9EO4a5oXK6h8Qw42emOVElZJD8a/pub?gid=189596626&single=true&output=csv';
  
  try {
    const response = await fetch(CSV_URL);
    const csvData = await response.text();
    
    return new Promise((resolve, reject) => {
      Papa.parse(csvData, {
        header: false, // Switch to manual header handling
        skipEmptyLines: true,
        complete: (results) => {
          const rawRows = results.data as string[][];
          if (rawRows.length === 0) {
            resolve([]);
            return;
          }

          // Find the header row (the first row that contains 'radicado' or has more than 5 columns)
          let headerIndex = 0;
          for (let i = 0; i < Math.min(rawRows.length, 10); i++) {
            const rowStr = rawRows[i].join(',').toLowerCase();
            if (rowStr.includes('radicado') || rowStr.includes('comuna') || rawRows[i].length > 8) {
              headerIndex = i;
              break;
            }
          }

          const headers = rawRows[headerIndex].map(h => 
            String(h).toLowerCase().trim().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
          );
          
          const dataRows = rawRows.slice(headerIndex + 1);
          
          const data = dataRows.map((rowArr) => {
            const rowObj: any = {};
            headers.forEach((h, idx) => {
              if (h) rowObj[h] = rowArr[idx];
            });

            // Map specifically to our expected fields with fallback guessing
            const getVal = (possibleKeys: string[]) => {
              for (const k of possibleKeys) {
                if (rowObj[k] !== undefined) return rowObj[k];
              }
              // Try partial matches
              const foundKey = Object.keys(rowObj).find(k => 
                possibleKeys.some(pk => k.includes(pk))
              );
              return foundKey ? rowObj[foundKey] : '';
            };

            const fechaValue = getVal(['fecha', 'fec', 'radicacion', 'radic.', 'date', 'dia']);

            return {
              radicado: getVal(['no radicado', 'radicado', 'nro', 'numero', 'id']),
              comuna: getVal(['comuna', 'sector', 'ubicacion', 'zona']),
              actividad: getVal(['actividad', 'clase', 'tipo', 'descripcion']),
              categoria: getVal(['categoria', 'naturaleza']),
              ejecutado: getVal(['ejecutada', 'ejecutado', 'realizado']),
              estado: getVal(['estado', 'situacion']),
              fecha: fechaValue || '',
              responsable: getVal(['responsable', 'usuario', 'funcionario', 'asignado']),
              programado: getVal(['programada', 'programado']),
              notificado: getVal(['notificada', 'notificado']),
              peticionario: getVal(['peticionario', 'solicitante', 'nombre', 'ciudadano', 'interesado', 'persona', 'remitente']),
              latitud: parseFloat(getVal(['latitud'])) || null,
              longitud: parseFloat(getVal(['longitud'])) || null,
            };
          });
          
          resolve(data as PqrData[]);
        },
        error: (error) => reject(error),
      });
    });
  } catch (error) {
    console.error('Error fetching CSV:', error);
    return [];
  }
};
