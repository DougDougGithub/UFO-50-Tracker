import './style.css';
import Pusher from 'pusher-js';

// ---------------------------------------
//          HELPER FUNCTIONS
// ---------------------------------------

// HTTP GET helper function
async function apiGet(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString(); // Build query string from params object,  e.g., { playerId: "mario", limit: 10 } becomes "?playerId=mario&limit=10"
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;    
    const response = await fetch(url); // Send the HTTP request
    const data = await response.json();
    return data;
}

// HTTP POST helper function
async function apiPost(endpoint, body = {}) {
    const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
        'Content-Type': 'application/json', // Tell the server we're sending JSON
        },
        body: JSON.stringify(body), // Convert JS object to JSON string
    });
    // const data = await response.json();
    // return data;
    return response;
}

// Returns this browser's unique ID (or generates a new one if they don't have it already)
function getUserId() {
    // localStorage is a built-in Web API where an app can store a small amount of data in the user’s browser
    // This persists across tabs in the browser, AND if you open/close the browser. It is NOT shared when you open up a different browser (e.g. chrome -> incognito / firefox)
    // Size limit: ~5–10 MB per origin (browser-dependent), strings only (you must JSON.stringify complex data)
    let id = localStorage.getItem('userId');   
    if (!id) {
        // First time this browser has connected, so generate a new id for them
        // Crypto is the built-in Web Crypto API, it does cryptographically secure things like generating ID based on your OS (way better than just Math.random())
        // And UUID is a 128-bit identifier with a standardized layout, but tl;dr it's just a great format for generating unique IDs like this
        // Combined, this is saying "Get me a value that is overwhelmingly unlikely to collide.”
        id = crypto.randomUUID();
        localStorage.setItem('userId', id);
    }
    return id;
}

// Updates a game's visual based on its custom data fields: gameId and state 
function updateGameVisuals(gameEl) {
    const gameId = Number(gameEl.dataset.gameId);
    const foreground = document.getElementById(`game-${gameId}-foreground`);
    const background = document.getElementById(`game-${gameId}-background`);
    background.setAttribute('src', `/images/UFO 50 - Dusty Game ${gameId+1}.png`);
    foreground.setAttribute('src', `/images/UFO 50 - Game ${gameId+1}.png`);    
    switch (gameEl.dataset.status) {
        case 'unfinished':
            foreground.classList.remove('no-crop', 'diagonal-crop');
            foreground.classList.add('full-crop');
            break;
        case 'half-finished':
            foreground.classList.remove('no-crop', 'full-crop');
            foreground.classList.add('diagonal-crop');
            break;
        case 'finished':
            foreground.classList.remove('diagonal-crop', 'full-crop');
            foreground.classList.add('no-crop');
            break;
    }
}

// ---------------------------------------
//          INIT FUNCTIONS
// ---------------------------------------

// Retrieves all 50 game statuses from server and updates them
async function getAllStatuses() {
    console.log('Getting ALL the game statuses...');
    try {
        // GET to retrieve the status
        const getResult = await apiGet('/api/status');

        // Check if error
        if (getResult == null || !getResult.success) { // Checks for both null and undefined
            console.log("Failed to get DB results", getResult);
            return
        }
        // Check if the statuses are empty
        const allStatuses = getResult.allStatuses;
        if (allStatuses == null) {
            console.log('No statuses retrieved from the DB!');
            return;
        }

        // Go through all retrieved game statuses
        console.log('Got game statuses from server, updating states now');
        for (const [gameId, status] of Object.entries(allStatuses)) {
            const nextGame = document.getElementById(`game-${gameId}`);
            // First update the game's state
            nextGame.dataset.status = status;
            // Then update visuals based on new status
            updateGameVisuals(nextGame)
        }
        
    } catch (error) {
        console.error('Status API error:', error);
    }
}

// Create all 50 game images with default values
function initGameElements() {
    const gameGrid = document.querySelector('#all-games-grid');
    for (let i=0; i<50; i++) {
        
        // Create new Game Tile
        const newGame = document.createElement('div');
        newGame.id = `game-${i}`;
        newGame.classList.add('game-tile');
        newGame.dataset.gameId = i;
        newGame.dataset.status = 'unfinished'; // Set custom data field
        gameGrid.append(newGame);

        // Create new Background Image
        const newBackground = document.createElement('img');
        newBackground.id = `game-${i}-background`;
        newBackground.classList.add('game-background');
        newBackground.setAttribute('draggable', 'false');
        newGame.append(newBackground)

        // Create new Foreground Image
        const newForeground = document.createElement('img');
        newForeground.id = `game-${i}-foreground`;
        newForeground.classList.add('game-foreground');
        newForeground.setAttribute('draggable', 'false');
        newGame.append(newForeground);

        updateGameVisuals(newGame);

        // Click listener that will update this game's status
        newGame.addEventListener('click', async function() {

            console.log(`CLICKED! Updating Game ${i+1} status`);
            // First change the game's status
            switch (this.dataset.status) {
                case 'unfinished':
                    this.dataset.status = 'half-finished';
                    break;
                case 'half-finished':
                    this.dataset.status = 'finished';
                    break;
                case 'finished':
                    this.dataset.status = 'unfinished';
                    break;
            }

            // // Now update game's visuals
            updateGameVisuals(this);

            // Lastly, send updated status to server
            try {
                const saveResult = await apiPost('/api/status', { 
                    userId: getUserId(),
                    gameId: this.dataset.gameId,
                    status: this.dataset.status
                });
                if (saveResult.status === 200) {
                    console.log('Saved game status successfully:', saveResult);
                } else if (saveResult.status === 429) {
                    const pusherStatusDiv = document.querySelector('.pusher-notifications');
                    if (!pusherStatusDiv.classList.contains('visible-text')) {
                        pusherStatusDiv.textContent = "YOU GOT RATE LIMITED BIIIIIIITCH 🤣😂 Ws IN THE CHAT";
                        pusherStatusDiv.classList.add('visible-text');
                        setTimeout(() => {pusherStatusDiv.classList.remove('visible-text');}, 3000);
                    }
                }
            } catch (error) {
                console.error('Status API error:', error);
            }
        });
    }
}

let pusherClient = null;
let pusherChannel = null;

function initPusher() {
    const PUSHER_KEY = '27c9d6c890d94db0c485';
	const PUSHER_CLUSTER = 'us2';
    const CHANNEL_NAME = 'game-channel';
    const EVENT_TYPE = 'status-update';

    // Create Pusher client (only needs key + cluster, NOT the secret)
	pusherClient = new Pusher(PUSHER_KEY, {cluster: PUSHER_CLUSTER,});

    // Subscribe to a channel
	pusherChannel = pusherClient.subscribe(CHANNEL_NAME);

    // Listen for update events on the channel
	pusherChannel.bind(EVENT_TYPE, (data) => {
		console.log('Client received a pusher event:', data);
        if (data.userId === getUserId()) {
            // In this case, the update was made by this client, so we don't need to re-update the visuals
            // This helps prevent the visuals sometimes happening twice and cutting themselves off
            console.log("This pusher event is from this client, so it is ignored");
            return;
        }
        const updatedGame = document.getElementById(`game-${data.gameId}`);
        updatedGame.dataset.status = data.status;
        updateGameVisuals(updatedGame);
	});

    // Connection state handlers
    const pusherStatusDiv = document.querySelector('.pusher-notifications');
	pusherClient.connection.bind('connected', () => {
        // Fade the message in, then fade it out after 2 seconds
        pusherStatusDiv.textContent = "Connected to Pusher!";
        pusherStatusDiv.classList.add('visible-text');
        setTimeout(() => {pusherStatusDiv.classList.remove('visible-text');}, 2000);
		console.log('Pusher connected!');
	});
	pusherClient.connection.bind('disconnected', () => {
		pusherStatusDiv.textContent = "Disconnected from Pusher 😭";
        pusherStatusDiv.classList.add('visible-text');
        setTimeout(() => {pusherStatusDiv.classList.remove('visible-text');}, 2000);
		console.log('Pusher disconnected');
	});
	pusherClient.connection.bind('error', (err) => {
		pusherStatusDiv.textContent = "Got a Pusher error 😡";
        pusherStatusDiv.classList.add('visible-text');
        setTimeout(() => {pusherStatusDiv.classList.remove('visible-text');}, 2000);
		console.error('Pusher error:', err.error.data.message);
	});
}

// ---------------------------------------
//          RUN APP
// ---------------------------------------

initGameElements();

// Temporarily disabling Pusher, hit the quota
// initPusher();

await getAllStatuses();
document.getElementById('the-secret').textContent = `DougDoug's credit card number is 4177-${1000 + Math.floor(Math.random() * 9000)}-${1000 + Math.floor(Math.random() * 9000)}-${1000 + Math.floor(Math.random() * 9000)}`

// A message about Pusher
const pusherStatusDiv = document.querySelector('.pusher-notifications');
pusherStatusDiv.textContent = "Live Updates are disabled cause we used all the data 😭 It'll now sync every 2 seconds";
pusherStatusDiv.classList.add('visible-text');
setTimeout(() => {pusherStatusDiv.classList.remove('visible-text');}, 5000);
console.log('Pusher connected!');

// Start polling
setInterval(async () => {
    try {
        await getAllStatuses();
    } catch (error) {
        console.error('Server polling error:', error);
    }
}, 2000);