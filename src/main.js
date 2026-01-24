import $ from 'jquery';
import './style.css';

const $gameGrid = $('#all-games-grid');
for (let i=0; i<50; i++) {
    const $nextGame = $('<img>', {text: `${i}`, class: 'game-image'});
    $nextGame.attr('src', `/public/images/UFO 50 - Dusty Game ${i+1}.png`)
    let finished = false;
    $nextGame.on('click', function() {
        if (finished) {
            $(this).attr('src', `/public/images/UFO 50 - Dusty Game ${i+1}.png`);
        } else {
            $(this).attr('src', `/public/images/UFO 50 - Game ${i+1}.png`);
        }
        finished = !finished; 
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