document.addEventListener('DOMContentLoaded', () => {
    const token = localStorage.getItem('token');
    if (!token) {
        window.location.href = 'index.html';
        return;
    }

    const username = localStorage.getItem('username');
    if (username) {
        document.getElementById('usuario-actual').textContent = username;
    }

    const formEntrada = document.getElementById('form-entrada');
    const timeline = document.getElementById('timeline');
    const contenedorEstados = document.getElementById('contenedor-estados');

    // Función para hacer fetch con el token y manejar el 401
    async function fetchConToken(url, opciones = {}) {
        const headers = {
            ...opciones.headers,
            'Authorization': `Bearer ${token}`
        };
        const respuesta = await fetch(url, { ...opciones, headers });
        
        if (respuesta.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('username');
            window.location.href = 'index.html';
            throw new Error('Sesión expirada');
        }
        return respuesta;
    }

    // Función para validar colores hexadecimales
    function esColorHexValido(color) {
        return /^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/.test(color);
    }

    // 1. Cargar los estados disponibles
    async function cargarEstados() {
        try {
            const respuesta = await fetchConToken('http://127.0.0.1:8002/estados');
            const estados = await respuesta.json();
            
            contenedorEstados.innerHTML = '';
            
            estados.forEach(estado => {
                const label = document.createElement('label');
                label.className = 'cursor-pointer';
                
                const checkbox = document.createElement('input');
                checkbox.type = 'checkbox';
                checkbox.value = estado.id;
                checkbox.className = 'peer sr-only';

                const span = document.createElement('span');
                span.className = 'inline-block px-3 py-1 rounded-full text-sm font-medium border border-stone-300 text-stone-500 peer-checked:text-white peer-checked:border-transparent transition-all';
                
                // Validar el color antes de asignarlo
                if (esColorHexValido(estado.color)) {
                    span.style.setProperty('--estado-color', estado.color);
                } else {
                    span.style.setProperty('--estado-color', '#9c89b8'); // Color por defecto si es inválido
                }
                
                span.textContent = estado.nombre;

                checkbox.addEventListener('change', (e) => {
                    if (e.target.checked) {
                        if (esColorHexValido(estado.color)) {
                            span.style.backgroundColor = estado.color;
                        } else {
                            span.style.backgroundColor = '#9c89b8';
                        }
                        span.classList.add('text-white');
                    } else {
                        span.style.backgroundColor = 'transparent';
                        span.classList.remove('text-white');
                    }
                });

                label.appendChild(checkbox);
                label.appendChild(span);
                contenedorEstados.appendChild(label);
            });
        } catch (error) {
            console.error('Error al cargar estados:', error);
        }
    }

    // 2. Cargar las entradas en la línea de tiempo (SEGURO CONTRA XSS)
    async function cargarEntradas() {
        try {
            const respuesta = await fetchConToken('http://127.0.0.1:8002/entradas');
            const entradas = await respuesta.json();
            
            timeline.innerHTML = '';
            
            if (entradas.length === 0) {
                const p = document.createElement('p');
                p.className = 'text-center text-stone-400 italic py-10';
                p.textContent = 'Aún no hay recuerdos escritos...';
                timeline.appendChild(p);
                return;
            }

            entradas.forEach(entrada => {
                const div = document.createElement('div');
                div.className = 'bg-white p-6 rounded-xl shadow-sm border border-stone-200 relative';
                
                const fecha = new Date(entrada.fecha);
                const fechaStr = fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

                // Cabecera (Título y Fecha)
                const headerDiv = document.createElement('div');
                headerDiv.className = 'flex justify-between items-start mb-2';

                const h3 = document.createElement('h3');
                h3.className = 'text-xl font-serif font-bold text-diary-ink';
                h3.textContent = entrada.titulo; // SEGURO

                const spanFecha = document.createElement('span');
                spanFecha.className = 'text-xs text-stone-400 font-medium whitespace-nowrap ml-4';
                spanFecha.textContent = fechaStr;

                headerDiv.appendChild(h3);
                headerDiv.appendChild(spanFecha);

                // Contenido
                const p = document.createElement('p');
                p.className = 'text-stone-600 leading-relaxed whitespace-pre-wrap';
                p.textContent = entrada.contenido; // SEGURO

                // Estados
                const estadosDiv = document.createElement('div');
                estadosDiv.className = 'mt-3 flex flex-wrap';
                
                if (entrada.estados && entrada.estados.length > 0) {
                    entrada.estados.forEach(est => {
                        const spanEst = document.createElement('span');
                        spanEst.className = 'inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold text-white mr-2 mt-2';
                        if (esColorHexValido(est.color)) {
                            spanEst.style.backgroundColor = est.color;
                        } else {
                            spanEst.style.backgroundColor = '#9c89b8';
                        }
                        spanEst.textContent = est.nombre; // SEGURO
                        estadosDiv.appendChild(spanEst);
                    });
                }

                // Ensamblar todo
                div.appendChild(headerDiv);
                div.appendChild(p);
                div.appendChild(estadosDiv);
                timeline.appendChild(div);
            });

        } catch (error) {
            console.error('Error al cargar entradas:', error);
        }
    }

    // 3. Enviar una nueva entrada
    formEntrada.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        
        const titulo = document.getElementById('titulo').value;
        const contenido = document.getElementById('contenido').value;
        
        const checkboxesMarcados = contenedorEstados.querySelectorAll('input[type="checkbox"]:checked');
        const estados_ids = Array.from(checkboxesMarcados).map(cb => parseInt(cb.value));

        const btnSubmit = formEntrada.querySelector('button[type="submit"]');
        const textoOriginal = btnSubmit.textContent;
        
        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Guardando...';

        try {
            const respuesta = await fetchConToken('http://127.0.0.1:8002/entradas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ titulo, contenido, estados_ids })
            });

            if (respuesta.ok) {
                formEntrada.reset();
                contenedorEstados.querySelectorAll('input[type="checkbox"]').forEach(cb => {
                    cb.checked = false;
                    cb.dispatchEvent(new Event('change'));
                });
                cargarEntradas();
            } else {
                alert('Error al guardar la entrada');
            }
        } catch (error) {
            console.error('Error:', error);
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.textContent = textoOriginal;
        }
    });

    // Botón de Logout
    document.getElementById('boton-logout').addEventListener('click', () => {
        localStorage.removeItem('token');
        localStorage.removeItem('username');
        window.location.href = 'index.html';
    });
    


    // Lógica para crear un nuevo estado
    const btnNuevoEstado = document.getElementById('btn-nuevo-estado');
    const modalEstado = document.getElementById('modal-estado');
    const btnCancelarEstado = document.getElementById('btn-cancelar-estado');
    const formEstado = document.getElementById('form-estado');

    if (btnNuevoEstado) {
        btnNuevoEstado.addEventListener('click', () => {
            modalEstado.classList.remove('hidden');
        });

        btnCancelarEstado.addEventListener('click', () => {
            modalEstado.classList.add('hidden');
            formEstado.reset();
        });

        formEstado.addEventListener('submit', async (evento) => {
            evento.preventDefault();
            const nombre = document.getElementById('nombre-estado').value;
            const color = document.getElementById('color-estado').value;

            try {
                const respuesta = await fetchConToken('http://127.0.0.1:8002/estados', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nombre, color })
                });

                if (respuesta.ok) {
                    modalEstado.classList.add('hidden');
                    formEstado.reset();
                    cargarEstados(); // Recargamos los estados para que aparezcan los nuevos
                } else {
                    alert('Error al crear el estado');
                }
            } catch (error) {
                console.error('Error:', error);
            }
        });
    }
    // Inicializar
    cargarEstados();
    cargarEntradas();
});