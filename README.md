# ∞ Zenisen
*Remember what matters.*

**Your next opportunity might be a 30-second conversation. Be ready for it.**

Zenisen is a voice assistant for people who want to remember a conversation, keep a promise and arrive prepared for the next meeting.

> 2027 is all about voice. Prompting is so 2026.

We’re all selling something. A product, an idea, or a chance to prove ourselves.

You’ve rehearsed your pitch. Then you run into the CFO on the way to coffee. Last week she told you her daughter’s soccer team was one win away from first place. This morning she shared the result.

**“Elena! First place! How did your daughter’s team celebrate?”**

Give her time to tell you. The budget proposal can wait.

That’s why I built Zenisen.

## Why I built this

I sent 200 New Year’s cards with personal notes. Behind them was a spreadsheet of details that mattered to me, right down to knowing which card should end with “Hugs to Frankie.”

Zenisen helps people remember what someone shared, follow through on a promise and find their own words. It’s for job seekers, mentors, founders, teammates and sales professionals.

## Try the prototype

### Your next opportunity might be a 30-second conversation. Be ready for it.

Use Node.js 22.12+ (Node 24 recommended). Create a private `.env` beside `server.mjs` containing `ELEVENLABS_API_KEY` with speech-to-text and text-to-speech access. Keep the file out of version control. Never serve the repository with a generic file server.

```sh
npm ci
npm test
npm start
```

Open [Zenisen on this computer](http://127.0.0.1:8787). In Demo Workspace, click **Talk to Reginald** and pick a fictional contact. Each turn starts with **Start talking** and ends with **Stop & submit** or a 30-second cutoff. Cancel before submission to discard a recording. The first recording requires microphone permission.

1. Say “Brief me on Elena.” Then try “What should I say?” for an opener.
2. Say “Remember that I promised a proposal Friday.” Check the contact and edit the transcript before saving. Discard it if the contact is wrong.
3. Ask “What did I promise?” to hear recent notes. Clear session notes or refresh to forget them.

Voice uses ElevenLabs Scribe v3 for submitted recordings and Flash v2.5 for ElevenLabs replies. The provider receives audio and reply text and may charge credits. The server keeps the key private and serves only allowlisted public files. It binds to loopback for single-user development. Do not expose it as a public service.

Responses use guided English commands and sample contacts, not an open-ended chat model. Use the contact picker for names the app may mishear. Work-only mode blocks personal briefings and notes. The app does not store recordings on disk. Resetting the demo clears local notes but cannot recall data already sent to ElevenLabs.

### Ask Reginald · optional OpenAI conversation

Keep your existing ElevenLabs key. Add `OPENAI_API_KEY` to your private `.env` if you have API access and restart with `npm start`. Keep keys off GitHub. Guided voice and the address book also work without OpenAI.

1. Open **Talk to Reginald → Ask Reginald · OpenAI**. Use fictional data. Discretion hides this feature.
2. Review the text under **Share with OpenAI**. My Workspace starts with no data shared. Choose a single saved contact or a list of open commitments. The list contains names, promises and dates, ordered by due date and limited to 4,800 characters. Check the displayed count. The demo uses sample records.
3. Choose **Ask**, **Brief** or **Rehearse**. Try “Who should I follow up with first and why?” or “Play a CFO evaluating my pitch. Ask one hard question at a time.”
4. Type or dictate. Review the transcription before pressing **Ask Reginald**, or enable **Voice turns** to submit dictated questions and play answers automatically. ElevenLabs receives your submitted recordings and text played with ElevenLabs voices. Voice turns switch off when you change context.
5. OpenAI receives the question, selected context, local date, mode, tone and up to three previous exchanges. The Responses API uses `store: false`. The app keeps chat in the dialog only. Changing shared text or closing the dialog clears chat. Closing cannot recall submitted requests. Responses are suggestions and may be wrong. The model cannot contact people, change the database, schedule reminders or look up live events.

**Estimated spending controls.** Set `ZENISEN_DAILY_USD=0.25` in `.env` to use the default daily allowance, or change it and restart. Zero blocks OpenAI calls. Extraction and conversation share a local SQLite ledger. It tracks tokens and reservations by UTC day without prompts or answers. Requests reserve an estimate based on payload bytes plus overhead and the output limit. Failed requests with uncertain billing keep their reservation for the day. Counts use [GPT-4.1 mini standard rates](https://developers.openai.com/api/docs/models/gpt-4.1-mini) of $0.40 per million input tokens and $1.60 per million output tokens, ignoring cache discounts. This local estimate excludes ElevenLabs and other applications. Check your provider dashboard for actual charges.

### My contacts · persistent memory

1. Switch to **My Workspace** and open **+ New contact → Dictate details**. Try a fictional example such as “I met Sam Lee at Atlas. Sam likes sailing, has a birthday on June 23, and I promised a proposal next Friday.”
2. Use **Append to notes** and fill the name and dates yourself, or choose **Suggest fields with OpenAI**. Optional extraction requires a separate OpenAI API key with billing enabled. Add `OPENAI_API_KEY` to the private `.env` and restart. Only choose Suggest if you have permission to send the transcript to OpenAI. It uses the Responses API with structured output and store disabled. Check dates and names for mistakes.
3. Confirm permission and approve the fields. The raw input is discarded. Suggestions populate empty fields only. You can also transfer a demo draft with **Review for My contacts**.
4. Restart the server. Open **My Workspace → My contacts** and select **Hear brief**. Review the exact text before sending it to ElevenLabs. The saved directory stays separate from the fictional demo picker.
5. Reminders appear in My Workspace and in the address book. The Due filter counts people with at least one due reminder. Birthdays recur annually (March 1 for leap-day birthdays in ordinary years). One open commitment per contact. **Done** clears it. No background notifications.
6. **Review** lets you edit or delete. Discarding a draft never writes it. The activity view shows the last 50 changes. The local audit table retains timestamps, event types and opaque IDs after deletion, without note text.

**Local prototype.** Use fictional data. SQLite stores approved fields in `~/.rapport/contacts.sqlite` outside the checkout, in a user-only directory. This file is not encrypted by the app. Other processes running as your user may read it. There is no multi-user authentication. Never expose the server or commit local data. Deleting a record cannot remove copies in device backups or from external providers. Demo reset and refreshing clear temporary demo notes only.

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

Test whether people keep more promises and spend less time preparing. Before using real data, add encrypted storage, authentication, retention controls and a review of provider data handling.

## Make the assistant yours

Open **Assistant · Reginald**. Choose a name, personality, accent and voice. Preview the fictional sample, then save. The settings apply to both workspaces in this browser. **Greeting name** controls how the assistant addresses you. Restore defaults and save to return to Reginald.

Personality changes the greeting and default Ask tone. Individual drafts keep their own tone and approvals. The assistant name goes to OpenAI with confirmed questions. Guided commands accept the chosen name as an optional prefix.

The original British voice uses ElevenLabs. **Load my ElevenLabs voices** lists up to 100 voices with their accent labels and requires Voices read access. The server rechecks a saved selection after restart. Previews and spoken text using ElevenLabs consume credits. Local English speech voices depend on your device and keep playback on-device. Microphone transcription still uses ElevenLabs. Changing voice does not change language.

## Zenisen and the daily briefing

- **Demo Workspace** starts with eight fictional profiles. Click a status filter again to clear it. Approving a draft does not send it or fulfill either of the two sample commitments.
- **My Workspace** lists only your approved SQLite contacts. Filter by due reminder or open commitment. Open My contacts for the directory, reminders, activity and completion controls. Refresh after a date change.
- **Hear my greeting** uses the local time and current counts. The demo defaults to Tracy. Set a separate greeting name per workspace in the footer. Workspace choice, greeting names and discretion persist in this browser. No autoplay on startup.
- **Talk to Reginald** supports “Reginald, Jordan Bell, quickly” in the demo. In My Workspace, say “Brief me on Sam” with a unique saved first name, or dictate details to start a new contact. Review everything before saving.
- **Elevator Mode** previews a brief with 15, 30 or 60 second targets. Actual speech duration varies. Only ElevenLabs voices send the preview text to ElevenLabs. Waveform animation indicates activity and respects reduced motion.
- **Discretion** hides personal context and drafts in the briefing and restricts audio. Names and counts can remain visible. This is a presentation option, not an access control. A deliberate review of a demo note can still create a new saved contact after approval.

### Existing installations

Keep your current checkout, private `.env`, and `~/.rapport/contacts.sqlite` in place. Zenisen continues to use your existing contacts, browser preferences and cost ledger. The daily limit reads `ZENISEN_DAILY_USD` first, then `GILES_DAILY_USD`, followed by the older `ALISTAIR_DAILY_USD` and `RAPPORT_DAILY_USD` settings. No configuration change is required.
