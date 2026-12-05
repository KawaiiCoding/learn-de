# Angekommen

A mobile-first web app for learning German: speaking, reading, solid basics, and the German naturalization (Einbürgerung) appointment.

## Run

```sh
npm install
npm run dev      # on this computer: http://localhost:5173
npm run phone    # for a phone on the same Wi-Fi (HTTPS, see below)
npm run build    # production build in dist/
```

### On an iPhone

Safari only allows the microphone on secure (HTTPS) pages. `npm run phone` serves the app over HTTPS with a self-signed certificate and prints a "Network" address such as `https://192.168.1.20:5173`. Open that address in Safari on the phone, accept the certificate warning once, then use Share → "Zum Home-Bildschirm" to install it like an app.

Progress is stored on the device only. Use Profil → Export to move it to another device.

## Publish on GitHub Pages

The repository deploys itself: every push to `main` builds the app and publishes it (`.github/workflows/deploy.yml`).

1. Create a repository on GitHub and connect it: `git remote add origin <url>`, then `git push -u origin main`.
2. On GitHub open Settings → Pages and set Source to **GitHub Actions**. This is needed once.
3. After the workflow finishes, the app is at `https://<user>.github.io/<repo>/`. Pages is served over HTTPS, so the microphone works on the iPhone there, and "Zum Home-Bildschirm" installs it.

A GitHub Pages site is public, also when the repository is private on a paid plan unless access control is set up. Progress and the name entered in the app stay on each visitor's own device; nothing is uploaded.

## What is inside

| Area | Content |
|---|---|
| Lernen | About 450 word and sentence cards in three tracks (Einbürgerung, Fundament incl. prefix verbs, Alltag) and 14 grammar lessons with drills |
| Lesen | The Merkblatt zur Verfassungstreue and the Bekenntnis/Loyalitätserklärung passage by passage (original, simple German, English, glossary, read-aloud), plus graded reading texts |
| Sprechen | 12 role-play dialogues and an interview trainer with model answers |
| Hören | Podcasts and live radio by level; several play inside the app |

Content lives in `src/content/`. The learning logic (spaced repetition, exercise ladder, daily plan) is in `src/lib/store.ts` and `src/lib/session.ts`.

## Audio

All German audio is pre-recorded with Microsoft Edge neural voices (via the `edge-tts` Python package) in a male and a female voice, into `public/audio/`. After changing any German text, re-record:

```sh
npm run audio
```

It only records new or changed texts and removes clips that are no longer used. It needs [uv](https://docs.astral.sh/uv/) and an internet connection. Texts without a recording fall back to the browser's built-in voice, which sounds robotic: if you hear that, run the command above and reload.

### Your name in the audio

In Profil → Mein Name you can enter your name; the app then uses it in sample letters, dialogues and answers. Those sentences are spoken by the browser voice until they are recorded with your name. To record them, create `personal.json` next to `package.json` (it stays on your machine and is ignored by git):

```json
{ "title": "Herr", "first": "Vorname", "last": "Nachname" }
```

then run `npm run audio` and reload the app.

`edge-tts` uses the read-aloud service of the Edge browser unofficially. That is fine for personal use; before publishing the app commercially, switch to a licensed text-to-speech service.

## Sources

The official texts are quoted from the Merkblatt zur Verfassungstreue (Hessen, Stand 09/2024, and Landkreis Tuttlingen) and the Bekenntnis und Loyalitätserklärung as published by the Landeshauptstadt Saarbrücken. Wording differs slightly between federal states; the document handed out by your own office is the one that counts.
