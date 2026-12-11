import React, { useEffect, useRef, useState } from 'react';
import './section.css';
import './contact.css';
import { contact, sections, breakdown } from '../data/siteData';

// Web3Forms access key. It is safe to be public: it can only send messages
// to the inbox it was created for. Swap it for a key tied to info@biaf.co.za
// when the demo is over.
const WEB3FORMS_KEY = '499d5a40-0da9-4913-96b1-99859f7d919d';

const icon = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
};

const MapPin = () => (
  <svg {...icon}>
    <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
    <circle cx="12" cy="10" r="3" />
  </svg>
);
const Phone = () => (
  <svg {...icon}>
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
  </svg>
);
const Mail = () => (
  <svg {...icon}>
    <rect width="20" height="16" x="2" y="4" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);
const Clock = () => (
  <svg {...icon}>
    <circle cx="12" cy="12" r="10" />
    <path d="M12 6v6l4 2" />
  </svg>
);
const Arrow = () => (
  <svg {...icon} width="16" height="16">
    <path d="M5 12h14" />
    <path d="m12 5 7 7-7 7" />
  </svg>
);
const Back = () => (
  <svg {...icon} width="16" height="16">
    <path d="M19 12H5" />
    <path d="m12 19-7-7 7-7" />
  </svg>
);
const Check = () => (
  <svg {...icon} width="30" height="30" strokeWidth={2.5}>
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

/* ------------------------------------------------------------------ */
/* Question content. Edit the wording / options here.                  */
/* ------------------------------------------------------------------ */

// Step 1 options. `tab` links to a group in siteData.breakdown so the
// follow-up question (step 2) shows that service's real offerings.
const needs = [
  { label: 'Financial & Bookkeeping', hint: 'Books, tax, reporting', tab: 'Financial & Bookkeeping' },
  { label: 'Medical Aid Claims & Advisory', hint: 'Claims, disputes, compliance', tab: 'Medical Aid Advisory' },
  { label: 'Fraud Risk & Forensics', hint: 'Prevention, investigations', tab: 'Fraud Risk & Forensics' },
  { label: 'Something else', hint: 'Tell us in your own words' },
];

const optionsFor = (service) => {
  const group = breakdown.find((b) => b.tab === service?.tab);
  return group ? group.items.map((i) => i.name) : [];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const empty = {
  need: '',        // chosen service label
  items: [],       // chosen specifics
  details: '',     // free text
  name: '',
  email: '',
  phone: '',
  website: '',     // honeypot
};

export default function Contact() {
  const [form, setForm] = useState(empty);
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState('fwd'); // animation direction
  const [fieldError, setFieldError] = useState('');
  const [status, setStatus] = useState('idle'); // idle | sending | success | error
  const [error, setError] = useState('');
  const inputRef = useRef(null);
  const mounted = useRef(false);

  const service = needs.find((n) => n.label === form.need);
  const specifics = optionsFor(service);
  const firstName = form.name.trim().split(/\s+/)[0];

  // The path through the form depends on the first answer:
  // a service with known specifics gets the "which of these" step,
  // "Something else" goes straight to free text.
  const steps = ['need', ...(specifics.length ? ['items'] : []), 'details', 'name', 'email', 'phone'];
  const current = steps[step];
  const isLast = step === steps.length - 1;

  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch }));
    setFieldError('');
  };

  // Move focus to the new question (but not on first page load).
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    inputRef.current?.focus({ preventScroll: true });
  }, [step, status]);

  const go = (delta) => {
    setDir(delta > 0 ? 'fwd' : 'back');
    setFieldError('');
    setStep((s) => Math.min(Math.max(s + delta, 0), steps.length - 1));
  };

  const validate = () => {
    if (current === 'need' && !form.need) return 'Please pick the option that fits best.';
    if (current === 'details' && !specifics.length && form.details.trim().length < 5)
      return 'Please tell us a little about what you need.';
    if (current === 'name' && form.name.trim().length < 2) return 'Please enter your name and surname.';
    if (current === 'email' && !EMAIL_RE.test(form.email.trim())) return 'Please enter a valid email address.';
    return '';
  };

  const submit = async (phoneOverride) => {
    const phone = (phoneOverride ?? form.phone).trim();
    // Honeypot filled in: it's a bot. Pretend it worked and send nothing.
    if (form.website) {
      setStatus('success');
      setForm(empty);
      return;
    }

    const message = [
      `Needs help with: ${form.need}`,
      form.items.length ? `Specifically: ${form.items.join('; ')}` : null,
      form.details.trim() ? `Details: ${form.details.trim()}` : null,
      phone ? `Phone: ${phone}` : null,
    ]
      .filter(Boolean)
      .join('\n\n');

    setStatus('sending');
    setError('');
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `New website enquiry from ${form.name.trim()} (${form.need})`,
          from_name: 'BIAF Website',
          name: form.name.trim(),
          email: form.email.trim(),
          phone,
          service: form.need,
          message,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) {
        throw new Error(data.message || 'Something went wrong. Please try again.');
      }
      setStatus('success');
      setForm(empty);
    } catch (err) {
      setStatus('error');
      setError(err.message);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    const problem = validate();
    if (problem) {
      setFieldError(problem);
      return;
    }
    if (isLast) submit();
    else go(1);
  };

  const pickNeed = (n) => {
    // Changing the service resets the follow-up answers.
    set({ need: n.label, items: n.label === form.need ? form.items : [] });
    setDir('fwd');
    // Single choice: move on automatically after a beat so the tap registers.
    setTimeout(() => setStep(1), 180);
  };

  const toggleItem = (name) =>
    set({ items: form.items.includes(name) ? form.items.filter((i) => i !== name) : [...form.items, name] });

  const restart = () => {
    setStatus('idle');
    setStep(0);
    setDir('back');
  };

  /* ---------------------------- render ---------------------------- */

  const renderStep = () => {
    switch (current) {
      case 'need':
        return (
          <>
            <h4 className="wiz-q">What can we help you with?</h4>
            <p className="wiz-sub">Pick the closest match. You can add detail next.</p>
            <div className="wiz-choices" role="group" aria-label="What can we help you with?">
              {needs.map((n, i) => (
                <button
                  type="button"
                  key={n.label}
                  ref={i === 0 ? inputRef : null}
                  className={`wiz-choice ${form.need === n.label ? 'selected' : ''}`}
                  aria-pressed={form.need === n.label}
                  onClick={() => pickNeed(n)}
                >
                  <strong>{n.label}</strong>
                  <span>{n.hint}</span>
                </button>
              ))}
            </div>
          </>
        );

      case 'items':
        return (
          <>
            <h4 className="wiz-q">Which of these are you looking for?</h4>
            <p className="wiz-sub">Select all that apply, or skip if you’re not sure yet.</p>
            <div className="wiz-chips" role="group" aria-label="Services">
              {specifics.map((name, i) => (
                <button
                  type="button"
                  key={name}
                  ref={i === 0 ? inputRef : null}
                  className={`wiz-chip ${form.items.includes(name) ? 'selected' : ''}`}
                  aria-pressed={form.items.includes(name)}
                  onClick={() => toggleItem(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </>
        );

      case 'details':
        return (
          <>
            <h4 className="wiz-q">
              {specifics.length ? 'Anything else we should know?' : 'Tell us a bit about what you need.'}
            </h4>
            <p className="wiz-sub">
              {specifics.length
                ? 'Optional. A few lines about your situation helps us prepare.'
                : 'A few lines is plenty. We’ll take it from there.'}
            </p>
            <textarea
              ref={inputRef}
              name="details"
              rows="4"
              value={form.details}
              onChange={(e) => set({ details: e.target.value })}
              maxLength={4000}
              aria-label="Details"
              placeholder={specifics.length ? 'e.g. We run a small practice and our claims keep getting rejected…' : ''}
            />
          </>
        );

      case 'name':
        return (
          <>
            <h4 className="wiz-q">Great. Who are we speaking to?</h4>
            <input
              ref={inputRef}
              type="text"
              name="name"
              value={form.name}
              onChange={(e) => set({ name: e.target.value })}
              maxLength={100}
              autoComplete="name"
              placeholder="Name and surname"
              aria-label="Name and surname"
            />
          </>
        );

      case 'email':
        return (
          <>
            <h4 className="wiz-q">Nice to meet you{firstName ? `, ${firstName}` : ''}. What’s your email address?</h4>
            <p className="wiz-sub">We’ll reply to this address.</p>
            <input
              ref={inputRef}
              type="email"
              name="email"
              value={form.email}
              onChange={(e) => set({ email: e.target.value })}
              autoComplete="email"
              placeholder="you@company.co.za"
              aria-label="Email address"
            />
          </>
        );

      case 'phone':
        return (
          <>
            <h4 className="wiz-q">Would you like a call back?</h4>
            <p className="wiz-sub">Optional. Leave a number and we’ll phone you during office hours.</p>
            <input
              ref={inputRef}
              type="tel"
              name="phone"
              value={form.phone}
              onChange={(e) => set({ phone: e.target.value })}
              autoComplete="tel"
              placeholder="012 345 6789"
              aria-label="Phone number"
            />
          </>
        );

      default:
        return null;
    }
  };

  // Steps that can be passed over without an answer.
  const optional = current === 'items' || (current === 'details' && specifics.length > 0) || current === 'phone';
  const skipLabel = current === 'phone' ? 'No thanks, just email me' : 'Skip';
  const progress = ((step + 1) / steps.length) * 100;

  return (
    <section id="contact" className="section section-tint contact-section">
      <div className="biaf-container contact-grid">
        <div className="contact-info">
          <span className="section-eyebrow">{sections.contact.eyebrow}</span>
          <h2 className="section-title">{sections.contact.title}</h2>

          <ul className="contact-list">
            <li>
              <span className="contact-icon"><MapPin /></span>
              <div>
                <strong>Address</strong>
                <span>
                  {contact.addressLines.map((line, index) => (
                    <React.Fragment key={line}>
                      {index > 0 && <br />}
                      {line}
                    </React.Fragment>
                  ))}
                </span>
              </div>
            </li>
            <li>
              <span className="contact-icon"><Clock /></span>
              <div>
                <strong>Operating hours</strong>
                <span>7:30 to 16:30</span>
              </div>
            </li>
            <li>
              <span className="contact-icon"><Phone /></span>
              <div>
                <strong>Telephone</strong>
                <a href={contact.phoneHref}>{contact.phone}</a>
              </div>
            </li>
            <li>
              <span className="contact-icon"><Mail /></span>
              <div>
                <strong>Email</strong>
                <a href={contact.emailHref}>{contact.email}</a>
              </div>
            </li>
          </ul>
        </div>

        <form className="contact-card wizard" onSubmit={onSubmit} noValidate>
          {status === 'success' ? (
            <div className="wiz-done" role="status" aria-live="polite">
              <span className="wiz-done-icon"><Check /></span>
              <h3>Thank you, your message has been sent.</h3>
              <p>One of our advisors will be in touch shortly.</p>
              <button type="button" className="wiz-link" onClick={restart}>Send another message</button>
            </div>
          ) : (
            <>
              <h3>Drop us a message</h3>

              <div className="wiz-progress" aria-hidden="true">
                <span style={{ width: `${progress}%` }} />
              </div>
              <p className="wiz-count">Step {step + 1} of {steps.length}</p>

              <div key={current} className={`wiz-step ${dir}`}>
                {renderStep()}
              </div>

              {/* Honeypot: hidden from people, bots fill it in */}
              <input
                type="text"
                name="website"
                value={form.website}
                onChange={(e) => setForm({ ...form, website: e.target.value })}
                className="hp-field"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
              />

              <p className="wiz-error" role="alert">{fieldError}</p>

              {current !== 'need' && (
                <div className="wiz-actions">
                  <button type="button" className="wiz-back" onClick={() => go(-1)} disabled={status === 'sending'}>
                    <Back /> Back
                  </button>

                  {optional && (
                    <button
                      type="button"
                      className="wiz-skip"
                      disabled={status === 'sending'}
                      onClick={() => (isLast ? (set({ phone: '' }), submit('')) : go(1))}
                    >
                      {skipLabel}
                    </button>
                  )}

                  <button type="submit" className="btn-send" disabled={status === 'sending'}>
                    {isLast
                      ? status === 'sending' ? 'Sending…' : 'Send message'
                      : 'Continue'}
                    {status !== 'sending' && <Arrow />}
                  </button>
                </div>
              )}

              <p className={`form-status ${status}`} role="status" aria-live="polite">
                {status === 'error' && error}
              </p>
            </>
          )}
        </form>
      </div>
    </section>
  );
}