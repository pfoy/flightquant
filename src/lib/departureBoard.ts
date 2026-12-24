import { months, source } from './ontime';
import { getAllAirports } from './airports';
import { departures } from './departures';

import {checkDepartures} from './departureChecks';
import evidence from '../data/departureChecks.json';
import reports from '../data/operatorReports.json';

export const board = departures(months);
export const checked = checkDepartures(evidence.months,months.filter(m=>board?.labels.includes(m.month)),reports.months);
export const reportFor = (code:string,month:string)=>checked.find(r=>r.month===month)?.links[code];
export const profiles = Object.fromEntries(getAllAirports().map(a=>[a.iata,a]));
// FAA commercial service airport directory, CY 2025. Only existing profiles have links.
const names:Record<string,string> = {
  AUS:'Austin-Bergstrom International', BNA:'Nashville International',
  BWI:'Baltimore/Washington International Thurgood Marshall', DAL:'Dallas Love Field',
  DCA:'Ronald Reagan Washington National', DTW:'Detroit Metropolitan Wayne County',
  FLL:'Fort Lauderdale-Hollywood International', IAH:'George Bush Intercontinental Houston',
  MDW:'Chicago Midway International', MSP:'Minneapolis–St. Paul International',
  PDX:'Portland International', PHL:'Philadelphia International', PHX:'Phoenix Sky Harbor International',
  SAN:'San Diego International', SLC:'Salt Lake City International'
};
export const airportLabel=(c:string)=> profiles[c]?.fullName ?? names[c] ?? source.airportCities[c] ?? c;
