/* "Nhà của tôi" lends somebody from the book to look as. It opens their page through the same kind of link an agent sends.
   So a press there shows up at the agent, and the other way round. Only while the book holds made-up people:
   once staff has to sign in, nobody is lent any more. */
import { standInPictures } from '../../shared/book/stand-in-photos.js';

const SAMPLE_AGENT = 'Minh'; // the agent whose screen the role "Sale" opens
const [VIEWED, DEPOSITED, LIVING] = [3, 4, 6]; // stages of a customer
const [ON_OFFER, HAS_VISITORS] = [2, 3]; // steps of a home

/** People to look as, one for every step on the way: { id, text, role, target }. Kinds nobody in the book fits are left out.
    The newest one that fits is taken, and one of the agent of the role "Sale" first, so both sides can be tried together. */
export function listPeople(book) {
  const homeOf = (customer) => book.HOMES.find(({ id }) => id === customer.homeId);
  const isOpen = (home) => home && [ON_OFFER, HAS_VISITORS].includes(home.step);
  const newest = (list, isRight) => {
    const right = list.filter(isRight);
    return right.findLast(({ carer, agent }) => (carer ?? agent) === SAMPLE_AGENT) ?? right.at(-1);
  };
  const buyer = (isRight) =>
    newest(book.CUSTOMERS, (customer) => customer.line === 'MB' && homeOf(customer) && isRight(customer, book.stageOf(customer)));
  const isLooking = (customer, stage) => stage < DEPOSITED && isOpen(homeOf(customer)) && !customer.offerState;
  const hasTime = (customer) => customer.viewingAt && book.visits.hasViewing(customer);
  const isForSale = (home) => home.line === 'MB' && isOpen(home) && Boolean(home.openTimes);
  const hasVisitor = (home) => isForSale(home) && book.CUSTOMERS.some((customer) => customer.homeId === home.id && hasTime(customer));
  const agreed = book.visits.VIEWING_STATES.agreed;
  return [
    {
      id: 'invited',
      text: 'Sale vừa hẹn giờ',
      role: 'buyer',
      target: buyer(
        (customer, stage) => isLooking(customer, stage) && stage < VIEWED && hasTime(customer) && customer.viewingState !== agreed,
      ),
    },
    {
      id: 'booked',
      text: 'Đã hẹn giờ xem',
      role: 'buyer',
      target: buyer(
        (customer, stage) => isLooking(customer, stage) && stage < VIEWED && hasTime(customer) && customer.viewingState === agreed,
      ),
    },
    {
      id: 'looking',
      text: 'Đã xem nhà',
      role: 'buyer',
      target: buyer((customer, stage) => isLooking(customer, stage) && !hasTime(customer)),
    },
    {
      id: 'offering',
      text: 'Đang trả giá',
      role: 'buyer',
      target: buyer((customer, stage) => stage < DEPOSITED && isOpen(homeOf(customer)) && Boolean(customer.offerState)),
    },
    { id: 'paid', text: 'Đã đặt cọc', role: 'buyer', target: buyer((customer, stage) => stage >= DEPOSITED && stage < LIVING) },
    { id: 'living', text: 'Đã nhận nhà', role: 'buyer', target: buyer((customer, stage) => stage >= LIVING) },
    {
      id: 'renter',
      text: 'Người thuê',
      role: 'renter',
      target: newest(book.CUSTOMERS, (customer) => customer.line === 'CT' && homeOf(customer)),
    },
    {
      id: 'homeOwner',
      text: 'Chủ nhà đang bán',
      role: 'homeOwner',
      target: newest(book.HOMES, hasVisitor) ?? newest(book.HOMES, isForSale),
    },
    {
      id: 'homestay',
      text: 'Chủ homestay',
      role: 'homeOwner',
      target: newest(book.HOMES, (home) => home.line === 'HS' && Boolean(home.monthlyReports)),
    },
  ].filter(({ target }) => target);
}

/** What the customer page shows about somebody to look as: { id, text, name, price, picture, credit }. No name of a person. */
export function describePerson(book, { id, text, target }) {
  const home = 'homeId' in target ? book.findHome(target.homeId) : target;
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
