/* The company owner wants to see a proposal for her homestays, not a question back. */
import { expect, test, vi } from 'vitest';

vi.mock('../src/shared/frame.js', async () => ({
  sharedBook: (await import('../src/shared/book/index.js')).sharedBook,
  inbox: { sale: [], lead: [] },
}));
vi.mock('../src/modules/owner/view.js', () => ({ toast: () => {} }));
vi.stubGlobal('parent', { FEED: [] });
vi.stubGlobal('document', { addEventListener() {} });
const { sharedBook: book } = await import('../src/shared/book/index.js');
const { homeDetailScreen, lineDetailScreen } = await import('../src/modules/owner/screens/homes.js');
const { customerDetailScreen } = await import('../src/modules/owner/screens/customers.js');

test('the screens about homestays propose what happens each month and ask the owner nothing', () => {
  const home = book.HOMES.find(({ line, step }) => line === 'HS' && step >= 4);
  const customer = book.CUSTOMERS.find((other) => other.line === 'HS' && book.stageOf(other) >= 5);
  for (const screen of [lineDetailScreen('HS'), homeDetailScreen(home.id), customerDetailScreen(customer.id)]) {
    expect(screen).toContain('Nhóm đề xuất, chờ bạn chốt');
    expect(screen).toContain(book.commissionText('HS'));
    expect(screen).not.toMatch(/Cần chủ công ty trả lời|Hoa hồng tính sao/);
  }
});
