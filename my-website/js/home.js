
/* =========================================
   CRUNCHMOVIES - HOME.JS
   Full Movie Player Edition
   ========================================= */

// =========================================
// TMDB CONFIGURATION
// =========================================

const API_KEY = 'a31475ce1cd89df4b31e13e7af97f9c5';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_URL = 'https://image.tmdb.org/t/p/original';

let currentItem = null;
let searchTimeout = null;
let currentHls = null;

// =========================================
// AUTHORIZED VIDEO SOURCES
// =========================================
// Use TMDB ID as the key.
// MP4 and HLS (.m3u8) are supported.
// Only use sources you own or are authorized to stream.

const AUTHORIZED_VIDEO_SOURCES = {
  // "12345": "https://your-domain.com/movie.mp4",
  // "67890": "https://your-domain.com/master.m3u8"
};

// =========================================
// VIDEO PLAYER
// =========================================

function getVideoElement() {
  return document.getElementById('modal-video');
}

function setVideoStatus(message) {
  const status = document.getElementById('video-status');

  if (status) {
    status.textContent = message;
  }
}

function stopCrunchMovie() {
  const video = getVideoElement();

  if (currentHls) {
    currentHls.destroy();
    currentHls = null;
  }

  if (video) {
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
}

function playCrunchMovie(videoUrl) {
  const video = getVideoElement();

  if (!video || !videoUrl) {
    setVideoStatus('Video source unavailable.');
    return;
  }

  stopCrunchMovie();

  let parsedURL;

  try {
    parsedURL = new URL(videoUrl);
  } catch (error) {
    console.error('Invalid video URL:', error);
    setVideoStatus('Invalid video URL.');
    return;
  }

  if (parsedURL.protocol !== 'https:') {
    setVideoStatus('Video sources must use HTTPS.');
    return;
  }

  const isHLS = /\.m3u8($|\?)/i.test(
    parsedURL.pathname + parsedURL.search
  );

  if (isHLS) {

    if (window.Hls && Hls.isSupported()) {

      currentHls = new Hls();

      currentHls.loadSource(videoUrl);
      currentHls.attachMedia(video);

      currentHls.on(Hls.Events.MANIFEST_PARSED, function () {
        setVideoStatus('Ready to play.');
      });

      currentHls.on(Hls.Events.ERROR, function (event, data) {
        if (data.fatal) {
          console.error('HLS error:', data);

          setVideoStatus('Unable to load video stream.');

          if (currentHls) {
            currentHls.destroy();
            currentHls = null;
          }
        }
      });

    } else if (
      video.canPlayType('application/vnd.apple.mpegurl')
    ) {

      video.src = videoUrl;
      video.load();

      setVideoStatus('Ready to play.');

    } else {

      setVideoStatus('HLS is not supported by this browser.');

    }

  } else {

    video.src = videoUrl;
    video.load();

    setVideoStatus('Ready to play.');

  }
}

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
  const allResults = [];

  for (let page = 1; page <= 3; page++) {

    try {
      const response = await fetch(
        `${BASE_URL}/trending/tv/week?api_key=${API_KEY}&page=${page}`
      );

      if (!response.ok) continue;

      const data = await response.json();

      const filtered = (data.results || []).filter(item =>
        item.original_language === 'ja' &&
        Array.isArray(item.genre_ids) &&
        item.genre_ids.includes(16)
      );

      allResults.push(...filtered);

    } catch (error) {
      console.error('Anime fetch error:', error);
    }
  }

  return [...new Map(
    allResults.map(item => [item.id, item])
  ).values()];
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

  title.textContent =
    item.title || item.name || 'Trending';
}

// =========================================
// DISPLAY MOVIE / TV / ANIME LIST
// =========================================

function displayList(items, containerId) {
  const container = document.getElementById(containerId);

  if (!container) {
    console.warn(`Container #${containerId} not found.`);
    return;
  }

  container.innerHTML = '';

  items.forEach(item => {

    if (!item.poster_path) return;

    const img = document.createElement('img');

    img.src = `${IMG_URL}${item.poster_path}`;
    img.alt = item.title || item.name || 'Poster';
    img.loading = 'lazy';

    img.addEventListener('click', () => {
      showDetails(item);
    });

    container.appendChild(img);

  });
}

// =========================================
// SHOW MOVIE DETAILS
// =========================================

function showDetails(item) {
  if (!item) return;

  currentItem = item;

  const title = document.getElementById('modal-title');
  const description = document.getElementById('modal-description');
  const image = document.getElementById('modal-image');
  const rating = document.getElementById('modal-rating');
  const modal = document.getElementById('modal');

  if (!modal) return;

  if (title) {
    title.textContent =
      item.title || item.name || 'Untitled';
  }

  if (description) {
    description.textContent =
      item.overview || 'No description available.';
  }

  if (image) {
    image.src = item.poster_path
      ? `${IMG_URL}${item.poster_path}`
      : '';

    image.alt = item.title || item.name || '';
  }

  if (rating) {
    const stars = Math.max(
      0,
      Math.min(5, Math.round((item.vote_average || 0) / 2))
    );

    rating.textContent =
      '★'.repeat(stars) +
      '☆'.repeat(5 - stars);
  }

  modal.style.display = 'flex';

  changeServer();
}

// =========================================
// CHANGE VIDEO SOURCE
// =========================================

function changeServer() {
  if (!currentItem) return;

  const movieID = String(currentItem.id);

  const videoURL =
    AUTHORIZED_VIDEO_SOURCES[movieID];

  if (!videoURL) {
    stopCrunchMovie();

    setVideoStatus(
      'Full Movie Unavailable. No authorized video source configured for this title.'
    );

    return;
  }

  playCrunchMovie(videoURL);
}

// =========================================
// CLOSE MOVIE MODAL
// =========================================

function closeModal() {
  const modal = document.getElementById('modal');

  stopCrunchMovie();

  if (modal) {
    modal.style.display = 'none';
  }

  currentItem = null;
}

// =========================================
// SEARCH MODAL
// =========================================

function openSearchModal() {
  const modal = document.getElementById('search-modal');
  const input = document.getElementById('search-input');

  if (modal) {
    modal.style.display = 'flex';
  }

  if (input) {
    input.focus();
  }
}

function closeSearchModal() {
  const modal = document.getElementById('search-modal');
  const results = document.getElementById('search-results');

  if (modal) {
    modal.style.display = 'none';
  }

  if (results) {
    results.innerHTML = '';
  }
}

// =========================================
// SEARCH MOVIES / TV SHOWS
// =========================================

async function searchTMDB() {
  const input = document.getElementById('search-input');
  const container = document.getElementById('search-results');

  if (!input || !container) return;

  const query = input.value.trim();

  clearTimeout(searchTimeout);

  if (!query) {
    container.innerHTML = '';
    return;
  }

  searchTimeout = setTimeout(async () => {

    container.textContent = 'Searching...';

    try {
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
        ) {
          return;
        }

        const img = document.createElement('img');

        img.src = `${IMG_URL}${item.poster_path}`;
        img.alt = item.title || item.name || 'Poster';
        img.loading = 'lazy';

        img.addEventListener('click', () => {
          closeSearchModal();
          showDetails(item);
        });

        container.appendChild(img);

      });

      if (!container.children.length) {
        container.textContent = 'No results found.';
      }

    } catch (error) {
      console.error('Search error:', error);

      container.textContent =
        'Unable to search right now.';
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
