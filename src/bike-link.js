// Bike link: the only file that talks to Web Bluetooth.
//
// It asks a grown-up to pick the Bike, connects, and passes every raw 16-byte
// packet to onPacket. It never decodes anything itself (bike-protocol.js does).
//
// SAFETY: the Bike has a firmware-update characteristic (FFF6). Writing to it
// can break the Bike for good. This file never asks for FFF6, and the only
// characteristic it will ever write to is the command one (FFF2).

// The Bike's Bluetooth service and characteristics (see docs/bluetooth-protocol.md).
export const BIKE_SERVICE = "e2bcfff0-39b2-a193-c63c-8ef1bb786d54";
const STATE_CHARACTERISTIC = "e2bcfff1-39b2-a193-c63c-8ef1bb786d54"; // inputs, notify
const COMMAND_CHARACTERISTIC = "e2bcfff2-39b2-a193-c63c-8ef1bb786d54"; // lights, write
const PAIRING_CHARACTERISTIC = "e2bcfff3-39b2-a193-c63c-8ef1bb786d54"; // "please disconnect"

// A notification's value is a DataView, which may be a window onto a bigger
// buffer. Copy out just its own bytes.
function toBytes(dataView) {
  return new Uint8Array(dataView.buffer, dataView.byteOffset, dataView.byteLength).slice();
}

/** True if this browser can use Bluetooth (Chrome on a Mac, or Bluefy on the iPad). */
export function bluetoothAvailable() {
  return typeof navigator !== "undefined" && Boolean(navigator.bluetooth);
}

/**
 * Ask a grown-up to pick the Bike, then connect to it.
 * Must be called from a tap or click (browsers require that).
 *
 * callbacks:
 *   onPacket(bytes)  - called with each raw 16-byte packet from the Bike
 *   onDisconnect()   - called if the Bike disconnects or asks us to
 *
 * Returns a bike object, or null if the grown-up closed the list without
 * picking. Throws an Error with a friendly message if connecting fails.
 */
export async function connectBike(callbacks) {
  if (!bluetoothAvailable()) {
    throw new Error("This browser can't use Bluetooth. Open the game in Bluefy (iPad) or Chrome (Mac).");
  }

  let device;
  try {
    device = await navigator.bluetooth.requestDevice({
      filters: [{ namePrefix: "FPDRP30" }, { services: [BIKE_SERVICE] }],
      optionalServices: [BIKE_SERVICE],
    });
  } catch (error) {
    // NotFoundError means the list was closed without picking anything.
    if (error && error.name === "NotFoundError") return null;
    throw new Error("Couldn't open the Bluetooth list: " + (error && error.message));
  }

  return openBike(device, callbacks);
}

/**
 * Connect to a Bike that was already picked once (used by Reconnect).
 * Throws if the Bike can't be reached.
 */
export async function openBike(device, callbacks) {
  try {
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(BIKE_SERVICE);
    const state = await service.getCharacteristic(STATE_CHARACTERISTIC);

    // Every change on the Bike arrives as a notification on the state characteristic.
    state.addEventListener("characteristicvaluechanged", (event) => {
      callbacks.onPacket(toBytes(event.target.value));
    });
    await state.startNotifications();

    // The pairing characteristic sends 0x01 when the Bike wants us to disconnect.
    // Not every Bike or browser offers it, so carry on without it if it fails.
    try {
      const pairing = await service.getCharacteristic(PAIRING_CHARACTERISTIC);
      pairing.addEventListener("characteristicvaluechanged", (event) => {
        if (event.target.value.getUint8(0) === 0x01) {
          device.gatt.disconnect();
        }
      });
      await pairing.startNotifications();
    } catch (error) {
      console.warn("Pairing notifications unavailable:", error);
    }

    device.addEventListener("gattserverdisconnected", () => callbacks.onDisconnect(), { once: true });

    // Read the current state once, so we start with real values.
    try {
      const value = await state.readValue();
      callbacks.onPacket(toBytes(value));
    } catch (error) {
      console.warn("First read failed; waiting for notifications:", error);
    }

    return createBike(device, service);
  } catch (error) {
    throw new Error("Couldn't connect to the bike: " + (error && error.message));
  }
}

function createBike(device, service) {
  return {
    device,
    get connected() {
      return device.gatt.connected;
    },
    disconnect() {
      if (device.gatt.connected) device.gatt.disconnect();
    },
    /**
     * Send already-encrypted command bytes to the Bike's command
     * characteristic (FFF2), the only one we ever write to. Best effort:
     * returns true if it worked, false if not. Never throws.
     */
    async sendCommand(bytes) {
      try {
        const command = await service.getCharacteristic(COMMAND_CHARACTERISTIC);
        await command.writeValue(bytes);
        return true;
      } catch (error) {
        console.warn("Bike command failed:", error);
        return false;
      }
    },
  };
}
