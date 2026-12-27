"use strict";
// Netlify Function entry point for the Study Pod API. The handler itself lives
// in server/pod.cjs so the Vercel adapter and the unit tests exercise exactly
// the same code.
const { createHandler } = require("../../server/pod.cjs");
const { getServices } = require("../../server/firebase.cjs");

exports.handler = createHandler(getServices);
