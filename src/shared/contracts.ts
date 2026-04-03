import { z } from "zod";

export const tripModeSchema = z.enum(["departure", "arrival-lite"]);
export const languageSchema = z.enum(["ko", "en"]);
export const terminalSchema = z.enum(["T1", "T2"]);
export const partyTypeSchema = z.enum(["solo", "family"]);
export const transportModeSchema = z.enum(["car", "transit"]);

export const journeyInputSchema = z.object({
  tripMode: tripModeSchema,
  flightNo: z.string().min(2),
  terminalHint: terminalSchema.optional(),
  partyType: partyTypeSchema,
  transportMode: transportModeSchema,
  withChild: z.boolean(),
  language: languageSchema
});

export const mapRouteSchema = z.object({
  originLabel: z.string(),
  destinationLabel: z.string(),
  segments: z.array(z.enum(["up", "down", "left", "right"]))
});

export const actionCardSchema = z.object({
  id: z.string(),
  kind: z.enum(["prep", "move", "parking", "facility", "arrival", "fallback"]),
  title: z.string(),
  body: z.string(),
  etaMinutes: z.number().int().positive().optional(),
  ctaLabel: z.string().optional(),
  mapRoute: mapRouteSchema.optional()
});

export const journeyStateSchema = z.object({
  journeyId: z.string(),
  tripMode: tripModeSchema,
  language: languageSchema,
  terminal: terminalSchema,
  cards: z.array(actionCardSchema),
  handoffToken: z.string().optional()
});

export const escalationIssueSchema = z.enum([
  "lost_item",
  "special_baggage",
  "urgent_help"
]);

export const escalationSummarySchema = z.object({
  reason: z.string(),
  summary: z.string(),
  suggestedDesk: z.string()
});

export type TripMode = z.infer<typeof tripModeSchema>;
export type Language = z.infer<typeof languageSchema>;
export type Terminal = z.infer<typeof terminalSchema>;
export type JourneyInput = z.infer<typeof journeyInputSchema>;
export type ActionCard = z.infer<typeof actionCardSchema>;
export type JourneyState = z.infer<typeof journeyStateSchema>;
export type EscalationIssue = z.infer<typeof escalationIssueSchema>;
export type EscalationSummary = z.infer<typeof escalationSummarySchema>;
