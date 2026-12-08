const NodeCache = require('node-cache');
// single shared in-process cache, 60 second TTL
module.exports = new NodeCache({ stdTTL: 60, checkperiod: 120 });
