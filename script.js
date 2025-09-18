// script.js
const API_BASE = 'https://pokeapi.co/api/v2/pokemon';

const limitInput = document.getElementById('limit');
const loadBtn = document.getElementById('loadBtn');
const searchInput = document.getElementById('search');
const status = document.getElementById('status');
const pokemonList = document.getElementById('pokemon-list');

let cachedPokemons = [];

// Placeholder SVG (data URL) para casos sin imagen
const placeholderSVG =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 120 120'>
     <rect width='100%' height='100%' fill='#f0f0f2'/>
     <text x='50%' y='50%' font-size='10' dominant-baseline='middle' text-anchor='middle' fill='#9b9b9b'>No image</text>
   </svg>`
  );

// Obtener la mejor imagen disponible del objeto Pokémon
function getImage(poke) {
  return (
    poke.sprites?.other?.['official-artwork']?.front_default ||
    poke.sprites?.front_default ||
    poke.sprites?.other?.dream_world?.front_default ||
    ''
  );
}

// Renderiza un array de Pokémon en el DOM
function renderPokemons(pokemons) {
  pokemonList.innerHTML = '';
  if (!pokemons || pokemons.length === 0) {
    pokemonList.innerHTML = `<div class="empty">No hay resultados.</div>`;
    return;
  }

  const fragment = document.createDocumentFragment();

  pokemons.forEach((p) => {
    const card = document.createElement('div');
    card.className = 'card';
    const imgSrc = getImage(p) || placeholderSVG;
    const types = p.types.map((t) => t.type.name).join(', ');
    card.innerHTML = `
      <img src="${imgSrc}" alt="${p.name}">
      <h2>${p.name}</h2>
      <p>#${p.id} — ${types}</p>
    `;
    fragment.appendChild(card);
  });

  pokemonList.appendChild(fragment);
}

// Obtiene la lista de n Pokémon y sus detalles (concurrencia)
async function fetchPokemons(limit = 5) {
  status.textContent = 'Cargando Pokémon...';
  pokemonList.innerHTML = '';

  try {
    const res = await fetch(`${API_BASE}?limit=${limit}`);
    if (!res.ok) throw new Error(`Error al obtener la lista (${res.status})`);
    const list = await res.json();

    // Llamadas concurrentes para los detalles
    const detailPromises = list.results.map((r) =>
      fetch(r.url).then((d) => {
        if (!d.ok) throw new Error(`Error detalle (${d.status})`);
        return d.json();
      })
    );

    const pokes = await Promise.all(detailPromises);
    cachedPokemons = pokes;
    renderPokemons(pokes);
    status.textContent = `Mostrando ${pokes.length} Pokémon(s).`;
  } catch (err) {
    console.error(err);
    status.textContent = 'Ocurrió un error al cargar los datos. Revisa la consola.';
    pokemonList.innerHTML = `<div class="empty">Error al cargar Pokémon.</div>`;
  }
}

// Filtrado local (por nombre)
function filterByName(q) {
  if (!q) {
    renderPokemons(cachedPokemons);
    status.textContent = `Mostrando ${cachedPokemons.length} Pokémon(s).`;
    return;
  }
  const filtered = cachedPokemons.filter((p) => p.name.includes(q.toLowerCase()));
  renderPokemons(filtered);
  status.textContent = `Resultados: ${filtered.length}`;
}

// Eventos
loadBtn.addEventListener('click', () => {
  const limit = Math.max(1, Math.min(30, parseInt(limitInput.value, 10) || 5));
  fetchPokemons(limit);
});

searchInput.addEventListener('input', (e) => {
  const q = e.target.value.trim();
  filterByName(q);
});

// Carga inicial
document.addEventListener('DOMContentLoaded', () => {
  const initial = Math.max(1, Math.min(30, parseInt(limitInput.value, 10) || 5));
  fetchPokemons(initial);
});
