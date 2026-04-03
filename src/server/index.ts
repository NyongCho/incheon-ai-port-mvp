import express from "express";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

import { journeyInputSchema, escalationIssueSchema } from "../shared/contracts";
import { summarizeEscalation } from "./llm";
import { buildJourneyState, routeEscalation } from "./rules";
import {
  createHandoffToken,
  getJourney,
  resolveHandoffToken,
  saveHandoffToken,
  saveJourney
} from "./store";

const DEFAULT_PORT = 4000;
export const healthResponse = { status: "ok" } as const;

function buildValidationFields(issues: Array<{ path: PropertyKey[]; message: string }>) {
  return Object.fromEntries(
    issues.map((issue) => [String(issue.path[0] ?? "root"), issue.message])
  );
}

export function createApp() {
  const app = express();

  app.use(express.json());

  app.get("/api/health", (_request, response) => {
    response.json(healthResponse);
  });

  app.post("/api/plan", (request, response) => {
    const parsed = journeyInputSchema.safeParse(request.body);

    if (!parsed.success) {
      return response.status(400).json({
        error: "validation_error",
        fields: buildValidationFields(parsed.error.issues)
      });
    }

    try {
      const state = buildJourneyState(parsed.data);
      saveJourney(state);

      return response.json(state);
    } catch (error) {
      if (error instanceof Error && error.message === "flight_not_found") {
        return response.status(404).json({
          error: "flight_not_found",
          message: "Flight fixture was not found."
        });
      }

      return response.status(500).json({
        error: "internal_error",
        message: "Unexpected planning error."
      });
    }
  });

  app.post("/api/handoff", async (request, response) => {
    const journeyId =
      typeof request.body?.journeyId === "string" ? request.body.journeyId : "";
    const journey = getJourney(journeyId);

    if (!journey) {
      return response.status(404).json({ error: "journey_not_found" });
    }

    const token = createHandoffToken();
    saveHandoffToken(token, journey.journeyId);
    const qrText = await QRCode.toDataURL(token);

    return response.json({ token, qrText });
  });

  app.get("/api/handoff/:token", (request, response) => {
    const journey = resolveHandoffToken(request.params.token);

    if (!journey) {
      return response.status(404).json({
        error: "token_invalid_or_expired",
        message: "Invalid token"
      });
    }

    return response.json(journey);
  });

  app.post("/api/escalation", (request, response) => {
    const journeyId =
      typeof request.body?.journeyId === "string" ? request.body.journeyId : "";
    const issueParsed = escalationIssueSchema.safeParse(request.body?.issue);
    const journey = getJourney(journeyId);

    if (!journey) {
      return response.status(404).json({ error: "journey_not_found" });
    }

    const issue = issueParsed.success ? issueParsed.data : "urgent_help";

    return response.json({
      reason: issue,
      summary: summarizeEscalation(issue, journey.language),
      suggestedDesk: routeEscalation(issue, journey.language)
    });
  });

  return app;
}

export function startServer(port = DEFAULT_PORT) {
  const app = createApp();

  return app.listen(port, () => {
    console.log(`AI Port API listening on http://127.0.0.1:${port}`);
  });
}

const entryFile = process.argv[1];
const isEntrypoint =
  typeof entryFile === "string" &&
  fileURLToPath(import.meta.url) === resolve(entryFile);

if (isEntrypoint) {
  startServer();
}
