import { faaStatus, weather } from './status';
import metarData from '../data/metars.json';
import faaData from '../data/faa_status.json';
import top100Data from '../data/airports-top100.json';

export interface BtsOnTimeSummary {
  monthsCount: number;
  scheduledFlights: number;
  onTimePct: number;
  canceledPct: number;
  avgDelayMin: number;
}

export interface AirportFaq {
  question: string;
  answer: string;
}

export interface AirportProfile {
  iata: string;
  slug: string;
  icao: string;
  fullName: string;
  shortName: string;
  city: string;
  state: string;
  timezone: string;
  elevationFt: number;
  annualPassengersM: string;
  faaRank?: number;
  hubTier?: string;
  annualEnplanementsM?: number;
  tsaPreCheck?: boolean;
  clearLane?: boolean;
  globalEntryCenter?: boolean;
  globalEntryAddress?: string | null;
  globalEntryHours?: string | null;
  enrollmentOnArrival?: boolean;
  eoaHours?: string | null;
  eoaLocation?: string | null;
  btsOnTime?: BtsOnTimeSummary | null;
  runwayCount: number;
  longestRunway: string;
  runwayConfig: string;
  terminalSummary: string;
  gateCount: number;
  hubAirlines: string[];
  slotStatus: string;
  delayRiskTier: 'High' | 'Elevated' | 'Moderate';
  minConnectDomesticMin: number;
  minConnectIntlMin: number;
  groundTransit: string;
  altAirports: string[];
  delayDrivers: string[];
  tacticalGuidance: string[];
  faqs: AirportFaq[];
}

export const AIRPORT_PROFILES: AirportProfile[] = [
  {
    iata: 'ATL',
    slug: 'atl',
    icao: 'KATL',
    fullName: 'Hartsfield-Jackson Atlanta International Airport',
    shortName: 'Atlanta Hartsfield-Jackson',
    city: 'Atlanta',
    state: 'GA',
    timezone: 'America/New_York (ET)',
    elevationFt: 1026,
    annualPassengersM: '104.7M',
    runwayCount: 5,
    longestRunway: '12,390 ft (09L/27R)',
    runwayConfig: '5 parallel east-west runways supporting triple simultaneous independent ILS approaches',
    terminalSummary: '2 terminals (Domestic & Maynard H. Jackson International) with 7 parallel concourses (T, A-F) linked by the Plane Train',
    gateCount: 192,
    hubAirlines: ['Delta Air Lines (Fortress Hub)', 'Southwest Airlines', 'Frontier Airlines', 'Spirit Airlines'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Moderate',
    minConnectDomesticMin: 40,
    minConnectIntlMin: 75,
    groundTransit: 'MARTA Red/Gold rail directly inside Domestic Terminal south baggage claim (17 min to Downtown)',
    altAirports: ['BHM', 'CHA', 'GSP'],
    delayDrivers: [
      'Summer afternoon convective thunderstorm lines across northern Georgia triggering rapid FAA Ground Stops.',
      'High-frequency Delta hub banking waves creating peak taxi-out queues between 16:00 and 20:30 local time.',
      'Low ceilings during winter Atlantic moisture surges reducing arrival acceptance rates below 120 aircraft per hour.',
    ],
    tacticalGuidance: [
      'Book departures before 10:00 ET during May through September to beat afternoon thunderstorm cells and cascading hub delays.',
      'The underground Plane Train moves between adjacent concourses in under 2 minutes, making 45-55 minute domestic connections viable when on time.',
      'For international arrivals clearing US Customs in Concourse F, allow at least 90 minutes before a domestic onward leg.',
    ],
    faqs: [
      {
        question: 'Why does ATL handle more passengers than other US hubs with lower average delay rates?',
        answer: 'ATL operates five parallel east-west runways with wide lateral separation, allowing air traffic control to run triple simultaneous instrument approaches even in marginal weather.',
      },
      {
        question: 'How much connection time is safe at Atlanta (ATL)?',
        answer: 'Domestic-to-domestic connections on Delta are comfortable at 50 to 60 minutes thanks to the Plane Train, while international-to-domestic transfers should target at least 90 minutes.',
      },
      {
        question: 'When are FAA Ground Delay Programs most common at ATL?',
        answer: 'Ground Delay Programs and Ground Stops peak between 14:00 and 20:00 ET in summer due to fast-moving convective storms across the Southeast.',
      },
    ],
  },
  {
    iata: 'DFW',
    slug: 'dfw',
    icao: 'KDFW',
    fullName: 'Dallas/Fort Worth International Airport',
    shortName: 'Dallas/Fort Worth',
    city: 'Dallas-Fort Worth',
    state: 'TX',
    timezone: 'America/Chicago (CT)',
    elevationFt: 607,
    annualPassengersM: '81.8M',
    runwayCount: 7,
    longestRunway: '13,401 ft (17R/35L & 18L/36R)',
    runwayConfig: '5 parallel north-south runways plus 2 diagonal crosswind runways (13L/31R and 13R/31L)',
    terminalSummary: '5 semicircular terminals (A, B, C, D International, E) connected airside by the high-speed Skylink APM',
    gateCount: 171,
    hubAirlines: ['American Airlines (Mega Hub)', 'Frontier Airlines', 'Spirit Airlines'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Elevated',
    minConnectDomesticMin: 45,
    minConnectIntlMin: 80,
    groundTransit: 'DART Orange Line rail to Dallas (Terminal A) and Trinity Metro TEXRail to Fort Worth (Terminal B)',
    altAirports: ['DAL'],
    delayDrivers: [
      'Spring and early-summer severe supercell thunderstorms, hail, and wind shear across North Texas causing sudden ramp closures.',
      'Dense American Airlines arrival and departure banks across 170+ gates that amplify recovery times after a 30-minute ground stop.',
      'Occasional winter ice storms and freezing rain where de-icing throughput becomes the primary departure bottleneck.',
    ],
    tacticalGuidance: [
      'Use the airside Skylink train rather than exiting security when switching between Terminals A through E; average ride time is 5 to 9 minutes.',
      'During April through June storm season, prioritize morning departures before 11:00 CT to avoid late-day North Texas convective buildups.',
      'If IRROPS strike DFW, check Dallas Love Field (DAL) 15 miles east for Southwest or Delta recovery flights.',
    ],
    faqs: [
      {
        question: 'How long does it take to change terminals at DFW?',
        answer: 'The airside Skylink light rail runs in both clockwise and counterclockwise loops every 2 minutes, reaching any other terminal in 5 to 9 minutes without re-clearing TSA.',
      },
      {
        question: 'What causes most flight delays at Dallas/Fort Worth (DFW)?',
        answer: 'Convective thunderstorms and lightning ramp closures in spring and summer are the primary triggers for FAA Ground Stops and cascading airline crew misconnects.',
      },
      {
        question: 'How many runways does DFW operate?',
        answer: 'DFW operates seven paved runways, including five parallel north-south runways and two diagonal crosswind runways, giving it one of the highest VFR arrival capacities in the world.',
      },
    ],
  },
  {
    iata: 'DEN',
    slug: 'den',
    icao: 'KDEN',
    fullName: 'Denver International Airport',
    shortName: 'Denver International',
    city: 'Denver',
    state: 'CO',
    timezone: 'America/Denver (MT)',
    elevationFt: 5434,
    annualPassengersM: '77.8M',
    runwayCount: 6,
    longestRunway: '16,000 ft (16R/34L, longest commercial runway in North America)',
    runwayConfig: '6 widely spaced runways (4 north-south, 2 east-west) built for triple simultaneous IFR arrivals',
    terminalSummary: 'Jeppesen Terminal plus 3 linear airside concourses (A, B, C) connected by an underground Automated Guideway Transit System (AGTS)',
    gateCount: 158,
    hubAirlines: ['United Airlines (Hub)', 'Southwest Airlines (Mega Operating Base)', 'Frontier Airlines (Hub)'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Elevated',
    minConnectDomesticMin: 45,
    minConnectIntlMin: 75,
    groundTransit: 'RTD A Line commuter rail from Denver Transit Center to Union Station (37 min, every 15 min)',
    altAirports: ['COS'],
    delayDrivers: [
      'Afternoon Front Range thunderstorms, microbursts, and gust fronts rolling off the Rocky Mountains between May and August.',
      'Winter upslope snowstorms and sub-freezing temperatures requiring multi-pad de-icing operations that extend taxi-out times.',
      'High field elevation (5,434 ft) creating high density altitude on hot summer afternoons, requiring longer takeoff rolls on Runway 16R/34L.',
    ],
    tacticalGuidance: [
      'Concourse A is reachable via the pedestrian skybridge from North Security if the underground AGTS train experiences temporary crowding.',
      'In winter months, pad connecting itineraries at DEN to at least 60-75 minutes to absorb de-icing delays on inbound legs.',
      'Check official METAR wind gusts and dewpoint spreads at DEN: crosswinds off the Rockies frequently shift active runway configurations.',
    ],
    faqs: [
      {
        question: 'Why is Denver (DEN) runway 16R/34L 16,000 feet long?',
        answer: 'At 5,434 feet above sea level, thinner air reduces aerodynamic lift and engine thrust on hot days, so heavy long-haul aircraft need extra runway length for safe takeoff performance.',
      },
      {
        question: 'Which airlines dominate Denver International Airport?',
        answer: 'United Airlines operates a major fortress hub primarily in Concourse B, Southwest Airlines runs one of its largest national bases in Concourse C, and Frontier Airlines hubs in Concourse A.',
      },
      {
        question: 'How fast is the train from DEN to downtown Denver?',
        answer: 'The RTD A Line commuter rail departs directly from the south end of Jeppesen Terminal and reaches Denver Union Station in 37 minutes.',
      },
    ],
  },
  {
    iata: 'ORD',
    slug: 'ord',
    icao: 'KORD',
    fullName: "Chicago O'Hare International Airport",
    shortName: "Chicago O'Hare",
    city: 'Chicago',
    state: 'IL',
    timezone: 'America/Chicago (CT)',
    elevationFt: 680,
    annualPassengersM: '73.9M',
    runwayCount: 8,
    longestRunway: '13,000 ft (10C/28C & 09C/27C)',
    runwayConfig: '6 parallel east-west runways plus 2 diagonal crosswind runways after the O-Hare Modernization Program',
    terminalSummary: '4 numbered terminals (Terminals 1, 2, 3 Domestic/Star/oneworld + Terminal 5 International/Delta) linked by the Airport Transit System (ATS)',
    gateCount: 215,
    hubAirlines: ['United Airlines (Mega Hub)', 'American Airlines (Hub)'],
    slotStatus: 'Level 2 Schedule Facilitated',
    delayRiskTier: 'High',
    minConnectDomesticMin: 50,
    minConnectIntlMin: 90,
    groundTransit: 'CTA Blue Line 24-hour rail directly beneath Terminals 1-3 (45 min to The Loop)',
    altAirports: ['MDW', 'MKE'],
    delayDrivers: [
      'Midwest winter snow, freezing rain, and high winds off Lake Michigan causing sustained FAA Ground Delay Programs.',
      'Dual fortress hub banks from both United and American generating heavy peak-hour arrival demand and long taxi routes.',
      'Spring and summer squall lines sweeping across Illinois that simultaneously close western and southern arrival fixes.',
    ],
    tacticalGuidance: [
      'Allow extra taxi buffer at ORD: landing on the northernmost runway (9L/27R) can require a 15-20 minute taxi to Terminal 3 or 5.',
      'International arrivals into Terminal 5 connecting to United (Terminal 1) or American (Terminal 3) must clear customs, ride the ATS train, and re-clear TSA; budget at least 105 minutes.',
      'For domestic travel to Chicago during winter weather advisories, compare Chicago Midway (MDW) or Milwaukee (MKE) as backup options.',
    ],
    faqs: [
      {
        question: 'Why does O-Hare have 8 runways yet still experience delays?',
        answer: 'While six parallel east-west runways dramatically improved fair-weather throughput, ORD serves two massive legacy hubs simultaneously and faces severe Midwest convective storms and winter snow/de-icing cycles.',
      },
      {
        question: 'Are Terminals 1, 2, and 3 connected behind security at ORD?',
        answer: 'Yes. Passengers can walk airside between Terminals 1, 2, and 3 without re-clearing TSA, though Terminal 5 requires riding the landside ATS train or using limited airside shuttle buses.',
      },
      {
        question: 'How long is the CTA Blue Line ride from ORD to downtown Chicago?',
        answer: 'The CTA Blue Line runs 24/7 from the lower level between Terminals 1, 2, and 3 and reaches downtown Chicago in roughly 45 minutes.',
      },
    ],
  },
  {
    iata: 'LAX',
    slug: 'lax',
    icao: 'KLAX',
    fullName: 'Los Angeles International Airport',
    shortName: 'Los Angeles International',
    city: 'Los Angeles',
    state: 'CA',
    timezone: 'America/Los_Angeles (PT)',
    elevationFt: 128,
    annualPassengersM: '75.1M',
    runwayCount: 4,
    longestRunway: '12,923 ft (07L/25R)',
    runwayConfig: '2 pairs of parallel east-west runways (North Complex 06L/24R & 06R/24L; South Complex 07L/25R & 07R/25L)',
    terminalSummary: '9 terminals arranged in a horseshoe loop including Tom Bradley International Terminal (TBIT), now fully connected airside via walkways and tunnels',
    gateCount: 161,
    hubAirlines: ['Delta Air Lines (Hub)', 'United Airlines (Hub)', 'American Airlines (Hub)', 'Alaska Airlines (Hub)', 'Southwest Airlines'],
    slotStatus: 'Level 2 Schedule Facilitated',
    delayRiskTier: 'Moderate',
    minConnectDomesticMin: 50,
    minConnectIntlMin: 90,
    groundTransit: 'LAX FlyAway nonstop bus to Union Station/Van Nuys and Metro K/C Line shuttle connections',
    altAirports: ['BUR', 'SNA', 'ONT', 'LGB'],
    delayDrivers: [
      'Coastal marine layer fog (May Gray / June Gloom) reducing visibility and forcing single-stream IFR spacing during morning arrival banks.',
      'Occasional Santa Ana easterly wind reversals forcing LAX into east-flow operations, which sharply cuts arrival capacity.',
      'Severe curbside horseshoe roadway congestion during evening transpacific and transatlantic departure waves (18:00-23:00 PT).',
    ],
    tacticalGuidance: [
      'Every LAX terminal from Terminal 1 to Terminal 8 and TBIT is now connected airside, allowing you to clear TSA at a quieter terminal and walk to your gate.',
      'Watch official METAR wind direction at LAX: winds shifting from the east (060-110 degrees) signal an east-flow swap and elevated arrival delays.',
      'For Southern California regional trips without long-haul connections, Burbank (BUR), Orange County (SNA), and Long Beach (LGB) offer dramatically faster curb-to-gate times.',
    ],
    faqs: [
      {
        question: 'Can you walk between all terminals at LAX behind security?',
        answer: 'Yes. Following completion of the Terminal 2-3 and Terminal 4-TBIT connectors, passengers can walk airside across all nine LAX terminals without exiting TSA security.',
      },
      {
        question: 'Why is LAX one of the most balanced US airline hubs?',
        answer: 'Unlike fortress hubs dominated by a single carrier, Delta, United, American, Alaska, and Southwest all hold substantial market share at LAX, creating stronger fare competition.',
      },
      {
        question: 'What weather condition most frequently delays LAX flights?',
        answer: 'Low coastal marine stratus ceilings and rare Santa Ana easterly wind reversals that require switching away from standard over-ocean west-flow operations.',
      },
    ],
  },
  {
    iata: 'JFK',
    slug: 'jfk',
    icao: 'KJFK',
    fullName: 'John F. Kennedy International Airport',
    shortName: 'New York JFK',
    city: 'New York',
    state: 'NY',
    timezone: 'America/New_York (ET)',
    elevationFt: 13,
    annualPassengersM: '62.5M',
    runwayCount: 4,
    longestRunway: '14,511 ft (13R/31L)',
    runwayConfig: '2 pairs of intersecting parallel runways (04L/22R, 04R/22L and 13L/31R, 13R/31L)',
    terminalSummary: '5 active passenger terminals (Terminals 1, 4, 5, 7, 8) connected landside by the AirTrain JFK loop (major Terminal 1 & 6 redevelopment ongoing)',
    gateCount: 130,
    hubAirlines: ['Delta Air Lines (Hub, T4)', 'JetBlue Airways (Hub, T5)', 'American Airlines (Hub, T8)'],
    slotStatus: 'Level 3 Slot Controlled',
    delayRiskTier: 'High',
    minConnectDomesticMin: 60,
    minConnectIntlMin: 105,
    groundTransit: 'AirTrain JFK to LIRR Jamaica Station (20 min to Penn/Grand Central) or NYC Subway A/E/J/Z',
    altAirports: ['LGA', 'EWR'],
    delayDrivers: [
      'New York TRACON (N90) airspace saturation where JFK, LGA, and EWR share tightly interleaved arrival and departure corridors.',
      'Heavy evening transatlantic departure banks between 17:00 and 22:00 ET producing 30-50 minute taxi-out queues.',
      'Coastal nor-easters, strong northwest crosswinds, and summer afternoon thunderstorms triggering FAA Ground Delay Programs.',
    ],
    tacticalGuidance: [
      'JFK terminals are NOT connected airside: switching between Terminal 4 (Delta), Terminal 5 (JetBlue), and Terminal 8 (American) requires exiting security and riding AirTrain JFK.',
      'For transatlantic departures in the 17:00-21:00 ET peak wave, arrive at least 2.5 to 3 hours early and factor in Van Wyck Expressway traffic or take LIRR + AirTrain.',
      'Check whether your JFK-to-Europe flight is operated by an EU/UK carrier: EU261 and UK261 cash compensation rules apply differently depending on carrier nationality.',
    ],
    faqs: [
      {
        question: 'Are JFK terminals connected behind security?',
        answer: 'No. Each JFK terminal operates its own TSA checkpoints, so changing terminals requires riding the landside AirTrain JFK and clearing security again.',
      },
      {
        question: 'Why is JFK slot-controlled by the FAA?',
        answer: 'Because New York airspace is the most congested in the United States, the FAA caps scheduled hourly runway operations at JFK under Level 3 slot controls to prevent gridlock.',
      },
      {
        question: 'What is the fastest way to reach Manhattan from JFK during rush hour?',
        answer: 'Take AirTrain JFK to Jamaica Station and transfer to the Long Island Rail Road (LIRR) to Penn Station or Grand Central Madison, typically taking 35 to 45 minutes total.',
      },
    ],
  },
  {
    iata: 'LGA',
    slug: 'lga',
    icao: 'KLGA',
    fullName: 'LaGuardia Airport',
    shortName: 'New York LaGuardia',
    city: 'New York',
    state: 'NY',
    timezone: 'America/New_York (ET)',
    elevationFt: 21,
    annualPassengersM: '32.4M',
    runwayCount: 2,
    longestRunway: '7,003 ft (04/22 & 13/31)',
    runwayConfig: '2 intersecting 7,000-ft runways (04/22 and 13/31) with zero parallel independent runway capacity',
    terminalSummary: 'Rebuilt modern terminals: Terminal A (Marine Air), Terminal B (American, United, Southwest, Air Canada), and Terminal C (Delta mega-terminal)',
    gateCount: 72,
    hubAirlines: ['Delta Air Lines (Hub, Terminal C)', 'American Airlines (Hub, Terminal B)'],
    slotStatus: 'Level 3 Slot Controlled',
    delayRiskTier: 'High',
    minConnectDomesticMin: 50,
    minConnectIntlMin: 75,
    groundTransit: 'Free Q70 LaGuardia Link bus to Jackson Heights-Roosevelt Ave subway (E/F/M/R/7) and Woodside LIRR',
    altAirports: ['JFK', 'EWR'],
    delayDrivers: [
      'Intersecting two-runway geometry: any single runway inspection, snow clearing, or wind shift cuts arrival capacity sharply.',
      'Strict 1,500-mile Perimeter Rule (except Saturdays and Denver) concentrating short-haul business shuttles in peak morning and evening hours.',
      'Tight New York TRACON airspace dependency with JFK and EWR when low IFR ceilings drop below 1,000 feet.',
    ],
    tacticalGuidance: [
      'Book early-morning departures (06:00-09:00 ET) out of LGA; by 16:00 ET, minor East Coast weather routinely triggers 60-90 minute FAA Ground Delay Programs.',
      'LGA has no direct rail link, but the free Q70 bus to Woodside LIRR or Jackson Heights subway reliably bypasses Midtown tunnel bottlenecks.',
      'Take advantage of the rebuilt Terminal B and Terminal C layouts, which eliminated legacy gate crowding and shortened TSA wait times.',
    ],
    faqs: [
      {
        question: 'Why are there no nonstop flights from LGA to Los Angeles or San Francisco?',
        answer: 'Port Authority perimeter rules restrict nonstop flights from LaGuardia to destinations within 1,500 statute miles, with exceptions only for Denver and Saturday flights.',
      },
      {
        question: 'Why does LGA get FAA Ground Delay Programs so often?',
        answer: 'LaGuardia operates only two intersecting 7,000-foot runways inside congested New York airspace, leaving minimal buffer when wind shifts or IFR ceilings reduce spacing.',
      },
      {
        question: 'Is there a train to LaGuardia Airport?',
        answer: 'No direct rail station serves LGA, though the free Q70 LaGuardia Link bus connects Terminals B and C to the Woodside LIRR and Jackson Heights subway hub in 10 to 15 minutes.',
      },
    ],
  },
  {
    iata: 'EWR',
    slug: 'ewr',
    icao: 'KEWR',
    fullName: 'Newark Liberty International Airport',
    shortName: 'Newark Liberty',
    city: 'Newark',
    state: 'NJ',
    timezone: 'America/New_York (ET)',
    elevationFt: 18,
    annualPassengersM: '49.1M',
    runwayCount: 3,
    longestRunway: '11,000 ft (04L/22R)',
    runwayConfig: '2 closely spaced parallel north-south runways (04L/22R, 04R/22L) plus 1 crosswind runway (11/29)',
    terminalSummary: '3 terminals: new Terminal A (Air Canada, American, Delta, JetBlue, United), Terminal B (International), and Terminal C (United global hub)',
    gateCount: 121,
    hubAirlines: ['United Airlines (Transatlantic Mega Hub, Terminal C & A)'],
    slotStatus: 'Level 2 Schedule Facilitated',
    delayRiskTier: 'High',
    minConnectDomesticMin: 55,
    minConnectIntlMin: 95,
    groundTransit: 'AirTrain Newark to NJ Transit Northeast Corridor / Amtrak station (25-30 min to NY Penn Station)',
    altAirports: ['JFK', 'LGA', 'PHL'],
    delayDrivers: [
      'Closely spaced parallel runways (950 ft centerline separation) preventing simultaneous independent IFR approaches in low ceilings.',
      'Severe afternoon and evening schedule compression during United Airlines transatlantic departure banks (16:00-21:00 ET).',
      'Airspace staffing constraints and convective weather corridors across Pennsylvania and New Jersey.',
    ],
    tacticalGuidance: [
      'United operates an airside shuttle bus between Terminal C and Terminal A (and B gates) so connecting passengers do not need to re-clear security.',
      'When METAR reports IFR or strong west/northwest winds requiring crosswind Runway 11/29, expect FAA Ground Delay Programs of 45 to 120+ minutes.',
      'For Manhattan access, NJ Transit via AirTrain Newark is typically faster and cheaper than Holland Tunnel rideshares during weekday peaks.',
    ],
    faqs: [
      {
        question: 'Why does Newark (EWR) frequently lead the US in FAA Ground Delay Programs?',
        answer: 'EWR parallel runways are only 950 feet apart, meaning IFR weather cuts arrival rates dramatically while United runs dense hub banks inside congested New York-Philadelphia airspace.',
      },
      {
        question: 'Can you transfer between EWR Terminal A and Terminal C without leaving security?',
        answer: 'Yes. United Airlines operates a dedicated airside shuttle bus connecting Terminal C gates with Terminal A and Terminal B.',
      },
      {
        question: 'How long does NJ Transit take from Newark Airport to New York Penn Station?',
        answer: 'Combining AirTrain Newark with NJ Transit Northeast Corridor trains takes roughly 28 to 35 minutes to reach Midtown Manhattan.',
      },
    ],
  },
  {
    iata: 'LAS',
    slug: 'las',
    icao: 'KLAS',
    fullName: 'Harry Reid International Airport',
    shortName: 'Las Vegas Harry Reid',
    city: 'Las Vegas',
    state: 'NV',
    timezone: 'America/Los_Angeles (PT)',
    elevationFt: 2181,
    annualPassengersM: '57.6M',
    runwayCount: 4,
    longestRunway: '14,515 ft (08L/26R)',
    runwayConfig: '2 intersecting sets of parallel runways (08L/26R, 08R/26L and 01L/19R, 01R/19L)',
    terminalSummary: 'Terminal 1 (Concourses A, B, C) and Terminal 3 (Concourses D, E) linked by automated people mover trams',
    gateCount: 110,
    hubAirlines: ['Southwest Airlines (Mega Base)', 'Spirit Airlines (Base)', 'Allegiant Air (HQ)', 'Frontier Airlines'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Moderate',
    minConnectDomesticMin: 45,
    minConnectIntlMin: 80,
    groundTransit: 'RTC Centennial Express (CX) & Deuce bus routes; 10-15 min taxi/rideshare to the Las Vegas Strip',
    altAirports: ['LAX', 'ONT', 'PHX'],
    delayDrivers: [
      'Strong desert crosswinds and sudden gust fronts forcing runway swaps from primary east-west (26L/26R) to north-south (19L/19R).',
      'Extreme summer heat (105-115 F) creating high density altitude, payload restrictions, and extended climb profiles.',
      'Weekend and major convention departure spikes (Sunday afternoons and Monday mornings) saturating TSA checkpoints and gate availability.',
    ],
    tacticalGuidance: [
      'Sunday departures between 10:00 and 16:00 PT see the longest TSA lines at LAS; enroll in TSA PreCheck or arrive 2 hours ahead on convention weekends.',
      'Monitor official METAR wind gusts at LAS: sustained winds above 20 kt frequently trigger FAA arrival rate reductions.',
      'Concourse D is served by automated trams from both Terminal 1 and Terminal 3, so confirm which terminal hosts your airline bag drop.',
    ],
    faqs: [
      {
        question: 'What causes flight delays at Las Vegas (LAS) when the sky is clear?',
        answer: 'High desert winds and gust fronts frequently force air traffic control to shift runway configurations, reducing hourly arrival capacity even under clear VFR skies.',
      },
      {
        question: 'How far is Harry Reid International Airport from the Las Vegas Strip?',
        answer: 'LAS sits less than 2 miles from the southern end of the Las Vegas Strip, making taxi or rideshare transfers just 10 to 15 minutes in normal traffic.',
      },
      {
        question: 'Does extreme Las Vegas summer heat affect flights?',
        answer: 'Yes. Temperatures above 110 F at 2,181 ft elevation thin the air significantly, occasionally forcing weight restrictions or longer takeoff rolls on Runway 08L/26R.',
      },
    ],
  },
  {
    iata: 'MCO',
    slug: 'mco',
    icao: 'KMCO',
    fullName: 'Orlando International Airport',
    shortName: 'Orlando International',
    city: 'Orlando',
    state: 'FL',
    timezone: 'America/New_York (ET)',
    elevationFt: 96,
    annualPassengersM: '57.7M',
    runwayCount: 4,
    longestRunway: '12,005 ft (18R/36L & 18L/36R)',
    runwayConfig: '4 parallel north-south runways arranged in east and west complexes supporting simultaneous independent arrivals',
    terminalSummary: 'Terminals A & B (4 airside satellites linked by APM trams) plus the new Terminal C (JetBlue & international carriers)',
    gateCount: 129,
    hubAirlines: ['Southwest Airlines (Major Base)', 'JetBlue Airways (Focus City, Terminal C)', 'Frontier Airlines', 'Spirit Airlines'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Elevated',
    minConnectDomesticMin: 50,
    minConnectIntlMin: 85,
    groundTransit: 'Brightline high-speed intercity rail directly inside Terminal C (to Miami/West Palm Beach) and Lynx local buses',
    altAirports: ['SFB', 'TPA', 'DAB'],
    delayDrivers: [
      'Daily summer sea-breeze thunderstorms and lightning across Central Florida forcing frequent 15-45 minute ramp closures.',
      'Heavy leisure and family travel volume generating elevated TSA checkpoint wait times during school holidays and weekends.',
      'FAA Jacksonville Center (ZJX) airspace volume bottlenecks along Florida east-coast arrival corridors during winter peak season.',
    ],
    tacticalGuidance: [
      'Use MCO Reserve (free virtual TSA queue booking) during spring break, summer, and holiday weeks to bypass 45+ minute standard security lines.',
      'From June through September, book morning flights departing before 12:00 ET to avoid afternoon lightning ramp holds.',
      'Terminal C connects to Terminals A/B via the automated Terminal Link people mover; allow 15 minutes if transferring between them.',
    ],
    faqs: [
      {
        question: 'Why do afternoon flights at Orlando (MCO) get delayed in summer?',
        answer: 'Central Florida experiences near-daily afternoon convective thunderstorms and lightning strikes within 5 miles of the airfield, which legally require ground crews to clear the ramp.',
      },
      {
        question: 'Does Brightline train connect directly to Orlando Airport?',
        answer: 'Yes. The Brightline Orlando Station is integrated directly into Terminal C, offering intercity rail service to West Palm Beach, Fort Lauderdale, and Miami.',
      },
      {
        question: 'Which airlines operate out of MCO Terminal C?',
        answer: 'JetBlue Airways is the anchor domestic carrier in Terminal C alongside major international airlines including British Airways, Emirates, Aer Lingus, and Lufthansa.',
      },
    ],
  },
  {
    iata: 'MIA',
    slug: 'mia',
    icao: 'KMIA',
    fullName: 'Miami International Airport',
    shortName: 'Miami International',
    city: 'Miami',
    state: 'FL',
    timezone: 'America/New_York (ET)',
    elevationFt: 9,
    annualPassengersM: '52.3M',
    runwayCount: 4,
    longestRunway: '13,016 ft (09/27)',
    runwayConfig: '3 east-west runways (08L/26R, 08R/26L, 09/27) plus 1 diagonal runway (12/30)',
    terminalSummary: 'Horseshoe terminal divided into North (Concourse D), Central (Concourses E, F, G), and South (Concourses H, J)',
    gateCount: 131,
    hubAirlines: ['American Airlines (Latin America Mega Hub, Concourses D & E)', 'LATAM Airlines', 'Avianca'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Elevated',
    minConnectDomesticMin: 55,
    minConnectIntlMin: 105,
    groundTransit: 'MIA Mover automated train to Miami Intermodal Center for Metrorail Orange Line (15 min to Downtown/Brickell) and Tri-Rail',
    altAirports: ['FLL', 'PBI'],
    delayDrivers: [
      'Tropical convective storms, heavy rain bands, and summer lightning ramp closures across South Florida.',
      'Concentrated afternoon and late-evening Latin America and Caribbean arrival banks creating long US Customs queues.',
      'South Florida terminal airspace shared closely with Fort Lauderdale (FLL) and Opa-locka (OPF).',
    ],
    tacticalGuidance: [
      'Concourse D spans over a mile end-to-end; use the rooftop Skytrain inside Concourse D when connecting between low (D1-D15) and high (D45-D60) gates.',
      'For international arrivals into MIA without Global Entry, download the free CBP Mobile Passport Control (MPC) app to cut customs wait times substantially.',
      'Compare Fort Lauderdale (FLL) 25 miles north for domestic point-to-point trips when MIA fares or holiday queues spike.',
    ],
    faqs: [
      {
        question: 'How long should I allow for an international connection at Miami (MIA)?',
        answer: 'Budget at least 105 to 120 minutes for international-to-domestic connections at MIA, especially during afternoon Latin America arrival peaks.',
      },
      {
        question: 'Which airline is the largest carrier at Miami International Airport?',
        answer: 'American Airlines accounts for roughly 60% of MIA passenger traffic, operating its primary Latin America and Caribbean gateway out of Concourses D and E.',
      },
      {
        question: 'How do you get from MIA to downtown Miami by train?',
        answer: 'Ride the free MIA Mover train from Level 3 to the Miami Intermodal Center and board the Metrorail Orange Line, reaching Brickell and Downtown in about 15 to 20 minutes.',
      },
    ],
  },
  {
    iata: 'CLT',
    slug: 'clt',
    icao: 'KCLT',
    fullName: 'Charlotte Douglas International Airport',
    shortName: 'Charlotte Douglas',
    city: 'Charlotte',
    state: 'NC',
    timezone: 'America/New_York (ET)',
    elevationFt: 748,
    annualPassengersM: '53.4M',
    runwayCount: 4,
    longestRunway: '10,000 ft (18C/36C)',
    runwayConfig: '3 parallel north-south runways (18L/36R, 18C/36C, 18R/36L) plus 1 intersecting crosswind runway (05/23)',
    terminalSummary: 'Single main terminal building feeding 5 spoke concourses (A, B, C, D, E), all connected airside on foot',
    gateCount: 114,
    hubAirlines: ['American Airlines (Second Largest Hub, ~90% share)'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Elevated',
    minConnectDomesticMin: 45,
    minConnectIntlMin: 80,
    groundTransit: 'CATS Sprinter Route 5 bus to Uptown Charlotte (20-25 min); rideshare and rental car center adjacent to terminal',
    altAirports: ['GSO', 'GSP', 'RDU'],
    delayDrivers: [
      'Extreme hub-bank peaking: American Airlines schedules tightly packed arrival and departure waves that saturate alleyways and taxiways.',
      'Regional jet ramp congestion around Concourse E, which handles hundreds of daily short-haul departures.',
      'East Coast summer thunderstorms and winter freezing rain systems disrupting Piedmont airspace corridors.',
    ],
    tacticalGuidance: [
      'All five CLT concourses connect airside via walking corridors (no train required), but walking from Concourse A to the far end of Concourse E takes 15-20 minutes.',
      'Avoid 30-35 minute connections at CLT involving Concourse E regional jets; target at least 50-60 minutes for stress-free transfers.',
      'With American Airlines operating roughly 90% of flights, check official FAA status before tight connections because rebooking inventory fills quickly during weather waves.',
    ],
    faqs: [
      {
        question: 'Can you walk between all concourses at Charlotte (CLT)?',
        answer: 'Yes. Concourses A, B, C, D, and E all connect to the central atrium behind security, though walking between Concourse A and the end of Concourse E takes 15 to 20 minutes.',
      },
      {
        question: 'Why does Charlotte Douglas have heavy taxi congestion during peak hours?',
        answer: 'CLT is one of the highest-connecting hubs in the world, with American Airlines running dense 9-bank daily waves across a compact single-terminal apron.',
      },
      {
        question: 'What is a safe minimum connection time at CLT?',
        answer: 'While 35-minute legal connections are sold, booking at least 50 to 60 minutes is strongly recommended if transferring to or from regional flights in Concourse E.',
      },
    ],
  },
  {
    iata: 'SEA',
    slug: 'sea',
    icao: 'KSEA',
    fullName: 'Seattle-Tacoma International Airport',
    shortName: 'Seattle-Tacoma',
    city: 'Seattle',
    state: 'WA',
    timezone: 'America/Los_Angeles (PT)',
    elevationFt: 433,
    annualPassengersM: '50.9M',
    runwayCount: 3,
    longestRunway: '11,901 ft (16L/34R)',
    runwayConfig: '3 closely spaced parallel north-south runways (16L/34R, 16C/34C, 16R/34L)',
    terminalSummary: 'Single Central Terminal with 4 main concourses (A, B, C, D) plus North and South Satellite terminals linked by underground trains',
    gateCount: 90,
    hubAirlines: ['Alaska Airlines (Fortress Hub)', 'Delta Air Lines (Pacific Northwest Hub)'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'Elevated',
    minConnectDomesticMin: 45,
    minConnectIntlMin: 85,
    groundTransit: 'Sound Transit Link 1 Line light rail connected via parking garage skybridge (38 min to Downtown Seattle)',
    altAirports: ['PAE', 'PDX'],
    delayDrivers: [
      'Pacific Northwest marine fog, low MVFR/IFR stratus ceilings, and winter rain reducing closely spaced parallel runway capacity.',
      'Tight airfield footprint (roughly 2,500 acres) creating ramp alley bottlenecks during peak Alaska and Delta departure banks.',
      'Cruise-season summer passenger surges (May through September) straining TSA checkpoints and International Arrivals Facility throughput.',
    ],
    tacticalGuidance: [
      'Use SEA Spot Saver (free TSA checkpoint reservation program) during summer cruise weekends and morning peaks (05:00-08:30 PT).',
      'Watch official METAR flight categories at SEA: frequent fall and winter MVFR/IFR ceilings below 1,500 ft trigger arrival metering.',
      'For northern Puget Sound travelers, Paine Field (PAE) in Everett offers a much smaller, low-congestion Alaska Airlines alternative.',
    ],
    faqs: [
      {
        question: 'Why does Seattle-Tacoma (SEA) experience frequent MVFR and IFR weather?',
        answer: 'Proximity to Puget Sound produces persistent marine layer clouds, morning fog, and autumn-winter rain bands that frequently lower ceilings below VFR minimums.',
      },
      {
        question: 'How do you reach the North and South Satellites at SEA?',
        answer: 'Underground automated train loops connect the main terminal concourses to both the North Satellite (Alaska) and South Satellite (Delta/International) every 2 to 3 minutes.',
      },
      {
        question: 'How long is the Link Light Rail ride from SEA to downtown Seattle?',
        answer: 'The Sound Transit 1 Line departs from SeaTac/Airport Station (a 5-minute walk via skybridge) and reaches Westlake Station in downtown Seattle in about 38 minutes.',
      },
    ],
  },
  {
    iata: 'SFO',
    slug: 'sfo',
    icao: 'KSFO',
    fullName: 'San Francisco International Airport',
    shortName: 'San Francisco International',
    city: 'San Francisco',
    state: 'CA',
    timezone: 'America/Los_Angeles (PT)',
    elevationFt: 13,
    annualPassengersM: '50.2M',
    runwayCount: 4,
    longestRunway: '11,870 ft (10L/28R)',
    runwayConfig: '2 intersecting pairs of ultra-closely spaced parallel runways (28L/28R separated by just 750 ft, intersecting 01L/01R)',
    terminalSummary: '4 terminals arranged in a ring (Terminals 1, 2, 3 Domestic + International Terminal A & G) connected by AirTrain and airside walkways',
    gateCount: 115,
    hubAirlines: ['United Airlines (Transpacific Mega Hub, Terminal 3 & Intl G)', 'Alaska Airlines (Hub, Terminal 1)'],
    slotStatus: 'Level 2 Schedule Facilitated',
    delayRiskTier: 'High',
    minConnectDomesticMin: 50,
    minConnectIntlMin: 90,
    groundTransit: 'BART rapid transit directly inside International Terminal (30 min to Downtown SF) and Caltrain via Millbrae',
    altAirports: ['OAK', 'SJC'],
    delayDrivers: [
      '750-foot parallel runway spacing on 28L/28R: whenever coastal stratus clouds drop below ~3,000 ft, simultaneous visual approaches stop and arrival capacity is cut nearly in half (from ~60 to ~30 aircraft/hr).',
      'Frequent FAA Ground Delay Programs targeting short-haul West Coast flights (LAX, SAN, SEA, LAS) whenever marine layer fog lingers past 10:00 PT.',
      'Winter atmospheric river storms shifting winds to the southeast (19L/19R configuration) and causing prolonged airspace delays.',
    ],
    tacticalGuidance: [
      'If flying into SFO from Los Angeles, San Diego, or Phoenix, check the official SFO METAR ceiling: any BKN or OVC layer below 3,000 ft signals high Ground Delay Program risk.',
      'SFO terminals are now connected airside across Harvey Milk Terminal 1, Terminal 2, Terminal 3, and International Concourses A/G.',
      'During persistent SFO marine-layer GDPs, Oakland (OAK) and San Jose (SJC) across the bay often operate with minimal or zero arrival delays.',
    ],
    faqs: [
      {
        question: 'Why does light fog cause massive flight delays at SFO?',
        answer: 'Runways 28L and 28R are only 750 feet apart, requiring visual separation for side-by-side landings. When low stratus clouds block visual approaches, SFO drops to a single arrival stream, cutting hourly capacity in half.',
      },
      {
        question: 'Which flights get delayed most during an SFO Ground Delay Program?',
        answer: 'Short-haul West Coast flights from California, Oregon, Washington, and Nevada absorb the heaviest EDCT holds, while transpacific and transcontinental long-haul flights are typically exempted.',
      },
      {
        question: 'Is BART connected directly to San Francisco International Airport?',
        answer: 'Yes. The SFO BART station is located inside the International Terminal (Level 3) and reaches downtown San Francisco in roughly 30 minutes.',
      },
    ],
  },
  {
    iata: 'BOS',
    slug: 'bos',
    icao: 'KBOS',
    fullName: 'Boston Logan International Airport',
    shortName: 'Boston Logan',
    city: 'Boston',
    state: 'MA',
    timezone: 'America/New_York (ET)',
    elevationFt: 20,
    annualPassengersM: '40.9M',
    runwayCount: 6,
    longestRunway: '10,083 ft (15R/33L)',
    runwayConfig: '6 intersecting runways including two parallel pairs (04L/22R, 04R/22L and 15L/33R, 15R/33L) plus crosswind 09/27 and unidirectional 14/32',
    terminalSummary: '4 lettered terminals: Terminal A (Delta), Terminal B (American, United, Southwest, Air Canada), Terminal C (JetBlue), Terminal E (International)',
    gateCount: 102,
    hubAirlines: ['Delta Air Lines (Hub, Terminal A & E)', 'JetBlue Airways (Focus City, Terminal C)'],
    slotStatus: 'Unrestricted (Volume Managed)',
    delayRiskTier: 'High',
    minConnectDomesticMin: 50,
    minConnectIntlMin: 90,
    groundTransit: 'Free MBTA Silver Line SL1 bus to South Station (20 min), Blue Line subway via free airport shuttle, and Logan Express buses',
    altAirports: ['PVD', 'MHT'],
    delayDrivers: [
      'Coastal fog, sea breezes, and low IFR ceilings rolling off Massachusetts Bay that restrict intersecting runway operations.',
      'Strong northwest winds and winter nor-easters requiring snow clearing and de-icing queues.',
      'Northeast Corridor airspace congestion shared with New York TRACON (JFK/LGA/EWR) affecting southbound departures.',
    ],
    tacticalGuidance: [
      'Terminals B, C, and E are now connected airside, allowing Delta and JetBlue/international passengers to move between B, C, and E without re-clearing security (Terminal A remains separate).',
      'Take the free MBTA Silver Line SL1 from any terminal to South Station when Sumner or Ted Williams Tunnel traffic backs up.',
      'In winter and spring, check BOS official wind gusts and visibility: onshore northeast winds frequently drop BOS into IFR/LIFR conditions.',
    ],
    faqs: [
      {
        question: 'Which terminals at Boston Logan (BOS) are connected behind security?',
        answer: 'Terminals B, C, and E are connected airside via secure walkways. Terminal A (Delta domestic) is separate and requires a landside walk or shuttle bus.',
      },
      {
        question: 'Why does Boston Logan have 6 runways?',
        answer: 'Situated on a peninsula in Boston Harbor with shifting coastal winds, Logan uses multiple runway orientations so aircraft can land and depart into the wind across seasonal weather patterns.',
      },
      {
        question: 'What is the easiest public transit option from BOS to downtown Boston?',
        answer: 'The MBTA Silver Line SL1 bus is free from all Logan terminals directly to South Station (Red Line and Amtrak), while free Massport shuttles also link to the MBTA Blue Line.',
      },
    ],
  },
];

const CORE_BY_IATA = new Map(AIRPORT_PROFILES.map((a) => [a.iata, a]));

const STATE_TIMEZONES: Record<string, string> = {
  AK: 'America/Anchorage (AKT)',
  HI: 'Pacific/Honolulu (HST)',
  PR: 'America/Puerto_Rico (AST)',
  CA: 'America/Los_Angeles (PT)',
  WA: 'America/Los_Angeles (PT)',
  OR: 'America/Los_Angeles (PT)',
  NV: 'America/Los_Angeles (PT)',
  AZ: 'America/Phoenix (MST)',
  CO: 'America/Denver (MT)',
  UT: 'America/Denver (MT)',
  NM: 'America/Denver (MT)',
  ID: 'America/Boise (MT)',
  MT: 'America/Denver (MT)',
  TX: 'America/Chicago (CT)',
  IL: 'America/Chicago (CT)',
  MN: 'America/Chicago (CT)',
  MO: 'America/Chicago (CT)',
  LA: 'America/Chicago (CT)',
  TN: 'America/Chicago (CT)',
  WI: 'America/Chicago (CT)',
  NE: 'America/Chicago (CT)',
  OK: 'America/Chicago (CT)',
  IA: 'America/Chicago (CT)',
  AL: 'America/Chicago (CT)',
  AR: 'America/Chicago (CT)',
};

function buildAirportProfile(rec: (typeof top100Data.airports)[number]): AirportProfile {
  const core = CORE_BY_IATA.get(rec.iata);
  const enrichment = {
    faaRank: rec.rank,
    hubTier: rec.hubTier,
    annualEnplanementsM: rec.annualEnplanementsM,
    tsaPreCheck: rec.tsaPreCheck,
    clearLane: rec.clearLane,
    globalEntryCenter: rec.globalEntryCenter,
    globalEntryAddress: rec.globalEntryAddress,
    globalEntryHours: rec.globalEntryHours,
    enrollmentOnArrival: rec.enrollmentOnArrival,
    eoaHours: rec.eoaHours,
    eoaLocation: rec.eoaLocation,
    btsOnTime: rec.btsOnTime,
  };

  if (core) {
    return { ...core, ...enrichment };
  }

  const tz = STATE_TIMEZONES[rec.state] || 'America/New_York (ET)';
  const totalPaxEstM = (rec.annualEnplanementsM * 2).toFixed(1) + 'M';
  const riskTier: 'High' | 'Elevated' | 'Moderate' =
    rec.hubTier === 'Large Hub' ? 'Elevated' : 'Moderate';
  const isLarge = rec.hubTier === 'Large Hub';
  const isMedium = rec.hubTier === 'Medium Hub';
  const leadCarrier = rec.dominantAirlines[0] || 'Major U.S. Carriers';

  return {
    iata: rec.iata,
    slug: rec.slug,
    icao: rec.icao,
    fullName: rec.name,
    shortName: rec.city ? `${rec.city} (${rec.iata})` : rec.name,
    city: rec.city || rec.state,
    state: rec.state,
    timezone: tz,
    elevationFt: rec.elevationFt ?? 0,
    annualPassengersM: totalPaxEstM,
    ...enrichment,
    runwayCount: isLarge ? 4 : isMedium ? 3 : 2,
    longestRunway: 'FAA NASR commercial jet runway',
    runwayConfig: `FAA ${rec.hubTier} commercial airfield (${rec.icao}) serving ${rec.city}, ${rec.state}`,
    terminalSummary: `${rec.hubTier} commercial passenger terminal with TSA PreCheck${rec.clearLane ? ' and CLEAR biometric lanes' : ''}${rec.enrollmentOnArrival ? ', plus CBP Global Entry Enrollment on Arrival' : ''}`,
    gateCount: isLarge ? 60 : isMedium ? 32 : 16,
    hubAirlines: rec.dominantAirlines,
    slotStatus: rec.iata === 'DCA' ? 'Level 3 Slot Controlled' : 'Unrestricted (Volume Managed)',
    delayRiskTier: riskTier,
    minConnectDomesticMin: isLarge ? 45 : 35,
    minConnectIntlMin: isLarge ? 80 : 65,
    groundTransit: `Regional transit, rideshare, taxi, and consolidated rental car access serving ${rec.city}, ${rec.state}`,
    altAirports: [],
    delayDrivers: [
      `Downline aircraft and crew propagation from primary ${leadCarrier} hub banks during East Coast or Midwest FAA Ground Delay Programs.`,
      `Local NOAA METAR transitions from VFR to MVFR/IFR ceilings or gusty crosswinds reducing hourly arrival acceptance rates at ${rec.icao}.`,
      `Seasonal holiday and weekend TSA checkpoint peaking across ${rec.hubTier.toLowerCase()} departures (${rec.annualEnplanementsM.toFixed(1)}M annual FAA enplanements).`,
    ],
    tacticalGuidance: [
      `Check ${rec.iata} live NOAA METAR flight category and FAA NAS notices 3 hours before departure to spot emerging Ground Delay Programs early.`,
      `Enroll in TSA PreCheck${rec.clearLane ? ' or use CLEAR lanes available at ' + rec.iata : ''} to shorten peak morning (05:30-08:00) and Sunday afternoon security queues.`,
      rec.enrollmentOnArrival
        ? `Conditionally approved Global Entry applicants arriving internationally at ${rec.iata} can complete walk-up CBP Enrollment on Arrival (EoA) without an appointment.`
        : `Verify checked bag fees (now $45 standard across major U.S. carriers) and carry-on sizing on our Airline Baggage Fees hub before arriving at ${rec.iata}.`,
    ],
    faqs: [
      {
        question: `What is ${rec.iata} (${rec.name}) FAA enplanement rank and hub classification?`,
        answer: `${rec.name} (${rec.iata} / ${rec.icao}) ranks #${rec.rank} among the busiest U.S. commercial airports with approximately ${rec.annualEnplanementsM.toFixed(1)} million annual FAA enplanements, classified as a ${rec.hubTier}.`,
      },
      {
        question: `Does ${rec.iata} have TSA PreCheck, CLEAR, and Global Entry?`,
        answer: `${rec.iata} offers TSA PreCheck${rec.clearLane ? ' and CLEAR biometric security lanes' : ' (CLEAR lanes are not currently listed at this airport)'}. ${rec.globalEntryCenter ? `A CBP Global Entry Enrollment Center operates at ${rec.iata}.` : ''}${rec.enrollmentOnArrival ? ` International arrivals can also use CBP Enrollment on Arrival (EoA) at ${rec.iata}.` : ''}`.trim(),
      },
      {
        question: `Which airlines operate the most flights at ${rec.iata}?`,
        answer: `Major commercial carriers serving ${rec.name} (${rec.iata}) include ${rec.dominantAirlines.join(', ')}. Compare current baggage fees and seat pitch across all carriers on FlightQuant.`,
      },
    ],
  };
}

const ALL_AIRPORT_PROFILES: AirportProfile[] = top100Data.airports.map(buildAirportProfile);

export function getAllAirports(): AirportProfile[] {
  return ALL_AIRPORT_PROFILES;
}

export function getAirportBySlug(slug: string): AirportProfile | undefined {
  return ALL_AIRPORT_PROFILES.find((a) => a.slug === slug.toLowerCase());
}

const now = Date.now();
export const FAA = faaStatus(faaData, now);
export const airportReport = (iata: string) => faaStatus(faaData, now, iata);
export const hubs = ALL_AIRPORT_PROFILES.map(hub => weather(metarData, hub, now));
export const measured = hubs.filter(h => h.flightCategory !== 'Unavailable');
export const oldest = [...measured].sort((a,b) => a.stamp.observed - b.stamp.observed)[0];
export const failedStations = measured.filter(h => h.stamp.failed).length;
export const vfr = measured.filter(h => h.flightCategory === 'VFR').length;
export const peak = hubs.filter(h => h.windKt !== null)
  .sort((a,b) => (b.gustKt ?? b.windKt!) - (a.gustKt ?? a.windKt!))[0];
