document.addEventListener('DOMContentLoaded', () => {
  const topGrid = document.getElementById('topRatedGrid');
  const allGrid = document.getElementById('allProductsGrid');
  const modal = document.getElementById('reviewModal');
  const closeModal = document.getElementById('closeModal');
  let productos = [];
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const stars = n => Array.from({length: 5}, (_, i) => `<i class="${i < Math.round(n) ? 'fas' : 'far'} fa-star"></i>`).join('');

  function tarjeta(p) {
    const el = document.createElement('div');
    el.className = 'product-card';
    el.tabIndex = 0;
    el.setAttribute('role', 'button');
    el.setAttribute('aria-label', `Ver reseñas de ${p.nombre}`);
    el.innerHTML = `<img src="${escapeHTML(p.img)}" alt="${escapeHTML(p.nombre)}" loading="lazy"><h4>${escapeHTML(p.nombre)}</h4><p class="product-desc">${escapeHTML(p.desc)}</p><div class="rating-row"><div class="stars">${stars(p.promedio)}</div><span class="rating-text">${p.promedio.toFixed(1)}/5 (${p.reseñas.length} reseñas)</span></div><button class="btn-add" aria-label="Ver reseñas"><i class="fas fa-plus"></i></button>`;
    el.addEventListener('click', () => abrirModal(p.nombre));
    el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirModal(p.nombre); } });
    return el;
  }

  function render() {
    const ordenados = [...productos].sort((a,b) => b.promedio - a.promedio);
    topGrid.replaceChildren(...ordenados.slice(0,6).map(tarjeta));
    allGrid.replaceChildren(...ordenados.map(tarjeta));
    const secondTitle = document.querySelectorAll('.section-title')[1];
    if (secondTitle) secondTitle.style.display = ordenados.length ? '' : 'none';
  }

  async function cargar() {
    const response = await fetch('/api/catalogo', {cache:'no-store'});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudo cargar el catálogo.');
    productos = data.productos;
    render();
  }

  async function abrirModal(nombre) {
    try {
      // Volver a consultar Prolog al abrir: muestra incluso las reseñas recién publicadas.
      await cargar();
      const p = productos.find(x => x.nombre === nombre);
      if (!p) return;
      document.getElementById('modalImg').src = p.img;
      document.getElementById('modalImg').alt = p.nombre;
      document.getElementById('modalTitle').textContent = p.nombre;
      document.getElementById('modalRatingText').textContent = `${p.promedio.toFixed(1)}/5 (${p.reseñas.length} reseñas)`;
      document.getElementById('modalStars').innerHTML = stars(p.promedio);
      const container = document.getElementById('modalReviewsContainer');
      container.replaceChildren();
      if (!p.reseñas.length) {
        const empty = document.createElement('p');
        empty.textContent = 'Aún no hay reseñas de este producto.';
        empty.style.textAlign = 'center';
        container.append(empty);
      }
      p.reseñas.forEach(r => {
        const item = document.createElement('div');
        item.className = 'review-item';
        item.innerHTML = `<p>“${escapeHTML(r.texto)}”</p><div style="display:flex;justify-content:space-between;align-items:center;margin-top:.5rem;"><span>— ${escapeHTML(r.usuario)}</span><div class="stars" style="font-size:.8rem;">${stars(r.estrellas)}</div></div>`;
        container.append(item);
      });
      modal.classList.add('active');
    } catch (error) { alert(error.message); }
  }

  window.abrirModal = abrirModal;
  closeModal.addEventListener('click', () => modal.classList.remove('active'));
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('active'); });
  cargar().catch(error => { topGrid.textContent = `Error al cargar los productos: ${error.message}`; });

  async function cargarMapaSucursales() {
    const contenedorMapa = document.getElementById('mapa-sucursales');
    const contenedorBotones = document.getElementById('botones-sucursales');
    if (!contenedorMapa || !window.L) return;

    try {
      const respuesta = await fetch('/api/sucursales');
      const data = await respuesta.json();
      const lista = Object.values(data.sucursales || {});
      if (!lista.length) return;

      const mapa = L.map('mapa-sucursales').setView([lista[0].lat, lista[0].lng], 13);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
      }).addTo(mapa);

      lista.forEach((suc, index) => {
        const marcador = L.marker([suc.lat, suc.lng])
          .addTo(mapa)
          .bindPopup(`
            <strong>${suc.nombre}</strong><br>
            ${suc.direccion}<br>
            <span>${suc.horario}</span>
          `);

        if (contenedorBotones) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = index === 0 ? 'btn-sucursal activa' : 'btn-sucursal';
          btn.textContent = suc.nombre;
          btn.addEventListener('click', () => {
            contenedorBotones.querySelectorAll('.btn-sucursal').forEach(b => b.classList.remove('activa'));
            btn.classList.add('activa');
            mapa.setView([suc.lat, suc.lng], 15);
            marcador.openPopup();
          });
          contenedorBotones.appendChild(btn);
        }
      });
    } catch (error) {
      console.error('Error cargando sucursales:', error);
    }
  }

  cargarMapaSucursales();
});