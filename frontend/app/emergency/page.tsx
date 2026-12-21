'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { fetchHospitals } from '../../lib/api/hospitals';
import type { Hospital } from '../hospitaldiscovery/data';
import '../hospitaldiscovery/discover.css';
import '../dashboard/dashboard.css';

const T = {
  en: {
    back: '← Back to dashboard',
    title: 'Emergency help',
    intro:
      'If someone has chest pain, trouble breathing, unconsciousness or heavy bleeding, call now.',
    call112: 'Call 112',
    call108: 'Call 108 (ambulance)',
    nearest: 'Nearest hospitals',
    loading: 'Finding nearby hospitals…',
    error: 'Could not load hospitals. Call 112 right away.',
    none: 'No hospital data found nearby. Call 112.',
    km: 'km away',
    directions: 'Details',
    firstAid: 'While you wait for help',
    steps: [
      'Stay calm and keep the person still and comfortable.',
      'Do not give food or water if they are unconscious or vomiting.',
      'Loosen tight clothing and keep the airway clear.',
      'Stay on the line with the emergency operator and follow their instructions.',
    ],
    disclaimer:
      'This is general guidance, not medical advice. Hospital hours and phone numbers are not verified in this prototype.',
  },
  hi: {
    back: '← डैशबोर्ड पर वापस',
    title: 'इमरजेंसी सहायता',
    intro:
      'सीने में दर्द, सांस लेने में तकलीफ, बेहोशी या तेज़ खून बहना हो, तो अभी कॉल करें।',
    call112: '112 पर कॉल करें',
    call108: '108 पर कॉल करें (एम्बुलेंस)',
    nearest: 'नज़दीकी अस्पताल',
    loading: 'नज़दीकी अस्पताल खोजे जा रहे हैं…',
    error: 'अस्पताल लोड नहीं हो पाए। तुरंत 112 पर कॉल करें।',
    none: 'नज़दीक अस्पताल का डेटा नहीं मिला। 112 पर कॉल करें।',
    km: 'km दूर',
    directions: 'विवरण',
    firstAid: 'मदद आने तक',
    steps: [
      'शांत रहें और व्यक्ति को स्थिर व आरामदायक रखें।',
      'बेहोश या उल्टी होने पर खाना या पानी न दें।',
      'तंग कपड़े ढीले करें और सांस का रास्ता खुला रखें।',
      'इमरजेंसी ऑपरेटर से लाइन पर बने रहें और उनके निर्देश मानें।',
    ],
    disclaimer:
      'यह सामान्य मार्गदर्शन है, चिकित्सा सलाह नहीं। इस प्रोटोटाइप में अस्पताल के समय और फ़ोन नंबर सत्यापित नहीं हैं।',
  },
};

type Lang = keyof typeof T;

export default function EmergencyPage() {
  const [lang, setLang] = useState<Lang>('en');
  const [hospitals, setHospitals] = useState<Hospital[]>([]);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  const t = T[lang];

  useEffect(() => {
    fetchHospitals({ sort: 'distance', maxDistance: 25, pageSize: 5 })
      .then((data) => {
        setHospitals(data.items);
        setState('ready');
      })
      .catch(() => setState('error'));
  }, []);

  return (
    <div className="db-shell">
      <header className="db-topbar">
        <Link className="db-brand" href="/dashboard">
          HealthCare<span>+</span>
        </Link>
        <div className="db-top-actions">
          <div className="db-lang" role="group" aria-label="Language">
            <button
              type="button"
              className={`db-lang-btn ${lang === 'en' ? 'active' : ''}`}
              onClick={() => setLang('en')}
            >
              English
            </button>
            <button
              type="button"
              className={`db-lang-btn ${lang === 'hi' ? 'active' : ''}`}
              onClick={() => setLang('hi')}
            >
              हिन्दी
            </button>
          </div>
          <Link className="db-emergency" href="/emergency" aria-current="page">
            <span className="db-dot" aria-hidden="true" />
            {lang === 'hi' ? 'इमरजेंसी' : 'Emergency'}
          </Link>
        </div>
      </header>

      <main className="db-body db-body-single">
        <div className="db-main">
          <Link className="db-back" href="/dashboard">
            {t.back}
          </Link>

          <section className="db-emergency-hero" aria-labelledby="em-title">
            <h1 id="em-title">{t.title}</h1>
            <p>{t.intro}</p>
            <div className="db-call-row">
              <a className="db-call db-call-112" href="tel:112">
                {t.call112}
              </a>
              <a className="db-call" href="tel:108">
                {t.call108}
              </a>
            </div>
          </section>

          <section className="db-card">
            <div className="db-card-head">
              <span className="db-icon" aria-hidden="true">+</span>
              <h2>{t.nearest}</h2>
            </div>

            {state === 'loading' && <p className="db-muted">{t.loading}</p>}
            {state === 'error' && <p className="db-alert">{t.error}</p>}
            {state === 'ready' && hospitals.length === 0 && (
              <p className="db-muted">{t.none}</p>
            )}

            {state === 'ready' && hospitals.length > 0 && (
              <ul className="db-list">
                {hospitals.map((h) => (
                  <li key={h.id}>
                    <div className="db-list-link">
                      <strong>{h.name}</strong>
                      <span>
                        {h.type} · {h.distance} {t.km}
                      </span>
                    </div>
                    <div className="db-emergency-actions">
                      <Link className="db-mini" href={`/hospitals/${h.id}`}>
                        {t.directions}
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="db-card">
            <div className="db-card-head">
              <span className="db-icon" aria-hidden="true">✚</span>
              <h2>{t.firstAid}</h2>
            </div>
            <ol className="db-steps">
              {t.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </section>

          <p className="db-footer">{t.disclaimer}</p>
        </div>
      </main>
    </div>
  );
}