'use strict';
// Preserve bookmarks to the early search interface.
const legacyQuery = new URLSearchParams(location.search);
if (legacyQuery.get('play') === '1') {
  const scene = Number(legacyQuery.get('revision')) >= 198 ? 'movement' : 'opening';
  location.replace('http://127.0.0.1:18945/desk?scene=' + scene);
}
