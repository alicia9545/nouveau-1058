import React, { useEffect, useMemo, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Calendar,
  CheckCircle2,
  Download,
  Film,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Menu,
  Phone,
  QrCode,
  Search,
  ShieldCheck,
  Sparkles,
  Tv,
  Wifi,
  X,
  Zap,
} from "lucide-react";
import {
  CONCIERGE_PHONE,
  HOTEL_ADDRESS,
  INITIAL_BOOKINGS,
  INITIAL_ROOMS,
  SUITES,
  TIKTOK_HANDLE,
  TIKTOK_URL,
} from "./data/hotelData";

const STORAGE_ROOMS_KEY = "nouveau_1058_rooms_v1";
const STORAGE_BOOKINGS_KEY = "nouveau_1058_bookings_v1";
const STORAGE_AUTH_KEY = "nouveau_1058_admin_auth_v1";

const ADMIN_EMAIL = "admin@1058nouveau.com";
const ADMIN_PASSCODE = "Nouveau1058!";
const N8N_WEBHOOK_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || "";

function formatNaira(amount) {
  return `₦${Number(amount || 0).toLocaleString("en-NG")}`;
}

function calcNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1;
  const start = new Date(`${checkIn}T00:00:00`);
  const end = new Date(`${checkOut}T00:00:00`);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 1;
}

function datesOverlap(startA, endA, startB, endB) {
  return startA < endB && endA > startB;
}

function generateReference() {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `NV-1058-${num}`;
}

function todayIso(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().split("T")[0];
}

export default function App() {
  const [route, setRoute] = useState(() => window.location.hash || "#/");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [rooms, setRooms] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ROOMS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_ROOMS;
    } catch {
      return INITIAL_ROOMS;
    }
  });

  const [bookings, setBookings] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_BOOKINGS_KEY);
      return saved ? JSON.parse(saved) : INITIAL_BOOKINGS;
    } catch {
      return INITIAL_BOOKINGS;
    }
  });

  const [activeBookingRef, setActiveBookingRef] = useState(
    () => bookings[0]?.reference || ""
  );
  const [tourSuite, setTourSuite] = useState(null);
  const [tourChapterIdx, setTourChapterIdx] = useState(0);

  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    try {
      return sessionStorage.getItem(STORAGE_AUTH_KEY) === "true";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_ROOMS_KEY, JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem(STORAGE_BOOKINGS_KEY, JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    const onHashChange = () => setRoute(window.location.hash || "#/");
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  function navigateTo(nextHash) {
    window.location.hash = nextHash;
    setRoute(nextHash);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openTour(suite) {
    setTourSuite(suite);
    setTourChapterIdx(0);
  }

  function getAvailableRoomsForSuite(suiteId, checkIn, checkOut) {
    const suiteRooms = rooms.filter(
      (r) => r.suiteId === suiteId && r.status === "available"
    );
    return suiteRooms.filter((room) => {
      const hasConflict = bookings.some(
        (b) =>
          b.roomNumber === room.roomNumber &&
          b.status !== "Cancelled" &&
          datesOverlap(checkIn, checkOut, b.checkIn, b.checkOut)
      );
      return !hasConflict;
    });
  }

  async function handleCreateBooking(formData) {
    const suite = SUITES.find((s) => s.id === formData.suiteId) || SUITES[0];
    const availableUnits = getAvailableRoomsForSuite(
      suite.id,
      formData.checkIn,
      formData.checkOut
    );

    if (availableUnits.length === 0) {
      return {
        ok: false,
        error: `No rooms available in ${suite.name} for ${formData.checkIn} to ${formData.checkOut}.`,
      };
    }

    const assignedRoom = availableUnits[0];
    const nights = calcNights(formData.checkIn, formData.checkOut);
    const totalAmount = nights * suite.nightlyRate;
    const reference = generateReference();

    const newBooking = {
      reference,
      guestName: formData.guestName.trim(),
      guestEmail: formData.guestEmail.trim(),
      guestPhone: formData.guestPhone.trim(),
      suiteId: suite.id,
      suiteName: suite.name,
      roomNumber: assignedRoom.roomNumber,
      checkIn: formData.checkIn,
      checkOut: formData.checkOut,
      nights,
      guests: Number(formData.guests) || 1,
      nightlyRate: suite.nightlyRate,
      totalAmount,
      paymentMethod: formData.paymentMethod,
      status: "Confirmed",
      emailStatus: N8N_WEBHOOK_URL ? "Sending..." : "Queued (Configure Webhook)",
      createdAt: new Date().toLocaleString("en-GB", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };

    setBookings((prev) => [newBooking, ...prev]);
    setActiveBookingRef(reference);

    if (N8N_WEBHOOK_URL) {
      try {
        const res = await fetch(N8N_WEBHOOK_URL, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(newBooking),
        });
        const nextEmailStatus = res.ok ? "Sent" : "Failed (Check n8n)";
        setBookings((prev) =>
          prev.map((item) =>
            item.reference === reference
              ? { ...item, emailStatus: nextEmailStatus }
              : item
          )
        );
      } catch {
        setBookings((prev) =>
          prev.map((item) =>
            item.reference === reference
              ? { ...item, emailStatus: "Network Error" }
              : item
          )
        );
      }
    }

    navigateTo("#/pass");
    return { ok: true, booking: newBooking };
  }

  function handleRoomStatusChange(roomNumber, nextStatus) {
    setRooms((prev) =>
      prev.map((r) =>
        r.roomNumber === roomNumber ? { ...r, status: nextStatus } : r
      )
    );
  }

  function handleBookingStatusChange(reference, nextStatus) {
    setBookings((prev) =>
      prev.map((b) =>
        b.reference === reference ? { ...b, status: nextStatus } : b
      )
    );
  }

  function handleAdminLogin(email, passcode) {
    if (
      email.trim().toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
      passcode === ADMIN_PASSCODE
    ) {
      sessionStorage.setItem(STORAGE_AUTH_KEY, "true");
      setIsAdminLoggedIn(true);
      return true;
    }
    return false;
  }

  function handleAdminLogout() {
    sessionStorage.removeItem(STORAGE_AUTH_KEY);
    setIsAdminLoggedIn(false);
    navigateTo("#/");
  }

  const activeBooking = useMemo(
    () =>
      bookings.find((b) => b.reference === activeBookingRef) || bookings[0] || null,
    [bookings, activeBookingRef]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1A1714]">
      {/* Top Utility Bar */}
      <div className="no-print bg-[#151210] text-[#E6DEC8] text-xs border-b border-[#2C2620]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-9 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 truncate">
            <MapPin className="w-3.5 h-3.5 text-[#C6A86B] shrink-0" />
            <span className="truncate">{HOTEL_ADDRESS}</span>
          </div>
          <div className="flex items-center gap-4 shrink-0">
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#C6A86B] transition-colors"
            >
              TikTok {TIKTOK_HANDLE}
            </a>
            <a
              href={`tel:${CONCIERGE_PHONE}`}
              className="hidden sm:inline-flex items-center gap-1 hover:text-[#C6A86B] transition-colors"
            >
              <Phone className="w-3 h-3 text-[#C6A86B]" />
              <span>{CONCIERGE_PHONE}</span>
            </a>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="no-print sticky top-0 z-40 bg-[#FBF9F5]/95 backdrop-blur border-b border-[#E2DCD2]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTo("#/")}
            className="text-left cursor-pointer group"
          >
            <div className="font-serif-luxury text-lg sm:text-2xl tracking-tight font-semibold text-[#1A1714]">
              1058 by Nouveau
            </div>
            <div className="text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#7A6A4F]">
              Apartments • Jahi, Abuja
            </div>
          </button>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            <button
              type="button"
              onClick={() => navigateTo("#/")}
              className="hover:text-[#9A7B3E] transition-colors cursor-pointer"
            >
              Suites
            </button>
            <button
              type="button"
              onClick={() => navigateTo("#/checkout")}
              className="hover:text-[#9A7B3E] transition-colors cursor-pointer"
            >
              Book Stay
            </button>
            <button
              type="button"
              onClick={() => navigateTo("#/pass")}
              className="hover:text-[#9A7B3E] transition-colors cursor-pointer"
            >
              QR Pass
            </button>
            <button
              type="button"
              onClick={() => navigateTo("#/admin")}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#1A1714] text-xs uppercase tracking-wider hover:bg-[#1A1714] hover:text-[#FBF9F5] transition-colors cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Admin Portal</span>
            </button>
          </nav>

          <button
            type="button"
            aria-label="Toggle Menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 border border-[#D8D0C3] text-[#1A1714] cursor-pointer"
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#FBF9F5] border-b border-[#E2DCD2] px-4 py-4 space-y-2.5 text-sm">
            <button
              type="button"
              onClick={() => navigateTo("#/")}
              className="block w-full text-left py-2 border-b border-[#EFEAE1]"
            >
              Suites & Residences
            </button>
            <button
              type="button"
              onClick={() => navigateTo("#/checkout")}
              className="block w-full text-left py-2 border-b border-[#EFEAE1]"
            >
              Book a Suite
            </button>
            <button
              type="button"
              onClick={() => navigateTo("#/pass")}
              className="block w-full text-left py-2 border-b border-[#EFEAE1]"
            >
              QR Boarding Pass & Slip
            </button>
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noreferrer"
              className="block py-2 border-b border-[#EFEAE1] text-[#7A6A4F]"
            >
              TikTok {TIKTOK_HANDLE}
            </a>
            <button
              type="button"
              onClick={() => navigateTo("#/admin")}
              className="w-full mt-2 py-2.5 px-4 bg-[#1A1714] text-[#FBF9F5] text-xs uppercase tracking-widest flex items-center justify-center gap-2"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Staff & Admin Portal</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Route Content */}
      <main className="flex-1">
        {route === "#/checkout" && (
          <BookingCheckoutView
            getAvailableRoomsForSuite={getAvailableRoomsForSuite}
            onCreateBooking={handleCreateBooking}
            onBack={() => navigateTo("#/")}
          />
        )}

        {route === "#/pass" && (
          <DigitalPassView
            booking={activeBooking}
            bookings={bookings}
            onSelectBooking={setActiveBookingRef}
            onBookAnother={() => navigateTo("#/checkout")}
          />
        )}

        {route === "#/admin" && (
          <AdminPortalView
            isLoggedIn={isAdminLoggedIn}
            onLogin={handleAdminLogin}
            onLogout={handleAdminLogout}
            rooms={rooms}
            bookings={bookings}
            onRoomStatusChange={handleRoomStatusChange}
            onBookingStatusChange={handleBookingStatusChange}
            onInspectPass={(refCode) => {
              setActiveBookingRef(refCode);
              navigateTo("#/pass");
            }}
          />
        )}

        {route !== "#/checkout" &&
          route !== "#/pass" &&
          route !== "#/admin" && (
            <HomeShowcaseView
              onOpenTour={openTour}
              onBookSuite={() => navigateTo("#/checkout")}
            />
          )}
      </main>

      {/* Suite Video Tour Modal */}
      {tourSuite && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-[#151210] text-[#FBF9F5] border border-[#362E25] max-w-3xl w-full overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#2B251E]">
              <div>
                <p className="text-[11px] uppercase tracking-[0.2em] text-[#C6A86B]">
                  Apartment Reel Preview
                </p>
                <h3 className="font-serif-luxury text-xl">{tourSuite.name}</h3>
              </div>
              <button
                type="button"
                onClick={() => setTourSuite(null)}
                className="p-1.5 text-[#D8D0C3] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative h-64 sm:h-96 overflow-hidden bg-black">
              <img
                key={`${tourSuite.id}-${tourChapterIdx}`}
                src={tourSuite.reelChapters[tourChapterIdx].image}
                alt={tourSuite.reelChapters[tourChapterIdx].title}
                className="w-full h-full object-cover animate-ken-burns"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
              <div className="absolute bottom-4 left-5 right-5 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                <div>
                  <span className="text-xs uppercase tracking-widest text-[#C6A86B]">
                    {tourSuite.reelChapters[tourChapterIdx].title}
                  </span>
                  <p className="text-sm text-[#EFEAE1] mt-1">
                    {tourSuite.reelChapters[tourChapterIdx].caption}
                  </p>
                </div>
                <span className="text-base font-semibold text-[#C6A86B] shrink-0">
                  {formatNaira(tourSuite.nightlyRate)} / night
                </span>
              </div>
            </div>

            <div className="p-5 flex flex-wrap items-center justify-between gap-3 bg-[#1A1613]">
              <div className="flex flex-wrap gap-2">
                {tourSuite.reelChapters.map((ch, idx) => (
                  <button
                    key={ch.title}
                    type="button"
                    onClick={() => setTourChapterIdx(idx)}
                    className={`px-3 py-1.5 text-xs border cursor-pointer ${
                      idx === tourChapterIdx
                        ? "bg-[#C6A86B] text-[#151210] border-[#C6A86B] font-semibold"
                        : "border-[#3B332A] text-[#D8D0C3] hover:border-[#C6A86B]"
                    }`}
                  >
                    {ch.title}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => {
                  setTourSuite(null);
                  navigateTo("#/checkout");
                }}
                className="px-5 py-2.5 bg-[#C6A86B] text-[#151210] text-xs font-semibold uppercase tracking-widest hover:bg-[#d6ba7e] cursor-pointer"
              >
                Reserve This Suite
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="no-print bg-[#151210] text-[#D8D0C3] border-t border-[#2C2620]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div>
            <h4 className="font-serif-luxury text-xl text-white mb-2">
              1058 by Nouveau
            </h4>
            <p className="text-xs leading-relaxed text-[#B5AB9B]">
              Serviced apartments and luxury hotel suites in Jahi, Abuja.
              Complimentary breakfast, 24/7 power & WiFi, and PS5 entertainment
              in select residences.
            </p>
          </div>

          <div>
            <h5 className="text-xs uppercase tracking-[0.2em] text-[#C6A86B] mb-3">
              Reservations & Desk
            </h5>
            <p className="text-xs mb-1.5">{HOTEL_ADDRESS}</p>
            <a
              href={`tel:${CONCIERGE_PHONE}`}
              className="block text-xs hover:text-white mb-1.5"
            >
              Desk / WhatsApp: {CONCIERGE_PHONE}
            </a>
            <a
              href={TIKTOK_URL}
              target="_blank"
              rel="noreferrer"
              className="block text-xs hover:text-white"
            >
              TikTok: {TIKTOK_HANDLE}
            </a>
          </div>

          <div>
            <h5 className="text-xs uppercase tracking-[0.2em] text-[#C6A86B] mb-3">
              Guest Access
            </h5>
            <ul className="space-y-2 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo("#/checkout")}
                  className="hover:text-white cursor-pointer"
                >
                  Book a Room or Apartment
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigateTo("#/pass")}
                  className="hover:text-white cursor-pointer"
                >
                  View QR Pass & Slip
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h5 className="text-xs uppercase tracking-[0.2em] text-[#C6A86B] mb-3">
              Operations
            </h5>
            <button
              type="button"
              onClick={() => navigateTo("#/admin")}
              className="text-xs underline underline-offset-4 hover:text-white cursor-pointer"
            >
              Staff & Admin Login (#/admin)
            </button>
          </div>
        </div>
        <div className="border-t border-[#26211B] py-4 text-center text-xs text-[#8F8577]">
          © {new Date().getFullYear()} 1058 by Nouveau Apartments, Jahi, Abuja.
        </div>
      </footer>
    </div>
  );
}

function HomeShowcaseView({ onOpenTour, onBookSuite }) {
  const [heroIdx, setHeroIdx] = useState(0);

  const reelSlides = useMemo(
    () =>
      SUITES.map((s) => ({
        id: s.id,
        label: s.name,
        rate: `${formatNaira(s.nightlyRate)} / night`,
        image: s.reelChapters[0].image,
      })),
    []
  );

  useEffect(() => {
    const timer = setInterval(() => {
      setHeroIdx((prev) => (prev + 1) % reelSlides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [reelSlides.length]);

  const currentSlide = reelSlides[heroIdx];

  return (
    <div>
      {/* Full-Viewport Motion Hero */}
      <section className="relative min-h-[78vh] sm:min-h-[86vh] flex items-center justify-center overflow-hidden bg-[#120F0D] text-white">
        {reelSlides.map((slide, index) => (
          <img
            key={slide.id}
            src={slide.image}
            alt={slide.label}
            className={`absolute inset-0 w-full h-full object-cover animate-ken-burns transition-opacity duration-1000 ${
              index === heroIdx ? "opacity-55" : "opacity-0"
            }`}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/75" />

        <div className="relative z-10 max-w-3xl mx-auto px-4 sm:px-6 text-center py-12">
          <p className="text-[11px] sm:text-xs uppercase tracking-[0.28em] text-[#E6DEC8] mb-3">
            Jahi District, Abuja • {TIKTOK_HANDLE}
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-5xl md:text-6xl font-normal leading-tight">
            1058 by Nouveau Apartments
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-[#EFEAE1] max-w-xl mx-auto font-light">
            Refined rooms, studio apartments, PS5 gaming suites, and
            three-bedroom residences with complimentary breakfast and 24/7 power.
          </p>

          <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href="#suites-catalog"
              className="w-full sm:w-auto px-7 py-3.5 bg-[#C6A86B] text-[#151210] text-xs font-semibold uppercase tracking-[0.2em] hover:bg-[#d7ba7d] transition-colors"
            >
              Explore Suites
            </a>
            <button
              type="button"
              onClick={onBookSuite}
              className="w-full sm:w-auto px-7 py-3.5 border border-white/75 text-white text-xs font-semibold uppercase tracking-[0.2em] hover:bg-white hover:text-[#151210] transition-colors cursor-pointer"
            >
              Book Now
            </button>
          </div>

          {/* Reel Chapter Selector */}
          <div className="mt-9 grid grid-cols-2 sm:grid-cols-4 gap-2 text-left">
            {reelSlides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => setHeroIdx(index)}
                className={`p-2.5 border text-xs transition-colors cursor-pointer ${
                  index === heroIdx
                    ? "bg-black/75 border-[#C6A86B] text-white"
                    : "bg-black/35 border-white/20 text-[#D8D0C3] hover:border-white/50"
                }`}
              >
                <div className="font-medium truncate">{slide.label}</div>
                <div className="text-[11px] text-[#C6A86B] mt-0.5">
                  {slide.rate}
                </div>
              </button>
            ))}
          </div>
          <p className="mt-2.5 text-[11px] text-[#CFC6B8]">
            Now showing: <span className="text-white">{currentSlide.label}</span>
          </p>
        </div>
      </section>

      {/* Four Core Standards */}
      <section className="border-b border-[#E2DCD2] bg-[#F5F1EA]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-6 text-xs sm:text-sm">
          <div className="flex items-start gap-3">
            <Sparkles className="w-4 h-4 text-[#9A7B3E] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Complimentary Breakfast</div>
              <div className="text-[#695F53] text-xs">
                Included with every room & apartment
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Zap className="w-4 h-4 text-[#9A7B3E] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">24/7 Power Supply</div>
              <div className="text-[#695F53] text-xs">
                Uninterrupted grid, inverter & generator
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Wifi className="w-4 h-4 text-[#9A7B3E] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">High-Speed WiFi</div>
              <div className="text-[#695F53] text-xs">
                Reliable connectivity across all floors
              </div>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Tv className="w-4 h-4 text-[#9A7B3E] shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">PS5 & 3-Bedroom Options</div>
              <div className="text-[#695F53] text-xs">
                Gaming suites & spacious residences
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Suites & Residences Catalog */}
      <section
        id="suites-catalog"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20"
      >
        <div className="max-w-2xl mb-12">
          <p className="text-xs uppercase tracking-[0.22em] text-[#9A7B3E] mb-2">
            Accommodations in Jahi
          </p>
          <h2 className="font-serif-luxury text-3xl sm:text-4xl">
            Rooms, Studios & Residences
          </h2>
          <p className="mt-2 text-sm sm:text-base text-[#5C5348]">
            Preview apartment video reels and check live room availability for
            your dates during booking.
          </p>
        </div>

        <div className="space-y-12">
          {SUITES.map((suite, idx) => (
            <article
              key={suite.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center pb-12 border-b border-[#E2DCD2] last:border-b-0"
            >
              <div
                className={`lg:col-span-6 overflow-hidden bg-[#EAE4D9] ${
                  idx % 2 === 1 ? "lg:order-2" : ""
                }`}
              >
                <img
                  src={suite.reelChapters[0].image}
                  alt={suite.name}
                  className="w-full h-64 sm:h-80 object-cover hover:scale-105 transition-transform duration-700"
                />
              </div>

              <div className="lg:col-span-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs uppercase tracking-widest text-[#7A6A4F]">
                  <span>
                    {suite.category} • {suite.sizeSqm} m² • Up to {suite.maxGuests}{" "}
                    Guests
                  </span>
                  <span className="text-sm font-semibold normal-case tracking-normal text-[#1A1714]">
                    {formatNaira(suite.nightlyRate)} / night
                  </span>
                </div>

                <h3 className="font-serif-luxury text-2xl sm:text-3xl">
                  {suite.name}
                </h3>

                <p className="text-sm sm:text-base text-[#5C5348] leading-relaxed">
                  {suite.summary}
                </p>

                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs sm:text-sm text-[#3A342C] pt-1">
                  {suite.highlights.map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#9A7B3E] shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>

                <div className="pt-3 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenTour(suite)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#1A1714] text-xs uppercase tracking-widest hover:bg-[#1A1714] hover:text-white transition-colors cursor-pointer"
                  >
                    <Film className="w-4 h-4" />
                    <span>Watch Video Reel</span>
                  </button>
                  <button
                    type="button"
                    onClick={onBookSuite}
                    className="px-6 py-2.5 bg-[#1A1714] text-[#FBF9F5] text-xs font-semibold uppercase tracking-widest hover:bg-[#332C25] transition-colors cursor-pointer"
                  >
                    Book This Suite
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

function BookingCheckoutView({
  getAvailableRoomsForSuite,
  onCreateBooking,
  onBack,
}) {
  const [suiteId, setSuiteId] = useState(SUITES[0].id);
  const [checkIn, setCheckIn] = useState(() => todayIso(1));
  const [checkOut, setCheckOut] = useState(() => todayIso(3));
  const [guests, setGuests] = useState(2);
  const [guestName, setGuestName] = useState("");
  const [guestEmail, setGuestEmail] = useState("");
  const [guestPhone, setGuestPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState(
    "Card / Bank Transfer (Online)"
  );
  const [errorMsg, setErrorMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const selectedSuite = useMemo(
    () => SUITES.find((s) => s.id === suiteId) || SUITES[0],
    [suiteId]
  );

  const availableUnits = useMemo(
    () => getAvailableRoomsForSuite(selectedSuite.id, checkIn, checkOut),
    [getAvailableRoomsForSuite, selectedSuite.id, checkIn, checkOut]
  );

  const nights = calcNights(checkIn, checkOut);
  const totalAmount = nights * selectedSuite.nightlyRate;

  async function handleSubmit(e) {
    e.preventDefault();
    setErrorMsg("");

    if (!guestName.trim() || !guestEmail.trim()) {
      setErrorMsg("Please enter your full name and email address.");
      return;
    }

    if (availableUnits.length === 0) {
      setErrorMsg(
        "No rooms are available for this suite on your selected dates."
      );
      return;
    }

    setSubmitting(true);
    const result = await onCreateBooking({
      suiteId: selectedSuite.id,
      checkIn,
      checkOut,
      guests,
      guestName,
      guestEmail,
      guestPhone,
      paymentMethod,
    });
    setSubmitting(false);

    if (!result.ok) {
      setErrorMsg(result.error);
    }
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBack}
        className="text-xs uppercase tracking-widest text-[#7A6A4F] hover:text-[#1A1714] mb-6 inline-block cursor-pointer"
      >
        ← Back to Suites
      </button>

      <h1 className="font-serif-luxury text-3xl sm:text-4xl mb-2">
        Reserve Your Stay
      </h1>
      <p className="text-sm text-[#5C5348] mb-8">
        Live room availability is verified for your chosen dates before payment.
      </p>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2DCD2] p-6 sm:p-8 space-y-6"
      >
        {/* Suite & Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Suite or Apartment
            </label>
            <select
              value={suiteId}
              onChange={(e) => setSuiteId(e.target.value)}
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm bg-[#FBF9F5]"
            >
              {SUITES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {formatNaira(s.nightlyRate)}/night
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Check-In
            </label>
            <input
              type="date"
              value={checkIn}
              min={todayIso(0)}
              onChange={(e) => setCheckIn(e.target.value)}
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm bg-[#FBF9F5]"
              required
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Check-Out
            </label>
            <input
              type="date"
              value={checkOut}
              min={checkIn}
              onChange={(e) => setCheckOut(e.target.value)}
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm bg-[#FBF9F5]"
              required
            />
          </div>
        </div>

        {/* Live Availability Banner Inside Form */}
        <div
          className={`p-4 border text-xs sm:text-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            availableUnits.length > 0
              ? "bg-[#F4F7F2] border-[#B7C9AD] text-[#283B1E]"
              : "bg-[#FDF3F2] border-[#E5B8B3] text-[#7A231D]"
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            <Calendar className="w-4 h-4 shrink-0" />
            <span>
              {availableUnits.length > 0
                ? `Available for ${checkIn} to ${checkOut}: ${availableUnits.length} unit(s) open (Next room: #${availableUnits[0].roomNumber})`
                : `Sold out for ${checkIn} to ${checkOut} in ${selectedSuite.name}. Try another date or suite.`}
            </span>
          </div>
          <span className="font-semibold">
            {nights} {nights === 1 ? "Night" : "Nights"} •{" "}
            {formatNaira(totalAmount)}
          </span>
        </div>

        {/* Guest Details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="Amina Bello"
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Email for Confirmation & Receipt
            </label>
            <input
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="amina@example.com"
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm"
              required
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Phone / WhatsApp
            </label>
            <input
              type="tel"
              value={guestPhone}
              onChange={(e) => setGuestPhone(e.target.value)}
              placeholder="+2348000000000"
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Guests (Max {selectedSuite.maxGuests})
            </label>
            <input
              type="number"
              min={1}
              max={selectedSuite.maxGuests}
              value={guests}
              onChange={(e) => setGuests(e.target.value)}
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1.5">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm bg-[#FBF9F5]"
            >
              <option>Card / Bank Transfer (Online)</option>
              <option>Paystack / Checkout Reference</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <p className="text-sm text-[#9B2219] bg-[#FDF3F2] border border-[#E5B8B3] px-4 py-2.5">
            {errorMsg}
          </p>
        )}

        <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[#EFEAE1]">
          <div className="text-xs text-[#695F53]">
            Includes complimentary breakfast, 24/7 power & WiFi, and instant QR
            pass.
          </div>
          <button
            type="submit"
            disabled={submitting || availableUnits.length === 0}
            className="px-7 py-3.5 bg-[#1A1714] text-[#FBF9F5] text-xs font-semibold uppercase tracking-widest hover:bg-[#332C25] disabled:opacity-40 cursor-pointer"
          >
            {submitting
              ? "Confirming..."
              : `Pay ${formatNaira(totalAmount)} & Generate QR`}
          </button>
        </div>
      </form>
    </section>
  );
}

function DigitalPassView({
  booking,
  bookings,
  onSelectBooking,
  onBookAnother,
}) {
  const slipCardRef = useRef(null);

  if (!booking) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-serif-luxury text-3xl mb-3">No Booking Pass Yet</h1>
        <p className="text-sm text-[#5C5348] mb-6">
          Complete a reservation to receive your booking reference, room number,
          and QR arrival pass.
        </p>
        <button
          type="button"
          onClick={onBookAnother}
          className="px-6 py-3 bg-[#1A1714] text-white text-xs uppercase tracking-widest cursor-pointer"
        >
          Book a Suite
        </button>
      </section>
    );
  }

  function handleDownloadSlip() {
    const content = [
      "1058 BY NOUVEAU APARTMENTS — JAHI, ABUJA",
      "OFFICIAL BOOKING SLIP & PAYMENT RECEIPT",
      "-------------------------------------------",
      `Reference Code : ${booking.reference}`,
      `Assigned Room  : Room ${booking.roomNumber} (${booking.suiteName})`,
      `Guest Name     : ${booking.guestName}`,
      `Guest Email    : ${booking.guestEmail}`,
      `Check-In       : ${booking.checkIn}`,
      `Check-Out      : ${booking.checkOut} (${booking.nights} nights)`,
      `Total Paid     : ${formatNaira(booking.totalAmount)}`,
      `Payment Method : ${booking.paymentMethod}`,
      `Email Status   : ${booking.emailStatus}`,
      "-------------------------------------------",
      `Present Reference ${booking.reference} or scan QR at Jahi reception.`,
    ].join("\n");

    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${booking.reference}-Booking-Receipt.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <div className="no-print flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E]">
            Arrival Pass & Receipt
          </p>
          <h1 className="font-serif-luxury text-3xl sm:text-4xl">
            Booking Confirmed
          </h1>
        </div>

        {bookings.length > 1 && (
          <select
            value={booking.reference}
            onChange={(e) => onSelectBooking(e.target.value)}
            className="border border-[#CFC6B8] bg-white px-3 py-2 text-xs"
          >
            {bookings.map((b) => (
              <option key={b.reference} value={b.reference}>
                {b.reference} — {b.guestName} (Room {b.roomNumber})
              </option>
            ))}
          </select>
        )}
      </div>

      <div
        ref={slipCardRef}
        className="bg-white border border-[#D8D0C3] p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
      >
        <div className="md:col-span-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE1] pb-4">
            <div>
              <div className="text-xs uppercase tracking-widest text-[#7A6A4F]">
                Reference Number
              </div>
              <div className="font-mono text-xl sm:text-2xl font-bold text-[#1A1714]">
                {booking.reference}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs uppercase tracking-widest text-[#7A6A4F]">
                Assigned Room
              </div>
              <div className="font-serif-luxury text-2xl font-semibold text-[#9A7B3E]">
                Room {booking.roomNumber}
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-[#7A6A4F]">Guest</dt>
              <dd className="font-medium">{booking.guestName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#7A6A4F]">
                Confirmation Email ({booking.emailStatus})
              </dt>
              <dd className="font-medium truncate">{booking.guestEmail}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#7A6A4F]">Suite</dt>
              <dd className="font-medium">{booking.suiteName}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#7A6A4F]">Dates</dt>
              <dd className="font-medium">
                {booking.checkIn} → {booking.checkOut} ({booking.nights}n)
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#7A6A4F]">Amount Paid</dt>
              <dd className="font-semibold text-[#1A1714]">
                {formatNaira(booking.totalAmount)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#7A6A4F]">Check-In Status</dt>
              <dd className="font-medium">{booking.status}</dd>
            </div>
          </dl>
        </div>

        <div className="md:col-span-4 flex flex-col items-center justify-center border-t md:border-t-0 md:border-l border-[#EFEAE1] pt-6 md:pt-0 md:pl-6 text-center">
          <div className="bg-white p-3 border border-[#E2DCD2]">
            <QRCodeSVG
              value={JSON.stringify({
                hotel: "1058 by Nouveau Apartments",
                ref: booking.reference,
                room: booking.roomNumber,
                checkIn: booking.checkIn,
                checkOut: booking.checkOut,
              })}
              size={156}
              level="H"
            />
          </div>
          <span className="mt-2.5 text-[11px] uppercase tracking-widest text-[#7A6A4F] inline-flex items-center gap-1">
            <QrCode className="w-3.5 h-3.5" /> Scan at Jahi Desk
          </span>
        </div>
      </div>

      <div className="no-print mt-6 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleDownloadSlip}
          className="inline-flex items-center gap-2 px-5 py-3 bg-[#1A1714] text-white text-xs font-semibold uppercase tracking-widest hover:bg-[#332C25] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Booking Slip</span>
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="px-5 py-3 border border-[#1A1714] text-xs font-semibold uppercase tracking-widest hover:bg-[#EFEAE1] cursor-pointer"
        >
          Print / Save PDF
        </button>
        <button
          type="button"
          onClick={onBookAnother}
          className="px-5 py-3 border border-[#CFC6B8] text-xs uppercase tracking-widest hover:border-[#1A1714] cursor-pointer"
        >
          New Booking
        </button>
      </div>
    </section>
  );
}

function AdminPortalView({
  isLoggedIn,
  onLogin,
  onLogout,
  rooms,
  bookings,
  onRoomStatusChange,
  onBookingStatusChange,
  onInspectPass,
}) {
  const [emailInput, setEmailInput] = useState("");
  const [passcodeInput, setPasscodeInput] = useState("");
  const [authError, setAuthError] = useState("");
  const [lookupQuery, setLookupQuery] = useState("");

  if (!isLoggedIn) {
    return (
      <section className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border border-[#E2DCD2] p-7">
          <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#9A7B3E] mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Authorized Staff Only</span>
          </div>
          <h1 className="font-serif-luxury text-2xl sm:text-3xl mb-2">
            Admin & Reception Login
          </h1>
          <p className="text-xs text-[#695F53] mb-6">
            Sign in to verify guest QR/reference codes and manage room
            availability.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              const ok = onLogin(emailInput, passcodeInput);
              if (!ok) {
                setAuthError("Invalid staff email or passcode.");
              } else {
                setAuthError("");
              }
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1">
                Staff Email
              </label>
              <input
                type="email"
                value={emailInput}
                onChange={(e) => setEmailInput(e.target.value)}
                placeholder={ADMIN_EMAIL}
                className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-[#5C5348] mb-1">
                Passcode
              </label>
              <input
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter passcode"
                className="w-full border border-[#CFC6B8] px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            {authError && (
              <p className="text-xs text-[#9B2219] bg-[#FDF3F2] border border-[#E5B8B3] p-2.5">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 bg-[#1A1714] text-white text-xs font-semibold uppercase tracking-widest hover:bg-[#332C25] cursor-pointer"
            >
              Sign In to Portal
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-[#EFEAE1] text-[11px] text-[#7A6A4F]">
            Demo credentials: <code>{ADMIN_EMAIL}</code> /{" "}
            <code>{ADMIN_PASSCODE}</code>
          </div>
        </div>
      </section>
    );
  }

  const normalizedQuery = lookupQuery.trim().toLowerCase();
  const matchedBooking = normalizedQuery
    ? bookings.find(
        (b) =>
          b.reference.toLowerCase().includes(normalizedQuery) ||
          b.roomNumber.toLowerCase().includes(normalizedQuery) ||
          b.guestName.toLowerCase().includes(normalizedQuery)
      )
    : null;

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2DCD2] pb-5">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-[#9A7B3E]">
            1058 by Nouveau • Jahi Operations
          </p>
          <h1 className="font-serif-luxury text-3xl">
            Reception & Inventory Dashboard
          </h1>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#1A1714] text-xs uppercase tracking-widest hover:bg-[#1A1714] hover:text-white cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>

      {/* QR / Reference Arrival Lookup */}
      <div className="bg-white border border-[#E2DCD2] p-6">
        <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-[#7A6A4F] mb-3">
          <KeyRound className="w-4 h-4 text-[#9A7B3E]" />
          <span>Arrival Verification (QR / Reference / Room)</span>
        </div>

        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-[#7A6A4F] absolute left-3.5 top-3" />
          <input
            type="text"
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
            placeholder="Scan QR or type NV-1058-XXXX or room number..."
            className="w-full border border-[#CFC6B8] pl-10 pr-4 py-2.5 text-sm"
          />
        </div>

        {matchedBooking && (
          <div className="mt-4 p-4 bg-[#FBF9F5] border border-[#D8D0C3] flex flex-wrap items-center justify-between gap-4 text-sm">
            <div>
              <span className="font-mono font-bold mr-3">
                {matchedBooking.reference}
              </span>
              <span className="font-medium">{matchedBooking.guestName}</span> •{" "}
              <span>Room {matchedBooking.roomNumber}</span> ({matchedBooking.checkIn}{" "}
              to {matchedBooking.checkOut})
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  onBookingStatusChange(matchedBooking.reference, "Checked In")
                }
                className="px-3.5 py-1.5 bg-[#1A1714] text-white text-xs uppercase tracking-wider cursor-pointer"
              >
                Verify & Check In
              </button>
              <button
                type="button"
                onClick={() => onInspectPass(matchedBooking.reference)}
                className="px-3.5 py-1.5 border border-[#1A1714] text-xs uppercase tracking-wider cursor-pointer"
              >
                Open Pass
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Room Inventory Matrix */}
      <div className="bg-white border border-[#E2DCD2] p-6">
        <h2 className="font-serif-luxury text-2xl mb-4">
          Room Availability Control
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {rooms.map((room) => {
            const suite = SUITES.find((s) => s.id === room.suiteId);
            return (
              <div
                key={room.roomNumber}
                className="border border-[#E2DCD2] p-4 flex items-center justify-between gap-3 bg-[#FBF9F5]"
              >
                <div>
                  <div className="font-semibold text-sm">
                    Room {room.roomNumber}{" "}
                    <span className="text-xs font-normal text-[#7A6A4F]">
                      (Floor {room.floor})
                    </span>
                  </div>
                  <div className="text-xs text-[#5C5348]">{suite?.name}</div>
                </div>
                <select
                  value={room.status}
                  onChange={(e) =>
                    onRoomStatusChange(room.roomNumber, e.target.value)
                  }
                  className="border border-[#CFC6B8] bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="available">Available</option>
                  <option value="occupied">Occupied</option>
                  <option value="unavailable">Unavailable</option>
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white border border-[#E2DCD2] p-6 overflow-x-auto">
        <h2 className="font-serif-luxury text-2xl mb-4">All Bookings</h2>
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#E2DCD2] text-[#7A6A4F] uppercase text-xs">
              <th className="py-2.5 pr-4">Ref</th>
              <th className="py-2.5 pr-4">Guest</th>
              <th className="py-2.5 pr-4">Suite / Room</th>
              <th className="py-2.5 pr-4">Dates</th>
              <th className="py-2.5 pr-4">Total</th>
              <th className="py-2.5 pr-4">Email</th>
              <th className="py-2.5">Status</th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr
                key={b.reference}
                className="border-b border-[#F0ECE4] last:border-b-0"
              >
                <td className="py-3 pr-4 font-mono font-semibold">
                  {b.reference}
                </td>
                <td className="py-3 pr-4">{b.guestName}</td>
                <td className="py-3 pr-4">
                  {b.suiteName} (#{b.roomNumber})
                </td>
                <td className="py-3 pr-4 whitespace-nowrap">
                  {b.checkIn} → {b.checkOut}
                </td>
                <td className="py-3 pr-4 font-medium">
                  {formatNaira(b.totalAmount)}
                </td>
                <td className="py-3 pr-4 text-xs text-[#695F53]">
                  {b.emailStatus}
                </td>
                <td className="py-3">
                  <select
                    value={b.status}
                    onChange={(e) =>
                      onBookingStatusChange(b.reference, e.target.value)
                    }
                    className="border border-[#CFC6B8] bg-[#FBF9F5] px-2 py-1 text-xs"
                  >
                    <option value="Confirmed">Confirmed</option>
                    <option value="Checked In">Checked In</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}