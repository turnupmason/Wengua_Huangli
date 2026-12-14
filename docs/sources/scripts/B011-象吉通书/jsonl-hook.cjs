const fs = require('fs');
require.extensions['.jsonl'] = (m, filename) => { m.exports = { __esModule: true, default: fs.readFileSync(filename, 'utf8') }; };
