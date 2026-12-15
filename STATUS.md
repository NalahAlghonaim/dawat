# Local release candidate · 12 December 2026

The Saudi Arabic studio is running locally on port 3214. The separate private Invitations checkout still matches all nine recorded source and configuration hashes. The owner authorized the public GitHub repository NalahAlghonaim/dawat. The original private checkout remains separate.

## Verified locally

- The Next.js production build, TypeScript checks and offline provider contract tests pass.
- A separate real English text-only generation kept quoted wording exact, converted Arabic-Indic time digits and left the absent date and venue empty.
- The first Chrome run selected the original four templates, uploaded original artwork, generated a real Saudi Arabic invitation through Qwen, edited Arabic and mixed-script names and wording, and reopened the saved draft.
- PNG and MP4 both measured 1080 × 1920. Chrome decoded the 14-second video and distinct opening and hold frames. The downloaded guest HTML opened independently with the edited wording, map, calendar event at the correct UTC instant and optional RSVP mail link.
- The browser check exercised missing-field validation, rejected an invalid generation request and checked horizontal overflow and the English heading/selector alignment at 390 pixels. The full run passed against the production build on port 3214. The fictional export files and studio screenshots are in evidence/local-v1.
- Sponsor adapter checks used fabricated responses to verify request construction, model telemetry, error handling and reference-image transport. At that early test, neither provider account was configured for live inference.

## Guest invitations and soundtracks

The current production build passed TypeScript, the provider contract suite and the expanded Chrome studio test. All six templates were selected. The model generated an invitation from a Saudi Arabic brief and reference. Editable wording survived a reload. Chrome decoded a 1080 × 1920 PNG, a moving 14-second silent MP4, a 20-second MP4 with the CC0 piano recording and a 10-second MP4 with audio imported from the previous export. The test measured nonzero audio samples in both music exports and rejected a silent MP4 as a sound source. The imported clip persisted after reopening the studio.

The guest-page check exercised the preview and downloaded envelope, keyboard opening, dark mode, Riyadh countdown through the start time, map, calendar, email RSVP and a phone-sized guest page with JavaScript disabled. A separate visual pass inspected the Arabic gallery, engagement card, and closed and open envelopes. Fictional local examples are in evidence/local-v2. Source research and recording attribution are in docs/DISCLOSURES.md.

## Studio and sponsor update

Six editable templates share the export renderer. Hosts can set paper, ink and accent, add framing or ornament, and keep uploaded artwork in its original colours. Video uses a layered reveal at 30 fps. The three occasion collections offer nine CC0 recordings with independent preview, pause, seeking and selection. The Shelled-generated TypeScript playback controller is integrated in the music picker. Its private screenshot and feedback draft are in the ignored evidence/private folder.

The production browser test passed real local generation, six templates, a reference, saved text edits, palette changes, all three occasion tabs, seeking, quick track switching, cancel and selection. It decoded a 1080 × 1920 PNG, silent 14-second MP4, audible 20-second library MP4, and a 10-second MP4 with imported audio. The standalone guest page passed the map, calendar, RSVP and mobile checks. Fictional artifacts are in evidence/local-v3.

Open Build, Nebius and Shelled are selected in the event portal. The authenticated Nebius catalog included the configured Qwen model. The single authorized design request received HTTP 402 Payment Required from Nebius. There was no successful cloud completion or token telemetry. The installed local Qwen model can generate invitations on this machine. The studio exposes an explicit on-device choice when that model is running.

## Release status

The Merry Shipmas dashboard showed “Create your project.” The public source repository is https://github.com/NalahAlghonaim/dawat. The source is deployed at https://dawat-pi-nine.vercel.app. Project registration, outside-user feedback and submission are pending. Recheck ms_next_step before submission. See docs/TRACKS.md. Restart locally with `npm run studio`.

## Accounts and bilingual RSVP

Prepared Supabase email/password sign-in, account creation, private host drafts, guest links and host-visible RSVP replies. The guest path offers account sign-in or a name-only anonymous session. Replies use one record per invitation and identity and can be updated. Drafts remain private. Publishing and disabling a guest link are explicit host actions.

English testers can open /?lang=en. New samples switch invitation language with the interface. Existing custom wording is preserved. Account and RSVP pages have Arabic and English controls.

At the initial account implementation, the SQL migration was prepared in supabase/migrations/20261212_accounts_rsvp.sql. It enables row-level security, owner-only drafts and attendee-specific reply access. Saving the invitation and its private draft uses one database transaction. The browser uses the publishable key. TypeScript and the production build passed. The owner supplied Supabase settings. A read-only project check accepted the public key and returned PGRST205 because the invitation table is absent. The database migration and anonymous sign-in configuration are pending. Live authentication, database policies and persistence have not been exercised. The owner will configure the database and perform the live tests. No paid AI generation was invoked for this update.


## Claude design integration prepared

Claude Sonnet 5.5 is configured as the default original-layout model, with ANTHROPIC_MODEL available for a model change. Each original-design action first obtains grounded wording from the existing Nebius adapter. Claude then receives the wording, brief and reference thumbnails and returns new vector paths and text boxes. SVG markup and scripts are excluded from the response format. The renderer supports the custom composition across PNG, MP4 and guest-page posters, while preserving earlier templates and saved drafts.

All text and palette colours stay editable. Hosts can move each text block, set its width and size, and change alignment. Vector paths use the paper, ink and accent palette roles. Optional OpenAI illustrations receive the reserved text boxes so that the text layer stays readable.

The shared design instructions use an explicit 5-minute prompt-cache breakpoint. The host's facts and reference images follow that prefix. The UI records returned model, latency, output tokens and actual cache-write/cache-read counts. An unsuccessful Claude request preserves the wording and displays an explicit preset-layout warning. There are no automatic provider retries. Provider calls share the route's time budget.

The owner authorized committing and pushing these changes to main for Vercel to build. The owner requested that builds, tests and paid API calls be left to them. None were run for this integration. Suggested owner checks are English generation, Arabic reference-guided generation within five minutes, editable colours and text placement, saved-draft reload, and all three exports. A cache read is confirmed only if the returned cache_read_input_tokens value is positive.

## Preview feedback and reference-guided artwork

Prepared a frosted preview overlay with animated loading feedback, elapsed time and measured video-export progress. It covers draft opening, reference processing, AI generation, preview rendering, soundtrack preparation, export and full-size or guest preview loading. Reduced-motion preferences are respected.

The generation workflow now asks Claude to produce general art direction from the host text and inspiration images, including material, texture, detail and reserved text areas. The OpenAI image adapter uses that direction and the reference images to generate detailed artwork. The optional animated-foreground choice generates a separate transparent image, with controlled descending, floating, pulsing and glow effects across video and guest-page output. Each design remains driven by its supplied text and references. No example-specific imagery is bundled.

Reference previews are now prepared at up to 768 pixels, with a bounded smaller fallback for complex uploads. This applies to saved drafts as well as new uploads. New references default to a visual-style role. The generated text remains a separate editable layer.

Fixed case-insensitive name grounding and natural English name phrases. Guest pages omit empty name, date, time and venue rows. Existing saved designs remain readable. No builds, tests, generation calls or account changes were run for this update at the owner's request. Live quality and API compatibility require owner testing. Detailed artwork requires OPENAI_API_KEY, and separate animated artwork uses two generated images. The owner authorized committing and pushing the update for Vercel to build.

## Production configuration and studio update

The production Supabase dashboard now lists invitations, invitation_drafts and rsvps, the invoker save_invitation function and the seven invitation, draft and guest access policies. Anonymous sign-in and email confirmation are enabled. The Site URL and redirect list include the production Dawat domain. Custom SMTP is outstanding for confirmation emails to people outside the Supabase project team. Guest RSVP uses anonymous authentication. This inspection used dashboard configuration only.

The pending local release adds WhatsApp sharing and a JPEG preview derived from the published invitation, including its foreground. Published HTML and the preview resolve the publication flag on each request. Hosts can page and filter replies and see attendance totals. Cloud drafts preserve uploaded audio. The hosted page can reduce image resolution to fit the existing database limit while the local export keeps full resolution.

Claude Haiku 5.5 handles a standard brief, references, wording and layout in one request. Optional custom illustrations use OpenAI. The Nebius sponsor flow is available at /?engine=nebius and reports actual completion telemetry when invoked. Templates, changes to lettering, free ornament animation and exports run on the device. Options include Umm al-Qura Hijri dates, guest forms of address, Aref Ruqaa and Reem Kufi. The preview takes priority on smaller screens and draft storage errors release the editor.

The owner is handling builds, tests and paid calls. No live RSVP, message or AI request was made during this update.

## Personalisation and guest-page update

Local changes add text-block controls for alignment, centering, position, width, size, colour and typeface across presets and generated designs. Text defaults to centered. The gallery includes fourteen designs with occasion and minimal filters. Guest options include envelope, card reveal, curtain and build openings, calendar visibility and location links.

The hosted invitation fills the page without studio navigation. RSVP opens in a native dialog using the existing account or anonymous-guest flow. Existing published letters from the last release receive the current approved interaction script when served. Language is selected on the server from the URL and preference cookie, then supplied to studio and account initial rendering. Dashboard cards use responsive spacing.

Keyboard focus, labelled controls, low-contrast feedback, native dialog Escape/focus behavior and reduced-motion styling are included. Builds, tests and paid calls remain reserved for the owner. This update is local and awaits release approval.

## Reference restraint and separate envelope motion

Prepared a separate paper/envelope presentation shared by generated design settings, Canvas video and the hosted guest opening. The envelope colour is editable independently. The image model receives paper-only instructions for stationery, preserving lace and blank space and excluding baked envelope, seal and unsolicited props. The planner chooses stationery from the brief/references. Existing flattened artwork needs regeneration to obtain a separate paper layer.

Removed the Riyadh label from the editor and guest text. The frosted loader now animates the same flower icon used by the logo. Added restrained card hover, checkbox feedback, notice entrance and preview title reveal, with reduced-motion guards. Builds, tests and paid generation remain reserved for the owner.

## Paper silhouettes

The design planner now chooses straight, rounded, arched, scalloped or a bounded custom path from the reference. Irregular image generation requests transparent space outside the paper and through lace holes. The renderer preserves that alpha across preview, PNG and guest posters, with a cut-edge mask for code-drawn paper. Video receives an opaque backdrop. Existing drafts default to a rectangle and the editor can override the selected edge. Envelope styling uses classic folds and an unmarked circular seal. Tests, builds and paid calls remain reserved for the owner.

## Release usability pass

The editor now has four focused sections: details, text and colours, paper and envelope, and guest page. Seal is opt-in and the guest dark-mode control and its script are removed. Cloud draft editing retains the invitation identity; a separate save-as-new action creates copies, and updating a published invitation is explicit. Password recovery is implemented using Supabase email delivery. Event calendar export and countdown resolve the selected IANA time zone, including daylight-saving offsets, and reject nonexistent local event times.

Read-only release review found that public email signup/recovery still requires a custom SMTP sender, paid generation limits are process-local and need durable quotas before unrestricted public use, and current release changes need owner-run build, browser/accessibility checks and export/RSVP verification. These remain release requirements. No builds, tests, paid inference or external messages were executed.

## Release essentials and five-layer templates

Applied 20261212163057_release_controls.sql and 20261212164523_guest_privacy.sql through the signed-in production SQL editor. Both returned success. The schema now enforces plus-one limits, total attendance capacity, RSVP closing/deadlines and owner/guest data deletion. Capacity checks lock the event row before counting attendance. Quota reservations use locked per-day database counters, confirmed accounts and request identities, independent of Vercel instances. Defaults are 10 design attempts and 5 reserved image calls per account per UTC day, with a whole-site cap of 100 attempts and 50 image calls. Reservations are consumed by failed provider attempts too.

The app prepares host controls, party totals, full CSV export with formula-safe cells, account reauthentication/deletion, individual invitation deletion, guest reply deletion, privacy disclosures, support tickets and the supplied Gmail support address. Signup confirmation resend and password recovery use Supabase's SMTP transport. The owner must create a Gmail App Password and finish SMTP configuration personally. No email or paid inference was sent.

Claude now plans up to five visual artifacts, including generated paper artwork, with image artifacts separately opted in. Objects support translation, size, rotation, colour, opacity, visibility, lock, z-order and motion. Original motifs remain editable through the same controls. PNG, video, guest HTML and WhatsApp preview composite the resulting layers. Designs can be saved as reusable local templates, keeping event text separate.

The database advisor was refreshed after the schema changes. No error was reported. Warnings included existing unrelated public definer functions and anonymous-policy heuristics. The new protected definer functions reside in the unexposed dawat_private schema. No application tests, builds or provider calls were run, following the owner's testing boundary. Application changes remain local and unpushed.

## Coherent interface and complete invitation planning

Prepared a shared flower-brand header, navigation, footer, form styling and mobile layout across the studio, account, sign-in, support and privacy pages. Dashboard invitations use compact rows with live/draft filtering, server-side title search, primary edit/reply actions, sharing and secondary management options. Added missing-page and retry screens. Switching studio language now updates the URL and language cookie. Opening a different cloud invitation asks before replacing a non-sample device draft.

Claude Sonnet 5.5 is now the default planner unless ANTHROPIC_INVITATION_MODEL overrides it. It receives larger bounded reference previews and a structured instruction set covering visible materials, object relationships, paper/envelope colour roles, copy hierarchy, actual text geometry, up to five visual objects, opening motion and music. The old preset arrangement conversion and dominant-pixel palette override no longer replace its composition. Editable vector objects support fills and stroke widths. Explicit complete month-name dates and AM/PM times can be grounded from Arabic or English briefs; ambiguous slash dates stay unfilled. The model change increases future token cost; no paid completion was made to evaluate quality.

The music library has 15 local CC0 excerpts, eight occasion filters, eight moods, bilingual search and descriptions. The planner chooses a catalogue track or silence in the same design request. Users can preserve manual choices and imported audio. Website exports and hosted invitations now receive the selected soundtrack, with native playback controls and no looping. A guest opening the invitation initiates playback, subject to browser permission. Audio is embedded, including a bounded mono version of uploaded audio, rather than fetched from an external music service.

Replaced conflicting guest-envelope CSS and delayed state handling with one reduced-motion-aware opening/closing flow, guarded repeated activation, lifecycle cleanup and stable scroll reset. Existing recognised published invitations receive the current script and style while retaining design colours. Hosted CSP permits embedded audio only. Inline RSVP styling now matches the rest of the app; RSVP sign-in detours preserve party counts and standalone forms link back to the invitation.

Hosts can share a published invitation through their own email app and provide an optional contact email for direct guest messages. This is a compose action, not a server-side email sender. Website replies remain in the host dashboard; automatic RSVP email notifications and Google/Apple account connectors have not been added. Supabase signup/recovery email delivery still needs the owner's Gmail App Password and SMTP save.

Only source review, media asset preparation and git diff --check were performed for this update. No typecheck, build, application/browser tests, database test queries, paid inference, message sending, commit, push or publishing were performed. Merry Shipmas MCP tools are unavailable in this session; connect through https://app.merryshipmas.com/mcp and recheck ms_next_step before submission. This patch is local and awaits owner acceptance.

The owner reports SMTP setup completed. Email delivery and the remaining release acceptance checks are reserved for owner testing. The owner authorized committing and pushing the current interface, generation and music update.

At the owner’s request, account generation quotas and whole-site design/image caps are temporarily bypassed by the server during development. DAWAT_GENERATION_LIMITS_ENABLED=true restores the database reservations and caps. Confirmed-account authentication and input/format validation remain enabled. No paid generation or tests were run for this change.

Generation-error investigation: the owner supplied a Grammarly body-attribute hydration warning and a failed design request. Added body-only hydration warning suppression and safe provider/validation diagnostics, including API billing restrictions returned with HTTP 400. A read-only Claude model-catalog request succeeded and included claude-sonnet-5-5. No completion was requested. The original upstream error body had been discarded, so the exact failure is awaiting the owner’s next attempt with diagnostics enabled.

The owner’s follow-up confirmed an upstream Claude HTTP 400 with no preserved parameter detail. Simplified the generation schema to a single typed text-placement array instead of six repeated nested placement objects; the adapter converts it to the existing editable composition after checking field uniqueness. Redacted provider explanations are now logged and exposed only in development errors so a subsequent owner attempt identifies the exact rejection rather than losing its explanation. No generation, tests or builds were run to validate this change. Schema complexity is a suspected cause, not a confirmed diagnosis.

## Layer-first invitation build · 13 December 2026

The root route is now an Arabic/English introduction page with a CSS invitation/envelope illustration, restrained scroll-linked tilt, three workflow steps and output-format explanations. The preserved studio lives at /studio. Header studio/template links, account draft editing and sign-in studio links use the new route. Old root template/sponsor query links redirect into the studio. The homepage offers a pause control and respects reduced-motion preferences.

The editor is reorganised into Text, Elements, Style and Guest sections. A single text selector groups wording, typeface, explicit font size, colour and alignment; placement, area sizing and auto-fit are secondary controls. Design palette edits update matching text/vector layer colours. Element controls group layer selection, movement, proportional resize, animation and optional advanced settings. Hosts can upload transparent cutouts, replace their images while keeping placement, tint images, hide/lock/reorder elements and save reusable templates. The preview exposes draggable image/vector layers and keyboard arrow movement, with sidebar alternatives. Existing saved data remains compatible.

Claude now decides whether generated paper artwork is necessary and reserves only the visual slots it needs, up to five total. It identifies the most relevant reference per object and plans separate image cutouts rather than flattening detachable features into a background. Image jobs run at most two at a time without automatic retries. Unknown text stays blank; visual-only briefs no longer receive generic fallback headings or prose. The export action allows unknown details to remain empty and validates only supplied date/time/contact fields. Users confirm a clearly described current-draft replacement before every generation. Replacement occurs only after success, and a new generation detaches from the previous cloud invitation identity.

Motion controls include delay, duration and strength, shared by Canvas video and guest-page layers. Static preview/PNG rendering uses the fully revealed nominal composition. Guest pages offer an always-available pause control for artifact motion; reduced-motion styling remains enabled. Curtain opening is also represented in Canvas output. Audio settings appear only for video or webpage formats. Generation is instructed to use still layers and silence for image output.

The soundtrack catalogue now contains 66 local recordings, with nine occasions and twelve moods, Arabic/English search and descriptions. Fifty-one CC0 recordings were added with source provenance in public/audio/SOURCES.json. The full descriptive catalogue is included in the planner's cacheable system prefix so it can choose a suitable track or silence without a separate music-selection model call.

No paid generation, application tests, browser tests, typecheck or production build was run. Source review, licensed-media preparation, local-server process inspection and git diff --check were performed. The previous upstream Claude HTTP 400 remains unverified with an owner-run generation; detailed redacted rejection reporting is present. SMTP completion is owner-reported. Generation quotas remain disabled for development. Recraft was researched only and is not connected. No commit, push, message sending, account change or publishing was performed for this build.
