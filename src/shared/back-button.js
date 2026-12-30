/* The back button of the phone closes what is open on the screen of the agent or the company owner, instead of leaving the website.
   One extra step stands in the history of the browser. Back takes that step, and here it is put there again. */

/** askScreen: tells the open screen to go one step back, true when it did. leave: nothing was open, so the browser may leave next time. */
export function watchBackButton({ askScreen, leave, browser = window }) {
  let step = 0; // the extra step that stands there now. 0: none
  const arm = () => {
    if (step) return;
    step = Date.now();
    browser.history.pushState({ extraStep: step }, '');
  };
  browser.addEventListener('popstate', (event) => {
    // A page that was loaded again can stand on an older extra step, so only the number tells "forward" from "back".
    if (!step || event.state?.extraStep === step) return;
    step = 0;
    if (askScreen()) arm();
    else leave();
  });
  return { arm };
}
