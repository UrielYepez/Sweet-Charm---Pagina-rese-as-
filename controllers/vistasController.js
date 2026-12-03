const path = require('path');
const vista = nombre => (_req,res) => res.sendFile(path.join(__dirname,'..','views',nombre));
module.exports = { inicio:vista('index.html'), reseñas:vista('reseñas.html'), admin:vista('admin.html') };
