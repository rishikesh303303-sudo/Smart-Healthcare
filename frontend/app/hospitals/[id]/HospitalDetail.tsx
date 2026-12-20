'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { formatCurrency, type Hospital, type Language } from '../../hospitaldiscovery/data';
import '../../hospitaldiscovery/discover.css';
import './HospitalDetail.css';
import {
  STORAGE_KEY,
  getCostBreakdown,
  getDoctors,
  getFacts,
  readCompareIds,
} from './detail-data';

const en = {
  home: 'Home',
  discover: 'Discover',
  compare: 'Compare',
  back: '← Back to Discover',
  about: 'About this facility',
  facts: 'Key facts',
  estimated: 'Estimated cost (surgery)',
  distance: 'Distance',
  pmjay: 'PM-JAY',
  empanelled: 'Empanelled',
  notListed: 'Not listed',
  beds: 'Beds (demo)',
  specialties: 'Specialties',
  services: 'Services',
  cost: 'Indicative cost breakdown',
  costNote: 'Split is synthetic, for layout demo. Total matches the estimated surgery cost.',
  total: 'Total',
  doctors: 'Doctors (demo schedule)',
  emergency: 'Emergency',
  emergencyYes: 'This facility has emergency care.',
  emergencyNo: 'Emergency care is not listed here. Call 112 for the nearest help.',
  call112: 'Call 112',
  call108: 'Call 108 (ambulance)',
  directions: 'Get directions',
  addCompare: 'Add to compare',
  inCompare: '✓ Added to compare',
  footnote:
    'Costs are indicative estimates, not final bills. Doctors, schedules and beds are demo data for this prototype.',
  costLabels: {
    consultation: 'Consultation',
    diagnostics: 'Diagnostics',
    procedure: 'Procedure / surgery',
    medicines: 'Medicines (approx.)',
  },
};

const hi: typeof en = {
  home: 'होम',
  discover: 'डिस्कवर',
  compare: 'तुलना',
  back: '← डिस्कवर पर वापस',
  about: 'इस संस्थान के बारे में',
  facts: 'मुख्य जानकारी',
  estimated: 'अनुमानित खर्च (सर्जरी)',
  distance: 'दूरी',
  pmjay: 'PM-JAY',
  empanelled: 'सूचीबद्ध',
  notListed: 'सूचीबद्ध नहीं',
  beds: 'बेड (डेमो)',
  specialties: 'विशेषताएं',
  services: 'सेवाएं',
  cost: 'अनुमानित खर्च का विवरण',
  costNote: 'विभाजन डेमो के लिए है। कुल अनुमानित सर्जरी खर्च के बराबर है।',
  total: 'कुल',
  doctors: 'डॉक्टर (डेमो समय-सारणी)',
  emergency: 'इमरजेंसी',
  emergencyYes: 'इस संस्थान में इमरजेंसी सुविधा है।',
  emergencyNo: 'यहाँ इमरजेंसी सुविधा सूचीबद्ध नहीं है। नज़दीकी मदद के लिए 112 पर कॉल करें।',
  call112: '112 पर कॉल',
  call108: '108 पर कॉल (एम्बुलेंस)',
  directions: 'रास्ता देखें',
  addCompare: 'तुलना में जोड़ें',
  inCompare: '✓ तुलना में जुड़ा है',
  footnote:
    'लागत केवल अनुमान है, अंतिम बिल नहीं। डॉक्टर, समय-सारणी और बेड इस प्रोटोटाइप के डेमो डेटा हैं।',
  costLabels: {
    consultation: 'परामर्श',
    diagnostics: 'जाँच',
    procedure: 'प्रक्रिया / सर्जरी',
    medicines: 'दवाइयाँ (लगभग)',
  },
};

const copy: Record<Language, typeof en> = { en, hi };

function Header({
  language,
  onLanguage,
  t,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  t: typeof en;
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
          <small>Find · Compare · Care</small>
        </span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        <Link className="nav-link" href="/">
          <span className="nav-icon">⌂</span>
          {t.home}
        </Link>
        <Link className="nav-link" href="/hospitaldiscovery">
          <span className="nav-icon search-icon" />
          {t.discover}
        </Link>
        <Link className="nav-link" href="/compare">
          <span className="nav-icon">⚖</span>
          {t.compare}
        </Link>
      </nav>

      <div className="header-actions">
        <div className="language-switch" role="group" aria-label="Language selection">
          <button
            className={`language-btn ${language === 'en' ? 'active' : ''}`}
            onClick={() => onLanguage('en')}
            type="button"
          >
            <span>◎</span> English
          </button>
          <button
            className={`language-btn ${language === 'hi' ? 'active' : ''}`}
            onClick={() => onLanguage('hi')}
            type="button"
          >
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

function Card({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`hd-card ${className}`}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}

export default function HospitalDetail({ hospital }: { hospital: Hospital }) {
  const [language, setLanguage] = useState<Language>('en');
  const [inCompare, setInCompare] = useState(false);
  const t = copy[language];

  const facts = getFacts(hospital);
  const doctors = getDoctors(hospital);
  const breakdown = getCostBreakdown(hospital);
  const [lat, lng] = hospital.coords;
  const mapUrl = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=16/${lat}/${lng}`;

  useEffect(() => {
    setInCompare(readCompareIds().includes(hospital.id));
  }, [hospital.id]);

  const toggleCompare = () => {
    const ids = readCompareIds();
    const next = ids.includes(hospital.id)
      ? ids.filter((id) => id !== hospital.id)
      : [...ids, hospital.id].slice(-4);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setInCompare(next.includes(hospital.id));
  };

  return (
    <>
      <Header language={language} onLanguage={setLanguage} t={t} />

      <main className="hd-main section-shell">
        <Link className="hd-back" href="/hospitaldiscovery">
          {t.back}
        </Link>

        {/* Hero */}
        <section className="hd-hero">
          <img className="hd-hero-img" src={hospital.image} alt={`${hospital.name} building`} />

          <div className="hd-hero-body">
            <div className="hd-badges">
              <span className="facility-badge">{hospital.type}</span>
              {hospital.pmJay && (
                <span className="pmjay-badge">
                  <span className="shield">✓</span>
                  {t.pmjay}
                </span>
              )}
            </div>

            <h1>{hospital.name}</h1>
            <p className="hd-meta">
              <span className="mini-pin">●</span>
              {hospital.city} · {hospital.distance} km
            </p>
            <p className="hd-desc">{hospital.description}</p>

            <div className="hd-actions">
              <button className="button-3d" type="button" onClick={toggleCompare}>
                {inCompare ? t.inCompare : t.addCompare}
              </button>
              <a
                className="location-pill raised-control"
                href={mapUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t.directions}
              </a>
            </div>
          </div>
        </section>

        {/* Key facts */}
        <section className="hd-facts" aria-label={t.facts}>
          <div className="detail-stat">
            <small>{t.estimated}</small>
            <strong>{formatCurrency(hospital.cost)}</strong>
          </div>
          <div className="detail-stat">
            <small>{t.distance}</small>
            <strong>{hospital.distance} km</strong>
          </div>
          <div className="detail-stat">
            <small>{t.pmjay}</small>
            <strong>{hospital.pmJay ? t.empanelled : t.notListed}</strong>
          </div>
          <div className="detail-stat">
            <small>{t.beds}</small>
            <strong>{facts.beds > 0 ? facts.beds : '—'}</strong>
          </div>
        </section>

        <div className="hd-grid">
          <Card title={t.specialties}>
            <div className="hd-chips">
              {hospital.specialties.map((specialty) => (
                <span className="hd-chip" key={specialty}>
                  {specialty}
                </span>
              ))}
              {hospital.more > 0 && <span className="hd-chip hd-chip-muted">+{hospital.more}</span>}
            </div>

            <h2 className="hd-subtitle">{t.services}</h2>
            <div className="hd-chips">
              {hospital.services.map((service) => (
                <span className="hd-chip" key={service}>
                  {service}
                </span>
              ))}
            </div>
          </Card>

          <Card title={t.cost}>
            <div className="hd-bars">
              {breakdown.map((item) => {
                const pct = Math.round((item.amount / hospital.cost) * 100);
                return (
                  <div key={item.key}>
                    <div className="hd-bar-head">
                      <span>{t.costLabels[item.key as keyof typeof t.costLabels]}</span>
                      <span>
                        {formatCurrency(item.amount)} · {pct}%
                      </span>
                    </div>
                    <div className="hd-bar-track">
                      <div className="hd-bar-fill" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hd-total">
              <span>{t.total}</span>
              <span>{formatCurrency(hospital.cost)}</span>
            </div>
            <p className="hd-note">{t.costNote}</p>
          </Card>
        </div>

        <Card title={t.doctors} className="hd-full">
          <div className="hd-doctors">
            {doctors.map((doctor) => (
              <div className="hd-doctor" key={`${doctor.name}-${doctor.specialty}`}>
                <div>
                  <strong>{doctor.name}</strong>
                  <small>{doctor.specialty}</small>
                </div>
                <span className="hd-doctor-note">{doctor.schedule}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card title={t.emergency} className="hd-emergency">
          <p>{facts.emergency ? t.emergencyYes : t.emergencyNo}</p>
          <div className="hd-emergency-btns">
            <a className="hd-danger" href="tel:112">
              {t.call112}
            </a>
            <a className="hd-danger hd-danger-soft" href="tel:108">
              {t.call108}
            </a>
          </div>
        </Card>

        <p className="hd-footnote">{t.footnote}</p>
      </main>
    </>
  );
}