// Sends an SMS. Controlled by SMS_PROVIDER in server/.env
//   console -> prints the message in the server terminal (default, for development)
//   twilio  -> real SMS through Twilio's REST API (no extra npm package needed)
//
// To use another provider (MSG91, Fast2SMS, AWS SNS...), add a branch here.
async function sendSms(to, body) {
  const provider = (process.env.SMS_PROVIDER || 'console').toLowerCase();

  if (provider === 'twilio') {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const token = process.env.TWILIO_AUTH_TOKEN;
    const from = process.env.TWILIO_FROM;
    if (!sid || !token || !from) throw new Error('Twilio is selected but TWILIO_* values are missing in .env');

    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({ To: to, From: from, Body: body }),
    });
    if (!res.ok) throw new Error(`Twilio error ${res.status}: ${await res.text()}`);
    return;
  }

  console.log(`\n[SMS -> ${to}]  ${body}\n`);
}

module.exports = { sendSms };
