document.addEventListener('DOMContentLoaded', () => {
    const formLogin = document.getElementById('form-login');
    const formRegistro = document.getElementById('form-registro');
    const contenedorLogin = document.getElementById('contenedor-login');
    const contenedorRegistro = document.getElementById('contenedor-registro');
    const linkIrRegistro = document.getElementById('link-ir-registro');
    const linkIrLogin = document.getElementById('link-ir-login');

    if (!formLogin || !formRegistro) return;

    // Alternar entre Login y Registro
    linkIrRegistro.addEventListener('click', (e) => {
        e.preventDefault();
        contenedorLogin.classList.add('hidden');
        contenedorRegistro.classList.remove('hidden');
    });

    linkIrLogin.addEventListener('click', (e) => {
        e.preventDefault();
        contenedorRegistro.classList.add('hidden');
        contenedorLogin.classList.remove('hidden');
    });

    // Lógica del Login
    formLogin.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const username = document.getElementById('username').value;
        const password = document.getElementById('password').value;
        const btnSubmit = formLogin.querySelector('button[type="submit"]');
        const textoOriginal = btnSubmit.textContent;

        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Entrando...';

        try {
            const respuesta = await fetch('http://127.0.0.1:8000/usuarios/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (respuesta.ok) {
                const datos = await respuesta.json();
                localStorage.setItem('token', datos.access_token);
                localStorage.setItem('username', username);
                window.location.href = 'dashboard.html';
            } else {
                alert('Credenciales inválidas. Intenta de nuevo.');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error de conexión con el servidor');
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.textContent = textoOriginal;
        }
    });

    // Lógica del Registro
    formRegistro.addEventListener('submit', async (evento) => {
        evento.preventDefault();
        const username = document.getElementById('reg-username').value;
        const password = document.getElementById('reg-password').value;
        const btnSubmit = formRegistro.querySelector('button[type="submit"]');
        const textoOriginal = btnSubmit.textContent;

        btnSubmit.disabled = true;
        btnSubmit.textContent = 'Creando...';

        try {
            const respuesta = await fetch('http://127.0.0.1:8000/usuarios/registro', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ username, password })
            });

            if (respuesta.ok) {
                alert('¡Refugio creado con éxito! Ahora puedes entrar.');
                formRegistro.reset();
                contenedorRegistro.classList.add('hidden');
                contenedorLogin.classList.remove('hidden');
            } else {
                const error = await respuesta.json();
                alert(`Error: ${JSON.stringify(error.detail)}`);
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Error de conexión con el servidor');
        } finally {
            btnSubmit.disabled = false;
            btnSubmit.textContent = textoOriginal;
        }
    });
});