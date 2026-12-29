// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";
import { openBotSettings } from "@/components/bot-panel/panel-link";
import { initialState, reducer, type AppState, type Bot } from "@/state/store";
import { requestedPanelSheet } from "./panel-request";

const bot = (id: string): Bot => ({
  id, threadId: "thread-" + id, name: id, title: "", description: "", notifications: true,
  color: "green", unread: false, messages: [], modelSelection: { instanceId: "claude", model: "sonnet" },
});
const start = (): AppState => ({ ...initialState, selectedId: "scout", bots: [bot("scout"), bot("quill")] });

describe("the phone routes named settings requests", () => {
  it("opens Choose model from Switch AI for the requested bot and follows repeated requests", () => {
    const before = start();
    let state = before;
    const dispatch = (action: Parameters<typeof reducer>[1]) => { state = reducer(state, action); };
    openBotSettings(dispatch, "model", { botId: "quill" });
    expect(state).toMatchObject({ settingsOpen: true, selectedId: "quill", botSettingsSection: "model" });
    expect(requestedPanelSheet(before, state, "scout", 0)).toEqual({ kind: "profile", id: "quill", modelRequest: 1 });
    expect(requestedPanelSheet(state, state, "scout", 0)).toBeNull();
    const first = state;
    openBotSettings(dispatch, "model", { botId: "quill" });
    expect(requestedPanelSheet(first, state, "scout", 0)).toEqual({ kind: "profile", id: "quill", modelRequest: 2 });
    const closed = reducer(state, { type: "toggleSettings", open: false });
    expect(requestedPanelSheet(state, closed, "quill", 0)).toBeNull();
    const ordinary = reducer(closed, { type: "toggleSettings", open: true, botId: "quill" });
    expect(requestedPanelSheet(closed, ordinary, "quill", 0)).toBeNull();
  });

  it("opens a folder or other linked section without opening the Choose model page", () => {
    const before = start();
    let state = before;
    openBotSettings((action) => { state = reducer(state, action); }, "access", { botId: "quill", page: "folder" });
    expect(requestedPanelSheet(before, state, "scout", 0)).toEqual({ kind: "profile", id: "quill" });
    expect(state.botSettingsSection).toBe("access");
  });

  it("ignores missing and hidden bot requests", () => {
    const first = start();
    const before = { ...first, bots: [...first.bots, { ...bot("hidden"), hidden: true }] };
    for (const botId of ["missing", "hidden"]) {
      const after = reducer(before, { type: "toggleSettings", open: true, section: "model", botId });
      expect(after).toBe(before);
      expect(requestedPanelSheet(before, after, "scout", 0)).toBeNull();
    }
  });

  it("retains Computer and does not replace a browser sign-in takeover with a panel", () => {
    const before = start();
    const computer = reducer(before, { type: "toggleComputer", open: true, botId: "quill" });
    expect(requestedPanelSheet(before, computer, "scout", 0)).toEqual({ kind: "computer", botId: "quill" });
    const openedSignIn = (place: "browser" | "cloud") => reducer(before, {
      type: "openSignIn", botId: "quill", messageId: "m1", url: "https://example.invalid", site: "Example", place,
    });
    const browser = openedSignIn("browser");
    expect(requestedPanelSheet(before, browser, "scout", 0)).toBeNull();
    const consumed = reducer(browser, { type: "signInFocusConsumed", requestId: browser.signInFocus!.requestId });
    expect(requestedPanelSheet(before, consumed, "scout", browser.signInFocus!.requestId)).toBeNull();
    expect(requestedPanelSheet(before, openedSignIn("cloud"), "scout", 0)).toEqual({ kind: "computer", botId: "quill" });
  });
});
