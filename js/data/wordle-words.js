const RAW_TARGET_WORDS = [
  'ABEJA', 'ABRIL', 'ACERO', 'ACTOR', 'AGUDO', 'AHORA', 'AJENO', 'ALAMO',
  'ALBUM', 'ALDEA', 'ALTAR', 'AMADO', 'AMIGO', 'ANCHO', 'ANDAR', 'ANGEL',
  'ANIMO', 'APOYO', 'ARBOL', 'ARENA', 'AROMA', 'ARROZ', 'ASADO', 'ATOMO',
  'AUTOR', 'AVION', 'AYUDA', 'BAHIA', 'BAILE', 'BAJAR', 'BALON', 'BANCO',
  'BANDA', 'BARBA', 'BARCO', 'BARRO', 'BEBER', 'BESAR', 'BICHO', 'BLUSA',
  'BOLSA', 'BOMBA', 'BORDE', 'BOTON', 'BRAVO', 'BRAZO', 'BREVE', 'BRISA',
  'BROMA', 'BRUJA', 'BUENO', 'BUQUE', 'BURRO', 'CABRA', 'CACAO', 'CAIDA',
  'CAJON', 'CALLE', 'CALMA', 'CALOR', 'CAMPO', 'CANAL', 'CANTO', 'CARGA',
  'CARNE', 'CARRO', 'CARTA', 'CASCO', 'CAUSA', 'CEBRA', 'CELDA', 'CERCA',
  'CERDO', 'CERRO', 'CESTA', 'CHICO', 'CHILE', 'CHOZA', 'CICLO', 'CIEGO',
  'CIELO', 'CINCO', 'CINTA', 'CIRCO', 'CLASE', 'CLAVE', 'CLIMA', 'COBRE',
  'COCHE', 'COLOR', 'COMER', 'COMUN', 'CONDE', 'CORAL', 'CORTE', 'COSTA',
  'CREMA', 'CRUCE', 'CUERO', 'CUEVA', 'CULPA', 'CURSO', 'DANZA', 'DEBER',
  'DEBIL', 'DECIR', 'DEJAR', 'DELTA', 'DENSO', 'DESEO', 'DEUDA', 'DICHO',
  'DIGNO', 'DISCO', 'DOBLE', 'DOLOR', 'DRAMA', 'DUCHA', 'DULCE', 'DUQUE',
  'ENERO', 'ENOJO', 'ENVIO', 'EPOCA', 'ERROR', 'ESTAR', 'ETAPA', 'EXITO',
  'EXTRA', 'FACIL', 'FALDA', 'FALSO', 'FALTA', 'FANGO', 'FAROL', 'FAUNA',
  'FECHA', 'FELIZ', 'FERIA', 'FIBRA', 'FIERA', 'FINAL', 'FIRMA', 'FLACO',
  'FLORA', 'FLOTA', 'FONDO', 'FORMA', 'FRASE', 'FRENO', 'FRESA', 'FRITO',
  'FRUTA', 'FUEGO', 'FUERA', 'GALLO', 'GANAR', 'GARRA', 'GASTO', 'GENIO',
  'GENTE', 'GESTO', 'GLOBO', 'GOLPE', 'GORRA', 'GRANO', 'GRASA', 'GRAVE',
  'GRITO', 'GRUPO', 'GUAPA', 'GUAPO', 'GUIAR', 'GUION', 'GUSTO', 'HABER',
  'HABIL', 'HACER', 'HACHA', 'HASTA', 'HECHO', 'HIELO', 'HIMNO', 'HOGAR',
  'HONDO', 'HONOR', 'HORNO', 'HOTEL', 'HUESO', 'HUEVO', 'HUMOR', 'IDEAL',
  'IGUAL', 'JABON', 'JAMAS', 'JAMON', 'JAULA', 'JOVEN', 'JUEGO', 'JUGAR',
  'JUNIO', 'JUNTO', 'JUSTO', 'LABOR', 'LANZA', 'LARGO', 'LAVAR', 'LECHE',
  'LEJOS', 'LENTO', 'LETRA', 'LIBRE', 'LIBRO', 'LIDER', 'LIMON', 'LINDO',
  'LINEA', 'LISTA', 'LISTO', 'LLAMA', 'LLAVE', 'LLENO', 'LOGRO', 'LUCHA',
  'LUGAR', 'LUNES', 'MADRE', 'MAGIA', 'MANGO', 'MANTA', 'MARCA', 'MARCO',
  'MAREA', 'MARTE', 'MARZO', 'MAYOR', 'MEDIA', 'MEDIO', 'MEJOR', 'MENOR',
  'MENOS', 'MENTE', 'METAL', 'METRO', 'MIEDO', 'MIRAR', 'MISMO', 'MITAD',
  'MOLDE', 'MONTE', 'MORAL', 'MORIR', 'MOSCA', 'MOTOR', 'MOVER', 'MUCHO',
  'MUJER', 'MUNDO', 'MUSEO', 'NACER', 'NADAR', 'NARIZ', 'NEGRO', 'NIEVE',
  'NIVEL', 'NOBLE', 'NOCHE', 'NORMA', 'NORTE', 'NUEVO', 'NUNCA', 'OASIS',
  'OESTE', 'OLIVO', 'OPERA', 'ORDEN', 'OREJA', 'OTOÑO', 'OVEJA', 'PADRE',
  'PAGAR', 'PALMA', 'PANEL', 'PAÑAL', 'PAPEL', 'PARED', 'PARTE', 'PASAR',
  'PASEO', 'PASTA', 'PATIO', 'PAUSA', 'PECHO', 'PEDIR', 'PERLA', 'PERRO',
  'PESAR', 'PESCA', 'PIANO', 'PIEZA', 'PILAR', 'PISTA', 'PLACA', 'PLANO',
  'PLATA', 'PLATO', 'PLAYA', 'PLAZA', 'PLUMA', 'POBRE', 'PODER', 'POEMA',
  'POETA', 'POLVO', 'PONER', 'PRADO', 'PRISA', 'PULPO', 'PUNTO', 'QUESO',
  'QUIEN', 'RADIO', 'RANGO', 'RATON', 'RAZON', 'REGLA', 'REINA', 'REINO',
  'RELOJ', 'REMAR', 'RESTO', 'RITMO', 'RIVAL', 'ROBLE', 'RONDA', 'RUEDA',
  'RUIDO', 'SABER', 'SABIO', 'SABOR', 'SACAR', 'SALIR', 'SALON', 'SALSA',
  'SALTO', 'SALUD', 'SANTO', 'SECAR', 'SELVA', 'SEÑAL', 'SEÑOR', 'SERIE',
  'SERIO', 'SILLA', 'SITIO', 'SOBRE', 'SOCIO', 'SOLAR', 'SOÑAR', 'SUAVE',
  'SUBIR', 'SUCIO', 'SUEÑO', 'SUELO', 'TABLA', 'TACTO', 'TALLO', 'TARDE',
  'TAREA', 'TECHO', 'TECLA', 'TEMOR', 'TENER', 'TENIS', 'TEXTO', 'TIGRE',
  'TINTA', 'TOCAR', 'TOMAR', 'TONTO', 'TORRE', 'TOTAL', 'TRAER', 'TRAJE',
  'TRAMO', 'TRIBU', 'TRIGO', 'TROZO', 'TRUCO', 'TUMBA', 'TURNO', 'UNION',
  'UNICO', 'VACIO', 'VALOR', 'VAPOR', 'VENIR', 'VENTA', 'VERDE', 'VERSO',
  'VIAJE', 'VIDEO', 'VIEJO', 'VISTA', 'VIUDA', 'VIVIR', 'VOCAL', 'VOLAR',
  'VUELO', 'YEGUA', 'ZORRO'
];

const FALLBACK_EXTRA_VALID = [
  'ABREN', 'ABRIR', 'ACTAS', 'ACTOS', 'ACUDE', 'AGUAS', 'AIRES', 'ALGAS',
  'ALGUN', 'ALMAS', 'ALTAS', 'ALTOS', 'AMBAS', 'AMBOS', 'AMIGA', 'ANDAN',
  'ANTES', 'AÑADE', 'AÑOS', 'ARCOS', 'ARMAS', 'ARTES', 'ASILO', 'ATRAS',
  'AULAS', 'AVES', 'AVISO', 'BAJAS', 'BAJOS', 'BALAS', 'BAÑOS', 'BARES',
  'BASES', 'BASTA', 'BEBEN', 'BESOS', 'BOCAS', 'BODAS', 'BOLAS', 'BOTAS',
  'BOTES', 'BUENA', 'BUSCA', 'CABEN', 'CABOS', 'CAFES', 'CAJAS', 'CALLA',
  'CAMAS', 'CANAS', 'CAPAS', 'CARAS', 'CAROS', 'CASAS', 'CASOS', 'CEDER',
  'CELOS', 'CENAR', 'CENAS', 'CEROS', 'CHICA', 'CINES', 'CITAS', 'CLARA',
  'CLARO', 'CLUBS', 'CODOS', 'COGER', 'COLAS', 'COMEN', 'COMIA', 'COMIO',
  'CONOS', 'COPAS', 'CORRE', 'CORTA', 'CORTO', 'COSAS', 'COSTO', 'CRECE',
  'CREER', 'CRUDO', 'CUBOS', 'CUIDA', 'CURAR', 'CURAS', 'DADOS', 'DAMAS',
  'DAÑOS', 'DATOS', 'DEBEN', 'DEDOS', 'DEJAN', 'DICEN', 'DIERA', 'DIETA',
  'DIGAN', 'DOSIS', 'DUDAR', 'DUDAS', 'DUELO', 'DURAR', 'DUROS', 'ECHAN',
  'ECHAR', 'ELLAS', 'ELLOS', 'ENTRA', 'ENTRE', 'ENTRO', 'ERIZO', 'ESTAN',
  'ESTAS', 'ESTOS', 'EVITA', 'FASES', 'FIJAR', 'FILAS', 'FINAS', 'FINCA',
  'FINOS', 'FOCOS', 'FOTOS', 'FRIAS', 'FRIOS', 'FUMAR', 'GAFAS', 'GANAN',
  'GANAS', 'GASES', 'GATAS', 'GATOS', 'GIROS', 'GOLES', 'GORDO', 'GOTAS',
  'GRADO', 'GUIAS', 'HABLA', 'HACEN', 'HACIA', 'HALLA', 'HARAN', 'HARIA',
  'HAYAN', 'HAYAS', 'HERIR', 'HIJAS', 'HIJOS', 'HILOS', 'HOJAS', 'HORAS',
  'HOYOS', 'IDEAS', 'ISLAS', 'JEFES', 'JOYAS', 'JUDIO', 'JUEGA', 'JURAR',
  'KILOS', 'LABIO', 'LADOS', 'LAGOS', 'LAZOS', 'LEYES', 'LIBRA', 'LIGAR',
  'LOBOS', 'LOCAS', 'LOCOS', 'LOMOS', 'LUCES', 'LUEGO', 'LUNAS', 'MALAS',
  'MALOS', 'MANOS', 'MAPAS', 'MARES', 'MASAS', 'MATAR', 'MEDIR', 'MESAS',
  'MESES', 'METEN', 'METER', 'MINAS', 'MIRAN', 'MIRAS', 'MISMA', 'MITOS',
  'MODAS', 'MODOS', 'MOJAR', 'MONOS', 'MOTOS', 'MUCHA', 'MUDAR', 'MUERE',
  'MUROS', 'NACEN', 'NADIE', 'NAVES', 'NECIO', 'NEGRA', 'NENAS', 'NENES',
  'NIÑAS', 'NIÑOS', 'NOTAS', 'NUBES', 'NUEVA', 'OBRAS', 'OIDOS', 'OIGAN',
  'OLER', 'OLLAS', 'ONDAS', 'OPTAR', 'PACTO', 'PAGAN', 'PAGAS', 'PALOS',
  'PANES', 'PARAR', 'PARES', 'PASAN', 'PASOS', 'PATAS', 'PATOS', 'PAVOS',
  'PECES', 'PEGAR', 'PELAR', 'PELOS', 'PENAS', 'PERAS', 'PESOS', 'PICAR',
  'PICOS', 'PIDEN', 'PINOS', 'PISAR', 'PISOS', 'POCAS', 'POCOS', 'PODRA',
  'PONEN', 'POZOS', 'PRIMA', 'PRIMO', 'PUEDE', 'PUEDO', 'PULSO', 'PURAS',
  'PUROS', 'QUEDA', 'QUEDO', 'QUEMA', 'QUITA', 'QUITO', 'RAMAS', 'RAMOS',
  'RANAS', 'RARAS', 'RAROS', 'RATAS', 'RATOS', 'RAYOS', 'REDES', 'RETOS',
  'RICAS', 'RICOS', 'RIFAS', 'RISAS', 'ROBAR', 'ROBOS', 'ROCAS', 'ROJAS',
  'ROJOS', 'ROMPE', 'ROPAS', 'ROSAS', 'ROTAS', 'ROTOS', 'RUBIA', 'RUBIO',
  'RUTAS', 'SABEN', 'SACAN', 'SALAS', 'SALEN', 'SALES', 'SALGA', 'SALIO',
  'SANAR', 'SANAS', 'SANOS', 'SECAS', 'SECOS', 'SEPAN', 'SERAN', 'SERES',
  'SEXTO', 'SIETE', 'SIGAN', 'SIGLO', 'SIGUE', 'SOBRA', 'SOLAS', 'SOLOS',
  'SOMOS', 'SONAR', 'SOPAS', 'SUBEN', 'SUDAR', 'SUMAR', 'SUMAS', 'SUYAS',
  'SUYOS', 'TACOS', 'TALON', 'TAPAR', 'TAPAS', 'TAZAS', 'TEJAS', 'TELAS',
  'TEMAS', 'TEMER', 'TENGA', 'TENGO', 'TENIA', 'TERCO', 'TIENE', 'TIPOS',
  'TIRAR', 'TIROS', 'TOCAN', 'TODAS', 'TODOS', 'TOMAN', 'TOMAS', 'TONOS',
  'TOROS', 'TRAEN', 'TRAGO', 'TRATA', 'TRATO', 'TRECE', 'TUBOS', 'TUYAS',
  'TUYOS', 'UNIDA', 'UNIDO', 'USAN', 'USAR', 'USOS', 'VACAS', 'VAGOS',
  'VALER', 'VALLE', 'VAMOS', 'VASOS', 'VAYAN', 'VECES', 'VELAS', 'VENAS',
  'VENDE', 'VENGA', 'VENGO', 'VERAN', 'VERAS', 'VERBO', 'VIDAS', 'VIENE',
  'VIGAS', 'VINOS', 'VISTO', 'VIVAN', 'VIVEN', 'VIVOS', 'VOCES', 'VOTAR',
  'VOTOS', 'YATES', 'YEMAS', 'ZONAS', 'ZUMOS'
];

const CACHE_KEY = 'tyron_wordle_es5_v1';
const DICT_SOURCES = [
  'https://raw.githubusercontent.com/JorgeDuenasLerin/diccionario-espanol-txt/master/0_palabras_todas.txt',
  'https://raw.githubusercontent.com/titoBouzout/Dictionaries/master/Spanish.txt'
];

export function normalizeWordleText(raw) {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/Ñ/g, '__ENIE__')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/__ENIE__/g, 'Ñ')
    .replace(/[^A-ZÑ]/g, '');
}

export const TARGET_WORDS = Array.from(
  new Set(RAW_TARGET_WORDS.map(normalizeWordleText).filter(w => w.length === 5))
);

export const VALID_WORDS = new Set([
  ...TARGET_WORDS,
  ...FALLBACK_EXTRA_VALID.map(normalizeWordleText).filter(w => w.length === 5)
]);

function hydrateFromCache() {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (!cached) return false;
    const items = cached.split('|');
    if (items.length < 2000) return false;
    for (let i = 0; i < items.length; i++) {
      if (items[i].length === 5) VALID_WORDS.add(items[i]);
    }
    return true;
  } catch {
    return false;
  }
}

async function hydrateFromRemoteDictionary() {
  if (hydrateFromCache()) return;

  for (const url of DICT_SOURCES) {
    try {
      const res = await fetch(url, { cache: 'force-cache' });
      if (!res.ok) continue;
      const text = await res.text();
      const tokens = text.split(/[\r\n\s/]+/);
      let added = 0;

      for (let i = 0; i < tokens.length; i++) {
        const raw = tokens[i];
        if (!raw || raw.length < 5 || raw.length > 7) continue;
        const clean = normalizeWordleText(raw);
        if (clean.length === 5 && /^[A-ZÑ]{5}$/.test(clean)) {
          VALID_WORDS.add(clean);
          added++;
        }
      }

      if (added > 2000) {
        try {
          localStorage.setItem(CACHE_KEY, Array.from(VALID_WORDS).join('|'));
        } catch {
          // Ignorar si el navegador bloquea localStorage
        }
        break;
      }
    } catch {
      // Probar siguiente fuente si falla la red
    }
  }
}

hydrateFromRemoteDictionary();

export function pickRandomTargetWord() {
  const idx = Math.floor(Math.random() * TARGET_WORDS.length);
  return TARGET_WORDS[idx] || 'PLAYA';
}