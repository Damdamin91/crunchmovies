
/* =========================================
   CRUNCHMOVIES - HOME.JS
   Full Movie Player Edition
   ========================================= */

// TMDB CONFIGURATION
const API_KEY = 'a31475ce1cd89df4b31e13e7af97f9c5';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_URL = 'https://image.tmdb.org/t/p/original';

let currentItem = null;
let searchTimeout = null;


// =========================================
// AUTHORIZED FULL MOVIE SOURCES
// =========================================

// Add your authorized full movie embed URLs here.
// The key must be the TMDB ID.
//
// Example:
// "12345": "https://your-authorized-provider.com/embed/abc123"

const AUTHORIZED_VIDEO_SOURCES = {
};


// =========================================
// FETCH TRENDING CONTENT
// =========================================

async function fetchTrending(type) {
  try {
    const response = await fetch(
      `${BASE_URL}/trending/${type}/week?api_key=${API_KEY}`
    );

    if (!response.ok) {
      throw new Error('Unable to fetch trending content');
    }

    const data = await response.json();

    return data.results || [];

  } catch (error) {
    console.error('Trending error:', error);
    return [];
  }
}


// =========================================
// FETCH TRENDING ANIME
// =========================================

async function fetchTrendingAnime() {

  let allResults = [];

  for (let page = 1; page <= 3; page++) {

    try {

      const response = await fetch(
        `${BASE_URL}/trending/tv/week?api_key=${API_KEY}&page=${page}`
      );

      if (!response.ok) continue;

      const data = await response.json();

      const filtered = (data.results || []).filter(item =>
        item.original_language === 'ja' &&
        item.genre_ids.includes(16)
      );

      allResults = allResults.concat(filtered);

    } catch (error) {
      console.error('Anime fetch error:', error);
    }

  }

  return allResults;
}


// =========================================
// DISPLAY MAIN BANNER
// =========================================

function displayBanner(item) {

  if (!item) return;

  const banner = document.getElementById('banner');
  const title = document.getElementById('banner-title');

  if (!banner || !title) return;

  if (item.backdrop_path) {

    banner.style.backgroundImage =
      `url("${IMG_URL}${item.backdrop_path}")`;

  }

  title.textContent = item.title || item.name || 'Trending';

}


// =========================================
// DISPLAY MOVIE / TV / ANIME LIST
// =========================================

function displayList(items, containerId) {

  const container = document.getElementById(containerId);

  if (!container) return;

  container.innerHTML = '';

  items.forEach(item => {

    if (!item.poster_path) return;

    const img = document.createElement('img');

    img.src = `${IMG_URL}${item.poster_path}`;
    img.alt = item.title || item.name || 'Poster';

    img.loading = 'lazy';

    img.onclick = () => showDetails(item);

    container.appendChild(img);

  });

}


// =========================================
// SHOW MOVIE DETAILS
// =========================================

function showDetails(item) {

  currentItem = item;

  const title = document.getElementById('modal-title');
  const description = document.getElementById('modal-description');
  const image = document.getElementById('modal-image');
  const rating = document.getElementById('modal-rating');
  const modal = document.getElementById('modal');

  title.textContent = item.title || item.name || 'Untitled';

  description.textContent =
    item.overview || 'No description available.';

  image.src = item.poster_path
    ? `${IMG_URL}${item.poster_path}`
    : '';

  image.alt = item.title || item.name || '';

  const stars = Math.round((item.vote_average || 0) / 2);

  rating.textContent = '★'.repeat(stars) +
    '☆'.repeat(5 - stars);

  modal.style.display = 'flex';

  changeServer();

}


// =========================================
// FULL MOVIE PLAYER
// =========================================

function changeServer() {

  if (!currentItem) return;

  const player = document.getElementById('modal-video');

  if (!player) return;

  // Stop any previous playback
  player.removeAttribute('src');
  player.removeAttribute('srcdoc');

  const movieID = String(currentItem.id);

  const videoURL = AUTHORIZED_VIDEO_SOURCES[movieID];

  if (!videoURL) {

    player.srcdoc = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
      </head>

      <body style="
        margin:0;
        background:#111;
        color:white;
        font-family:Arial,sans-serif;
        display:flex;
        justify-content:center;
        align-items:center;
        height:100vh;
        text-align:center;
      ">

        <div style="padding:20px;">

          <h2>Full Movie Unavailable</h2>

          <p>
            No authorized full-movie source
            is currently configured for this title.
          </p>

        </div>

      </body>
      </html>
    `;

    return;

  }

  // Only permit HTTPS video URLs
  try {

    const parsedURL = new URL(videoURL);

    if (parsedURL.protocol !== 'https:') {
      throw new Error('HTTPS is required');
    }

  } catch (error) {

    console.error('Invalid video URL:', error);

    player.srcdoc = `
      <body style="
        background:#111;
        color:white;
        font-family:Arial;
        text-align:center;
        padding:30px;">
        <h3>Invalid Video Source</h3>
      </body>
    `;

    return;

  }

  player.srcdoc = '';
  player.src = videoURL;

}


// =========================================
// CLOSE MOVIE MODAL
// =========================================

function closeModal() {

  const modal = document.getElementById('modal');
  const player = document.getElementById('modal-video');

  modal.style.display = 'none';

  if (player) {

    player.removeAttribute('src');
    player.removeAttribute('srcdoc');

  }

  currentItem = null;

}


// =========================================
// SEARCH MODAL
// =========================================

function openSearchModal() {

  const modal = document.getElementById('search-modal');

  modal.style.display = 'flex';

  document.getElementById('search-input').focus();

}


function closeSearchModal() {

  document.getElementById('search-modal').style.display = 'none';

  document.getElementById('search-results').innerHTML = '';

}


// =========================================
// SEARCH MOVIES / TV SHOWS / ANIME
// =========================================

async function searchTMDB() {

  const query = document.getElementById('search-input').value.trim();

  const container = document.getElementById('search-results');

  clearTimeout(searchTimeout);

  if (!query) {

    container.innerHTML = '';

    return;

  }

  searchTimeout = setTimeout(async () => {

    try {

      container.innerHTML = '<p>Searching...</p>';

      const response = await fetch(
        `${BASE_URL}/search/multi?api_key=${API_KEY}&query=${encodeURIComponent(query)}`
      );

      if (!response.ok) {
        throw new Error('Search failed');
      }

      const data = await response.json();

      container.innerHTML = '';

      (data.results || []).forEach(item => {

        if (
          !item.poster_path ||
          !['movie', 'tv'].includes(item.media_type)
        ) return;

        const img = document.createElement('img');

        img.src = `${IMG_URL}${item.poster_path}`;

        img.alt = item.title || item.name || 'Poster';

        img.loading = 'lazy';

        img.onclick = () => {

          closeSearchModal();

          showDetails(item);

        };

        container.appendChild(img);

      });

      if (!container.children.length) {

        container.textContent = 'No results found.';

      }

    } catch (error) {

      console.error('Search error:', error);

      container.textContent = 'Unable to search right now.';

    }

  }, 350);

}


// =========================================
// INITIALIZE WEBSITE
// =========================================

async function init() {

  try {

    const [movies, tvShows, anime] = await Promise.all([

      fetchTrending('movie'),

      fetchTrending('tv'),

      fetchTrendingAnime()

    ]);

    if (movies.length > 0) {

      const randomMovie =
        movies[Math.floor(Math.random() * movies.length)];

      displayBanner(randomMovie);

    }

    displayList(movies, 'movies-list');

    displayList(tvShows, 'tvshows-list');

    displayList(anime, 'anime-list');

  } catch (error) {

    console.error('Website initialization error:', error);

  }

}


// =========================================
// START WEBSITE
// =========================================

document.addEventListener('DOMContentLoaded', init);
