'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { ApiError } from '../../lib/api/client';
import { generateJourney, type JourneyResponse } from '../../lib/api/journey';
import { formatCurrency } from '../hospitaldiscovery/data';
import '../hospitaldiscovery/discover.css';
import './journey.css';

type Lang = 'en' | 'hi';
type StageKey = 'consult' | 'tests' | 'specialist' | 'treatment' | 'recovery';

const copy = {
  en: {
    nav: { home: 'Home', assistant: 'Assistant', discover: 'Discover', compare: 'Compare', profile: 'Profile', journey: 'Journey' },
    tagline: 'Find · Compare · Care',
    eyebrow: 'AI care planner',
    title: 'Plan your care journey',
    subtitle: 'Describe the situation. We suggest a step by step path with tests, specialty and indicative cost.',
    condLabel: 'What is happening?',
    condPh: 'For example: fever for 3 days with body pain',
    examples: ['Fever for 3 days', 'Back pain for 2 weeks', 'Child with cough and fever'],
    city: 'City',
    budget: 'Budget (optional, ₹)',
    budgetPh: 'For example: 50000',
    submit: 'Plan my journey',
    planning: 'Planning your journey…',
    emptyTitle: 'Your journey appears here',
    emptyText: 'Fill the form and we will build a 5 step plan for you.',
    stageNames: {
      consult: 'Initial consultation',
      tests: 'Tests and checks',
      specialist: 'Specialist review',
      treatment: 'Treatment',
      recovery: 'Recovery and follow up',
    } as Record<StageKey, string>,
    tests: 'Possible tests',
    specialty: 'Specialty',
    cost: 'Indicative cost',
    showHospitals: 'Show hospitals',
    noCost: 'No cost estimate',
    budgetOver: 'Note: total may be above your budget.',
    footer: 'Prototype. Costs are synthetic demo estimates. Do not enter real medical records.',
    errors: {
      short: 'Please describe the situation in at least 3 characters.',
      nokey: 'AI is not configured on the server yet.',
      server: 'Could not create the plan. Check that the backend is running and try again.',
    },
    retry: 'Try again',
    call112: 'Call 112 now',
  },
  hi: {
    nav: { home: 'होम', assistant: 'सहायक', discover: 'डिस्कवर', compare: 'तुलना', profile: 'प्रोफ़ाइल', journey: 'यात्रा' },
    tagline: 'खोजें · तुलना करें · देखभाल',
    eyebrow: 'AI देखभाल योजनाकार',
    title: 'अपनी देखभाल की यात्रा बनाएं',
    subtitle: 'स्थिति बताएं। हम जांच, विशेषज्ञ और अनुमानित खर्च के साथ चरण-दर-चरण रास्ता सुझाएंगे।',
    condLabel: 'क्या हो रहा है?',
    condPh: 'जैसे: 3 दिन से बुखार और बदन दर्द',
    examples: ['3 दिन से बुखार', '2 हफ़्ते से कमर दर्द', 'बच्चे को खांसी और बुखार'],
    city: 'शहर',
    budget: 'बजट (वैकल्पिक, ₹)',
    budgetPh: 'जैसे: 50000',
    submit: 'मेरी यात्रा बनाएं',
    planning: 'यात्रा बनाई जा रही है…',
    emptyTitle: 'आपकी यात्रा यहां दिखेगी',
    emptyText: 'फ़ॉर्म भरें, हम 5 चरणों की योजना बनाएंगे।',
    stageNames: {
      consult: 'शुरुआती परामर्श',
      tests: 'जांच',
      specialist: 'विशेषज्ञ से मिलना',
      treatment: 'इलाज',
      recovery: 'स्वास्थ्य लाभ और फ़ॉलो-अप',
    } as Record<StageKey, string>,
    tests: 'संभावित जांच',
    specialty: 'विशेषता',
    cost: 'अनुमानित खर्च',
    showHospitals: 'अस्पताल देखें',
    noCost: 'कोई लागत अनुमान नहीं',
    budgetOver: 'नोट: कुल खर्च आपके बजट से ऊपर हो सकता है।',
    footer: 'प्रोटोटाइप। लागत डेमो अनुमान है। असली चिकित्सा रिकॉर्ड न डालें।',
    errors: {
      short: 'कृपया स्थिति कम से कम 3 अक्षरों में लिखें।',
      nokey: 'सर्वर पर AI अभी कॉन्फ़िगर नहीं है।',
      server: 'योजना नहीं बन पाई। जांचें कि बैकएंड चल रहा है, फिर कोशिश करें।',
    },
    retry: 'दोबारा कोशिश करें',
    call112: 'अभी 112 कॉल करें',
  },
} as const;

const EXAMPLE_COUNT = 3;

function Header({ lang, onLang, t }: { lang: Lang; onLang: (l: Lang) => void; t: (typeof copy)[Lang] }) {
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
        <Link className="nav-link" href="/"><span className="nav-icon">⌂</span>{t.nav.home}</Link>
        <Link className="nav-link" href="/assistant"><span className="nav-icon">✦</span>{t.nav.assistant}</Link>
        <Link className="nav-link active" href="/journey" aria-current="page"><span className="nav-icon">↝</span>{t.nav.journey}</Link>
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
        <button className="profile-pill" type="button" aria-label="Open profile menu">
          <span className="avatar">R</span>
          <span className="profile-name">Rishikesh Singh</span>
          <span className="chevron">⌄</span>
        </button>
      </div>
    </header>
  );
}

function StageCard({ index, stage, t, lang }: { index: number; stage: JourneyResponse['stages'][number]; t: (typeof copy)[Lang]; lang: Lang }) {
  const key = stage.key as StageKey;
  const hasCost = stage.costMax > 0;
  return (
    <li className="jn-stage">
      <span className="jn-node" aria-hidden="true">{index + 1}</span>
      <article className="jn-card">
        <div className="jn-card-top">
          <div>
            <p className="jn-stage-label">{t.stageNames[key] ?? stage.key}</p>
            <h3>{stage.title}</h3>
          </div>
          {stage.timing && <span className="jn-timing">{stage.timing}</span>}
        </div>

        {stage.tests.length > 0 && (
          <div className="jn-block">
            <small>{t.tests}</small>
            <ul className="jn-tests">
              {stage.tests.map((test) => (
                <li key={test}>{test}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="jn-row">
          <div className="jn-block">
            <small>{t.specialty}</small>
            <span className="jn-chip">{stage.specialty}</span>
          </div>
          <div className="jn-block">
            <small>{t.cost}</small>
            <span className="jn-cost">
              {hasCost
                ? `${formatCurrency(stage.costMin)} – ${formatCurrency(stage.costMax)}`
                : t.noCost}
            </span>
          </div>
        </div>

        {stage.note && <p className="jn-note">{stage.note}</p>}

        <Link
          className="jn-link button-3d"
          href={`/hospitaldiscovery?specialty=${encodeURIComponent(stage.specialty)}`}
        >
          {t.showHospitals} <span>→</span>
        </Link>
        {lang === 'hi' && null}
      </article>
    </li>
  );
}

export default function JourneyPage() {
  const [lang, setLang] = useState<Lang>('en');
  const [condition, setCondition] = useState('');
  const [city, setCity] = useState('Bhopal');
  const [budget, setBudget] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<JourneyResponse | null>(null);

  const t = copy[lang];

  const budgetValue = Number(budget);
  const budgetTotal = result
    ? result.stages.reduce((sum, s) => sum + s.costMax, 0)
    : 0;
  const overBudget = Boolean(budget) && result !== null && budgetTotal > budgetValue;

  const run = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    setError(null);

    if (condition.trim().length < 3) {
      setError(t.errors.short);
      return;
    }

    setBusy(true);
    try {
      const data = await generateJourney({
        condition: condition.trim(),
        city: city.trim() || 'Bhopal',
        budgetMax: budget && budgetValue > 0 ? budgetValue : null,
        language: lang,
      });
      setResult(data);
    } catch (err) {
      setResult(null);
      setError(err instanceof ApiError && err.status === 503 ? t.errors.nokey : t.errors.server);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Header lang={lang} onLang={setLang} t={t} />

      <main className="jn-page section-shell">
        <section className="jn-hero">
          <div>
            <div className="jn-eyebrow"><span className="pulse-dot" />{t.eyebrow}</div>
            <h1 className="jn-title">{t.title}</h1>
            <p className="jn-sub">{t.subtitle}</p>
          </div>
        </section>

        <div className="jn-grid">
          <form className="jn-form raised-surface" onSubmit={run} noValidate>
            <label className="jn-field">
              <span>{t.condLabel}</span>
              <textarea
                rows={4}
                value={condition}
                onChange={(e) => setCondition(e.target.value)}
                placeholder={t.condPh}
                maxLength={500}
              />
            </label>

            <div className="jn-examples">
              {t.examples.slice(0, EXAMPLE_COUNT).map((example) => (
                <button key={example} type="button" className="jn-example" onClick={() => setCondition(example)}>
                  {example}
                </button>
              ))}
            </div>

            <div className="jn-row">
              <label className="jn-field">
                <span>{t.city}</span>
                <input value={city} onChange={(e) => setCity(e.target.value)} />
              </label>
              <label className="jn-field">
                <span>{t.budget}</span>
                <input
                  inputMode="numeric"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder={t.budgetPh}
                />
              </label>
            </div>

            {error && (
              <div className="jn-alert" role="alert">
                <span>{error}</span>
                <button type="button" className="jn-retry" onClick={() => void run()}>
                  {t.retry}
                </button>
              </div>
            )}

            <button className="button-3d jn-submit" type="submit" disabled={busy}>
              {busy ? t.planning : t.submit}
            </button>
          </form>

          <section className="jn-result" aria-live="polite">
            {busy && (
              <div className="jn-loading raised-surface">
                <span className="ai-dots" aria-hidden="true"><span /><span /><span /></span>
                {t.planning}
              </div>
            )}

            {!busy && !result && !error && (
              <div className="jn-empty raised-surface">
                <h2>{t.emptyTitle}</h2>
                <p>{t.emptyText}</p>
              </div>
            )}

            {!busy && result?.redFlag && (
              <div className="jn-emergency" role="alert">
                <strong>{result.message}</strong>
                <a className="jn-emergency-btn" href="tel:112">{t.call112}</a>
              </div>
            )}

            {!busy && result && !result.redFlag && (
              <>
                {overBudget && <p className="jn-warn">{t.budgetOver}</p>}
                <ol className="jn-timeline">
                  {result.stages.map((stage, index) => (
                    <StageCard key={stage.key} index={index} stage={stage} t={t} lang={lang} />
                  ))}
                </ol>
              </>
            )}

            {result && <p className="jn-footer">{result.disclaimer}</p>}
            <p className="jn-footer">{t.footer}</p>
          </section>
        </div>
      </main>
    </>
  );
}