import PublicPage, { ContactLine } from '../components/PublicPage.jsx';

export default function Terms() {
  return (
    <PublicPage title="Terms and conditions" updated="25 October 2026">
      <p>
        By creating an account or using Life Manager you agree to these terms. If you do not agree, please do not
        use the app.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Give accurate details when you sign up. One phone number can have one account.</li>
        <li>Keep your password private. You are responsible for what happens under your account.</li>
        <li>Tell us if you think someone else is using your account.</li>
      </ul>

      <h2>Using the app</h2>
      <p>You agree not to:</p>
      <ul>
        <li>try to get into other people&apos;s accounts or into the admin panel;</li>
        <li>send automated or excessive requests that slow the service down for others;</li>
        <li>use the app to break the law or to harass anyone;</li>
        <li>use a phone number that is not yours.</li>
      </ul>

      <h2>Points, levels and streaks</h2>
      <p>
        Points, levels and streaks are a motivation feature inside the app. They have no cash value and cannot be
        exchanged for money or goods. The rules for earning them may change.
      </p>

      <h2>Reminders and text messages</h2>
      <p>
        Reminders in the browser only work while the app is open in a tab. Text messages depend on your mobile
        carrier and on our SMS provider, so we cannot promise that every message arrives on time or at all. Do not
        rely on Life Manager for anything where a missed reminder could cause harm.
      </p>

      <h2>Spending insights</h2>
      <p>
        The expense summaries and insights are based on the entries you add. They are for your own information and
        are not financial advice.
      </p>

      <h2>Availability</h2>
      <p>
        We try to keep the app running but do not guarantee that it will always be available or free of errors. We may
        change or stop features, and we may suspend accounts that break these terms.
      </p>

      <h2>Limit of liability</h2>
      <p>
        The app is provided as it is. To the extent the law allows, we are not responsible for losses that come from
        using it or not being able to use it, including lost data, missed reminders or missed messages.
      </p>

      <h2>Your data</h2>
      <p>How we handle your data is described in the privacy policy.</p>

      <h2>Changes</h2>
      <p>
        We may update these terms. The date at the top shows the latest version. If you keep using the app after a
        change, you accept the new terms.
      </p>

      <h2>Governing law</h2>
      <p>These terms are governed by the laws of India.</p>

      <h2>Contact</h2>
      <ContactLine />
    </PublicPage>
  );
}
