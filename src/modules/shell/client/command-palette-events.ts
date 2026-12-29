export const OPEN_COMMAND_PALETTE_EVENT = "open-command-palette";

/** Opens the palette from anywhere, such as a search button. */
export function openCommandPalette(): void {
  window.dispatchEvent(new Event(OPEN_COMMAND_PALETTE_EVENT));
}
