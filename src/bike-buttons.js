// Bike buttons: spots the moment a button on the Bike is pressed.
//
// The Bike reports whether each button is down. A press is the moment it goes
// from up to down, so holding the green button gives one Boost, not many.

/** True if the green button has just gone down. previous may be null. */
export function greenButtonPressed(previous, current) {
  return Boolean(current.greenButton) && !(previous && previous.greenButton);
}
