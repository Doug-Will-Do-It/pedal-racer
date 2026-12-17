// Game flow: which screen is showing, and how the player moves between them.
//
//   start  --(connect bike or keyboard)-->  modes
//   modes  --(pick a mode)-->               race
//   race   --(cross the finish line)-->     finished   (the Finish celebration)
//   finished --(Ride again?)-->             race, in the same mode
//   race or finished --(home button)-->     modes
//
// These are plain functions that return a new flow, so they're easy to test.

export function createFlow() {
  return { screen: "start", mode: null };
}

/** After connecting the Bike (or picking the keyboard), show the mode choice. */
export function showModes(flow) {
  return { ...flow, screen: "modes" };
}

/** Start a Race in the picked mode ("little" or "big"). */
export function startRace(flow, mode) {
  return { screen: "race", mode };
}

/** The Rider crossed the finish line: show the Finish celebration. */
export function finishRace(flow) {
  if (flow.screen !== "race") return flow;
  return { ...flow, screen: "finished" };
}

/** "Ride again?": a new Race in the same mode. */
export function rideAgain(flow) {
  return startRace(flow, flow.mode);
}

/** The home button: back to the mode choice. */
export function goHome(flow) {
  return { ...flow, screen: "modes" };
}

/** True only on the step where the Race went from running to finished. */
export function raceJustFinished(before, after) {
  return !before.finished && after.finished;
}

/**
 * What the Finish celebration shows. Everyone gets confetti and a cheer, win or
 * lose. beatComputer is true or false in Big Rider mode, null in Little Rider.
 */
export function finishResult(race) {
  return {
    celebrate: true,
    beatComputer: race.rival ? race.firstToFinish === "rider" : null,
  };
}
