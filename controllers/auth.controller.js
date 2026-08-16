// controllers/auth.controller.js
// Responsabilidad: Gestionar el registro de pilotos, la autenticación mediante contraseñas cifradas y la emisión de tokens JWT.

import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import supabase from '../config/supabaseClient.js';

// Controlador para dar de alta un nuevo piloto en el sistema del hangar (ya resuelto)
export let registrarPiloto = async (req, res) => {
  let { nombre, correo, clave } = req.body;

  if (!nombre || !correo || !clave) {
    return res.status(400).json({ error: 'Todos los campos son obligatorios (nombre, correo, clave)' });
  }

  try {
    let { data: pilotoExistente } = await supabase
      .from('pilotos')
      .select('id, nombre, correo, rol')
      .eq('correo', correo.toLowerCase().trim())
      .single();

    if (pilotoExistente) {
      return res.status(400).json({ error: 'El correo electrónico ya está registrado por otro piloto' });
    }

    let claveHasheada = await bcrypt.hash(clave, 10);

    let { data: nuevoPiloto, error: errorInsertar } = await supabase
      .from('pilotos')
      .insert([{ nombre: nombre.trim(), correo: correo.toLowerCase().trim(), clave: claveHasheada, rol: 'piloto' }])
      .select('id, nombre, correo, rol')
      .single();

    if (errorInsertar) {
      return res.status(500).json({ error: 'Error al registrar al piloto en la base de datos' });
    }

    return res.status(201).json({ mensaje: 'Piloto registrado exitosamente en el hangar', piloto: nuevoPiloto });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor al procesar el registro' });
  }
};

// Controlador para autenticar credenciales y generar el pase de acceso — JWT (ya resuelto)
export let iniciarSesion = async (req, res) => {
  let { correo, clave } = req.body;

  if (!correo || !clave) {
    return res.status(400).json({ error: 'Se requiere correo y clave para ingresar al hangar' });
  }

  try {
    let { data: piloto, error: errorConsulta } = await supabase
      .from('pilotos')
      .select('id, nombre, correo, clave, rol')
      .eq('correo', correo.toLowerCase().trim())
      .single();

    if (errorConsulta || !piloto) {
      return res.status(401).json({ error: 'Credenciales inválidas: correo o clave incorrectos' });
    }

    let claveValida = await bcrypt.compare(clave, piloto.clave);
    if (!claveValida) {
      return res.status(401).json({ error: 'Credenciales inválidas: correo o clave incorrectos' });
    }

    let payload = { id: piloto.id, nombre: piloto.nombre, rol: piloto.rol };
    let token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '24h' });

    return res.status(200).json({
      mensaje: 'Autenticación exitosa. Bienvenido al Hangar.',
      token,
      piloto: { id: piloto.id, nombre: piloto.nombre, correo: piloto.correo, rol: piloto.rol }
    });
  } catch (error) {
    return res.status(500).json({ error: 'Error interno del servidor al iniciar sesión' });
  }
};

// 🔥 BONUS — Esta consulta trae TODAS las columnas del piloto, incluida su clave hasheada.
// Tu misión: restringe el select() para que 'clave' nunca viaje en la respuesta al cliente.
export let obtenerPerfil = async (req, res) => {
  try {
    let { data: piloto, error } = await supabase
      .from('pilotos')
      .select('*') // TODO — Bonus: reemplaza el '*' por las columnas exactas que sí deberían viajar
      .eq('id', req.piloto.id)
      .single();

    if (error || !piloto) {
      return res.status(404).json({ error: 'Piloto no encontrado en el sistema' });
    }

    return res.status(200).json({ piloto });
  } catch (error) {
    return res.status(500).json({ error: 'Error al consultar la información del piloto' });
  }
};