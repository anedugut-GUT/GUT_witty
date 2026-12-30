/* What to try next time with a customer, worked out from what the agent wrote down: the stage, the signs, the last words and the mood.
   One line of advice and one short message the agent can send as it is or change. */
import { book, CURRENT_AGENT, stageOf, hasSignal, blockerOf, lastContact } from './state.js';
import { isCallable } from './today.js';
import { pass } from './links.js';
import { homesMessage, matchHomes } from './match-homes.js';
import { toast } from './view.js';

const TITLE = /^(Anh|Chị|Cô|Chú|Bác|Ông|Bà|Em)(?=\s)/;

/* "Chị Ngân" is called "chị", anyone else "anh/chị". */
const titleOf = (customer) => TITLE.exec(customer.name)?.[1].toLowerCase() ?? 'anh/chị';
const capital = (word) => word[0].toUpperCase() + word.slice(1);

function lastQuote(customer) {
  for (let i = customer.hist.length - 1; i >= 0; i--)
    if (customer.hist[i].said && !book.messages.isFromCustomer(customer.hist[i])) return customer.hist[i];
  return null;
}

/** The homes to offer now, or null when this is not the moment: a homestay owner, a deposit, a customer of somebody else. */
export const homesFor = (customer) =>
  customer.line !== 'HS' && stageOf(customer) < 4 && customer.carer === CURRENT_AGENT && isCallable(customer)
    ? matchHomes(customer, book.HOMES, book.visits.isOnOffer)
    : null;

/** Sends the chosen homes to Zalo or copies them. Nothing is sent by itself. */
export async function passHomes(customer) {
  const homes = homesFor(customer)?.homes;
  if (!homes?.length) return;
  const title = titleOf(customer);
  const greeting = `Chào ${title}, em là ${CURRENT_AGENT} bên công ty.`;
  const reply = await pass(
    homesMessage({ greeting, title, homes, priceText: book.homePrice }),
    'Đã chép tin. Dán vào Zalo của khách rồi gửi',
  );
  toast(reply || 'Máy này không chép tự động được');
}

/** { advice, message }. advice says what to aim for this time; message is ready for Zalo. */
export function careSuggestion(customer) {
  const title = titleOf(customer);
  const stage = stageOf(customer);
  const blocker = blockerOf(customer);
  const quote = lastQuote(customer);
  const isRent = customer.line === 'CT';
  const isHomestay = customer.line === 'HS';
  const hello = `Chào ${title}, em là ${CURRENT_AGENT} bên công ty.`;

  if (!lastContact(customer) && homesFor(customer)?.homes.length)
    return {
      advice: 'Khách đã nói muốn gì. Gửi căn ở trên, rồi hẹn giờ đi xem.',
      message: `${hello} Em đã xem điều ${title} cần và chọn được căn trong kho. ${capital(title)} rảnh lúc nào để em gọi 5 phút, rồi hẹn đi xem ạ?`,
    };
  if (!lastContact(customer))
    return {
      advice: 'Giới thiệu mình, rồi hỏi 2 câu: cần nhà khi nào, ngân sách bao nhiêu.',
      message: `${hello} Em thấy ${title} đang tìm nhà. ${capital(title)} rảnh lúc nào để em gọi 5 phút, hỏi nhu cầu rồi gửi căn hợp nhất ạ?`,
    };
  if (stage >= 6)
    return {
      advice: 'Hỏi thăm nhà ở ổn không, rồi xin giới thiệu người quen.',
      message: `${hello} Nhà mình ở có ổn không ${title}? Có gì cần sửa ${title} cứ nhắn em. Nếu bạn bè ${title} cần nhà, ${title} giới thiệu giúp em nhé.`,
    };
  if (stage === 5)
    return {
      advice: isHomestay ? 'Báo chủ nhà việc tháng đầu và ngày nhận chìa khóa.' : 'Hẹn ngày nhận nhà, nhắc giấy tờ cần mang.',
      message: `${hello} Em hẹn ${title} ngày nhận nhà nhé. ${capital(title)} chọn giúp em một ngày trong tuần này ạ.`,
    };
  if (stage === 4)
    return {
      advice: 'Báo bước tiếp theo sau cọc và ngày cụ thể, để khách yên tâm.',
      message: `${hello} Em báo ${title} bước tiếp theo sau khi cọc: em đang hẹn ngày ký. Có ngày em nhắn ${title} liền ạ.`,
    };
  if (blocker && blocker.kind === 'notReady')
    return {
      advice: 'Khách chưa vội. Đừng chào bán, gửi một tin nhẹ rồi hẹn hỏi lại tháng sau.',
      message: `${hello} Em gửi ${title} vài căn mới cho tham khảo, ${title} chưa cần thì cứ để đó. Tháng sau em hỏi thăm lại nhé.`,
    };
  if (blocker && blocker.kind === 'stuck') {
    const said = blocker.detail;
    if (/tiền|vay|đủ/i.test(said))
      return {
        advice: isRent ? 'Khách lo tiền. Gửi 2 căn rẻ hơn cùng khu.' : 'Khách lo tiền. Gửi bảng tính vay và một căn rẻ hơn.',
        message: isRent
          ? `${hello} Em tìm được 2 căn cùng khu mà giá mềm hơn. ${capital(title)} xem thử nhé, ưng căn nào em hẹn xem luôn.`
          : `${hello} Em tính thử khoản vay cho ${title}: trả mỗi tháng bao nhiêu, cần có trước bao nhiêu. Em gửi ${title} xem, kèm một căn giá mềm hơn.`,
      };
    if (/vợ|chồng/i.test(said))
      return {
        advice: 'Hẹn cả hai vợ chồng cùng đi xem, chọn cuối tuần.',
        message: `${hello} Cuối tuần này anh chị cùng đi xem căn được không ạ? Em giữ giờ cho hai người.`,
      };
    if (/xa|biết/i.test(said))
      return {
        advice: 'Gửi video và ảnh căn thật, chỉ đường đi cho khách.',
        message: `${hello} Em gửi ${title} video căn và đường đi từ chỗ ${title} tới. Xem xong thấy được thì em hẹn đi xem nhé.`,
      };
    return {
      advice: `Khách vướng: ${said}. Hỏi đúng chỗ đó trước, chưa chào căn khác.`,
      message: `${hello} Lần trước ${title} có nói còn vướng một chỗ. Em gọi ${title} 5 phút để gỡ giúp được không ạ?`,
    };
  }
  if (blocker && blocker.kind === 'forgotten')
    return {
      advice: 'Lâu rồi chưa hỏi. Hỏi thăm trước, khoan chào bán.',
      message: `${hello} Lâu rồi em chưa hỏi thăm ${title}. ${capital(title)} còn đang tìm nhà không ạ? Có căn mới hợp em gửi ${title} liền.`,
    };
  if (quote && quote.mood === 1)
    return {
      advice: 'Lần trước khách lo. Hỏi khách đang lo điều gì nhất, nghe hết rồi mới gợi ý.',
      message: `${hello} Lần trước em thấy ${title} còn băn khoăn. ${capital(title)} đang lo nhất điều gì, để em tìm cách giúp ạ?`,
    };
  if (!customer.when || !customer.loan)
    return {
      advice: isHomestay
        ? 'Hỏi 2 câu: khi nào giao nhà, muốn giá mấy một đêm.'
        : isRent
          ? 'Hỏi 2 câu: cần nhà khi nào, trả được bao nhiêu một tháng.'
          : 'Hỏi 2 câu: cần nhà khi nào, có cần vay không.',
      message: `${hello} Để em lọc đúng căn cho ${title}: ${title} cần nhà khi nào, và ngân sách khoảng bao nhiêu ạ?`,
    };
  if (hasSignal(customer, 'viewed'))
    return {
      advice: 'Hỏi cảm nhận sau khi xem, rồi hỏi mức giá khách muốn trả.',
      message: `${hello} ${capital(title)} thấy căn hôm trước thế nào ạ? Nếu ưng, ${title} muốn trả khoảng bao nhiêu để em hỏi chủ nhà?`,
    };
  if (hasSignal(customer, 'appointment'))
    return {
      advice: 'Nhắc lịch xem, gửi chỗ gặp.',
      message: `${hello} Em nhắc ${title} lịch xem nhà đã hẹn. Em đón ${title} ở căn nhà nhé.`,
    };
  return {
    advice: 'Khách đã nói nhu cầu. Gửi căn hợp nhất và hẹn đi xem.',
    message: `${hello} Em chọn được căn hợp với ${title}. ${capital(title)} rảnh hôm nào để em hẹn đi xem ạ?`,
  };
}

/** Sends the ready message to Zalo or copies it. Nothing is sent by itself. */
export async function passSuggestion(customer) {
  if (!isCallable(customer)) return;
  const reply = await pass(careSuggestion(customer).message, 'Đã chép tin mẫu. Dán vào Zalo của khách, sửa cho hợp rồi gửi');
  toast(reply || 'Máy này không chép tự động được. Giữ vào tin để chép');
}
