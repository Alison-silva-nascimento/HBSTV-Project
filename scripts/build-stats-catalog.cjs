const fs = require('node:fs');
const vm = require('node:vm');
const context = {window: {}};
vm.runInNewContext(fs.readFileSync('dist/database-data.js','utf8'), context);
const {players, aliases} = context.window.HBSTV_DATABASE;
const catalog = {players: players.map(({id,name,aliases}) => ({id,name,aliases})), aliases};
fs.writeFileSync('functions/stats-catalog.mjs', 'export default ' + JSON.stringify(catalog) + ';\n');
