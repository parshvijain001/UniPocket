# UniPocket

A digital wallet for student life: an Apple Wallet-inspired dashboard that keeps an international student's cards, deadlines and essentials in one place.

![Wallet stack](screenshots/02-wallet-stack.png)

## Features
- **Wallet stack**: cards overlap like Apple Wallet. Tap one and it swings to the front, the rest collapse below. Tap again to flip it. Arrow keys, Enter and Esc work too.
- **Detail panel** for the selected card: reveal/copy number, edit, delete, add expiry to calendar (.ics).
- **QR codes and barcodes** on the back of every card (automatic per category, or choose one).
- **Customise**: 8 colours and 14 icons with a live preview.
- **Expiry reminders**: "Needs attention" list, status pills and a "Coming up" timeline.
- **Categories and search**: ID, housing, library, transport, visa, health, other.
- **International student essentials**: eVisa/BRP reminders, accommodation contract details with checklist, emergency contacts (one-tap call).
- Light and dark mode, mobile friendly, JSON backup/restore.

## Privacy
No backend, no accounts. Everything is stored in your browser's `localStorage`. Sample data is fictional. Store references, not scans of passports or visas.

## Run locally
```bash
npx serve .
# or
python3 -m http.server 4173
```
It is plain HTML, CSS and JavaScript: no build step.

## Deploy to Vercel
1. Push this folder to a GitHub repository.
2. Go to https://vercel.com/new and **Import** the repository.
3. Framework Preset: **Other**. Leave Build Command empty, Output Directory empty (or `.`).
4. Click **Deploy**. `vercel.json` already adds clean URLs and security headers.

CLI alternative: `npm i -g vercel`, then run `vercel` in this folder (and `vercel --prod` to publish).

## Screenshots
See [`screenshots/`](screenshots) and the walkthrough video in [`demo/`](demo).
