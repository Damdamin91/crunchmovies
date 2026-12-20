```javascript
/* =========================================
   CRUNCHMOVIES - HOME.JS
   VIDEM IFRAME PLAYER + FULLSCREEN SUPPORT
========================================= */

// =========================================
// TMDB CONFIGURATION
// =========================================

const API_KEY = 'a31475ce1cd89df4b31e13e7af97f9c5';
const BASE_URL = 'https://api.themoviedb.org/3';
const IMG_URL = 'https://image.tmdb.org/t/p/original';

let currentItem = null;
let searchTimeout = null;
let searchRequestId = 0;

// =========================================
// VIDEM CONFIGURATION
// =========================================

const VIDEM_BASE_URL = 'https://videm.cc/embed';

let currentSeason = 1;
let currentEpisode = 1;

// =========================================
// PLAYER ELEMENTS
// =========================================

function getVideoElement() {
    return document.getElementById('modal-video');
}

function getVideoContainer() {
    return document.getElementById('video-container');
}

function setVideoStatus(message) {
    const status = document.getElementById('video-status');

    if (status) {
        status.textContent = message;
    }
}

// =========================================
// FULLSCREEN SUPPORT
// =========================================

function isPlayerFullscreen() {

    const container = getVideoContainer();

    return !!(
        document.fullscreenElement === container ||
        document.webkitFullscreenElement === container
    );
}

function updateFullscreenButton() {

    const button = document.getElementById('fullscreen-btn');

    if (!button) return;

    const fullscreen = isPlayerFullscreen();

    button.innerHTML = fullscreen
        ? '<i class="fas fa-compress"></i>'
        : '<i class="fas fa-expand"></i>';

    button.title = fullscreen
        ? 'Exit Fullscreen'
        : 'Enter Fullscreen';

    button.setAttribute(
        'aria-label',
        fullscreen ? 'Exit fullscreen' : 'Enter fullscreen'
    );
}

async function togglePlayerFullscreen() {

    const container = getVideoContainer();

    if (!container) {
        console.error('Video container not found.');
        return;
    }

    try {

        if (isPlayerFullscreen()) {

            if (document.exitFullscreen) {

                await document.exitFullscreen();

            } else if (document.webkitExitFullscreen) {

                document.webkitExitFullscreen();

            }

        } else {

            if (container.requestFullscreen) {

                await container.requestFullscreen();

            } else if (container.webkitRequestFullscreen) {

                container.webkitRequestFullscreen();

            } else {

                setVideoStatus(
                    'Fullscreen is not supported by this browser. Use the embedded player controls.'
                );

                return;
            }

        }

    } catch (error) {

        console.error('Fullscreen error:', error);

        setVideoStatus(
            'Unable to enter fullscreen. Try the embedded player fullscreen control.'
        );

    }

    updateFullscreenButton();
}

function initializeFullscreen() {

    const button = document.getElementById('fullscreen-btn');

    if (button && button.dataset.initialized !== 'true') {

        button.dataset.initialized = 'true';

        button.addEventListener('click', togglePlayerFullscreen);

    }

    document.addEventListener(
        'fullscreenchange',
        updateFullscreenButton
    );

    document.addEventListener(
        'webkitfullscreenchange',
        updateFullscreenButton
    );

    updateFullscreenButton();
}

// =========================================
// CREATE VIDEM IFRAME
// =========================================

function getVidemFrame() {

    let player = getVideoElement();

    if (!player) {

        console.error('Player element not found.');

        setVideoStatus('Player container not found.');

        return null;
    }

    // Convert HTML video into iframe only once.

    if (player.tagName.toLowerCase() !== 'iframe') {

        const iframe = document.createElement('iframe');

        iframe.id = 'modal-video';

        iframe.title = 'CrunchMovies Video Player';

        iframe.style.width = '100%';
        iframe.style.height = '100%';
        iframe.style.border = '0';
        iframe.style.display = 'block';
        iframe.style.background = '#000';

        iframe.setAttribute('allowfullscreen', '');

        iframe.setAttribute(
            'allow',
            'autoplay; fullscreen; picture-in-picture; encrypted-media'
        );

        iframe.setAttribute('frameborder', '0');

        iframe.setAttribute('loading', 'eager');

        iframe.setAttribute('referrerpolicy', 'origin');

        iframe.src = 'about:blank';

        player.replaceWith(iframe);

        player = iframe;
    }

    return player;
}

// =========================================
// TV SERIES CONTROLS
// =========================================

function createTVControls() {

    let controls = document.getElementById('videm-tv-controls');

    if (controls) {
        return controls;
    }

    const container = getVideoContainer();

    if (!container) return null;

    controls = document.createElement('div');

    controls.id = 'videm-tv-controls';

    controls.style.cssText = `
        display: none;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        padding: 12px;
        background: #171717;
        color: white;
        width: 100%;
        box-sizing: border-box;
        font-family: Arial, sans-serif;
    `;

    controls.innerHTML = `
        <label style="font-size:13px;">
            Season:
            <input
                id="videm-season"
                type="number"
                min="1"
                value="1"
                style="width:60px;padding:7px;margin-left:5px;"
            >
        </label>

        <label style="font-size:13px;">
            Episode:
            <input
                id="videm-episode"
                type="number"
                min="1"
                value="1"
                style="width:60px;padding:7px;margin-left:5px;"
            >
        </label>

        <button
            id="videm-play-episode"
            type="button"
            style="
                padding:9px 16px;
                background:#e50914;
                color:white;
                border:0;
                border-radius:4px;
                cursor:pointer;
                font-weight:bold;
            "
        >
            PLAY EPISODE
        </button>
    `;

    // Keep TV controls outside the fullscreen video container.
    container.insertAdjacentElement('afterend', controls);

    document.getElementById('videm-play-episode')
        .addEventListener('click', function () {

            const season = document.getElementById('videm-season');

            const episode = document.getElementById('videm-episode');

            const s = parseInt(season.value, 10);

            const e = parseInt(episode.value, 10);

            if (
                !Number.isInteger(s) || s < 1 ||
                !Number.isInteger(e) || e < 1
            ) {

                setVideoStatus('Enter a valid season and episode.');

                return;
            }

            currentSeason = s;

            currentEpisode = e;

            playVidemTV(currentItem, s, e);

        });

    return controls;
}

// =========================================
// STOP PLAYER
// =========================================

function stopCrunchMovie() {

    const player = getVideoElement();

    if (player && player.tagName.toLowerCase() === 'iframe') {

        player.src = 'about:blank';
    }

    const controls = document.getElementById('videm-tv-controls');

    if (controls) {

        controls.style.display = 'none';
    }

    currentSeason = 1;

    currentEpisode = 1;
}

// =========================================
// PLAY MOVIE THROUGH VIDEM
// =========================================

function playVidemMovie(item) {

    if (!item || !item.id) {

        setVideoStatus('Movie ID unavailable.');

        return;
    }

    const player = getVidemFrame();

    if (!player) return;

    stopCrunchMovie();

    const movieID = encodeURIComponent(String(item.id));

    const embedURL = `${VIDEM_BASE_URL}/movie/${movieID}`;

    player.style.display = 'block';

    player.src = embedURL;

    const controls = document.getElementById('videm-tv-controls');

    if (controls) {

        controls.style.display = 'none';
    }

    setVideoStatus('Loading movie player...');

}

// =========================================
// PLAY TV SERIES THROUGH VIDEM
// =========================================

function playVidemTV(item, season = 1, episode = 1) {

    if (!item || !item.id) {

        setVideoStatus('TV series ID unavailable.');

        return;
    }

    const player = getVidemFrame();

    if (!player) return;

    const s = parseInt(season, 10);

    const e = parseInt(episode, 10);

    if (
        !Number.isInteger(s) || s < 1 ||
        !Number.isInteger(e) || e < 1
    ) {

        setVideoStatus('Invalid season or episode.');

        return;
    }

    stopCrunchMovie();

    currentSeason = s;

    currentEpisode = e;

    const tvID = encodeURIComponent(String(item.id));

    const embedURL = `${VIDEM_BASE_URL}/tv/${tvID}/${s}/${e}`;

    player.style.display = 'block';

    player.src = embedURL;

    const controls = createTVControls();

    if (controls) {

        controls.style.display = 'flex';

        document.getElementById('videm-season').value = s;

        document.getElementById('videm-episode').value = e;
    }

    setVideoStatus(`Loading Season ${s}, Episode ${e}...`);

}

// =========================================
// CHANGE VIDEO SOURCE
// =========================================

function changeServer() {

    if (!currentItem) return;

    const isTV = currentItem.media_type === 'tv';

    if (isTV) {

        playVidemTV(currentItem, 1, 1);

    } else {

        playVidemMovie(currentItem);

    }
}

// =========================================
// FETCH TRENDING CONTENT
// =========================================

async function fetchTrending(type) {
    const url = `${BASE_URL}/trending/${type}/week?api_key=${API_KEY}`;

    try {
        console.log(`Fetching trending ${type}...`);

        const response = await fetch(url);

        if (!response.ok) {
            const errorText = await response.text();

            throw new Error(
                `TMDB ${type} error: HTTP ${response.status} - ${errorText}`
            );
        }

        const data = await response.json();

        console.log(
            `${type} loaded:`,
            data.results?.length || 0,
            'items'
        );

        return (data.results || []).map(item => ({
            ...item,
            media_type: type
        }));

    } catch (error) {
        console.error(`TMDB ${type} request failed:`, error);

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

            allResults.push(
                ...filtered.map(item => ({
                    ...item,
                    media_type: 'tv'
                }))
            );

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

    stopCrunchMovie();

    const title = document.getElementById('modal-title');

    const description = document.getElementById('modal-description');

    const image = document.getElementById('modal-image');

    const rating = document.getElementById('modal-rating');

    const modal = document.getElementById('modal');

    if (!modal) return;

    if (title) {

        title.textContent = item.title || item.name || 'Untitled';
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
// CLOSE MOVIE MODAL
// =========================================

function closeModal() {

    const modal = document.getElementById('modal');

    if (isPlayerFullscreen()) {

        if (document.exitFullscreen) {

            document.exitFullscreen().catch(console.error);

        } else if (document.webkitExitFullscreen) {

            document.webkitExitFullscreen();
        }
    }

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

    const requestId = ++searchRequestId;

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

            // Ignore outdated search responses.
            if (requestId !== searchRequestId) return;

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

            if (requestId !== searchRequestId) return;

            console.error('Search error:', error);

            container.textContent = 'Unable to search right now.';
        }

    }, 350);
}

// =========================================
// INITIALIZE WEBSITE
// =========================================

async function init() {

    initializeFullscreen();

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

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
} else {
    init();
}

// =========================================
// END OF CRUNCHMOVIES HOME.JS
// =========================================
```
