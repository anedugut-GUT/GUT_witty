/* The check of Cloudflare Turnstile that a person, not a robot, leaves a number. Most people see nothing; only when Cloudflare is not sure
   a box appears. It stands outside the page that is drawn again and again, because it stops working when it is moved.
   The server decides: without a proof from here it takes no number. */
const SCRIPT = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
const WAIT_MILLISECONDS = 8000;

let widget = null;
let proof = '';
let tellWaiting = [];

function setProof(next) {
  proof = next;
  if (!next) return;
  tellWaiting.forEach((tell) => tell(next));
  tellWaiting = [];
}

/** key: the site key the server gave. Empty: the server asks for no check. */
export function startRobotCheck(key, place) {
  if (!key || widget !== null) return;
  widget = '';
  const script = document.createElement('script');
  script.src = SCRIPT;
  script.onload = () => {
    widget = window.turnstile.render(place, {
      sitekey: key,
      language: 'vi',
      appearance: 'interaction-only',
      callback: setProof,
      'expired-callback': () => setProof(''),
      'error-callback': () => setProof(''),
    });
  };
  document.head.append(script);
}

/** The proof, waiting a few seconds for it when it is not there yet. Empty when there is none; the server then says what to do. */
export function takeProof() {
  if (widget === null || proof) return Promise.resolve(proof);
  return new Promise((done) => {
    tellWaiting.push(done);
    setTimeout(() => done(proof), WAIT_MILLISECONDS);
  });
}

/** A proof works once, so every answer of the server needs a new one for the next try. */
export function renewProof() {
  proof = '';
  if (widget) window.turnstile.reset(widget);
}
