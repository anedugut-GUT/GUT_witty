// The owner and sale screens each run in a frame of index.html. Both use the one book that index.html created.
if (window.parent === window) location.replace('/');

export const CTY = window.parent.CTY;
export const KHO = window.parent.HOP;
