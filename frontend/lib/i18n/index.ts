import { useLocaleStore } from "@/store/useLocaleStore";
import { ID_DICT, EN_DICT } from "./locales/idEn";
import { ZH_DICT, JA_DICT, KO_DICT } from "./locales/asia";
import { AR_DICT, ES_DICT, MS_DICT } from "./locales/global";
import {
  EXTENDED_UI_DICTS,
  localizeSectorName,
  type ExtendedUiDict,
} from "./extended";
import {
  getFinancialsUi,
  localizeCategoryDescription,
  localizeFinancialRowLabel,
  localizeInvalidationRule,
  localizeMatrixSubLabel,
  localizePillarTitle,
} from "./dynamicLabels";
import {
  LOCALES_LIST,
  LOCALE_META_MAP,
  type LocaleCode,
  type TranslationDictionary,
} from "./types";

export {
  LOCALES_LIST,
  LOCALE_META_MAP,
  localizeSectorName,
  getFinancialsUi,
  localizeCategoryDescription,
  localizeFinancialRowLabel,
  localizeInvalidationRule,
  localizeMatrixSubLabel,
  localizePillarTitle,
};
export type { LocaleCode, TranslationDictionary, ExtendedUiDict };

const DICTIONARIES: Record<LocaleCode, TranslationDictionary> = {
  id: ID_DICT,
  en: EN_DICT,
  zh: ZH_DICT,
  ja: JA_DICT,
  ko: KO_DICT,
  ar: AR_DICT,
  es: ES_DICT,
  ms: MS_DICT,
};

export function getDictionary(locale: LocaleCode): TranslationDictionary {
  return DICTIONARIES[locale] ?? ID_DICT;
}

export function getExtendedUi(locale: LocaleCode): ExtendedUiDict {
  return EXTENDED_UI_DICTS[locale] ?? EXTENDED_UI_DICTS.id;
}

export function useT(): {
  locale: LocaleCode;
  t: TranslationDictionary;
  ui: ExtendedUiDict;
  isRtl: boolean;
} {
  const locale = useLocaleStore((s) => s.locale);
  const t = getDictionary(locale);
  const ui = getExtendedUi(locale);
  const isRtl = LOCALE_META_MAP[locale].dir === "rtl";
  return { locale, t, ui, isRtl };
}

export function translateVerdict(
  status: string,
  t: TranslationDictionary
): string {
  if (status === "AKUMULASI BERTAHAP") return t.verdict.accumulate;
  if (status === "TUNGGU KOREKSI") return t.verdict.waitPullback;
  return t.verdict.cautionAvoid;
}

export function translateSession(
  status: string | undefined,
  t: TranslationDictionary
): string {
  if (status === "open_session_1") return t.session.open1;
  if (status === "open_session_2") return t.session.open2;
  if (status === "break") return t.session.breakTime;
  if (status === "pre_open") return t.session.preOpen;
  return t.session.closed;
}

export function buildLocalizedDecisionReasons(
  profile: {
    quantScore: number;
    priceZones: {
      upsidePct: number;
      riskPct: number;
      riskRewardRatio: number;
      fairValueTarget: number;
    };
    investorNarrative: {
      metrics: {
        per: string;
        pbv: string;
        roe: string;
        mosPct: string;
        rsi14: number;
        priceVsMa200Pct: number;
      };
    };
    simpleNarrative: { reasons: string[] };
  },
  ticker: string,
  locale: LocaleCode
): string[] {
  if (locale === "id") return profile.simpleNarrative.reasons;
  const m = profile.investorNarrative.metrics;
  const pz = profile.priceZones;
  const up = `${pz.upsidePct >= 0 ? "+" : ""}${pz.upsidePct.toFixed(1)}%`;
  const rr = `1 : ${pz.riskRewardRatio.toFixed(2)}`;
  const ma = `${m.priceVsMa200Pct >= 0 ? "+" : ""}${m.priceVsMa200Pct.toFixed(1)}%`;

  if (locale === "zh") {
    return [
      `${ticker} 估值指标 PER ${m.per}、PBV ${m.pbv}，相对合理价值目标 (${up})，安全边际 ${m.mosPct}。`,
      `盈利能力 ROE ${m.roe}，当前量化模型综合评分 ${profile.quantScore}/100。`,
      `技术面 RSI(14) ${m.rsi14.toFixed(1)}，股价相对 MA200 偏离 ${ma}，盈亏比 ${rr}。`,
    ];
  }
  if (locale === "ja") {
    return [
      `${ticker} のバリュエーションは PER ${m.per}・PBV ${m.pbv}、適正株価までの余地 ${up}（安全域 ${m.mosPct}）。`,
      `収益性 ROE ${m.roe} に支えられ、総合クオンツスコアは ${profile.quantScore}/100 です。`,
      `テクニカル指標 RSI(14) ${m.rsi14.toFixed(1)}、MA200比 ${ma}、リスクリワード比 ${rr}。`,
    ];
  }
  if (locale === "ko") {
    return [
      `${ticker} 밸류에이션 PER ${m.per}, PBV ${m.pbv}, 적정가 대비 상승여력 ${up} (안전마진 ${m.mosPct}).`,
      `수익성 ROE ${m.roe} 기반으로 퀀트 종합 점수 ${profile.quantScore}/100 기록.`,
      `기술적 지표 RSI(14) ${m.rsi14.toFixed(1)}, MA200 대비 ${ma}, 손익비 ${rr}.`,
    ];
  }
  if (locale === "ar") {
    return [
      `تقييم سهم ${ticker}: مكرر الربحية ${m.per} ومضاعف الدفترية ${m.pbv}، مع هامش صعود متوقع ${up} وهامش أمان ${m.mosPct}.`,
      `ربحية العائد على حقوق الملكية ROE ${m.roe} بتقييم كمي إجمالي ${profile.quantScore}/100.`,
      `المؤشر الفني RSI(14) عند ${m.rsi14.toFixed(1)}، والسعر مقابل MA200 بنسبة ${ma}، ونسبة عائد/مخاطرة ${rr}.`,
    ];
  }
  if (locale === "es") {
    return [
      `${ticker} cotiza a PER ${m.per} y PBV ${m.pbv}, con potencial hacia valor justo de ${up} (Margen de Seguridad ${m.mosPct}).`,
      `Rentabilidad ROE de ${m.roe} respaldando un Quant Score compuesto de ${profile.quantScore}/100.`,
      `Perfil técnico: RSI(14) en ${m.rsi14.toFixed(1)}, precio vs MA200 en ${ma}, y ratio R:R de ${rr}.`,
    ];
  }
  if (locale === "ms") {
    return [
      `Penilaian ${ticker}: PER ${m.per} & PBV ${m.pbv} dengan potensi ke nilai saksama ${up} (Margin of Safety ${m.mosPct}).`,
      `Keuntungan ROE ${m.roe} menyokong skor kuantitatif keseluruhan ${profile.quantScore}/100.`,
      `Teknikal: RSI(14) pada ${m.rsi14.toFixed(1)}, harga vs MA200 ${ma}, dan nisbah risiko/ganjaran ${rr}.`,
    ];
  }
  // English default
  return [
    `${ticker} trades at PER ${m.per} and PBV ${m.pbv}, implying ${up} to fair value (Margin of Safety ${m.mosPct}).`,
    `Profitability ROE stands at ${m.roe}, supporting a composite Quant Score of ${profile.quantScore}/100.`,
    `Technical setup: RSI(14) at ${m.rsi14.toFixed(1)}, price vs MA200 at ${ma}, with Risk/Reward ${rr}.`,
  ];
}
