let productos = [];
let seleccionado = null;
let cargando = false;
let intervalo;
let registro = false;
let eliminando = false;
const $ = id => document.getElementById(id);
const promedio = p => p.reseñas.length ? p.reseñas.reduce((s,r)=>s+r.estrellas,0)/p.reseñas.length : 0;

function mostrarPanel(admin){panelActivo=true;canal?.postMessage("login");$('adminNombre').textContent=admin.nombre;$('loginScreen').style.display='none';$('adminContent').style.display='block';actualizarPanel();clearInterval(intervalo);intervalo=setInterval(actualizarPanel,15000);}
function mensaje(texto){$('loginError').textContent=texto;$('loginError').style.display='block';}
function passwordSegura(p){return p.length>=8 && p.length<=128 && /\p{Lu}/u.test(p) && /[\p{P}\p{S}]/u.test(p);}
const reglaPassword='La contraseña debe tener entre 8 y 128 caracteres, una mayúscula y un carácter especial.';
function modoRegistro(valor){registro=valor;$('reglasPass').hidden=!valor;for(const id of ['adminName','adminCode']){$(id).hidden=!valor;$(id).required=valor;}$('loginSubmit').textContent=valor?'Crear cuenta':'Ingresar';$('toggleRegistro').textContent=valor?'Volver a iniciar sesión':'Registrarse';$('loginIntro').textContent=valor?'Crea una cuenta con el código autorizado.':'Ingresa con tu correo electrónico.';$('adminPass').autocomplete=valor?'new-password':'current-password';$('loginError').style.display='none';}
$('toggleRegistro').onclick=()=>modoRegistro(!registro);
$('loginForm').onsubmit=async e=>{e.preventDefault();if(registro&&!passwordSegura($('adminPass').value)){mensaje(reglaPassword);return;}$('loginSubmit').disabled=true;try{const r=await fetch('/api/admin/'+(registro?'registro':'login'),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({correo:$('adminEmail').value,password:$('adminPass').value,nombre:$('adminName').value,codigo:$('adminCode').value})});const d=await r.json();if(!r.ok)throw new Error(d.error);$('adminPass').value='';$('adminCode').value='';if(registro){modoRegistro(false);mensaje('Cuenta creada. Inicia sesión.');}else mostrarPanel(d.admin);}catch(e){mensaje(e.message);}finally{$('loginSubmit').disabled=false;comprobarSesion();}};
async function cerrarSesionCompartida(){
  try{const r=await fetch('/api/admin/logout',{method:'POST'});if(!r.ok&&r.status!==401)throw new Error('No se pudo cerrar sesión.');canal?.postMessage('logout');location.reload();}
  catch(e){if(!$('sesionActiva').hidden){$('sesionError').textContent=e.message;$('sesionError').hidden=false;}else alert(e.message);}
}
$('cerrarSesion').onclick=cerrarSesionCompartida;
$('cerrarSesionOtra').onclick=cerrarSesionCompartida;
$('regresarInicio').onclick=()=>location.assign('/');
const resetToken=new URLSearchParams(location.hash.slice(1)).get('reset');
let panelActivo=false;
const canal=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('sc-admin'):null;
let comprobando=false;
async function comprobarSesion(){
  if(resetToken||comprobando)return;
  comprobando=true;
  try{
    const r=await fetch('/api/admin/sesion',{cache:'no-store'});
    if(!r.ok)throw new Error('No se pudo verificar la sesión.');
    const d=await r.json();
    if(panelActivo){if(!d.admin)location.reload();return;}
    $('loginControls').hidden=!!d.admin;
    $('sesionActiva').hidden=!d.admin;
    $('loginSubmit').disabled=!!d.admin;
    if(d.admin){$('adminPass').value='';$('adminCode').value='';}
    else if($('loginError').textContent.includes('sesión iniciada'))$('loginError').style.display='none';
  }catch(e){if(!panelActivo&&$('sesionActiva').hidden){$('loginControls').hidden=false;mensaje('No se pudo verificar la sesión.');}}
  finally{comprobando=false;}
}
if(canal)canal.onmessage=()=>comprobarSesion();
window.addEventListener('focus',comprobarSesion);setInterval(comprobarSesion,3000);comprobarSesion();
$('recuperarPass').onclick=async()=>{if(!$('adminEmail').reportValidity())return;$('recuperarPass').disabled=true;try{const r=await fetch('/api/admin/recuperar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({correo:$('adminEmail').value})});const d=await r.json();mensaje(d.mensaje||d.error);}catch(e){mensaje('Error de conexión.');}finally{$('recuperarPass').disabled=false;}};
if(resetToken){$('loginControls').hidden=false;history.replaceState(null,'',location.pathname);$('loginForm').hidden=true;$('toggleRegistro').hidden=true;$('recuperarPass').hidden=true;$('resetForm').hidden=false;$('loginIntro').textContent='Establece una nueva contraseña.';}
$('resetForm').onsubmit=async e=>{e.preventDefault();if(!passwordSegura($('nuevaPass').value)){mensaje(reglaPassword);return;}try{const r=await fetch('/api/admin/restablecer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({token:resetToken,password:$('nuevaPass').value})});const d=await r.json();if(!r.ok)throw new Error(d.error);alert(d.mensaje);location.replace('/admin.html');}catch(e){mensaje(e.message);}};

async function actualizarPanel() {
  if(cargando || eliminando) return;
  cargando=true;
  try {
    const respuesta=await fetch('/api/admin/catalogo',{cache:'no-store'});
    if(respuesta.status===401){location.reload();return;}
    if(!respuesta.ok) throw new Error('No se pudo consultar el catálogo.');
    const datos=await respuesta.json();
    if(!Array.isArray(datos.productos)) throw new Error('Respuesta inválida.');
    productos=datos.productos;
    renderizarTabla(); cargarDatosDashboard();
    if(seleccionado!==null) renderizarReseñasModal();
    $('estadoDatos').textContent='Última actualización: '+new Date().toLocaleTimeString('es-MX');
    
    // Actualizar bitácora junto con el panel
    cargarBitacora();

  } catch(error) {
    $('estadoDatos').textContent='Error de conexión. '+error.message+' Los datos anteriores, si existen, pueden estar desactualizados.';
    if(!productos.length) { for(const id of ['totalReseñas','promedioGeneral','masQuerido']) $(id).textContent='No disponible'; }
  } finally { cargando=false; }
}

function nodo(tag,texto,clase) { 
    const n=document.createElement(tag); 
    if(texto!==undefined)n.textContent=texto; 
    if(clase)n.className=clase; 
    return n; 
}

function renderizarTabla(){
  const tbody=$('productTableBody'); tbody.replaceChildren();
  for(const p of productos){
    const tr=nodo('tr');
    for(const valor of [p.nombre,p.reseñas.length?promedio(p).toFixed(1)+' / 5':'Sin reseñas',p.reseñas.length]) tr.append(nodo('td',valor));
    const td=nodo('td'), boton=nodo('button','Ver reseñas','btn-print'); 
    boton.onclick=()=>abrirModalReseñas(p.id); 
    td.append(boton); tr.append(td); tbody.append(tr);
  }
}

function abrirModalReseñas(id){ seleccionado=id; renderizarReseñasModal(); $('reviewModal').classList.add('active'); }
function cerrarModalReseñas(){ seleccionado=null; $('reviewModal').classList.remove('active'); }
$('reviewModal').addEventListener('click',e=>{if(e.target===$('reviewModal'))cerrarModalReseñas();});

function renderizarReseñasModal(){
  const p=productos.find(p=>p.id===seleccionado); if(!p){cerrarModalReseñas();return;}
  $('reviewModalTitle').textContent='Reseñas de '+p.nombre;
  const lista=$('reviewList'); lista.replaceChildren();
  if(!p.reseñas.length) lista.append(nodo('p','Este producto aún no tiene reseñas.'));
  for(const r of p.reseñas){
    const item=nodo('div',undefined,'review-item'); const detalle=nodo('div');
    detalle.append(nodo('strong',r.usuario),nodo('p','★'.repeat(r.estrellas)+'☆'.repeat(5-r.estrellas)+' ('+r.estrellas+'/5) · '+r.calificacion,'review-stars'),nodo('p',r.texto));
    const boton=nodo('button','Eliminar','btn-delete-review'); boton.type='button'; boton.disabled=eliminando; boton.onclick=()=>eliminarResena(r);
    item.append(detalle,boton); lista.append(item);
  }
}

function cargarDatosDashboard(){
  const reseñas=productos.flatMap(p=>p.reseñas);
  const orden=productos.filter(p=>p.reseñas.length).sort((a,b)=>promedio(b)-promedio(a));
  $('totalReseñas').textContent=reseñas.length;
  $('promedioGeneral').textContent=reseñas.length?(reseñas.reduce((s,r)=>s+r.estrellas,0)/reseñas.length).toFixed(1)+' / 5':'Sin reseñas';
  const mejor=orden[0], peor=orden[orden.length-1];
  $('masQuerido').textContent=mejor?orden.filter(p=>promedio(p)===promedio(mejor)).map(p=>p.nombre).join(', ')+' · ★ '+promedio(mejor).toFixed(1):'Sin reseñas';
  const graf=$('barChartContainer'); graf.replaceChildren();
  for(const p of [...orden,...productos.filter(p=>!p.reseñas.length)]){
    const fila=nodo('div',undefined,'bar-item'), pista=nodo('div',undefined,'bar-track'), barra=nodo('div',undefined,'bar-fill');
    barra.style.width=(promedio(p)*20)+'%'; pista.append(barra);
    fila.append(nodo('div',p.nombre,'bar-label'),pista,nodo('div',p.reseñas.length?'★ '+promedio(p).toFixed(1):'Sin reseñas','bar-value')); graf.append(fila);
  }
  const lista=$('recommendationsList'); lista.replaceChildren();
  const sugerencias=[];
  if(!mejor) sugerencias.push('Aún no hay reseñas suficientes para generar recomendaciones.');
  else {
    sugerencias.push('Productos mejor valorados: '+orden.filter(p=>promedio(p)===promedio(mejor)).map(p=>p.nombre).join(', ')+'. Considera destacarlos en el menú.');
    if(promedio(peor)<promedio(mejor)) sugerencias.push('Revisar los comentarios de '+orden.filter(p=>promedio(p)===promedio(peor)).map(p=>p.nombre).join(', ')+' para detectar oportunidades de mejora.');
    if(reseñas.length<20) sugerencias.push('La muestra es pequeña; recopila más opiniones antes de tomar decisiones comerciales.');
    const sin=productos.filter(p=>!p.reseñas.length); if(sin.length) sugerencias.push('Solicitar opiniones sobre: '+sin.map(p=>p.nombre).join(', ')+'.');
  }
  for(const s of sugerencias) lista.append(nodo('li',s));
}

window.addEventListener('focus',()=>{if($('adminContent').style.display==='block')actualizarPanel();});

async function eliminarResena(r) {
  if(eliminando || !confirm('¿Eliminar permanentemente la reseña de '+r.usuario+'?')) return;
  eliminando=true; renderizarReseñasModal();
  try {
    const respuesta=await fetch('/api/admin/reseñas/'+encodeURIComponent(r.id),{method:'DELETE'});
    const datos=await respuesta.json();
    if(!respuesta.ok) throw new Error(datos.error || 'No se pudo eliminar.');
  } catch(error) { alert(error.message); }
  finally { eliminando=false; while(cargando) await new Promise(resolve=>setTimeout(resolve,50)); await actualizarPanel(); if(seleccionado!==null) renderizarReseñasModal(); }
}

$('enviarReporte').onclick=async()=>{
  const boton=$('enviarReporte'); boton.disabled=true;
  $('estadoCorreo').textContent='Generando y enviando reporte…';
  try {const r=await fetch('/api/admin/reporte/correo',{method:'POST'});const d=await r.json();if(!r.ok)throw new Error(d.error);$('estadoCorreo').textContent=d.mensaje;}
  catch(e){$('estadoCorreo').textContent=e.message;}
  finally{boton.disabled=false;}
};


// ==========================================
// LÓGICA DE BITÁCORA Y AÑADIR PRODUCTO
// ==========================================

// Función para cargar los datos de la bitácora desde el backend
async function cargarBitacora() {
    const tbody = $('bitacoraTableBody');
    if (!tbody) return;
    function aviso(texto) {
        const tr = nodo('tr'), td = nodo('td', texto);
        td.colSpan = 4; td.style.textAlign = 'center'; td.style.padding = '1rem';
        tr.append(td); tbody.replaceChildren(tr);
    }
    try {
        const res = await fetch('/api/admin/bitacora', {cache:'no-store'});
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (!data.bitacora.length) return aviso('No hay registros de actividad aún.');
        tbody.replaceChildren();
        for (const reg of data.bitacora) {
            const tr = nodo('tr');
            const usuario = (reg.nombre || 'Sin nombre') + ' (' + (reg.rol || 'Administrador') + ')';
            for (const valor of [new Date(reg.fecha).toLocaleString('es-MX'), usuario, reg.correo || '—', reg.accion || 'Inicio de sesión']) {
                const td = nodo('td', valor);
                td.style.padding = '.8rem'; td.style.borderBottom = '1px solid #eee';
                tr.append(td);
            }
            tbody.append(tr);
        }
    } catch (error) { aviso('Error: ' + error.message); }
}

// Inicializar el formulario cuando el HTML esté listo
document.addEventListener('DOMContentLoaded', () => {
    const formAdd = document.getElementById('addProductForm');
    
    if (formAdd) {
        formAdd.addEventListener('submit', async (e) => {
            e.preventDefault();
            console.log("Click en guardar producto"); // Depuración

            const btn = e.target.querySelector('button[type="submit"]');
            const fileInput = document.getElementById('newProdImg');
            const file = fileInput.files[0];

            if (!file) {
                alert('Por favor, selecciona una imagen.');
                return;
            }

            btn.disabled = true;
            btn.textContent = 'Guardando...';

            try {
                const reader = new FileReader();
                
                reader.onload = async () => {
                    const base64Image = reader.result;
                    
                    const nuevoProducto = {
                        nombre: document.getElementById('newProdName').value,
                        precio: document.getElementById('newProdPrice').value,
                        descripcion: document.getElementById('newProdDesc').value,
                        imagen: base64Image
                    };

                    const res = await fetch('/api/admin/productos', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(nuevoProducto)
                    });
                    
                    const data = await res.json();
                    
                    if (!res.ok) {
                        throw new Error(data.error || 'Error del servidor');
                    }

                    alert('¡Producto agregado con éxito!');
                    e.target.reset();
                    actualizarPanel(); 
                };

                reader.onerror = () => {
                    throw new Error("Error al leer el archivo de imagen.");
                };

                reader.readAsDataURL(file); // Iniciar la lectura
                
            } catch (error) {
                alert('Error: ' + error.message);
                console.error(error);
            } finally {
                btn.disabled = false;
                btn.textContent = 'Guardar Producto';
            }
        });
    } else {
        console.error("No se encontró el formulario addProductForm en el HTML");
    }
});
for (const boton of document.querySelectorAll('.password-toggle')) {
    const campo = $(boton.dataset.password);
    function visibilidad(ver) {
        campo.type = ver ? 'text' : 'password';
        boton.setAttribute('aria-label', ver ? 'Ocultar contraseña' : 'Mostrar contraseña');
        boton.setAttribute('aria-pressed', String(ver));
        boton.querySelector('i').className = ver ? 'fas fa-eye-slash' : 'fas fa-eye';
    }
    boton.addEventListener('click', () => visibilidad(campo.type === 'password'));
    $('toggleRegistro').addEventListener('click', () => visibilidad(false));
    campo.form.addEventListener('submit', () => visibilidad(false));
}
