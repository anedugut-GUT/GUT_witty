/* The parts that make choosing a home easier, shared by the sample and the real screens:
   the card for the family, the sun, and two homes side by side. */
import { escapeHtml } from '../../shared/escape-html.js';
import { drawHomeCard, sendHomeCard } from '../../shared/widgets/home-card.js';
import { compareHomes } from './compare.js';
import { icon } from './icons.js';
import { amount, chips } from './parts.js';
import { exactMoney } from './rules.js';
import { hasSunView, moveSun, sunBody } from './sun-view.js';

export const newExtras = () => ({ sunSeason: 'now', sunHour: 14, compareWith: 0, card: null });

/** The line "Nắng vào nhà", or nothing for a home whose direction nobody wrote down. today: "2026-12-27". */
export const sunItem = (state, home, today) =>
  hasSunView(home)
    ? [
        {
          id: 'sun',
          iconName: 'compass',
          title: 'Nắng vào nhà lúc mấy giờ',
          detail: 'Kéo thanh giờ để xem nắng chiếu vào đâu',
          body: sunBody(state, { home, today }),
        },
      ]
    : [];

const BETTER_WORDS = { price: 'rẻ hơn', perSquareMetre: 'rẻ hơn', monthly: 'nhẹ hơn', area: 'rộng hơn' };

/** The line "So với căn khác". chooseButton: how to move on to the other home, where that is possible. */
export function comparison(state, { mine, others, isRental, chooseButton = () => '' }) {
  const other = others[state.compareWith] ?? others[0];
  const money = (value) => (value ? exactMoney(value) : 'Chưa ghi giá');
  const rows = compareHomes({ mine, other, loan: state.loan, isRental, money });
  const cell = (row, side) => {
    const isBetter = row.better === side;
    const value = row[side] ? amount(String(row[side])) : '<span class="soft">Chưa ghi</span>';
    return `<td>${value}${isBetter ? `<span class="better">${BETTER_WORDS[row.id] ?? 'nhiều hơn'}</span>` : ''}</td>`;
  };
  const picker =
    others.length > 1
      ? chips(
          others.map((home, index) => ({
            id: `compare-${index}`,
            text: `${home.name} <span class="number">${money(home.price)}</span>`,
            isChosen: home === other,
            data: `data-compare="${index}"`,
          })),
        )
      : '';
  const loanNote =
    isRental || !state.loan
      ? ''
      : `<p class="soft">Tiền vay tính khi có sẵn ${money(state.loan.own)}, trả trong ${state.loan.years} năm.</p>`;
  return [
    {
      id: 'compare',
      iconName: 'map',
      title: 'So với căn khác',
      detail: `${others.length} căn còn trống gần mức giá này`,
      body: `${picker}<table class="compare"><thead><tr><th scope="col">${mine.name}</th><th scope="col">${other.name}</th></tr></thead><tbody>${rows
        .map((row) => `<tr><th colspan="2">${row.name}</th></tr><tr>${cell(row, 'mine')}${cell(row, 'other')}</tr>`)
        .join('')}</tbody></table>${loanNote}${chooseButton(other)}`,
    },
  ];
}

/** card: what stands on the picture. A picture made from older facts is not offered any more. */
export function cardPart(state, card) {
  const isReady = state.card?.facts === JSON.stringify(card);
  return `<div class="card family-card" id="family-card"><h3>Gửi cả nhà cùng xem</h3><p class="soft">Một tấm ảnh có hình nhà, giá và giờ xem. Không có tên, số điện thoại hay link của bạn.</p>
  ${isReady ? `<img src="${state.card.address}" alt="Thiệp căn nhà: ${escapeHtml(`${card.price}, ${card.title}`)}" width="1080" height="1350"><button class="main-button" id="send-card" data-card="send">${icon('message', 22)}Gửi cho gia đình</button>` : '<button class="second-button" id="make-card" data-card="make">Tạo thiệp căn nhà</button>'}</div>`;
}

/** Texts of the server are made safe for HTML. A picture needs them as people read them. */
const SIGNS = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
export const plainText = (text) => String(text).replace(/&(?:amp|lt|gt|quot|#39);/g, (sign) => SIGNS[sign]);

export const isExtra = ({ dataset }) => Boolean(dataset.season || dataset.compare || dataset.card);

/** Handles a press on one of these parts.
    getCard: the card for now. findPhoto: the address of its photo, asked only when it is needed. */
export async function pressExtra({ dataset, id }, { state, frame, focusOn, getCard, findPhoto }) {
  if (dataset.season) state.sunSeason = dataset.season;
  else if (dataset.compare) state.compareWith = +dataset.compare;
  else if (dataset.card === 'make') {
    frame.showReply('Đang vẽ thiệp…', { isLasting: true });
    const card = getCard();
    const blob = await drawHomeCard({ ...card, photo: await findPhoto(card) }).catch(() => null);
    if (!blob) {
      frame.showReply('Máy này chưa vẽ được thiệp. Bạn chụp màn hình rồi gửi nhé.', { isProblem: true });
      return;
    }
    if (state.card) URL.revokeObjectURL(state.card.address);
    state.card = { facts: JSON.stringify(card), blob, address: URL.createObjectURL(blob) };
    frame.showReply('Thiệp xong rồi.');
    frame.bringIntoView('send-card');
    focusOn('send-card');
    return;
  } else if (dataset.card === 'send') {
    const reply = await sendHomeCard(state.card.blob);
    if (reply) frame.showReply(reply);
    focusOn('send-card');
    return;
  }
  frame.showApp({ keepScroll: true });
  focusOn(id);
}

export { moveSun };
