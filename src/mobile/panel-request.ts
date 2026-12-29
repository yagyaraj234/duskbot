import type { AppState, Bot } from "@/state/store";
import type { MobileSheet } from "./sheets";

type Requests = Pick<AppState, "botSettingsRequest" | "computerTabRequest">;
type PanelState = Requests & Pick<AppState, "settingsOpen" | "selectedId" | "signInFocus" | "botSettingsSection"> & {
  bots: readonly Pick<Bot, "id" | "hidden">[];
};

export function requestedPanelSheet(
  previous: Requests,
  state: PanelState,
  shownChat: string | null,
  lastBrowserSignIn: number,
): Extract<MobileSheet, { kind: "profile" | "computer" }> | null {
  const computer = state.computerTabRequest !== previous.computerTabRequest;
  const named = state.botSettingsRequest !== previous.botSettingsRequest;
  if ((!computer && !named) || !state.settingsOpen) return null;
  if (computer) {
    const focus = state.signInFocus;
    if (focus?.place === "browser" && (!focus.consumed || lastBrowserSignIn === focus.requestId)) return null;
    const botId = (focus && !focus.consumed ? focus.botId : null) ?? (state.selectedId || shownChat);
    return botId ? { kind: "computer", botId } : null;
  }
  const id = state.selectedId;
  if (!state.bots.some((bot) => bot.id === id && !bot.hidden)) return null;
  if (state.botSettingsSection === "computer") return { kind: "computer", botId: id };
  return {
    kind: "profile",
    id,
    ...(state.botSettingsSection === "model" ? { modelRequest: state.botSettingsRequest } : {}),
  };
}
