'use strict';

const authentication = require('./authentication');
const { befores, afters } = require('./middleware');
const reportService = require('./creates/report_service');

module.exports = {
  version: require('./package.json').version,
  platformVersion: require('zapier-platform-core').version,

  authentication,
  beforeRequest: befores,
  afterResponse: afters,

  triggers: {},
  searches: {},
  creates: {
    [reportService.key]: reportService,
  },
};
