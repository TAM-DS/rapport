# ∞ Rapport
**Remember what matters.**

We’re all selling something. A product, an idea, or a chance to prove ourselves.

You’ve rehearsed your pitch. Then you run into the CFO on the way to coffee. Last week she told you her daughter’s soccer team was one win away from first place. This morning she shared the result.

**“Elena! First place! How did your daughter’s team celebrate?”**

Give her time to tell you. The budget proposal can wait.

That’s Rapport.

## Why I built this

I sent 200 New Year’s cards with personal notes. Behind them was a spreadsheet of details that mattered to me, right down to knowing which card should end with “Hugs to Frankie.”

Rapport helps people remember what someone shared, follow through on a promise and find their own words. It’s for job seekers, mentors, founders, teammates and sales professionals.

## Try the prototype

Open **index.html** alongside **app.js** in your browser. No installation or credentials required. For a localhost clipboard experience, run `python3 -m http.server 8000 --bind 127.0.0.1` in the repository and visit http://127.0.0.1:8000.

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

Eight fictional contacts, local templates, sample policy rules and an in-memory activity log. Refreshing resets the demo. “Tomorrow” is a session label. No notifications, live AI, external messages, real inventory checks or CRM connections are active. The work-only switch changes the draft and display, not the underlying sample records. Use fictional data only.

Run `node rapport.test.cjs` for scenario checks with Node.js. These tests use a simulated document and do not check visual layout.

## What comes next

Test whether people keep more promises and spend less time preparing. Before using real data, add consent and deletion controls, secure storage and source-backed AI suggestions with human review.
