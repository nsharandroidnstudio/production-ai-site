# Course checkout setup

The site runs on GitHub Pages, which cannot keep a secret. `Code.gs` runs in Google Apps Script instead: it creates the PayPal order, checks the payment, shares the course folder with the buyer and emails the link.

Never put the PayPal secret in this repository. It belongs only in the script properties.

## 1. Test with fake money

1. Use a Google account that holds nothing but the course. Turn on 2-step verification. The script can use that account's Drive and send its email.
2. In the [PayPal developer dashboard](https://developer.paypal.com/dashboard/), create a **sandbox** app. Copy its client ID and secret.
3. At [script.google.com](https://script.google.com), create a project. Paste in `Code.gs`. In Project Settings, show `appsscript.json` and paste in that file too.
4. In Project Settings, add four script properties:

   | Name | Value |
   |---|---|
   | `PAYPAL_ENV` | `sandbox` |
   | `PAYPAL_CLIENT_ID` | the sandbox client ID |
   | `PAYPAL_SECRET` | the sandbox secret |
   | `OWNER_EMAIL` | where sale notices and buyer replies go |

5. Run `setup` once and approve the Google permissions. It creates the course folder, the orders sheet and the timers. Put one test video in the folder.
6. Choose Deploy, New deployment, Web app. Run as **Me**, access **Anyone**. Copy the address that ends in `/exec`.
7. On your computer only, fill in `course-config.js` and serve the site locally. **Do not publish sandbox settings:** anyone with a PayPal sandbox account could then get the course for free.

## 2. What to check

- Paying opens the folder for the buyer and sends the email.
- Another Google account cannot open the link.
- A buyer cannot see other buyers' emails in Drive.
- Closing the browser right after approving. If PayPal took the money, access opens within 15 minutes. If it did not, the buyer is not charged.
- A refund removes access. Run `daily` by hand instead of waiting for the night.

## 3. Go live

1. Create a **live** PayPal app and a second Apps Script project for it, so test and real orders never mix. Repeat steps 3 to 6 with `PAYPAL_ENV` set to `live`.
2. Put only the finished lessons in the new folder. No scripts, sources or drafts.
3. Fill in `course-config.js` with the `/exec` address, the live client ID and the seller details. Merging to `main` publishes it.
4. Buy the course once for real, check everything, then refund it.

## Day to day

- **Status `HELP` in the sheet:** the buyer paid but the email has no Google account. Correct the email in the sheet. Access opens within 15 minutes.
- **Refund:** refund the full amount in PayPal. Access closes within a day.
- **New price:** change `PRICE` in `Code.gs` and deploy a new version. Also change it in `course.html`, `terms.html`, `index.html`, `course.js`, `llms.txt` and `llms-full.txt`.
- **Many buyers:** Google documents a limit of 600 people per shared file. Plan another way to deliver before reaching it.
