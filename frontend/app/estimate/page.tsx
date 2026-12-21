'use client';

import Link from 'next/link';
import { saveEstimate } from '../../lib/storage';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  estimateCost,
  fetchProcedures,
  predictCost,
  type AgeGroup,
  type CityTier,
  type CostBaseInput,
  type EstimateItem,
  type EstimateResponse,
  type HospitalType,
  type PredictResponse,
  type Room,
} from '../../lib/api/cost';
import { formatCurrency } from '../hospitaldiscovery/data';
import '../hospitaldiscovery/discover.css';
import './estimate.css';

type Lang = 'en' | 'hi';
type Confidence = 'high' | 'medium' | 'low';

type Form = {
  procedure: string;
  hospitalType: HospitalType;
  room: Room;
  nights: number;
  cityTier: CityTier;
  ageGroup: AgeGroup;
  followups: boolean;
};

const DEFAULT_FORM: Form = {
  procedure: 'Appendectomy',
  hospitalType: 'Private Hospital',
  room: 'semi_private',
  nights: 3,
  cityTier: 2,
  ageGroup: '18-40',
  followups: false,
};

const FALLBACK_PROCEDURES = [
  'Appendectomy',
  'Angioplasty',
  'C-section',
  'Cataract surgery',
  'Dengue treatment',
  'Hernia repair',
  'Knee replacement',
  'Normal delivery',
];

const en = {
  nav: { home: 'Home', estimate: 'Estimate', journey: 'Journey', reports: 'Reports' },
  tagline: 'Find · Compare · Care',
  eyebrow: 'Cost estimator',
  title: 'Estimate your treatment cost',
  sub: 'Pick a procedure and details. We show an itemized breakdown, a range and an ML prediction.',
  procedure: 'Procedure',
  hospital: 'Hospital type',
  room: 'Room',
  nights: 'Nights in hospital',
  city: 'City tier',
  age: 'Age group',
  followups: 'Include 2 follow-up visits',
  followupsHint: 'Follow-ups are not part of the ML prediction.',
  calc: 'Calculate estimate',
  calculating: 'Calculating…',
  hospitalLabels: {
    'Government Hospital': 'Government',
    'Private Hospital': 'Private',
    Clinic: 'Clinic',
  } as Record<HospitalType, string>,
  roomLabels: {
    general: 'General ward',
    semi_private: 'Semi-private',
    private: 'Private',
    icu: 'ICU',
  } as Record<Room, string>,
  ageLabels: {
    'Under 18': 'Under 18',
    '18-40': '18–40',
    '41-60': '41–60',
    '60+': '60+',
  } as Record<AgeGroup, string>,
  tierLabels: { 1: 'Metro', 2: 'Tier 2', 3: 'Tier 3' } as Record<CityTier, string>,
  indicative: 'Indicative estimate. Not a quote or bill.',
  emptyTitle: 'Your estimate appears here',
  emptyText: 'Fill the form and press Calculate.',
  rangeTitle: 'Expected range',
  total: 'Estimated total',
  itemsTitle: 'Itemized breakdown',
  itemLabels: {
    consultation: 'Consultation',
    diagnostics: 'Diagnostics',
    procedure: 'Procedure / surgery',
    medicines: 'Medicines (approx.)',
    room: 'Room charges',
    followups: 'Follow-up visits',
  } as Record<string, string>,
  confidence: 'Confidence',
  confidenceLabel: { high: 'High', medium: 'Medium', low: 'Low' } as Record<Confidence, string>,
  sourcesTitle: 'Data sources',
  mlTitle: 'ML prediction',
  mlSub: 'A second opinion from a model trained on synthetic data.',
  mlExpected: 'Expected',
  mlFactors: 'Main factors',
  mlAccuracy: 'Model check (synthetic test data)',
  mlMape: 'Average error',
  mlCoverage: '80% range covers',
  mlUnavailable: 'ML model is not trained yet. Run the training script on the backend.',
  footer: 'Prototype. All prices are synthetic demo values, not official rates.',
  errors: {
    nights: 'Nights must be a whole number from 0 to 30.',
    icu: 'ICU is not available at a clinic. Choose a hospital or another room.',
    server: 'Could not calculate right now. Check that the backend is running.',
  },
};

type Copy = typeof en;

const hi: Copy = {
  nav: { home: 'होम', estimate: 'खर्च अनुमान', journey: 'यात्रा', reports: 'रिपोर्ट' },
  tagline: 'खोजें · तुलना करें · देखभाल',
  eyebrow: 'खर्च अनुमानक',
  title: 'इलाज के खर्च का अनुमान लगाएं',
  sub: 'प्रक्रिया और जानकारी चुनें। हम हिस्सों में विवरण, एक सीमा और ML अनुमान दिखाएंगे।',
  procedure: 'प्रक्रिया',
  hospital: 'अस्पताल का प्रकार',
  room: 'कमरा',
  nights: 'अस्पताल में रातें',
  city: 'शहर का वर्ग',
  age: 'आयु वर्ग',
  followups: 'फ़ॉलो-अप के 2 दौरे जोड़ें',
  followupsHint: 'फ़ॉलो-अप ML अनुमान में शामिल नहीं हैं।',
  calc: 'अनुमान निकालें',
  calculating: 'गणना हो रही है…',
  hospitalLabels: {
    'Government Hospital': 'सरकारी',
    'Private Hospital': 'निजी',
    Clinic: 'क्लिनिक',
  } as Record<HospitalType, string>,
  roomLabels: {
    general: 'जनरल वार्ड',
    semi_private: 'सेमी-प्राइवेट',
    private: 'प्राइवेट',
    icu: 'ICU',
  } as Record<Room, string>,
  ageLabels: {
    'Under 18': '18 से कम',
    '18-40': '18–40',
    '41-60': '41–60',
    '60+': '60+',
  } as Record<AgeGroup, string>,
  tierLabels: { 1: 'मेट्रो', 2: 'टियर 2', 3: 'टियर 3' } as Record<CityTier, string>,
  indicative: 'अनुमान। यह कोट या बिल नहीं है।',
  emptyTitle: 'आपका अनुमान यहां दिखेगा',
  emptyText: 'फ़ॉर्म भरें और अनुमान निकालें दबाएं।',
  rangeTitle: 'संभावित सीमा',
  total: 'अनुमानित कुल',
  itemsTitle: 'हिस्सेवार विवरण',
  itemLabels: {
    consultation: 'परामर्श',
    diagnostics: 'जांच',
    procedure: 'प्रक्रिया / सर्जरी',
    medicines: 'दवाइयाँ (लगभग)',
    room: 'कमरे का शुल्क',
    followups: 'फ़ॉलो-अप दौरे',
  } as Record<string, string>,
  confidence: 'भरोसा',
  confidenceLabel: { high: 'उच्च', medium: 'मध्यम', low: 'कम' } as Record<Confidence, string>,
  sourcesTitle: 'डेटा स्रोत',
  mlTitle: 'ML अनुमान',
  mlSub: 'सिंथेटिक डेटा पर प्रशिक्षित मॉडल की दूसरी राय।',
  mlExpected: 'संभावित',
  mlFactors: 'मुख्य कारण',
  mlAccuracy: 'मॉडल जांच (सिंथेटिक टेस्ट डेटा)',
  mlMape: 'औसत त्रुटि',
  mlCoverage: '80% सीमा में आए',
  mlUnavailable: 'ML मॉडल अभी प्रशिक्षित नहीं है। बैकएंड पर training script चलाएं।',
  footer: 'प्रोटोटाइप। सभी कीमतें सिंथेटिक डेमो मान हैं, आधिकारिक दर नहीं।',
  errors: {
    nights: 'रातें 0 से 30 के बीच पूर्ण संख्या होनी चाहिए।',
    icu: 'क्लिनिक में ICU उपलब्ध नहीं है। अस्पताल या दूसरा कमरा चुनें।',
    server: 'अभी गणना नहीं हो पाई। जांचें कि बैकएंड चल रहा है।',
  },
};

const copy: Record<Lang, Copy> = { en, hi };

const HOSPITAL_TYPES: HospitalType[] = ['Government Hospital', 'Private Hospital', 'Clinic'];
const ROOMS: Room[] = ['general', 'semi_private', 'private', 'icu'];
const AGES: AgeGroup[] = ['Under 18', '18-40', '41-60', '60+'];
const TIERS: CityTier[] = [1, 2, 3];

function Header({ lang, onLang, t }: { lang: Lang; onLang: (l: Lang) => void; t: Copy }) {
  return (
    <header className="topbar" id="topbar">
      <Link className="brand" href="/" aria-label="HealthCare+ home">
        <span className="brand-mark" aria-hidden="true">
          <span className="brand-cross" />
          <span className="brand-heart">♥</span>
        </span>
        <span className="brand-copy">
          <strong>HealthCare<span>+</span></strong>
          <small>{t.tagline}</small>
        </span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        <Link className="nav-link" href="/">
          <span className="nav-icon">⌂</span>
          {t.nav.home}
        </Link>
        <Link className="nav-link active" href="/estimate" aria-current="page">
          <span className="nav-icon">₹</span>
          {t.nav.estimate}
        </Link>
        <Link className="nav-link" href="/journey">
          <span className="nav-icon">↝</span>
          {t.nav.journey}
        </Link>
        <Link className="nav-link" href="/reports">
          <span className="nav-icon">▤</span>
          {t.nav.reports}
        </Link>
      </nav>

      <div className="header-actions">
        <div className="language-switch" role="group" aria-label="Language">
          <button type="button" className={`language-btn ${lang === 'en' ? 'active' : ''}`} onClick={() => onLang('en')}>
            <span>◎</span> English
          </button>
          <button type="button" className={`language-btn ${lang === 'hi' ? 'active' : ''}`} onClick={() => onLang('hi')}>
            हिन्दी
          </button>
        </div>
      </div>
    </header>
  );
}

function Chips<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: T; text: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="ec-field">
      <span className="ec-label">{label}</span>
      <div className="ec-chips" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            role="radio"
            aria-checked={option.value === value}
            className={`ec-chip ${option.value === value ? 'active' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {option.text}
          </button>
        ))}
      </div>
    </div>
  );
}

function Card({ icon, title, children, className = '' }: { icon: string; title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`ec-card ${className}`}>
      <div className="ec-card-head">
        <span className="ec-icon" aria-hidden="true">{icon}</span>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function RangeBar({ min, max, total }: { min: number; max: number; total: number }) {
  const span = max - min;
  const pos = span > 0 ? Math.min(100, Math.max(0, ((total - min) / span) * 100)) : 50;
  return (
    <div className="ec-range">
      <div className="ec-range-track">
        <span className="ec-range-fill" />
        <span className="ec-range-marker" style={{ left: `${pos}%` }} />
      </div>
      <div className="ec-range-labels">
        <span>{formatCurrency(min)}</span>
        <span>{formatCurrency(max)}</span>
      </div>
    </div>
  );
}

function Breakdown({ items, total, t }: { items: EstimateItem[]; total: number; t: Copy }) {
  return (
    <div className="ec-bars">
      {items.map((item, index) => {
        const pct = total ? Math.round((item.amount / total) * 100) : 0;
        return (
          <div className="ec-bar" key={item.key}>
            <div className="ec-bar-head">
              <span>{t.itemLabels[item.key] ?? item.key}</span>
              <span>
                {formatCurrency(item.amount)} · {pct}%
              </span>
            </div>
            <div className="ec-track">
              <div className="ec-fill" style={{ width: `${pct}%`, animationDelay: `${index * 0.1}s` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function MlCard({ ml, t }: { ml: PredictResponse; t: Copy }) {
  return (
    <Card icon="◉" title={t.mlTitle} className="ec-ml">
      <p className="ec-muted">{t.mlSub}</p>
      <div className="ec-ml-grid">
        <div className="ec-stat">
          <small>{t.mlExpected}</small>
          <strong>{formatCurrency(ml.expected)}</strong>
          <span>
            {formatCurrency(ml.min)} – {formatCurrency(ml.max)}
          </span>
        </div>
        <div className="ec-stat">
          <small>{t.confidence}</small>
          <strong>{t.confidenceLabel[ml.confidence]}</strong>
          <span>{t.mlFactors}: {ml.topFactors.join(', ')}</span>
        </div>
      </div>
      <div className="ec-metrics">
        <small>{t.mlAccuracy}</small>
        <div>
          {t.mlMape}: <strong>{ml.metrics.mapePercent}%</strong> · {t.mlCoverage}{' '}
          <strong>{ml.metrics.intervalCoveragePercent}%</strong>
        </div>
      </div>
    </Card>
  );
}

export default function EstimatePage() {
  const [lang, setLang] = useState<Lang>('en');
  const [procedures, setProcedures] = useState<string[]>(FALLBACK_PROCEDURES);
  const [form, setForm] = useState<Form>(DEFAULT_FORM);
  const [busy, setBusy] = useState(false);
  const [errorKey, setErrorKey] = useState<keyof typeof en.errors | null>(null);
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [ml, setMl] = useState<PredictResponse | null>(null);
  const [mlFailed, setMlFailed] = useState(false);

  const t = copy[lang];

  useEffect(() => {
    fetchProcedures()
      .then((list) => {
        if (list.length) setProcedures(list);
      })
      .catch(() => undefined);
  }, []);

  const set = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const calculate = async () => {
    setErrorKey(null);

    if (!Number.isInteger(form.nights) || form.nights < 0 || form.nights > 30) {
      setErrorKey('nights');
      return;
    }
    if (form.hospitalType === 'Clinic' && form.room === 'icu') {
      setErrorKey('icu');
      return;
    }

    setBusy(true);
    setResult(null);
    setMl(null);
    setMlFailed(false);

    const base: CostBaseInput = {
      procedure: form.procedure,
      hospitalType: form.hospitalType,
      room: form.room,
      nights: form.nights,
      cityTier: form.cityTier,
      ageGroup: form.ageGroup,
    };

    // Dono calls ek saath. Rule-based estimate zaroori hai, ML optional.
    const [est, pred] = await Promise.allSettled([
      estimateCost({ ...base, includeFollowups: form.followups }),
      predictCost(base),
    ]);

   if (est.status === 'fulfilled') {
  setResult(est.value);
  saveEstimate({
    procedure: form.procedure,
    hospitalType: form.hospitalType,
    total: est.value.total,
    rangeMin: est.value.rangeMin,
    rangeMax: est.value.rangeMax,
    confidence: est.value.confidence,
  });
} else {
  setErrorKey('server');
}

    if (pred.status === 'fulfilled') setMl(pred.value);
    else setMlFailed(true);

    setBusy(false);
  };

  return (
    <>
      <Header lang={lang} onLang={setLang} t={t} />

      <main className="ec-page section-shell">
        <section className="ec-hero">
          <div className="ec-eyebrow">
            <span className="pulse-dot" />
            {t.eyebrow}
          </div>
          <h1 className="ec-title">{t.title}</h1>
          <p className="ec-sub">{t.sub}</p>
        </section>

        <div className="ec-grid">
          <form
            className="ec-card ec-form"
            onSubmit={(event: FormEvent<HTMLFormElement>) => {
              event.preventDefault();
              void calculate();
            }}
            noValidate
          >
            <div className="ec-card-head">
              <span className="ec-icon" aria-hidden="true">₹</span>
              <h2>{t.procedure}</h2>
            </div>

            <label className="ec-field">
              <span className="ec-label">{t.procedure}</span>
              <select className="ec-select" value={form.procedure} onChange={(e) => set('procedure', e.target.value)}>
                {procedures.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </label>

            <Chips<HospitalType>
              label={t.hospital}
              value={form.hospitalType}
              onChange={(v) => set('hospitalType', v)}
              options={HOSPITAL_TYPES.map((v) => ({ value: v, text: t.hospitalLabels[v] }))}
            />

            <Chips<Room>
              label={t.room}
              value={form.room}
              onChange={(v) => set('room', v)}
              options={ROOMS.map((v) => ({ value: v, text: t.roomLabels[v] }))}
            />

            <div className="ec-field">
              <span className="ec-label">{t.nights}</span>
              <div className="ec-stepper">
                <button type="button" className="ec-step" aria-label="Minus" onClick={() => set('nights', Math.max(0, form.nights - 1))}>
                  −
                </button>
                <input
                  className="ec-num"
                  type="number"
                  min={0}
                  max={30}
                  value={form.nights}
                  onChange={(e) => set('nights', Number(e.target.value))}
                />
                <button type="button" className="ec-step" aria-label="Plus" onClick={() => set('nights', Math.min(30, form.nights + 1))}>
                  +
                </button>
              </div>
            </div>

            <Chips<CityTier>
              label={t.city}
              value={form.cityTier}
              onChange={(v) => set('cityTier', v)}
              options={TIERS.map((v) => ({ value: v, text: t.tierLabels[v] }))}
            />

            <Chips<AgeGroup>
              label={t.age}
              value={form.ageGroup}
              onChange={(v) => set('ageGroup', v)}
              options={AGES.map((v) => ({ value: v, text: t.ageLabels[v] }))}
            />

            <div className="ec-toggle-row">
              <div>
                <span className="ec-label">{t.followups}</span>
                <p className="ec-hint">{t.followupsHint}</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={form.followups}
                aria-label={t.followups}
                className="ec-switch"
                onClick={() => set('followups', !form.followups)}
              />
            </div>

            {errorKey && (
              <div className="ec-alert" role="alert">
                {t.errors[errorKey]}
              </div>
            )}

            <button className="button-3d ec-submit" type="submit" disabled={busy}>
              {busy ? t.calculating : t.calc}
            </button>
          </form>

          <section className="ec-results" aria-live="polite">
            {busy && (
              <div className="ec-loading">
                <span className="ec-dots" aria-hidden="true"><span /><span /><span /></span>
                {t.calculating}
              </div>
            )}

            {!busy && !result && (
              <div className="ec-empty">
                <h2>{t.emptyTitle}</h2>
                <p>{t.emptyText}</p>
              </div>
            )}

            {!busy && result && (
              <>
                <div className="ec-banner">{t.indicative}</div>

                <Card icon="▭" title={t.rangeTitle}>
                  <RangeBar min={result.rangeMin} max={result.rangeMax} total={result.total} />
                  <div className="ec-total">
                    <span>{t.total}</span>
                    <strong>{formatCurrency(result.total)}</strong>
                  </div>
                  <div className="ec-conf-row">
                    <span className="ec-label">{t.confidence}</span>
                    <span className={`ec-conf ec-conf-${result.confidence}`}>
                      {t.confidenceLabel[result.confidence]}
                    </span>
                  </div>
                </Card>

                <Card icon="☷" title={t.itemsTitle}>
                  <Breakdown items={result.items} total={result.total} t={t} />
                </Card>

                {ml && <MlCard ml={ml} t={t} />}
                {!ml && mlFailed && <p className="ec-warn">{t.mlUnavailable}</p>}

                <Card icon="ⓘ" title={t.sourcesTitle}>
                  <ul className="ec-sources">
                    {result.sources.map((source) => (
                      <li key={source}>{source}</li>
                    ))}
                  </ul>
                  <p className="ec-disclaimer">{result.disclaimer}</p>
                </Card>
              </>
            )}

            <p className="ec-footer">{t.footer}</p>
          </section>
        </div>
      </main>
    </>
  );
}