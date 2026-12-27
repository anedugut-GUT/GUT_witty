/* The number of a home, such as "MB-01", and the address printed on its picture. A number is not a secret; anything else stays out. */
const HOME_CODE = /^(MB|CT|HS)-[0-9]{1,6}$/;

export const readHomeCode = (id) => (typeof id === 'string' && HOME_CODE.test(id) ? id : '');

export const cardAddress = (origin, id) => {
  const code = readHomeCode(id);
  return code ? `${origin}/start#home=${code}` : `${origin}/start`;
};
