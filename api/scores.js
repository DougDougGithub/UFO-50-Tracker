
/*
EXAMPLE ENTRIES 

'game:1:score' -> 'unfinished'
'game:2:score' -> 'finished'
'game:3:score' -> 'unfinished'
'game:4:score' -> 'unfinished'
'game:5:score' -> 'finished'
'game:6:score' -> 'finished'
'game:7:score' -> 'unfinished'

*/

import redis from './_lib/redis.js';

export default async function handler(req, res) {

    // GET SCORES
    if (req.method === 'GET') {
        try {


            const allKeys = await redis.keys('game:*:score');
            // console.log("HERE ARE THE SCORES!!!", scores);
            // MGET: Get multiple values at once (more efficient than multiple GETs)
            const values = await redis.mget(...allKeys);
        
            // Combine keys and values into a nice array
            // Extract playerId from key format "player:mario:score" → "mario"
            const scores = allKeys.map((key, index) => {
                const gameId = key.split(':')[1]; // Get middle part
                return {
                    gameId: gameId,
                    score: values[index]
                };
            });



            return res.status(200).json({
                    success: true,
                    allScores: scores,
                    message: 'Hear are the scores big boy!!!!'
            });
        } catch (error) {
            console.error('Redis GET error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to retrieve score from database'
            });
        } 
    } else if (req.method === 'POST') {
        const { gameId, score} = req.body;  
    
        // Validate required fields
        if (!gameId || typeof(gameId) !== "number" || gameId < 0 || gameId >= 50) {
            return res.status(400).json({
                success: false,
                error: 'Missing gameId'
            });
        } 
        if (score !== "finished" && score !== "unfinished") {
            return res.status(400).json({
                success: false,
                error: 'Missing required fields: gameId and score'
            });
        }
        try {
            const key = `game:${gameId}:score`;
            
            // SET stores the value under the key
            await redis.set(key, score);
        
            return res.status(200).json({
                success: true,
                myGameId: gameId,
                myScore: score,
                message: `Score saved for ${gameId}`
            });
        
        } catch (error) {
            console.error('Redis SET error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to save score to database'
            });
        }
    }
  
    // Method not allowed
    return res.status(405).json({
        success: false,
        error: 'Method not allowed. Use GET to retrieve or POST to set score.'
    });
}
