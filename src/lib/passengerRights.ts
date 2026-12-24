import {EU261_FACTS as eu, UK261_FACTS as uk, US_DOT_REFUND_FACTS as us} from '../data/facts';

export const reviewed = '2026-12-14';
export const since = '2024-05-16';
export const links = {
  dot:'https://www.transportation.gov/individuals/aviation-consumer-protection/refunds',
  refundRule:'https://www.ecfr.gov/current/title-14/chapter-II/subchapter-A/part-260/section-260.6',
  commitments:'https://www.transportation.gov/airconsumer/airline-cancellation-delay-dashboard',
  europe:'https://europa.eu/youreurope/citizens/travel/passenger-rights/air/index_en.htm',
  ukDelay:'https://www.caa.co.uk/air-passengers/travel-problems-and-rights/flight-delays-and-cancellations/delays/',
  ukCancel:'https://www.caa.co.uk/air-passengers/travel-problems-and-rights/flight-delays-and-cancellations/cancellations/',
};
type Inputs = Record<string,string>;
type Result = {scope:string; refund:string; care:string; compensation:string; source:string; url:string};

function number(value:string, distance=false) {
  if(!(distance ? /^\d+(\.\d+)?$/ : /^\d+$/).test(value)) return;
  const n=Number(value);
  if(distance ? n>0 && n<=20016 : Number.isSafeInteger(n)) return n;
}

function refundTiming(x:Inputs){
  if(x.date<'2024-10-28'||x.seller!=='airline'||x.change==='access')return '';
  const trigger=x.choice==='noOffer'?'the cancellation with no offer':
    x.choice==='decline'?'your rejection of the offer':
    x.choice==='waiting'&&x.silence==='departed'?'the departure of the changed or alternative flight without you':
    x.choice==='waiting'&&x.silence==='voucher'?(x.event==='cancel'?
      'the original scheduled departure date of the cancelled flight':'the day the changed flight departed'):'';
  return trigger?' Count from '+trigger+'. Allow '+us.creditCardRefundBusinessDays+
    ' business days for credit card purchases or '+us.otherPaymentRefundCalendarDays+
    ' calendar days for debit cards and other payment methods.':'';
}

function american(x:Inputs):Result {
  const domestic=x.origin==='us' && x.destination==='us';
  const limit=domestic?us.domesticSignificantDelayHours:us.internationalSignificantDelayHours;
  const scheduled=number(x.schedule);
  const earlier=number(x.earlier);
  const coveredByAct=x.event==='cancel' || (scheduled!==undefined && scheduled>=60*limit);
  const qualifies=coveredByAct || ['qualifying','downgrade','stops','access'].includes(x.change) ||
    (earlier!==undefined && earlier>=60*limit);
  let refund='Check the revised schedule and other changes with DOT. An actual arrival delay alone cannot establish this refund.';
  if(x.date<'2024-10-28' && !(coveredByAct && x.seller==='airline'))
    refund='Check the rules in force on your travel date. US requirements took effect in stages in 2024. The May statute covered airline cancellations and qualifying later arrivals. Check which schedule change occurred and who took payment.';
  else if(x.choice==='fly' && x.change==='downgrade')
    refund='Ask for the difference between the original and downgraded fares. Taking the flight changes the full-ticket refund analysis.';
  else if(x.choice==='credit')
    refund='Check whether you affirmatively agreed to credit instead of a refund. Receiving an unsolicited voucher alone does not establish agreement.';
  else if(x.choice==='fly'||x.choice==='reroute')
    refund='You accepted travel or a substitute for the refund. Check the terms before seeking a ticket refund. A cabin downgrade may still justify a fare difference.';
  else if(qualifies){
    const timing=refundTiming(x);
    if(x.choice==='waiting'&&timing)
      refund='If you never accepted a substitute and did not travel, an automatic refund to the original payment method appears due. Save the offer and departure evidence.'+timing;
    else if(x.choice==='waiting'&&x.change==='access'&&x.date>='2024-10-28')
      refund='Notify the airline if you cannot travel because of the accessibility change. Confirm the refund process for you and any companions on the same reservation.';
    else if(!['decline','noOffer'].includes(x.choice)) refund='A qualifying disruption appears possible. Confirm whether you accepted the changed trip, rebooking or credit before counting on a refund.';
    else if(x.seller==='airline') refund='An automatic refund to the original payment method appears due for unused travel. Keep the cancellation notice or proof you declined all alternatives.'+timing;
    else refund='Check the merchant on your payment statement. If a ticket agent took payment, request the unused ticket refund from that agent.';
  } else if(scheduled!==undefined && earlier!==undefined && x.change==='none')
    refund='Below the '+limit+'-hour schedule threshold with no other qualifying change reported. Check your fare terms.';
  if(x.change==='access' && x.date>='2024-10-28' && x.choice==='decline')
    refund+=' Notify the carrier that the accessibility change prevents continuing. Ask about companions on the same reservation who decline to travel without you.';
  return {scope:'US DOT · '+(domestic?'Domestic':'International'),refund,
    care:'Check your airline’s commitments for disruptions within its control. Meals, rooms and rebooking depend on the airline and circumstances.',
    compensation:'Part 260 addresses refunds. It provides no fixed cash award for this delay or cancellation.',
    source:'DOT refund guidance',url:links.dot};
}

// Article 5(1)(c) compares the offer against the original booking.
function cancellationTiming(x:Inputs):string {
  if(x.notice==='early') return 'With at least 14 days’ notice, fixed cancellation compensation generally does not apply.';
  if(x.notice!=='week' && x.notice!=='short')
    return 'Review notice dates, alternative departure and arrival times and the cause. Short notice alone cannot establish an amount.';
  const review='Ask for evidence of the cause and the steps the airline took to avoid cancellation. Timing alone cannot establish a payment.';
  if(x.choice==='noOffer') return 'You reported no rerouting offer. '+review;
  const earlier=number(x.offerEarlier), later=number(x.offerLater);
  const maxEarly=x.notice==='week'?120:60;
  const maxLate=x.notice==='week'?240:120;
  const limits='The offer must leave at most '+maxEarly+' minutes early and reach your destination less than '+maxLate+' minutes late for this exception.';
  if(earlier===undefined || later===undefined || x.choice==='fly')
    return 'Check the written alternative flight offer. '+limits+' '+review;
  if(earlier<=maxEarly && later<maxLate)
    return 'The offered schedule meets both limits, so fixed cancellation compensation may be excluded. '+limits+' If the replacement ran late, keep the actual arrival time for review.';
  const failed=[earlier>maxEarly?'departure':'',later>=maxLate?'arrival':''].filter(Boolean).join(' and ');
  return 'Outside the timing exception for '+failed+'. '+limits+' '+review;
}

function european(x:Inputs,isUK:boolean):Result {
  const rule=isUK?uk:eu;
  const currency=isUK?'GBP':'EUR';
  const money=isUK?uk.compensationGbp:eu.compensationEur;
  const km=number(x.km,true), departure=number(x.departure), arrival=number(x.arrival);
  const withinEU=!isUK && x.origin==='eu' && x.destination==='eu';
  const tier=km===undefined?undefined:km<=rule.shortHaulMaxKm?'short':
    withinEU || km<=rule.mediumHaulMaxKm?'medium':'long';
  const threshold=tier==='short'?eu.dutyOfCareShortHaulHours:tier==='medium'?eu.dutyOfCareMediumHaulHours:eu.dutyOfCareLongHaulHours;
  const cancel=x.event==='cancel';
  const review='Check the airline’s evidence and the regulator’s guidance.';
  let care='Check the expected departure delay and flight distance for care thresholds.';
  const support='Ask about reasonable meals and communication while waiting, plus accommodation and transfers if an overnight stay is necessary.';
  if(cancel) care='If waiting for the earliest rerouting, '+support.toLowerCase();
  else if(tier && departure!==undefined)
    care=departure>=threshold*60 ? support : 'Below the '+threshold+'-hour departure threshold for this distance. Recheck if the wait grows.';
  let refund='Check the expected departure delay. At five hours you may choose to abandon the trip and seek reimbursement for unused travel.';
  if(x.choice==='credit'||x.choice==='reroute'||x.choice==='fly')
    refund='You selected travel or credit. Review the terms before assuming a separate ticket refund is available.';
  else if(cancel) refund='Ask for the choice between reimbursement and rerouting. Document your selection.';
  else if(departure!==undefined) refund=departure>=rule.refundDelayTriggerHours*60 ?
    'If you give up the trip, ask for reimbursement of unused travel.' :
    'The five-hour departure-delay threshold has not been reached.';
  let compensation:string;
  if(cancel) compensation=cancellationTiming(x);
  else if(x.choice!=='fly') compensation='Check actual travel and any replacement flight with the regulator. No standard delay estimate for this selection.';
  else if(arrival===undefined) compensation='Enter the actual arrival delay at the destination to assess compensation.';
  else if(arrival<rule.arrivalDelayTriggerHours*60) compensation='Below the three-hour arrival threshold for fixed delay compensation.';
  else if(x.cause!=='carrier') compensation='The cause needs review. Ask what happened and what reasonable steps the airline took. Ask for evidence before treating a weather report as an exemption.';
  else if(!tier) compensation='Confirm the great-circle distance before estimating a payment.';
  else if(isUK && tier==='long' && arrival===240) compensation='Exactly four hours on a long UK flight needs a boundary check with the CAA before quoting a payment.';
  else {
    const figure=tier==='short'?money.shortHaul:tier==='medium'?money.mediumHaul:
      arrival<rule.longHaulFullDelayHours*60?money.longHaulReduced50Pct:money.longHaulFull;
    compensation=currency+' '+figure+' per passenger may apply on the original flight. '+review;
  }
  return {scope:isUK?'UK261':'EU261',care,refund,compensation,
    source:isUK?'UK Civil Aviation Authority':'EU passenger rights',url:isUK?(cancel?links.ukCancel:links.ukDelay):links.europe};
}

export function assess(x:Inputs):{notes:string[]; results:Result[]} {
  const notes:string[]=[],results:Result[]=[];
  if(!/^\d{4}-\d\d-\d\d$/.test(x.date)||!Number.isFinite(Date.parse(x.date))||
    new Date(x.date).toISOString().slice(0,10)!==x.date||x.date<since||x.date>reviewed)
    notes.push('Enter a disruption date within the reviewed period. For other dates use the official sources below.');
  if(x.itinerary!=='direct') notes.push(x.itinerary==='connection'
    ? 'For a single booking, collect the full itinerary and delay at the final destination. Check missed-connection coverage in the official guidance.'
    : x.itinerary==='separate' ? 'Assess each ticket separately. Ask the onward carrier about rebooking a missed self-transfer.'
    : 'Confirm the booking type. Packages, special fares and uncertain check-in requirements need individual review.');
  const known=['us','eu','uk','other'];
  if(!known.includes(x.origin)||!known.includes(x.destination)) notes.push('Confirm both airport regions. Special territories and associated countries need separate review.');
  if(!['delay','cancel'].includes(x.event)) notes.push('Select delay or cancellation. Other disruptions need a separate check.');
  if(x.choice==='noOffer' && x.event!=='cancel') notes.push('Select the no-offer option only for a cancellation.');
  if(notes.length) return {notes,results};
  const inbound=x.destination==='eu'||x.destination==='uk';
  const operatorKnown=['eu','uk','other'].includes(x.operator);
  if(inbound&&!operatorKnown) notes.push('Confirm the operating airline’s licence. Additional coverage may apply.');
  if(x.origin==='us'||x.destination==='us') results.push(american(x));
  if(x.origin==='eu'||(x.destination==='eu'&&x.operator==='eu')) results.push(european(x,false));
  if(x.origin==='uk'||(x.destination==='uk'&&['eu','uk'].includes(x.operator))||
    (x.destination==='eu'&&x.operator==='uk')) results.push(european(x,true));
  if(!results.length) notes.push('No clear match under these inputs. Check the regulator for your route and local rights.');
  if(results.length>1) notes.push('More than one rule may apply. Disclose prior payments and check overlap before pursuing a second remedy.');
  if(inbound && x.origin!=='eu' && x.origin!=='uk')
    notes.push('Tell the regulator about any benefits, compensation or assistance already received abroad.');
  return {notes,results};
}
