import { formatDay, formatCallback } from './format.js';
import { dialCustomer } from './call.js';
import { quickReplies } from './sheets/chat.js';
import { book, CUSTOMERS, CURRENT_AGENT, colleagues, state, TODAY, currentCustomer, isConnected, screenEl, stageOf } from './state.js';
import { redrawCustomerCards } from './screens/customers.js';
import { isCallable, todayPlan } from './today.js';
import { careSuggestion, passHomes, passSuggestion } from './suggest.js';
import { emptyDraft, fillFromMessage, pressQuick, storyOf } from './sheets/add-customer.js';
import { tour } from './tour.js';
import { askForPrice } from './price-approval.js';
import { readPrice } from '../../shared/price.js';
import { hasPhoneNumber, readPhoneNumber } from './read-message.js';
import { readHomePrices } from '../../shared/home-prices.js';
import { addToFeed, isJustClosed, keepText, render, toast } from './view.js';
import { pass, pressLink } from './links.js';
import { pressCard } from './home-card.js';
import { closeSheet, goBack } from './back.js';
import { changePrices, priceFormOf, whyFixed } from '../../shared/change-prices.js';
import { changeSetting } from '../../shared/display-settings.js';
import { missingCallDate } from './next-call.js';
import { pressReminder } from './reminders.js';
import { dropListening, pressMicrophone } from './voice.js';
import { pressVisit, writePlanningClear } from './visits.js';
import { inbox } from '../../shared/frame.js';
import { homeGrid } from '../../shared/widgets/home-grid.js';
import { shrinkPhoto } from '../../shared/widgets/shrink-photo.js';

var MAX_PHOTOS = 12; // the server refuses more

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  goBack();
});

document.addEventListener('input', function (e) {
  if (e.target.id === 'said') dropListening();
  if (e.target.id !== 'customer-search') return;
  state.query = e.target.value;
  state.showAll = false;
  redrawCustomerCards();
});

document.getElementById('phone').addEventListener('change', function (e) {
  if (e.target.id !== 'photo-input' && e.target.id !== 'more-photos-input') return;
  keepText();
  // Kept here because the person may already be on another screen when the last photo is ready.
  addPhotos(e.target.id === 'photo-input' ? state.homeForm : book.findHome(state.homeId), [].slice.call(e.target.files || []));
});

/* Shows the number to call and writes down who looked at it. */
function callCustomer(customer) {
  if (!customer || customer.carer !== CURRENT_AGENT || !isCallable(customer)) return render();
  if (book.scope.isOwnOnly) {
    dialCustomer(customer);
    return;
  }
  book.viewPhone(customer, CURRENT_AGENT);
  addToFeed(CURRENT_AGENT + ' gọi ' + customer.name, 'Sale ' + CURRENT_AGENT);
  // The full number never shows on the screen: the phone's own dialer gets it. On sample data nothing is dialled.
  if (isConnected()) {
    var dialler = document.createElement('a');
    dialler.href = 'tel:' + customer.phone;
    dialler.click();
    toast('Đang mở cuộc gọi. Gọi xong, bấm "Ghi lại".');
  } else toast('Bản mẫu: trên máy thật, nút này mở cuộc gọi luôn. Gọi xong, bấm "Ghi lại".');
}

/* The number is in the book already. The owner is asked, and the answer never says whose customer it is. */
async function askForCustomer(draft) {
  if (draft.isAsking || draft.isAsked) return;
  draft.isAsking = true;
  render();
  var problem = await parent.requestCustomer(draft.phone.replace(/[^0-9]/g, ''));
  draft.isAsking = false;
  draft.isAsked = !problem;
  keepText();
  toast(problem || 'Đã gửi lời xin tới chủ công ty');
}

/* place: the form of a new home, or a home that is already in the book */
async function addPhotos(place, files) {
  if (!place || !place.photos) return;
  // The stand-in photos make room for the first real photo.
  var real = place.photos.filter(function (photo) {
    return photo.url;
  });
  var room = MAX_PHOTOS - real.length,
    unreadable = 0;
  place.isReadingPhotos = true;
  for (var file of files.slice(0, Math.max(0, room))) {
    try {
      var photo = await shrinkPhoto(file);
      place.photos = place.photos
        .filter(function (other) {
          return other.url;
        })
        .concat(photo);
      keepText();
      render();
    } catch (_) {
      unreadable++;
    }
  }
  place.isReadingPhotos = false;
  if (unreadable) toast('Có ' + unreadable + ' ảnh không đọc được. Chụp lại nhé');
  else if (files.length > room) toast('Mỗi căn tối đa ' + MAX_PHOTOS + ' ảnh');
}

function useMessage() {
  if (!state.add.message.trim()) {
    toast('Dán tin nhắn của khách vào ô trước đã');
    return;
  }
  var isFilled = fillFromMessage();
  render();
  toast(isFilled ? 'Đã điền hộ. Xem lại rồi bấm lưu' : 'Chưa đọc ra gì từ tin này. Bạn gõ giúp số và tên nhé');
}

/* Whoever leaves a number through this link becomes a customer of this agent, without a word typed here. */
function sendOwnLink() {
  var address = parent.location.origin + '/start?agent=' + encodeURIComponent(CURRENT_AGENT);
  pass(
    'Em là ' + CURRENT_AGENT + ' bên công ty. Mình xem nhà và để lại số ở đây giúp em nhé: ' + address,
    'Đã chép tin kèm link của bạn',
  ).then(function (reply) {
    toast(reply || address);
  });
}

/* The phone asks before a page may read what was copied. When it says no, the agent pastes by hand. */
function pasteMessage() {
  var draft = state.add;
  var pasteByHand = function () {
    if (state.add !== draft) return;
    document.getElementById('add-message').focus();
    toast('Giữ ngón tay vào ô rồi chọn Dán');
  };
  if (!navigator.clipboard || !navigator.clipboard.readText) {
    pasteByHand();
    return;
  }
  navigator.clipboard.readText().then(function (copied) {
    if (state.add !== draft) return;
    keepText();
    draft.message = copied.slice(0, 2000);
    useMessage();
  }, pasteByHand);
}

document.getElementById('phone').addEventListener('input', function (e) {
  if (e.target.id !== 'add-message' || e.inputType !== 'insertFromPaste') return;
  keepText();
  useMessage();
});

document.getElementById('phone').addEventListener('click', function (e) {
  var t = e.target.closest(
    '[data-open],[data-tab],[data-filter],[data-act],[data-pick],[data-channel],[data-mood],[data-signal],[data-to],[data-ease],[data-quick-reply],[data-home],[data-sale-home-line],[data-call],[data-callback],[data-dial],[data-section],[data-log-home],[data-choice],[data-consent],[data-quick],[data-visit],[data-link],[data-remind],[data-card],[data-text-size],[data-stop-reason]',
  );
  if (!t) return;
  // The second tap of a quick double tap on "Lưu" lands on whatever lies under the sheet that just closed.
  if (isJustClosed()) return;
  var d = t.dataset;
  keepText();
  if (d.act === 'closebg' && e.target !== t) return;
  if (d.stopReason) {
    state.stop.reason = d.stopReason;
    render();
    return;
  }
  if (d.textSize) {
    changeSetting('textSize', d.textSize);
    render();
    return;
  }
  if (d.card) {
    pressCard(d.card);
    return;
  }
  if (d.remind) {
    pressReminder(d.remind);
    return;
  }
  if (d.link) {
    pressLink(d.link);
    return;
  }
  if (d.visit) {
    pressVisit(d);
    return;
  }
  if (d.section) {
    state.section = state.section === d.section ? '' : d.section;
    render();
    return;
  }
  if (d.dial) {
    state.section = '';
    state.add = null;
    state.current = d.dial;
    state.tab = 'customers';
    screenEl.scrollTop = 0;
    callCustomer(currentCustomer());
    return;
  }
  if (d.open) {
    var owner = CUSTOMERS.filter(function (x) {
      return x.id === d.open;
    })[0];
    if (owner && owner.carer !== CURRENT_AGENT) {
      toast('Khách này do ' + owner.carer + ' chăm. Bạn chỉ xem được khách của mình.');
      return;
    }
    state.add = null;
    state.section = '';
    state.current = d.open;
    state.tab = 'customers';
    screenEl.scrollTop = 0;
  } else if (d.tab) {
    state.tab = d.tab;
    state.current = null;
    state.homeId = null;
  } else if (d.home) {
    state.homeId = d.home;
    state.tab = 'homes';
    state.current = null;
    screenEl.scrollTop = 0;
  } else if ('saleHomeLine' in d) {
    state.homeLine = d.saleHomeLine;
    homeGrid.showAll = false;
  } else if ('call' in d) state.showCompanyHomes = d.call === '1';
  else if (d.callback) state.log.callbackAt = state.log.callbackAt === d.callback ? '' : d.callback;
  else if (d.logHome) state.log.homeId = state.log.homeId === d.logHome ? '' : d.logHome;
  else if (d.consent) state.add.consentChannel = d.consent;
  else if (d.quick) pressQuick(d.quick);
  else if (d.choice) {
    var pair = d.choice.split('|');
    state.homeForm[pair[0]] = pair[1];
  } else if (d.filter) {
    state.filter = d.filter;
    state.showAll = false;
  } else if (d.pick)
    (dropListening(),
      (state.log.id = d.pick),
      (state.log.signals = []),
      (state.log.homeId = state.log.homeSeen = (book.findCustomer(d.pick) || {}).homeId || ''));
  else if (d.channel) state.log.channel = d.channel;
  else if (d.mood) state.log.mood = +d.mood;
  else if (d.signal) {
    var i = state.log.signals.indexOf(d.signal);
    i >= 0 ? state.log.signals.splice(i, 1) : state.log.signals.push(d.signal);
  } else if (d.to) state.to = d.to;
  else if (d.ease) state.log.ces = +d.ease;
  else if (d.quickReply != null) state.chatText = quickReplies(currentCustomer())[+d.quickReply];
  else
    switch (d.act) {
      case 'back':
        state.current = null;
        break;
      case 'add':
        state.add = emptyDraft();
        break;
      case 'demo':
        state.add.phone = '0900000131';
        state.add.name = 'Anh Phong';
        break;
      case 'again':
        state.add = emptyDraft();
        break;
      case 'pasteMessage':
        pasteMessage();
        return;
      case 'ownLink':
        sendOwnLink();
        return;
      case 'readMessage':
        useMessage();
        return;
      case 'moreAboutCustomer':
        state.add.isMoreOpen = !state.add.isMoreOpen;
        break;
      case 'backToForm':
        state.add.samePhone = '';
        state.add.isAsked = false;
        state.add.isMoreOpen = true; // everything that was typed is there to see
        break;
      case 'askForCustomer':
        askForCustomer(state.add);
        return;
      case 'dialled':
        // The phone opens its dialler from this very press. After that the number has no reason to stay.
        setTimeout(function () {
          state.call = null;
          render();
        }, 500);
        return;
      case 'check':
        var phoneDigits = state.add.phone.replace(/[^0-9]/g, '');
        if (!/^0[0-9]{9}$/.test(phoneDigits)) {
          toast('Số điện thoại cần đủ 10 số, bắt đầu bằng 0');
          return;
        }
        state.add.dup =
          CUSTOMERS.filter(function (x) {
            return x.phone === phoneDigits;
          })[0] || null;
        if (state.add.dup) break;
        if (!state.add.name.trim()) {
          toast('Ghi thêm tên khách nhé');
          return;
        }
        if (!state.add.consentChannel) {
          toast('Khách đồng ý cho lưu số chưa? Bấm cách liên lạc khách chọn.');
          return;
        }
        var newCustomer = {
          // Ids of other agents' customers are not known here, so it takes more digits to never meet one.
          id: isConnected()
            ? 'KH-2' + String(Math.random()).slice(2, book.scope.isOwnOnly ? 14 : 7)
            : 'KH-2' + ('00' + CUSTOMERS.length).slice(-3),
          line: state.add.line || 'MB',
          price: 0,
          previousAgents: [],
          phone: phoneDigits,
          name: state.add.name.trim(),
          from: CURRENT_AGENT + ' tự tìm',
          carer: CURRENT_AGENT,
          consent: { channel: state.add.consentChannel, date: TODAY },
          story: storyOf(state.add) || 'Khách mới, chưa nói chuyện lần nào.',
          when: state.add.when,
          // For a renter the book asks "Trả được bao nhiêu?" here, so the budget answers it.
          loan: state.add.line === 'CT' ? state.add.budget : '',
          hist: [
            { date: TODAY, who: 'Hệ thống', channel: 'Tự động', said: '', mood: 0, signals: [], note: CURRENT_AGENT + ' thêm vào sổ' },
          ],
        };
        CUSTOMERS.push(newCustomer);
        // The server alone knows every number. Until it says yes, what was typed is kept.
        if (book.scope.isOwnOnly) state.drafts[newCustomer.id] = state.add;
        state.add = null;
        state.current = newCustomer.id;
        screenEl.scrollTop = 0;
        addToFeed(CURRENT_AGENT + ' thêm khách mới ' + newCustomer.name, 'Sale ' + CURRENT_AGENT);
        toast(book.scope.isOwnOnly ? 'Đang lưu khách mới…' : 'Đã thêm. Khách này ghi tên bạn chăm.');
        return;
      case 'requestCustomer':
        var wanted = state.add ? state.add.dup : currentCustomer();
        wanted.requested = true;
        inbox.lead.push({
          by: CURRENT_AGENT,
          requested: wanted.id,
          text: wanted.name + ' do ' + wanted.carer + ' đang chăm. ' + CURRENT_AGENT + ' xin nhận khách này.',
        });
        addToFeed(CURRENT_AGENT + ' xin nhận ' + wanted.name + ' từ ' + wanted.carer, 'Sale ' + CURRENT_AGENT);
        toast('Đã báo chủ công ty');
        return;
      case 'seen':
        inbox.sale.forEach(function (x) {
          if (x.to === CURRENT_AGENT && !x.seen) {
            x.seen = true;
            addToFeed(CURRENT_AGENT + ' đã đọc: ' + x.text, 'Sale ' + CURRENT_AGENT);
          }
        });
        toast('Chủ công ty biết bạn đã đọc rồi');
        return;
      case 'logout':
        try {
          parent.showLogin();
        } catch (_) {}
        return;
      case 'call':
        callCustomer(currentCustomer());
        return;
      case 'tour':
        state.welcome = false;
        state.add = null;
        state.chat = false;
        state.help = false;
        state.log = null;
        state.hand = false;
        state.current = null;
        state.tab = 'customers';
        state.filter = 'mine';
        tour.step = 0;
        screenEl.scrollTop = 0;
        break;
      case 'help':
        state.help = true;
        break;
      case 'mic':
        pressMicrophone();
        return;
      case 'go':
        state.welcome = false;
        break;
      case 'suggestMessage':
        passSuggestion(currentCustomer());
        return;
      case 'planningClear':
        writePlanningClear(book.findHome(state.log.homeId));
        break;
      case 'sendHomes':
        passHomes(currentCustomer());
        return;
      case 'welcomeNext':
        state.welcomeStep = (state.welcomeStep || 0) + 1;
        break;
      case 'guess':
        state.log.showGuess = true;
        break;
      case 'logMore':
        state.log.showMore = true;
        break;
      case 'log':
        var openCustomer =
          state.tab === 'customers' && state.current
            ? CUSTOMERS.filter(function (x) {
                return x.id === state.current;
              })[0]
            : null;
        if (openCustomer && openCustomer.carer !== CURRENT_AGENT) {
          toast('Khách này do ' + openCustomer.carer + ' chăm, bạn không ghi thay được.');
          return;
        }
        state.log = {
          homeId: '',
          offer: '',
          miss: false,
          callbackAt: '',
          // Only a customer whose page is open is chosen for the agent. From anywhere else they pick, so nobody is written down by mistake.
          id: (openCustomer || {}).id || '',
          channel: 'Gọi',
          said: '',
          mood: 0,
          signals: [],
          when: '',
          loan: '',
          guess: '',
          ces: 0,
          showGuess: false,
        };
        if (
          !CUSTOMERS.some(function (x) {
            return x.carer === CURRENT_AGENT;
          })
        ) {
          state.log = null;
          toast('Bạn chưa có khách nào. Bấm "Thêm khách mới" trước nhé.');
          return;
        }
        state.log.homeId = state.log.homeSeen = (book.findCustomer(state.log.id) || {}).homeId || '';
        break;
      case 'chat':
        state.chat = true;
        state.chatText = '';
        break;
      case 'send':
        var chatCustomer = currentCustomer(),
          m = (state.chatText || '').trim();
        if (!m) {
          toast('Gõ tin hoặc chọn một câu mẫu');
          return;
        }
        chatCustomer.hist.push(book.messages.newMessage(chatCustomer.carer, m, TODAY));
        addToFeed(chatCustomer.carer + ' nhắn ' + chatCustomer.name + ': “' + m + '”', 'Sale ' + chatCustomer.carer);
        state.chatText = '';
        render();
        return;
      case 'close':
      case 'closebg':
        closeSheet();
        break;
      case 'editPrices':
        state.priceForm = priceFormOf(book.findHome(state.homeId));
        break;
      case 'savePrices':
        var pricedHome = book.findHome(state.priceForm.id),
          fixedBecause = whyFixed(pricedHome, { hasDeposit: Boolean(book.depositHolder(pricedHome.id)), isOwner: false }),
          priceChange = fixedBecause ? { problem: fixedBecause } : changePrices(pricedHome, state.priceForm, CURRENT_AGENT, TODAY);
        if (priceChange.problem) {
          toast(priceChange.problem);
          return;
        }
        state.priceForm = null;
        if (priceChange.note) addToFeed(CURRENT_AGENT + ' sửa giá căn ' + pricedHome.name, 'Sale ' + CURRENT_AGENT);
        toast(priceChange.note ? 'Đã sửa giá' : 'Giá vẫn như cũ');
        return;
      case 'askPrice':
        var askedHome = book.findHome(state.log.homeId),
          askedCustomer = book.findCustomer(state.log.id),
          askedCheck = book.depositChecks(askedCustomer, askedHome.id, state.log.offer).find(function (x) {
            return x.priceToApprove;
          });
        if (!askForPrice(askedCustomer, askedHome, askedCheck)) return;
        toast('Đã gửi chủ công ty duyệt. Chưa nhận cọc.');
        return;
      case 'miss':
        state.log.miss = !state.log.miss;
        break;
      case 'addHome':
        state.homeForm = {
          line: book.mainLine(CURRENT_AGENT).id,
          photos: [],
          direction: '',
          rooms: '',
          toilet: '',
          location: '',
          tried: false,
          more: false,
        };
        break;
      case 'addHomeFromLog':
        var loggedCustomer = CUSTOMERS.filter(function (x) {
          return x.id === state.log.id;
        })[0];
        state.homeForm = {
          line: loggedCustomer.line,
          photos: [],
          direction: '',
          rooms: '',
          toilet: '',
          location: '',
          tried: false,
          more: false,
          fromCareLog: true,
        };
        break;
      case 'removePhoto':
        var shownHome = book.findHome(state.homeId),
          mainPhoto = document.querySelector('[data-main-photo]'),
          shownPhoto = shownHome.photos[mainPhoto ? +mainPhoto.dataset.index : 0];
        if (!shownPhoto || !confirm('Bỏ ảnh đang xem khỏi căn này?')) return;
        parent.removePhoto(shownHome, shownPhoto).then(function (problem) {
          toast(problem || 'Đã bỏ ảnh');
        });
        return;
      case 'allCustomers':
        state.showAll = !state.showAll;
        break;
      case 'allHomes':
        state.log.showAllHomes = true;
        break;
      case 'samplePhotos':
        state.homeForm.photos.push({ url: '' }, { url: '' }, { url: '' }, { url: '' });
        break;
      case 'moreFields':
        state.homeForm.more = !state.homeForm.more;
        break;
      case 'geo':
        var cf = state.homeForm,
          noLocation = function () {
            cf.geoMsg = 'Máy không cho lấy vị trí ở bản mẫu này. Bấm "Dùng vị trí mẫu" để thử tiếp.';
            render();
          };
        cf.geoMsg = 'Đang lấy vị trí…';
        render();
        try {
          navigator.geolocation.getCurrentPosition(
            function (p) {
              cf.location =
                p.coords.latitude.toFixed(5) +
                ', ' +
                p.coords.longitude.toFixed(5) +
                ' (sai số khoảng ' +
                Math.round(p.coords.accuracy) +
                ' m)';
              cf.geoMsg = '';
              render();
            },
            noLocation,
            { timeout: 8000, enableHighAccuracy: true },
          );
        } catch (_) {
          noLocation();
        }
        return;
      case 'sampleLocation':
        state.homeForm.location = '10.80160, 106.66520 (vị trí mẫu)';
        state.homeForm.geoMsg = '';
        break;
      case 'saveHome':
        var form = state.homeForm;
        if (form.isReadingPhotos) {
          toast('Đang xử lý ảnh, chờ vài giây rồi bấm lại');
          return;
        }
        form.tried = true;
        var missing = book.missingFields(form);
        var prices = readHomePrices(form);
        if (missing.length || prices.problem) {
          render();
          toast('Chưa lưu được. ' + (missing.length ? 'Còn thiếu: ' + missing.join(', ') : prices.problem));
          return;
        }
        var ownerPhone = readPhoneNumber(form.ownerPhone || '');
        if (form.ownerPhone && !ownerPhone) {
          toast('Số chủ nhà cần đủ 10 số, bắt đầu bằng 0');
          return;
        }
        // The server refuses a number in any other box, because every agent can read those. Said here, the form stays open.
        var boxWithPhone = ['titleHolder', 'viewingHours', 'district', 'name', 'amenities', 'deposit', 'leaseTerm'].find(function (field) {
          return hasPhoneNumber(form[field] || '');
        });
        if (boxWithPhone) {
          toast('Chưa lưu: có số điện thoại nằm sai chỗ. Ghi số vào ô "Số chủ nhà" nhé');
          return;
        }
        var homeId =
            form.line +
            '-' +
            (isConnected()
              ? String(Math.random()).slice(2, 6)
              : book.HOMES.filter(function (x) {
                  return x.line === form.line;
                }).length + 1),
          homeName =
            form.name || (form.line === 'MB' ? 'Nhà bán' : form.line === 'CT' ? 'Căn cho thuê' : 'Homestay') + ' · ghi ' + formatDay(TODAY),
          num = function (v) {
            var n = parseFloat(String(v || '').replace(',', '.'));
            return n > 0 ? n : '';
          };
        var newHome = {
          id: homeId,
          line: form.line,
          price: form.line === 'MB' ? prices.ownerPrice : form.line === 'CT' ? (prices.rent || 0) / 1000 : 0,
          name: homeName,
          district: (form.district || '').trim(),
          step: 0,
          agent: CURRENT_AGENT,
          recordedBy: CURRENT_AGENT,
          recordedOn: TODAY,
          photos: form.photos.slice(),
          direction: form.direction,
          rooms: form.rooms,
          toilet: form.toilet,
          location: form.location,
          area: num(form.area),
          floors: form.floors || '',
          frontage: form.frontage || '',
          ownerPrice: prices.ownerPrice,
          floorPrice: prices.floorPrice,
          furniture: form.furniture || '',
          papersSeen: form.papersSeen || 'Chưa',
          viewingHours: form.viewingHours || '',
          titleHolder: form.titleHolder || '',
          mortgage: form.mortgage || '',
          rent: prices.rent,
          leaseTerm: form.leaseTerm || '',
          deposit: form.deposit || '',
          beds: form.beds || '',
          nightlyPrice: prices.nightlyPrice,
          amenities: form.amenities || '',
          ownerPhone: ownerPhone,
          history: [{ date: TODAY, who: CURRENT_AGENT, text: 'Ghi căn tại nhà, đủ 5 thông tin' }],
        };
        book.HOMES.push(newHome);
        addToFeed(CURRENT_AGENT + ' ghi căn mới tại nhà: ' + homeName, 'Sale ' + CURRENT_AGENT);
        if (form.fromCareLog && state.log) {
          state.log.homeId = homeId;
          state.homeForm = null;
          toast('Đã lưu căn và gắn vào lần chăm này.');
          return;
        }
        state.homeForm = null;
        state.tab = 'homes';
        state.homeId = homeId;
        state.current = null;
        toast('Đã lưu căn ở bước "Mới ghi". Gửi chủ công ty kiểm giấy tờ nhé.');
        return;
      case 'sendForCheck':
        var checkedHome = book.findHome(state.homeId);
        book.advanceHome(checkedHome, 1, CURRENT_AGENT, 'Gửi chủ công ty kiểm giấy tờ');
        inbox.lead.push({ by: CURRENT_AGENT, text: CURRENT_AGENT + ' nhờ kiểm giấy tờ căn ' + checkedHome.name + '.' });
        addToFeed(CURRENT_AGENT + ' gửi kiểm giấy tờ: ' + checkedHome.name, 'Sale ' + CURRENT_AGENT);
        toast('Đã gửi chủ công ty kiểm giấy tờ');
        return;
      case 'closeHome':
        state.homeId = null;
        break;
      case 'toggleAllHomes':
        state.showAllHomes = !state.showAllHomes;
        break;
      case 'stopCare':
        state.stop = { reason: '' };
        break;
      case 'confirmStop':
        var stopping = currentCustomer(),
          notYet = book.stopped.whyNoStop(stopping, state.stop.reason);
        if (notYet) {
          toast(notYet);
          return;
        }
        stopping.hist.push(book.stopped.stopLine(TODAY, CURRENT_AGENT, state.stop.reason));
        stopping.callbackAt = '';
        addToFeed(CURRENT_AGENT + ' thôi chăm ' + stopping.name + ': ' + state.stop.reason, 'Sale ' + CURRENT_AGENT);
        state.stop = null;
        toast('Đã thôi chăm. Chủ công ty sẽ xem lại');
        return;
      case 'handover':
        state.hand = true;
        state.to = null;
        break;
      case 'confirmHandover':
        var c = book.findCustomer(state.current),
          to = state.to || colleagues(c.carer)[0];
        inbox.lead.push({ by: CURRENT_AGENT, transfer: c.id, to: to, text: CURRENT_AGENT + ' xin chuyển ' + c.name + ' cho ' + to + '.' });
        addToFeed(CURRENT_AGENT + ' xin chuyển ' + c.name + ' cho ' + to, 'Sale ' + CURRENT_AGENT);
        state.hand = false;
        state.to = null;
        toast('Đã gửi chủ công ty duyệt');
        return;
      case 'save':
        var draft = state.log,
          customer = CUSTOMERS.filter(function (x) {
            return x.id === draft.id;
          })[0];
        var callbackText = draft.callbackAt ? formatCallback(draft.callbackAt) : '';
        if (!customer) {
          toast('Chọn khách trước rồi mới ghi');
          return;
        }
        if (customer.carer !== CURRENT_AGENT) {
          toast('Khách này đã giao cho ' + customer.carer + ', bạn không ghi thay được.');
          return;
        }
        if (draft.miss) {
          if (!draft.callbackAt) {
            render();
            var callbackBox = document.getElementById('callback-input');
            if (callbackBox) callbackBox.focus();
            toast('Chọn ngày giờ gọi lại. Khách không nghe máy thì phải hẹn gọi lại.');
            return;
          }
          customer.hist.push({
            date: TODAY,
            who: customer.carer,
            channel: draft.channel,
            said: '',
            mood: 0,
            signals: [],
            miss: true,
            note: 'Không nghe máy' + (callbackText ? ' · hẹn gọi lại ' + callbackText : ''),
          });
          customer.callbackAt = draft.callbackAt || '';
          state.log = null;
          state.current = customer.id;
          state.tab = 'customers';
          addToFeed(
            customer.carer + ' gọi ' + customer.name + ': không nghe máy' + (callbackText ? ', hẹn gọi lại ' + callbackText : ''),
            'Sale ' + customer.carer,
          );
          toast('Đã ghi. Sổ nhắc bạn gọi lại ' + callbackText);
          return;
        }
        if (!draft.said && !draft.signals.length) {
          toast('Ghi khách nói gì, hoặc bấm một điều mới');
          return;
        }
        // The customer moved to another home on their own screen while this sheet was open. The agent did not touch the home, so theirs stands.
        if (draft.homeId === draft.homeSeen && draft.homeSeen !== (customer.homeId || '')) {
          draft.homeId = draft.homeSeen = customer.homeId || '';
          if (draft.offer || draft.signals.length) {
            render();
            toast(customer.name + ' vừa đổi sang ' + book.findHome(draft.homeId).name + '. Xem lại rồi lưu.');
            return;
          }
        }
        var dateProblem = missingCallDate(customer, draft);
        if (dateProblem) {
          render();
          var nextCall = document.getElementById('callback-block');
          if (nextCall) nextCall.scrollIntoView({ block: 'center' });
          toast(dateProblem);
          return;
        }
        var isClosing = draft.signals.indexOf('deposit') >= 0 || draft.signals.indexOf('signed') >= 0;
        if (isClosing) {
          var checks = book.depositChecks(customer, draft.homeId, draft.offer),
            failed = checks.filter(function (x) {
              return !x.ok;
            });
          if (failed.length) {
            render();
            var checkBox = document.getElementById('deposit-checks');
            if (checkBox) checkBox.scrollIntoView({ block: 'center' });
            toast('Chưa lưu: ' + failed[0].text);
            return;
          }
          var priceCheck = checks.filter(function (x) {
            return x.value;
          })[0];
          if (priceCheck) {
            customer.agreedPrice = priceCheck.value;
            customer.price = customer.line === 'MB' ? priceCheck.value : priceCheck.value / 1000;
          }
        }
        customer.callbackAt = draft.callbackAt || '';
        if (draft.homeId && !customer.price && !draft.price) customer.price = book.findHome(draft.homeId).price || 0;
        if (!customer.price && (draft.signals.indexOf('deposit') >= 0 || draft.signals.indexOf('signed') >= 0)) {
          // Only a homestay gets here. The others took the price that was checked against the floor.
          var price = readPrice(draft.price, 'CT');
          if (!price) {
            toast('Ghi tiền khách trả một kỳ ở, ví dụ 8 triệu');
            return;
          }
          customer.price = price / 1000;
        }
        if (customer.story === 'Khách mới, chưa nói chuyện lần nào.')
          customer.story = 'Vào sổ hôm nay, ' + CURRENT_AGENT + ' đã nói chuyện.';
        var before = book.stageName(customer, stageOf(customer)),
          oldScore = book.potentialScore(CURRENT_AGENT);
        customer.hist.push({
          date: TODAY,
          who: customer.carer,
          channel: draft.channel,
          said: draft.said,
          mood: draft.mood,
          signals: draft.signals.slice(),
          guess: draft.guess || '',
          ces: draft.ces || 0,
          note: callbackText ? 'Hẹn gọi lại ' + callbackText : '',
        });
        if (draft.when) customer.when = draft.when;
        if (draft.loan) {
          customer.loan = draft.loan;
          if (
            customer.line === 'MB' &&
            !/^(không|ko|khong)/i.test(draft.loan.trim()) &&
            customer.hist[customer.hist.length - 1].signals.indexOf('loan') < 0
          )
            customer.hist[customer.hist.length - 1].signals.push('loan');
        }
        if (draft.homeId) {
          book.visits.moveToHome(customer, draft.homeId);
          var chosenHome = book.findHome(draft.homeId);
          if (draft.signals.indexOf('appointment') >= 0 || draft.signals.indexOf('viewed') >= 0) {
            if (chosenHome.step >= 2)
              book.advanceHome(
                chosenHome,
                3,
                CURRENT_AGENT,
                customer.line === 'HS'
                  ? CURRENT_AGENT + (draft.signals.indexOf('viewed') >= 0 ? ' đã khảo sát nhà' : ' hẹn khảo sát nhà')
                  : 'Khách của ' + CURRENT_AGENT + (draft.signals.indexOf('viewed') >= 0 ? ' đã xem căn' : ' hẹn xem căn'),
              );
          }
          if (draft.offer)
            chosenHome.history.push({ date: TODAY, who: CURRENT_AGENT, text: 'Khách trả giá: ' + draft.offer + '. Báo lại chủ nhà.' });
          if (draft.signals.indexOf('signed') >= 0)
            book.advanceHome(
              chosenHome,
              4,
              CURRENT_AGENT,
              customer.line === 'HS' ? 'Chủ nhà ký, giao công ty quản lý' : 'Khách ký, căn đã chốt',
            );
        }
        state.log = null;
        state.current = customer.id;
        state.tab = 'customers';
        var after = book.stageName(customer, stageOf(customer));
        addToFeed(
          customer.carer +
            ' ghi lần chăm ' +
            customer.name +
            (draft.said ? ': “' + draft.said + '”' : '') +
            (before !== after ? ' → ' + after : ''),
          'Sale ' + customer.carer,
        );
        if (stageOf(customer) >= 5) book.lockRate(customer);
        if (after === 'Đã ký' && before !== 'Đã ký') {
          toast(
            'Chúc mừng! ' +
              customer.name +
              ' đã ký. Hoa hồng tạm tính của bạn: ' +
              book.formatMoney(book.commissionOf(customer, CURRENT_AGENT)) +
              '. Công ty nhận đủ tiền thì mới chia.',
          );
          return;
        }
        if (book.potentialScore(CURRENT_AGENT) > oldScore) {
          toast('Đã lưu. Bạn vừa đạt thêm một dấu hiệu: ' + book.potentialScore(CURRENT_AGENT) + '/5');
          return;
        }
        var plan = todayPlan(CUSTOMERS);
        toast(
          'Đã lưu. Hôm nay: ' +
            plan.done.length +
            '/' +
            plan.total +
            ' khách. ' +
            (before !== after ? customer.name + ' chuyển sang "' + after + '". ' : '') +
            'Lần sau: ' +
            careSuggestion(customer).advice,
        );
        return;
    }
  render();
});
