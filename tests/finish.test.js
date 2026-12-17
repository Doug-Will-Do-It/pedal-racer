import { test } from "node:test";
import assert from "node:assert/strict";
import { createRace, stepRace } from "../src/race.js";
import { buildTrack } from "../src/tracks.js";
import {
  createFlow, showModes, startRace, finishRace, rideAgain, goHome, raceJustFinished, finishResult,
} from "../src/game-flow.js";

const SHORT = { length: 300, ramps: [], obstacles: [] };

function rideToTheEnd(race, pedal, maxSeconds = 600) {
  let justFinishedCount = 0;
  for (let i = 0; i < maxSeconds * 60 && !race.finished; i++) {
    const next = stepRace(race, { pedal }, 1 / 60);
    if (raceJustFinished(race, next)) justFinishedCount += 1;
    race = next;
  }
  return { race, justFinishedCount };
}

test("crossing the finish line is detected exactly once", () => {
  const { race, justFinishedCount } = rideToTheEnd(createRace("big", SHORT), 1);
  assert.equal(race.finished, true);
  assert.equal(justFinishedCount, 1);
  // Nothing more happens after the finish.
  assert.equal(raceJustFinished(race, stepRace(race, { pedal: 1 }, 1 / 60)), false);
});

test("Little Rider mode always gets the celebration", () => {
  const { race } = rideToTheEnd(createRace("little", buildTrack("little")), 0);
  const result = finishResult(race);
  assert.equal(result.celebrate, true);
  assert.equal(result.beatComputer, null);
});

test("Big Rider mode celebrates a win", () => {
  // Full pedaling on a short track: the Rider beats the Computer racer.
  const { race } = rideToTheEnd(createRace("big", SHORT), 1);
  assert.deepEqual(finishResult(race), { celebrate: true, beatComputer: true });
});

test("Big Rider mode celebrates just the same when the Computer racer wins", () => {
  // Gentle pedaling: the Computer racer gets there first.
  const { race } = rideToTheEnd(createRace("big", buildTrack("big")), 0.4);
  assert.equal(race.firstToFinish, "computer");
  assert.deepEqual(finishResult(race), { celebrate: true, beatComputer: false });
});

test("the game moves from start, to the mode choice, to a Race, to the finish", () => {
  let flow = createFlow();
  assert.equal(flow.screen, "start");
  flow = showModes(flow);
  assert.equal(flow.screen, "modes");
  flow = startRace(flow, "big");
  assert.deepEqual(flow, { screen: "race", mode: "big" });
  flow = finishRace(flow);
  assert.deepEqual(flow, { screen: "finished", mode: "big" });
});

test("Ride again restarts the Race in the same mode", () => {
  for (const mode of ["little", "big"]) {
    const flow = rideAgain(finishRace(startRace(showModes(createFlow()), mode)));
    assert.deepEqual(flow, { screen: "race", mode });
  }
});

test("the home button goes back to the mode choice, during a Race and after the finish", () => {
  const racing = startRace(showModes(createFlow()), "little");
  assert.equal(goHome(racing).screen, "modes");
  assert.equal(goHome(finishRace(racing)).screen, "modes");
});

test("finishing only counts from a Race", () => {
  const modes = showModes(createFlow());
  assert.deepEqual(finishRace(modes), modes);
});
