import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import {
  BrowserRouter,
  NavLink,
  Route,
  Routes,
  useLocation,
  useSearchParams
} from "react-router-dom";

import type {
  ActionCard,
  EscalationIssue,
  EscalationSummary,
  JourneyInput,
  JourneyState,
  Language
} from "../shared/contracts";

const copy = {
  ko: {
    appName: "AI Port MVP",
    subtitle: "모바일 준비부터 현장 안내포인트까지 여정 맥락을 연결하는 MVP",
    navMobile: "사전 준비",
    navKiosk: "현장 안내",
    navArrival: "도착 안내",
    toggle: "English",
    mobileTitle: "모바일 사전 준비",
    mobileDescription: "집에서 출발 전 필요한 핵심 정보를 먼저 정리합니다.",
    flightNo: "항공편 번호",
    partyType: "이용 형태",
    transportMode: "공항 이동 방식",
    family: "가족 동반",
    solo: "혼자 이동",
    car: "자가용",
    transit: "대중교통",
    mobileEmpty: "항공편 번호를 입력하면 사전 준비 카드를 바로 만듭니다.",
    mobileLoading: "여정을 정리하는 중입니다.",
    submit: "여정 만들기",
    handoff: "안내포인트로 이어받기",
    handoffToken: "이어받기 코드",
    kioskTitle: "현장 안내포인트",
    kioskDescription: "모바일에서 만든 여정을 이어받아 다음 행동을 바로 보여줍니다.",
    kioskTokenLabel: "이어받기 토큰",
    kioskLoad: "여정 불러오기",
    kioskLoading: "현장 안내를 불러오는 중입니다.",
    kioskHint: "모바일에서 받은 토큰으로 다음 행동과 동선을 이어받습니다.",
    kioskEmpty: "토큰을 입력하면 현장 안내용 다음 행동 카드를 보여줍니다.",
    kioskRecovery: "모바일에서 새 토큰을 발급받아 다시 입력하세요.",
    mapFallback: "지도 경로 없이도 안내를 계속할 수 있습니다.",
    fallbackTitle: "직원 연결이 필요한가요?",
    fallbackDescription:
      "예외 상황은 AI가 정리해 직원 안내데스크로 바로 넘길 수 있습니다.",
    specialBaggage: "특수수하물",
    lostItem: "유실물",
    urgentHelp: "긴급 도움",
    fallbackDesk: "권장 안내데스크",
    fallbackSummary: "직원 전달 요약",
    arrivalSampleFlight: "도착 예시 항공편 KE721 기준",
    arrivalError: "도착 안내를 불러올 수 없습니다.",
    arrivalLoading: "도착 안내를 불러오는 중입니다.",
    arrivalTitle: "도착 후 빠른 안내",
    arrivalDescription: "수하물, 출구, 지상교통까지 축약된 도착 동선을 안내합니다."
  },
  en: {
    appName: "AI Port MVP",
    subtitle: "An MVP that carries journey context from mobile planning to kiosk guidance.",
    navMobile: "Pre-trip",
    navKiosk: "Kiosk",
    navArrival: "Arrival",
    toggle: "한국어",
    mobileTitle: "Mobile pre-trip planning",
    mobileDescription: "Prepare the next airport actions before leaving home.",
    flightNo: "Flight number",
    partyType: "Party type",
    transportMode: "Transport mode",
    family: "Family",
    solo: "Solo",
    car: "Car",
    transit: "Transit",
    mobileEmpty: "Enter a flight number to build the pre-trip action cards.",
    mobileLoading: "Building your journey.",
    submit: "Create journey",
    handoff: "Continue on kiosk",
    handoffToken: "Handoff code",
    kioskTitle: "On-site guidance point",
    kioskDescription: "Continue the mobile journey and show the next action immediately.",
    kioskTokenLabel: "Handoff token",
    kioskLoad: "Load journey",
    kioskLoading: "Loading the on-site guidance.",
    kioskHint: "Use the token from mobile planning to continue the next action flow.",
    kioskEmpty: "Enter a token to load the next on-site action cards.",
    kioskRecovery: "Create a fresh token on mobile and enter it again.",
    mapFallback: "Guidance can continue without a mini-map.",
    fallbackTitle: "Need staffed help?",
    fallbackDescription:
      "The kiosk can summarize exception cases and hand them off to an on-site desk.",
    specialBaggage: "Special baggage",
    lostItem: "Lost item",
    urgentHelp: "Urgent help",
    fallbackDesk: "Suggested desk",
    fallbackSummary: "Staff handoff summary",
    arrivalSampleFlight: "Arrival sample based on flight KE721",
    arrivalError: "Unable to load the arrival guide right now.",
    arrivalLoading: "Loading the arrival guide.",
    arrivalTitle: "Arrival quick guide",
    arrivalDescription: "Guide baggage, exit, and ground transport in a compact flow."
  }
} as const;

type PlanResponse =
  | { status: number; data: JourneyState }
  | {
      status: number;
      data: {
        error: string;
        fields?: Record<string, string>;
        message?: string;
      };
    };

type HandoffResponse =
  | {
      status: number;
      data: {
        token: string;
        qrText: string;
      };
    }
  | {
      status: number;
      data: {
        error: string;
        message?: string;
      };
    };

type EscalationResponse =
  | {
      status: number;
      data: EscalationSummary;
    }
  | {
      status: number;
      data: {
        error: string;
        message?: string;
      };
    };

async function submitPlan(payload: JourneyInput): Promise<PlanResponse> {
  const response = await fetch("/api/plan", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return {
    status: response.status,
    data: await response.json()
  } as PlanResponse;
}

async function createHandoff(journeyId: string): Promise<HandoffResponse> {
  const response = await fetch("/api/handoff", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ journeyId })
  });

  return {
    status: response.status,
    data: await response.json()
  } as HandoffResponse;
}

async function fetchHandoffJourney(token: string): Promise<HandoffResponse | PlanResponse> {
  const response = await fetch(`/api/handoff/${encodeURIComponent(token)}`);

  return {
    status: response.status,
    data: await response.json()
  } as HandoffResponse | PlanResponse;
}

async function requestEscalation(
  journeyId: string,
  issue: EscalationIssue
): Promise<EscalationResponse> {
  const response = await fetch("/api/escalation", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ journeyId, issue })
  });

  return {
    status: response.status,
    data: await response.json()
  } as EscalationResponse;
}

function getFlightErrorMessage(language: Language) {
  return language === "en"
    ? "Check the flight number."
    : "항공편 번호를 확인하세요.";
}

function extractCheckInZone(card: ActionCard) {
  const candidates = [
    card.mapRoute?.destinationLabel,
    card.body
  ].filter((value): value is string => Boolean(value));

  for (const candidate of candidates) {
    const match = candidate.match(/(?:Check-in(?:\s+zone)?|체크인)\s*([A-Z0-9]+)/i);

    if (match?.[1]) {
      return match[1];
    }
  }

  return null;
}

function localizeActionCard(card: ActionCard, language: Language): ActionCard {
  const isEnglish = language === "en";

  if (card.id === "depart-1") {
    return {
      ...card,
      title: isEnglish ? "Departure prep" : "출발 준비",
      body: isEnglish
        ? "Confirm the recommended departure time and terminal before leaving home."
        : "권장 출발 시각과 터미널을 먼저 확인하세요."
    };
  }

  if (card.id === "depart-2") {
    return {
      ...card,
      title: isEnglish ? "Parking move" : "주차 이동",
      body: isEnglish
        ? "Use long-term parking, then take the shuttle to the terminal."
        : "장기주차장 후 셔틀 이동을 권장합니다."
    };
  }

  if (card.id === "depart-3") {
    const checkInZone = extractCheckInZone(card);

    return {
      ...card,
      title: isEnglish ? "Move to check-in" : "체크인장 이동",
      body: checkInZone
        ? isEnglish
          ? `Head to check-in zone ${checkInZone}.`
          : `체크인 ${checkInZone} 구역으로 이동하세요.`
        : card.body,
      mapRoute: card.mapRoute
        ? {
            ...card.mapRoute,
            originLabel: isEnglish ? "Entrance" : "입구",
            destinationLabel: checkInZone
              ? isEnglish
                ? `Check-in ${checkInZone}`
                : `체크인 ${checkInZone}`
              : card.mapRoute.destinationLabel
          }
        : card.mapRoute
    };
  }

  if (card.id === "baggage") {
    return {
      ...card,
      title: isEnglish ? "Baggage claim" : "수하물 찾기",
      body: isEnglish ? "Pick up baggage first." : "먼저 수하물을 찾으세요."
    };
  }

  if (card.id === "exit") {
    return {
      ...card,
      title: isEnglish ? "Exit" : "출구 이동",
      body: isEnglish
        ? "Follow signs to public arrivals."
        : "공용 도착장 표지판을 따라 이동하세요."
    };
  }

  if (card.id === "transport") {
    return {
      ...card,
      title: isEnglish ? "Ground transport" : "지상교통 확인",
      body: isEnglish
        ? "Check bus or rail options."
        : "버스나 철도 이동 수단을 확인하세요."
    };
  }

  return card;
}

function MiniMap({ route }: { route: ActionCard["mapRoute"] }) {
  if (!route) {
    return null;
  }

  const points = route.segments.reduce(
    (accumulator, segment) => {
      const previous = accumulator[accumulator.length - 1];
      const nextPoint = { ...previous };

      if (segment === "up") nextPoint.y -= 18;
      if (segment === "down") nextPoint.y += 18;
      if (segment === "left") nextPoint.x -= 24;
      if (segment === "right") nextPoint.x += 24;

      accumulator.push(nextPoint);
      return accumulator;
    },
    [{ x: 20, y: 50 }]
  );

  const polylinePoints = points.map((point) => `${point.x},${point.y}`).join(" ");
  const endPoint = points[points.length - 1];

  return (
    <svg
      aria-label={`${route.originLabel} to ${route.destinationLabel}`}
      className="mini-map"
      viewBox="0 0 140 80"
    >
      <polyline
        fill="none"
        points={polylinePoints}
        stroke="#0b6c73"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="6"
      />
      <circle cx={20} cy={50} fill="#18222e" r="6" />
      <circle cx={endPoint.x} cy={endPoint.y} fill="#0b6c73" r="7" />
      <text x="16" y="72">
        {route.originLabel}
      </text>
      <text x={Math.max(endPoint.x - 20, 8)} y={Math.min(endPoint.y - 10, 20)}>
        {route.destinationLabel}
      </text>
    </svg>
  );
}

function MobileView({
  handoffToken,
  journey,
  language,
  onJourneyCreated,
  onHandoffCreated
}: {
  handoffToken: string;
  journey: JourneyState | null;
  language: Language;
  onJourneyCreated: (journey: JourneyState | null) => void;
  onHandoffCreated: (token: string) => void;
}) {
  const labels = copy[language];
  const [flightNo, setFlightNo] = useState("KE721");
  const [partyType, setPartyType] = useState<JourneyInput["partyType"]>("family");
  const [transportMode, setTransportMode] =
    useState<JourneyInput["transportMode"]>("car");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [requestError, setRequestError] = useState<string | null>(null);
  const [handoffError, setHandoffError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreatingHandoff, setIsCreatingHandoff] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      const result = await submitPlan({
        tripMode: "departure",
        flightNo,
        partyType,
        transportMode,
        withChild: partyType === "family",
        language
      });

      if (result.status === 200) {
        onJourneyCreated(result.data as JourneyState);
        setFieldErrors({});
        setRequestError(null);
        setHandoffError(null);
        return;
      }

      onJourneyCreated(null);

      const responseData = result.data;

      if ("error" in responseData && responseData.error === "validation_error") {
        setFieldErrors({
          flightNo: responseData.fields?.flightNo
            ? getFlightErrorMessage(language)
            : ""
        });
        setRequestError(null);
        return;
      }

      setFieldErrors({
        flightNo: ""
      });
      setRequestError(
        language === "en"
          ? "Unable to build a journey right now."
          : "지금은 여정을 만들 수 없습니다."
      );
    } catch {
      onJourneyCreated(null);
      setFieldErrors({
        flightNo: ""
      });
      setRequestError(
        language === "en"
          ? "Unable to build a journey right now."
          : "지금은 여정을 만들 수 없습니다."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCreateHandoff() {
    if (!journey) {
      return;
    }
    setIsCreatingHandoff(true);

    try {
      const result = await createHandoff(journey.journeyId);

      if (result.status === 200 && "token" in result.data) {
        onHandoffCreated(result.data.token);
        setHandoffError(null);
        return;
      }

      setHandoffError(
        language === "en"
          ? "Unable to generate a kiosk handoff token."
          : "현장 안내 토큰을 만들 수 없습니다."
      );
    } catch {
      setHandoffError(
        language === "en"
          ? "Unable to generate a kiosk handoff token."
          : "현장 안내 토큰을 만들 수 없습니다."
      );
    } finally {
      setIsCreatingHandoff(false);
    }
  }

  return (
    <section className="panel mobile-panel">
      <header className="panel-header">
        <p className="panel-kicker">{labels.navMobile}</p>
        <h2>{labels.mobileTitle}</h2>
        <p>{labels.mobileDescription}</p>
      </header>

      <form className="journey-form" onSubmit={handleSubmit}>
        <label className="field">
          <span>{labels.flightNo}</span>
          <input
            name="flightNo"
            placeholder="KE721"
            value={flightNo}
            onChange={(event) => setFlightNo(event.target.value)}
          />
          {fieldErrors.flightNo ? (
            <p className="field-error" role="alert">
              {fieldErrors.flightNo}
            </p>
          ) : null}
        </label>

        <label className="field">
          <span>{labels.partyType}</span>
          <select
            value={partyType}
            name="partyType"
            onChange={(event) =>
              setPartyType(event.target.value as JourneyInput["partyType"])
            }
          >
            <option value="family">{labels.family}</option>
            <option value="solo">{labels.solo}</option>
          </select>
        </label>

        <label className="field">
          <span>{labels.transportMode}</span>
          <select
            value={transportMode}
            name="transportMode"
            onChange={(event) =>
              setTransportMode(event.target.value as JourneyInput["transportMode"])
            }
          >
            <option value="car">{labels.car}</option>
            <option value="transit">{labels.transit}</option>
          </select>
        </label>

        <button className="primary-button" type="submit">
          {labels.submit}
        </button>
      </form>

      {!journey && !requestError ? <p className="info-note">{labels.mobileEmpty}</p> : null}
      {isSubmitting ? <p className="info-note">{labels.mobileLoading}</p> : null}
      {requestError ? (
        <p className="request-error" role="alert">
          {requestError}
        </p>
      ) : null}

      {journey ? (
        <section className="results-section">
          <p className="results-meta">Terminal {journey.terminal}</p>
          <div className="action-card-list">
            {journey.cards.map((card) => {
              const displayCard = localizeActionCard(card, language);

              return (
                <article className="action-card" key={card.id}>
                  <h3>{displayCard.title}</h3>
                  <p>{displayCard.body}</p>
                </article>
              );
            })}
          </div>
          <div className="handoff-card">
            <button
              className="ghost-button"
              type="button"
              disabled={isCreatingHandoff}
              onClick={handleCreateHandoff}
            >
              {labels.handoff}
            </button>
            {handoffToken ? (
              <p className="handoff-token">
                {labels.handoffToken}: <strong>{handoffToken}</strong>
              </p>
            ) : null}
            {handoffError ? (
              <p className="request-error" role="alert">
                {handoffError}
              </p>
            ) : null}
          </div>
        </section>
      ) : null}
    </section>
  );
}

function KioskView({ language }: { language: Language }) {
  const labels = copy[language];
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get("token") ?? "");
  const [journey, setJourney] = useState<JourneyState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [escalationSummary, setEscalationSummary] = useState<EscalationSummary | null>(
    null
  );
  const [escalationError, setEscalationError] = useState<string | null>(null);

  const escalationOptions: Array<{ issue: EscalationIssue; label: string }> = [
    { issue: "special_baggage", label: labels.specialBaggage },
    { issue: "lost_item", label: labels.lostItem },
    { issue: "urgent_help", label: labels.urgentHelp }
  ];

  useEffect(() => {
    const queryToken = searchParams.get("token") ?? "";
    setToken(queryToken);
  }, [searchParams]);

  useEffect(() => {
    async function loadJourney(activeToken: string) {
      setIsLoading(true);

      try {
        const result = await fetchHandoffJourney(activeToken);

        if (result.status === 200 && "journeyId" in result.data) {
          setJourney(result.data);
          setError(null);
          setEscalationSummary(null);
          setEscalationError(null);
          return;
        }

        setJourney(null);
        setEscalationSummary(null);
        setError(
          language === "en"
            ? "The token is invalid or expired."
            : "토큰이 유효하지 않거나 만료되었습니다."
        );
      } catch {
        setJourney(null);
        setEscalationSummary(null);
        setError(
          language === "en"
            ? "The token is invalid or expired."
            : "토큰이 유효하지 않거나 만료되었습니다."
        );
      } finally {
        setIsLoading(false);
      }
    }

    if (!token) {
      setJourney(null);
      setError(null);
      setIsLoading(false);
      setEscalationSummary(null);
      setEscalationError(null);
      return;
    }

    void loadJourney(token);
  }, [token]);

  async function handleEscalation(issue: EscalationIssue) {
    if (!journey) {
      return;
    }

    const result = await requestEscalation(journey.journeyId, issue);

    if (result.status === 200 && "summary" in result.data) {
      setEscalationSummary(result.data);
      setEscalationError(null);
      return;
    }

    setEscalationSummary(null);
    setEscalationError(
      language === "en"
        ? "Unable to prepare a staffed handoff."
        : "직원 연결 요약을 만들 수 없습니다."
    );
  }

  return (
    <section className="panel kiosk-panel">
      <header className="panel-header">
        <p className="panel-kicker">{labels.navKiosk}</p>
        <h2>{labels.kioskTitle}</h2>
        <p>{labels.kioskHint}</p>
      </header>

      <label className="field kiosk-token-field">
        <span>{labels.kioskTokenLabel}</span>
        <input value={token} onChange={(event) => setToken(event.target.value)} />
      </label>

      {isLoading ? <p className="info-note">{labels.kioskLoading}</p> : null}
      {!journey && !error ? <p className="kiosk-empty">{labels.kioskEmpty}</p> : null}
      {error ? (
        <>
          <p className="request-error" role="alert">
            {error}
          </p>
          <p className="info-note">{labels.kioskRecovery}</p>
        </>
      ) : null}

      {journey ? (
        <>
          <div className="action-card-list kiosk-results">
            {journey.cards.map((card) => {
              const displayCard = localizeActionCard(card, language);

              return (
              <article className="action-card" key={card.id}>
                <h3>{displayCard.title}</h3>
                <p>{displayCard.body}</p>
                <MiniMap route={displayCard.mapRoute} />
                {!displayCard.mapRoute ? (
                  <p className="map-fallback-note">{labels.mapFallback}</p>
                ) : null}
              </article>
            );
          })}
          </div>

          <section className="info-card fallback-card">
            <h3>{labels.fallbackTitle}</h3>
            <p>{labels.fallbackDescription}</p>
            <div className="fallback-actions">
              {escalationOptions.map((option) => (
                <button
                  key={option.issue}
                  className="ghost-button"
                  type="button"
                  onClick={() => handleEscalation(option.issue)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            {escalationSummary ? (
              <div className="fallback-summary">
                <p>
                  <strong>{labels.fallbackDesk}:</strong> {escalationSummary.suggestedDesk}
                </p>
                <p>
                  <strong>{labels.fallbackSummary}:</strong> {escalationSummary.summary}
                </p>
              </div>
            ) : null}
            {escalationError ? (
              <p className="request-error" role="alert">
                {escalationError}
              </p>
            ) : null}
          </section>
        </>
      ) : null}
    </section>
  );
}

function ArrivalLiteView({ language }: { language: Language }) {
  const labels = copy[language];
  const [journey, setJourney] = useState<JourneyState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    async function loadArrivalJourney() {
      setIsLoading(true);

      try {
        const result = await submitPlan({
          tripMode: "arrival-lite",
          flightNo: "KE721",
          partyType: "solo",
          transportMode: "transit",
          withChild: false,
          language
        });

        if (result.status === 200) {
          setJourney(result.data as JourneyState);
          setError(null);
          return;
        }

        setJourney(null);
        setError(labels.arrivalError);
      } catch {
        setJourney(null);
        setError(labels.arrivalError);
      } finally {
        setIsLoading(false);
      }
    }

    void loadArrivalJourney();
  }, [language]);

  return (
    <section className="panel arrival-panel">
      <header className="panel-header">
        <p className="panel-kicker">{labels.navArrival}</p>
        <h2>{labels.arrivalTitle}</h2>
        <p>{labels.arrivalDescription}</p>
      </header>

      <p className="results-meta arrival-meta">{labels.arrivalSampleFlight}</p>
      {isLoading ? <p className="info-note">{labels.arrivalLoading}</p> : null}
      {error ? (
        <p className="request-error" role="alert">
          {error}
        </p>
      ) : null}
      {journey ? (
        <div className="action-card-list kiosk-results">
          {journey.cards.map((card) => {
            const displayCard = localizeActionCard(card, language);

            return (
              <article className="action-card" key={card.id}>
                <h3>{displayCard.title}</h3>
                <p>{displayCard.body}</p>
              </article>
            );
          })}
        </div>
      ) : null}
    </section>
  );
}

function Shell({
  handoffToken,
  journey,
  language,
  onHandoffCreated,
  onJourneyCreated,
  onToggleLanguage
}: {
  handoffToken: string;
  journey: JourneyState | null;
  language: Language;
  onHandoffCreated: (token: string) => void;
  onJourneyCreated: (journey: JourneyState | null) => void;
  onToggleLanguage: () => void;
}) {
  const labels = copy[language];
  const location = useLocation();

  return (
    <main className="app-shell">
      <section className="shell-card">
        <header className="shell-header">
          <div>
            <p className="eyebrow">{labels.appName}</p>
            <h1 className="shell-title">{labels.appName}</h1>
            <p className="shell-subtitle">{labels.subtitle}</p>
          </div>

          <button
            className="ghost-button"
            type="button"
            onClick={onToggleLanguage}
          >
            {labels.toggle}
          </button>
        </header>

        <nav className="shell-nav" aria-label="Primary">
          <NavLink
            className={location.pathname === "/" ? "nav-link active" : "nav-link"}
            to="/"
          >
            {labels.navMobile}
          </NavLink>
          <NavLink
            className={
              location.pathname === "/kiosk" ? "nav-link active" : "nav-link"
            }
            to={handoffToken ? `/kiosk?token=${encodeURIComponent(handoffToken)}` : "/kiosk"}
          >
            {labels.navKiosk}
          </NavLink>
          <NavLink
            className={
              location.pathname === "/arrival" ? "nav-link active" : "nav-link"
            }
            to="/arrival"
          >
            {labels.navArrival}
          </NavLink>
        </nav>

        <Routes>
          <Route
            path="/"
            element={
              <MobileView
                handoffToken={handoffToken}
                journey={journey}
                language={language}
                onHandoffCreated={onHandoffCreated}
                onJourneyCreated={onJourneyCreated}
              />
            }
          />
          <Route path="/kiosk" element={<KioskView language={language} />} />
          <Route path="/arrival" element={<ArrivalLiteView language={language} />} />
        </Routes>
      </section>
    </main>
  );
}

export function App() {
  const [journey, setJourney] = useState<JourneyState | null>(null);
  const [handoffToken, setHandoffToken] = useState("");
  const [language, setLanguage] = useState<Language>("ko");

  return (
    <BrowserRouter>
      <Shell
        handoffToken={handoffToken}
        journey={journey}
        language={language}
        onHandoffCreated={(token) => setHandoffToken(token)}
        onJourneyCreated={(nextJourney) => {
          if (!nextJourney) {
            setJourney(null);
            setHandoffToken("");
            return;
          }

          setJourney(nextJourney);
          setHandoffToken("");
        }}
        onToggleLanguage={() =>
          setLanguage((current) => (current === "ko" ? "en" : "ko"))
        }
      />
    </BrowserRouter>
  );
}

export default App;
