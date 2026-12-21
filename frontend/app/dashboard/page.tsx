'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { fetchHospitals } from '../../lib/api/hospitals';
import { getProfile, type ProfileDto } from '../../lib/api/profile';
import { readEstimates, type EstimateRecord } from '../../lib/storage';
import { formatCurrency, type Hospital } from '../hospitaldiscovery/data';
import AppShell, { type Lang } from './AppShell';
import '../hospitaldiscovery/discover.css';
import './dashboard.css';

const T = {
  en: {
    guest: 'Guest',
    greet: 'Namaste',
    metrics: {
      profile: 'Profile',
      estimates: 'Saved estimates',
      budget: 'Total of saved estimates',
      hospitals: 'Hospitals within 25 km',
    },
    profileSaved: 'Saved',
    profileEmpty: 'Not saved',
    profileHint: 'Name and basic details',
    estimatesHint: 'Open the cost estimator',
    budgetHint: 'Sum of your saved estimates',
    hospitalsHint: 'Open discovery',
    nearby: 'Nearby hospitals',
    locationOn: 'Location is on. Distances are shown from Bhopal center (demo).',
    cityLabel: 'City',
    mapTitle: 'Map of Bhopal',
    loading: 'Loading hospitals…',
    hospitalsError: 'Could not load hospitals. Check that the backend is running.',
    noHospitals: 'No hospitals found nearby.',
    viewAll: 'View all hospitals',
    estimateCard: 'Latest cost estimate',
    noEstimate: 'No estimate yet. Calculate one to see it here.',
    openEstimate: 'Open estimator',
    range: 'Range',
    confidence: { high: 'High', medium: 'Medium', low: 'Low' } as Record<string, string>,
    onboard: {
      title: 'Complete your profile',
      text: 'Save your name and basic details. They load again every time you come back.',
      button: 'Go to profile',
    },
    journeyCard: {
      title: 'Plan your care journey',
      text: 'Describe the situation and get a step by step path with tests and indicative costs.',
      button: 'Open journey planner',
    },
    quickTitle: 'Quick actions',
    quick: {
      assistant: 'Ask assistant',
      hospital: 'Find hospital',
      estimate: 'Estimate cost',
      journey: 'Journey planner',
      reports: 'Upload report',
      compare: 'Compare hospitals',
    },
    footer:
      'Prototype. Hospital names and locations are from OpenStreetMap. Costs and other details are synthetic demo values.',
  },
  hi: {
    guest: 'अतिथि',
    greet: 'नमस्ते',
    metrics: {
      profile: 'प्रोफ़ाइल',
      estimates: 'सहेजे गए अनुमान',
      budget: 'सहेजे अनुमानों का कुल योग',
      hospitals: '25 km में अस्पताल',
    },
    profileSaved: 'सहेजा गया',
    profileEmpty: 'सहेजा नहीं गया',
    profileHint: 'नाम और बुनियादी जानकारी',
    estimatesHint: 'खर्च अनुमानक खोलें',
    budgetHint: 'आपके सहेजे अनुमानों का योग',
    hospitalsHint: 'अस्पताल खोजें',
    nearby: 'नज़दीकी अस्पताल',
    locationOn: 'लोकेशन चालू है। दूरी भोपाल केंद्र से दिखाई जा रही है (डेमो)।',
    cityLabel: 'शहर',
    mapTitle: 'भोपाल का मैप',
    loading: 'अस्पताल लोड हो रहे हैं…',
    hospitalsError: 'अस्पताल लोड नहीं हो पाए। जांचें कि बैकएंड चल रहा है।',
    noHospitals: 'नज़दीक कोई अस्पताल नहीं मिला।',
    viewAll: 'सभी अस्पताल देखें',
    estimateCard: 'ताज़ा खर्च अनुमान',
    noEstimate: 'अभी कोई अनुमान नहीं। यहां देखने के लिए एक अनुमान निकालें।',
    openEstimate: 'अनुमानक खोलें',
    range: 'सीमा',
    confidence: { high: 'उच्च', medium: 'मध्यम', low: 'कम' } as Record<string, string>,
    onboard: {
      title: 'अपनी प्रोफ़ाइल पूरी करें',
      text: 'अपना नाम और बुनियादी जानकारी सहेजें। वापस आने पर यही दिखेगी।',
      button: 'प्रोफ़ाइल पर जाएं',
    },
    journeyCard: {
      title: 'अपनी देखभाल की यात्रा बनाएं',
      text: 'स्थिति बताएं और जांच व अनुमानित खर्च के साथ चरण-दर-चरण रास्ता पाएं।',
      button: 'यात्रा योजनाकार खोलें',
    },
    quickTitle: 'त्वरित कार्य',
    quick: {
      assistant: 'सहायक से पूछें',
      hospital: 'अस्पताल खोजें',
      estimate: 'खर्च अनुमान',
      journey: 'यात्रा योजनाकार',
      reports: 'रिपोर्ट अपलोड करें',
      compare: 'अस्पतालों की तुलना',
    },
    footer:
      'प्रोटोटाइप। अस्पतालों के नाम और स्थान OpenStreetMap से हैं। लागत और अन्य विवरण सिंथेटिक डेमो मान हैं।',
  },
};

function Card({
  icon,
  title,
  children,
  className = '',
}: {
  icon: string;
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`db-card ${className}`}>
      <div className="db-card-head">
        <span className="db-icon" aria-hidden="true">
          {icon}
        </span>
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Metric({
  href,
  label,
  value,
  hint,
}: {
  href: string;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <Link className="db-metric" href={href}>
      <small>{label}</small>
      <strong>{value}</strong>
      <span>{hint}</span>
    </Link>
  );
}

export default function DashboardPage() {
  const [lang, setLang] = useState<Lang>('en');
  const [profile, setProfile] = useState<ProfileDto | null>(null);
  const [profileState, setProfileState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [estimates, setEstimates] = useState<EstimateRecord[]>([]);
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [hospitalTotal, setHospitalTotal] = useState(0);
  const [hospitalState, setHospitalState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [geo, setGeo] = useState<'checking' | 'granted' | 'denied'>('checking');
  const [today, setToday] = useState('');

  const t = T[lang];
  const locale = lang === 'hi' ? 'hi-IN' : 'en-IN';
  const profileComplete = Boolean(profile?.name);
  const latest = estimates[0] ?? null;
  const budgetTotal = estimates.reduce((sum, e) => sum + e.total, 0);

  // Profile load (backend se)
  useEffect(() => {
    getProfile()
      .then((p) => {
        setProfile(p);
        setProfileState('ready');
      })
      .catch(() => setProfileState('error'));
  }, []);

 
  useEffect(() => {
    setEstimates(readEstimates());
  }, []);

 
  useEffect(() => {
    if (!navigator.geolocation) {
      setGeo('denied');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setGeo('granted'),
      () => setGeo('denied'),
      { timeout: 8000 },
    );
  }, []);

  
  useEffect(() => {
    let cancelled = false;
    fetchHospitals({ sort: 'distance', maxDistance: 25, pageSize: 3 })
      .then((data) => {
        if (cancelled) return;
        setHospitals(data.items);
        setHospitalTotal(data.total);
        setHospitalState('ready');
      })
      .catch(() => {
        if (!cancelled) setHospitalState('error');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  
  useEffect(() => {
    setToday(
      new Date().toLocaleDateString(locale, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    );
  }, [locale]);

  return (
    <AppShell lang={lang} onLang={setLang}>
      
      <section className="db-greeting">
        <h1>
          {t.greet}, {profileState === 'loading' ? '…' : profile?.name || t.guest}
        </h1>
        <p>{today}</p>
      </section>

      <section className="db-metrics" aria-label="Summary">
        <Metric
          href="/profile"
          label={t.metrics.profile}
          value={profileComplete ? t.profileSaved : t.profileEmpty}
          hint={t.profileHint}
        />
        <Metric
          href="/estimate"
          label={t.metrics.estimates}
          value={String(estimates.length)}
          hint={t.estimatesHint}
        />
        <Metric
          href="/estimate"
          label={t.metrics.budget}
          value={formatCurrency(budgetTotal)}
          hint={t.budgetHint}
        />
        <Metric
          href="/hospitaldiscovery"
          label={t.metrics.hospitals}
          value={hospitalState === 'ready' ? String(hospitalTotal) : '—'}
          hint={t.hospitalsHint}
        />
      </section>

      {/* Row 3: nearby hospitals + latest estimate */}
      <div className="db-row">
        <Card icon="⌖" title={t.nearby}>
          {geo === 'granted' ? (
            <p className="db-note">{t.locationOn}</p>
          ) : (
            <label className="db-field">
              <span>{t.cityLabel}</span>
              <select defaultValue="Bhopal">
                <option value="Bhopal">Bhopal, Madhya Pradesh</option>
              </select>
            </label>
          )}

          <iframe
            className="db-map"
            title={t.mapTitle}
            loading="lazy"
            src="https://www.openstreetmap.org/export/embed.html?bbox=77.33%2C23.18%2C77.50%2C23.33&layer=mapnik"
          />

          {hospitalState === 'loading' && <p className="db-muted">{t.loading}</p>}
          {hospitalState === 'error' && <p className="db-alert">{t.hospitalsError}</p>}
          {hospitalState === 'ready' && hospitals.length === 0 && (
            <p className="db-muted">{t.noHospitals}</p>
          )}

          {hospitalState === 'ready' && hospitals.length > 0 && (
            <ul className="db-list">
              {hospitals.map((h) => (
                <li key={h.id}>
                  <Link className="db-list-link" href={`/hospitals/${h.id}`}>
                    <strong>{h.name}</strong>
                    <span>
                      {h.type} · {h.distance} km
                    </span>
                  </Link>
                  <em>{formatCurrency(h.cost)}</em>
                </li>
              ))}
            </ul>
          )}

          <Link className="db-link" href="/hospitaldiscovery">
            {t.viewAll} →
          </Link>
        </Card>

        <Card icon="₹" title={t.estimateCard}>
          {latest ? (
            <div className="db-estimate">
              <p className="db-estimate-proc">{latest.procedure}</p>
              <strong className="db-estimate-total">{formatCurrency(latest.total)}</strong>
              <span className="db-range">
                {t.range}: {formatCurrency(latest.rangeMin)} – {formatCurrency(latest.rangeMax)}
              </span>
              <small className="db-muted">
                {t.confidence[latest.confidence]} ·{' '}
                {new Date(latest.createdAt).toLocaleDateString(locale)}
              </small>
            </div>
          ) : (
            <div className="db-empty">
              <p className="db-muted">{t.noEstimate}</p>
              <Link className="button-3d db-btn" href="/estimate">
                {t.openEstimate}
              </Link>
            </div>
          )}
        </Card>
      </div>

      {/* Row 4: profile onboarding ya journey card */}
      <div className="db-row">
        {profileState === 'ready' && !profileComplete ? (
          <Card icon="✚" title={t.onboard.title} className="db-onboard">
            <p className="db-muted">{t.onboard.text}</p>
            <Link className="button-3d db-btn" href="/profile">
              {t.onboard.button}
            </Link>
          </Card>
        ) : (
          <Card icon="↝" title={t.journeyCard.title}>
            <p className="db-muted">{t.journeyCard.text}</p>
            <Link className="button-3d db-btn" href="/journey">
              {t.journeyCard.button}
            </Link>
          </Card>
        )}
      </div>

      {/* Row 5: quick actions */}
      <section className="db-quick-wrap" aria-label={t.quickTitle}>
        <h2 className="db-section-title">{t.quickTitle}</h2>
        <div className="db-quick">
          <Link className="db-quick-tile" href="/assistant">
            <span className="db-quick-icon" aria-hidden="true">✦</span>
            {t.quick.assistant}
          </Link>
          <Link className="db-quick-tile" href="/hospitaldiscovery">
            <span className="db-quick-icon" aria-hidden="true">⌕</span>
            {t.quick.hospital}
          </Link>
          <Link className="db-quick-tile" href="/estimate">
            <span className="db-quick-icon" aria-hidden="true">₹</span>
            {t.quick.estimate}
          </Link>
          <Link className="db-quick-tile" href="/journey">
            <span className="db-quick-icon" aria-hidden="true">↝</span>
            {t.quick.journey}
          </Link>
          <Link className="db-quick-tile" href="/reports">
            <span className="db-quick-icon" aria-hidden="true">▤</span>
            {t.quick.reports}
          </Link>
          <Link className="db-quick-tile" href="/compare">
            <span className="db-quick-icon" aria-hidden="true">⚖</span>
            {t.quick.compare}
          </Link>
        </div>
      </section>

      <p className="db-footer">{t.footer}</p>
    </AppShell>
  );
}