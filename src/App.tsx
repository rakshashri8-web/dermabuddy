import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Shield,
  Globe2,
  User,
  Microscope,
  Leaf,
  Camera,
  Upload,
  CheckCircle2,
  X,
  ArrowRight,
  Sparkles,
  Stethoscope,
  Ticket,
  Droplets,
  Sun,
  Wind,
  Heart,
} from "lucide-react";
import {
  predictSkinCondition,
  warmUpModel,
  type SkinType,
  type SkinPrediction,
} from "./mlModel";

// ----- Static data -----
const SKIN_TYPES: { name: SkinType; desc: string; icon: ReactNode }[] = [
  { name: "Oily", desc: "Shiny T-zone, frequent breakouts", icon: <Droplets size={20} /> },
  { name: "Dry", desc: "Tight, flaky, dull patches", icon: <Sun size={20} /> },
  { name: "Combination", desc: "Oily T-zone, dry cheeks", icon: <Wind size={20} /> },
  { name: "Sensitive", desc: "Easily reactive, redness", icon: <Heart size={20} /> },
];

const SUGGESTIONS: Record<SkinType, string[]> = {
  Oily: [
    "Use a gentle gel cleanser twice daily to control excess sebum.",
    "Apply non-comedogenic, oil-free moisturizers.",
    "Niacinamide serum helps regulate oil and minimize pores.",
    "Always use an oil-free SPF 30+ sunscreen.",
  ],
  Dry: [
    "Use a creamy, hydrating cleanser — avoid hot water.",
    "Layer hyaluronic acid serum under a rich moisturizer.",
    "Lock in moisture with a ceramide-based night cream.",
    "Drink at least 2.5L of water daily and use a humidifier.",
  ],
  Combination: [
    "Cleanse with a balanced pH face wash morning and night.",
    "Use lightweight gel moisturizer on the T-zone, richer cream on cheeks.",
    "Exfoliate with BHA 1–2 times a week to manage pore congestion.",
    "Apply mineral sunscreen suited for mixed skin.",
  ],
  Sensitive: [
    "Stick to fragrance-free, hypoallergenic products.",
    "Patch test any new product on the inner forearm for 48 hours.",
    "Avoid harsh exfoliants (AHA/BHA at high strength).",
    "Use mineral SPF with zinc oxide for gentle sun protection.",
  ],
};

interface PreventionCard {
  id: string;
  emoji: string;
  icon: ReactNode;
  title: string;
  blurb: string;
  image: string;
  detail: { heading: string; points: string[] }[];
  intro: string;
}

const CARD_IMG = (name: string) => `${import.meta.env.BASE_URL}cards/${name}.png`;

const PREVENTION_CARDS: PreventionCard[] = [
  {
    id: "prevention",
    emoji: "🛡️",
    icon: <Shield size={26} />,
    title: "Prevention-Focused Solution",
    blurb: "Stop skin issues before they start with proactive habits and screening.",
    image: CARD_IMG("prevention"),
    intro:
      "DermaBuddy is built around one principle — prevention is far more powerful than cure. By understanding your skin early, you can avoid the cascade of damage that turns into chronic conditions.",
    detail: [
      {
        heading: "Why prevention matters",
        points: [
          "80% of visible skin aging is caused by preventable environmental factors.",
          "Early intervention reduces dermatology treatment costs by up to 60%.",
          "Most chronic conditions like rosacea, melasma, and dark spots begin silently.",
          "Daily habits compound — small protective routines create lifelong skin health.",
        ],
      },
      {
        heading: "Our prevention pillars",
        points: [
          "Daily skin self-checks with a smartphone camera.",
          "Environment-aware alerts (UV, AQI, humidity).",
          "Personalized skincare routines based on your skin type.",
          "Routine consultations with verified dermatologists.",
        ],
      },
    ],
  },
  {
    id: "pollution",
    emoji: "🌍",
    icon: <Globe2 size={26} />,
    title: "Pollution-Based Alerts",
    blurb: "Real-time AQI and PM2.5 data tied to skin protection guidance.",
    image: CARD_IMG("pollution"),
    intro:
      "Your skin is your largest organ — and the first to absorb whatever pollution is in the air. Tracking pollution lets you protect your skin barrier proactively.",
    detail: [
      {
        heading: "Understanding the metrics",
        points: [
          "AQI (Air Quality Index): A scale from 0–500 measuring overall air pollution.",
          "PM2.5: Microscopic particles less than 2.5 micrometers — small enough to clog pores and penetrate skin.",
          "PM10: Slightly larger particles that cause surface irritation and dullness.",
          "Ozone (O₃): Damages skin barrier lipids, accelerating aging.",
        ],
      },
      {
        heading: "Impact on your skin",
        points: [
          "Premature aging — fine lines, wrinkles, loss of elasticity.",
          "Increased pigmentation, dark spots, and uneven tone.",
          "Acne flare-ups due to clogged pores from PM2.5.",
          "Weakened skin barrier leading to dryness and inflammation.",
        ],
      },
      {
        heading: "Real-world examples",
        points: [
          "On high-AQI days in Delhi & Bengaluru, dermatologists report a 35% rise in acne consultations.",
          "Studies show urban residents develop pigmentation 2x faster than rural counterparts.",
          "PM2.5 exposure equivalent to one cigarette per day for every 22 µg/m³ inhaled.",
        ],
      },
      {
        heading: "What to do on bad-air days",
        points: [
          "Apply antioxidant serum (Vitamin C / E) before stepping out.",
          "Reapply sunscreen every 3 hours.",
          "Double-cleanse at night — oil cleanser followed by gentle face wash.",
          "Wear breathable masks and rinse face after returning indoors.",
        ],
      },
    ],
  },
  {
    id: "personalized",
    emoji: "👤",
    icon: <User size={26} />,
    title: "Personalized Skincare",
    blurb: "Your skin type drives a routine made just for you — not generic advice.",
    image: CARD_IMG("personalized"),
    intro:
      "Generic skincare wastes money and time. Your routine should be built around your specific skin type, environment, and concerns.",
    detail: [
      {
        heading: "Why personalization wins",
        points: [
          "What soothes oily skin can devastate dry skin.",
          "A sensitive-skin routine prevents flare-ups that cost weeks to heal.",
          "Combination skin needs zoned care — one rule does not fit all.",
        ],
      },
      {
        heading: "How DermaBuddy personalizes",
        points: [
          "Stores your skin type locally — no account needed.",
          "Tailors product recommendations and ingredients.",
          "Adapts advice based on pollution and weather data.",
          "Improves over time as the AI model evolves.",
        ],
      },
    ],
  },
  {
    id: "rootcause",
    emoji: "🔬",
    icon: <Microscope size={26} />,
    title: "Root Cause Analysis",
    blurb: "Diagnose what's actually causing breakouts — not just the symptoms.",
    image: CARD_IMG("rootcause"),
    intro:
      "Most skin issues have a deeper trigger — diet, sleep, stress, hormones, or environment. DermaBuddy's analysis helps surface those triggers.",
    detail: [
      {
        heading: "Common root causes",
        points: [
          "Hormonal imbalance — often shows as jawline acne and cystic spots.",
          "Diet — high glycemic foods and dairy linked to inflammatory acne.",
          "Sleep deprivation — increases cortisol, breaks down collagen.",
          "Pollution & UV — accelerate pigmentation and barrier damage.",
          "Stress — flares eczema, psoriasis, and rosacea.",
        ],
      },
      {
        heading: "The DermaBuddy approach",
        points: [
          "Capture an image of the affected area.",
          "AI maps visible patterns to likely root causes.",
          "Get lifestyle suggestions in addition to skincare advice.",
          "Track changes over weeks — improvement = right diagnosis.",
        ],
      },
    ],
  },
  {
    id: "habits",
    emoji: "🌱",
    icon: <Leaf size={26} />,
    title: "Healthy Habits & Awareness",
    blurb: "Diet, hydration, and routine — the foundation of glowing skin.",
    image: CARD_IMG("habits"),
    intro:
      "No serum can outperform consistent healthy habits. Skin reflects what you eat, drink, and how you live.",
    detail: [
      {
        heading: "Diet for clear skin",
        points: [
          "Eat antioxidant-rich foods: berries, spinach, nuts, dark chocolate.",
          "Include omega-3s: walnuts, flaxseed, fatty fish — calm inflammation.",
          "Limit refined sugar and dairy if you struggle with acne.",
          "Get vitamin C from citrus, kiwi, and bell peppers — boosts collagen.",
        ],
      },
      {
        heading: "Hydration",
        points: [
          "Aim for 2.5–3L of water daily.",
          "Add cucumber or mint for variety — improves skin elasticity.",
          "Replace one cup of coffee with green tea — high in polyphenols.",
        ],
      },
      {
        heading: "Daily skincare routine",
        points: [
          "Morning: cleanser → antioxidant serum → moisturizer → SPF 30+.",
          "Evening: makeup remover → cleanser → treatment serum → night cream.",
          "Weekly: gentle exfoliation 1–2 times, hydrating mask once.",
          "Sleep on a clean pillowcase, change every 3–4 days.",
        ],
      },
      {
        heading: "Lifestyle awareness",
        points: [
          "7–8 hours of sleep — your skin repairs at night.",
          "Manage stress with 10 minutes of breathwork or walks.",
          "Avoid touching your face throughout the day.",
          "Get a dermatologist check at least once a year.",
        ],
      },
    ],
  },
];

interface Doctor {
  id: string;
  name: string;
  spec: string;
  fee: number;
  experience: string;
  rating: number;
}

const DOCTORS: Doctor[] = [
  { id: "d1", name: "Dr. Divya", spec: "Dermatologist & Cosmetologist", fee: 500, experience: "8 yrs", rating: 4.8 },
  { id: "d2", name: "Dr. Dani", spec: "Dermatologist", fee: 450, experience: "6 yrs", rating: 4.7 },
  { id: "d3", name: "Dr. Ramesh Kumar", spec: "Senior Dermatologist", fee: 600, experience: "15 yrs", rating: 4.9 },
  { id: "d4", name: "Dr. Shilpa Reddy", spec: "Dermatologist & Trichologist", fee: 550, experience: "10 yrs", rating: 4.8 },
  { id: "d5", name: "Dr. Naveen B", spec: "Dermatologist", fee: 400, experience: "5 yrs", rating: 4.6 },
  { id: "d6", name: "Dr. Priya Sharma", spec: "Dermatologist & Skin Surgeon", fee: 700, experience: "12 yrs", rating: 4.9 },
];

const TOKEN_PRICE = 5;

// ----- Helpers -----
function initials(name: string) {
  return name
    .replace(/^Dr\.?\s*/i, "")
    .split(" ")
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

// ----- Main App -----
export default function App() {
  const [skinType, setSkinType] = useState<SkinType | null>(null);
  const [openCard, setOpenCard] = useState<PreventionCard | null>(null);
  const [bookedDoctorId, setBookedDoctorId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [alreadyBookedModal, setAlreadyBookedModal] = useState<Doctor | null>(
    null,
  );

  // Load from localStorage on mount
  useEffect(() => {
    const stored = localStorage.getItem("dermabuddy_skin_type");
    if (stored && ["Oily", "Dry", "Combination", "Sensitive"].includes(stored)) {
      setSkinType(stored as SkinType);
    }
    const booked = localStorage.getItem("dermabuddy_booked_doctor");
    if (booked) setBookedDoctorId(booked);
  }, []);

  // Persist booked doctor
  useEffect(() => {
    if (bookedDoctorId) {
      localStorage.setItem("dermabuddy_booked_doctor", bookedDoctorId);
    } else {
      localStorage.removeItem("dermabuddy_booked_doctor");
    }
  }, [bookedDoctorId]);

  // Lock body scroll when overlay open
  useEffect(() => {
    document.body.style.overflow = openCard ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [openCard]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);

  function handleSelectSkinType(t: SkinType) {
    setSkinType(t);
    localStorage.setItem("dermabuddy_skin_type", t);
    setToast(`Skin type saved: ${t}`);
  }

  function handleBookToken(doc: Doctor) {
    if (bookedDoctorId === doc.id) return;
    if (bookedDoctorId) {
      // A token already exists for another doctor — block and inform.
      const existing = DOCTORS.find((d) => d.id === bookedDoctorId) ?? null;
      setAlreadyBookedModal(existing);
      return;
    }
    // Simulated payment — no real gateway.
    setBookedDoctorId(doc.id);
    setToast(`Token booked successfully for ₹${TOKEN_PRICE} with ${doc.name}`);
  }

  function handleCancelBooking() {
    setBookedDoctorId(null);
    setAlreadyBookedModal(null);
    setToast("Existing token cancelled. You can now book a new one.");
  }

  return (
    <div className="db-app">
      <Nav />
      <Landing onStart={() => scrollToId("skintype")} />
      <SkinTypeSection selected={skinType} onSelect={handleSelectSkinType} />
      <PreventionSection cards={PREVENTION_CARDS} onOpen={(c) => setOpenCard(c)} />
      <SkinAnalysisSection skinType={skinType} />
      <DoctorSection
        doctors={DOCTORS}
        bookedDoctorId={bookedDoctorId}
        onBook={handleBookToken}
      />
      <Footer />

      {openCard && (
        <DetailOverlay card={openCard} onClose={() => setOpenCard(null)} />
      )}

      {alreadyBookedModal !== null && (
        <AlreadyBookedModal
          existing={alreadyBookedModal}
          onClose={() => setAlreadyBookedModal(null)}
          onCancelBooking={handleCancelBooking}
        />
      )}

      {toast && <div className="db-toast">{toast}</div>}
    </div>
  );
}

function AlreadyBookedModal({
  existing,
  onClose,
  onCancelBooking,
}: {
  existing: Doctor | null;
  onClose: () => void;
  onCancelBooking: () => void;
}) {
  return (
    <div className="db-detail-overlay" onClick={onClose}>
      <div
        className="db-detail-panel"
        style={{ maxWidth: 460, textAlign: "center" }}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button className="db-detail-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: "50%",
            background: "var(--db-primary-soft)",
            color: "var(--db-primary-dark)",
            display: "grid",
            placeItems: "center",
            margin: "8px auto 14px",
          }}
        >
          <Ticket size={26} />
        </div>
        <h2 style={{ fontSize: "1.3rem" }}>Token already booked</h2>
        <p>
          You already have an active token
          {existing ? (
            <>
              {" "}with <strong>{existing.name}</strong>
              <br />
              <span style={{ fontSize: "0.9rem" }}>{existing.spec}</span>
            </>
          ) : (
            ""
          )}
          .
        </p>
        <p style={{ fontSize: "0.9rem", marginTop: 6 }}>
          Only one token can be active at a time. Cancel the existing one to book
          another doctor.
        </p>
        <div
          style={{
            display: "flex",
            gap: 10,
            justifyContent: "center",
            marginTop: 20,
            flexWrap: "wrap",
          }}
        >
          <button className="db-btn" onClick={onClose}>
            Keep current token
          </button>
          <button className="db-btn db-btn-primary" onClick={onCancelBooking}>
            Cancel & book another
          </button>
        </div>
      </div>
    </div>
  );
}

// ----- Sections -----
function Nav() {
  return (
    <nav className="db-nav">
      <div className="db-logo">
        <span className="db-logo-mark">
          <Sparkles size={18} />
        </span>
        DermaBuddy
      </div>
      <div className="db-nav-links">
        <a onClick={() => scrollToId("skintype")} style={{ cursor: "pointer" }}>
          Skin Type
        </a>
        <a onClick={() => scrollToId("prevention")} style={{ cursor: "pointer" }}>
          Prevention
        </a>
        <a onClick={() => scrollToId("analysis")} style={{ cursor: "pointer" }}>
          Skin Analysis
        </a>
        <a onClick={() => scrollToId("doctors")} style={{ cursor: "pointer" }}>
          Doctors
        </a>
      </div>
    </nav>
  );
}

function Landing({ onStart }: { onStart: () => void }) {
  return (
    <section
      className="db-hero"
      style={{
        backgroundImage: `url(${import.meta.env.BASE_URL}cards/hero.png)`,
      }}
    >
      <div className="db-hero-overlay" />
      <div className="db-hero-content">
        <div className="db-hero-badge">
          <Sparkles size={14} /> Your everyday skin companion
        </div>
        <h1>DermaBuddy</h1>
        <p>Focus on prevention-first skin care.</p>
        <p>Pollution and environment-based skin insights, made simple.</p>
        <p>Early detection and healthy habits — every day.</p>
        <button className="db-hero-cta" onClick={onStart}>
          Get Started <ArrowRight size={18} />
        </button>
      </div>
    </section>
  );
}

function SkinTypeSection({
  selected,
  onSelect,
}: {
  selected: SkinType | null;
  onSelect: (t: SkinType) => void;
}) {
  return (
    <section className="db-section" id="skintype">
      <div className="db-section-header">
        <span className="db-section-eyebrow">Step 1</span>
        <h2 className="db-section-title">Select your skin type</h2>
        <p className="db-section-sub">
          We'll personalize your skincare suggestions and remember your choice on
          this device.
        </p>
      </div>

      <div className="db-skintype-grid">
        {SKIN_TYPES.map((t) => (
          <button
            key={t.name}
            className={`db-skintype-option ${selected === t.name ? "is-selected" : ""}`}
            onClick={() => onSelect(t.name)}
          >
            <div className="db-skintype-icon">{t.icon}</div>
            <div className="db-skintype-name">{t.name}</div>
            <div className="db-skintype-desc">{t.desc}</div>
          </button>
        ))}
      </div>

      {selected && (
        <div className="db-suggestion-box">
          <h4>
            <CheckCircle2 size={18} /> Suggestions for {selected} skin
          </h4>
          <ul>
            {SUGGESTIONS[selected].map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function PreventionSection({
  cards,
  onOpen,
}: {
  cards: PreventionCard[];
  onOpen: (c: PreventionCard) => void;
}) {
  return (
    <section className="db-section" id="prevention">
      <div className="db-section-header">
        <span className="db-section-eyebrow">Why DermaBuddy</span>
        <h2 className="db-section-title">Five pillars of healthier skin</h2>
        <p className="db-section-sub">
          Tap any card to explore detailed, dermatologist-informed guidance.
        </p>
      </div>

      <div className="db-cards-grid">
        {cards.map((c) => (
          <button
            key={c.id}
            className="db-card"
            onClick={() => onOpen(c)}
            style={{ backgroundImage: `url(${c.image})` }}
          >
            <div className="db-card-overlay" />
            <div className="db-card-body">
              <div className="db-card-icon">{c.icon}</div>
              <h3>
                <span style={{ marginRight: 6 }}>{c.emoji}</span>
                {c.title}
              </h3>
              <p>{c.blurb}</p>
              <span className="db-card-link">
                Learn more <ArrowRight size={14} />
              </span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function DetailOverlay({
  card,
  onClose,
}: {
  card: PreventionCard;
  onClose: () => void;
}) {
  return (
    <div className="db-detail-overlay" onClick={onClose}>
      <div
        className="db-detail-panel"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button className="db-detail-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
        <h2>
          <span style={{ marginRight: 8 }}>{card.emoji}</span>
          {card.title}
        </h2>
        <p>{card.intro}</p>
        {card.detail.map((sec, i) => (
          <div key={i}>
            <h4>{sec.heading}</h4>
            <ul>
              {sec.points.map((p, j) => (
                <li key={j}>{p}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function SkinAnalysisSection({ skinType }: { skinType: SkinType | null }) {
  const [imageData, setImageData] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<SkinPrediction | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const previewImgRef = useRef<HTMLImageElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Warm up the model on mount so the first prediction is fast.
  useEffect(() => {
    warmUpModel();
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function stopCamera() {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOn(false);
  }

  async function startCamera() {
    setStatus(null);
    setPrediction(null);
    setImageData(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
      });
      streamRef.current = stream;
      setCameraOn(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 50);
    } catch (err) {
      setStatus(
        "Could not access the camera. Please check browser permissions or try uploading an image.",
      );
    }
  }

  async function captureFromCamera() {
    const video = videoRef.current;
    if (!video) return;
    // Run prediction directly on the live video frame, then keep a still
    // for display.
    setIsAnalyzing(true);
    setStatus("Analyzing your skin…");
    setPrediction(null);

    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (ctx) ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.9);
    setImageData(dataUrl);
    stopCamera();

    try {
      const result = await predictSkinCondition(canvas, skinType);
      setPrediction(result);
      setStatus(null);
    } catch (err) {
      console.error(err);
      setStatus(
        "Could not run the model. Please check your internet connection and try again.",
      );
    } finally {
      setIsAnalyzing(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = reader.result as string;
      setImageData(dataUrl);
      setStatus("Analyzing your skin…");
      setPrediction(null);
      setIsAnalyzing(true);

      // Decode the image first so it has dimensions before passing to the model.
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = async () => {
        try {
          const result = await predictSkinCondition(img, skinType);
          setPrediction(result);
          setStatus(null);
        } catch (err) {
          console.error(err);
          setStatus(
            "Could not run the model. Please check your internet connection and try again.",
          );
        } finally {
          setIsAnalyzing(false);
        }
      };
      img.onerror = () => {
        setStatus("Could not read the selected image.");
        setIsAnalyzing(false);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function reset() {
    setImageData(null);
    setPrediction(null);
    setStatus(null);
    stopCamera();
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  // Keep a hidden ref to the preview image so future re-runs could reuse it.
  void previewImgRef;

  return (
    <section className="db-section" id="analysis">
      <div className="db-section-header">
        <span className="db-section-eyebrow">AI powered</span>
        <h2 className="db-section-title">Check your skin</h2>
        <p className="db-section-sub">
          Upload a photo or use your camera. Our on-device AI model scans for
          early signs and gives you guidance tailored to your skin type.
        </p>
      </div>

      <div className="db-analysis-card">
        {!cameraOn && !imageData && (
          <>
            <p style={{ color: "var(--db-text-muted)", margin: "0 0 6px 0" }}>
              Take a clear, well-lit close-up of the affected area.
            </p>
            <div className="db-analysis-actions">
              <button
                className="db-btn db-btn-primary"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload size={16} /> Upload Image
              </button>
              <button className="db-btn" onClick={startCamera}>
                <Camera size={16} /> Use Camera
              </button>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFileChange}
            />
          </>
        )}

        {cameraOn && (
          <>
            <div className="db-image-preview">
              <video ref={videoRef} muted playsInline />
            </div>
            <div className="db-analysis-actions">
              <button className="db-btn db-btn-primary" onClick={captureFromCamera}>
                <Camera size={16} /> Capture & Analyze
              </button>
              <button className="db-btn" onClick={stopCamera}>
                Cancel
              </button>
            </div>
          </>
        )}

        {imageData && !cameraOn && (
          <>
            <div className="db-image-preview">
              <img src={imageData} alt="Skin sample" />
            </div>
            {status && <div className="db-status">{status}</div>}
            <div className="db-analysis-actions" style={{ marginTop: 18 }}>
              <button className="db-btn" onClick={reset} disabled={isAnalyzing}>
                Try another photo
              </button>
            </div>
          </>
        )}
      </div>

      <ResultCard prediction={prediction} hasInput={!!imageData} />
    </section>
  );
}

function ResultCard({
  prediction,
  hasInput,
}: {
  prediction: SkinPrediction | null;
  hasInput: boolean;
}) {
  const riskClass = useMemo(() => {
    if (!prediction) return "db-risk-pending";
    switch (prediction.riskLevel) {
      case "Low":
        return "db-risk-low";
      case "Medium":
        return "db-risk-medium";
      case "High":
        return "db-risk-high";
      default:
        return "db-risk-pending";
    }
  }, [prediction]);

  return (
    <div className="db-result-card">
      <div className="db-result-row">
        <span className="db-result-label">Condition</span>
        <span className="db-result-value">
          {prediction?.condition ?? (hasInput ? "—" : "Awaiting analysis")}
        </span>
      </div>
      <div className="db-result-row">
        <span className="db-result-label">Confidence</span>
        <span className="db-result-value">
          {prediction
            ? `${(prediction.confidence * 100).toFixed(1)}%`
            : "—"}
        </span>
      </div>
      <div className="db-result-row">
        <span className="db-result-label">Risk Level</span>
        <span className={`db-risk-pill ${riskClass}`}>
          {prediction?.riskLevel ?? "Pending"}
        </span>
      </div>
      <div className="db-result-row">
        <span className="db-result-label">Advice</span>
        <span className="db-result-value" style={{ textAlign: "right", maxWidth: "60%" }}>
          {prediction?.advice ??
            (hasInput
              ? "Running on-device analysis…"
              : "Run an analysis to get personalized guidance.")}
        </span>
      </div>

      {prediction && prediction.allScores.length > 1 && (
        <div style={{ marginTop: 18 }}>
          <div
            style={{
              fontSize: "0.78rem",
              fontWeight: 600,
              letterSpacing: "0.08em",
              color: "var(--db-text-muted)",
              textTransform: "uppercase",
              marginBottom: 10,
            }}
          >
            All class scores
          </div>
          {prediction.allScores.map((s) => (
            <div
              key={s.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 8,
              }}
            >
              <span
                style={{
                  flex: "0 0 130px",
                  fontSize: "0.85rem",
                  color: "var(--db-text)",
                }}
              >
                {s.label}
              </span>
              <div
                style={{
                  flex: 1,
                  height: 8,
                  background: "var(--db-bg-soft)",
                  borderRadius: 999,
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${(s.score * 100).toFixed(1)}%`,
                    height: "100%",
                    background:
                      "linear-gradient(90deg, var(--db-primary), var(--db-accent))",
                  }}
                />
              </div>
              <span
                style={{
                  flex: "0 0 50px",
                  textAlign: "right",
                  fontSize: "0.82rem",
                  color: "var(--db-text-muted)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {(s.score * 100).toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DoctorSection({
  doctors,
  bookedDoctorId,
  onBook,
}: {
  doctors: Doctor[];
  bookedDoctorId: string | null;
  onBook: (d: Doctor) => void;
}) {
  return (
    <section className="db-section" id="doctors">
      <div className="db-section-header">
        <span className="db-section-eyebrow">Consult</span>
        <h2 className="db-section-title">Consult Dermatologist</h2>
        <p className="db-section-sub">
          Book a queue token for just <strong>₹{TOKEN_PRICE}</strong>. Consultation
          fees are paid directly to the doctor at the clinic.
        </p>
      </div>

      <div className="db-doctor-grid">
        {doctors.map((d) => {
          const isBooked = bookedDoctorId === d.id;
          return (
            <div key={d.id} className="db-doctor-card">
              <div className="db-doctor-head">
                <div className="db-doctor-avatar">{initials(d.name)}</div>
                <div>
                  <p className="db-doctor-name">{d.name}</p>
                  <span className="db-doctor-spec">
                    <Stethoscope
                      size={12}
                      style={{ display: "inline", marginRight: 4 }}
                    />
                    {d.spec}
                  </span>
                </div>
              </div>

              <div className="db-doctor-meta">
                <span>
                  Consultation <strong>₹{d.fee}</strong>
                </span>
                <span>
                  Exp <strong>{d.experience}</strong>
                </span>
                <span>
                  ★ <strong>{d.rating}</strong>
                </span>
              </div>

              <button
                className={`db-token-btn ${isBooked ? "is-booked" : ""}`}
                onClick={() => onBook(d)}
              >
                {isBooked ? (
                  <>
                    <CheckCircle2 size={16} /> Token Booked
                  </>
                ) : (
                  <>
                    <Ticket size={16} /> Book Token · ₹{TOKEN_PRICE}
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="db-footer">
      DermaBuddy · Prevention-first skin care · Built for early awareness, not
      medical diagnosis.
    </footer>
  );
}
