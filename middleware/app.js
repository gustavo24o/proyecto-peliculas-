let currentToken = '';
let currentUser = null;
let currentMovieId = null; 
let allMovies = []; 
let editingMovieId = null; 

async function register() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    const res = await fetch('/api/users/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    if (res.ok) {
        alert('¡Usuario registrado! Ahora inicia sesión.');
        document.getElementById('password').value = ''; 
    } else {
        document.getElementById('auth-error').innerText = 'Error al registrar. Intenta otro nombre.';
    }
}

async function login() {
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
    });

    const data = await res.json();
    if (res.ok) {
        currentToken = data.token;
        currentUser = data.user;
        
        document.getElementById('auth-section').style.display = 'none';
        document.getElementById('app-section').style.display = 'block';
        document.getElementById('user-info').style.display = 'block';
        document.getElementById('username-display').innerText = `Hola, ${currentUser.username} (${currentUser.role})`;
        
        loadMovies();
    } else {
        document.getElementById('auth-error').innerText = data.msg || 'Credenciales inválidas';
    }
}

function logout() {
    currentToken = '';
    currentUser = null;
    document.getElementById('auth-section').style.display = 'block';
    document.getElementById('app-section').style.display = 'none';
    document.getElementById('user-info').style.display = 'none';
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('auth-error').innerText = '';
}

// ==========================================
// 2. CATÁLOGO, BUSCADOR Y CRUD
// ==========================================
async function loadMovies() {
    const res = await fetch('/api/movies');
    allMovies = await res.json(); // Guardamos las películas
    renderMovies(allMovies); // Las mostramos
}

function filterMovies() {
    const texto = document.getElementById('search-input').value.toLowerCase();
    
    const filtradas = allMovies.filter(m => 
        m.name.toLowerCase().includes(texto) || 
        m.director.toLowerCase().includes(texto) ||
        m.actors.some(actor => actor.toLowerCase().includes(texto))
    );
    
    renderMovies(filtradas);
}

function renderMovies(movies) {
    const container = document.getElementById('movies-container');
    container.innerHTML = '';

    if (movies.length === 0) {
        container.innerHTML = '<p style="text-align:center; width:100%; color: #aaa;">No se encontraron películas.</p>';
        return;
    }

    movies.forEach(movie => {
        const canEdit = currentUser.role === 'Admin' || movie.owner === currentUser.id;
        const imgUrl = movie.image || 'https://via.placeholder.com/250x350/1a1a1a/ff9800?text=Sin+Portada';

        container.innerHTML += `
            <div class="movie-card" onclick="openModal('${movie._id}')">
                <img src="${imgUrl}" class="movie-img" alt="Portada">
                <div class="movie-info">
                    <h4>${movie.name} (${movie.year})</h4>
                    <p><strong>Director:</strong> ${movie.director}</p>
                    ${canEdit ? `
                    <div class="action-buttons">
                        <button class="btn-secondary" style="padding: 5px 10px; font-size: 12px; margin-right: 5px;" onclick="event.stopPropagation(); editMovie('${movie._id}')">Editar</button>
                        <button class="btn-delete" onclick="event.stopPropagation(); deleteMovie('${movie._id}')">Borrar</button>
                    </div>` : ''}
                </div>
            </div>
        `;
    });
}

// Carga los datos al formulario para modificar
function editMovie(id) {
    const movie = allMovies.find(m => m._id === id);
    if(!movie) return;

    document.getElementById('m-name').value = movie.name;
    document.getElementById('m-year').value = movie.year;
    document.getElementById('m-director').value = movie.director;
    document.getElementById('m-actors').value = movie.actors.join(', ');
    document.getElementById('m-image').value = movie.image || '';
    document.getElementById('m-review').value = movie.review || '';

    editingMovieId = id; 
    
    // Cambiar la interfaz para modo edición
    document.querySelector('.add-movie-box h3').innerText = 'Modificar Película';
    document.querySelector('.add-movie-box button').innerText = 'Actualizar Película';
    window.scrollTo(0, 0); // Sube al inicio
}

// Sirve para Guardar nuevas O Actualizar existentes
async function addMovie() {
    const movieData = {
        name: document.getElementById('m-name').value,
        year: document.getElementById('m-year').value,
        director: document.getElementById('m-director').value,
        actors: document.getElementById('m-actors').value.split(',').map(a => a.trim()),
        image: document.getElementById('m-image').value,
        review: document.getElementById('m-review').value
    };

    let url = '/api/movies';
    let method = 'POST';

    if(editingMovieId) {
        url = `/api/movies/${editingMovieId}`;
        method = 'PUT';
    }

    const res = await fetch(url, {
        method: method,
        headers: { 
            'Content-Type': 'application/json',
            'x-auth-token': currentToken 
        },
        body: JSON.stringify(movieData)
    });

    if (res.ok) {
        alert(editingMovieId ? '¡Película actualizada con éxito!' : '¡Película agregada al catálogo!');
        
        // Limpiar el formulario
        document.getElementById('m-name').value = '';
        document.getElementById('m-year').value = '';
        document.getElementById('m-director').value = '';
        document.getElementById('m-actors').value = '';
        document.getElementById('m-image').value = '';
        document.getElementById('m-review').value = ''; 
        
        // Regresar el formulario a modo "Agregar"
        editingMovieId = null;
        document.querySelector('.add-movie-box h3').innerText = 'Agregar Nueva Película';
        document.querySelector('.add-movie-box button').innerText = 'Guardar Película';
        
        loadMovies(); 
    } else {
        alert('Error al guardar. Revisa los datos.');
    }
}

async function deleteMovie(id) {
    if(!confirm('¿Seguro que deseas borrar esta película por completo?')) return;
    const res = await fetch(`/api/movies/${id}`, {
        method: 'DELETE',
        headers: { 'x-auth-token': currentToken }
    });
    if (res.ok) loadMovies();
}

// ==========================================
// 3. PANTALLA COMPLETA Y RESEÑAS
// ==========================================
async function openModal(id) {
    currentMovieId = id;
    
    const movie = allMovies.find(m => m._id === id);
    if(!movie) return;
    
    const imgUrl = movie.image || 'https://via.placeholder.com/250x350/1a1a1a/ff9800?text=Sin+Portada';
    
    document.getElementById('modal-body').innerHTML = `
        <div class="modal-details">
            <img src="${imgUrl}" alt="Portada">
            <div>
                <h2>${movie.name} (${movie.year})</h2>
                <p><strong>Director:</strong> ${movie.director}</p>
                <p><strong>Actores:</strong> ${movie.actors.join(', ')}</p>
                <br>
                <p><strong>Sinopsis:</strong><br> ${movie.review || 'Sin descripción disponible.'}</p>
            </div>
        </div>
    `;

    document.body.style.overflow = 'hidden'; // Bloquea el scroll de fondo
    
    renderReviews(movie.comments);
    document.getElementById('movie-modal').style.display = 'block';
}

function renderReviews(comments) {
    const container = document.getElementById('reviews-list');
    container.innerHTML = '';
    
    if(!comments || comments.length === 0) {
        container.innerHTML = '<p style="color: #aaa;">Sé el primero en dejar una reseña en esta película.</p>';
        return;
    }

    comments.forEach(c => {
        const canDelete = currentUser.role === 'Admin' || currentUser.id === c.userId;
        
        container.innerHTML += `
            <div class="review-item">
                <div class="review-header">
                    <strong>${c.username}</strong>
                    ${canDelete ? `<button class="btn-delete-review" onclick="deleteReview('${c._id}')">[X] Borrar</button>` : ''}
                </div>
                <p>${c.text}</p>
            </div>
        `;
    });
}

function closeModal() {
    document.getElementById('movie-modal').style.display = 'none';
    document.body.style.overflow = 'auto'; // Devuelve el scroll
}

async function submitReview() {
    const text = document.getElementById('new-review').value;
    if(!text) return; 

    const res = await fetch(`/api/movies/${currentMovieId}/comments`, {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json', 
            'x-auth-token': currentToken 
        },
        body: JSON.stringify({ text })
    });

    if(res.ok) {
        document.getElementById('new-review').value = '';
        
        // Recargar datos para mostrar el comentario nuevo al instante
        const updatedRes = await fetch('/api/movies');
        allMovies = await updatedRes.json();
        
        openModal(currentMovieId); 
    } else {
        alert("🚨 Hubo un error al guardar tu reseña.");
    }
}

async function deleteReview(commentId) {
    if(!confirm('¿Borrar esta reseña?')) return;
    const res = await fetch(`/api/movies/${currentMovieId}/comments/${commentId}`, {
        method: 'DELETE',
        headers: { 'x-auth-token': currentToken }
    });
    if(res.ok) {
        const updatedRes = await fetch('/api/movies');
        allMovies = await updatedRes.json();
        openModal(currentMovieId);
    }
}