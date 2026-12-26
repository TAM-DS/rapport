# ∞ Rapport
**Remember what matters.**

> **2027 is all about voice. Prompting is so 2026.**

We’re all selling something. A product, an idea, or a chance to prove ourselves.

You’ve rehearsed your pitch. Then you run into the CFO on the way to coffee. Last week she told you her daughter’s soccer team was one win away from first place. This morning she shared the result.

**“Elena! First place! How did your daughter’s team celebrate?”**

Give her time to tell you. The budget proposal can wait.

That’s Rapport.

## Why I built this

I sent 200 New Year’s cards with personal notes. Behind them was a spreadsheet of details that mattered to me, right down to knowing which card should end with “Hugs to Frankie.”

Rapport helps people remember what someone shared, follow through on a promise and find their own words. It’s for job seekers, mentors, founders, teammates and sales professionals.

## Try the prototype

### Your next opportunity might be a 30-second conversation. Be ready for it.

Use Node.js 22.12+ (Node 24 recommended). Create a private `.env` beside `server.mjs` containing `ELEVENLABS_API_KEY` with speech-to-text and text-to-speech access. Keep the file out of version control. Never serve the repository with a generic file server.

```sh
npm ci
npm test
npm start
```

Open [Rapport on this computer](http://127.0.0.1:8787). Click **Talk to Rapport** and pick a fictional contact. Each turn starts with **Start talking** and ends with **Stop & submit** or a 30-second cutoff. Cancel before submission to discard a recording. The first recording requires microphone permission.

1. Say “Brief me on Elena.” Then try “What should I say?” for an opener.
2. Say “Remember that I promised a proposal Friday.” Check the contact and edit the transcript before saving. Discard it if the contact is wrong.
3. Ask “What did I promise?” to hear recent notes. Clear session notes or refresh to forget them.

Voice uses ElevenLabs Scribe v3 for submitted recordings and Flash v2.5 for spoken replies. The provider receives audio and reply text and may charge credits. The server keeps the key private and serves only three public files. It binds to loopback for single-user development. Do not expose it as a public service.

Responses use guided English commands and sample contacts, not an open-ended chat model. Use the contact picker for names the app may mishear. Work-only mode blocks personal briefings and notes. The app does not store recordings on disk. Resetting the demo clears local notes but cannot recall data already sent to ElevenLabs.

### Explore the briefing

- Try the hallway conversation, thank a mentor or tell Jordan the scarf he asked about is back in stock.
- Switch between professional, friendly and playful drafts. Choose work details only to leave out personal context.
- Approve a draft to enable the Copy button. Editing clears approval.
- Check Michael’s gift options against a sample policy. Review your session in Activity.

### 🏈 Cowboys Mode

> The Cowboys have been eliminated from playoff contention.  
> Suggested action: Send condolences.  
> Recurrence: Annually.

Fictional sports scenario. Friendly banter calls for human judgment.

## What runs today

Eight fictional contacts, local templates, sample policy rules and an in-memory activity log. Refreshing resets the demo. “Tomorrow” is a session label. No notifications, external messages, real inventory checks or CRM connections are active. The work-only switch changes the draft and display, not the underlying sample records. Use fictional data only.

Run `npm test` for scenario checks and SDK requests against a local mock. Tests need no key or credits.

## What comes next

Test whether people keep more promises and spend less time preparing. Before using real data, add consent and deletion controls, secure storage and source-backed AI suggestions with human review.
