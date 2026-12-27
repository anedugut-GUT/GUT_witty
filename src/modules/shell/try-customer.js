/* "Nhà của tôi" lends somebody from the book to look as. It opens their page through the same kind of link an agent sends.
   So a press there shows up at the agent, and the other way round. Only while the book holds made-up people:
   once staff has to sign in, nobody is lent any more. */
import { standInPictures } from '../../shared/book/stand-in-photos.js';

const SAMPLE_AGENT = 'Minh'; // the agent whose screen the role "Sale" opens
const DEPOSIT_STAGE = 4;
const [ON_OFFER, HAS_VISITORS] = [2, 3]; // steps of a home

/** People to look as: { id, text, role, target }. Kinds nobody in the book fits are left out. */
export function listPeople(book) {
  const isPaid = (customer) => book.stageOf(customer) >= DEPOSIT_STAGE;
  const homeOf = (customer) => book.HOMES.find(({ id }) => id === customer.homeId);
  const first = (list, isRight) => {
    const right = list.filter(isRight);
    return right.find(({ carer, agent }) => (carer ?? agent) === SAMPLE_AGENT) ?? right[0];
  };
  const isOpen = (home) => home && [ON_OFFER, HAS_VISITORS].includes(home.step);
  const looking = first(book.CUSTOMERS, (customer) => customer.line === 'MB' && !isPaid(customer) && isOpen(homeOf(customer)));
  const paid = first(book.CUSTOMERS, (customer) => customer.line === 'MB' && isPaid(customer) && homeOf(customer));
  const renter = first(book.CUSTOMERS, (customer) => customer.line === 'CT' && homeOf(customer));
  return [
    { id: 'looking', text: 'Người mua', role: 'buyer', target: looking },
    { id: 'paid', text: 'Người đã đặt cọc', role: 'buyer', target: paid },
    { id: 'renter', text: 'Người thuê', role: 'renter', target: renter },
  ].filter(({ target }) => target);
}

/** What the customer page shows about somebody to look as: { id, text, name, price, picture, credit }. No name of a person. */
export function describePerson(book, { id, text, target }) {
  const home = book.findHome(target.homeId);
  const real = home.photos?.find(({ url }) => url); // an empty address holds the place of a borrowed picture
  const [borrowed] = standInPictures(home);
  const [url, credit] = real ? [real.smallUrl || real.url, ''] : [borrowed.address, borrowed.credit];
  return { id, text, name: home.name, price: book.homePrice(home), picture: url, credit };
}

/** The path of the customer page with the code of a new link, or an empty text when none could be made. */
export async function openAs({ role, target }) {
  const { address = '' } = await window.makeLink({ role, id: target.id, days: 1 });
  const code = address.split('#')[1];
  return code ? `/customer.html#${code}` : '';
}
