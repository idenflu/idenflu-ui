// Drive the browser checks from the same menu readers use. The project tests
// independently check its order and names against the downloadable catalog.
module.exports = Object.fromEntries(require('./routes.json')
  .filter(({route}) => route.startsWith('templates/'))
  .map(({route, title}) => [route.slice('templates/'.length), title]));
