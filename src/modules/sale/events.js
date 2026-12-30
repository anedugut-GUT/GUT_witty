import { formatDay, formatCallback } from './format.js';
import { quickReplies } from './sheets/chat.js';
import { book, CUSTOMERS, CURRENT_AGENT, colleagues, state, TODAY, currentCustomer, isConnected, screenEl, stageOf } from './state.js';
import { redrawCustomerCards } from './screens/customers.js';
import { isCallable, todayPlan } from './today.js';
import { careSuggestion, passHomes } from './suggest.js';
import { emptyDraft, fillFromMessage, findByPhone, wholeNumber, pressQuick, storyOf } from './sheets/add-customer.js';
import { tour, placeTour } from './tour.js';
import { askForPrice } from './price-approval.js';
import { readPrice } from '../../shared/price.js';
import { readHomePrices } from './home-prices.js';
import { addToFeed, hideToast, keepText, render, toast } from './view.js';
import { pass, pressLink } from './links.js';
import { pressCard } from './home-card.js';
import { missingCallDate, suggestedCall } from './next-call.js';
import { pressReminder } from './reminders.js';
import { startSave, undoSave } from './undo.js';
import { dropListening, pressMicrophone } from './voice.js';
import { pressVisit, writePlanningClear } from './visits.js';
import { inbox } from '../../shared/frame.js';
import { redrawHomes } from './home-list.js';
import { shrinkPhoto } from '../../shared/widgets/shrink-photo.js';

var MAX_PHOTOS = 12; // the server refuses more

document.addEventListener('keydown', function (e) {
  if (e.key !== 'Escape') return;
  if (tour.step >= 0) {
    tour.step = -1;
    placeTour();
    return;
  }
  if (state.log || state.hand || state.help || state.chat || state.add || state.visitForm || state.sheet) {
    keepText();
    state.chat = false;
    if (state.isChatOnly) state.current = null;
    state.isChatOnly = false;
    state.add = null;
    state.log = null;
    state.hand = false;
    state.help = false;
    state.visitForm = null;
    state.sheet = '';
    render();
  }
});

document.addEventListener('input', function (e) {
  if (e.target.id === 'said') dropListening();
  if (e.target.id === 'add-phone' && findByPhone(e.target.value)) {
    // Told while typing, before the agent fills in the rest for nothing.
    keepText();
    state.add.dup = findByPhone(e.target.value);
    render();
    return;
  }
  if (e.target.id === 'home-search') {
    state.homeQuery = e.target.value;
    state.wholeHomeList = '';
    redrawHomes();
    return;
  }
  if (e.target.id !== 'customer-search') return;
  state.query = e.target.value;
  state.showAll = false;
  redrawCustomerCards();
});

document.getElementById('phone').addEventListener('change', function (e) {
  var filter = e.target.dataset.homeFilter;
  if (filter) {
    if (e.target.value) state.homeFilters[filter] = e.target.value;
    else delete state.homeFilters[filter];
    state.wholeHomeList = '';
    render();
    return;
  }
  if (e.target.id !== 'photo-input' && e.target.id !== 'more-photos-input') return;
  keepText();
  // Kept here because the person may already be on another screen when the last photo is ready.
  addPhotos(e.target.id === 'photo-input' ? state.homeForm : book.findHome(state.homeId), [].slice.call(e.target.files || []));
});

/* A new talk to write down. isAfterCall: the agent just pressed "Gọi", so the channel is known. */
function newTalk(customerId, isAfterCall) {
  var homeId = (book.findCustomer(customerId) || {}).homeId || '';
  return {
    id: customerId,
    isAfterCall: isAfterCall,
    channel: 'Gọi',
    result: '', // 'yes': they talked, 'no': nobody answered
    miss: false,
    callbackAt: '',
    isOtherDay: false,
    isDayChosen: false,
    homeId: homeId,
    homeSeen: homeId,
    offer: '',
    said: '',
    mood: 0,
    signals: [],
    when: '',
    loan: '',
    guess: '',
    ces: 0,
    showGuess: false,
  };
}

/* The day for the next call follows what was written so far, until the agent picks one. */
function suggestDay() {
  var draft = state.log,
    customer = draft && book.findCustomer(draft.id);
  if (customer && draft.result && !draft.isDayChosen) draft.callbackAt = suggestedCall(customer, draft);
}

/* Calls, and opens the sheet to write the talk down, so it is there when the agent comes back from the call. */
function callCustomer(customer) {
  if (!customer || customer.carer !== CURRENT_AGENT || !isCallable(customer)) return render();
  book.viewPhone(customer, CURRENT_AGENT);
  addToFeed(CURRENT_AGENT + ' gọi ' + customer.name, 'Sale ' + CURRENT_AGENT);
  state.log = newTalk(customer.id, true);
  // The full number never shows on the screen: the phone's own dialer gets it. On sample data nothing is dialled.
  if (isConnected()) {
    var dialler = document.createElement('a');
    dialler.href = 'tel:' + customer.phone;
    dialler.click();
    toast('Đang mở cuộc gọi. Gọi xong thì ghi vào đây.');
  } else toast('Bản mẫu: trên máy thật, nút này mở cuộc gọi luôn.');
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

/* The phone asks before a page may read what was copied. When it says no, the agent pastes by hand. */
function pasteMessage() {
  var draft = state.add;
  draft.isPasteOpen = true;
  render();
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
    '[data-open],[data-tab],[data-group],[data-result],[data-write],[data-act],[data-pick],[data-channel],[data-mood],[data-signal],[data-to],[data-ease],[data-quick-reply],[data-home],[data-more-homes],[data-callback],[data-dial],[data-section],[data-log-home],[data-choice],[data-consent],[data-quick],[data-visit],[data-link],[data-remind],[data-card]',
  );
  if (!t) return;
  var d = t.dataset;
  keepText();
  if (d.act === 'closebg' && e.target !== t) return;
  hideToast();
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
    callCustomer(book.findCustomer(d.dial));
    return;
  }
  if (d.open || d.write) {
    var owner = CUSTOMERS.filter(function (x) {
      return x.id === (d.open || d.write);
    })[0];
    if (owner && owner.carer !== CURRENT_AGENT) {
      toast('Khách này do ' + owner.carer + ' chăm. Bạn chỉ xem được khách của mình.');
      return;
    }
    state.add = null;
    state.section = '';
    state.current = d.open || d.write;
    state.isChatOnly = Boolean(d.write);
    if (d.write) {
      state.chat = true;
      state.isExamplesOpen = false;
      state.chatText = '';
    }
  } else if (d.tab) {
    state.tab = d.tab;
    state.section = '';
    state.current = null;
    state.homeId = null;
  } else if (d.home) {
    state.homeFrom = { tab: state.tab, current: state.current };
    state.section = '';
    state.homeId = d.home;
    state.tab = 'homes';
    state.current = null;
    screenEl.scrollTop = 0;
  } else if (d.moreHomes) state.wholeHomeList = state.wholeHomeList === d.moreHomes ? '' : d.moreHomes;
  else if (d.callback) {
    state.log.callbackAt = state.log.callbackAt === d.callback && !state.log.isOtherDay ? '' : d.callback;
    state.log.isOtherDay = false;
    state.log.isDayChosen = true;
  } else if (d.result) {
    if (d.result === 'no') dropListening();
    if (state.log.result !== d.result) state.log.isDayChosen = state.log.isOtherDay = false;
    state.log.result = d.result;
    state.log.miss = d.result === 'no';
    suggestDay();
  } else if (d.logHome) state.log.homeId = state.log.homeId === d.logHome ? '' : d.logHome;
  else if (d.consent) state.add.consentChannel = d.consent;
  else if (d.quick) pressQuick(d.quick);
  else if (d.choice) {
    var pair = d.choice.split('|');
    state.homeForm[pair[0]] = pair[1];
  } else if (d.group) {
    state.group = d.group;
    state.showAll = false;
  } else if (d.pick)
    (dropListening(),
      (state.log.id = d.pick),
      (state.log.signals = []),
      (state.log.homeId = state.log.homeSeen = (book.findCustomer(d.pick) || {}).homeId || ''),
      suggestDay());
  else if (d.channel) {
    if (state.log.channel !== d.channel) {
      state.log.channel = d.channel;
      // Only a call can be missed. A message or a meeting is always a talk.
      state.log.result = d.channel === 'Gọi' ? '' : 'yes';
      state.log.miss = false;
      suggestDay();
    }
  } else if (d.mood) state.log.mood = +d.mood;
  else if (d.signal) {
    var i = state.log.signals.indexOf(d.signal);
    i >= 0 ? state.log.signals.splice(i, 1) : state.log.signals.push(d.signal);
    suggestDay();
  } else if (d.to) state.to = d.to;
  else if (d.ease) state.log.ces = +d.ease;
  else if (d.quickReply != null) {
    state.chatText = quickReplies(currentCustomer())[+d.quickReply];
    state.isExamplesOpen = false;
  } else
    switch (d.act) {
      case 'back':
        state.current = null;
        state.section = '';
        break;
      case 'closeOverview':
        state.tab = 'me';
        break;
      case 'plus':
      case 'inbox':
        state.sheet = d.act;
        break;
      case 'undo':
        state.visitForm = null;
        toast(undoSave() ? 'Đã hoàn tác' : 'Không hoàn tác được nữa. Có người vừa đổi khách này.');
        return;
      case 'otherDay':
        state.log.isOtherDay = state.log.isDayChosen = true;
        break;
      case 'copyChat':
        var copied = (state.chatText || '').trim();
        if (!copied) {
          toast('Gõ tin hoặc chọn một câu mẫu');
          return;
        }
        pass(copied, 'Đã chép tin. Dán vào Zalo của khách rồi gửi').then(function (reply) {
          toast(reply || 'Máy này không chép tự động được. Giữ vào tin để chép');
        });
        return;
      case 'add':
        state.sheet = '';
        state.add = emptyDraft();
        break;
      case 'demo':
        state.add.phone = '0900000131';
        state.add.name = 'Anh Phong';
        state.add.dup = findByPhone(state.add.phone);
        break;
      case 'again':
        // Often one wrong digit: the rest of the form stays.
        state.add.phone = '';
        state.add.dup = null;
        break;
      case 'pasteMessage':
        pasteMessage();
        return;
      case 'readMessage':
        useMessage();
        return;
      case 'moreAboutCustomer':
        state.add.isMoreOpen = !state.add.isMoreOpen;
        break;
      case 'check':
        var phoneDigits = wholeNumber(state.add.phone);
        if (!phoneDigits) {
          toast('Số điện thoại cần đủ 10 số, bắt đầu bằng 0');
          return;
        }
        state.add.dup = findByPhone(phoneDigits);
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
          id: isConnected() ? 'KH-2' + String(Math.random()).slice(2, 7) : 'KH-2' + ('00' + CUSTOMERS.length).slice(-3),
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
        state.add = null;
        state.current = newCustomer.id;
        state.isChatOnly = false;
        screenEl.scrollTop = 0;
        addToFeed(CURRENT_AGENT + ' thêm khách mới ' + newCustomer.name, 'Sale ' + CURRENT_AGENT);
        toast('Đã thêm. Khách này ghi tên bạn chăm.');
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
        state.sheet = '';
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
        state.tab = 'today';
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
      case 'useMessage':
        state.chat = true;
        state.isExamplesOpen = false;
        state.chatText = careSuggestion(currentCustomer()).message;
        break;
      case 'chatExamples':
        state.isExamplesOpen = !state.isExamplesOpen;
        break;
      case 'clearHomeFilters':
        state.homeFilters = {};
        break;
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
        state.sheet = '';
        // Only a customer whose page is open is chosen for the agent. From anywhere else they pick, so nobody is written down by mistake.
        state.log = newTalk(state.current || '', false);
        if (
          !CUSTOMERS.some(function (x) {
            return x.carer === CURRENT_AGENT;
          })
        ) {
          state.log = null;
          toast('Bạn chưa có khách nào. Bấm "Thêm khách mới" trước nhé.');
          return;
        }
        break;
      case 'chat':
        state.chat = true;
        state.isExamplesOpen = false;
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
        if (state.homeForm) {
          state.homeForm = null;
          break;
        }
        state.add = null;
        state.chat = false;
        if (state.isChatOnly) state.current = null;
        state.isChatOnly = false;
        state.log = null;
        state.hand = false;
        state.help = false;
        state.welcome = false;
        state.visitForm = null;
        state.sheet = '';
        break;
      case 'askPrice':
        var askedHome = book.findHome(state.log.homeId),
          askedCustomer = book.findCustomer(state.log.id),
          askedCheck = book.depositChecks(askedCustomer, askedHome.id, state.log.offer).find(function (x) {
            return x.priceToApprove;
          });
        if (!askForPrice(askedCustomer, askedHome, askedCheck)) return;
        toast('Đã gửi chủ công ty duyệt. Chưa nhận cọc.');
        return;
      case 'addHome':
        state.sheet = '';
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
        state.homeFrom = null;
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
        if (state.homeFrom) Object.assign(state, state.homeFrom);
        state.homeFrom = null;
        break;
      case 'toggleAllHomes':
        state.showAllHomes = !state.showAllHomes;
        break;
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
            draft.isOtherDay = true;
            render();
            var callbackBox = document.getElementById('callback-input');
            if (callbackBox) callbackBox.focus();
            toast('Chọn ngày giờ gọi lại. Khách không nghe máy thì phải hẹn gọi lại.');
            return;
          }
          var endMissed = startSave(customer, '', parent.FEED);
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
          addToFeed(
            customer.carer + ' gọi ' + customer.name + ': không nghe máy' + (callbackText ? ', hẹn gọi lại ' + callbackText : ''),
            'Sale ' + customer.carer,
          );
          endMissed();
          toast('Đã lưu. Sổ nhắc bạn gọi lại ' + callbackText, true);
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
          draft.isOtherDay = true;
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
        var endSave = startSave(customer, draft.homeId, parent.FEED);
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
        endSave();
        // They agreed to come and see the home, so the hour is asked right away.
        if (
          draft.signals.indexOf('appointment') >= 0 &&
          customer.line !== 'HS' &&
          stageOf(customer) < 4 &&
          customer.homeId &&
          !book.visits.hasViewing(customer) &&
          book.visits.isOnOffer(book.findHome(customer.homeId), customer)
        )
          state.visitForm = { kind: 'viewing', customerId: customer.id, seen: book.visits.visitKey(customer), at: '' };
        var left = todayPlan(CUSTOMERS).waiting.length;
        toast(
          'Đã lưu. ' +
            (book.potentialScore(CURRENT_AGENT) > oldScore
              ? 'Bạn vừa đạt ' + book.potentialScore(CURRENT_AGENT) + '/5 việc của sale giỏi.'
              : before !== after
                ? customer.name + ' chuyển sang "' + after + '".'
                : left
                  ? 'Còn ' + left + ' khách hôm nay.'
                  : 'Xong việc hôm nay!'),
          // Once money is on the table the company owner already sees it, so it is not taken back with one press.
          !isClosing,
        );
        return;
    }
  render();
});
