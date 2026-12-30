/**
 * The clock of the server, counted on by the clock of this device. The Back button can show an older page
 * again. Its time is not new, so it does not set this clock back.
 */
export function createServerClock(deviceTime = Date.now) {
  let newest = { serverTime: 0, arrivedAt: 0 };
  return {
    set(serverTime: number) {
      if (serverTime > newest.serverTime) newest = { serverTime, arrivedAt: deviceTime() };
    },
    now: () => newest.serverTime + deviceTime() - newest.arrivedAt,
  };
}
