'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ApiError } from '../../lib/api/client';
import {
  analyzeReport,
  SAMPLE_RESULT,
  type LabFlag,
  type ReportResult,
} from '../../lib/api/reports'; 
import '../hospitaldiscovery/discover.css';
import './reports.css';

type Lang = 'en' | 'hi';
type Status = 'idle' | 'loading' | 'done' | 'error';
type ErrorKey = 'noFile' | 'tooBig' | 'notImage' | 'noKey' | 'timeout' | 'server';

const MAX_MB = 15;

const en = {
  nav: { home: 'Home', journey: 'Journey', reports: 'Reports' },
  tagline: 'Find · Compare · Care',
  eyebrow: 'AI report reader',
  title: 'Upload your lab report',
  sub: 'Take a photo or choose an image. We read the test values and give a plain-language summary.',
  uploadTitle: 'Report image',
  chooseFile: 'Take photo or choose file',
  fileHint: 'JPG or PNG, up to 15 MB. Large photos are resized automatically.',
  noFile: 'No file chosen yet',
  analyze: 'Read my report',
  analyzing: 'Reading your report…',
  useSample: 'Try with sample report',
  sampleHint: 'Opens a pre-analyzed synthetic lab report. No upload needed.',
  privacy:
    'Use only sample or synthetic reports. Do not upload real personal or medical records. Free-tier AI may use prompts to improve Google products.',
  resultTitle: 'Extracted values',
  sourceLive: 'Live result from AI',
  sourceSample: 'Pre-analyzed sample',
  all: 'All',
  abnormal: 'Abnormal only',
  colTest: 'Test',
  colValue: 'Value',
  colRange: 'Normal range',
  colFlag: 'Status',
  summaryTitle: 'Summary',
  unclearTitle: 'Could not read clearly',
  disclaimer: 'This is not a diagnosis. Please review these results with a doctor.',
  reset: 'Start over',
  emptyTitle: 'Your results appear here',
  emptyText: 'Upload a report or try the sample to see the extracted values.',
  retry: 'Try again',
  flags: { high: 'High', low: 'Low', normal: 'Normal', unknown: 'Unknown' } as Record<LabFlag, string>,
  errors: {
    noFile: 'Please choose an image first.',
    tooBig: 'File is larger than 15 MB. Please choose a smaller photo.',
    notImage: 'This file is not a readable image. Use a JPG or PNG.',
    noKey: 'AI is not set up on the server yet. Try the sample report.',
    timeout: 'The AI took too long. Try again, or use the sample report.',
    server: 'Could not read the report right now. Try again in a moment.',
  } as Record<ErrorKey, string>,
};

type Copy = typeof en;

const hi: Copy = {
  nav: { home: 'होम', journey: 'यात्रा', reports: 'रिपोर्ट' },
  tagline: 'खोजें · तुलना करें · देखभाल',
  eyebrow: 'AI रिपोर्ट रीडर',
  title: 'अपनी लैब रिपोर्ट अपलोड करें',
  sub: 'फ़ोटो लें या इमेज चुनें। हम जांच के मान पढ़कर सरल भाषा में सार देंगे।',
  uploadTitle: 'रिपोर्ट की इमेज',
  chooseFile: 'फ़ोटो लें या फ़ाइल चुनें',
  fileHint: 'JPG या PNG, 15 MB तक। बड़ी फ़ोटो अपने आप छोटी हो जाती है।',
  noFile: 'अभी कोई फ़ाइल नहीं चुनी',
  analyze: 'मेरी रिपोर्ट पढ़ें',
  analyzing: 'रिपोर्ट पढ़ी जा रही है…',
  useSample: 'सैंपल रिपोर्ट से देखें',
  sampleHint: 'पहले से विश्लेषित सिंथेटिक लैब रिपोर्ट खुलेगी। अपलोड की ज़रूरत नहीं।',
  privacy:
    'केवल सैंपल या सिंथेटिक रिपोर्ट ही अपलोड करें। असली निजी या चिकित्सा रिकॉर्ड न डालें। फ्री-टियर AI प्रॉम्प्ट का उपयोग Google के उत्पाद सुधारने में कर सकता है।',
  resultTitle: 'निकाले गए मान',
  sourceLive: 'AI से ताज़ा परिणाम',
  sourceSample: 'पहले से विश्लेषित सैंपल',
  all: 'सभी',
  abnormal: 'केवल असामान्य',
  colTest: 'जांच',
  colValue: 'मान',
  colRange: 'सामान्य सीमा',
  colFlag: 'स्थिति',
  summaryTitle: 'सार',
  unclearTitle: 'साफ़ नहीं पढ़ा जा सका',
  disclaimer: 'यह निदान नहीं है। इन परिणामों पर किसी डॉक्टर से चर्चा करें।',
  reset: 'फिर से शुरू करें',
  emptyTitle: 'आपके परिणाम यहां दिखेंगे',
  emptyText: 'रिपोर्ट अपलोड करें या सैंपल देखें।',
  retry: 'दोबारा कोशिश करें',
  flags: { high: 'ज़्यादा', low: 'कम', normal: 'सामान्य', unknown: 'अज्ञात' } as Record<LabFlag, string>,
  errors: {
    noFile: 'पहले कोई इमेज चुनें।',
    tooBig: 'फ़ाइल 15 MB से बड़ी है। छोटी फ़ोटो चुनें।',
    notImage: 'यह फ़ाइल पढ़ी नहीं जा सकती। JPG या PNG उपयोग करें।',
    noKey: 'सर्वर पर AI अभी सेट नहीं है। सैंपल रिपोर्ट देखें।',
    timeout: 'AI को जवाब में बहुत समय लगा। दोबारा कोशिश करें, या सैंपल देखें।',
    server: 'अभी रिपोर्ट नहीं पढ़ी जा सकी। थोड़ी देर बाद फिर कोशिश करें।',
  } as Record<ErrorKey, string>,
};

const copy: Record<Lang, Copy> = { en, hi };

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
        <Link className="nav-link" href="/journey">
          <span className="nav-icon">↝</span>
          {t.nav.journey}
        </Link>
        <Link className="nav-link active" href="/reports" aria-current="page">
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

function FlagBadge({ flag, t }: { flag: LabFlag; t: Copy }) {
  return <span className={`rp-flag rp-flag-${flag}`}>{t.flags[flag]}</span>;
}

export default function ReportsPage() {
  const [lang, setLang] = useState<Lang>('en');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [errorKey, setErrorKey] = useState<ErrorKey | null>(null);
  const [result, setResult] = useState<ReportResult | null>(null);
  const [onlyAbnormal, setOnlyAbnormal] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const t = copy[lang];

  // Preview URL ko cleanup karo (memory leak se bachne ke liye)
  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const visibleTests = useMemo(() => {
    if (!result) return [];
    return onlyAbnormal ? result.tests.filter((x) => x.flag === 'high' || x.flag === 'low') : result.tests;
  }, [result, onlyAbnormal]);

  const abnormalCount = result ? result.tests.filter((x) => x.flag === 'high' || x.flag === 'low').length : 0;

  const onPick = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = event.target.files?.[0] ?? null;
    setErrorKey(null);
    if (!picked) return;
    if (picked.size > MAX_MB * 1024 * 1024) {
      setErrorKey('tooBig');
      setFile(null);
      return;
    }
    setFile(picked);
    setResult(null);
    setStatus('idle');
  };

  const run = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!file) {
      setErrorKey('noFile');
      return;
    }
    setStatus('loading');
    setErrorKey(null);
    try {
      const data = await analyzeReport(file, lang);
      setResult(data);
      setStatus('done');
    } catch (err) {
      setResult(null);
      setStatus('error');
      if (err instanceof ApiError) {
        if (err.status === 413 || err.message === 'FILE_TOO_LARGE') setErrorKey('tooBig');
        else if (err.message === 'NOT_AN_IMAGE') setErrorKey('notImage');
        else if (err.status === 503 || err.message === 'NO_KEY') setErrorKey('noKey');
        else setErrorKey('server');
      } else if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorKey('timeout');
      } else {
        setErrorKey('server');
      }
    }
  };

  const useSample = () => {
    setErrorKey(null);
    setResult(SAMPLE_RESULT);
    setStatus('done');
  };

  const reset = () => {
    setFile(null);
    setResult(null);
    setStatus('idle');
    setErrorKey(null);
    setOnlyAbnormal(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  return (
    <>
      <Header lang={lang} onLang={setLang} t={t} />

      <main className="rp-page section-shell">
        <section className="rp-hero">
          <div className="rp-eyebrow">
            <span className="pulse-dot" />
            {t.eyebrow}
          </div>
          <h1 className="rp-title">{t.title}</h1>
          <p className="rp-sub">{t.sub}</p>
        </section>

        <div className="rp-grid">
          <form className="rp-card rp-form" onSubmit={run} noValidate>
            <div className="rp-card-head">
              <span className="rp-icon" aria-hidden="true">▤</span>
              <h2>{t.uploadTitle}</h2>
            </div>

            <label className="rp-file">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={onPick}
                aria-label={t.chooseFile}
              />
              <span className="rp-file-btn">{t.chooseFile}</span>
            </label>
            <p className="rp-hint">{t.fileHint}</p>

            <div className="rp-preview" aria-live="polite">
              {preview ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={preview} alt={file?.name ?? 'Selected report'} />
              ) : (
                <p className="rp-muted">{t.noFile}</p>
              )}
            </div>

            {errorKey && (
              <div className="rp-alert" role="alert">
                <span>{t.errors[errorKey]}</span>
              </div>
            )}

            <button className="button-3d rp-submit" type="submit" disabled={status === 'loading'}>
              {status === 'loading' ? t.analyzing : t.analyze}
            </button>

            <div className="rp-sample">
              <button type="button" className="rp-ghost" onClick={useSample} disabled={status === 'loading'}>
                {t.useSample}
              </button>
              <p className="rp-hint">{t.sampleHint}</p>
            </div>

            <p className="rp-privacy">{t.privacy}</p>
          </form>

          <section className="rp-card rp-result" aria-live="polite">
            <div className="rp-card-head">
              <span className="rp-icon" aria-hidden="true">✓</span>
              <h2>{t.resultTitle}</h2>
            </div>

            {status === 'loading' && (
              <div className="rp-loading">
                <span className="rp-dots" aria-hidden="true"><span /><span /><span /></span>
                {t.analyzing}
              </div>
            )}

            {status !== 'loading' && !result && (
              <div className="rp-empty">
                <h3>{t.emptyTitle}</h3>
                <p>{t.emptyText}</p>
                {status === 'error' && (
                  <button type="button" className="button-3d" onClick={() => void run()}>
                    {t.retry}
                  </button>
                )}
              </div>
            )}

            {result && status !== 'loading' && (
              <>
                <div className="rp-result-top">
                  <span className={`rp-source rp-source-${result.source}`}>
                    {result.source === 'live' ? t.sourceLive : t.sourceSample}
                  </span>
                  <span className="rp-count">
                    {abnormalCount} / {result.tests.length}
                  </span>
                </div>

                <div className="rp-tabs" role="group" aria-label="Filter">
                  <button
                    type="button"
                    className={`rp-tab ${!onlyAbnormal ? 'active' : ''}`}
                    onClick={() => setOnlyAbnormal(false)}
                  >
                    {t.all}
                  </button>
                  <button
                    type="button"
                    className={`rp-tab ${onlyAbnormal ? 'active' : ''}`}
                    onClick={() => setOnlyAbnormal(true)}
                  >
                    {t.abnormal}
                  </button>
                </div>

                <div className="rp-table-wrap">
                  <table className="rp-table">
                    <thead>
                      <tr>
                        <th scope="col">{t.colTest}</th>
                        <th scope="col">{t.colValue}</th>
                        <th scope="col">{t.colRange}</th>
                        <th scope="col">{t.colFlag}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visibleTests.map((test) => (
                        <tr key={test.name}>
                          <th scope="row">{test.name}</th>
                          <td>
                            <strong>{test.value}</strong> <small>{test.unit}</small>
                          </td>
                          <td>{test.referenceRange || '—'}</td>
                          <td>
                            <FlagBadge flag={test.flag} t={t} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {result.summary.length > 0 && (
                  <div className="rp-block">
                    <h3>{t.summaryTitle}</h3>
                    <ul>
                      {result.summary.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.unclear.length > 0 && (
                  <div className="rp-block rp-unclear">
                    <h3>{t.unclearTitle}</h3>
                    <ul>
                      {result.unclear.map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="rp-disclaimer">{t.disclaimer}</p>

                <button type="button" className="rp-ghost rp-reset" onClick={reset}>
                  {t.reset}
                </button>
              </>
            )}
          </section>
        </div>
      </main>
    </>
  );
}