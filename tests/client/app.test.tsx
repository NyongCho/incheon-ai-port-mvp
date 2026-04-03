import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import App from "../../src/client/App";

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("App", () => {
  it("renders the mobile departure form by default", () => {
    render(<App />);

    expect(screen.getByLabelText("항공편 번호")).toBeTruthy();
    expect(screen.getByRole("button", { name: "여정 만들기" })).toBeTruthy();
  });

  it("switches the shell copy to English", () => {
    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(screen.getByLabelText("Flight number")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create journey" })).toBeTruthy();
  });

  it("relocalizes existing departure cards when the language toggles", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        journeyId: "journey-1",
        tripMode: "departure",
        language: "ko",
        terminal: "T2",
        cards: [
          {
            id: "depart-1",
            kind: "prep",
            title: "출발 준비",
            body: "권장 출발 시각과 터미널을 먼저 확인하세요."
          },
          {
            id: "depart-2",
            kind: "parking",
            title: "주차 이동",
            body: "장기주차장 후 셔틀 이동 추천",
            etaMinutes: 8
          },
          {
            id: "depart-3",
            kind: "move",
            title: "체크인장 이동",
            body: "체크인 H 구역으로 이동하세요.",
            mapRoute: {
              originLabel: "입구",
              destinationLabel: "체크인 H",
              segments: ["up", "right"]
            }
          }
        ]
      })
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "여정 만들기" }));

    expect(await screen.findByRole("heading", { name: "출발 준비" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(await screen.findByRole("heading", { name: "Departure prep" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Parking move" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Move to check-in" })).toBeTruthy();
    expect(screen.getByText("Head to check-in zone H.")).toBeTruthy();
  });

  it("renders the kiosk view for the kiosk route", () => {
    window.history.replaceState({}, "", "/kiosk");

    render(<App />);

    expect(
      screen.getByRole("heading", { name: "현장 안내포인트" })
    ).toBeTruthy();
  });

  it("shows a loading state while the arrival guide is being fetched", () => {
    window.history.replaceState({}, "", "/arrival");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(
        () =>
          new Promise(() => {
            return undefined;
          })
      )
    );

    render(<App />);

    expect(screen.getByText("도착 안내를 불러오는 중입니다.")).toBeTruthy();
  });

  it("renders the arrival-lite view for the arrival route", async () => {
    window.history.replaceState({}, "", "/arrival");

    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        journeyId: "arrival-0",
        tripMode: "arrival-lite",
        language: "ko",
        terminal: "T2",
        cards: []
      })
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(screen.getByRole("heading", { name: "도착 후 빠른 안내" })).toBeTruthy();
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  it("loads arrival-lite action cards on the arrival route", async () => {
    window.history.replaceState({}, "", "/arrival");

    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        journeyId: "arrival-1",
        tripMode: "arrival-lite",
        language: "ko",
        terminal: "T2",
        cards: [
          {
            id: "baggage",
            kind: "arrival",
            title: "수하물 찾기",
            body: "먼저 수하물을 찾으세요."
          },
          {
            id: "exit",
            kind: "arrival",
            title: "출구 이동",
            body: "공용 도착장 표지판을 따라 이동하세요."
          },
          {
            id: "transport",
            kind: "arrival",
            title: "지상교통 확인",
            body: "버스나 철도 이동 수단을 확인하세요."
          }
        ]
      })
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    expect(await screen.findByRole("heading", { name: "수하물 찾기" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "출구 이동" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "지상교통 확인" })).toBeTruthy();
  });

  it("shows recovery guidance for an invalid kiosk token", async () => {
    window.history.replaceState({}, "", "/kiosk?token=expired");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 404,
        json: async () => ({
          error: "token_invalid_or_expired",
          message: "Invalid token"
        })
      })
    );

    render(<App />);

    expect(
      await screen.findByText("토큰이 유효하지 않거나 만료되었습니다.")
    ).toBeTruthy();
    expect(
      screen.getByText("모바일에서 새 토큰을 발급받아 다시 입력하세요.")
    ).toBeTruthy();
  });

  it("shows returned action cards after submit", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      json: async () => ({
        journeyId: "journey-1",
        tripMode: "departure",
        language: "ko",
        terminal: "T2",
        cards: [
          {
            id: "depart-1",
            kind: "prep",
            title: "출발 준비",
            body: "권장 출발 시각과 터미널을 먼저 확인하세요."
          }
        ]
      })
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "여정 만들기" }));

    expect(await screen.findByRole("heading", { name: "출발 준비" })).toBeTruthy();
    expect(
      screen.getByText("권장 출발 시각과 터미널을 먼저 확인하세요.")
    ).toBeTruthy();

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
  });

  it("shows a validation error for empty flight number", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 400,
      json: async () => ({
        error: "validation_error",
        fields: {
          flightNo: "Too small: expected string to have >=2 characters"
        }
      })
    });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.change(screen.getByLabelText("항공편 번호"), {
      target: { value: "" }
    });
    fireEvent.click(screen.getByRole("button", { name: "여정 만들기" }));

    expect(await screen.findByText("항공편 번호를 확인하세요.")).toBeTruthy();
  });

  it("continues a planned journey on the kiosk with a mini-map", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          journeyId: "journey-1",
          tripMode: "departure",
          language: "ko",
          terminal: "T2",
          cards: [
            {
              id: "depart-1",
              kind: "prep",
              title: "출발 준비",
              body: "권장 출발 시각과 터미널을 먼저 확인하세요."
            },
            {
              id: "depart-3",
              kind: "move",
              title: "체크인장 이동",
              body: "체크인 H 구역으로 이동하세요.",
              mapRoute: {
                originLabel: "입구",
                destinationLabel: "체크인 H",
                segments: ["up", "right"]
              }
            }
          ]
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          token: "ICN-journe",
          qrText: "data:image/png;base64,token"
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          journeyId: "journey-1",
          tripMode: "departure",
          language: "ko",
          terminal: "T2",
          cards: [
            {
              id: "depart-3",
              kind: "move",
              title: "체크인장 이동",
              body: "체크인 H 구역으로 이동하세요.",
              mapRoute: {
                originLabel: "입구",
                destinationLabel: "체크인 H",
                segments: ["up", "right"]
              }
            }
          ]
        })
      });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "여정 만들기" }));
    expect(await screen.findByRole("heading", { name: "출발 준비" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "안내포인트로 이어받기" }));
    expect(await screen.findByText("ICN-journe")).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: "현장 안내" }));

    expect(await screen.findByRole("heading", { name: "체크인장 이동" })).toBeTruthy();
    expect(
      screen.getByLabelText("입구 to 체크인 H")
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "English" }));

    expect(await screen.findByRole("heading", { name: "Move to check-in" })).toBeTruthy();
    expect(screen.getByLabelText("Entrance to Check-in H")).toBeTruthy();
  });

  it("falls back to text-only guidance when a kiosk card has no map route", async () => {
    window.history.replaceState({}, "", "/kiosk?token=ICN-text");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        status: 200,
        json: async () => ({
          journeyId: "journey-text",
          tripMode: "departure",
          language: "ko",
          terminal: "T2",
          cards: [
            {
              id: "depart-3",
              kind: "move",
              title: "체크인장 이동",
              body: "체크인 H 구역으로 이동하세요."
            }
          ]
        })
      })
    );

    render(<App />);

    expect(await screen.findByRole("heading", { name: "체크인장 이동" })).toBeTruthy();
    expect(screen.getByText("지도 경로 없이도 안내를 계속할 수 있습니다.")).toBeTruthy();
  });

  it("shows a staffed fallback summary from the kiosk issue buttons", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          journeyId: "journey-1",
          tripMode: "departure",
          language: "ko",
          terminal: "T2",
          cards: [
            {
              id: "depart-1",
              kind: "prep",
              title: "출발 준비",
              body: "권장 출발 시각과 터미널을 먼저 확인하세요."
            }
          ]
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          token: "ICN-journe",
          qrText: "data:image/png;base64,token"
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          journeyId: "journey-1",
          tripMode: "departure",
          language: "ko",
          terminal: "T2",
          cards: [
            {
              id: "depart-3",
              kind: "move",
              title: "체크인장 이동",
              body: "체크인 H 구역으로 이동하세요."
            }
          ]
        })
      })
      .mockResolvedValueOnce({
        status: 200,
        json: async () => ({
          reason: "special_baggage",
          summary: "특수수하물 문의로 현장 직원 연결이 필요합니다.",
          suggestedDesk: "특수수하물 안내데스크"
        })
      });

    vi.stubGlobal("fetch", fetchMock);

    render(<App />);

    fireEvent.click(screen.getByRole("button", { name: "여정 만들기" }));
    expect(await screen.findByRole("heading", { name: "출발 준비" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "안내포인트로 이어받기" }));
    expect(await screen.findByText("ICN-journe")).toBeTruthy();

    fireEvent.click(screen.getByRole("link", { name: "현장 안내" }));
    expect(await screen.findByRole("heading", { name: "체크인장 이동" })).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /특수수하물/i }));

    expect(
      await screen.findByText("특수수하물 문의로 현장 직원 연결이 필요합니다.")
    ).toBeTruthy();
    expect(screen.getByText("특수수하물 안내데스크")).toBeTruthy();
  });
});
