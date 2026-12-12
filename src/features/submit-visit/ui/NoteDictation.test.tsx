import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { NoteDictation } from "./NoteDictation";

vi.mock("next-intl", () => ({
  useLocale: () => "id",
  useTranslations: () => (key: string) => key,
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it("keeps the normal text field free of speech controls when unavailable", () => {
  render(<NoteDictation active={false} disabled={false} onText={vi.fn()} onActive={vi.fn()} />);
  expect(screen.queryByRole("button")).toBeNull();
});
it("dictates in the current locale and finishes capture before sending", async () => {
  const active = vi.fn(),
    text = vi.fn();
  class Speech {
    lang = "";
    onresult = vi.fn();
    onend = vi.fn();
    start() {
      expect(this.lang).toBe("id-ID");
      this.onresult({ results: [[{ transcript: "  Lantai dua  " }]] });
      this.onend();
    }
  }
  vi.stubGlobal("webkitSpeechRecognition", Speech);
  render(<NoteDictation active={false} disabled={false} onText={text} onActive={active} />);
  await userEvent.click(screen.getByRole("button"));
  expect(text).toHaveBeenCalledWith("Lantai dua");
  expect(active.mock.calls).toEqual([[true], [false]]);
});
it("lets agents type again after a blocked microphone", async () => {
  vi.stubGlobal(
    "SpeechRecognition",
    class {
      start() {
        throw Error("denied");
      }
    },
  );
  const active = vi.fn(),
    text = vi.fn();
  render(<NoteDictation active={false} disabled={false} onText={text} onActive={active} />);
  await userEvent.click(screen.getByRole("button"));
  expect(screen.getByRole("status").textContent).toBe("dictationFailed");
  expect(active).toHaveBeenLastCalledWith(false);
  expect(text).not.toHaveBeenCalled();
});
