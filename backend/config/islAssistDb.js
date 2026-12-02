const mongoose = require('mongoose');

const ISL_ASSIST_URI =
  process.env.ISL_ASSIST_MONGODB_URI || 'mongodb://127.0.0.1:27017/isl_assist';

/**
 * Isolated Mongoose connection for the separate `isl_assist` database.
 * Uses `mongoose.createConnection` so the global default ELARIS connection
 * (`MONGODB_URI`) remains completely untouched.
 */
const islAssistConn = mongoose.createConnection(ISL_ASSIST_URI, {
  autoIndex: false,
  autoCreate: false,
  serverSelectionTimeoutMS: 5000,
});

islAssistConn.on('connected', () => {
  console.log(
    `[ISL ASSIST DB ACTIVE]: Connected to separate isl_assist database at ${islAssistConn.host}:${islAssistConn.port}/${islAssistConn.name}`
  );
});

islAssistConn.on('error', (err) => {
  console.error(
    `[ISL ASSIST DB ERROR]: Could not connect to isl_assist database (${err.message}). Main ELARIS database unaffected.`
  );
});

module.exports = islAssistConn;
