const {MongoClient}=require('mongodb');
let client, database;
async function conectar(){client=new MongoClient(process.env.MONGODB_URI,{serverSelectionTimeoutMS:10000}); await client.connect(); database=client.db(process.env.MONGODB_DB || 'sweetcharm'); await database.command({ping:1}); return client;}
function db(){if(!database)throw new Error('MongoDB no conectado');return database;}
module.exports={conectar,db};
