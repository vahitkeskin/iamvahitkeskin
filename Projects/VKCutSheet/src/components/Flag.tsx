import { useId, type JSX } from "react";
import saudiFlag from "../assets/flag-sa.svg";
import type { Language } from "../i18n/language";

function TurkeyFlag() {
  return (
    <svg viewBox="0 0 1200 800" preserveAspectRatio="xMidYMid slice">
      <rect width="1200" height="800" fill="#E30A17" />
      <circle cx="425" cy="400" r="200" fill="#fff" />
      <circle cx="475" cy="400" r="160" fill="#E30A17" />
      <polygon
        fill="#fff"
        points="608.3,400.0 789.2,341.2 677.4,495.1 677.4,304.9 789.2,458.8"
      />
    </svg>
  );
}

function UkFlag() {
  const id = useId();
  return (
    <svg viewBox="0 0 60 30" preserveAspectRatio="xMidYMid slice">
      <clipPath id={`${id}-s`}>
        <path d="M0,0 v30 h60 v-30 z" />
      </clipPath>
      <clipPath id={`${id}-t`}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <g clipPath={`url(#${id}-s)`}>
        <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
        <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
        <path d="M0,0 L60,30 M60,0 L0,30" clipPath={`url(#${id}-t)`} stroke="#C8102E" strokeWidth="4" />
        <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
        <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
      </g>
    </svg>
  );
}

function SaudiFlag() {
  return <img src={saudiFlag} alt="" draggable={false} />;
}

const FLAGS: Record<Language, () => JSX.Element> = {
  tr: TurkeyFlag,
  en: UkFlag,
  ar: SaudiFlag,
};

export function Flag({ language, size = 24 }: { language: Language; size?: number }) {
  const Svg = FLAGS[language];
  return (
    <span className="flag" style={{ width: size, height: Math.round((size * 2) / 3) }} aria-hidden="true">
      <Svg />
    </span>
  );
}
