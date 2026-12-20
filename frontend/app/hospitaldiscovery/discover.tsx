'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import type { MapPanelProps } from './MapPanel';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import './discover.css';
import {
  allHospitals,
  formatCurrency,
  services,
  specialties,
  type Hospital,
  type Language,
  type SortMode,
  type ViewMode,
} from './data';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:8000/api/v1';
const PAGE_SIZE = 20;
const MAX_COMPARE = 4;
const BHOPAL_CENTER: [number, number] = [23.2599, 77.4126];

const copy: Record<Language, Record<string, string>> = {
  en: {
    home: 'Home', discover: 'Discover', trusted: 'Trusted care, closer to you',
    pageTitle: 'Discover Hospitals Near You',
    subtitle: 'Find the best hospitals, clinics and doctors around you',
    followText: 'Follow your care journey with confidence',
    location: 'Bhopal, Madhya Pradesh', filters: 'Filters', map: 'Map', list: 'List',
    refine: 'Refine your search', city: 'City', specialty: 'Specialty',
    allSpecialties: 'All Specialties', facility: 'Facility Type', allFacilities: 'All Facilities',
    distance: 'Distance', maxCost: 'Max Cost (₹)', services: 'Services',
    chooseServices: 'Choose Services', pmjay: 'PM-JAY Only', openNow: 'Open Now',
    sortBy: 'Sort By', sortDistance: 'Distance', sortCost: 'Estimated Cost', sortName: 'Name',
    apply: 'Apply', loading: 'Finding the best care near you...',
    noResults: 'No hospitals match your filters',
    tryAdjusting: 'Try widening your distance or adjusting the filters.',
    reset: 'Reset filters',
    dataSource: 'Data from OpenStreetMap and PM-JAY list, last updated: 20 Dec 2026',
    compare: 'Compare', compareHospitals: 'Compare Hospitals', viewDetails: 'View Details',
    addCompare: 'Add to Compare', empanelled: 'PM-JAY', hospitals: 'hospitals',
    showing: 'Showing', estSurgery: 'Est. for Surgery',
  },
  hi: {
    home: 'होम', discover: 'डिस्कवर', trusted: 'आपके पास भरोसेमंद इलाज',
    pageTitle: 'अपने पास अस्पताल खोजें',
    subtitle: 'अपने आसपास के अच्छे अस्पताल, क्लिनिक और डॉक्टर खोजें',
    followText: 'अपनी देखभाल की यात्रा पर भरोसे के साथ आगे बढ़ें',
    location: 'भोपाल, मध्य प्रदेश', filters: 'फ़िल्टर', map: 'मैप', list: 'सूची',
    refine: 'अपनी खोज सुधारें', city: 'शहर', specialty: 'विशेषता',
    allSpecialties: 'सभी विशेषताएं', facility: 'संस्थान का प्रकार', allFacilities: 'सभी संस्थान',
    distance: 'दूरी', maxCost: 'अधिकतम खर्च (₹)', services: 'सेवाएं',
    chooseServices: 'सेवाएं चुनें', pmjay: 'PM-JAY केवल', openNow: 'अभी खुला',
    sortBy: 'क्रम', sortDistance: 'दूरी', sortCost: 'अनुमानित खर्च', sortName: 'नाम',
    apply: 'लागू करें', loading: 'आपके पास सबसे अच्छी देखभाल खोज रहे हैं...',
    noResults: 'आपके फ़िल्टर से कोई अस्पताल नहीं मिला',
    tryAdjusting: 'दूरी बढ़ाएं या फ़िल्टर बदलकर देखें।',
    reset: 'फ़िल्टर रीसेट',
    dataSource: 'OpenStreetMap और PM-JAY सूची से डेटा, अंतिम अपडेट: 20 दिसंबर 2026',
    compare: 'तुलना', compareHospitals: 'अस्पतालों की तुलना', viewDetails: 'जानकारी देखें',
    addCompare: 'तुलना में जोड़ें', empanelled: 'PM-JAY', hospitals: 'अस्पताल',
    showing: 'दिखा रहे हैं', estSurgery: 'सर्जरी का अनुमान',
  },
};

async function loadSpecialties(): Promise<string[]> {
  try {
    const response = await fetch(`${API_BASE}/specialties`);
    if (response.ok) {
      const data: unknown = await response.json();
      if (Array.isArray(data)) {
        const names = data.filter((item): item is string => typeof item === 'string');
        if (names.length) return names;
      }
    }
  } catch {
    // Backend nahi chal raha ho to local list use hogi.
  }
  return specialties;
}

/* ---------------- Header ---------------- */

function Header({
  language,
  onLanguage,
}: {
  language: Language;
  onLanguage: (language: Language) => void;
}) {
  const labels = copy[language];
  return (
    <header className="topbar" id="topbar">
      <a className="brand" href="#topbar" aria-label="HealthCare+ home">
        <span className="brand-mark" aria-hidden="true">
          <span className="brand-cross" />
          <span className="brand-heart">♥</span>
        </span>
        <span className="brand-copy">
          <strong>HealthCare<span>+</span></strong>
          <small>Find · Compare · Care</small>
        </span>
      </a>

      <nav className="main-nav" aria-label="Main navigation">
        <a className="nav-link" href="#topbar">
          <span className="nav-icon">⌂</span>
          {labels.home}
        </a>
        <a className="nav-link active" href="#discover">
          <span className="nav-icon search-icon" />
          {labels.discover}
        </a>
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

/* ---------------- Hospital card ---------------- */

function HospitalCard({
  hospital,
  language,
  selected,
  active,
  onFocus,
  onCompare,
}: {
  hospital: Hospital;
  language: Language;
  selected: boolean;
  active: boolean;
  onFocus: () => void;
  
  onCompare: (checked: boolean) => void;
}) {
  const labels = copy[language];

  return (
    <article
      className={`hospital-card ${selected ? 'selected' : ''} ${active ? 'active-hospital' : ''}`}
      tabIndex={0}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('button, label, input')) return;
        onFocus();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onFocus();
      }}
    >
      <img
        className="hospital-image"
        src={hospital.image}
        alt={`${hospital.name} building`}
        loading="lazy"
      />

      <div className="card-main">
        <div className="card-title-row">
          <div>
            <h3>{hospital.name}</h3>
            <span className="facility-badge">{hospital.type}</span>
            <span className="city-line">
              <span className="mini-pin">●</span>
              {hospital.city}
            </span>
          </div>
        </div>

        <div className="specialty-list">
          {hospital.specialties.map((specialty) => (
            <span className="specialty-chip" key={specialty}>{specialty}</span>
          ))}
          {hospital.more > 0 && <span className="more-specialties">+{hospital.more} more</span>}
        </div>

        <div className="cost-line">
          <strong>{formatCurrency(hospital.cost)}</strong>
          <span>({labels.estSurgery})</span>
        </div>
      </div>

      <div className="card-side">
        {hospital.pmJay && (
          <span className="pmjay-badge">
            <span className="shield">✓</span>
            {labels.empanelled}
          </span>
        )}
        <span className="distance">
          <span className="mini-pin">●</span>
          {hospital.distance} km
        </span>
       <Link
       className="details-btn button-3d"
  href={`/hospitals/${hospital.id}`}
  onClick={(event) => event.stopPropagation()}
>
  {labels.viewDetails} <span>→</span>
</Link>   
        <label className="compare-check">
          <input
            type="checkbox"
            checked={selected}
            onChange={(event) => onCompare(event.target.checked)}
          />
          {labels.addCompare}
        </label>
      </div>
    </article>
  );
}

/* ---------------- Map (Leaflet) ---------------- */




/* ---------------- Main page ---------------- */
const MapPanel = dynamic(() => import('./MapPanel'), { ssr: false });
export default function DiscoverPage() {
  const router = useRouter();

  const [language, setLanguage] = useState<Language>('en');
  const [city, setCity] = useState('Bhopal');
  const [cityOpen, setCityOpen] = useState(false);
  const [specialtyOptions, setSpecialtyOptions] = useState<string[]>(specialties);
  const [specialty, setSpecialty] = useState('all');
  const [facility, setFacility] = useState('all');
  const [distance, setDistance] = useState(2);
  const [maxCost, setMaxCost] = useState(50000);
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [pmJayOnly, setPmJayOnly] = useState(true);
  const [sort, setSort] = useState<SortMode>('distance');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [filterOpen, setFilterOpen] = useState(false);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [activeId, setActiveId] = useState(1);
  
  const [locationText, setLocationText] = useState<'default' | 'current' | 'unavailable'>('default');
  const [loading, setLoading] = useState(true);

  const labels = copy[language];

  // Specialty list backend se (fallback local list)
  useEffect(() => {
    loadSpecialties().then(setSpecialtyOptions);
  }, []);

  // Initial loading skeleton
  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 360);
    return () => window.clearTimeout(timer);
  }, []);

  // Filter change par loading + page reset
  useEffect(() => {
    setPage(1);
    setLoading(true);
    const timer = window.setTimeout(() => setLoading(false), 240);
    return () => window.clearTimeout(timer);
  }, [specialty, facility, distance, maxCost, selectedServices, pmJayOnly, sort]);

  const filtered = useMemo(() => {
    const result = allHospitals.filter(
      (hospital) =>
        (specialty === 'all' || hospital.specialties.includes(specialty)) &&
        (facility === 'all' || hospital.type === facility) &&
        hospital.distance <= distance &&
        hospital.cost <= maxCost &&
        (!pmJayOnly || hospital.pmJay) &&
        (!selectedServices.length || selectedServices.every((service) => hospital.services.includes(service))),
    );

    return [...result].sort((a, b) => {
      if (sort === 'cost') return a.cost - b.cost;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return a.distance - b.distance;
    });
  }, [specialty, facility, distance, maxCost, selectedServices, pmJayOnly, sort]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
 const visibleHospitals = useMemo(
  () => filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
  [filtered, page],
);
  const mapHospitals = visibleHospitals;

  const pagination =
    pageCount <= 5
      ? Array.from({ length: pageCount }, (_, index) => index + 1)
      : [1, 2, 3, -1, pageCount];

  const filterCount =
    (distance !== 2 ? 1 : 0) +
    (specialty !== 'all' ? 1 : 0) +
    (facility !== 'all' ? 1 : 0) +
    (maxCost < 50000 ? 1 : 0) +
    selectedServices.length +
    (pmJayOnly ? 1 : 0);

  const toggleCompare = (id: number, checked: boolean) => {
    if (checked) {
      if (compareIds.length >= MAX_COMPARE) {
        window.alert(`You can compare up to ${MAX_COMPARE} hospitals.`);
        return;
      }
      setCompareIds((current) => (current.includes(id) ? current : [...current, id]));
    } else {
      setCompareIds((current) => current.filter((item) => item !== id));
    }
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationText('unavailable');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setLocationText('current'),
      () => setLocationText('unavailable'),
    );
  };

  const focusHospital = useCallback((hospital: Hospital) => {
    setActiveId(hospital.id);
    setViewMode('split');
  }, []);

  const resetFilters = () => {
    setSpecialty('all');
    setFacility('all');
    setDistance(2);
    setMaxCost(50000);
    setSelectedServices([]);
    setPmJayOnly(true);
    setSort('distance');
  };

  const goToCompare = () => {
    sessionStorage.setItem('healthcare-compare', JSON.stringify(compareIds));
    router.push('/compare');
  };

  const locationLabel =
    locationText === 'current'
      ? 'Current location'
      : locationText === 'unavailable'
        ? 'Location not available'
        : labels.location;

  return (
    <>
      <Header language={language} onLanguage={setLanguage} />

      <main id="discover">
        {/* Hero */}
        <section className="hero section-shell" aria-labelledby="page-title">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="pulse-dot" />
              {labels.trusted}
            </div>
            <div className="hero-heading">
              <span className="large-pin" aria-hidden="true">●</span>
              <div>
                <h1 id="page-title">{labels.pageTitle}</h1>
                <p>{labels.subtitle}</p>
                <p className="follow-line">
                  <span className="follow-arrow">↳</span>
                  {labels.followText}
                </p>
              </div>
            </div>
          </div>

          <div className="location-actions">
            <button className="location-pill raised-control" onClick={requestLocation} type="button">
              <span className="location-crosshair">◎</span>
              {locationLabel}
            </button>
            <button
              className="icon-button raised-control"
              onClick={requestLocation}
              type="button"
              aria-label="Refresh current location"
            >
              ↻
            </button>
          </div>
        </section>

        {/* Mobile filter + view toggle */}
        <div className="mobile-filter-actions section-shell">
          <button className="filter-open-btn button-3d" onClick={() => setFilterOpen(true)} type="button">
            <span>☷</span>
            {labels.filters}
            <b>{filterCount}</b>
          </button>
          <div className="mobile-view-toggle" role="group" aria-label="View mode">
            <button
              className={`view-switch ${viewMode === 'map' ? 'active' : ''}`}
              onClick={() => setViewMode('map')}
              type="button"
            >
              {labels.map}
            </button>
            <button
              className={`view-switch ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => setViewMode('list')}
              type="button"
            >
              {labels.list}
            </button>
          </div>
        </div>

        {/* Filter panel */}
        <section
          className={`filter-panel section-shell ${filterOpen ? 'open' : ''}`}
          aria-label="Hospital filters"
        >
          <div className="filter-panel-top">
            <span className="filter-kicker">{labels.refine}</span>
            <button
              className="filter-close"
              onClick={() => setFilterOpen(false)}
              type="button"
              aria-label="Close filters"
            >
              ×
            </button>
          </div>

          <div className="filter-field city-field">
            <label htmlFor="cityInput">{labels.city}</label>
            <div className="input-wrap">
              <span className="field-icon search-icon" />
              <input
                id="cityInput"
                value={city}
                onFocus={() => setCityOpen(true)}
                onBlur={() => setTimeout(() => setCityOpen(false), 150)}
                onChange={(event) => {
                  setCity(event.target.value);
                  setCityOpen(true);
                }}
                autoComplete="off"
              />
              <span className="input-chevron">⌄</span>
            </div>
            {cityOpen && (
              <div className="suggestions show">
                <button
                  onMouseDown={() => {
                    setCity('Bhopal');
                    setCityOpen(false);
                  }}
                  type="button"
                >
                  <span className="suggestion-pin">●</span>Bhopal, MP
                </button>
                <button
                  onMouseDown={() => {
                    setCity('Bhopal');
                    setCityOpen(false);
                  }}
                  type="button"
                >
                  <span className="suggestion-pin">●</span>Bhopal (Near Me)
                </button>
              </div>
            )}
          </div>

          <div className="filter-field">
            <label htmlFor="specialtySelect">{labels.specialty}</label>
            <select id="specialtySelect" value={specialty} onChange={(event) => setSpecialty(event.target.value)}>
              <option value="all">{labels.allSpecialties}</option>
              {specialtyOptions.map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>
          </div>

          <div className="filter-field">
            <label htmlFor="facilitySelect">{labels.facility}</label>
            <select id="facilitySelect" value={facility} onChange={(event) => setFacility(event.target.value)}>
              <option value="all">{labels.allFacilities}</option>
              <option value="Hospital">Hospital</option>
              <option value="Clinic">Clinic</option>
              <option value="Diagnostic Center">Diagnostic Center</option>
              <option value="Doctor Clinic">Doctor Clinic</option>
            </select>
          </div>

          <div className="filter-field distance-field">
            <label>{labels.distance}</label>
            <div className="segmented">
              {[2, 5, 10, 25].map((item) => (
                <button
                  className={`distance-btn ${distance === item ? 'active' : ''}`}
                  onClick={() => setDistance(item)}
                  type="button"
                  key={item}
                >
                  {item} km
                </button>
              ))}
            </div>
          </div>

          <div className="filter-field cost-field">
            <label htmlFor="costRange">{labels.maxCost}</label>
            <div className="range-row">
              <input
                id="costRange"
                type="range"
                min="5000"
                max="50000"
                step="1000"
                value={maxCost}
                onChange={(event) => setMaxCost(Number(event.target.value))}
              />
              <output>{formatCurrency(maxCost)}</output>
            </div>
          </div>

          <div className="filter-field services-field">
            <label>{labels.services}</label>
            <button className="select-button" onClick={() => setServicesOpen((open) => !open)} type="button">
              <span>{labels.chooseServices}</span>
              <span>⌄</span>
            </button>
            {servicesOpen && (
              <div className="services-menu open">
                {services.map((service) => (
                  <label key={service}>
                    <input
                      type="checkbox"
                      checked={selectedServices.includes(service)}
                      onChange={(event) =>
                        setSelectedServices((current) =>
                          event.target.checked
                            ? [...current, service]
                            : current.filter((item) => item !== service),
                        )
                      }
                    />
                    {service}
                  </label>
                ))}
              </div>
            )}
            <div className="selected-service-chips">
              {selectedServices.map((service) => (
                <span className="service-chip" key={service}>{service}</span>
              ))}
            </div>
          </div>

          <div className="filter-field switch-field">
            <label>{labels.pmjay}</label>
            <label className="toggle">
              <input type="checkbox" checked={pmJayOnly} onChange={(event) => setPmJayOnly(event.target.checked)} />
              <span className="toggle-track"><span className="toggle-knob" /></span>
            </label>
          </div>

          <div className="filter-field switch-field">
            <label>{labels.openNow}</label>
            <span className="disabled-toggle" title="Availability data not available.">
              <label className="toggle">
                <input type="checkbox" disabled />
                <span className="toggle-track"><span className="toggle-knob" /></span>
              </label>
              <span className="info-dot">i</span>
            </span>
          </div>

          <div className="filter-field sort-field">
            <label htmlFor="sortSelect">{labels.sortBy}</label>
            <select id="sortSelect" value={sort} onChange={(event) => setSort(event.target.value as SortMode)}>
              <option value="distance">{labels.sortDistance}</option>
              <option value="cost">{labels.sortCost}</option>
              <option value="name">{labels.sortName}</option>
            </select>
          </div>

          <button className="apply-filter button-3d" onClick={() => setFilterOpen(false)} type="button">
            {labels.apply}
          </button>
        </section>

        {/* Results + map */}
        <section className="dashboard-grid section-shell" aria-label="Hospital results and map">
          <div className="results-column" style={{ display: viewMode === 'map' ? 'none' : undefined }}>
            <div className="results-header raised-surface">
              <div className="result-count">
                <span className="building-icon">▥</span>
                <span>
                  {labels.showing}{' '}
                  {filtered.length ? `${(page - 1) * PAGE_SIZE + 1} – ${Math.min(page * PAGE_SIZE, filtered.length)} ` : '0 '}
                  {filtered.length} {labels.hospitals}
                </span>
              </div>

              <div className="pagination">
                <button onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page === 1} type="button">‹</button>
                {pagination.map((item, index) =>
                  item === -1 ? (
                    <span key={`ellipsis-${index}`}>…</span>
                  ) : (
                    <button
                      className={page === item ? 'active' : ''}
                      onClick={() => setPage(item)}
                      type="button"
                      key={item}
                    >
                      {item}
                    </button>
                  ),
                )}
                <button onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page === pageCount} type="button">›</button>
              </div>
            </div>

            {loading ? (
              <div className="loading-state raised-surface">
                <span className="loader" />
                {labels.loading}
              </div>
            ) : visibleHospitals.length ? (
              <div className="hospital-list">
                {visibleHospitals.map((hospital) => (
                  <HospitalCard
                    key={hospital.id}
                    hospital={hospital}
                    language={language}
                    selected={compareIds.includes(hospital.id)}
                    active={activeId === hospital.id}
                    onFocus={() => focusHospital(hospital)}
                    
                    onCompare={(checked) => toggleCompare(hospital.id, checked)}
                  />
                ))}
              </div>
            ) : (
              <div className="empty-state raised-surface">
                <span>⌕</span>
                <h3>{labels.noResults}</h3>
                <p>{labels.tryAdjusting}</p>
                <button className="button-3d" onClick={resetFilters} type="button">{labels.reset}</button>
              </div>
            )}

            <div className="data-source raised-surface">
              <span className="info-icon">i</span>
              {labels.dataSource}
            </div>
          </div>

          <div className="map-column" style={{ display: viewMode === 'list' ? 'none' : undefined }}>
            <MapPanel
              hospitals={mapHospitals}
              activeId={activeId}
              onSelect={focusHospital}
              onLocation={requestLocation}
              viewMode={viewMode}
              onView={setViewMode}
            />
          </div>
        </section>
      </main>

      {/* Compare bar */}
      {compareIds.length > 0 && (
        <section className="compare-bar" aria-label="Hospital comparison">
          <div className="compare-summary">
            <span className="scales-icon">⚖</span>
            <strong>{labels.compare} ({compareIds.length})</strong>
            <button className="compare-collapse" type="button" aria-label="Collapse comparison bar">⌃</button>
          </div>

          <div className="compare-items">
            {compareIds.map((id) => {
              const hospital = allHospitals.find((item) => item.id === id);
              if (!hospital) return null;
              return (
                <div className="compare-item" key={id}>
                  <img src={hospital.image} alt="" />
                  <span>{hospital.name}</span>
                  <button
                    className="compare-remove"
                    onClick={() => toggleCompare(id, false)}
                    type="button"
                    aria-label={`Remove ${hospital.name}`}
                  >
                    ×
                  </button>
                </div>
              );
            })}
          </div>

          <button
            className="compare-action button-3d"
            disabled={compareIds.length < 2}
            onClick={goToCompare}
            type="button"
          >
            {labels.compareHospitals} <span>→</span>
          </button>
        </section>
      )}

      
    </>
  );
}