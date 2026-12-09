export const CONCIERGE_PHONE = "+23349110011058";
export const TIKTOK_HANDLE = "@1058jahi";
export const TIKTOK_URL = "https://www.tiktok.com/@1058jahi";
export const HOTEL_ADDRESS = "Plot 1058, Jahi District, Abuja, FCT";

export const SUITES = [
  {
    id: "standard-room",
    name: "Standard Executive Room",
    category: "Room",
    nightlyRate: 50000,
    maxGuests: 2,
    sizeSqm: 38,
    summary:
      "Intimate sanctuary with plush king bedding, rain shower, complimentary breakfast, 24/7 power and high-speed WiFi.",
    highlights: [
      "Complimentary Daily Breakfast",
      "24/7 Power Supply & Fiber WiFi",
      "Smart Climate & Work Desk",
      "Daily Housekeeping",
    ],
    reelChapters: [
      {
        title: "Bedroom & King Suite",
        caption: "Crisp linens, warm ambient lighting, and blackout drapes in Jahi.",
        image:
          "https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1400&q=80",
      },
      {
        title: "Walk-In Rain Bath",
        caption: "Stone finishes, hot water on demand, and bespoke bath amenities.",
        image:
          "https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=1400&q=80",
      },
    ],
  },
  {
    id: "studio-apartment",
    name: "Nouveau Studio Apartment",
    category: "Studio Apartment",
    nightlyRate: 75000,
    maxGuests: 2,
    sizeSqm: 54,
    summary:
      "Open-plan residence featuring a fitted kitchenette, dining nook, complimentary breakfast, 24/7 power and WiFi.",
    highlights: [
      "Complimentary Daily Breakfast",
      "24/7 Power Supply & Fiber WiFi",
      "Fitted Kitchenette & Lounge",
      "Private Balcony Views",
    ],
    reelChapters: [
      {
        title: "Open Studio & Lounge",
        caption: "Seamless living and sleeping layout tailored for extended Abuja stays.",
        image:
          "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1400&q=80",
      },
      {
        title: "Kitchenette & Dining",
        caption: "Induction cooking, espresso station, and breakfast service.",
        image:
          "https://images.unsplash.com/photo-1556912173-3bb406ef7e77?auto=format&fit=crop&w=1400&q=80",
      },
    ],
  },
  {
    id: "signature-suite",
    name: "Signature Gaming & Lounge Suite",
    category: "Luxury Suite",
    nightlyRate: 115000,
    maxGuests: 3,
    sizeSqm: 78,
    summary:
      "Expansive suite equipped with a PS5 gaming station, 4K OLED lounge, complimentary breakfast, 24/7 power and WiFi.",
    highlights: [
      "Complimentary Daily Breakfast",
      "24/7 Power Supply & Fiber WiFi",
      "PS5 Gaming Console & 4K TV",
      "Separate Living & Dining Room",
    ],
    reelChapters: [
      {
        title: "PS5 Entertainment Lounge",
        caption: "Dedicated PS5 console setup with dual controllers and surround sound.",
        image:
          "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=80",
      },
      {
        title: "Master Suite Retreat",
        caption: "Quiet acoustic walls, luxury dressing area, and 24/7 uninterrupted power.",
        image:
          "https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1400&q=80",
      },
    ],
  },
  {
    id: "three-bedroom-penthouse",
    name: "3-Bedroom Royal Residence",
    category: "3 Bedrooms",
    nightlyRate: 185000,
    maxGuests: 6,
    sizeSqm: 165,
    summary:
      "Three en-suite bedrooms, spacious family living room, PS5 gaming option, complimentary breakfast, 24/7 power and WiFi.",
    highlights: [
      "3 En-Suite Bedrooms",
      "Complimentary Daily Breakfast",
      "24/7 Power Supply & Fiber WiFi",
      "PS5 Gaming & Full Kitchen",
    ],
    reelChapters: [
      {
        title: "Grand Residence Living",
        caption: "Generous living and dining space for families, diplomats, and groups.",
        image:
          "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=80",
      },
      {
        title: "Three En-Suite Bedrooms",
        caption: "Private bathrooms and tailored comfort across all three bedrooms.",
        image:
          "https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1400&q=80",
      },
    ],
  },
];

export const INITIAL_ROOMS = [
  { roomNumber: "101", suiteId: "standard-room", floor: 1, status: "available" },
  { roomNumber: "102", suiteId: "standard-room", floor: 1, status: "available" },
  { roomNumber: "103", suiteId: "standard-room", floor: 1, status: "unavailable" },
  { roomNumber: "201", suiteId: "studio-apartment", floor: 2, status: "available" },
  { roomNumber: "202", suiteId: "studio-apartment", floor: 2, status: "available" },
  { roomNumber: "301", suiteId: "signature-suite", floor: 3, status: "available" },
  { roomNumber: "302", suiteId: "signature-suite", floor: 3, status: "occupied" },
  { roomNumber: "401", suiteId: "three-bedroom-penthouse", floor: 4, status: "available" },
  { roomNumber: "402", suiteId: "three-bedroom-penthouse", floor: 4, status: "available" },
];

export const INITIAL_BOOKINGS = [
  {
    reference: "NV-1058-8492",
    guestName: "Chidi Nwosu",
    guestEmail: "chidi.nwosu@example.com",
    guestPhone: "+2348030001122",
    suiteId: "signature-suite",
    suiteName: "Signature Gaming & Lounge Suite",
    roomNumber: "302",
    checkIn: "2026-12-08",
    checkOut: "2026-12-11",
    nights: 3,
    guests: 2,
    nightlyRate: 115000,
    totalAmount: 345000,
    paymentMethod: "Card / Transfer (Confirmed)",
    status: "Checked In",
    emailStatus: "Sent",
    createdAt: "2026-12-07 14:20",
  },
];