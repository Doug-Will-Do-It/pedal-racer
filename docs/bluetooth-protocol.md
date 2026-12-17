# Fisher-Price Think & Learn Smart Cycle (DRP30): Bluetooth LE protocol notes

Research date: 2026-12-16. Goal: a free web game using Web Bluetooth, played on an iPad in the Bluefy browser, with Chrome on a 2020 MacBook Pro as the backup and the development and testing screen.

**Labels used below**
- **[code]**: confirmed from published source code. Where noted, I also re-ran the crypto myself.
- **[reported]**: stated by an author or commenter, but not independently checked.
- **[unknown]**: not found.

---

## Sources

1. **SmartCycleLibrary** (Kotlin/Android, GPL-3.0), by Lucien Murray-Pitts. Created 2026-08-31.
   https://github.com/LucienMP/SmartCycleLibrary
   - Protocol write-up: https://github.com/LucienMP/SmartCycleLibrary/blob/main/README.Protocol.md
   - The author says it was "recovered by decompiling the official companion app and checked against HCI captures of that app talking to real hardware".
2. **The community web app** on the Saulcycle Wix page. The Wix page embeds it in an iframe loaded from
   `https://saulcyclecc-wixsite-com.filesusr.com/html/6e3e7b_cd813a79733efbedd487a99ec0d3da45.html`.
   I found that URL by loading the page in headless Chrome and reading its network log.
   - Its first script comment reads: `/* Fisher-Price Smart Cycle BLE, decoded from Tech City 1.3.8 */`
   - Page that embeds it: https://saulcyclecc.wixsite.com/saulcycle/fisher-price-bike-app
3. **Adventure Club** web games. Same BLE code as source 2: same UUIDs, same key, same decoder.
   - Repo: https://github.com/daltbrit5/adventure-club (uploaded 2026-11-27)
   - Live: https://daltbrit5.github.io/adventure-club/
4. DC Rainmaker review, 2019-12-13: https://www.dcrainmaker.com/2019/12/fisher-trainer-review.html
5. Web Bluetooth implementation status: https://github.com/WebBluetoothCG/web-bluetooth/blob/main/implementation-status.md

Sources 1 and 2 were written independently, one from the APK plus captures and one from the Tech City APK. They agree on the service UUID, the AES key, the byte permutation, the integrity check and the state layout. That agreement is the strongest evidence we have.

---

## 1. Advertised name, services, characteristics

- **Advertised name: `FPDRP30`.** [code] SmartCycleLibrary `DEVICE_NAME = "FPDRP30"`, and its protocol doc says the scan response carries this name. The web games check the chosen device with `if(!/^FPDRP30/i.test(device.name||''))`.
- **Proprietary service: `E2BCFFF0-39B2-A193-C63C-8EF1BB786D54`.** [code] Both sources use it.
  - The advertisement lists it as an *incomplete* 128-bit service UUID list. [reported] SmartCycleLibrary
- The bike does **not** use the standard Cycling Speed and Cadence, Power or FTMS profiles. [reported] DC Rainmaker: "Proprietary speed only, no cadence data".

All UUIDs share the base `E2BCxxxx-39B2-A193-C63C-8EF1BB786D54`. [code] SmartCycleLibrary

| Short | Full UUID | Properties | Purpose | Label |
|---|---|---|---|---|
| FFF0 | `E2BCFFF0-39B2-A193-C63C-8EF1BB786D54` | service | The bike's service | [code] |
| FFF1 | `E2BCFFF1-39B2-A193-C63C-8EF1BB786D54` | read, notify | **State: all inputs.** 16 encrypted bytes | [code] |
| FFF2 | `E2BCFFF2-…` | write | LED and sleep-timer commands, encrypted | [code] |
| FFF3 | `E2BCFFF3-…` | read, notify | "Pairing button". A notification starting `0x01` means "please disconnect" | [code] |
| FFF4 | `E2BCFFF4-…` | write | Link requests, e.g. a faster connection interval, encrypted | [code] |
| FFF5 | `E2BCFFF5-…` | read (notify) | Plaintext firmware info | [code] |
| FFF6 | `E2BCFFF6-…` | write | Firmware update. **Never write to it: a bad image can brick the bike.** | [code] |

Standard services are also present: GAP 0x1800, GATT 0x1801 and Device Information 0x180A. The Device Information values are TI placeholders, such as the literal string "Model Number". [reported] SmartCycleLibrary

---

## 2. Reading inputs (pedals, steering, buttons, joystick)

**Everything arrives on FFF1**, as notifications of a 16-byte encrypted block. You can also read FFF1 directly. [code]

### Decoding a block
1. AES-128 decrypt the block. It is ECB, or CBC with a zero IV over one block.
   - Key: `39 82 0B 13 39 65 F6 DC 31 55 BA BD 39 A6 40 7B`. [code] Both sources use it.
   - Web Crypto has no ECB. You can get the same result with AES-CBC decryption using IV = ciphertext, keeping the first 16 output bytes (no padding).
2. Integrity check: `d[3] == d[5] ^ d[6]`. If it fails, drop the block. [code]
3. Unscramble the bytes: [code]

```
state[0]=d[8]  state[1]=d[2]  state[2]=d[9]  state[3]=d[1]  state[4]=d[13] state[5]=d[4]
state[6]=d[12] state[7]=d[10] state[8]=d[7]  state[9]=d[11] state[10]=d[15] state[11]=d[14]
```

   Only state bytes 0–6 mean anything on this model.

I checked this myself: decrypting the captured block `a04883ad2c1e02f3ad7603d016a23884` with Node's `aes-128-ecb` passes the check and gives state `d0 39 04 00 00 00 00 …`. That matches the SmartCycleLibrary golden test.

### State layout [code] Both sources agree.

| Byte | Meaning |
|---|---|
| 0 | Battery ADC. `0xFF` means factory test mode (see §3). Percent ≈ clamp(1.51 × (adc − 143.3), 0, 100). [reported] |
| 1 | Bits 0–1: radio status (1 connected, 2 pairing, 3 advertising). Bit 3: awake. Bits 4–6: sleep timer. Bit 7: firmware update in progress |
| 2 | **Bit 0: error flag.** If set, bytes 2–6 are an error code, not inputs, so keep the last good values. Bits 1–5: **steering**. Bit 6: joystick UP. Bit 7: joystick DOWN |
| 3 | Bit 0: joystick LEFT. Bit 1: joystick RIGHT. Bit 2: joystick LED. **Bit 3: left handlebar button. Bit 4: right handlebar button.** Bits 5–6: handlebar LEDs. Bit 7: pedal LED |
| 4 | Bits 0–3: **pedal speed**, in steps of 0.25 rev/s. Bit 4: pedaling backwards. Bit 5: nav LED. **Bit 6: navigation (green) button.** Bit 7: soft power |
| 5–6 | **Pedal "odometer"**: 16-bit little-endian, free-running, wraps at 65535 |

- **Steering**: `byte2 & 0x3E`. There are nine positions: [code]

  | Value | 0x02 | 0x22 | 0x20 | 0x24 | 0x04 | 0x14 | 0x10 | 0x18 | 0x08 |
  |---|---|---|---|---|---|---|---|---|---|
  | Position | hard right | | | | **centre** | | | | hard left |

  The columns run from hard right on the left to hard left on the right. The web games map these nine values onto lanes.
- **Joystick**: a 4-bit mask, `((b3 & 0x03) << 2) | ((b2 & 0xC0) >> 6)`. Bit 0 = up, bit 1 = down, bit 2 = left, bit 3 = right. Diagonals set two bits, and 0 means centred. [code]
- **Pedal speed unit**: rev/s, from SmartCycleLibrary ("× 0.25 rev/s", "negative means pedalling backwards"). [reported]
- **Odometer unit**: not stated anywhere. [unknown] The web app treats any forward increase under 256 as "still pedaling", because "the pedal speed byte sometimes reads 0 mid-stroke".
- **Notification timing**: "State notifications now stream in on FFF1 whenever anything on the trike changes." [reported] The web app says the same thing: "The bike only notifies when something changes". It therefore holds a pedal reading for 250 ms and fades it over 500 ms.

Web app parser, for reference (`embed.html`):
```js
const wheel = st[2] & 0x3e;
const joy = ((st[2] & 0xc0) >> 6) | ((st[3] & 0x03) << 2);
const pedalBits = st[4] & 0x1f;
const reverse = (pedalBits & 0x10) ? -1 : 1;
const pedalSpeed = (pedalBits & 0x0f) * 0.25 * reverse;
// leftBtn: st[3] & 0x08, rightBtn: st[3] & 0x10, navBtn: st[4] & 0x40
// pedalDistance: st[5] | (st[6] << 8)
```
The web decoder does **not** check the error flag (byte 2, bit 0). Ours should.

---

## 3. Writes, handshake and pairing

- **Reading needs no writes.** The community web apps only subscribe to notifications, and also read readable characteristics. They never write, and they decode successfully with the cycle key. [code] That the bike streams without any handshake is implied by that code, not proven on Doug's bike. [reported/implied]
- **No OS-level bonding or PIN is described.** [unknown/none found] Neither source mentions BLE pairing. SmartCycleLibrary calls FFF3 the "Pairing button" characteristic.
- **Writes are encrypted and need a rolling key.** [code]
  - The rolling 4-byte key comes from the latest state block: `key = [d[0], d[6], d[5], d[3]]`.
  - Every command must echo that key in fixed slots.
  - You must read or receive at least one FFF1 block before the first write. Otherwise the bike returns an ATT error.
  - Outgoing permutation (12-byte command `cmd`, unused slots filled with random bytes):
    ```
    block[0]=cmd[8]  block[1]=key[1]  block[2]=cmd[7]  block[3]=cmd[11]
    block[4]=key[2]  block[5]=key[0]  block[6]=cmd[6]  block[7]=cmd[1]
    block[8]=cmd[5]  block[9]=key[2]^key[0]  block[10]=cmd[3]  block[11]=cmd[10]
    block[12]=cmd[9] block[13]=cmd[4] block[14]=cmd[0] block[15]=cmd[2]
    ```
  - Then AES-encrypt the block.
- **Connection sequence used by the official app** [reported] SmartCycleLibrary §4:
  1. Connect and discover services.
  2. Subscribe to FFF1 (and FFF3 if wanted).
  3. Read FFF5.
  4. Read FFF1, which seeds the rolling key.
  5. Write the connection-interval request to FFF4.
  6. Notifications then stream.
- **LED and timer commands (FFF2)**. Commands are 2 bytes. [code]

  | Command | Bytes |
  |---|---|
  | Nav LED | `00 vv` (01 on, 00 off) |
  | Joystick LED | `01 vv` |
  | Left handlebar LED | `02 vv` |
  | Right handlebar LED | `03 vv` |
  | Flash LEDs | `09 bb` |
  | Set all LEDs | `0A bb` |
  | Sleep timer | `FD tt` |
  | Test-mode ack | `FF 00` |

  - In `bb`, bits 0–3 pick LEDs: bit0 nav, bit1 joystick, bit2 left, bit3 right.
  - For flash, bits 4–5 set the rate: 0 off, 1 = 0.5 Hz, 2 = 1 Hz, 3 = 2 Hz.
  - Sleep timer values: 0 = 1 min, 1 = 10 min, …, 7 = off.
  - The pedal LED is controlled by the bike itself.
- **Sounds: none.** The bike has no speaker or sound path, and the firmware exposes no sound characteristic. [reported] SmartCycleLibrary, from the firmware image. The sounds came from the tablet app.
- **Faster connection interval (FFF4)**: `02 23 00 50 00 00 E8 03` sets a 43.75–100 ms interval. Without it, the joystick feels laggy and speed updates arrive in clumps. [reported] This is optional for a first game.
- **Test mode**: if state byte 0 is `0xFF`, write `FF 00` to FFF2. [reported]
- **FFF3 notification starting `0x01`**: the bike asks you to disconnect. [reported]

---

## 4. Web Bluetooth in Chrome on Mac or Windows

- Chrome ships Web Bluetooth on **macOS and Windows** (Windows 10 1703 or later) with no flag. That covers discovery, connect, read, write and notifications. [reported] WebBluetoothCG implementation status.
- Pages must be served over HTTPS or from localhost. [code] The web app checks for this.
- The page must be a top-level tab, not an iframe. The Saulcycle Wix embed says: "Bluetooth is blocked inside an embedded page. Open the game in its own tab". [code]
- iPad Safari and every iOS browser lack Web Bluetooth. That matches what we told Doug earlier.
- **Has anyone actually connected to this bike from Chrome?** Two independent community web games use Web Bluetooth against `FPDRP30`, which strongly suggests it works. [code exists] I found **no explicit user report** naming Mac or Windows and confirming a successful connection. [unknown]
- The web apps call `requestDevice({acceptAllDevices:true, optionalServices:[…]})`, so the user picks the bike from a list of all nearby devices.
- Web Bluetooth runs one GATT operation at a time, so chain calls with `await`. [reported] WebBluetoothCG: "Some Bluetooth GATT operations can't be run in parallel yet".

---

## 5. Feasibility and gaps

**Feasible: yes, very likely.** The full read path is documented twice and matches on a captured packet. A first game needs only:
1. Connect.
2. Subscribe to FFF1.
3. Decrypt, check, unscramble and parse.
4. Optionally read FFF1 once at start to get the current state.

LEDs are optional and need the write path.

**Still unknown or worth checking on the real bike:**
- That Doug's specific unit advertises as `FPDRP30` and exposes service `E2BCFFF0-…`.
- The odometer's unit.
- How often notifications arrive, and whether speed drops to 0 promptly when the rider stops.
- Whether the error-flag packets actually show up.
- Whether Bluefy on the iPad, the main screen, delivers the bike's notifications the same way Chrome does.
- LED writes from a browser have not been shown by any web source. Both web games only read.

**Pedal Racer's light commands (ticket #15): built, not yet tried on the real bike.**
- At the Finish celebration the game sends `09 3F` (flash all four lights, fast) to FFF2. On "Ride again?" or home it sends `09 00` (stop flashing). The code is in `src/bike-lights.js`.
- The encoding is tested against the captured commands `09 2C` and `09 21`, the permutation above, and Node's own AES as an independent check. Only FFF2 is written; nothing ever touches FFF6.
- It only sends after at least one FFF1 packet has arrived, using that packet's rolling key.
- If a write fails, the game logs a warning to the console and the celebration carries on.
- **Result on the real bike: unverified.** Whether the lights flash from Bluefy (iPad) and from Chrome (Mac) still needs checking. When Doug tries it, record the result here: lights flashed yes/no, in which browser, and any console warning.

**What Doug could check with nRF Connect on the iPad (optional, mostly confirmatory):**
1. Turn the bike on and scan. Confirm the name `FPDRP30` and the advertised service `E2BCFFF0-39B2-A193-C63C-8EF1BB786D54`.
2. Connect and list the services. Confirm `FFF1`–`FFF6` under `E2BCFFF0`.
3. Enable notifications on `FFF1`. Pedal, steer, and press each button and joystick direction. Screenshot a few raw 16-byte values. They will look like random bytes because they are encrypted, but our decoder can check them.
4. Note whether values arrive only on change.

A simpler first test: open https://daltbrit5.github.io/adventure-club/ in Chrome on the laptop, click "Connect bike", pick FPDRP30, and see whether pedaling and steering move the game.
