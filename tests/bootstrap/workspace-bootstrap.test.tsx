import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

import { render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

afterEach(() => {
  cleanup();
});

describe("workspace bootstrap", () => {
  it("provides the Vite HTML entrypoint", () => {
    const htmlPath = resolve(process.cwd(), "index.html");

    expect(existsSync(htmlPath)).toBe(true);

    const html = readFileSync(htmlPath, "utf8");

    expect(html).toContain('<div id="root"></div>');
    expect(html).toContain('/src/client/main.tsx');
  });

  it("renders the bootstrap client shell", async () => {
    const { App } = await import("../../src/client/App");

    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: "AI Port MVP"
      })
    ).toBeTruthy();
    expect(screen.getByText(/여정 맥락/i)).toBeTruthy();
    expect(screen.getByRole("button", { name: "English" })).toBeTruthy();
  });

  it("creates the API shell with a health contract", async () => {
    const { createApp, healthResponse } = await import("../../src/server/index");
    const app = createApp();

    expect(typeof app).toBe("function");
    expect(healthResponse).toEqual({ status: "ok" });
  });
});
