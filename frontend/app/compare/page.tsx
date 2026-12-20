'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { allHospitals, formatCurrency, type Hospital, type Language } from '../hospitaldiscovery/data';
import '../hospitaldiscovery/discover.css';
import './compare.css';

const STORAGE_KEY = 'healthcare-compare';

type CareDetails = {
  emergency: boolean;
  ambulance: boolean;
  beds: number;
  opdFee: number;
};

// Prototype ke liye demo data (synthetic). Asli hospital ki jaankari nahi hai.
const demoDetails: Record<number, CareDetails> = {
  1: { emergency: true, ambulance: true, beds: 960, opdFee: 10 },
  2: { emergency: true, ambulance: true, beds: 850, opdFee: 20 },
  3: { emergency: true, ambulance: true, beds: 420, opdFee: 500 },
  4: { emergency: true, ambulance: true, beds: 380, opdFee: 600 },
  5: { emergency: true, ambulance: true, beds: 210, opdFee: 150 },
  6: { emergency: false, ambulance: false, beds: 300, opdFee: 100 },
  7: { emergency: false, ambulance: false, beds: 0, opdFee: 300 },
  8: { emergency: false, ambulance: false, beds: 0, opdFee: 400 },
};

const FACILITY_TYPES = ['Government Hospital', 'Multi-Specialty', 'Private Hospital', 'Hospital'];

function getDetails(hospital: Hospital): CareDetails {
  const known = demoDetails[hospital.id];
  if (known) return known;

  const isFacility = FACILITY_TYPES.includes(hospital.type);
  return {
    emergency: isFacility,
    ambulance: isFacility && hospital.services.includes('ICU'),
    beds: isFacility ? 150 + (hospital.id % 5) * 40 : 0,
    opdFee: 200 + (hospital.id % 4) * 50,
  };
}

const en = {
  home: 'Home',
  discover: 'Discover',
  compare: 'Compare',
  trusted: 'Side by side, decide with confidence',
  title: 'Compare Hospitals',
  subtitle: 'Review your shortlisted care options side by side.',
  backToDiscover: 'Back to Discover',
  findMore: 'Find more hospitals',
  lowest: 'Lowest estimated cost',
  nearest: 'Nearest to you',
  coverage: 'Coverage',
  indicative: 'Indicative',
  kmAway: 'km away',
  ofHospitals: 'of',
  pmjayEmp: 'PM-JAY empanelled',
  withEmergency: 'with emergency care',
  emptyTitle: 'Select at least two hospitals to compare',
  emptyText: 'Add hospitals on the Discover page, then come back here.',
  loading: 'Loading your comparison...',
  compareCol: 'Compare',
  remove: 'Remove',
  best: 'Best',
  avail: 'Available',
  notAvail: 'Not available',
  notListed: 'Not listed',
  empanelled: 'Empanelled',
  na: 'Not applicable',
  footnote:
    'Costs are indicative estimates, not final bills. Beds, OPD fee and facility details are demo data for this prototype.',
  rows: {
    type: 'Hospital type',
    distance: 'Distance from you',
    cost: 'Estimated cost (surgery)',
    pmjay: 'PM-JAY',
    emergency: 'Emergency care',
    ambulance: 'Ambulance',
    beds: 'Beds (demo)',
    opd: 'OPD consultation (demo)',
    specialties: 'Specialties',
    services: 'Services',
  },
};

const hi: typeof en = {
  home: 'होम',
  discover: 'डिस्कवर',
  compare: 'तुलना',
  trusted: 'साथ-साथ तुलना करें, भरोसे से चुनें',
  title: 'अस्पतालों की तुलना',
  subtitle: 'अपने चुने हुए अस्पतालों को एक साथ देखें।',
  backToDiscover: 'डिस्कवर पर वापस',
  findMore: 'और अस्पताल खोजें',
  lowest: 'सबसे कम अनुमानित खर्च',
  nearest: 'सबसे नज़दीक',
  coverage: 'कवरेज',
  indicative: 'अनुमान',
  kmAway: 'km दूर',
  ofHospitals: 'में से',
  pmjayEmp: 'PM-JAY सूचीबद्ध',
  withEmergency: 'इमरजेंसी सुविधा वाले',
  emptyTitle: 'तुलना के लिए कम से कम दो अस्पताल चुनें',
  emptyText: 'डिस्कवर पेज से अस्पताल जोड़कर यहाँ लौटें।',
  loading: 'तुलना लोड हो रही है...',
  compareCol: 'तुलना',
  remove: 'हटाएं',
  best: 'सर्वश्रेष्ठ',
  avail: 'उपलब्ध',
  notAvail: 'उपलब्ध नहीं',
  notListed: 'सूचीबद्ध नहीं',
  empanelled: 'सूचीबद्ध',
  na: 'लागू नहीं',
  footnote:
    'लागत केवल अनुमान है, अंतिम बिल नहीं। बेड, OPD शुल्क और सुविधा विवरण इस प्रोटोटाइप के डेमो डेटा हैं।',
  rows: {
    type: 'संस्थान का प्रकार',
    distance: 'आपसे दूरी',
    cost: 'अनुमानित खर्च (सर्जरी)',
    pmjay: 'PM-JAY',
    emergency: 'इमरजेंसी देखभाल',
    ambulance: 'एम्बुलेंस',
    beds: 'बेड (डेमो)',
    opd: 'OPD परामर्श (डेमो)',
    specialties: 'विशेषताएं',
    services: 'सेवाएं',
  },
};

type Copy = typeof en;
const copy: Record<Language, Copy> = { en, hi };

type Row = {
  label: string;
  cell: (hospital: Hospital) => ReactNode;
  isBest?: (hospital: Hospital) => boolean;
};

function getHighlights(hospitals: Hospital[]) {
  const cheapest = hospitals.reduce((best, item) => (item.cost < best.cost ? item : best));
  const nearest = hospitals.reduce((best, item) => (item.distance < best.distance ? item : best));
  return { cheapest, nearest };
}

/* ---------------- Header (discover jaisa) ---------------- */

function Header({
  language,
  onLanguage,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
}) {
  const t = copy[language];

  return (
    <header className="topbar" id="topbar">
      <Link className="brand" href="/discover" aria-label="HealthCare+ home">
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
        <span className="nav-link active" aria-current="page">
          <span className="nav-icon">⚖</span>
          {t.compare}
        </span>
      </nav>

      <div className="header-actions">
        <div className="language-switch" role="group" aria-label="Language selection">
          <button
            type="button"
            className={`language-btn ${language === 'en' ? 'active' : ''}`}
            onClick={() => onLanguage('en')}
          >
            <span>◎</span> English
          </button>
          <button
            type="button"
            className={`language-btn ${language === 'hi' ? 'active' : ''}`}
            onClick={() => onLanguage('hi')}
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

/* ---------------- Page frame: header + hero ---------------- */

function Frame({
  language,
  onLanguage,
  children,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
  children: ReactNode;
}) {
  const t = copy[language];

  return (
    <>
      <Header language={language} onLanguage={onLanguage} />

      <main id="compare">
        <section className="hero section-shell" aria-labelledby="compare-title">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="pulse-dot" />
              {t.trusted}
            </div>
            <div className="hero-heading">
              <span className="large-pin" aria-hidden="true">●</span>
              <div>
                <h1 id="compare-title">{t.title}</h1>
                <p>{t.subtitle}</p>
              </div>
            </div>
          </div>

          <div className="location-actions">
            <Link className="location-pill raised-control" href="/discover">
              <span className="location-crosshair">←</span>
              {t.backToDiscover}
            </Link>
            <Link className="button-3d" href="/discover">
              {t.findMore}
            </Link>
          </div>
        </section>

        <div className="section-shell cmp-wrap">{children}</div>
      </main>
    </>
  );
}

/* ---------------- Summary cards ---------------- */

function Summary({ hospitals, t }: { hospitals: Hospital[]; t: Copy }) {
  const { cheapest, nearest } = getHighlights(hospitals);
  const pmJayCount = hospitals.filter((hospital) => hospital.pmJay).length;
  const emergencyCount = hospitals.filter((hospital) => getDetails(hospital).emergency).length;

  return (
    <section className="cmp-summary">
      <article className="cmp-summary-card">
        <small>{t.lowest}</small>
        <strong>{cheapest.name}</strong>
        <span>
          {formatCurrency(cheapest.cost)} ({t.indicative})
        </span>
      </article>

      <article className="cmp-summary-card">
        <small>{t.nearest}</small>
        <strong>{nearest.name}</strong>
        <span>
          {nearest.distance} {t.kmAway}
        </span>
      </article>

      <article className="cmp-summary-card">
        <small>{t.coverage}</small>
        <strong>
          {pmJayCount} {t.ofHospitals} {hospitals.length} {t.pmjayEmp}
        </strong>
        <span>
          {emergencyCount} {t.withEmergency}
        </span>
      </article>
    </section>
  );
}

/* ---------------- Comparison table ---------------- */

function ComparisonTable({
  hospitals,
  t,
  onRemove,
}: {
  hospitals: Hospital[];
  t: Copy;
  onRemove: (id: number) => void;
}) {
  const { cheapest, nearest } = getHighlights(hospitals);

  const rows: Row[] = [
    { label: t.rows.type, cell: (hospital) => hospital.type },
    {
      label: t.rows.distance,
      cell: (hospital) => `${hospital.distance} km`,
      isBest: (hospital) => hospital.id === nearest.id,
    },
    {
      label: t.rows.cost,
      cell: (hospital) => (
        <>
          <strong>{formatCurrency(hospital.cost)}</strong>
          <small className="cmp-note-text">{t.indicative}</small>
        </>
      ),
      isBest: (hospital) => hospital.id === cheapest.id,
    },
    {
      label: t.rows.pmjay,
      cell: (hospital) =>
        hospital.pmJay ? (
          <span className="cmp-badge cmp-badge-green">✓ {t.empanelled}</span>
        ) : (
          <span className="cmp-badge">{t.notListed}</span>
        ),
    },
    {
      label: t.rows.emergency,
      cell: (hospital) => (getDetails(hospital).emergency ? t.avail : t.notAvail),
    },
    {
      label: t.rows.ambulance,
      cell: (hospital) => (getDetails(hospital).ambulance ? t.avail : t.notAvail),
    },
    {
      label: t.rows.beds,
      cell: (hospital) => {
        const beds = getDetails(hospital).beds;
        return beds > 0 ? `${beds}` : t.na;
      },
    },
    {
      label: t.rows.opd,
      cell: (hospital) => formatCurrency(getDetails(hospital).opdFee),
    },
    {
      label: t.rows.specialties,
      cell: (hospital) => (
        <div className="cmp-chips">
          {hospital.specialties.map((specialty) => (
            <span className="cmp-chip" key={specialty}>
              {specialty}
            </span>
          ))}
          {hospital.more > 0 && <span className="cmp-chip cmp-chip-muted">+{hospital.more}</span>}
        </div>
      ),
    },
    {
      label: t.rows.services,
      cell: (hospital) => (
        <div className="cmp-chips">
          {hospital.services.map((service) => (
            <span className="cmp-chip" key={service}>
              {service}
            </span>
          ))}
        </div>
      ),
    },
  ];

  return (
    <div className="cmp-table-wrap raised-surface">
      <table className="cmp-table">
        <thead>
          <tr>
            <th className="cmp-label-col" scope="col">
              {t.compareCol}
            </th>
            {hospitals.map((hospital) => (
              <th className="cmp-hospital-col" scope="col" key={hospital.id}>
                <img className="cmp-thumb" src={hospital.image} alt={`${hospital.name} building`} />
                <h2 className="cmp-hospital-name">{hospital.name}</h2>
                <p className="cmp-hospital-meta">
                  {hospital.type} · {hospital.city}
                </p>
                <button className="cmp-remove-btn" type="button" onClick={() => onRemove(hospital.id)}>
                  {t.remove}
                </button>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th className="cmp-label-col" scope="row">
                {row.label}
              </th>
              {hospitals.map((hospital) => {
                const best = row.isBest?.(hospital) ?? false;
                return (
                  <td className={best ? 'cmp-cell-best' : undefined} key={hospital.id}>
                    {best && <span className="cmp-best-tag">{t.best}</span>}
                    {row.cell(hospital)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Page ---------------- */

export default function ComparePage() {
  const [language, setLanguage] = useState<Language>('en');
  const [ids, setIds] = useState<number[] | null>(null);
  const t = copy[language];

  useEffect(() => {
    try {
      const stored = sessionStorage.getItem(STORAGE_KEY);
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      setIds(
        Array.isArray(parsed)
          ? parsed.filter((item): item is number => typeof item === 'number')
          : [],
      );
    } catch {
      setIds([]);
    }
  }, []);

  const hospitals = useMemo(() => {
    if (!ids) return [];
    return ids
      .map((id) => allHospitals.find((hospital) => hospital.id === id))
      .filter((hospital): hospital is Hospital => Boolean(hospital));
  }, [ids]);

  const removeHospital = (id: number) => {
    const next = hospitals.filter((hospital) => hospital.id !== id).map((hospital) => hospital.id);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setIds(next);
  };

  let content: ReactNode;

  if (ids === null) {
    content = (
      <div className="loading-state raised-surface">
        <span className="loader" />
        {t.loading}
      </div>
    );
  } else if (hospitals.length < 2) {
    content = (
      <section className="cmp-empty raised-surface">
        <h2>{t.emptyTitle}</h2>
        <p>{t.emptyText}</p>
        <Link className="button-3d" href="/discover">
          {t.findMore}
        </Link>
      </section>
    );
  } else {
    content = (
      <>
        <Summary hospitals={hospitals} t={t} />
        <ComparisonTable hospitals={hospitals} t={t} onRemove={removeHospital} />
        <p className="cmp-footnote">{t.footnote}</p>
      </>
    );
  }

  return (
    <Frame language={language} onLanguage={setLanguage}>
      {content}
    </Frame>
  );
}