"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import EventTime from "./components/EventTime";
import { trackClarityEvent } from "./lib/clarity-events";
import { FUNNEL_EVENTS } from "./lib/funnel-events";
import { postJsonWithTimeout, RegistrationRequestError } from "./lib/post-json";
import { captureAttributionFromCurrentUrl, getStoredAttribution } from "./lib/attribution";
import TrackedVimeoVideo from "./components/TrackedVimeoVideo";
import styles from "./home-workshop.module.css";

function getBrowserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  } catch {
    return "";
  }
}

/* -- REGISTRATION MODAL -- */
function RegisterModal({ onClose }: { onClose: () => void }) {
  const [form, setForm] = useState({ email: "", firstName: "", lastName: "", phone: "", agreed: false });
  const [status, setStatus] = useState<"idle"|"loading"|"error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const errorRef = useRef<HTMLParagraphElement>(null);
  const router = useRouter();

  useEffect(() => {
    captureAttributionFromCurrentUrl();
  }, []);

  useEffect(() => {
    if (errorMessage) {
      errorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [errorMessage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.agreed) {
      setErrorMessage("Please agree to receive communications to continue.");
      setStatus("error");
      return;
    }
    setStatus("loading");
    setErrorMessage("");
    trackClarityEvent(FUNNEL_EVENTS.registrationSubmitAttempt, {
      has_phone: form.phone.trim() ? "true" : "false",
    });
    try {
      const timeZone = getBrowserTimeZone();
      const result = await postJsonWithTimeout<{ ok: true; degraded?: boolean; registrationId?: string }>(
        "/api/register",
        { ...form, timeZone, attribution: getStoredAttribution() },
      );
      trackClarityEvent(FUNNEL_EVENTS.registrationConfirmed, {
        degraded: result.degraded ? "true" : "false",
      });
      try {
        window.sessionStorage.setItem("kim_registration_confirmed", "true");
        window.sessionStorage.setItem("kim_registration_welcome", "true");
      } catch {
        // Storage can be unavailable in privacy-restricted in-app browsers.
      }
      router.push("/dashboard");
    } catch (error) {
      const requestError = error instanceof RegistrationRequestError ? error : null;
      trackClarityEvent(FUNNEL_EVENTS.registrationFailed, {
        failure_kind: requestError?.kind || "unknown",
        http_status: requestError?.status ? String(requestError.status) : undefined,
      });
      setErrorMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
      setStatus("error");
    }
  };

  const inputStyle: React.CSSProperties = {
    width: "100%", padding: "12px 14px", borderRadius: "6px",
    border: "1px solid #E0E0E0", fontSize: "15px",
    fontFamily: "'Work Sans', sans-serif", color: "#111",
    outline: "none", boxSizing: "border-box",
  };

  return (
    <div onClick={onClose} style={{
      position: "fixed", inset: 0, zIndex: 9999,
      background: "rgba(0,0,0,0.78)", display: "flex",
      alignItems: "center", justifyContent: "center", padding: "20px",
      backdropFilter: "blur(4px)",
    }}>
      <div onClick={e => e.stopPropagation()} id="workshop-registration" role="dialog" aria-modal="true" aria-labelledby="workshop-registration-title" className={`modal-inner ${styles.panel}`} style={{
        background: "#FFFFFF", borderRadius: "16px", padding: "48px 40px",
        maxWidth: "540px", width: "100%", position: "relative",
        maxHeight: "92vh", overflowY: "auto",
        boxShadow: "0 24px 80px rgba(0,0,0,0.5)"
      }}>
        <button aria-label="Close registration form" onClick={onClose} style={{ position: "absolute", top: "4px", right: "4px", background: "none", border: "none", fontSize: "20px", cursor: "pointer", color: "#555", width: "44px", height: "44px", lineHeight: 1, fontWeight: 700 }}>X</button>

        <>
            <div style={{ textAlign: "center", marginBottom: "28px" }}>
              <Image src="/images/fbf-logo-black.png" alt="FBF" width={41} height={36} sizes="41px" style={{ height: "36px", width: "auto", marginBottom: "20px", display: "inline-block" }} />
              <h2 id="workshop-registration-title" style={{ fontSize: "clamp(20px, 3vw, 26px)", fontWeight: 900, color: "#111", lineHeight: 1.2, marginBottom: "8px" }}>
                Kingdom Intelligence Workshop
              </h2>
              <p style={{ fontSize: "14px", color: "#CC0000", fontFamily: "'Work Sans', sans-serif", fontWeight: 600 }}>
                Free live workshop<br /><EventTime />
              </p>
            </div>

            <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div>
                <label htmlFor="registration-email" style={{ fontSize: "13px", fontWeight: 700, color: "#111", display: "block", marginBottom: "6px", fontFamily: "'Work Sans', sans-serif" }}>Email *</label>
                <input id="registration-email" required type="email" inputMode="email" autoComplete="email" style={inputStyle} value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))} />
              </div>
              <div className="modal-name-grid" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div>
                  <label htmlFor="registration-first-name" style={{ fontSize: "13px", fontWeight: 700, color: "#111", display: "block", marginBottom: "6px", fontFamily: "'Work Sans', sans-serif" }}>First Name *</label>
                  <input id="registration-first-name" required type="text" autoComplete="given-name" style={inputStyle} value={form.firstName} onChange={e => setForm(f => ({...f, firstName: e.target.value}))} />
                </div>
                <div>
                  <label htmlFor="registration-last-name" style={{ fontSize: "13px", fontWeight: 700, color: "#111", display: "block", marginBottom: "6px", fontFamily: "'Work Sans', sans-serif" }}>Last Name *</label>
                  <input id="registration-last-name" required type="text" autoComplete="family-name" style={inputStyle} value={form.lastName} onChange={e => setForm(f => ({...f, lastName: e.target.value}))} />
                </div>
              </div>
              <div>
                <label htmlFor="registration-phone" style={{ fontSize: "13px", fontWeight: 700, color: "#111", display: "block", marginBottom: "6px", fontFamily: "'Work Sans', sans-serif" }}>Mobile Number</label>
                <input id="registration-phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+1 (555) 000-0000" style={inputStyle} value={form.phone} onChange={e => setForm(f => ({...f, phone: e.target.value}))} />
              </div>

              <div style={{ borderTop: "1px solid #F0F0F0", paddingTop: "16px" }}>
                <p style={{ fontSize: "11px", color: "#666", lineHeight: 1.6, marginBottom: "12px", fontFamily: "'Work Sans', sans-serif" }}>
                  Fueled By Fire, LLC values your privacy. We&rsquo;ll use your info to manage your account and deliver the services you&rsquo;ve asked for.
                </p>
                <label style={{ display: "flex", alignItems: "flex-start", gap: "10px", cursor: "pointer" }}>
                  <input type="checkbox" checked={form.agreed} onChange={e => setForm(f => ({...f, agreed: e.target.checked}))} style={{ marginTop: "3px", flexShrink: 0, width: "16px", height: "16px", accentColor: "#CC0000" }} />
                  <span style={{ fontSize: "11px", color: "#444", fontFamily: "'Work Sans', sans-serif", lineHeight: 1.5 }}>
                    By checking this box, I consent to receive text messages from Fueled By Fire, LLC about event reminders and customer care updates. Reply STOP to opt out at any time. Reply HELP for assistance. Msg &amp; data rates may apply. Message frequency varies.{" "}
                    <a href="https://www.fbfchallenge.com/privacy" target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ color: "#444", textDecoration: "underline", textUnderlineOffset: "2px" }}>Privacy Policy</a>
                    {" | "}
                    <a href="https://www.fbfchallenge.com/terms" target="_blank" rel="noreferrer" onClick={e => e.stopPropagation()} style={{ color: "#444", textDecoration: "underline", textUnderlineOffset: "2px" }}>Terms</a>
                  </span>
                </label>
              </div>

              <button type="submit" disabled={status === "loading"} style={{
                background: "linear-gradient(135deg, #C9A55A 0%, #E8D080 45%, #BB945A 100%)",
                color: "#120800", fontWeight: 800, padding: "16px", borderRadius: "6px",
                border: "none", fontSize: "16px", cursor: "pointer", letterSpacing: "0.08em",
                textTransform: "uppercase" as const, fontFamily: "'Work Sans', sans-serif",
                opacity: status === "loading" ? 0.7 : 1,
              }}>
                {status === "loading" ? "Registering..." : "RSVP NOW"}
              </button>

              {status === "error" && (
                <p ref={errorRef} role="alert" aria-live="assertive" style={{ fontSize: "13px", color: "#CC0000", textAlign: "center", fontFamily: "'Work Sans', sans-serif" }}>
                  {errorMessage} Your information is still here—please retry.
                </p>
              )}
            </form>
        </>
      </div>
    </div>
  );
}

/* -- SCROLL REVEAL -- */
function useScrollReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { el.classList.add("visible"); observer.unobserve(el); } },
      { threshold: 0.08 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return ref;
}

/* -- CTA BUTTON -- */
function CTAButton({ text = "SAVE MY SEAT", dark = false, onOpen }: { text?: string; dark?: boolean; onOpen?: () => void }) {
  return (
    <div className="cta-wrapper" style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
      <button onClick={onOpen} className="cta-btn" style={{
        background: "linear-gradient(135deg, #C9A55A 0%, #E8D080 45%, #BB945A 100%)",
        color: "#120800", fontWeight: 800, padding: "18px 48px", borderRadius: "5px",
        fontSize: "18px", cursor: "pointer", textTransform: "uppercase" as const,
        letterSpacing: "0.08em", boxShadow: "0 6px 24px rgba(185,148,90,0.45)",
        fontFamily: "'Work Sans', sans-serif", border: "none",
      }}>
        {text}
      </button>
      <span style={{ fontSize: "13px", color: dark ? "#555" : "rgba(255,255,255,0.8)", fontStyle: "italic" }}>
        Free to attend · Live on Zoom
      </span>
    </div>
  );
}

/* -- HERO -- */
function Hero({ onOpen }: { onOpen: () => void }) {
  return (
    <section className={`hero-section ${styles.hero}`} style={{ background: "#0d0d0d", position: "relative", overflow: "hidden", marginBottom: 0, borderBottom: "none" }}>
      <Image
        src="/images/hero-ai-bg.png"
        alt=""
        aria-hidden="true"
        fill
        preload
        quality={60}
        sizes="100vw"
        style={{ objectFit: "cover", objectPosition: "center center", zIndex: 0 }}
      />
      {/* Dark overlay */}
      <div style={{
        position: "absolute", inset: 0,
        background: "rgba(13,13,13,0.35)",
        zIndex: 2, pointerEvents: "none",
      }} />


      {/* FBF Logo */}
      <div className="hero-logo-bar">
        <Image src="/images/fbf-logo-white.png" alt="Fueled By Fire" width={114} height={100} sizes="114px" className="hero-logo" />
      </div>

      {/* Main content row */}
      <div className="hero-content-row" style={{ position: "relative", zIndex: 3 }}>

        {/* Photo col */}
        <div className="hero-photo-col">
          <Image
            src="/images/staci-larry-hero-2026.png"
            alt="Staci and Larry Wallace"
            width={1080}
            height={1080}
            sizes="(max-width: 768px) 78vw, 48vw"
            className="hero-photo"
          />
          </div>

        {/* Text col */}
        <div className="hero-text-col">

          {/* Headline */}
          <div className={styles.heading}>
            <p className={styles.eyebrow}>Kingdom Intelligence Workshop</p>
            <h1 className={styles.title}>
              <span>Clarify Your Vision.</span>{" "}
              <span>Multiply Your Profits.</span>{" "}
              <span>Build Your Legacy.</span>
            </h1>
          </div>
          <p className={styles.intro}>
            Join Larry &amp; Staci Wallace for a free three-hour workshop on growing a profitable business without sacrificing your family or your God-given calling.
          </p>
          <p className={styles.when}><EventTime /></p>
          <CTAButton onOpen={onOpen} />
        </div>
      </div>
    </section>
  );
}

/* -- EVENT DETAILS -- */
function EventDetails({ onOpen }: { onOpen: () => void }) {
  const ref = useScrollReveal();
  return (
    <section style={{ background: "#FFFFFF", padding: "80px 20px", borderTop: "none" }}>
      <div ref={ref} className="section-reveal" style={{ maxWidth: "860px", margin: "0 auto", textAlign: "center" }}>
        <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 900, color: "#111111", lineHeight: 1.15, marginBottom: "28px" }}>
          If you doubled your sales, would you have more freedom or just twice the work?
        </h2>
        <p style={{ fontSize: "18px", color: "#444444", lineHeight: 1.85, marginBottom: "24px", maxWidth: "780px", margin: "0 auto 24px", fontFamily: "'Work Sans', sans-serif" }}>
          A full calendar and a growing team can look like success. But if every decision still lands on your desk, growth can cost you the very freedom you started your business to create.
        </p>
        <p style={{ fontSize: "18px", color: "#111111", lineHeight: 1.85, marginBottom: "32px", maxWidth: "780px", margin: "0 auto 32px", fontFamily: "'Work Sans', sans-serif", fontWeight: 600 }}>
          In one live session, Larry and Staci will share the Legacy Framework to help you decide where to focus, what needs to change to protect your profit, and who can help carry the vision God has given you.
        </p>
        <div className="event-details-row" style={{ display: "flex", justifyContent: "center", gap: "40px", flexWrap: "wrap", marginBottom: "32px" }}>
          {[
            { label: "Date", value: <EventTime variant="dates" /> },
            { label: "Time", value: <EventTime variant="range" /> },
            { label: "Format", value: "One live session on Zoom" },
          ].map((item, i) => (
            <div key={i} style={{ textAlign: "center" }}>
              <p style={{ fontSize: "11px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase" as const, color: "#CC0000", marginBottom: "6px", fontFamily: "'Work Sans', sans-serif" }}>{item.label}</p>
              <p style={{ fontSize: "18px", fontWeight: 700, color: "#111111" }}>{item.value}</p>
            </div>
          ))}
        </div>
        <CTAButton onOpen={onOpen} dark />
      </div>
    </section>
  );
}

/* -- TESTIMONIALS 3 -- */
function VSLSection({ onOpen }: { onOpen: () => void }) {
  const ref = useScrollReveal();
  return (
    <section className="vsl-mobile-override" style={{ background: "#0a0a0a", padding: "80px 20px" }}>
      <div ref={ref} className="section-reveal" style={{ maxWidth: "900px", margin: "0 auto", textAlign: "center" }}>
        <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#C9A55A", marginBottom: "16px", fontFamily: "'Work Sans', sans-serif" }}>Watch This First</p>
        <h2 style={{ fontSize: "clamp(26px, 3.5vw, 40px)", fontWeight: 900, color: "#FFFFFF", marginBottom: "40px", lineHeight: 1.15 }}>
          See Why Thousands of Kingdom CEOs<br />Are Going ALL IN
        </h2>
        <TrackedVimeoVideo
          videoId="1177090365"
          title="Kingdom Intelligence Masterclass"
          eventName={FUNNEL_EVENTS.homepageVideoPlay}
          posterSrc="https://i.vimeocdn.com/video/2138769308-ea7c753f24b968d413cda3b9fb06425c5b6d71ee8ccb063eced01d90ea76fe92-d_1280x720?region=us"
          posterAlt="Staci Wallace in the Kingdom Intelligence Masterclass welcome video"
          style={{ position: "relative", width: "100%", aspectRatio: "16 / 9", overflow: "hidden", borderRadius: "12px", boxShadow: "0 20px 60px rgba(0,0,0,0.6)", border: "1px solid rgba(201,165,90,0.2)", background: "#111" }}
        />
        <div style={{ marginTop: "40px" }}>
          <CTAButton text="SAVE MY SEAT" onOpen={onOpen} />
        </div>
      </div>
    </section>
  );
}

const testimonials3 = [
  { name: "Kyler Kropf", title: "Founder, SaddleBrookeLife", quote: "I was an 8th-grade dropout with zero business experience. Larry & Staci helped our company grow to $13 million in 9 months and over $60 million in 3 years!", photo: "/images/kyler-headshot.png" },
  { name: "Dallas Marley", title: "Marketing Specialist & Entrepreneur", quote: "In less than 12 months, we paid off over $2 million in debt, moved to Ecuador, and stepped into the life of our dreams.", photo: "/images/dallas-headshot.jpg" },
  { name: "Vangel Roberts", title: "CMO, Wade Roberts Plumbing", quote: "Our company is thriving, but the greatest transformation has been in our marriage and with our kids. Having coaches walk with us weekly has been a game-changer.", photo: "/images/vangel-headshot.jpg" },
];

function TestimonialCard({ t }: { t: { name: string; title: string; quote: string; photo?: string } }) {
  return (
    <div className="testimonial-card" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(204,0,0,0.2)", borderRadius: "16px", padding: "32px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "20px" }}>
        {t.photo && <Image src={t.photo} alt={t.name} width={64} height={64} sizes="64px" loading="lazy" style={{ width: "64px", height: "64px", borderRadius: "50%", objectFit: "cover", flexShrink: 0, border: "2px solid rgba(201,165,90,0.4)" }} />}
        <p style={{ fontSize: "14px", color: "#ccc", fontFamily: "'Work Sans', sans-serif" }}>
          <strong style={{ color: "#FFFFFF", display: "block", fontSize: "15px" }}>{t.name}</strong>
          <span style={{ color: "#666" }}>{t.title}</span>
        </p>
      </div>
      <span style={{ fontSize: "48px", fontFamily: "'Frank Ruhl Libre', Georgia, serif", color: "#CC0000", lineHeight: 1, display: "block", marginBottom: "-8px" }}>&ldquo;</span>
      <p style={{ fontSize: "16px", color: "rgba(255,255,255,0.85)", lineHeight: 1.75, fontStyle: "italic", fontFamily: "'Work Sans', sans-serif" }}>{t.quote}</p>
    </div>
  );
}

function Testimonials3() {
  const ref = useScrollReveal();
  return (
    <section style={{ background: "#111111", padding: "80px 20px" }}>
      <div ref={ref} className="section-reveal" style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <h2 style={{ fontSize: "clamp(32px, 5vw, 52px)", fontWeight: 900, color: "#FFFFFF", textAlign: "center", marginBottom: "48px", lineHeight: 1.15, textTransform: "uppercase" as const, letterSpacing: "0.02em" }}>From Fueled By Fire Clients</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 300px), 1fr))", gap: "24px" }}>
          {testimonials3.map((t, i) => <TestimonialCard key={i} t={t} />)}
        </div>
      </div>
    </section>
  );
}

/* -- INVITATION -- */
function Invitation({ onOpen }: { onOpen: () => void }) {
  const ref = useScrollReveal();
  const ref2 = useScrollReveal();
  return (
    <section style={{ background: "#0d0d0d", overflow: "hidden" }}>
      <div ref={ref} className="section-reveal invitation-split" style={{ display: "flex", minHeight: "80vh" }}>
        <div className="invitation-photo" style={{ flex: "0 0 45%", position: "relative", overflow: "hidden", minHeight: "600px" }}>
          <Image src="/images/larry-staci-couch.jpg" alt="Larry and Staci Wallace" fill sizes="(max-width: 768px) 100vw, 45vw" loading="lazy" style={{ objectFit: "cover", objectPosition: "center center" }} />
          <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, transparent 60%, #0d0d0d 100%)" }} />
        </div>
        <div className="invitation-content" style={{ flex: "0 0 55%", display: "flex", alignItems: "center", padding: "80px 8vw 80px 48px" }}>
          <div style={{ maxWidth: "520px" }}>
            <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#C9A55A", marginBottom: "12px", fontFamily: "'Work Sans', sans-serif" }}>A Personal Word From Larry &amp; Staci</p>
            <h2 style={{ fontSize: "clamp(22px, 2.8vw, 32px)", fontWeight: 900, color: "#FFFFFF", lineHeight: 1.2, marginBottom: "28px" }}>
              What do you want your business to make possible?
            </h2>
            <div style={{ width: "48px", height: "2px", background: "#CC0000", marginBottom: "28px", borderRadius: "2px" }} />
            <p style={{ fontSize: "17px", color: "rgba(255,255,255,0.82)", lineHeight: 1.85, marginBottom: "20px", fontFamily: "'Work Sans', sans-serif" }}>
              <span style={{ color: "#C9A55A", fontWeight: 700 }}>Kingdom Intelligence begins with seeking God&rsquo;s wisdom for the life and business He has entrusted to you.</span>
            </p>
            <p style={{ fontSize: "17px", color: "rgba(255,255,255,0.82)", lineHeight: 1.85, marginBottom: "20px", fontFamily: "'Work Sans', sans-serif" }}>
              Maybe you want to be home for dinner without taking a call. Maybe you want your company to fund a ministry you care about or give someone on your team the chance to lead.
            </p>
            <p style={{ fontSize: "17px", color: "rgba(255,255,255,0.82)", lineHeight: 1.85, marginBottom: "20px", fontFamily: "'Work Sans', sans-serif" }}>
              Bring that vision with you. We&rsquo;ll spend three hours looking at the business decisions that can bring it closer.
            </p>
            <p style={{ fontSize: "17px", fontStyle: "italic", color: "rgba(255,255,255,0.5)", marginBottom: "32px", fontFamily: "'Frank Ruhl Libre', Georgia, serif" }}>
              Blessings,<br /><strong style={{ color: "#FFFFFF", fontStyle: "normal" }}>Larry &amp; Staci Wallace</strong>
            </p>
            <CTAButton text="SAVE MY SEAT" onOpen={onOpen} />
          </div>
        </div>
      </div>

      <div ref={ref2} className="section-reveal" style={{ background: "#CC0000", padding: "80px 20px", textAlign: "center", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "-30px", left: "50%", transform: "translateX(-50%)", fontSize: "260px", color: "rgba(255,255,255,0.05)", fontFamily: "'Frank Ruhl Libre', Georgia, serif", lineHeight: 1, pointerEvents: "none", userSelect: "none" as const }}>&ldquo;</div>
        <p className="warriors-quote" style={{ fontSize: "clamp(22px, 3.5vw, 44px)", fontWeight: 900, color: "#FFFFFF", fontStyle: "italic", lineHeight: 1.1, letterSpacing: "-0.01em", position: "relative", zIndex: 1, textTransform: "uppercase" as const }}>
          Warriors don&rsquo;t retreat.<br />They reload.
        </p>
        <div style={{ width: "60px", height: "3px", background: "rgba(255,255,255,0.4)", margin: "24px auto 16px", borderRadius: "2px" }} />
        <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.8)", fontWeight: 700, letterSpacing: "0.15em", textTransform: "uppercase" as const, position: "relative", zIndex: 1, fontFamily: "'Work Sans', sans-serif" }}>&ndash; Staci Wallace</p>
      </div>
    </section>
  );
}

/* -- WORKSHOP PREVIEW -- */
const workshopTopics = [
  { label: "Vision", question: "Which opportunity deserves your yes?", detail: "Weigh the opportunities in front of you against the work you believe God has called you to do." },
  { label: "Profit", question: "What do you keep from each new sale?", detail: "Look beyond revenue to see where a busy offer may be using more time and money than it returns." },
  { label: "Legacy", question: "What could your team carry without you?", detail: "Consider which decisions still depend on you and where another leader could begin taking responsibility." },
];

function LegacySection({ onOpen }: { onOpen: () => void }) {
  const ref = useScrollReveal();
  const [active, setActive] = useState(0);
  const topic = workshopTopics[active];
  return (
    <section className={styles.legacy} aria-labelledby="legacy-title">
      <div ref={ref} className="section-reveal">
        <h2 id="legacy-title">The Legacy Framework</h2>
        <p>Explore the questions we’ll bring to the workshop.</p>
        <div className={styles.topics} role="group" aria-label="Workshop topics">
          {workshopTopics.map(({ label }, index) => (
            <button key={label} type="button" aria-pressed={active === index} aria-controls="workshop-question" onClick={() => setActive(index)}>
              {label}
            </button>
          ))}
        </div>
        <div id="workshop-question" className={styles.answer} aria-live="polite" aria-atomic="true">
          <h3>{topic.question}</h3>
          <p>{topic.detail}</p>
        </div>
        <CTAButton onOpen={onOpen} />
      </div>
    </section>
  );
}

/* -- PREPARE -- */
const prepSteps = [
  { number: "01", title: "Block Three Hours", body: <>Join us live on <EventTime />. Protect the full session so you have time to work on your business.</> },
  { number: "02", title: "Bring One Decision", body: "Think about a decision you’ve been putting off. What would change for your business or your family if you made it?" },
  { number: "03", title: "Invite a Key Leader", body: "Share the registration page with the person who will help you put your plan into practice." },
];

function NoteSection({ onOpen }: { onOpen: () => void }) {
  const ref = useScrollReveal();
  return (
    <section style={{ background: "#FFFFFF", padding: "80px 20px", borderTop: "none" }}>
      <div ref={ref} className="section-reveal" style={{ maxWidth: "960px", margin: "0 auto" }}>
        <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#CC0000", marginBottom: "16px", textAlign: "center", fontFamily: "'Work Sans', sans-serif" }}>Before You Arrive</p>
        <h2 style={{ fontSize: "clamp(28px, 4vw, 44px)", fontWeight: 900, color: "#111111", marginBottom: "12px", textAlign: "center", lineHeight: 1.15 }}>How to Prepare for the Workshop</h2>
        <div className="prep-grid" style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", marginTop: "40px", gap: "24px", marginBottom: "56px" }}>
          {prepSteps.map((step, i) => (
            <div key={i} style={{ borderTop: "3px solid #CC0000", paddingTop: "24px" }}>
              <p style={{ fontSize: "32px", fontWeight: 900, color: "rgba(0,0,0,0.08)", fontFamily: "'Frank Ruhl Libre', Georgia, serif", lineHeight: 1, marginBottom: "8px" }}>{step.number}</p>
              <h3 style={{ fontSize: "18px", fontWeight: 900, color: "#111111", marginBottom: "10px", lineHeight: 1.2 }}>{step.title}</h3>
              <p style={{ fontSize: "15px", color: "#666", lineHeight: 1.7, fontFamily: "'Work Sans', sans-serif" }}>{step.body}</p>
            </div>
          ))}
        </div>
        <div style={{ textAlign: "center" }}>
          <button onClick={onOpen} className="cta-btn" style={{ background: "linear-gradient(135deg, #AA0000 0%, #CC0000 50%, #AA0000 100%)", color: "#FFFFFF", fontWeight: 800, padding: "18px 48px", borderRadius: "5px", fontSize: "18px", cursor: "pointer", textTransform: "uppercase", letterSpacing: "0.08em", boxShadow: "0 6px 24px rgba(204,0,0,0.45)", fontFamily: "'Work Sans', sans-serif", border: "none" }}>SAVE MY SEAT</button>
        </div>
      </div>
    </section>
  );
}

/* -- GALLERY SLIDER -- */
const testimonials4 = [
  { name: "Kolton Kropf", title: "CEO, SaddlebrookeLife", quote: "Our business was headed toward bankruptcy and after only 9 months, we turned it into an 8-figure success story on target to surpass $100 million in revenue.", photo: "/images/kolton-headshot.png" },
  { name: "Delbert Friesen", title: "President, Earthmax", quote: "I've never heard anyone bridge the gap between elite business training and Kingdom principles like Staci. Staci and Larry are the best in the world at Kingdom Business Mastery.", photo: "/images/delbert-headshot.png" },
  { name: "Eric Moland", title: "CEO, Black Dog Insurance", quote: "In one month, my income jumped 35%. The next month, the largest commission sales month in 40 years. Our entire business profit is up over 50% this year alone.", photo: "/images/eric-headshot.jpg" },
  { name: "Alex & Irina Chifor", title: "Commercial Investors", quote: "FBF has had a monumental impact on our lives. We've built an 8-figure commercial investment business while keeping faith and family first.", photo: "/images/irina-alex.webp" },
  { name: "Rogelio & Brandi Del Rio", title: "CEO, Del Rio Landscape", quote: "FBF Platinum has forever changed our lives! Our business is now 100% debt-free and continues to scale. Our marriage has been totally restored.", photo: "/images/rogelio-brandi.webp" },
  { name: "Drew & Tina Shabo", title: "Dentistry Business Owners", quote: "We've clarified God's plan for our portfolio of dentistry businesses and our family has been restored to full alignment. We are crystal clear about our GOD-SIZED vision.", photo: "/images/drew-tina.jpg" },
  { name: "Jamie Dahl", title: "Business Owner", quote: "Since aligning with Staci's coaching, God has enabled me to write and publish my first book, achieve the top sales position in my company, and launch a brand making a difference.", photo: "/images/jamie-dahl.jpeg" },
  { name: "Kristina Hess", title: "KR Hess Law, P.C.", quote: "Since joining Fueled by Fire, my husband got baptized, we are expanding our law firm nationally, and God has been downloading BIG audacious goals for our future.", photo: "/images/kristina-hess.png" },
  { name: "Lynn Vennefron", title: "FBF Client", quote: "Since graduating from the Smart Money Makeover course, we have paid off all of our debt other than our mortgage. For the first time in our married life, we are debt free.", photo: "/images/lynn-headshot.jpg" },
];

function MoreTestimonials() {
  const ref = useScrollReveal();
  const [current, setCurrent] = useState(0);
  const perPage = 3;
  const pages = Math.ceil(testimonials4.length / perPage);

  useEffect(() => {
    const timer = setInterval(() => setCurrent(c => (c + 1) % pages), 8000);
    return () => clearInterval(timer);
  }, [pages]);

  const visible = testimonials4.slice(current * perPage, current * perPage + perPage);

  return (
    <section style={{ background: "#111111", padding: "80px 20px" }}>
      <div ref={ref} className="section-reveal" style={{ maxWidth: "1100px", margin: "0 auto" }}>
        <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#C9A55A", textAlign: "center", marginBottom: "12px", fontFamily: "'Work Sans', sans-serif" }}>Fueled By Fire Clients</p>
        <h2 style={{ fontSize: "clamp(32px, 5vw, 48px)", fontWeight: 900, color: "#FFFFFF", textAlign: "center", marginBottom: "48px", lineHeight: 1.15 }}>Lives Changed. Businesses Built.</h2>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "20px", marginBottom: "36px" }} className="slider-grid">
          {visible.map((t, i) => (
            <div key={`${current}-${i}`} className="testimonial-card" style={{ background: "#0a0a0a", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", overflow: "hidden", animation: "fadeInUp 0.4s ease both" }}>
              {t.photo && (
                <div className="slider-photo" style={{ width: "100%", height: "200px", overflow: "hidden", position: "relative" }}>
                  <Image src={t.photo} alt={t.name} fill sizes="(max-width: 768px) 100vw, 350px" loading="lazy" style={{ objectFit: "cover", objectPosition: "center 25%" }} />
                  <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, transparent 40%, #0a0a0a 100%)" }} />
                </div>
              )}
              <div style={{ padding: "16px 20px 24px" }}>
                <p style={{ fontSize: "15px", fontWeight: 700, color: "#FFFFFF", marginBottom: "2px" }}>{t.name}</p>
                <p style={{ fontSize: "11px", color: "#C9A55A", marginBottom: "12px", fontFamily: "'Work Sans', sans-serif", letterSpacing: "0.04em" }}>{t.title}</p>
                <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.7)", lineHeight: 1.7, fontStyle: "italic", fontFamily: "'Work Sans', sans-serif" }}>&ldquo;{t.quote}&rdquo;</p>
              </div>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "16px" }}>
          <button aria-label="Previous testimonial page" onClick={() => setCurrent(c => (c - 1 + pages) % pages)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "50%", width: "40px", height: "40px", cursor: "pointer", color: "#FFFFFF", fontSize: "18px", display: "flex", alignItems: "center", justifyContent: "center" }}>&#8249;</button>
          <div style={{ display: "flex", gap: "8px" }}>
            {Array.from({ length: pages }).map((_, i) => (
              <button key={i} aria-label={`Show testimonial page ${i + 1}`} aria-current={i === current ? "true" : undefined} onClick={() => setCurrent(i)} style={{ width: i === current ? "24px" : "8px", height: "8px", borderRadius: "4px", background: i === current ? "#C9A55A" : "rgba(255,255,255,0.2)", border: "none", cursor: "pointer", padding: 0, transition: "all 0.3s ease" }} />
            ))}
          </div>
          <button aria-label="Next testimonial page" onClick={() => setCurrent(c => (c + 1) % pages)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "50%", width: "40px", height: "40px", cursor: "pointer", color: "#FFFFFF", fontSize: "18px", display: "flex", alignItems: "center", justifyContent: "center" }}>&#8250;</button>
        </div>
      </div>
    </section>
  );
}

/* -- FINAL CTA -- */
function FinalCTA({ onOpen }: { onOpen: () => void }) {
  const ref = useScrollReveal();
  return (
    <section style={{ background: "#FFFFFF", padding: "100px 20px", position: "relative", overflow: "hidden" }}>
      <div ref={ref} className="section-reveal" style={{ maxWidth: "820px", margin: "0 auto", textAlign: "center", position: "relative", zIndex: 1 }}>
        <p style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.22em", textTransform: "uppercase" as const, color: "#CC0000", marginBottom: "20px", fontFamily: "'Work Sans', sans-serif" }}><EventTime /></p>
        <h2 style={{ fontSize: "clamp(34px, 5vw, 56px)", fontWeight: 900, color: "#111111", marginBottom: "20px", lineHeight: 1.1 }}>
          What will you build this year?
        </h2>
        <p style={{ fontSize: "19px", color: "#444444", lineHeight: 1.7, fontFamily: "'Work Sans', sans-serif", maxWidth: "640px", margin: "0 auto 16px" }}>
          Set aside three hours with Larry and Staci to bring your vision, your numbers, and the people you lead into the same conversation.
        </p>
        <button onClick={onOpen} className="cta-btn" style={{ background: "linear-gradient(135deg, #AA0000 0%, #CC0000 50%, #AA0000 100%)", color: "#FFFFFF", fontWeight: 800, padding: "18px 48px", borderRadius: "5px", fontSize: "18px", cursor: "pointer", textTransform: "uppercase", letterSpacing: "0.08em", boxShadow: "0 6px 24px rgba(204,0,0,0.45)", fontFamily: "'Work Sans', sans-serif", border: "none" }}>SAVE MY SEAT</button>
          <p style={{ color: "#555", marginTop: "12px", fontSize: "14px" }}>Free to attend · Live on Zoom</p>
      </div>
    </section>
  );
}

/* -- FOOTER -- */
function Footer() {
  return (
    <footer style={{ background: "#0a0a0a", borderTop: "1px solid rgba(255,255,255,0.08)", padding: "48px 20px", textAlign: "center" }}>
      <Image src="/images/fbf-logo-white.png" alt="Fueled By Fire" width={82} height={72} sizes="82px" loading="lazy" style={{ height: "72px", width: "auto", display: "inline-block", marginBottom: "24px" }} />
      <p style={{ fontSize: "14px", color: "rgba(255,255,255,0.7)", marginBottom: "6px", fontFamily: "'Work Sans', sans-serif" }}>&copy; 2026 Fueled By Fire. All Rights Reserved.</p>
      <p style={{ fontSize: "13px", color: "rgba(255,255,255,0.7)", marginBottom: "20px", fontFamily: "'Work Sans', sans-serif" }}>10% of every program fee supports Epiphany Global (Uganda) &amp; EMwomen.</p>
      <div style={{ display: "flex", justifyContent: "center", gap: "28px" }}>
        <a href="https://www.fbfchallenge.com/privacy" style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", fontFamily: "'Work Sans', sans-serif", textDecoration: "none" }}>Privacy Policy</a>
        <a href="https://www.fbfchallenge.com/terms" style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", fontFamily: "'Work Sans', sans-serif", textDecoration: "none" }}>Terms of Service</a>
        <a href="https://www.fbfchallenge.com/disclaimer" style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", fontFamily: "'Work Sans', sans-serif", textDecoration: "none" }}>Disclaimer</a>
      </div>
    </footer>
  );
}

/* -- STICKY TOP BANNER -- */
function TopBanner({ onOpen }: { onOpen: () => void }) {
  return (
    <button
      onClick={onOpen}
      style={{
        position: "fixed", top: 0, left: 0, width: "100%", zIndex: 9998,
        background: "linear-gradient(90deg, #AA0000 0%, #CC0000 50%, #AA0000 100%)",
        border: "none", cursor: "pointer", height: "43px", padding: "0 14px",
        boxSizing: "border-box",
        display: "flex", alignItems: "center", justifyContent: "center", gap: "12px",
        transition: "filter 0.2s",
        overflow: "hidden",
      }}
      onMouseEnter={e => (e.currentTarget.style.filter = "brightness(1.1)")}
      onMouseLeave={e => (e.currentTarget.style.filter = "brightness(1)")}
    >
      <span className="top-banner-text" style={{ fontSize: "12px", fontWeight: 700, letterSpacing: "0.2em", textTransform: "uppercase", color: "#FFFFFF", fontFamily: "'Work Sans', sans-serif", whiteSpace: "nowrap" }}>
        Free Live Workshop &nbsp;&middot;&nbsp; <EventTime /> &nbsp;&middot;&nbsp;
        <span style={{ color: "#FFE599", textDecoration: "underline" }}>Register Now &rarr;</span>
      </span>
      <span className="top-banner-mobile-text" style={{ display: "none", fontSize: "10px", fontWeight: 800, letterSpacing: "0.1em", lineHeight: 1, textTransform: "uppercase", color: "#FFFFFF", fontFamily: "'Work Sans', sans-serif", whiteSpace: "nowrap" }}>
        Free Workshop &middot; <EventTime variant="shortDates" /> &middot; <span style={{ color: "#FFE599", textDecoration: "underline", textUnderlineOffset: "3px" }}>Register Now &rarr;</span>
      </span>
    </button>
  );
}

/* -- PAGE -- */
export default function Home() {
  const [modalOpen, setModalOpen] = useState(false);
  const open = () => {
    trackClarityEvent(FUNNEL_EVENTS.registrationModalOpen);
    setModalOpen(true);
  };
  const close = () => setModalOpen(false);

  useEffect(() => {
    if (!modalOpen) return;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    const panel = document.getElementById("workshop-registration");
    const controls = panel?.querySelectorAll<HTMLElement>("button, input, a[href]");
    document.body.style.overflow = "hidden";
    controls?.[0]?.focus({ preventScroll: true });
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setModalOpen(false);
      if (event.key !== "Tab" || !controls?.length) return;
      const enabled = Array.from(controls).filter(control => !control.matches(":disabled"));
      const first = enabled[0], last = enabled[enabled.length - 1];
      if (document.activeElement === (event.shiftKey ? first : last)) {
        event.preventDefault();
        (event.shiftKey ? last : first)?.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus({ preventScroll: true });
    };
  }, [modalOpen]);

  return (
    <>
      {modalOpen && <RegisterModal onClose={close} />}
      <TopBanner onOpen={open} />
      <main className={styles.page} style={{ paddingTop: "43px" }}>
        <Hero onOpen={open} />
        <div className="event-vsl-wrapper" style={{ display: "flex", flexDirection: "column" }}>
          <div className="vsl-order"><VSLSection onOpen={open} /></div>
          <div className="event-order"><EventDetails onOpen={open} /></div>
        </div>
        <Testimonials3 />
        <Invitation onOpen={open} />
        <LegacySection onOpen={open} />
        <NoteSection onOpen={open} />
        <MoreTestimonials />
        <FinalCTA onOpen={open} />
        <Footer />
      </main>
    </>
  );
}
