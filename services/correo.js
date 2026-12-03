const nodemailer=require('nodemailer');
async function enviarReporte(admin,pdf){
  const {SMTP_HOST,SMTP_PORT,SMTP_USER,SMTP_PASS,SMTP_FROM}=process.env;
  if(!SMTP_HOST||!SMTP_USER||!SMTP_PASS)throw new Error('SMTP no configurado');
  const port=Number(SMTP_PORT||465);
  const transport=nodemailer.createTransport({host:SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:SMTP_USER,pass:SMTP_PASS},connectionTimeout:15000,socketTimeout:30000});
  try {const info=await transport.sendMail({from:SMTP_FROM||SMTP_USER,to:admin.correo,subject:'SweetCharm - Reporte de administración',text:'Adjuntamos el reporte actualizado de productos, calificaciones y estrategias de SweetCharm.',attachments:[{filename:'SweetCharm-reporte.pdf',content:pdf,contentType:'application/pdf'}]});if(!info.accepted.length)throw new Error('Destinatario rechazado');} finally {transport.close();}
}
module.exports={enviarReporte};

module.exports.enviarRecuperacion=async(correo,url)=>{const {SMTP_HOST,SMTP_PORT,SMTP_USER,SMTP_PASS,SMTP_FROM}=process.env;const port=Number(SMTP_PORT||465);const transport=nodemailer.createTransport({host:SMTP_HOST,port,secure:port===465,requireTLS:port!==465,auth:{user:SMTP_USER,pass:SMTP_PASS},connectionTimeout:15000,socketTimeout:30000});try{await transport.sendMail({from:SMTP_FROM||SMTP_USER,to:correo,subject:'SweetCharm - Recuperar contraseña',text:'Abre este enlace para establecer una nueva contraseña (válido durante 15 minutos): '+url+'\nSi no solicitaste el cambio, ignora este correo.'});}finally{transport.close();}};
