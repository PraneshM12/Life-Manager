import PublicPage, { ContactLine } from '../components/PublicPage.jsx';

export default function Privacy() {
  return (
    <PublicPage title="Privacy policy" updated="25 October 2026">
      <p>
        This policy explains what Life Manager stores about you, why, and who can see it. Life Manager is a
        web app for planning tasks and goals and tracking spending.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>Your name, age and phone number, which you enter when you sign up.</li>
        <li>Your password, stored only as a salted hash. We cannot read it.</li>
        <li>The tasks, goals and expense entries you add, with their dates and times.</li>
        <li>Your reward points, level and streak.</li>
        <li>Your settings: daily budget, evening summary time, morning message time, timezone and whether text messages are on.</li>
        <li>The date you created your account and the date you last logged in.</li>
      </ul>
      <p>
        We do not collect your location or your contacts. This site has no advertising and no analytics trackers.
        Your login token and a few display preferences are kept in your browser storage on your own device.
      </p>

      <h2>Why we use it</h2>
      <ul>
        <li>To let you log in and to show you your own data.</li>
        <li>To text you a code when you ask to reset your password.</li>
        <li>To send the morning and evening text messages, only if you switched them on.</li>
        <li>To work out points, levels and streaks.</li>
        <li>To count how many people use the app (see the next section).</li>
      </ul>

      <h2>Who can see your data</h2>
      <p>
        The site has one administrator account. The admin panel shows the total number of users, how many joined
        recently, and a list with each person&apos;s name, age, a masked phone number (only the first and last digits
        are visible), level, points, streak, whether text messages are on, and the dates they joined and last
        logged in. The panel does not show passwords, tasks, goals or expenses.
      </p>
      <p>
        We do not sell your data and we do not share it for advertising. It is processed by the services needed to
        run the app: the database host, the web host, and the SMS provider when you use text messages.
      </p>

      <h2>Text messages</h2>
      <p>
        Password reset codes are always sent by SMS when you request one. Morning and evening messages are sent only
        if you turn them on at sign-up or in Settings, and you can turn them off there at any time. A message can
        contain your first name, your streak, your level and your total spending for the day. Your mobile
        carrier may charge for messages.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Your data stays until you ask us to delete your account. Deleting your account removes your profile, tasks,
        goals and expenses.
      </p>

      <h2>Security</h2>
      <p>
        Passwords are hashed, logins use signed tokens that expire, and the admin panel needs a separate admin
        login. No system is perfectly secure, so please choose a password you do not use elsewhere.
      </p>

      <h2>Age</h2>
      <p>
        If you are under the age of majority where you live, use Life Manager only with the permission of a parent or
        guardian.
      </p>

      <h2>Your choices</h2>
      <p>
        You can change your name, age and settings in the app. To get a copy of your data or to have your account
        deleted, contact us.
      </p>

      <h2>Changes to this policy</h2>
      <p>If we change this policy, we will update the date at the top of this page.</p>

      <h2>Contact</h2>
      <ContactLine />
    </PublicPage>
  );
}
