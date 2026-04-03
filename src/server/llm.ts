import type { EscalationIssue, Language } from "../shared/contracts";

export function formatCardCopy(text: string, _language: Language) {
  return text;
}

export function summarizeEscalation(issue: EscalationIssue, language: Language) {
  const summaryByIssue = {
    special_baggage: {
      ko: "특수수하물 문의로 현장 직원 연결이 필요합니다.",
      en: "On-site staff support is needed for special baggage."
    },
    lost_item: {
      ko: "유실물 문의로 현장 직원 연결이 필요합니다.",
      en: "On-site staff support is needed for a lost item."
    },
    urgent_help: {
      ko: "긴급 도움이 필요해 현장 직원 연결이 필요합니다.",
      en: "On-site staff support is needed for urgent help."
    }
  } as const;

  return summaryByIssue[issue][language];
}
