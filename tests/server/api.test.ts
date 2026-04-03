import request from "supertest";
import { describe, expect, it } from "vitest";

import { createApp } from "../../src/server/index";

describe("API boundary", () => {
  it("returns 200 and a journey state for valid /api/plan", async () => {
    const app = createApp();

    const response = await request(app).post("/api/plan").send({
      tripMode: "departure",
      flightNo: "KE721",
      partyType: "family",
      transportMode: "car",
      withChild: true,
      language: "ko"
    });

    expect(response.status).toBe(200);
    expect(response.body.journeyId).toBeTypeOf("string");
    expect(response.body.terminal).toBe("T2");
    expect(response.body.cards).toHaveLength(3);
  });

  it("returns 400 with validation details for invalid /api/plan payload", async () => {
    const app = createApp();

    const response = await request(app).post("/api/plan").send({ flightNo: "" });

    expect(response.status).toBe(400);
    expect(response.body.error).toBe("validation_error");
    expect(response.body.fields).toBeTypeOf("object");
  });

  it("returns 404 for invalid handoff token", async () => {
    const app = createApp();

    const response = await request(app).get("/api/handoff/badtoken");

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("token_invalid_or_expired");
  });

  it("returns 404 when creating a handoff for a missing journey", async () => {
    const app = createApp();

    const response = await request(app)
      .post("/api/handoff")
      .send({ journeyId: "missing-journey" });

    expect(response.status).toBe(404);
    expect(response.body.error).toBe("journey_not_found");
  });

  it("creates a handoff token and resolves the stored journey", async () => {
    const app = createApp();

    const planResponse = await request(app).post("/api/plan").send({
      tripMode: "departure",
      flightNo: "KE721",
      partyType: "family",
      transportMode: "car",
      withChild: true,
      language: "ko"
    });

    const handoffResponse = await request(app)
      .post("/api/handoff")
      .send({ journeyId: planResponse.body.journeyId });

    expect(handoffResponse.status).toBe(200);
    expect(handoffResponse.body.token).toMatch(/^ICN-/);
    expect(handoffResponse.body.qrText).toContain("data:image/png");

    const kioskResponse = await request(app).get(
      `/api/handoff/${handoffResponse.body.token}`
    );

    expect(kioskResponse.status).toBe(200);
    expect(kioskResponse.body.journeyId).toBe(planResponse.body.journeyId);
    expect(kioskResponse.body.cards[2].mapRoute.destinationLabel).toContain("체크인");
  });

  it("returns an escalation summary for a stored journey", async () => {
    const app = createApp();

    const planResponse = await request(app).post("/api/plan").send({
      tripMode: "departure",
      flightNo: "KE721",
      partyType: "family",
      transportMode: "car",
      withChild: true,
      language: "ko"
    });

    const response = await request(app).post("/api/escalation").send({
      journeyId: planResponse.body.journeyId,
      issue: "special_baggage"
    });

    expect(response.status).toBe(200);
    expect(response.body.reason).toBe("special_baggage");
    expect(response.body.summary).toContain("직원");
    expect(response.body.suggestedDesk).toContain("수하물");
  });
});
