# WhatsApp event broadcast: plan for approval

Draft, 12 Dec 2026. Nothing here is built yet.

**What was asked for:** when a new event is added, every phone number already in
the database gets an automated WhatsApp message with the event's cover photo,
bold text, key highlights, minimal emoji, and the website link.

That is buildable. The blocker is not technical.

---

## 1. The blocker: we do not have permission to send these

This is the part that needs your decision before anything else matters.

**What guests actually agreed to.** The registration checkbox says, word for
word:

> I agree that {club} can store my name and phone number **for this event's
> guestlist**, as described in the Privacy Policy and Terms.

And the Privacy Policy says we process that data **"solely to"**:

- manage the guestlist and verify you at the door
- track venue capacity and entry on the night
- attribute the registration to the inviting PR and calculate their payout
- keep a record of cover charges for accounting

Marketing a *different, future* event is none of those four things. The word
"solely" rules it out, and "for this event's guestlist" ties the number to the
one night they signed up for.

**Three separate problems with sending anyway:**

1. **The promise we made.** We would be doing the exact thing the policy says
   we do not do. That is the kind of thing that ends up in a screenshot.

2. **India's DPDP Act 2023.** Consent has to be specific to a stated purpose.
   A new purpose needs fresh consent. There is no "legitimate interest" escape
   hatch of the kind the GDPR has.

3. **Meta will shut the number down.** This is the practical one. Meta requires
   opt-in before any marketing template, and recommends a separate opt-in per
   message category. Sending to a list that never opted in is the fastest route
   to a banned business number. Recipients who never agreed press "Block" and
   "Report", those two signals drive the quality rating, and a club's guest list
   is exactly the audience that will. Lose the number and you lose the channel.

**So the honest summary:** the feature as described would most likely work for
one or two sends and then get the number restricted, while breaking a promise
we made in writing.

### What fixes it

Add a **second, separate, unticked** checkbox at registration:

> Send me WhatsApp updates about upcoming nights at {club}. You can stop any
> time by replying STOP.

Rules that make it valid: separate from the guestlist consent, not pre-ticked,
registration still works if it is left alone, and the Privacy Policy gains a
matching line.

Cost of this approach: the list starts at zero and fills up from the next
registration onward. That is the real trade-off, and it is worth being blunt
about it.

### Options for the guests already in the database

| | What it is | Verdict |
|---|---|---|
| **A** | Send the broadcast to everyone already stored | Not recommended, and I would want it in writing from you. Breaks the stated purpose and risks the number. |
| **B** | Start the opt-in now, broadcast only to new opt-ins | Clean. Slow start. |
| **C** | One-off **utility** message to past guests asking if they want updates, then broadcast only to those who say yes | Best of the three. Still needs your call: it is one message to people who did not ask for it. Much easier to defend than a marketing blast, since it is short, relevant to a relationship they had with you, and gives them the choice. |

**My recommendation: C, then B ongoing.**

---

## 2. What gets built (assuming the consent question is settled)

### Prerequisites you need to obtain (I cannot do these)

- Meta Business account with **verified business**
- WhatsApp Business Account plus a dedicated phone number (one that is not
  already on the normal WhatsApp app)
- Permanent access token
- **Template approval**, which takes anywhere from minutes to ~24h and can be
  rejected

### Database

```
guests.marketing_opt_in          boolean not null default false
guests.marketing_opt_in_at       timestamptz
guests.marketing_opt_out_at      timestamptz

marketing_contacts               one row per phone, not per registration
  phone (pk), name, opt_in, opt_in_at, opt_out_at, source, last_sent_at

broadcasts                       id, event_id, template, status,
                                 created_by, approved_at, counts
broadcast_messages               broadcast_id, phone, status, wa_message_id,
                                 error, sent_at
```

`marketing_contacts` is keyed by phone, not by registration, because the same
person registers for many nights and must not get the same message four times.
`broadcast_messages` is the audit trail: who was sent what, when, and what came
back. RLS on, no policies, reachable only through SECURITY DEFINER functions,
same as every other table here.

### The message

A WhatsApp **marketing template** with an image header. Template text is fixed
at approval time; only the variables change per send.

```
[ image header: event cover photo ]

*{{1}}*                        ← event name, bold

{{2}}                          ← date and time
{{3}}                          ← venue
{{4}}                          ← one line of highlights

Guestlist: {{5}}               ← link

Reply STOP to opt out.
```

Notes: WhatsApp bold is `*asterisks*`, not markdown. The cover photo must be a
public HTTPS URL, JPEG or PNG, under 5 MB. The opt-out line is not decoration,
it is what keeps the number healthy.

### Trigger: not automatic on create

The request says "once a new event is added". I would not wire it directly to
event creation. A typo in a draft event, or a duplicate row, becomes an
irreversible message to your whole list. Messages cannot be recalled, and each
one costs money.

Instead: creating an event **queues a draft broadcast**. The admin gets an
"Announce on WhatsApp" screen showing the exact rendered message, the cover
photo, the recipient count and the cost, and one confirm button. Same end
result, one deliberate click, no accidents.

### Sending

n8n handles the loop, as already planned for automations:

1. Admin confirms → row in `broadcasts` with status `approved`
2. n8n picks it up, pulls opted-in contacts, excludes opt-outs and anyone
   already sent this broadcast
3. Sends in batches with throttling and retry on 429/5xx
4. Writes every result to `broadcast_messages`
5. A webhook receives delivery and read receipts, and inbound `STOP`, which
   flips `opt_out` immediately

Opt-out must be honoured fast. Guidance circulating says within 24 hours;
treating it as immediate is simpler and safer.

### Cost

India marketing rate is widely reported at about **₹0.8631 per delivered
message** before 18% GST, recently raised from ₹0.7846. Utility messages are far
cheaper at about ₹0.115. So roughly **₹1.02 per recipient including GST**.

- 500 opted-in contacts ≈ ₹510 per announcement
- 2,000 ≈ ₹2,040

Worth confirming against Meta's own rate card before you budget, since the
third-party sources disagree at the margins. This also argues for option C
above: the "do you want updates" message can go out as a cheaper utility
template.

---

## 3. Suggested order

1. Consent checkbox at registration, Privacy Policy updated, opt-in stored
2. Meta account, number, template submitted for approval *(you)*
3. Tables, RLS, SECURITY DEFINER functions, opt-out handling
4. Draft-broadcast queue plus the review-and-confirm screen
5. n8n send loop, delivery webhook, retries
6. Dry run to a handful of numbers you control
7. Option C re-permission message, if you choose it

Steps 1 and 3 are useful no matter which consent option you pick.

---

## 4. What I need from you

1. **Consent: A, B or C?** My recommendation is C, then B.
2. **Who owns the Meta Business account**, and is the business verified?
3. **A dedicated phone number** for WhatsApp, not one already in use on the app.
4. **Draft-then-confirm, or truly automatic?** I recommend draft-then-confirm.
5. **Where do highlights come from?** The event already has a `description`.
   Reuse it, or add a short `highlights` field for this purpose?

---

## Sources

- [Meta: Get opt-in for WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in)
- [WhatsApp Opt-In Rules & Meta Policy Guide (2026)](https://growonbot.com/blog/whatsapp-opt-in-rules-and-best-practices)
- [WhatsApp Business Opt-in Rules: Prevent Bans](https://www.wuseller.com/whatsapp-business-knowledge-hub/whatsapp-business-opt-in-rules-prevent-bans-grow-lists/)
- [WhatsApp Quality Rating explained (2026)](https://getkanal.com/blog/whatsapp-business-quality-rating-explained)
- [WhatsApp Business API Pricing in India (2026)](https://myoperator.com/blog/whatsapp-business-api-pricing-india-2026)
- [WhatsApp Business API Pricing in India: per-message rates](https://amomic.in/blog/whatsapp-business-api-pricing-india)
