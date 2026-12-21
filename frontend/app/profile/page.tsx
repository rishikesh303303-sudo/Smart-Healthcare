'use client';


import Link from 'next/link';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { ApiError } from '../../lib/api/client';
import {
  getConsents,
  getProfile,
  saveProfile,
  setConsent,
  type ConsentDto,
  type ProfileDto,
} from '../../lib/api/profile';
import '../hospitaldiscovery/discover.css';
import './profile.css';

type Lang = 'en' | 'hi';
type MsgKey = 'name' | 'consent' | 'save' | 'load';
type Msg = { kind: 'error'; key: MsgKey } | { kind: 'ok' };

type Form = {
  name: string;
  ageGroup: string;
  city: string;
  notes: string;
  consent: boolean;
};

const EMPTY: Form = {
  name: '',
  ageGroup: '18-40',
  city: 'Bhopal',
  notes: '',
  consent: false,
};

const copy = {
  en: {
    nav: { home: 'Home', assistant: 'Assistant', discover: 'Discover', compare: 'Compare', profile: 'Profile' },
    tagline: 'Find · Compare · Care',
    eyebrow: 'Private profile',
    title: 'Your details',
    subtitle: 'Save your basic details and health notes. They load again every time you come back.',
    statusSaved: 'Saved',
    statusEmpty: 'Not saved yet',
    personal: 'Personal details',
    name: 'Full name',
    namePh: 'Enter your name',
    age: 'Age group',
    city: 'City',
    cityPh: 'City name',
    health: 'Health notes',
    healthHint: 'Optional. Stored encrypted and visible only to you.',
    healthPh: 'Anything about your health you want to remember',
    healthLocked: 'Turn on consent below to write health notes.',
    consent: 'Consent',
    consentText: 'Allow HealthCare+ to save these details for my care planning.',
    allowed: 'Allowed',
    notAllowed: 'Not allowed',
    save: 'Save details',
    saving: 'Saving…',
    summary: 'Saved details',
    summaryEmpty: 'Nothing saved yet. Fill the form and press Save.',
    notes: 'Health notes',
    lastSaved: 'Last saved',
    footer: 'Prototype build. Please do not enter real personal or medical records.',
    ok: 'Your details are saved.',
    retry: 'Try again',
    errors: {
      name: 'Name must be at least 2 characters.',
      consent: 'Allow consent to save health notes.',
      save: 'Could not save. Check that the backend is running.',
      load: 'Could not reach the server. You can still fill the form.',
    },
    ageOptions: [
      { value: 'Under 18', label: 'Under 18' },
      { value: '18-40', label: '18–40' },
      { value: '41-60', label: '41–60' },
      { value: '60+', label: '60+' },
    ],
  },
  hi: {
    nav: { home: 'होम', assistant: 'सहायक', discover: 'डिस्कवर', compare: 'तुलना', profile: 'प्रोफ़ाइल' },
    tagline: 'खोजें · तुलना करें · देखभाल',
    eyebrow: 'निजी प्रोफ़ाइल',
    title: 'आपकी जानकारी',
    subtitle: 'अपनी बुनियादी जानकारी और स्वास्थ्य नोट्स सहेजें। वापस आने पर यही जानकारी दिखेगी।',
    statusSaved: 'सहेजा गया',
    statusEmpty: 'अभी सहेजा नहीं गया',
    personal: 'व्यक्तिगत जानकारी',
    name: 'पूरा नाम',
    namePh: 'अपना नाम लिखें',
    age: 'आयु वर्ग',
    city: 'शहर',
    cityPh: 'शहर का नाम',
    health: 'स्वास्थ्य नोट्स',
    healthHint: 'वैकल्पिक। एन्क्रिप्टेड रूप में सहेजा जाता है, केवल आपको दिखता है।',
    healthPh: 'स्वास्थ्य से जुड़ी जो बात आप याद रखना चाहें',
    healthLocked: 'स्वास्थ्य नोट्स लिखने के लिए नीचे सहमति चालू करें।',
    consent: 'सहमति',
    consentText: 'HealthCare+ को मेरी देखभाल की योजना के लिए ये जानकारी सहेजने की अनुमति दें।',
    allowed: 'अनुमति है',
    notAllowed: 'अनुमति नहीं',
    save: 'जानकारी सहेजें',
    saving: 'सहेजा जा रहा है…',
    summary: 'सहेजी गई जानकारी',
    summaryEmpty: 'अभी कुछ सहेजा नहीं गया। फ़ॉर्म भरें और सहेजें दबाएं।',
    notes: 'स्वास्थ्य नोट्स',
    lastSaved: 'अंतिम बार सहेजा',
    footer: 'यह प्रोटोटाइप है। कृपया असली निजी या चिकित्सा रिकॉर्ड न डालें।',
    ok: 'आपकी जानकारी सहेज दी गई है।',
    retry: 'दोबारा कोशिश करें',
    errors: {
      name: 'नाम कम से कम 2 अक्षर का होना चाहिए।',
      consent: 'स्वास्थ्य नोट्स सहेजने के लिए सहमति चालू करें।',
      save: 'सहेजा नहीं जा सका। जांचें कि बैकएंड चल रहा है।',
      load: 'सर्वर तक पहुंच नहीं बन पाई। आप फिर भी फ़ॉर्म भर सकते हैं।',
    },
    ageOptions: [
      { value: 'Under 18', label: '18 से कम' },
      { value: '18-40', label: '18–40' },
      { value: '41-60', label: '41–60' },
      { value: '60+', label: '60+' },
    ],
  },
} as const;

type Copy = (typeof copy)[Lang];

function formatDate(iso: string, lang: Lang): string {
  return new Date(iso).toLocaleString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function Header({
  lang,
  onLang,
  t,
  name,
}: {
  lang: Lang;
  onLang: (lang: Lang) => void;
  t: Copy;
  name: string;
}) {
  return (
    <header className="topbar" id="topbar">
      <Link className="brand" href="/" aria-label="HealthCare+ home">
        <span className="brand-mark" aria-hidden="true">
          <span className="brand-cross" />
          <span className="brand-heart">♥</span>
        </span>
        <span className="brand-copy">
          <strong>
            HealthCare<span>+</span>
          </strong>
          <small>{t.tagline}</small>
        </span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        <Link className="nav-link" href="/">
          <span className="nav-icon">⌂</span>
          {t.nav.home}
        </Link>
        <Link className="nav-link" href="/assistant">
          <span className="nav-icon">✦</span>
          {t.nav.assistant}
        </Link>
        <Link className="nav-link" href="/hospitaldiscovery">
          <span className="nav-icon search-icon" />
          {t.nav.discover}
        </Link>
        <Link className="nav-link" href="/compare">
          <span className="nav-icon">⚖</span>
          {t.nav.compare}
        </Link>
        <Link className="nav-link active" href="/profile" aria-current="page">
          <span className="nav-icon">◉</span>
          {t.nav.profile}
        </Link>
      </nav>

      <div className="header-actions">
        <div className="language-switch" role="group" aria-label="Language">
          <button
            type="button"
            className={`language-btn ${lang === 'en' ? 'active' : ''}`}
            onClick={() => onLang('en')}
          >
            <span>◎</span> English
          </button>
          <button
            type="button"
            className={`language-btn ${lang === 'hi' ? 'active' : ''}`}
            onClick={() => onLang('hi')}
          >
            हिन्दी
          </button>
        </div>
        <div className="profile-pill">
          <span className="avatar">{name.charAt(0).toUpperCase()}</span>
          <span className="profile-name">{name}</span>
        </div>
      </div>
    </header>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="pf-field">
      <span className="pf-label">{label}</span>
      {children}
    </label>
  );
}

export default function ProfilePage() {
  const [lang, setLang] = useState<Lang>('en');
  const [form, setForm] = useState<Form>(EMPTY);
  const [serverConsent, setServerConsent] = useState(false);
  const [saved, setSaved] = useState<ProfileDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<Msg | null>(null);

  const t = copy[lang];

  const applyProfile = (profile: ProfileDto, consents: ConsentDto[]) => {
    const granted = consents.some((c) => c.purpose === 'health_profile' && c.granted);
    setForm({
      name: profile.name,
      ageGroup: profile.ageGroup || '18-40',
      city: profile.city || 'Bhopal',
      notes: profile.healthNotes ?? '',
      consent: granted,
    });
    setServerConsent(granted);
    setSaved(profile.name ? profile : null);
    setLang(profile.language === 'hi' ? 'hi' : 'en');
  };

  const load = async () => {
    setLoading(true);
    try {
      const [profile, consents] = await Promise.all([getProfile(), getConsents()]);
      applyProfile(profile, consents);
      setMsg(null);
    } catch {
      setMsg({ kind: 'error', key: 'load' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    
  }, []);

  const update = <K extends keyof Form>(key: K, value: Form[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const onSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMsg(null);

    if (form.name.trim().length < 2) {
      setMsg({ kind: 'error', key: 'name' });
      return;
    }
    if (!form.consent && form.notes.trim()) {
      setMsg({ kind: 'error', key: 'consent' });
      return;
    }

    setBusy(true);
    try {
      if (form.consent !== serverConsent) {
        await setConsent('health_profile', form.consent);
      }
      const profile = await saveProfile({
        name: form.name.trim(),
        ageGroup: form.ageGroup,
        city: form.city.trim() || 'Bhopal',
        language: lang,
        healthNotes: form.consent ? form.notes.trim() : null,
      });
      setServerConsent(form.consent);
      setSaved(profile);
      setMsg({ kind: 'ok' });
    } catch (err) {
      const key: MsgKey = err instanceof ApiError && err.status === 403 ? 'consent' : 'save';
      setMsg({ kind: 'error', key });
    } finally {
      setBusy(false);
    }
  };

  const displayName = saved?.name || 'Guest';

  return (
    <>
      <Header lang={lang} onLang={setLang} t={t} name={displayName} />

      <main className="pf-page section-shell">
        <section className="pf-hero">
          <div>
            <div className="pf-eyebrow">
              <span className="pulse-dot" />
              {t.eyebrow}
            </div>
            <h1 className="pf-title">{t.title}</h1>
            <p className="pf-sub">{t.subtitle}</p>
          </div>
          <span className={`pf-status ${saved ? 'is-saved' : 'is-empty'}`}>
            {saved ? t.statusSaved : t.statusEmpty}
          </span>
        </section>

        <div className="pf-grid">
          <form className="pf-stack" onSubmit={onSave} noValidate>
            <section className="pf-card">
              <div className="pf-card-head">
                <span className="pf-icon" aria-hidden="true">👤</span>
                <h2>{t.personal}</h2>
              </div>

              <Field label={t.name}>
                <input
                  className="pf-input"
                  value={form.name}
                  onChange={(e) => update('name', e.target.value)}
                  placeholder={t.namePh}
                  autoComplete="name"
                  disabled={loading}
                />
              </Field>

              <div className="pf-field">
                <span className="pf-label">{t.age}</span>
                <div className="pf-chips" role="group" aria-label={t.age}>
                  {t.ageOptions.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      className="pf-chip"
                      aria-pressed={form.ageGroup === option.value}
                      onClick={() => update('ageGroup', option.value)}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>

              <Field label={t.city}>
                <input
                  className="pf-input"
                  value={form.city}
                  onChange={(e) => update('city', e.target.value)}
                  placeholder={t.cityPh}
                  disabled={loading}
                />
              </Field>
            </section>

            <section className="pf-card">
              <div className="pf-card-head">
                <span className="pf-icon" aria-hidden="true">✚</span>
                <h2>{t.health}</h2>
              </div>
              <p className="pf-hint">{t.healthHint}</p>

              <textarea
                className="pf-input pf-textarea"
                rows={4}
                value={form.notes}
                onChange={(e) => update('notes', e.target.value)}
                placeholder={t.healthPh}
                disabled={!form.consent || loading}
                aria-label={t.health}
              />
              {!form.consent && <p className="pf-lock">{t.healthLocked}</p>}
            </section>

            <section className="pf-card">
              <div className="pf-card-head">
                <span className="pf-icon" aria-hidden="true">✓</span>
                <h2>{t.consent}</h2>
              </div>

              <div className="pf-consent-row">
                <p>{t.consentText}</p>
                <button
                  type="button"
                  role="switch"
                  aria-checked={form.consent}
                  aria-label={t.consent}
                  className="pf-switch"
                  onClick={() => update('consent', !form.consent)}
                />
              </div>
              <p className="pf-switch-label">{form.consent ? t.allowed : t.notAllowed}</p>
            </section>

            {msg && (
              <div className={`pf-alert ${msg.kind === 'ok' ? 'is-ok' : 'is-error'}`} role="alert">
                <span>{msg.kind === 'ok' ? t.ok : t.errors[msg.key]}</span>
                {msg.kind === 'error' && msg.key === 'load' && (
                  <button type="button" className="pf-retry" onClick={() => void load()}>
                    {t.retry}
                  </button>
                )}
              </div>
            )}

            <button className="button-3d pf-save" type="submit" disabled={busy || loading}>
              {busy ? t.saving : t.save}
            </button>
          </form>

          <aside className="pf-card pf-summary" aria-live="polite">
            <div className="pf-card-head">
              <span className="pf-icon" aria-hidden="true">▤</span>
              <h2>{t.summary}</h2>
            </div>

            {saved ? (
              <>
                <dl className="pf-dl">
                  <div>
                    <dt>{t.name}</dt>
                    <dd>{saved.name}</dd>
                  </div>
                  <div>
                    <dt>{t.age}</dt>
                    <dd>{t.ageOptions.find((o) => o.value === saved.ageGroup)?.label ?? saved.ageGroup}</dd>
                  </div>
                  <div>
                    <dt>{t.city}</dt>
                    <dd>{saved.city}</dd>
                  </div>
                  <div>
                    <dt>{t.notes}</dt>
                    <dd>{saved.healthNotes || t.notAllowed}</dd>
                  </div>
                  <div>
                    <dt>{t.lastSaved}</dt>
                    <dd>{formatDate(saved.updatedAt, lang)}</dd>
                  </div>
                </dl>
              </>
            ) : (
              <p className="pf-muted">{t.summaryEmpty}</p>
            )}
          </aside>
        </div>

        <p className="pf-footer">{t.footer}</p>
      </main>
    </>
  );
}