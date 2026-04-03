import { describe, expect, it } from "vitest";

import { journeyInputSchema } from "../../src/shared/contracts";
import { buildJourneyState, routeEscalation } from "../../src/server/rules";

describe("buildJourneyState", () => {
  it("builds departure cards for family car trip", () => {
    const state = buildJourneyState({
      tripMode: "departure",
      flightNo: "KE721",
      partyType: "family",
      transportMode: "car",
      withChild: true,
      language: "ko"
    });

    expect(state.cards.length).toBeGreaterThan(2);
    expect(state.terminal).toBe("T2");
  });

  it("builds arrival-lite cards", () => {
    const state = buildJourneyState({
      tripMode: "arrival-lite",
      flightNo: "KE721",
      partyType: "solo",
      transportMode: "transit",
      withChild: false,
      language: "en"
    });

    expect(state.cards[0].kind).toBe("arrival");
  });

  it("throws not_found for unknown flights", () => {
    expect(() =>
      buildJourneyState({
        tripMode: "departure",
        flightNo: "ZZ999",
        partyType: "solo",
        transportMode: "car",
        withChild: false,
        language: "ko"
      })
    ).toThrowError(/flight_not_found/);
  });

  it("routes special baggage to staffed desk", () => {
    expect(routeEscalation("special_baggage")).toContain("수하물");
  });

  it("routes escalation desks in english when requested", () => {
    expect(routeEscalation("lost_item", "en")).toContain("Lost");
  });

  it("rejects unsupported language at the schema boundary", () => {
    const parsed = journeyInputSchema.safeParse({
      tripMode: "departure",
      flightNo: "KE721",
      partyType: "solo",
      transportMode: "car",
      withChild: false,
      language: "ja"
    });

    expect(parsed.success).toBe(false);
  });
});
