/** What the open questions are about. When this changes, a question that was open is about something else and must close. */
export const listDecisions = ({ home, viewing, offer, viewings, offers, handover, lease, closedDays }) =>
  JSON.stringify([home?.id, home?.price, viewing, offer, viewings, offers, handover, lease, closedDays]);
