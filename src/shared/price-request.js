import { readPrice } from './price.js';

/* An agent asks the owner of the company to accept a price below the floor, after the owner of the home said yes.
   The number is read back from the words, because a saved request has no cell for a price. */
export const priceRequestText = (agent, home, customer, { priceText, floorText }) =>
  `${agent}: chủ nhà ${home.id} đồng ý giá ${priceText} cho ${customer.name}. ${floorText}`;

export const readAskedPrice = (text) => {
  const [, price, unit] = /đồng ý giá ([\d,]+ (tỷ|triệu))/.exec(text) ?? [];
  return price ? readPrice(price, unit === 'tỷ' ? 'MB' : 'CT') : 0;
};
