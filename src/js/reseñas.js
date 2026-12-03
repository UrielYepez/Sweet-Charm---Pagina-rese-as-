document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('reviewForm');
    const productSelect = document.getElementById('foodName');
    const message = document.getElementById('formMessage');
    const submitButton = document.getElementById('submitButton');

    async function loadProducts() {
        try {
            const response = await fetch('/api/productos');
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'No se pudieron cargar los productos.');

            productSelect.innerHTML = '<option value="">Selecciona un producto</option>';
            data.productos.forEach(product => {
                const option = document.createElement('option');
                option.value = product;
                option.textContent = product;
                productSelect.appendChild(option);
            });
        } catch (error) {
            productSelect.innerHTML = '<option value="">Error al cargar productos</option>';
            message.textContent = error.message;
            message.className = 'form-message error';
        }
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const selectedRating = document.querySelector('input[name="rating"]:checked');
        if (!selectedRating) {
            message.textContent = 'Selecciona una calificación.';
            message.className = 'form-message error';
            return;
        }

        const review = {
            nombre: document.getElementById('userName').value.trim(),
            producto: productSelect.value,
            estrellas: Number(selectedRating.value),
            comentario: document.getElementById('comment').value.trim(),
        };

        submitButton.disabled = true;
        submitButton.textContent = 'Guardando...';
        message.textContent = '';

        try {
            const response = await fetch('/api/reseñas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(review)
            });
            const data = await response.json();
            if (!response.ok) throw new Error(data.error || 'No se pudo guardar la reseña.');

            message.textContent = '¡Reseña guardada correctamente!';
            message.className = 'form-message success';
            form.reset();
        } catch (error) {
            message.textContent = error.message;
            message.className = 'form-message error';
        } finally {
            submitButton.disabled = false;
            submitButton.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Publicar Reseña';
        }
    });

    loadProducts();
});