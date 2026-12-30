# Lead desk (demo)

AI lead conversion dashboard. Calls, texts and AI replies are **simulated**. No paid accounts or API keys are needed.

## Stack
React 18, Vite, lucide-react icons, plain CSS. Data is saved in the browser (localStorage).

## Run on your computer
Install Node.js 20 or newer (https://nodejs.org), open a terminal in this folder, then:

    npm install
    npm run dev

Open the address it prints (usually http://localhost:5173).
`npm test` checks the booking and follow-up logic.

## Put it on Vercel
1. Create a GitHub repository and upload this folder (without `node_modules`).
2. On vercel.com choose Add New, Project, then import the repository.
3. Vercel detects Vite. Press Deploy.

Or from this folder: `npx vercel`

Vercel's free Hobby plan is for non-commercial use. Move to a paid plan before charging clients.

## Your requirements
| Requirement | In this demo | Needed to go live |
|---|---|---|
| 24/7 AI phone receptionist | Scripted chat with voice | Twilio number plus Retell or Vapi |
| Missed-call text-back | Simulated | Twilio webhooks, US texting registration |
| Appointment booking | Works, no double booking | Google Calendar API |
| Intelligent follow-up | Priority order, two-step sequence, STOP | Scheduled server job, AI model |
| Multiple businesses | Separate number, calendar, customers, settings | Database with per-business access rules |
| Central dashboard | Works | Logins and roles |
| Low operating cost | Cost estimator | Usage limits per client |
| Easy onboarding | One form with industry templates | Automatic number purchase |
| Scalable | Business logic kept in `src/logic.js` | Server API and database (for example Supabase) |
