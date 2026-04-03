import { nanoid } from "nanoid";

import type { JourneyState } from "../shared/contracts";

const journeys = new Map<string, JourneyState>();
const tokens = new Map<string, { journeyId: string; expiresAt: number }>();

const HANDOFF_TTL_MS = 10 * 60 * 1000;

export function saveJourney(state: JourneyState) {
  journeys.set(state.journeyId, state);
}

export function getJourney(journeyId: string) {
  return journeys.get(journeyId);
}

export function saveHandoffToken(token: string, journeyId: string) {
  tokens.set(token, {
    journeyId,
    expiresAt: Date.now() + HANDOFF_TTL_MS
  });
}

export function createHandoffToken() {
  return `ICN-${nanoid(8)}`;
}

export function resolveHandoffToken(token: string) {
  const record = tokens.get(token);

  if (!record) {
    return null;
  }

  if (record.expiresAt <= Date.now()) {
    tokens.delete(token);
    return null;
  }

  return journeys.get(record.journeyId) ?? null;
}
