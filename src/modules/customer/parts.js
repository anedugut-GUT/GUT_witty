/* The photos that belong to the customer screens. */
const PHOTO_FILES = import.meta.glob('./photos/*.jpg', { eager: true, query: '?url', import: 'default' });
export const photo = (name, description = '') => `<img src="${PHOTO_FILES[`./photos/${name}.jpg`]}" alt="${description}">`;
