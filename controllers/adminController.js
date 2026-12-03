const bitacora = require('../services/bitacora');
const model = require('../models/reseñasModel');
const cuentas=require('../models/adminModel');
const crypto=require('crypto');
function credenciales(body){const {correo,password}=body||{};if(typeof correo!=='string'||correo.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(correo.trim())||typeof password!=='string'||password.length<8||password.length>128)return null;return {correo:correo.trim().toLowerCase(),password};}
const reglaPassword = 'La contraseña debe tener entre 8 y 128 caracteres, una mayúscula y un carácter especial.';
function passwordSegura(p){return typeof p==='string' && p.length>=8 && p.length<=128 && /\p{Lu}/u.test(p) && /[\p{P}\p{S}]/u.test(p);}
async function registrar(req,res){try{const c=credenciales(req.body);const {nombre,codigo}=req.body||{};if(!passwordSegura(req.body?.password))return res.status(400).json({error:reglaPassword});if(!c||typeof nombre!=='string'||!nombre.trim()||nombre.length>80)return res.status(400).json({error:'Revisa nombre, correo y contraseña (8 a 128 caracteres).'});const esperado=process.env.ADMIN_REGISTRATION_CODE; if(typeof codigo!=='string'||!esperado||!crypto.timingSafeEqual(crypto.createHash('sha256').update(codigo).digest(),crypto.createHash('sha256').update(esperado).digest()))return res.status(403).json({error:'Código de registro incorrecto.'});await cuentas.crear(nombre.trim(),c.correo,c.password);await bitacora.registrar(req,{nombre:nombre.trim(),correo:c.correo},'Registro de administrador');res.status(201).json({ok:true});}catch(e){if(e.code===11000)return res.status(409).json({error:'Correo ya registrado.'});console.error(e);res.status(500).json({error:'No se pudo registrar.'});}}

async function login(req,res){
    try{
        if(req.session.admin)return res.status(409).json({error:"Ya tienes una sesión iniciada en otra pestaña."});
        const c=credenciales(req.body);
        const u=c&&await cuentas.verificar(c.correo,c.password);
        if(!u)return res.status(401).json({error:'Correo o contraseña incorrectos.'});
        

        req.session.regenerate(err=>{
            if(err)return res.status(500).json({error:'Error de sesión.'});
            req.session.admin=u;
            req.session.save(async err=>{if(err)return res.status(500).json({error:'Error de sesión.'});await bitacora.registrar(req,u,'Inicio de sesión');res.json({admin:u});});
        });
    }catch(e){
        console.error(e);
        res.status(500).json({error:'No se pudo iniciar sesión.'});
    }
}

function sesion(req,res){res.json({admin:req.session.admin||null});}
function logout(req,res){const usuario=req.session.admin;req.session.destroy(async err=>{if(err)return res.status(500).json({error:'No se pudo cerrar sesión.'});await bitacora.registrar(req,usuario,'Cierre de sesión');res.clearCookie('sc.sid');res.json({ok:true});});}
async function eliminar(req,res) {
    try { const eliminado = await model.eliminar(req.params.id);
        if (!eliminado) return res.status(409).json({error:'La reseña cambió. Actualiza el panel e inténtalo de nuevo.'});
        await bitacora.registrar(req,req.session.admin,'Eliminación de reseña');
        res.json({mensaje:'Reseña eliminada.'});
    } catch(error) { console.error(error); res.status(500).json({error:'No se pudo eliminar la reseña.'}); }
}
async function enviarReporte(req,res){
    try {
        const admin=req.session.admin;
        if(!admin.correo)return res.status(400).json({error:'Vuelve a iniciar sesión con tu correo.'});
        const {productos}=await model.catalogo();
        const pdf=await require('../services/reporte').generar(productos,admin);
        await require('../services/correo').enviarReporte(admin,pdf);
        await bitacora.registrar(req,admin,'Envío de reporte por correo');
        res.json({mensaje:'Reporte enviado a '+admin.correo});
    } catch(error){console.error('Error de reporte:',error.code||error.message);res.status(500).json({error:'No se pudo enviar el reporte. Revisa la configuración SMTP y la conexión.'});}
}
module.exports = { login, registrar, sesion, logout, eliminar, enviarReporte };

async function recuperar(req,res){try{const correo=req.body?.correo;if(typeof correo!=='string'||correo.length>254||!/^\S+@[^\s@]+\.[^\s@]+$/.test(correo.trim()))return res.status(400).json({error:'Ingresa un correo válido.'});const token=await cuentas.prepararReset(correo.trim().toLowerCase());if(token){const base=process.env.APP_URL||'http://localhost:'+(process.env.PORT||3000);const url=new URL('/admin.html',base);url.hash='reset='+token;try{await require('../services/correo').enviarRecuperacion(correo.trim().toLowerCase(),url.href);}catch(e){console.error('Error SMTP recuperación:',e.code||'SMTP');}}res.json({mensaje:'Si el correo está registrado, recibirás un enlace de recuperación.'});}catch(e){res.status(500).json({error:'No se pudo procesar la solicitud.'});}}
async function restablecer(req,res){try{const {token,password}=req.body||{};if(!passwordSegura(password))return res.status(400).json({error:reglaPassword});if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||typeof password!=='string'||password.length<8||password.length>128)return res.status(400).json({error:'Datos inválidos.'});if(!await cuentas.cambiarPassword(token,password))return res.status(400).json({error:'Enlace inválido o vencido.'});res.json({mensaje:'Contraseña actualizada.'});}catch(e){res.status(500).json({error:'No se pudo cambiar la contraseña.'});}}
module.exports.recuperar=recuperar;module.exports.restablecer=restablecer;
