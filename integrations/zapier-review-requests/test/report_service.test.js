'use strict';

const zapier = require('zapier-platform-core');
const nock = require('nock');
const App = require('../index');

const appTester = zapier.createAppTester(App);
zapier.tools.env.inject();

const authData = { baseUrl: 'https://app.example.com/', apiKey: 'rra_live_testkey' };
const API = 'https://app.example.com';

afterEach(() => nock.cleanAll());
beforeAll(() => nock.disableNetConnect());
afterAll(() => nock.enableNetConnect());

describe('authentication', () => {
  it('checks the key against /api/v1/me and labels the connection with the business name', async () => {
    nock(API, { reqheaders: { authorization: 'Bearer rra_live_testkey' } })
      .get('/api/v1/me')
      .reply(200, { business: { name: "Joe's Plumbing", timezone: 'America/New_York' } });

    const result = await appTester(App.authentication.test, { authData });
    expect(result.business.name).toBe("Joe's Plumbing");

    const label = App.authentication.connectionLabel({}, { inputData: result });
    expect(label).toBe("Joe's Plumbing");
  });

  it('explains a rejected key', async () => {
    nock(API).get('/api/v1/me').reply(401, { error: 'Missing or invalid API key' });
    await expect(appTester(App.authentication.test, { authData })).rejects.toThrow(/API key was rejected/);
  });
});

describe('Report Completed Service', () => {
  const perform = App.creates.report_service.operation.perform;

  it('sends the customer with the API key and returns the result', async () => {
    let sent;
    nock(API, { reqheaders: { authorization: 'Bearer rra_live_testkey', 'content-type': /application\/json/ } })
      .post('/api/v1/events', (body) => {
        sent = body;
        return true;
      })
      .reply(201, { status: 'scheduled', id: 'req_1', channel: 'sms', sendAt: '2026-12-03T14:00:00.000Z' });

    const result = await appTester(perform, {
      authData,
      inputData: {
        customerName: 'Ann Lee',
        phone: '+12125550142',
        email: '',
        smsConsent: 'true',
        completedAt: '2026-12-01T14:30:00-05:00',
        externalId: 'INV-1',
        serviceType: 'Water heater',
        staffName: 'Mia Torres',
      },
    });

    expect(result).toEqual({ status: 'scheduled', id: 'req_1', channel: 'sms', sendAt: '2026-12-03T14:00:00.000Z' });
    expect(sent).toEqual({
      customerName: 'Ann Lee',
      phone: '+12125550142',
      smsConsent: true,
      completedAt: '2026-12-01T14:30:00-05:00',
      externalId: 'INV-1',
      serviceType: 'Water heater',
      staffName: 'Mia Torres',
    });
  });

  it('leaves out empty optional fields and treats missing consent as no', async () => {
    let sent;
    nock(API)
      .post('/api/v1/events', (body) => {
        sent = body;
        return true;
      })
      .reply(201, { status: 'scheduled', id: 'req_2', channel: 'email', sendAt: '2026-12-03T14:00:00.000Z' });

    await appTester(perform, { authData, inputData: { customerName: 'Bob Ray', email: 'bob@example.com', completedAt: '' } });
    expect(sent).toEqual({ customerName: 'Bob Ray', email: 'bob@example.com', smsConsent: false });
  });

  it('passes skipped and duplicate results through as data', async () => {
    nock(API).post('/api/v1/events').reply(201, { status: 'skipped', id: 'req_3', reason: 'asked_recently', message: 'Already asked recently' });
    const result = await appTester(perform, { authData, inputData: { customerName: 'Cara', email: 'c@example.com' } });
    expect(result).toMatchObject({ status: 'skipped', reason: 'asked_recently' });
  });

  it("explains why the API couldn't use a customer", async () => {
    nock(API).post('/api/v1/events').reply(422, { status: 'invalid', errors: ['phone: phone or email is required'] });
    await expect(appTester(perform, { authData, inputData: { customerName: 'Bad Row' } })).rejects.toThrow(
      'Review Requests could not use this customer: phone: phone or email is required',
    );
  });

  it('asks Zapier to retry later when rate limited', async () => {
    nock(API).post('/api/v1/events').reply(429, { error: 'Too many requests: max 120 per minute.' }, { 'Retry-After': '42' });
    const error = await appTester(perform, { authData, inputData: { customerName: 'Ann', email: 'a@example.com' } }).catch((e) => e);
    expect(error.name).toBe('ThrottledError');
    // Handled by zapier-platform-core: retry after the API's Retry-After.
    expect(JSON.parse(error.message)).toMatchObject({ delay: 42 });
  });
});
