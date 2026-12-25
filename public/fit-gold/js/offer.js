// Beta, prices and plans in one place.
export const OFFER = {
  beta: true,          // shows the small Beta mark by the name
  pro: false,          // OFF until real payments exist. While off, everything is free and no Pro text is shown anywhere.
  address: '',         // public address printed small on shared videos and images, e.g. 'example.com'. Empty = no address.
  price: { month: 0, year: 0, currency: "EUR", confirmed: false },
  free: { formChecksPerMonth: 5, historyDays: 90, goals: 1, mark: true },
  paid: { formChecksPerMonth: Infinity, historyDays: Infinity, goals: 5, mark: false },
};
// What the person can use right now. During the beta that is everything.
export const limits = () => OFFER.pro ? OFFER.free : { ...OFFER.paid, mark: true };
