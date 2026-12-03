const PDFDocument = require('pdfkit');
function generar(productos, admin) {
  return new Promise((resolve,reject)=>{
    const doc=new PDFDocument({margin:45,size:'A4'}), chunks=[];
    doc.on('data',c=>chunks.push(c)); doc.on('end',()=>resolve(Buffer.concat(chunks))); doc.on('error',reject);
    const promedio=p=>p.reseñas.length?p.reseñas.reduce((s,r)=>s+r.estrellas,0)/p.reseñas.length:0;
    const opiniones=productos.flatMap(p=>p.reseñas);
    const orden=productos.filter(p=>p.reseñas.length).sort((a,b)=>promedio(b)-promedio(a));
    const mejor=orden[0], peor=orden[orden.length-1];
    const nombres=p=>orden.filter(x=>promedio(x)===promedio(p)).map(x=>x.nombre).join(', ');
    const titulo=t=>{doc.moveDown().font('Helvetica-Bold').fontSize(15).fillColor('#302747').text(t);doc.moveDown(.4).font('Helvetica').fontSize(11).fillColor('#333333');};
    doc.font('Helvetica-Bold').fontSize(26).fillColor('#302747').text('SweetCharm');
    titulo('Reporte de administración');
    doc.text('Fecha: '+new Date().toLocaleString('es-MX',{timeZone:'America/Mexico_City'}));
    doc.text('Administrador: '+admin.nombre);
    titulo('Estadísticas generales');
    doc.text('Total de reseñas: '+opiniones.length);
    doc.text('Promedio general: '+(opiniones.length?(opiniones.reduce((s,r)=>s+r.estrellas,0)/opiniones.length).toFixed(1)+' / 5':'Sin reseñas'));
    doc.text('Mejor valorado: '+(mejor?nombres(mejor):'Sin reseñas'));
    titulo('Productos y calificaciones');
    for(const p of [...orden,...productos.filter(p=>!p.reseñas.length)]) doc.text(`${p.nombre} — ${p.reseñas.length} reseñas — ${p.reseñas.length?promedio(p).toFixed(1)+' / 5':'Sin reseñas'}`);
    titulo('Estrategias para mejorar las ventas');
    const sugerencias=[];
    if(!mejor) sugerencias.push('Aún no hay reseñas suficientes para generar recomendaciones.');
    else {
      sugerencias.push('Productos mejor valorados: '+nombres(mejor)+'. Considera destacarlos en el menú.');
      if(promedio(peor)<promedio(mejor)) sugerencias.push('Revisar los comentarios de '+nombres(peor)+' para detectar oportunidades de mejora.');
      if(opiniones.length<20) sugerencias.push('La muestra es pequeña; recopila más opiniones antes de tomar decisiones comerciales.');
      const sin=productos.filter(p=>!p.reseñas.length); if(sin.length)sugerencias.push('Solicitar opiniones sobre: '+sin.map(p=>p.nombre).join(', ')+'.');
    }
    for(const s of sugerencias)doc.text('• '+s).moveDown(.4);
    doc.end();
  });
}
module.exports={generar};
