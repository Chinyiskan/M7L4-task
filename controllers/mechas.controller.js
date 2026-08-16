// controllers/mechas.controller.js
// Responsabilidad: Gestionar el CRUD de unidades mechas y aplicar las reglas de autorización por propiedad y por rol.

import supabase from '../config/supabaseClient.js';

// ✅ TICKET 1 — Ya resuelto, úsalo de guía para los demás
// Crear una nueva mecha asignando la propiedad obligatoriamente al piloto autenticado
export let crearMecha = async (req, res) => {
  let { nombre, clase, potencia, blindaje, velocidad } = req.body;

  if (!nombre || !clase || potencia === undefined || blindaje === undefined || velocidad === undefined) {
    return res.status(400).json({
      error: 'Datos incompletos: se requiere nombre, clase, potencia, blindaje y velocidad'
    });
  }

  let clasesValidas = ['Asalto', 'Brawler', 'Sigilo', 'Sniper', 'Soporte'];
  if (!clasesValidas.includes(clase)) {
    return res.status(400).json({
      error: 'Clase inválida. Las clases permitidas son: Asalto, Brawler, Sigilo, Sniper o Soporte'
    });
  }

  let pot = parseInt(potencia);
  let bli = parseInt(blindaje);
  let vel = parseInt(velocidad);

  if (isNaN(pot) || isNaN(bli) || isNaN(vel) || pot < 1 || pot > 100 || bli < 1 || bli > 100 || vel < 1 || vel > 100) {
    return res.status(400).json({
      error: 'Las estadísticas (potencia, blindaje, velocidad) deben ser números enteros entre 1 y 100'
    });
  }

  try {
    // El piloto_id SIEMPRE sale de req.piloto.id (token verificado) — nunca de req.body
    let { data: nuevaMecha, error } = await supabase
      .from('mechas')
      .insert([
        {
          piloto_id: req.piloto.id,
          nombre: nombre.trim(),
          clase,
          potencia: pot,
          blindaje: bli,
          velocidad: vel
        }
      ])
      .select()
      .single();

    if (error) {
      return res.status(500).json({ error: 'Error al registrar la mecha en la base de datos' });
    }

    return res.status(201).json({
      mensaje: 'Mecha construida y desplegada en tu hangar',
      mecha: nuevaMecha
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor al crear la mecha' });
  }
};

// 🎫 TICKET 2 — Listar únicamente las mechas del piloto autenticado
export let listarMisMechas = async (req, res) => {
  try {
    let { data: mechas, error } = await supabase
      .from('mechas')
      .select('*')
      // TODO — Ticket 2: agrega aquí el filtro de propiedad.
      // Pista: encadena .eq('piloto_id', ???) usando el id que te regaló el middleware
      .order('id', { ascending: true });

    if (error) {
      return res.status(500).json({ error: 'Error al consultar las mechas de tu hangar' });
    }

    return res.status(200).json({
      total: mechas.length,
      mechas
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor al obtener tus mechas' });
  }
};

// 🎫 TICKET 3 — Modificar una mecha, previa verificación de que es tuya
export let actualizarMecha = async (req, res) => {
  let { id } = req.params;
  let { nombre, clase, potencia, blindaje, velocidad } = req.body;

  try {
    // Paso 1 — Traemos la mecha ANTES de decidir si se puede tocar (ya resuelto)
    let { data: mecha, error: errorBusqueda } = await supabase
      .from('mechas')
      .select('*')
      .eq('id', id)
      .single();

    // TODO — Ticket 3: verifica que la mecha exista Y que sea del piloto autenticado.
    // Si no existe o no le pertenece, responde 403 con un mensaje genérico (no reveles cuál es el motivo exacto).
    // Pista: compara mecha.piloto_id contra req.piloto.id — usa String() en ambos lados para evitar bugs de tipo.


    // Paso 2 — Construimos los datos a actualizar validando qué campos llegaron (ya resuelto)
    let datosActualizar = {};

    if (nombre !== undefined) datosActualizar.nombre = nombre.trim();
    if (clase !== undefined) {
      let clasesValidas = ['Asalto', 'Brawler', 'Sigilo', 'Sniper', 'Soporte'];
      if (!clasesValidas.includes(clase)) {
        return res.status(400).json({ error: 'Clase inválida. Opciones: Asalto, Brawler, Sigilo, Sniper o Soporte' });
      }
      datosActualizar.clase = clase;
    }
    if (potencia !== undefined) {
      let pot = parseInt(potencia);
      if (isNaN(pot) || pot < 1 || pot > 100) {
        return res.status(400).json({ error: 'Potencia debe ser un número entero entre 1 y 100' });
      }
      datosActualizar.potencia = pot;
    }
    if (blindaje !== undefined) {
      let bli = parseInt(blindaje);
      if (isNaN(bli) || bli < 1 || bli > 100) {
        return res.status(400).json({ error: 'Blindaje debe ser un número entero entre 1 y 100' });
      }
      datosActualizar.blindaje = bli;
    }
    if (velocidad !== undefined) {
      let vel = parseInt(velocidad);
      if (isNaN(vel) || vel < 1 || vel > 100) {
        return res.status(400).json({ error: 'Velocidad debe ser un número entero entre 1 y 100' });
      }
      datosActualizar.velocidad = vel;
    }

    // Paso 3 — Ejecutamos el update, solo llegamos aquí si la propiedad quedó confirmada (ya resuelto)
    let { data: mechaActualizada, error: errorUpdate } = await supabase
      .from('mechas')
      .update(datosActualizar)
      .eq('id', id)
      .select()
      .single();

    if (errorUpdate) {
      return res.status(500).json({ error: 'Error al actualizar los componentes de la mecha' });
    }

    return res.status(200).json({
      mensaje: 'Mecha reconfigurada exitosamente en tu hangar',
      mecha: mechaActualizada
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor al actualizar la mecha' });
  }
};

// ✅ TICKET 4 — Ya resuelto para ti
// Es EXACTAMENTE el mismo patrón de verificación que acabas de escribir en el Ticket 3.
// Tómate 2 minutos para leerlo y confirmar que entiendes por qué funciona igual.
export let eliminarMecha = async (req, res) => {
  let { id } = req.params;

  try {
    let { data: mecha, error: errorBusqueda } = await supabase
      .from('mechas')
      .select('*')
      .eq('id', id)
      .single();

    if (errorBusqueda || !mecha || String(mecha.piloto_id) !== String(req.piloto.id)) {
      return res.status(403).json({ error: 'No tienes permiso para desmantelar esta mecha' });
    }

    let { error: errorDelete } = await supabase
      .from('mechas')
      .delete()
      .eq('id', id);

    if (errorDelete) {
      return res.status(500).json({ error: 'Error al desmantelar la mecha de la base de datos' });
    }

    return res.status(200).json({
      mensaje: 'Mecha desmantelada exitosamente de tu hangar'
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor al eliminar la mecha' });
  }
};

// 🎫 TICKET 5 — Ver la flota completa, exclusivo para el rango Comandante
export let listarTodasMechas = async (req, res) => {
  try {
    // TODO — Ticket 5: si el piloto NO es comandante, responde 403 y no sigas.
    // Pista: revisa req.piloto.rol


    // Buenas prácticas: seleccionamos columnas explícitas del piloto para nunca exponer su clave
    let { data: todasLasMechas, error } = await supabase
      .from('mechas')
      .select(`
        id,
        piloto_id,
        nombre,
        clase,
        potencia,
        blindaje,
        velocidad,
        pilotos:piloto_id (
          id,
          nombre,
          correo,
          rol
        )
      `)
      .order('id', { ascending: true });

    if (error) {
      return res.status(500).json({ error: 'Error al consultar la flota global de mechas' });
    }

    return res.status(200).json({
      total: todasLasMechas.length,
      flota: todasLasMechas
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor al listar la flota completa' });
  }
};