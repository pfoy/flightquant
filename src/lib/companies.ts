import companiesData from '../data/companies.json';

export interface LiveCompanyFinancials {
  ticker: string;
  cik: string;
  name: string;
  sector: string;
  fiscalYearEnd: string;
  revenueB: number;
  netIncomeB: number;
  operatingCashFlowB: number;
  cashB: number;
  netMarginPct: number | null;
}

export interface CompanyFaq {
  question: string;
  answer: string;
}

export interface CompanyProfile {
  ticker: string;
  slug: string;
  name: string;
  exchange: string;
  hq: string;
  founded: number;
  businessModel: string;
  loyaltyProgram: string;
  hubAirports: string[]; // IATA codes that link to /airports/<code>/ when in our 15 hubs
  fleetOrScale: string;
  revenueDrivers: string[];
  riskFactors: string[];
  unitEconomicsNote: string;
  faqs: CompanyFaq[];
}

export const COMPANY_PROFILES: CompanyProfile[] = [
  {
    ticker: 'DAL',
    slug: 'dal',
    name: 'Delta Air Lines',
    exchange: 'NYSE',
    hq: 'Atlanta, GA',
    founded: 1925,
    businessModel: 'Global US legacy network carrier with high-margin premium cabin, SkyMiles American Express co-brand, and MRO revenue streams',
    loyaltyProgram: 'SkyMiles (American Express co-brand partnership)',
    hubAirports: ['ATL', 'JFK', 'LGA', 'LAX', 'BOS', 'SEA'],
    fleetOrScale: '~980 mainline aircraft (Airbus A350/A330neo/A321neo/A220 + Boeing 767/757/737)',
    revenueDrivers: [
      'Fortress domestic hubs in Atlanta (ATL), Detroit (DTW), Minneapolis-St. Paul (MSP), and Salt Lake City (SLC) supporting industry-leading RASM.',
      'Multi-billion-dollar American Express SkyMiles remuneration providing high-margin, counter-cyclical cash flow.',
      'Premium cabin expansion (Delta One, Premium Select, Comfort+) outpacing main-cabin fare growth.',
    ],
    riskFactors: [
      'Jet fuel price volatility and Trainer refinery crack-spread fluctuations impacting CASM.',
      'Pilot, flight attendant, and maintenance labor inflation compressing non-fuel unit margins (CASM-ex).',
      'Transatlantic seasonal yield swings and corporate travel demand sensitivity during macro slowdowns.',
    ],
    unitEconomicsNote: 'Delta consistently leads US legacy carriers in operating margin and net income by pairing fortress-hub pricing power with high-yield premium seating and SkyMiles co-brand economics.',
    faqs: [
      {
        question: 'How does Delta Air Lines generate higher profit margins than peer US airlines?',
        answer: 'Delta combines fortress-hub market share (especially at ATL) with aggressive premium-cabin monetization and multi-billion-dollar annual remuneration from its American Express SkyMiles partnership.',
      },
      {
        question: 'What are Delta Air Lines largest US hub airports?',
        answer: 'Delta operates its largest global hub at Hartsfield-Jackson Atlanta (ATL) alongside major coastal hubs at New York JFK, LaGuardia (LGA), Boston (BOS), Los Angeles (LAX), and Seattle (SEA).',
      },
      {
        question: 'Where does FlightQuant source Delta (DAL) annual revenue and cash flow?',
        answer: 'All financial metrics on this page are pulled directly from Delta Air Lines audited SEC Form 10-K XBRL filings via SEC EDGAR (CIK 0000027904).',
      },
    ],
  },
  {
    ticker: 'UAL',
    slug: 'ual',
    name: 'United Airlines Holdings',
    exchange: 'NASDAQ',
    hq: 'Chicago, IL',
    founded: 1926,
    businessModel: 'Global US legacy carrier with the largest international widebody network across the Atlantic and Pacific',
    loyaltyProgram: 'MileagePlus (Chase co-brand partnership)',
    hubAirports: ['ORD', 'EWR', 'DEN', 'SFO', 'LAX'],
    fleetOrScale: '~960+ mainline aircraft under United Next narrowbody & Boeing 787 Dreamliner expansion',
    revenueDrivers: [
      'Unmatched US long-haul international reach from coastal gateways at Newark (EWR), San Francisco (SFO), and Washington Dulles (IAD).',
      'United Next upgauging strategy replacing 50-seat regional jets with higher-gauge A321neo and 737 MAX aircraft to lower CASM-ex.',
      'High-yield Polaris business class and Chase MileagePlus co-brand card spend.',
    ],
    riskFactors: [
      'Boeing narrowbody and widebody delivery delays slowing planned capacity upgauging and fleet retirements.',
      'Newark Liberty (EWR) and Chicago O-Hare (ORD) airspace congestion increasing block-time padding and IRROPS costs.',
      'Heavy capital expenditure commitments for new aircraft deliveries.',
    ],
    unitEconomicsNote: 'United balances massive international long-haul stage lengths with domestic gauge growth at DEN and ORD, driving strong operating cash flow generation.',
    faqs: [
      {
        question: 'Which US airports are United Airlines primary hubs?',
        answer: 'United operates major US hubs at Chicago O-Hare (ORD), Newark Liberty (EWR), Denver (DEN), San Francisco (SFO), Houston (IAH), Washington Dulles (IAD), and Los Angeles (LAX).',
      },
      {
        question: 'What is the United Next fleet strategy?',
        answer: 'United Next focuses on increasing average seats per departure using larger Boeing 737 MAX and Airbus A321neo aircraft to spread fixed crew and slot costs over more seats, lowering CASM-ex.',
      },
      {
        question: 'How does United compare to Delta on SEC 10-K revenue?',
        answer: 'United is the second-largest US airline by annual SEC 10-K revenue, trailing Delta slightly while operating the largest US international long-haul network.',
      },
    ],
  },
  {
    ticker: 'AAL',
    slug: 'aal',
    name: 'American Airlines Group',
    exchange: 'NASDAQ',
    hq: 'Fort Worth, TX',
    founded: 1926,
    businessModel: 'High-volume US legacy network carrier with dominant Sunbelt domestic hubs and Latin America gateway scale',
    loyaltyProgram: 'AAdvantage (Citi co-brand partnership)',
    hubAirports: ['DFW', 'CLT', 'MIA', 'ORD', 'LAX', 'JFK', 'LGA'],
    fleetOrScale: '~960+ mainline aircraft plus large regional feed (Envoy, PSA, Piedmont)',
    revenueDrivers: [
      'Mega-hub connectivity at Dallas/Fort Worth (DFW) and Charlotte (CLT) handling massive domestic connecting volumes.',
      'Dominant US-to-Latin America and Caribbean market share anchored by Miami International (MIA).',
      'AAdvantage loyalty program monetization and restructured corporate distribution channels.',
    ],
    riskFactors: [
      'Elevated balance-sheet debt and interest expense carried from prior fleet renewal cycles and pandemic financing.',
      'Lower net profit margin relative to Delta and United, leaving smaller cushion during fuel spikes or fare wars.',
      'High exposure to short-haul Sunbelt domestic fare competition from low-cost carriers.',
    ],
    unitEconomicsNote: 'American generates over $54B in annual revenue but faces thinner net margins than Delta and United due to higher debt service and domestic yield pressure.',
    faqs: [
      {
        question: 'Why is American Airlines net margin lower than Delta and United?',
        answer: 'American carries higher interest expense from its larger debt load and has greater exposure to competitive short-haul domestic markets, compressing net income relative to revenue.',
      },
      {
        question: 'What are American Airlines largest hub airports?',
        answer: 'American Airlines largest hubs are Dallas/Fort Worth (DFW), Charlotte (CLT), Miami (MIA), Chicago O-Hare (ORD), Phoenix (PHX), Philadelphia (PHL), and Los Angeles (LAX).',
      },
      {
        question: 'Which credit card issuer partners with American Airlines AAdvantage?',
        answer: 'Citigroup is the primary US co-brand credit card partner for the AAdvantage frequent flyer program.',
      },
    ],
  },
  {
    ticker: 'LUV',
    slug: 'luv',
    name: 'Southwest Airlines',
    exchange: 'NYSE',
    hq: 'Dallas, TX',
    founded: 1967,
    businessModel: 'Point-to-point US domestic low-cost carrier transitioning to assigned seating, extra-legroom cabins, and red-eye scheduling',
    loyaltyProgram: 'Rapid Rewards (Chase co-brand partnership)',
    hubAirports: ['DEN', 'LAS', 'MCO', 'LAX', 'ATL'],
    fleetOrScale: '~810 all-Boeing 737 single-type fleet (737-700, 737-800, 737 MAX 8)',
    revenueDrivers: [
      'Dense point-to-point network across major US leisure and mid-sized business metros including Denver (DEN), Las Vegas (LAS), and Orlando (MCO).',
      'Commercial transformation introducing assigned seating, extra-legroom sections, and overnight red-eye flights to boost RASM and aircraft utilization.',
      'Single-fleet Boeing 737 standardization simplifying pilot training and maintenance logistics.',
    ],
    riskFactors: [
      '100% dependence on Boeing 737 MAX deliveries and FAA certification timelines for the 737 MAX 7.',
      'Rising union labor contracts eroding Southwest historical CASM cost advantage over legacy carriers.',
      'Execution risk around transitioning loyal customers away from legacy open seating policies.',
    ],
    unitEconomicsNote: 'Southwest maintains a strong cash balance and single-fleet efficiency, though margin recovery depends on monetizing assigned/extra-legroom seating and restoring 737 MAX utilization.',
    faqs: [
      {
        question: 'Does Southwest Airlines still fly only Boeing 737 aircraft?',
        answer: 'Yes. Southwest operates an all-Boeing 737 fleet, which streamlines crew scheduling and maintenance but creates heavy exposure to Boeing production delays.',
      },
      {
        question: 'Which airports are Southwest Airlines largest operating bases?',
        answer: 'While Southwest uses a point-to-point model rather than traditional banked hubs, Denver (DEN), Las Vegas (LAS), Chicago Midway (MDW), Baltimore (BWI), Dallas Love Field (DAL), and Orlando (MCO) are its busiest bases.',
      },
      {
        question: 'Why did Southwest introduce assigned seating and extra-legroom rows?',
        answer: 'Assigned seating and extra-legroom upsells unlock high-margin ancillary revenue per available seat mile (RASM) to offset post-pandemic labor cost inflation.',
      },
    ],
  },
  {
    ticker: 'BKNG',
    slug: 'bkng',
    name: 'Booking Holdings',
    exchange: 'NASDAQ',
    hq: 'Norwalk, CT',
    founded: 1997,
    businessModel: 'Asset-light global online travel agency (OTA) and metasearch portfolio (Booking.com, Priceline, Agoda, KAYAK, OpenTable)',
    loyaltyProgram: 'Booking.com Genius Loyalty Program',
    hubAirports: [],
    fleetOrScale: '3.4M+ reported accommodation properties and 28M+ total listings globally (zero aircraft or hotel ownership)',
    revenueDrivers: [
      'High-margin agency and merchant take-rates across global hotel, alternative accommodation, flight, and rental car bookings.',
      'Direct mobile app bookings and Genius loyalty repeat traffic reducing paid search customer acquisition costs.',
      'Connected Trip strategy bundling flights, ground transport, attractions, and payments on Booking.com.',
    ],
    riskFactors: [
      'European Union Digital Markets Act (DMA) gatekeeper regulations and stricter OTA fee/refund transparency rules.',
      'Performance marketing cost inflation on Google Hotel Ads and metasearch channels.',
      'Competition from direct hotel loyalty programs (Marriott Bonvoy, Hilton Honors) and Airbnb.',
    ],
    unitEconomicsNote: 'Unlike capital-intensive airlines, Booking Holdings converts a large share of revenue into free cash flow and holds substantial balance-sheet liquidity.',
    faqs: [
      {
        question: 'Why does Booking Holdings generate far higher operating cash flow margins than airlines?',
        answer: 'Booking Holdings operates an asset-light marketplace without aircraft, fuel, or real estate capex, collecting commissions and merchant fees on global travel bookings.',
      },
      {
        question: 'Which travel brands are owned by Booking Holdings (BKNG)?',
        answer: 'Booking Holdings owns Booking.com, Priceline, Agoda, KAYAK, and OpenTable.',
      },
      {
        question: 'How big is Booking Holdings cash balance in SEC 10-K filings?',
        answer: 'Booking Holdings maintains one of the largest cash and marketable securities positions in the global travel sector, supporting ongoing share repurchases and platform investment.',
      },
    ],
  },
  {
    ticker: 'CCL',
    slug: 'ccl',
    name: 'Carnival Corporation',
    exchange: 'NYSE',
    hq: 'Miami, FL',
    founded: 1972,
    businessModel: 'World largest multi-brand cruise operator (Carnival Cruise Line, Princess, Holland America, Cunard, AIDA, Costa, P&O, Seabourn)',
    loyaltyProgram: 'VIFP Club / brand-specific cruise loyalty tiers',
    hubAirports: ['MIA', 'MCO', 'SEA'],
    fleetOrScale: '90+ cruise ships across 8 global cruise brands sailing to 700+ ports',
    revenueDrivers: [
      'Record net yields driven by sustained post-2023 cruise demand and value gap versus land-based resorts.',
      'High-margin onboard spending (beverages, Wi-Fi, specialty dining, casinos, shore excursions) plus private island destinations like Celebration Key.',
      'Fleet optimization and refinancing of high-coupon pandemic debt lowering annual interest expense.',
    ],
    riskFactors: [
      'Substantial long-term debt load requiring disciplined free cash flow allocation toward deleveraging.',
      'Marine fuel (bunker/LNG) price fluctuations and tightening IMO / EU ETS maritime carbon regulations.',
      'Geopolitical disruptions forcing itinerary rerouting in the Red Sea or Eastern Mediterranean.',
    ],
    unitEconomicsNote: 'Carnival combines massive passenger scale with strong operating cash flow conversion as higher net yields flow directly into debt reduction and net margin expansion.',
    faqs: [
      {
        question: 'How does Carnival Corporation revenue compare to Royal Caribbean?',
        answer: 'Carnival generates higher total annual revenue than Royal Caribbean due to its larger 90+ ship fleet, while Royal Caribbean achieves a higher net profit margin.',
      },
      {
        question: 'Which US hub airports serve Carnival largest homeports?',
        answer: 'Miami (MIA), Orlando (MCO, serving Port Canaveral), and Seattle (SEA, for Alaska itineraries) are among the busiest air gateways for Carnival cruise passengers.',
      },
      {
        question: 'Why is Carnival fiscal year end November 30?',
        answer: 'Carnival Corporation reports on a fiscal year ending November 30, slightly ahead of the calendar-year December 31 close used by most US travel peers.',
      },
    ],
  },
  {
    ticker: 'MAR',
    slug: 'mar',
    name: 'Marriott International',
    exchange: 'NASDAQ',
    hq: 'Bethesda, MD',
    founded: 1927,
    businessModel: 'Asset-light global hotel franchisor and manager across 30+ brands (Ritz-Carlton, St. Regis, JW Marriott, Westin, Courtyard, Fairfield)',
    loyaltyProgram: 'Marriott Bonvoy (200M+ members; Chase & Amex co-brand cards)',
    hubAirports: [],
    fleetOrScale: '9,000+ properties and 1.65M+ rooms worldwide, predominantly franchised or managed',
    revenueDrivers: [
      'Recurring base management fees, franchise royalties, and incentive management fees tied to system-wide RevPAR.',
      'Marriott Bonvoy credit card branding fees from Chase and American Express scaling with global cardholder spend.',
      'Multi-year international pipeline growth in luxury, midscale (City Express / Four Points Flex), and extended-stay segments.',
    ],
    riskFactors: [
      'Corporate group and business transient RevPAR sensitivity during economic slowdowns.',
      'Greater China hospitality softness offsetting North America and EMEA RevPAR gains.',
      'Owner financing rates slowing new-build hotel construction starts.',
    ],
    unitEconomicsNote: 'Marriott asset-light franchise model requires minimal property capex, producing durable high-single-digit to double-digit net margins on reported gross revenue (which includes cost reimbursements).',
    faqs: [
      {
        question: 'Does Marriott International own most of its hotels?',
        answer: 'No. Marriott operates an asset-light model where third-party real estate owners own nearly all properties and pay Marriott recurring franchise royalties and management fees.',
      },
      {
        question: 'Why is Marriott reported revenue higher than Hilton?',
        answer: 'Marriott has the largest global room count (over 1.65 million rooms) and includes reimbursed property-level operating costs from managed hotels in its GAAP top-line revenue.',
      },
      {
        question: 'How does Marriott Bonvoy contribute to company profits?',
        answer: 'Co-brand credit card fees from Chase and American Express are among Marriott highest-margin revenue streams, growing even when hotel occupancy fluctuates.',
      },
    ],
  },
  {
    ticker: 'RCL',
    slug: 'rcl',
    name: 'Royal Caribbean Group',
    exchange: 'NYSE',
    hq: 'Miami, FL',
    founded: 1968,
    businessModel: 'High-margin global cruise operator (Royal Caribbean International, Celebrity Cruises, Silversea Cruises, plus TUI Cruises JV)',
    loyaltyProgram: 'Crown & Anchor Society / Captain Club (reciprocal status matching)',
    hubAirports: ['MIA', 'MCO', 'SEA'],
    fleetOrScale: '68+ vessels including Icon-class and Oasis-class mega-ships plus Perfect Day at CocoCay',
    revenueDrivers: [
      'Industry-leading net profit margins (~23.8%) propelled by Icon-class and Oasis-class hardware commanding substantial ticket premiums.',
      'Proprietary private destinations (Perfect Day at CocoCay, Royal Beach Club) capturing high-margin shore excursion spend.',
      'Strong pre-cruise onboard booking penetration locking in spend months prior to sailing.',
    ],
    riskFactors: [
      'Multi-billion-dollar shipyard newbuild capex schedules for upcoming Icon and Oasis class deliveries.',
      'Fuel price spikes, maritime emissions compliance costs, and Caribbean hurricane season disruptions.',
      'Consumer discretionary spending sensitivity if household budgets tighten.',
    ],
    unitEconomicsNote: 'Royal Caribbean leads all 12 tracked FlightQuant travel issuers in net profit margin, demonstrating the pricing power of mega-ship hardware and private-island vertical integration.',
    faqs: [
      {
        question: 'Why does Royal Caribbean have the highest profit margin in the travel sector?',
        answer: 'Royal Caribbean pairs high-capacity Icon and Oasis class vessels with strong ticket pricing, pre-cruise onboard spend, and exclusive private island destinations like Perfect Day at CocoCay.',
      },
      {
        question: 'Which cruise brands belong to Royal Caribbean Group (RCL)?',
        answer: 'Royal Caribbean Group owns Royal Caribbean International, Celebrity Cruises, and Silversea Cruises, plus a 50% joint venture stake in TUI Cruises and Hapag-Lloyd Cruises.',
      },
      {
        question: 'How much net income did Royal Caribbean report in its latest SEC 10-K?',
        answer: 'Royal Caribbean reported over $4.2B in annual net income on $17.9B in revenue, translating to a 23.8% net profit margin.',
      },
    ],
  },
  {
    ticker: 'ALK',
    slug: 'alk',
    name: 'Alaska Air Group',
    exchange: 'NYSE',
    hq: 'SeaTac, WA',
    founded: 1932,
    businessModel: 'West Coast and Pacific network airline combining Alaska Airlines and Hawaiian Airlines under a unified operating platform',
    loyaltyProgram: 'Mileage Plan / Atmos Rewards (oneworld alliance + Bank of America co-brand)',
    hubAirports: ['SEA', 'SFO', 'LAX'],
    fleetOrScale: '~400+ aircraft across Alaska (737/E175) and Hawaiian (A330/787/A321neo/717) operations',
    revenueDrivers: [
      'Dominant Pacific Northwest fortress hub at Seattle-Tacoma (SEA) plus expanded Hawaii and long-haul transpacific gateway network via Hawaiian Airlines.',
      'oneworld alliance global connectivity feeding premium international transfer traffic.',
      'High-performing loyalty co-brand card program and premium cabin seat expansion.',
    ],
    riskFactors: [
      'Integration execution costs and labor contract alignment following the Hawaiian Airlines acquisition.',
      'West Coast jet fuel refining premiums and intense fare competition at San Francisco (SFO) and Los Angeles (LAX).',
      'Boeing 737 MAX production constraints affecting narrowbody growth cadence.',
    ],
    unitEconomicsNote: 'Alaska Air Group is scaling from a regional West Coast carrier into a $14B+ transpacific network airline, with near-term net margins reflecting acquisition integration investments.',
    faqs: [
      {
        question: 'What is Alaska Air Group largest hub airport?',
        answer: 'Seattle-Tacoma International Airport (SEA) is Alaska Air Group primary fortress hub, complemented by major operations in Portland (PDX), San Francisco (SFO), Los Angeles (LAX), Anchorage (ANC), and Honolulu (HNL).',
      },
      {
        question: 'How did the Hawaiian Airlines merger change Alaska Air Group?',
        answer: 'Combining Alaska and Hawaiian lifted annual revenue past $14B, added widebody Boeing 787 and Airbus A330 international capability, and solidified market leadership across the US West Coast and Hawaii.',
      },
      {
        question: 'Which global airline alliance is Alaska Airlines part of?',
        answer: 'Alaska Airlines is a member of the oneworld alliance alongside American Airlines, British Airways, Japan Airlines, and Qantas.',
      },
    ],
  },
  {
    ticker: 'ABNB',
    slug: 'abnb',
    name: 'Airbnb',
    exchange: 'NASDAQ',
    hq: 'San Francisco, CA',
    founded: 2008,
    businessModel: 'Two-sided global marketplace for short-term stays, long-term rentals, and local experiences with zero real estate ownership',
    loyaltyProgram: 'Direct brand traffic & Superhost quality tiers',
    hubAirports: [],
    fleetOrScale: '8M+ active listings across 220+ countries and regions worldwide',
    revenueDrivers: [
      'Take-rate service fees collected from both guests and hosts on Gross Booking Value (GBV).',
      'Over 20% net profit margin and high free cash flow conversion supported by float interest income on customer funds held prior to check-in.',
      'International expansion markets (Latin America, Asia-Pacific, Europe) and new services/experiences verticals.',
    ],
    riskFactors: [
      'Municipal short-term rental restrictions and licensing caps in major tourist cities (e.g., New York City, Barcelona).',
      'Competition from Booking.com alternative accommodations and Vrbo.',
      'Gross booking value moderation if Average Daily Rates (ADR) soften in North America.',
    ],
    unitEconomicsNote: 'Airbnb ranks second among all 12 tracked issuers in net profit margin (~20.5%) and generates substantial operating cash flow with zero hotel capex.',
    faqs: [
      {
        question: 'How does Airbnb achieve a 20%+ net profit margin?',
        answer: 'Airbnb operates an asset-light software marketplace with predominantly direct organic traffic, collecting guest and host service fees plus interest income on unearned booking funds.',
      },
      {
        question: 'How does Airbnb cash flow compare to traditional hotel chains?',
        answer: 'Because guests pay upfront before check-in and Airbnb owns no real estate, operating cash flow ($4.65B) significantly exceeds GAAP net income ($2.51B).',
      },
      {
        question: 'What is the biggest regulatory risk for Airbnb?',
        answer: 'Local municipal housing regulations capping short-term rentals or mandating host registration in dense urban markets can restrict supply growth.',
      },
    ],
  },
  {
    ticker: 'HLT',
    slug: 'hlt',
    name: 'Hilton Worldwide',
    exchange: 'NYSE',
    hq: 'McLean, VA',
    founded: 1919,
    businessModel: 'Asset-light global hotel franchisor and manager (Waldorf Astoria, Conrad, Hilton, DoubleTree, Hampton, Home2 Suites, Spark)',
    loyaltyProgram: 'Hilton Honors (200M+ members; American Express co-brand cards)',
    hubAirports: [],
    fleetOrScale: '9,158 properties and 1,351,351 rooms in 143 countries and territories (Dec. 31, 2025)',
    revenueDrivers: [
      'High-margin franchise royalty fees (over 70% of EBITDA) from scale focused-service brands like Hampton, Home2 Suites, and Tru.',
      'Industry-leading net unit growth (6-7% annual room expansion) driven by conversion-friendly brands like Spark by Hilton.',
      'American Express Hilton Honors co-brand credit card licensing fees.',
    ],
    riskFactors: [
      'Sensitivity of system-wide RevPAR to US business transient and leisure lodging cycles.',
      'Elevated commercial real estate interest rates affecting developer construction timelines.',
      'Competition for hotel owner conversions against Marriott and IHG.',
    ],
    unitEconomicsNote: 'Hilton franchise-heavy mix generates higher net margins (~12.1%) than Marriott on reported GAAP revenue while expanding global room count with minimal capital intensity.',
    faqs: [
      {
        question: 'Why is Hilton Worldwide net profit margin higher than Marriott?',
        answer: 'Hilton has a higher concentration of pure franchise royalty contracts relative to managed cost-reimbursement revenue, lifting its GAAP net margin above 12%.',
      },
      {
        question: 'Which Hilton brands drive the most room growth?',
        answer: 'Focused-service and extended-stay brands including Hampton by Hilton, Home2 Suites, Tru, and the conversion brand Spark by Hilton account for the bulk of Hilton development pipeline.',
      },
      {
        question: 'Who is Hilton Honors credit card partner?',
        answer: 'American Express is the exclusive US co-brand credit card issuer for Hilton Honors.',
      },
    ],
  },
  {
    ticker: 'JBLU',
    slug: 'jblu',
    name: 'JetBlue Airways',
    exchange: 'NASDAQ',
    hq: 'Long Island City, NY',
    founded: 1998,
    businessModel: 'Hybrid US low-cost and leisure carrier with Mint lie-flat premium cabins and East Coast focus cities',
    loyaltyProgram: 'TrueBlue (Barclays co-brand partnership)',
    hubAirports: ['JFK', 'BOS', 'MCO', 'EWR', 'LAX'],
    fleetOrScale: '~290 all-Airbus fleet (A321neo/LR, A321, A320, A220-300)',
    revenueDrivers: [
      'High-demand East Coast leisure corridors anchored by New York JFK (Terminal 5), Boston Logan (BOS), Fort Lauderdale (FLL), and Orlando (MCO).',
      'JetForward turnaround plan emphasizing profitable Mint transatlantic/transcon routes, TrueBlue loyalty growth, and retiring older Embraer E190 jets in favor of Airbus A220s.',
      'Differentiated onboard product (free high-speed Fly-Fi, seatback screens, extra standard legroom).',
    ],
    riskFactors: [
      'Pratt & Whitney GTF engine inspections grounding a material share of Airbus A321neo aircraft and inflating unit costs.',
      'Chronic Northeast Corridor airspace congestion at JFK, BOS, and EWR raising operational disruption costs.',
      'Negative net income and tight operating cash flow requiring disciplined capex deferral and debt management.',
    ],
    unitEconomicsNote: 'JetBlue is the only issuer among the 12 tracked travel companies posting negative GAAP net income in its latest 10-K, making GTF engine recovery and JetForward cost cuts critical to restoring profitability.',
    faqs: [
      {
        question: 'Why did JetBlue Airways post a net loss in its recent SEC 10-K?',
        answer: 'JetBlue profitability was pressured by Pratt & Whitney GTF engine groundings reducing available capacity, Northeast airspace congestion costs, and intense domestic leisure fare competition.',
      },
      {
        question: 'What are JetBlue primary focus city airports?',
        answer: 'JetBlue operates its largest focus cities at New York JFK (Terminal 5), Boston Logan (BOS Terminal C), Fort Lauderdale (FLL), Orlando (MCO Terminal C), and San Juan (SJU).',
      },
      {
        question: 'What is JetBlue JetForward strategy?',
        answer: 'JetForward focuses on improving operational reliability, exiting unprofitable routes, expanding Mint and premium TrueBlue products, and deferring aircraft capex to restore operating margins.',
      },
    ],
  },
];

export function getAllCompanyProfiles(): CompanyProfile[] {
  return COMPANY_PROFILES;
}

export function getCompanyProfileBySlug(slug: string): CompanyProfile | undefined {
  return COMPANY_PROFILES.find((c) => c.slug === slug.toLowerCase());
}

export function getLiveCompanyFinancials(ticker: string): LiveCompanyFinancials | undefined {
  return (companiesData.companies as LiveCompanyFinancials[]).find((c) => c.ticker === ticker);
}

export function getAllLiveCompanies(): LiveCompanyFinancials[] {
  return companiesData.companies as LiveCompanyFinancials[];
}

export function getCompaniesUpdatedAt(): string {
  return companiesData.fetchedAt;
}

export function getSectorBenchmarks() {
  return {
    companyCount: companiesData.companyCount,
    combinedRevenueB: companiesData.combinedRevenueB,
    combinedNetIncomeB: companiesData.combinedNetIncomeB,
    usAirlinesRevenueB: companiesData.usAirlinesRevenueB,
  };
}
