import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  Button,
  ButtonLink,
  Checkbox,
  Chip,
  NumberField,
  Segmented,
  Select,
  Sheet,
  Switch,
  TextField,
} from "./index";

afterEach(() => {
  cleanup();
});

describe("shared/ui native HTML primitives", () => {
  it("renders Button as a native button with click & loading states", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { rerender } = render(<Button onClick={onClick}>New visit</Button>);

    const button = screen.getByRole("button", { name: "New visit" });
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);

    rerender(<Button loading>Sending</Button>);
    expect(screen.getByRole("button", { name: "Sending" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Sending" })).toHaveAttribute("aria-busy", "true");
  });

  it("renders ButtonLink as a native anchor element", () => {
    render(
      <ButtonLink href="https://oauth.telegram.org/auth?bot_id=123" fullWidth>
        Continue with Telegram
      </ButtonLink>,
    );
    const link = screen.getByRole("link", { name: "Continue with Telegram" });
    expect(link).toHaveAttribute("href", "https://oauth.telegram.org/auth?bot_id=123");
  });

  it("associates TextField label, error state, and description", async () => {
    const user = userEvent.setup();
    render(<TextField label="Store name" error="Required field" />);

    const input = screen.getByLabelText("Store name");
    await user.type(input, "Sumber Roxy");
    expect(input).toHaveValue("Sumber Roxy");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Required field");
  });

  it("uses numeric inputMode on NumberField with unit suffix", () => {
    render(<NumberField label="Sold per month" unit="pcs" defaultValue="180" />);

    const input = screen.getByLabelText("Sold per month");
    expect(input).toHaveAttribute("inputmode", "numeric");
    expect(input).toHaveAttribute("pattern", "[0-9]*");
    expect(input).toHaveValue("180");
    expect(screen.getByText("pcs")).toBeInTheDocument();
  });

  it("changes value on native Select", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Select
        label="Language"
        value="en"
        onChange={onChange}
        options={[
          { value: "en", label: "English" },
          { value: "id", label: "Bahasa Indonesia" },
          { value: "ru", label: "Русский" },
        ]}
      />,
    );

    const select = screen.getByLabelText("Language");
    await user.selectOptions(select, "ru");
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it("toggles Switch with native role=switch", async () => {
    const user = userEvent.setup();
    render(<Switch label="Multibrand store" description="Turned on automatically" />);

    const toggle = screen.getByRole("switch", { name: /Multibrand store/ });
    expect(toggle).not.toBeChecked();
    await user.click(toggle);
    expect(toggle).toBeChecked();
  });

  it("toggles Checkbox and Chip natively", async () => {
    const user = userEvent.setup();
    render(
      <div>
        <Checkbox label="The seller agreed" />
        <Chip label="Samsung" />
      </div>,
    );

    const cb = screen.getByRole("checkbox", { name: "The seller agreed" });
    const chip = screen.getByRole("checkbox", { name: "Samsung" });
    await user.click(cb);
    await user.click(chip);
    expect(cb).toBeChecked();
    expect(chip).toBeChecked();
  });

  it("selects options in Segmented radio group", async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <Segmented
        legend="Who told you?"
        value="owner"
        onChange={onChange}
        options={[
          { value: "owner", label: "Owner" },
          { value: "staff", label: "Staff" },
        ]}
      />,
    );

    expect(screen.getByRole("radio", { name: "Owner" })).toBeChecked();
    await user.click(screen.getByRole("radio", { name: "Staff" }));
    expect(onChange).toHaveBeenCalledWith("staff");
  });

  it("opens and closes native dialog Sheet", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Sheet open onClose={onClose} title="Ask before recording">
        <p>Read this aloud.</p>
      </Sheet>,
    );

    expect(screen.getByText("Ask before recording")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Close" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
