/* A price below the floor goes to the owner of the company first. Until she says yes, no deposit is taken and the customer hears no yes. */
import { priceRequestText, readAskedPrice } from '../../shared/price-request.js';
import { inbox } from '../../shared/frame.js';
import { CURRENT_AGENT } from './state.js';
import { addToFeed } from './view.js';

/** The same price for the same customer and home is asked once. */
export const isWaitingForPrice = (customerId, homeId, price) =>
  inbox.lead.some(
    (request) => !request.done && request.priceFor === customerId && request.to === homeId && readAskedPrice(request.text) === price,
  );

/** check: what book.checkPrice answered. Returns false when there is nothing to ask, or it was asked before. */
export function askForPrice(customer, home, check) {
  if (!check?.priceToApprove || isWaitingForPrice(customer.id, home.id, check.priceToApprove)) return false;
  inbox.lead.push({
    by: CURRENT_AGENT,
    priceFor: customer.id,
    to: home.id,
    text: priceRequestText(CURRENT_AGENT, home, customer, check),
  });
  addToFeed(`${CURRENT_AGENT} xin duyệt giá ${check.priceText} căn ${home.id}`, `Sale ${CURRENT_AGENT}`);
  return true;
}
