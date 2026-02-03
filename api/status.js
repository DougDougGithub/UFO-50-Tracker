/*
REDIS DATA
GAMES HASH (1 per app)
    KEY: "games:status"
    HASH: {0: XX, 1: YY, ... 49: ZZ}
USERID (1 per user)
    KEY: "user:*"
    VALUE: automatically managed by Upstash limiter
        Conceptually:
            rate:user:abc123 = [timestamp1, timestamp2, ... ]
*/

const VALID_STATUSES = new Set([
    'unfinished',
    'half-finished',
    'finished'
]);

import {redis, writeRateLimit} from './_lib/redis.js';
import pusher from './_lib/pusher.js';

export default async function handler(req, res) {

    // GET SCORES
    if (req.method === 'GET') {

        try {
            // Not doing rate limiting on GET, it's a cheap operation and it doesn't utilize Pusher

            // Return the full hash of all 50 game states
            const key = `games:status`;
            const allStatuses = await redis.hgetall(key);
            return res.status(200).json({
                success: true,
                allStatuses: allStatuses,
                message: 'allStatuses retrieved'
            });
        } catch (error) {
            console.error('Redis GET error:', error);
            return res.status(500).json({
                success: false,
                error: 'Failed to retrieve statuses from database'
            });
        } 

    } else if (req.method === 'POST') {

        try {
            // First check rate limit for this user
            const { userId } = req.body;
            if (!userId) { return res.status(400).json({success: false, error: "Missing userId"}); }
            const { success } = await writeRateLimit.limit(`user:${userId}`); // Returns { success, limit, remaining, reset }
            if (!success) { return res.status(429).json({success: false, error: "Rate limit exceeded"}); }

            const rawGameId = req.body.gameId;
            const rawStatus = req.body.status;

            // VALIDATIONS
            // Check that we received a gameId
            if (rawGameId == null || rawGameId === '') {
                return res.status(400).json({success: false, error: "Must provide a gameId"});
            }
            // Check that gameId is an int from 0 to 49
            const gameId = Number(rawGameId);
            if (!Number.isInteger(gameId) || gameId < 0 || gameId >= 50) {
                return res.status(400).json({ success: false, error: "Invalid gameId, must be an int between 0 and 49"});
            }
            // Check that status is a string
            if (rawStatus == null || typeof rawStatus !== 'string') {
                return res.status(400).json({ success:false, error: 'Status is required'});
            }
            // Normalize status value
            const status = rawStatus.trim().toLowerCase(); 
            // Check that status is in our set of valid statuses
            if (!VALID_STATUSES.has(status)) {
                return res.status(400).json({success: false, error: "Must provide a valid game status"});
            }
            
            // Use HSET to store a new value for this field, inside this key's hash
            const key = `games:status`;
            await redis.hset(key, {[gameId]: status});

            // Trigger Pusher event to tell all clients to update
            // TEMPORARILY DISABLED BECAUSE HIT PUSHER LIMIT
            // const CHANNEL_NAME = 'game-channel';
            // const EVENT_TYPE = 'status-update';
            // await pusher.trigger(CHANNEL_NAME, EVENT_TYPE, {userId: userId, gameId: gameId, status: status});
            // console.log(`Triggered Pusher event for Channel:${CHANNEL_NAME} and EventType:${EVENT_TYPE}`);
            
            // Send response to client
            return res.status(200).json({
                success: true,
                myGameId: gameId,
                myStatus: status,
                message: `Status of "${status}" saved for ${gameId}`
            });
        
        } catch (error) {
            console.error('Redis SET error:', error);
            return res.status(500).json({success: false, error: 'Failed to save score to database'});
        }
    }
  
    // Method not allowed
    return res.status(405).json({
        success: false,
        error: 'Method not allowed. Use GET to retrieve or POST to set score.'
    });
}
