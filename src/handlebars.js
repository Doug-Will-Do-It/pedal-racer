// Handlebars: how far the handlebars drawn at the bottom of the view turn.
//
// A turn goes from -1 (full lock left) through 0 (straight) to 1 (full lock
// right). With the Bike connected, the drawn handlebars copy the real ones.
// With the keyboard or touch buttons there are no real handlebars, so they
// turn while the view slides over to the new Lane, then straighten up.

// The Bike's handlebars report -4 (hard left) to +4 (hard right).
const BIKE_FULL_LOCK = 4;
// Without the Bike: how much turn per Lane still to slide. The slide starts at
// a whole Lane and shrinks quickly, so this gives a short, clear turn.
const SLIDE_TURN = 2.5;

/**
 * bikeSteering: the Bike's handlebar position (-4..4), or null without the Bike.
 * laneSlide: how far the view still has to slide to reach the Rider's Lane
 * (race.lane minus the drawn Lane; positive means sliding right).
 */
export function handlebarTurn({ bikeSteering, laneSlide }) {
  const turn = bikeSteering !== null && bikeSteering !== undefined
    ? bikeSteering / BIKE_FULL_LOCK
    : laneSlide * SLIDE_TURN;
  return Math.max(-1, Math.min(1, turn));
}
