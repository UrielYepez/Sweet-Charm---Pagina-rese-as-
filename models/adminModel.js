const {db}=require('../services/mongo');
const {randomBytes,scrypt,timingSafeEqual}=require('crypto');
const derive=require('util').promisify(scrypt);
const collection=()=>db().collection('administradores');
async function inicializar(){await collection().createIndex({correo:1},{unique:true});}
async function crear(nombre,correo,password){const salt=randomBytes(16).toString('hex');const hash=(await derive(password,salt,64)).toString('hex');return collection().insertOne({nombre,correo,salt,hash,creado:new Date()});}
async function verificar(correo,password){const u=await collection().findOne({correo});const hash=await derive(password,u?.salt || '00000000000000000000000000000000',64);if(!u || !timingSafeEqual(hash,Buffer.from(u.hash,'hex')))return null;return {id:String(u._id),nombre:u.nombre,correo:u.correo};}
module.exports={inicializar,crear,verificar};

const digest=t=>require('crypto').createHash('sha256').update(t).digest('hex');
async function prepararReset(correo){const token=randomBytes(32).toString('hex');const r=await collection().updateOne({correo},{$set:{resetHash:digest(token),resetExpira:new Date(Date.now()+15*60000)}});return r.matchedCount?token:null;}
async function cambiarPassword(token,password){const salt=randomBytes(16).toString('hex');const hash=(await derive(password,salt,64)).toString('hex');const r=await collection().updateOne({resetHash:digest(token),resetExpira:{$gt:new Date()}},{$set:{salt,hash},$unset:{resetHash:'',resetExpira:''}});return !!r.modifiedCount;}
module.exports.prepararReset=prepararReset;module.exports.cambiarPassword=cambiarPassword;
