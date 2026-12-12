'use strict';
const app = require('../../src/construction-practice.js');
const data = require('../../data/construction-examples.json');
const get = id => data.examples.find(q => q.id === id);

module.exports = { app, data, get };
