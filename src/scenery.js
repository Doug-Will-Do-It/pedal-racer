// Scenery: the trees beside the track in the first-person view.
//
// Trees stand at fixed places along the track, so they pass by as the Rider
// rides. Each side has a row near the road and a row farther out, staggered so
// they don't line up like fence posts.

import { DRAW_DISTANCE, ROAD_HALF_WIDTH, CAMERA_BEHIND } from "./projection.js";

const TREE_SPACING = 150; // track units between trees in a row
const ROWS = [
  { side: -(ROAD_HALF_WIDTH + 28), offset: 0 },
  { side: ROAD_HALF_WIDTH + 28, offset: 75 },
  { side: -(ROAD_HALF_WIDTH + 80), offset: 40 },
  { side: ROAD_HALF_WIDTH + 80, offset: 115 },
];

/**
 * The trees in view when the Bike's front wheel is at trackDistance.
 * Returns [{ kind: "tree", ahead, side }], farthest first, where ahead is the
 * distance in front of the camera (see projection.js).
 */
export function treesAhead(trackDistance) {
  const cameraAt = trackDistance - CAMERA_BEHIND;
  const trees = [];
  for (const row of ROWS) {
    // The first tree of this row past the camera, then every TREE_SPACING.
    const first = Math.floor((cameraAt - row.offset) / TREE_SPACING + 1) * TREE_SPACING + row.offset;
    for (let at = first; at - cameraAt <= DRAW_DISTANCE; at += TREE_SPACING) {
      trees.push({ kind: "tree", ahead: at - cameraAt, side: row.side });
    }
  }
  return trees.sort((a, b) => b.ahead - a.ahead);
}
