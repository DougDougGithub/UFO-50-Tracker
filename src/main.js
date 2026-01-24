import $ from 'jquery';
import './style.css';

const $gameGrid = $('#all-games-grid');
for (let i=0; i<50; i++) {
    const $nextGame = $('<img>', {text: `${i}`, class: 'game-image', id: `game-${i}`});
    $nextGame.attr('src', `/images/UFO 50 - Dusty Game ${i+1}.png`)
    // $nextGame.attr('user-drag', 'none');
    let finished = false;
    $nextGame.on('click', async function() {
        if (finished) {
            $(this).attr('src', `/images/UFO 50 - Dusty Game ${i+1}.png`);
        } else {
            $(this).attr('src', `/images/UFO 50 - Game ${i+1}.png`);
        }
        finished = !finished; 
        // SEND THIS UPDATE TO THE SERVER
        console.log('Saving a score');
        try {
            const saveResult = await apiPost('/api/scores', { 
                gameId: i, 
                score: finished ? "finished" : "unfinished"
            });
            console.log('Save score result:', saveResult);
        } catch (error) {
            console.error('Score API error:', error);
        }
    });
    // $nextGame.attr('data-gamestate', 'finished');
    // $nextGame.attr('data-index', i);
    // $nextGame.on('click', function() {
    //     if ($(this).data("gamestate") === 'unfinished') {
    //         $(this).attr('src', `/public/images/UFO 50 - Game ${$(this).data("index")+1}.png`);
    //         $(this).data('gamestate', 'finished');
    //     } else {
    //         $(this).attr('src', `/public/images/UFO 50 - Dusty Game ${$(this).data("index")+1}.png`);
    //         $(this).data('gamestate', 'unfinished');
    //     }
    // });
    $gameGrid.append($nextGame);
}

async function apiGet(endpoint, params = {}) {
    // Build query string from params object
    // e.g., { playerId: "mario", limit: 10 } becomes "?playerId=mario&limit=10"
    const queryString = new URLSearchParams(params).toString();
    const url = queryString ? `${endpoint}?${queryString}` : endpoint;
    
    const response = await fetch(url);
    const data = await response.json();
    return data;
}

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

async function getScoresApi() {
    console.log('Getting the scores...');
    try {
        // GET to retrieve the score
        const getResult = await apiGet('/api/scores', {});
        getResult.allScores.forEach((entry) => {
            console.log("Here is the next entry...", entry);
            let entryId = Number(entry['gameId']);
            let entryScore = entry['score'];
            const $img = $(`#game-${entryId}`);
            if (entryScore === "finished") {
                $img.attr('src', `/images/UFO 50 - Game ${entryId+1}.png`)
            } else {
                $img.attr('src', `/images/UFO 50 - Dusty Game ${entryId+1}.png`)
            }
            
        });
        console.log('Got scores:', getResult);
    } catch (error) {
        console.error('Score API error:', error);
    }
}
await getScoresApi();
// setTimeout(getScoresApi, 5000);

// async function setScoreApi() {
//     // const playerId = $('#score-player-id').val() || 'mario';
//     // const score = parseInt($('#score-value').val()) || Math.floor(Math.random() * 10000);
    
//     console.log('Saving a score');
    
//     try {
//         // POST to save the score
//         const saveResult = await apiPost('/api/scores', { 
//             gameId: 2, 
//             score: "unfinished" 
//         });
//         console.log('Save score result:', saveResult);
//     } catch (error) {
//         console.error('Score API error:', error);
//     }
// }
// await setScoreApi();




