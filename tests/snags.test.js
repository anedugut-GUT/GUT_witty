/* Small things people stumbled over: the back button, a price written down wrong, and names with "đ". */
import { beforeEach, expect, test, vi } from 'vitest';
import { changePrices, priceFormOf, whyFixed } from '../src/shared/change-prices.js';
import { watchBackButton } from '../src/shared/back-button.js';

vi.mock('../src/shared/frame.js', () => ({ sharedBook: {}, inbox: {} }));
vi.stubGlobal('document', { addEventListener() {} });
const { foldText } = await import('../src/shared/widgets/home-grid.js');

const homeOf = (fields) => ({ id: 'MB-90', line: 'MB', step: 0, price: 4, ownerPrice: 4, floorPrice: 3.8, history: [], ...fields });

test('a wrong price is put right, and the history says who did it and what it was', () => {
  const home = homeOf();
  const { note } = changePrices(home, { ...priceFormOf(home), ownerPrice: '4 tỷ 2', floorPrice: '3,9' }, 'Minh', 'today');
  expect(home).toMatchObject({ price: 4.2, ownerPrice: 4.2, floorPrice: 3.9 });
  expect(note).toBe('Sửa giá bán từ 4 tỷ thành 4,2 tỷ, giá sàn từ 3,8 tỷ thành 3,9 tỷ');
  expect(home.history).toEqual([{ date: 'today', who: 'Minh', text: note }]);
});

test('a rental saved without a rent gets one, and a homestay keeps its own units', () => {
  const rental = homeOf({ line: 'CT', price: 0, ownerPrice: '', rent: '', floorPrice: '' });
  expect(changePrices(rental, priceFormOf(rental), 'Minh', '').problem).toBe('Còn thiếu: Giá thuê một tháng');
  changePrices(rental, { ...priceFormOf(rental), rent: '9tr5' }, 'Minh', '');
  expect(rental).toMatchObject({ rent: 9.5, price: 0.0095 });
  const homestay = homeOf({ line: 'HS', price: 0, ownerPrice: '', nightlyPrice: 0.9, floorPrice: 800 });
  expect(priceFormOf(homestay)).toMatchObject({ nightlyPriceInput: '900', floorPrice: '800' });
  const { note } = changePrices(homestay, { ...priceFormOf(homestay), nightlyPriceInput: '950' }, 'Minh', '');
  expect(homestay).toMatchObject({ nightlyPrice: 0.95, floorPrice: 800, price: 0 });
  expect(note).toBe('Sửa giá một đêm chủ muốn từ 900 nghìn một đêm thành 950 nghìn một đêm');
});

test('nothing is written when the price stays the same or is not clear', () => {
  const home = homeOf();
  expect(changePrices(home, priceFormOf(home), 'Minh', '')).toEqual({ note: '' });
  expect(changePrices(home, { ...priceFormOf(home), floorPrice: '5' }, 'Minh', '').problem).toContain('cao hơn giá bán');
  expect(changePrices(home, { ...priceFormOf(home), ownerPrice: '' }, 'Minh', '').problem).toContain('Giá bán');
  expect(home).toMatchObject({ ownerPrice: 4, floorPrice: 3.8, history: [] });
});

test('an agent changes a price only while the home is new, the owner until there is a deposit', () => {
  const reason = (step, isOwner, hasDeposit = false) => Boolean(whyFixed({ step }, { isOwner, hasDeposit }));
  expect([0, 1, 2, 3, 4].map((step) => reason(step, false))).toEqual([false, true, true, true, true]);
  expect([0, 1, 2, 3, 4].map((step) => reason(step, true))).toEqual([false, false, false, false, true]);
  expect(reason(2, true, true)).toBe(true);
});

test('typing without accents finds names with đ', () => {
  expect(foldText('Anh Đức Thịnh')).toContain(foldText('duc thinh'));
  expect(foldText('Anh Đình Sang')).toContain(foldText('DINH SANG'));
});

/** A browser with a history, as far as the back button needs one. */
function fakeBrowser(first = null) {
  const steps = [first];
  let listener;
  return {
    history: { pushState: (step) => steps.push(step) },
    addEventListener: (_, given) => (listener = given),
    pressBack() {
      if (steps.length === 1) return 'left the website';
      steps.pop();
      listener({ state: steps.at(-1) });
      return 'stayed';
    },
  };
}

test('back closes what is open, step by step, then goes to the roles, and only then leaves', () => {
  const browser = fakeBrowser();
  const open = ['customer', 'sheet'];
  const leave = vi.fn();
  const { arm } = watchBackButton({ browser, askScreen: () => Boolean(open.pop()), leave });
  arm();
  arm(); // every press on the screen asks for it, one step is enough
  expect([browser.pressBack(), open.length]).toEqual(['stayed', 1]);
  expect([browser.pressBack(), open.length]).toEqual(['stayed', 0]);
  expect(browser.pressBack()).toBe('stayed');
  expect(leave).toHaveBeenCalledTimes(1);
  expect(browser.pressBack()).toBe('left the website');
});

test('back also works on a page that was loaded again', () => {
  const browser = fakeBrowser({ extraStep: 5 });
  const askScreen = vi.fn(() => true);
  watchBackButton({ browser, askScreen, leave() {} }).arm();
  browser.pressBack();
  browser.pressBack();
  expect(askScreen).toHaveBeenCalledTimes(2);
});

beforeEach(() => vi.resetModules());
test('back asks once before it throws away what the agent wrote, and a talk under the form of a home stays', async () => {
  const state = { homeForm: null, log: { said: '', signals: [] }, tab: 'customers', current: 'KH-1' };
  const toast = vi.fn();
  vi.doMock('../src/modules/sale/state.js', () => ({ state }));
  vi.doMock('../src/modules/sale/tour.js', () => ({ tour: { step: -1 }, placeTour() {} }));
  vi.doMock('../src/modules/sale/view.js', () => ({ keepText() {}, render() {}, hideToast() {}, toast }));
  const { goBack } = await import('../src/modules/sale/back.js');
  goBack(0);
  expect([state.log, toast.mock.calls.length]).toEqual([null, 0]); // nothing was written, so nothing to ask

  state.log = { said: 'Chị thích căn này', signals: [] };
  state.homeForm = { photos: [], rooms: '3' };
  goBack(10_000);
  expect(state.homeForm).not.toBe(null);
  goBack(11_000);
  expect([state.homeForm, state.log.said]).toEqual([null, 'Chị thích căn này']);
  goBack(11_500);
  expect(state.log).not.toBe(null); // the talk is a new question
  goBack(20_000);
  expect(state.log).not.toBe(null); // too long ago
  goBack(20_500);
  expect(state.log).toBe(null);
  goBack(21_000);
  expect(state.current).toBe(null);
  expect(goBack(22_000)).toBe(false);
});
