/* Samples of the screens after the deposit, for people without a link. The same shape the server sends, all invented.
   A press changes only what stands on this phone. */
import { escapeHtml } from '../src/shared/escape-html.js';

const TODAY = '2026-12-27';
const HOME = {
  id: 'MB-00',
  name: 'Nhà phố gần sông Hàn',
  district: 'Hải Châu',
  price: 3600,
  area: 72,
  rooms: 3,
  toilet: 2,
  floors: 2,
  direction: 'Nam',
  frontage: 'Ô tô vào tận nhà',
  furniture: '',
  photos: [],
  isTaken: false,
  isOffered: true,
};
const PAPERS = ['planning', 'title', 'mortgage'].map((id) => ({ id, state: 'done', checkedOn: '2026-12-24' }));
const steps = (list) => list.map(([id, state, day, who]) => ({ id, state, day, who }));
const shared = {
  today: TODAY,
  now: `${TODAY}T10:20`,
  agent: 'Minh',
  papers: PAPERS,
  answers: [],
  otherHomes: [],
  viewing: null,
  offer: null,
  opinion: '',
  freeTimes: [],
  whyNoTimes: '',
  requests: null,
  wishes: {},
  repairs: [],
  handover: null,
  lease: null,
};

export const SAMPLE_VIEWS = {
  buyer: {
    deposit: {
      ...shared,
      role: 'buyer',
      person: 'Cô Lan',
      step: 'signed',
      home: HOME,
      costs: { price: 3600, registration: 18, notary: 2.5, total: 3620.5 },
      deal: steps([
        ['contract', 'done', '2026-12-22', 'both'],
        ['loan', 'working', '2027-01-05', 'bank'],
        ['tax', 'waiting', '2027-01-08', 'company'],
        ['transfer', 'waiting', '2027-01-20', 'taxOffice'],
        ['keys', 'waiting', '2027-01-22', 'both'],
      ]),
    },
    moved: {
      ...shared,
      role: 'buyer',
      person: 'Cô Lan',
      step: 'movedIn',
      home: HOME,
      costs: { price: 3600, registration: 18, notary: 2.5, total: 3620.5 },
      deal: steps([
        ['contract', 'done', '2026-11-20', 'both'],
        ['loan', 'done', '2026-12-01', 'bank'],
        ['tax', 'done', '2026-12-04', 'company'],
        ['transfer', 'done', '2026-12-18', 'taxOffice'],
        ['keys', 'done', '2026-12-26', 'both'],
      ]),
      handover: {
        mark: 'sample',
        seenOn: '',
        items: [
          { name: 'Số điện', value: '1204' },
          { name: 'Số nước', value: '86' },
          { name: 'Chìa khóa', value: '3 chìa, 1 điều khiển cổng' },
          { name: 'Chỗ hỏng có sẵn', value: 'Vết xước cửa phòng ngủ' },
        ],
      },
    },
  },
  renter: {
    moved: {
      ...shared,
      role: 'renter',
      person: 'Chị Mai',
      step: 'movedIn',
      home: { ...HOME, id: 'CT-00', name: 'Căn hộ gần biển', price: 7, area: 38, rooms: 1, toilet: 1, floors: '', direction: 'Đông' },
      papers: PAPERS.slice(1, 2),
      costs: { rent: 7, depositMonths: 1, deposit: 7, moveInTotal: 14, others: [], monthlyTotal: 7, notCounted: [] },
      leaseTerm: '12 tháng',
      deal: steps([
        ['contract', 'done', '2026-02-10', 'both'],
        ['payment', 'done', '2026-02-10', 'customer'],
        ['keys', 'done', '2026-02-12', 'both'],
      ]),
      lease: { end: '2027-02-12', wish: '' },
      repairs: [{ id: 'a', day: '2026-12-20', place: 'machine', state: 'working', doneOn: '', text: 'Máy lạnh chảy nước' }],
    },
  },
  homestay: {
    before: {
      ...shared,
      role: 'homeOwner',
      home: {
        ...HOME,
        id: 'HS-00',
        line: 'Homestay',
        name: 'Nhà 2 phòng gần biển',
        district: 'Sơn Trà',
        price: null,
        step: 'Đã nhận quản lý',
      },
      papers: PAPERS.slice(1, 2),
      openTimes: [],
      viewings: [],
      offers: [],
      opinions: [],
      deal: steps(['contract', 'setup', 'listing', 'keys'].map((id) => [id, 'done', '2026-09-20', 'company'])),
      reports: [
        { month: '2026-11', nights: 18, income: 14.2, costs: 3.15, paidOn: '2026-12-05' },
        { month: '2026-10', nights: 12, income: 9.6, costs: 2.8, paidOn: '2026-11-05' },
      ],
      closedDays: [{ from: '2027-02-05', to: '2027-02-10' }],
    },
  },
};

const PRESSES = {
  confirmHandover: (view) => ({ handover: { ...view.handover, seenOn: TODAY } }),
  answerLease: (view, { wish }) => ({ lease: { ...view.lease, wish } }),
  tellWish: (view, { wish }) => ({ wishes: { ...view.wishes, [wish]: TODAY } }),
  reportRepair: (view, { place, text }) => ({
    repairs: [{ id: String(view.repairs.length), day: TODAY, place, state: 'sent', doneOn: '', text: escapeHtml(text) }, ...view.repairs],
  }),
  closeDays: (view, { from, to }) => ({ closedDays: [...view.closedDays, { from, to }].sort((a, b) => a.from.localeCompare(b.from)) }),
  openDays: (view, { from }) => ({ closedDays: view.closedDays.filter((days) => days.from !== from) }),
};
const PROBLEMS = {
  reportRepair: ({ place, text }) => (!place ? 'Chọn chỗ bị hỏng.' : !text.trim() && 'Kể ngắn chuyện gì đang hỏng.'),
  closeDays: ({ from, to }) => (!from || !to ? 'Chọn ngày bắt đầu và ngày kết thúc.' : to < from && 'Ngày kết thúc phải sau ngày bắt đầu.'),
};

/** { view } after the press, or { error } like the server would answer. */
export function pressSample(view, action, details) {
  const error = PROBLEMS[action]?.(details);
  if (error) return { error };
  return { view: PRESSES[action] ? { ...view, ...PRESSES[action](view, details) } : view };
}
