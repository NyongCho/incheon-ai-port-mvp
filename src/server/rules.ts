import { nanoid } from "nanoid";

import type {
  ActionCard,
  EscalationIssue,
  JourneyInput,
  JourneyState,
  Language
} from "../shared/contracts";
import { defaultFixtures } from "./fixtures";

type FlightFixture =
  (typeof defaultFixtures)["flights"][keyof (typeof defaultFixtures)["flights"]];

export function routeEscalation(issue: EscalationIssue, language: Language = "ko") {
  const isEnglish = language === "en";

  if (issue === "special_baggage") {
    return isEnglish ? "Special baggage desk" : "특수수하물 안내데스크";
  }

  if (issue === "lost_item") {
    return isEnglish ? "Lost and found desk" : "유실물 안내데스크";
  }

  return isEnglish ? "General help desk" : "종합안내데스크";
}

function buildDepartureCards(
  input: JourneyInput,
  flight: FlightFixture
): ActionCard[] {
  const isEnglish = input.language === "en";

  return [
    {
      id: "depart-1",
      kind: "prep",
      title: isEnglish ? "Departure prep" : "출발 준비",
      body: isEnglish
        ? "Confirm the recommended departure time and terminal before leaving home."
        : "권장 출발 시각과 터미널을 먼저 확인하세요."
    },
    {
      id: "depart-2",
      kind: "parking",
      title: isEnglish ? "Parking move" : "주차 이동",
      body: isEnglish
        ? "Use long-term parking, then take the shuttle to the terminal."
        : flight.parkingHint,
      etaMinutes: flight.departureEtaMinutes
    },
    {
      id: "depart-3",
      kind: "move",
      title: isEnglish ? "Move to check-in" : "체크인장 이동",
      body: isEnglish
        ? `Head to check-in zone ${flight.checkInZone}.`
        : `체크인 ${flight.checkInZone} 구역으로 이동하세요.`,
      mapRoute: {
        originLabel: isEnglish ? "Entrance" : "입구",
        destinationLabel: isEnglish
          ? `Check-in ${flight.checkInZone}`
          : `체크인 ${flight.checkInZone}`,
        segments: ["up", "right"]
      }
    }
  ];
}

function buildArrivalLiteCards(input: JourneyInput): ActionCard[] {
  const isEnglish = input.language === "en";

  return [
    {
      id: "baggage",
      kind: "arrival",
      title: isEnglish ? "Baggage claim" : "수하물 찾기",
      body: isEnglish
        ? "Pick up baggage first."
        : "먼저 수하물을 찾으세요."
    },
    {
      id: "exit",
      kind: "arrival",
      title: isEnglish ? "Exit" : "출구 이동",
      body: isEnglish
        ? "Follow signs to public arrivals."
        : "공용 도착장 표지판을 따라 이동하세요."
    },
    {
      id: "transport",
      kind: "arrival",
      title: isEnglish ? "Ground transport" : "지상교통 확인",
      body: isEnglish
        ? "Check bus or rail options."
        : "버스나 철도 이동 수단을 확인하세요."
    }
  ];
}

export function buildJourneyState(
  input: JourneyInput,
  fixtures = defaultFixtures
): JourneyState {
  const flight = fixtures.flights[input.flightNo as keyof typeof fixtures.flights];

  if (!flight) {
    throw new Error("flight_not_found");
  }

  const cards =
    input.tripMode === "arrival-lite"
      ? buildArrivalLiteCards(input)
      : buildDepartureCards(input, flight);

  return {
    journeyId: nanoid(),
    tripMode: input.tripMode,
    language: input.language,
    terminal: flight.terminal,
    cards
  };
}
