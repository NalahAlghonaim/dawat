# Dawat دعوات

Dawat is an invitation studio in Arabic and English. Design a card or a moving invitation, share one link, send personal invites to your guest lists by email or WhatsApp, and see who is coming.

Live at https://dawat-pi-nine.vercel.app (add `?lang=en` for English). You can try everything as a guest without an account.

## What you can do

* Start from a template or a blank card and edit every layer, with stickers, ornaments, photos, fonts, paper and an opening animation
* Export a PNG, an MP4 or a webpage, or host the invitation with RSVP
* Keep guest lists, import them from CSV or Excel, and send each guest a personal link with their name filled in
* Let the message writer draft the invite, reminder or thank you text in Arabic or English

## Open models with Nebius Token Factory

The message writer runs an open model on Nebius Token Factory.

* Code is in [`lib/nebius-writer.ts`](../lib/nebius-writer.ts) and [`app/api/assist/route.ts`](../app/api/assist/route.ts)
* Endpoint `https://api.tokenfactory.nebius.com/v1`, model `Qwen/Qwen3-30B-A3B-Instruct-2507` (set with `NEBIUS_WRITER_MODEL` or `NEBIUS_MODEL_ID`)
* Each written message shows the model name, the response time in ms and the tokens used

## Excel import in a Luxor Sandbox

Uploaded Excel files are never opened on the Dawat server. Each one is copied into a fresh Luxor Sandbox with no internet access, read there by a small Python script, and the sandbox is closed straight after. The guest list comes back as CSV.

* Code is in [`lib/luxor-sheet.ts`](../lib/luxor-sheet.ts) and [`app/api/sheet/route.ts`](../app/api/sheet/route.ts), using `@luxorai/sandbox`
* The import screen shows the sandbox id and how long it took

## Run it yourself

```
npm install
cp .env.example .env.local
npm run dev
```

Fill in `.env.local` with your Supabase project and any keys you want to use, then run the files in `supabase/migrations` in order.

Built with Next.js, Supabase and Vercel.
