import './style.css';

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
    const data = await response.json();
    return data;
}

// Updates a game's visual based on its custom data fields: gameId and state 
function updateGameVisual(gameEl) {
    const gameId = Number(gameEl.dataset.gameId);
    switch (gameEl.dataset.status) {
        case 'unfinished':
            gameEl.setAttribute('src', `/images/UFO 50 - Dusty Game ${gameId+1}.png`);
            break;
        case 'finished':
            gameEl.setAttribute('src', `/images/UFO 50 - Game ${gameId+1}.png`);
            break;
    }
}

// Retrieves all 50 game statuses from server and updates them
async function getAllStatuses() {
    console.log('Getting ALL the game status...');
    try {
        // GET to retrieve the status
        const getResult = await apiGet('/api/status', {});

        console.log("Here's the getResult", getResult);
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
        console.log('Got statuses:', allStatuses);
        for (const [gameId, status] of Object.entries(allStatuses)) {
            const nextGame = document.getElementById(`game-${gameId}`);
            // First update the game's state
            nextGame.dataset.status = status;
            // Then update visuals based on new status
            updateGameVisual(nextGame)
        }
        
    } catch (error) {
        console.error('Status API error:', error);
    }
}

// Create all 50 game images with default values
function initGameElements() {
    const gameGrid = document.querySelector('#all-games-grid');
    for (let i=0; i<50; i++) {
        const newGame = document.createElement('img');
        newGame.id = `game-${i}`;
        newGame.classList.add('game-image');
        newGame.setAttribute('src', `/images/UFO 50 - Dusty Game ${i+1}.png`);
        newGame.dataset.gameId = i;
        newGame.dataset.status = 'unfinished'; // Set custom data field

        // Click listener that will update this game's status
        newGame.addEventListener('click', async function() {

            console.log(`CLICKED! Updating Game ${i+1} status`);
            // First change the game's status
            switch (this.dataset.status) {
                case 'unfinished':
                    this.dataset.status = 'finished';
                    break;
                case 'finished':
                    this.dataset.status = 'unfinished';
                    break;
            }

            // Now update game's visuals
            updateGameVisual(this);

            // Lastly, send updated status to server
            try {
                const saveResult = await apiPost('/api/status', { 
                    gameId: this.dataset.gameId,
                    status: this.dataset.status
                });
                console.log('Save game status result:', saveResult);
            } catch (error) {
                console.error('Status API error:', error);
            }
        });
        gameGrid.append(newGame);
    }
}

initGameElements();
await getAllStatuses();