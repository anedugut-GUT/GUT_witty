// The owner and sale screens each run in a frame of team.html. Both use the one book that team.html created.
if (window.parent === window) location.replace('/team');

export const sharedBook = window.parent.book;
export const inbox = window.parent.inbox;
