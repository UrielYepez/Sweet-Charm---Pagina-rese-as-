const { db } = require('../services/mongo');
const IMAGENES = {
    'Cafe americano': 'https://images.unsplash.com/photo-1497515114629-f71d768fd07c?w=900&auto=format&fit=crop',
    'Cafe capuchino': 'https://images.unsplash.com/photo-1534778101976-62847782c213?w=900&auto=format&fit=crop',
    'Latte': 'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=900&auto=format&fit=crop',
    'Chocolate caliente': 'https://images.unsplash.com/photo-1517578239113-b03992dcdd25?w=900&auto=format&fit=crop',
    'Te helado': 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=900&auto=format&fit=crop',
    'Frappe': 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=900&auto=format&fit=crop',
    'Sandwich': 'https://images.unsplash.com/photo-1553909489-cd47e0907980?w=900&auto=format&fit=crop',
    'Croissant': 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=900&auto=format&fit=crop',
    'Pastel de chocolate': 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?w=900&auto=format&fit=crop',
    'Galletas': 'https://images.unsplash.com/photo-1499636136210-6f4ee915583e?w=900&auto=format&fit=crop'
};
const DESCRIPCIONES = {
    "Cafe americano": "Café espresso preparado con agua caliente.",
    "Cafe capuchino": "Café espresso con leche vaporizada y espuma de leche.",
    "Latte": "Café espresso con leche caliente y una ligera capa de espuma.",
    "Chocolate caliente": "Bebida caliente preparada con leche y chocolate.",
    "Te helado": "Infusión de té servida con hielo y limón.",
    "Frappe": "Bebida fría preparada con café, leche y hielo triturado.",
    "Sandwich": "Pan relleno de jamón, queso, lechuga y tomate.",
    "Croissant": "Pan de hojaldre elaborado con mantequilla.",
    "Pastel de chocolate": "Bizcocho de chocolate con relleno y cobertura de chocolate.",
    "Galletas": "Galletas horneadas con chispas de chocolate."
};
async function inicializar() {
 const c=db().collection('productos'); await c.createIndex({nombre:1},{unique:true}); await c.createIndex({id:1},{unique:true});
 await c.bulkWrite(Object.entries(IMAGENES).map(([nombre,img],i)=>({updateOne:{filter:{nombre},update:{$setOnInsert:{id:i+1,nombre,img,desc:DESCRIPCIONES[nombre]}},upsert:true}})));
 // Actualiza únicamente las descripciones genéricas o vacías de productos originales.
 await c.bulkWrite(Object.entries(DESCRIPCIONES).map(([nombre,desc])=>({updateOne:{filter:{nombre,$or:[{desc:'Descubre nuestro '+nombre.toLowerCase()+'.'},{desc:null},{desc:{$regex:'^\\s*$'}}]},update:{$set:{desc}}}})));
}
async function listar(){return db().collection('productos').find({}, {projection:{_id:0}}).sort({id:1}).toArray();}
module.exports={inicializar,listar};
