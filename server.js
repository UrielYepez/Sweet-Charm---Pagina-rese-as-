require('dotenv').config();
const express=require('express');
const path=require('path');
const session=require('express-session');
const MongoStore=require('connect-mongo');
const {conectar}=require('./services/mongo');
async function iniciar(){
 for(const key of ['MONGODB_URI','SESSION_SECRET','ADMIN_REGISTRATION_CODE'])if(!process.env[key])throw new Error('Falta '+key+' en .env');
 if(process.env.SESSION_SECRET.length<32||process.env.ADMIN_REGISTRATION_CODE.length<16)throw new Error('SESSION_SECRET mínimo 32 caracteres y ADMIN_REGISTRATION_CODE mínimo 16.');
 const client=await conectar();
 await require('./models/productosModel').inicializar(); await require('./models/adminModel').inicializar();
 const app=express(); const PORT=process.env.PORT||3000;
app.use(express.json({limit:'10mb'})); // Permite subir imágenes de hasta 10MB
 app.use(express.static(path.join(__dirname,'src')));
 app.use(session({name:'sc.sid',secret:process.env.SESSION_SECRET,resave:false,saveUninitialized:false,store:MongoStore.create({client,dbName:process.env.MONGODB_DB||'sweetcharm',collectionName:'sesiones'}),cookie:{httpOnly:true,sameSite:'strict',secure:process.env.COOKIE_SECURE==='true',maxAge:8*60*60*1000}}));
 app.use('/api',require('./routes/api')); app.use(require('./routes/web'));
 app.listen(PORT,()=>console.log('MongoDB conectado. SweetCharm en http://localhost:'+PORT));
}
iniciar().catch(e=>{console.error('Error de inicio:',e.message);process.exit(1);});
