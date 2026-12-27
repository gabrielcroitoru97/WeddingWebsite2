/**
 * ============================================================================
 * SASHA & GABRIEL — WEDDING WEEKEND CONFIGURATION (/weekend)
 * ============================================================================
 * Single source of truth for:
 *  - Global weekend settings (timezone, photo drop URL, site password note)
 *  - Map locations (imported from ./locations.json so you can edit pins cleanly)
 *  - Schedule events (Jan 15–17, 2027 in America/Bogota UTC-5 — synced with WeddingDetails.jsx)
 *  - Dress code tooltip explanations ("What does this mean?")
 *  - One-tap WhatsApp & Phone concierge contacts + Emergency / Medical info
 *  - Cartagena Quick Cheat Sheet accordion items
 *
 * SEARCH FOR "[PLACEHOLDER]" TO FIND EVERY VALUE YOU NEED TO UPDATE BEFORE THE TRIP!
 * ============================================================================
 */

import locationsJson from './locations.json';

export type LocationCategory =
  | 'All'
  | 'Wedding Events'
  | 'Food & Drinks'
  | 'Sightseeing'
  | 'Essentials';

export interface WeekendLocation {
  id: string;
  name: string;
  neighborhood: string;
  subType?: string;
  category: Exclude<LocationCategory, 'All'>;
  lat: number;
  lng: number;
  shortTag: string;
  tip: string;
  googleMapsUrl?: string;
  isPlaceholderCoords?: boolean;
}

export interface DressCodeDefinition {
  key: string;
  label: string;
  summary: string;
  details: string[];
}

export interface ScheduleEvent {
  id: string;
  dayId: 'fri-jan-15' | 'sat-jan-16' | 'sun-jan-17';
  title: string;
  /** ISO 8601 timestamp in America/Bogota (UTC-5), used by "Happening Next" banner */
  startISO: string;
  /** ISO 8601 end time in America/Bogota (UTC-5) */
  endISO: string;
  /** Exact time text from WeddingDetails.jsx */
  displayTime: string;
  /** Optional shuttle / bus departure note from Hilton Lobby */
  shuttleTime?: string;
  shuttleLocation?: string;
  /** Exact location text from WeddingDetails.jsx */
  meetingPoint: string;
  /** Links to an entry in locations.json for 1-tap "Open in Google Maps" & map highlight */
  locationId: string;
  /** Exact dress code text from WeddingDetails.jsx */
  dressCodeBadge: string;
  dressCodeKey: string;
  /** Exact description text from WeddingDetails.jsx */
  description: string;
  isOptional?: boolean;
  /** True when time/location still uses a placeholder/TBD waiting on final confirmation */
  isPlaceholder?: boolean;
  colorClass: string;
}

export interface ScheduleDay {
  id: 'fri-jan-15' | 'sat-jan-16' | 'sun-jan-17';
  shortLabel: string;
  fullLabel: string;
  dateISO: string; // YYYY-MM-DD
}

export interface ConciergeContact {
  id: string;
  role: string;
  name: string;
  actionType: 'whatsapp' | 'phone' | 'emergency';
  /** Raw international phone digits for wa.me (e.g. "573001234567") or tel (+57...) */
  phoneDisplay: string;
  href?: string;
  subtitle: string;
  buttonLabel: string;
  accentClass: string;
  isPlaceholder?: boolean;
}

export interface CheatSheetItem {
  id: string;
  title: string;
  badge: string;
  bullets: { label?: string; text: string }[];
}

export const WEEKEND_CONFIG = {
  coupleNames: 'Sasha & Gabriel',
  city: 'Cartagena, Colombia',
  datesLabel: 'Jan 15–17, 2027',
  timezone: 'America/Bogota',
  timezoneLabel: 'COT (UTC-5)',
  /** Matches App.jsx site-wide password gate */
  sitePasswordReference: 'Cartagena2027',
  /** Shared Google Drive folder for weekend photo uploads */
  photoDropUrl: 'https://drive.google.com/drive/folders/1AfYFPZIL_g32XF7wlREWYF9Xww7Kh61h?usp=sharing',
  photoDropIsPlaceholder: false,
};

/**
 * Starter map pins imported from src/data/locations.json.
 * Edit coordinates, tips, or add new restaurants directly in src/data/locations.json.
 */
export const LOCATIONS: WeekendLocation[] = locationsJson as WeekendLocation[];

export const LOCATION_CATEGORIES: LocationCategory[] = [
  'All',
  'Wedding Events',
  'Food & Drinks',
  'Sightseeing',
  'Essentials',
];

/**
 * Dress code definitions used by the "What does this mean?" tap-to-expand badge
 */
export const DRESS_CODE_GUIDE: Record<string, DressCodeDefinition> = {
  casual_walking: {
    key: 'casual_walking',
    label: 'Casual, wear walking shoes',
    summary: 'Light, breathable daytime clothes + comfy sneakers or walking sandals.',
    details: [
      'Cartagena hits 85°F+ with high humidity and cobblestone streets inside the Walled City.',
      'Bring sunglasses, a hat, sunscreen, and water.',
    ],
  },
  dressy_casual_tropical: {
    key: 'dressy_casual_tropical',
    label: 'Dressy casual (tropical)',
    summary: 'Sundresses, linen shirts, guayaberas, short-sleeve button downs, etc.',
    details: [
      'For men: Guayabera shirts, short-sleeve button-downs, or linen shirts with chinos/slacks (no jacket or tie needed).',
      'For women: Sundresses, midi/maxi dresses, or dressy separates in lightweight fabrics.',
    ],
  },
  running_athletic: {
    key: 'running_athletic',
    label: 'Running / athletic gear, running shoes',
    summary: 'Moisture-wicking workout clothes & running shoes.',
    details: [
      'Even at 8:00 AM it is warm and sunny — wear light athletic gear, hat, and running shoes.',
      'Easy pace (~10:00/mi) for 5 km or 10 km.',
    ],
  },
  pool_attire: {
    key: 'pool_attire',
    label: 'Pool attire',
    summary: 'Swimsuits, cover-ups, sandals, hats, and sunglasses.',
    details: [
      'Towels are provided poolside at the Hilton.',
      'Apply sunscreen — the Caribbean sun is strong!',
    ],
  },
  casual_relaxed: {
    key: 'casual_relaxed',
    label: 'Casual',
    summary: 'Come as you are after the pool party — dry cover-up, tee, shorts, or sundress.',
    details: [
      'Optional brief sunset Havdalah gathering on the beach.',
      'Flip-flops or barefoot in the sand welcome.',
    ],
  },
  tropical_formal: {
    key: 'tropical_formal',
    label: 'Cocktail/ formal (suits, dresses)',
    summary: 'Suits and cocktail or floor-length dresses suited for warm evening elegance.',
    details: [
      'For men: Breathable suits or dress shirts & jackets.',
      'For women: Cocktail, midi, or formal dresses in airy fabrics.',
      'Reminder: Ceremony is in the Hilton Garden; Reception is in the Hilton Ballroom — bring closed-toed shoes for the Hora!',
    ],
  },
};

export const SCHEDULE_DAYS: ScheduleDay[] = [
  { id: 'fri-jan-15', shortLabel: 'Fri 15', fullLabel: 'Friday, Jan 15, 2027', dateISO: '2027-01-15' },
  { id: 'sat-jan-16', shortLabel: 'Sat 16', fullLabel: 'Saturday, Jan 16, 2027', dateISO: '2027-01-16' },
  { id: 'sun-jan-17', shortLabel: 'Sun 17', fullLabel: 'Sunday, Jan 17, 2027', dateISO: '2027-01-17' },
];

/**
 * Full weekend event schedule (America/Bogota UTC-5), pulled directly from
 * src/components/WeddingDetails.jsx.
 * Includes startISO/endISO so the "Happening Next" banner dynamically switches
 * across Jan 15–17, 2027.
 */
export const SCHEDULE_EVENTS: ScheduleEvent[] = [
  // ===================== FRIDAY JAN 15 =====================
  {
    id: 'fri-old-city-tour',
    dayId: 'fri-jan-15',
    title: 'Old City Tour',
    startISO: '2027-01-15T09:30:00-05:00',
    endISO: '2027-01-15T12:30:00-05:00',
    displayTime: '9:30 AM',
    meetingPoint: 'Meet in Hilton Lobby for Buses',
    locationId: 'hilton-cartagena',
    dressCodeBadge: 'Casual, wear walking shoes',
    dressCodeKey: 'casual_walking',
    description:
      'Fun Fact: The reason they call it an old city is because it is older than most other cities',
    colorClass: 'bg-pink-200',
  },
  {
    id: 'fri-candle-lighting',
    dayId: 'fri-jan-15',
    title: 'Shabbat: Candle lighting',
    startISO: '2027-01-15T17:45:00-05:00',
    endISO: '2027-01-15T18:15:00-05:00',
    displayTime: '5:45 PM',
    meetingPoint: 'Hilton Lobby',
    locationId: 'hilton-cartagena',
    dressCodeBadge:
      'Dressy casual (think tropical: sundresses, linen shirts, guayaberas, short sleeve button downs, etc)',
    dressCodeKey: 'dressy_casual_tropical',
    description:
      "Join us for lighting candles to bring in Shabbat. Candles will be available after if you'd like to light on your own.",
    colorClass: 'bg-indigo-200',
  },
  {
    id: 'fri-shabbat-dinner',
    dayId: 'fri-jan-15',
    title: 'Shabbat Dinner',
    startISO: '2027-01-15T19:30:00-05:00',
    endISO: '2027-01-15T22:00:00-05:00',
    displayTime: '7:30 PM',
    meetingPoint: 'Hilton Gardens',
    locationId: 'hilton-cartagena',
    dressCodeBadge:
      'Dressy casual (think tropical: sundresses, linen shirts, guayaberas, short sleeve button downs, etc)',
    dressCodeKey: 'dressy_casual_tropical',
    description: '18th person to show up gets to say the Hamotzi',
    colorClass: 'bg-indigo-200',
  },
  {
    id: 'fri-tisch',
    dayId: 'fri-jan-15',
    title: 'Shabbat: Tisch',
    startISO: '2027-01-15T22:00:00-05:00',
    endISO: '2027-01-16T00:00:00-05:00',
    displayTime: 'Following Shabbat Dinner',
    meetingPoint: 'TBD',
    locationId: 'hilton-cartagena',
    dressCodeBadge:
      'Dressy casual (think tropical: sundresses, linen shirts, guayaberas, short sleeve button downs, etc)',
    dressCodeKey: 'dressy_casual_tropical',
    description:
      'A chance for the friends of the couple to have a few drinks and toast to the bride and groom. Of course all are welcome, but this event is really geared towards the younger crowd',
    isPlaceholder: true,
    colorClass: 'bg-purple-200',
  },

  // ===================== SATURDAY JAN 16 =====================
  {
    id: 'sat-run',
    dayId: 'sat-jan-16',
    title: 'Old City Schvitz 5K and 10K Group Run',
    startISO: '2027-01-16T08:00:00-05:00',
    endISO: '2027-01-16T09:30:00-05:00',
    displayTime: '8:00 AM',
    meetingPoint: 'Meet in front of the Hotel Santa Teresa',
    locationId: 'hotel-santa-teresa',
    dressCodeBadge: 'Running / athletic gear, running shoes',
    dressCodeKey: 'running_athletic',
    description:
      'Easy pace 5 km or 10km group run (~10:00/mi pace) on the walls and streets of the old city. The winner of the 10K get to be picked up in a chair at the reception',
    isOptional: true,
    colorClass: 'bg-orange-200',
  },
  {
    id: 'sat-pool-party',
    dayId: 'sat-jan-16',
    title: 'Pool Party',
    startISO: '2027-01-16T13:00:00-05:00',
    endISO: '2027-01-16T17:15:00-05:00',
    displayTime: '1:00 PM',
    meetingPoint: 'Hilton Pool',
    locationId: 'hilton-cartagena',
    dressCodeBadge: 'Pool attire',
    dressCodeKey: 'pool_attire',
    description:
      "The Hilton has an artificial body of water 30 ft from a natural body of water, you'll have to see it to believe it",
    colorClass: 'bg-cyan-200',
  },
  {
    id: 'sat-havdalah',
    dayId: 'sat-jan-16',
    title: 'Havdalah',
    startISO: '2027-01-16T17:45:00-05:00',
    endISO: '2027-01-16T18:15:00-05:00',
    displayTime: '5:45 PM',
    meetingPoint: 'The Beach',
    locationId: 'hilton-cartagena',
    dressCodeBadge: 'Casual',
    dressCodeKey: 'casual_relaxed',
    description:
      'An optional brief ceremony to close out Shabbat. Come see our cool, twisty candle',
    isOptional: true,
    colorClass: 'bg-indigo-300',
  },

  // ===================== SUNDAY JAN 17 =====================
  {
    id: 'sun-ceremony',
    dayId: 'sun-jan-17',
    title: 'The Ceremony',
    startISO: '2027-01-17T17:15:00-05:00',
    endISO: '2027-01-17T18:15:00-05:00',
    displayTime: '5:15 PM',
    meetingPoint: 'Hilton Garden',
    locationId: 'hilton-cartagena',
    dressCodeBadge: 'Cocktail/ formal (suits, dresses)',
    dressCodeKey: 'tropical_formal',
    description: 'Come early to make sure you get a little hat',
    colorClass: 'bg-green-200',
  },
  {
    id: 'sun-reception',
    dayId: 'sun-jan-17',
    title: 'The Reception',
    startISO: '2027-01-17T18:30:00-05:00',
    endISO: '2027-01-18T02:00:00-05:00',
    displayTime: 'Following the Ceremony',
    meetingPoint: 'Hilton Ballroom',
    locationId: 'hilton-cartagena',
    dressCodeBadge: 'Cocktail/ formal (suits, dresses)',
    dressCodeKey: 'tropical_formal',
    description:
      "If you haven't seen a Latino Jewish Hora, make sure you bring closed toed shoes. And maybe a mouth guard. And make sure your health and life insurances are up to date",
    colorClass: 'bg-purple-200',
  },
];

/**
 * One-Tap Concierge Contacts & Emergency Modal Info.
 * [PLACEHOLDER] Replace placeholder phone numbers before publishing!
 * WhatsApp links must use digits only with country code (e.g. "573001234567").
 */
export const CONTACTS: ConciergeContact[] = [
  {
    id: 'coordinator',
    role: 'Wedding Planner / Coordinator',
    name: 'Camila Klahr',
    actionType: 'whatsapp',
    phoneDisplay: '+57 310 2563634',
    href: 'https://wa.me/573102563634?text=Hi!%20I%27m%20a%20guest%20at%20Sasha%20%26%20Gabriel%27s%20wedding%20with%20a%20quick%20question.',
    subtitle: 'Lost, running late, or need day-of help',
    buttonLabel: 'WhatsApp Coordinator',
    accentClass: 'bg-green-300',
    isPlaceholder: false,
  },
  {
    id: 'hilton-desk',
    role: 'El Laguito, Av. Almirante Brion',
    name: 'Hilton Front Desk',
    actionType: 'phone',
    phoneDisplay: '+57 605 694 8000',
    href: 'tel:+576056948000',
    subtitle: 'Room requests, luggage, concierge & cabs',
    buttonLabel: 'Call Hilton Desk',
    accentClass: 'bg-yellow-300',
    isPlaceholder: true, // Verify direct front desk number if needed
  },
  {
    id: 'emergency-medical',
    role: 'Local Emergency / Medical Info',
    name: 'Emergency Contacts and Local Medical Info',
    actionType: 'emergency',
    phoneDisplay: '123 / Medihelp Bocagrande',
    subtitle: 'Police, Ambulance, Nearest Hospital & Embassy',
    buttonLabel: 'Emergency Info',
    accentClass: 'bg-red-300',
    isPlaceholder: false,
  },
];

export const EMERGENCY_INFO = {
  nationalNumbers: [
    { label: 'Colombia All-in-One Emergency', number: '123', tel: 'tel:123' },
    { label: 'National Police', number: '112', tel: 'tel:112' },
    { label: 'Medical Ambulance', number: '125', tel: 'tel:125' },
  ],
  hospitals: [
    {
      name: 'Clínica Medihelp Services (Recommended Private Clinic)',
      address: 'Carrera 6 in Bocagrande (~5 mins from Hilton)',
      phone: '+57 605 693 0009 [VERIFY]',
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Cl%C3%ADnica%20Medihelp%20Services%2C%20Cartagena%2C%20Colombia',
    },
    {
      name: 'Hospital Bocagrande',
      address: 'Heart of Bocagrande near beachfront (~6 mins from Hilton)',
      phone: '+57 605 665 5270 [VERIFY]',
      mapsUrl: 'https://maps.app.goo.gl/feF6Z1WZVr3KNUG58',
    },
  ],
  embassy: {
    label: 'U.S. Consular Agency Cartagena / Embassy Bogotá (24h)',
    phone: '+57 601 275 2000',
    tel: 'tel:+576012752000',
    note: 'Keep a photo of your passport bio page & entry stamp on your phone while leaving physical passport locked in your Hilton room safe.',
  },
  
};

/**
 * Cartagena Quick Cheat Sheet Accordion Items
 */
export const CHEAT_SHEET: CheatSheetItem[] = [
  {
    id: 'getting-around',
    title: 'Getting Around',
    badge: 'UBER / TAXIS',
    bullets: [
      {
        label: 'Best option:',
        text: 'Use Uber (typically ~$4–7 USD from the Hilton to Centro Histórico or Getsemaní).',
      },
      {
        label: 'Taxis:',
        text: 'Only use yellow taxis dispatched by the Hilton concierge or restaurants — never hail cabs from the street.',
      },
      {
        label: 'Agree on price:',
        text: 'Cartagena yellow taxis do not run meters. Always confirm the COP fare with the driver before getting in.',
      },
    ],
  },
  {
    id: 'money-tipping',
    title: 'Money & Tipping',
    badge: 'COP / CARDS',
    bullets: [
      {
        label: 'Currency:',
        text: 'Colombian Peso (COP). Most sit-down restaurants, bars, and Uber take Visa/Mastercard; carry ~100k–200k COP cash for street snacks, tips, & small cafes.',
      },
      {
        label: 'ATMs safely:',
        text: 'Only use ATMs located inside banks or shopping malls (like Plaza Bocagrande) — decline the ATM’s currency conversion rate for a fairer rate.',
      },
      {
        label: 'Tipping ("con servicio"):',
        text: 'At restaurants, waiters ask "¿Desea incluir el servicio?" — saying "Sí, con servicio" adds the standard 10% voluntary tip to the bill.',
      },
    ],
  },
  {
    id: 'general-safety',
    title: 'General Safety Tips',
    badge: 'STAY SAFE',
    bullets: [
      {
        label: 'Tourist areas:',
        text: 'Stick to well-populated tourist areas like the Old City, Bocagrande, Getsemaní, and the Rosario Islands.',
      },
      {
        label: 'Valuables:',
        text: 'Leave jewelry and non-essential valuables locked in the hotel safe when going out into the city.',
      },
      {
        label: 'At night:',
        text: 'Avoid walking alone at night — stay with a group or take an Uber directly back to the Hilton.',
      },
      {
        label: 'Drinking water:',
        text: 'Stick strictly to sealed bottled water ("agua sin gas" = still, "con gas" = sparkling). Ice at reputable hotels & recommended restaurants is purified.',
      },
      {
        label: 'Street smarts:',
        text: 'Keep phones and wallets in front pockets in busy plazas and politely say "No, gracias" to persistent street vendors.',
      },
    ],
  },
];
