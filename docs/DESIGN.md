# DESIGN.md — "Nota" (working title) · Direction A: Bon Nota
Shared by Customer app and Owner app. Mobile-first 390x844. UI language: Bahasa Indonesia. Single source of truth: add missing tokens here, never invent one-offs.

## 1. Visual Theme & Atmosphere
The world is the Indonesian order pad: the nota a warung waiter writes with a ballpoint, tears along a perforation, and clips to a spindle. Every order in this product is that nota made digital. Paper is a neutral cool grey, ink is near-black, ballpoint cobalt is the only brand hue (primary actions, links), a highlighter yellow marks what needs attention (the Baru pill, "perlu tindakan"), and terminal or alarm states are real stamps: outlined, transparent, uppercase. Table numbers are the one loud typographic moment: big, monospaced, stamped.

The Customer app borrows Airbnb's structure (photo-first cards, layered soft shadows, circular controls, a scrolling pill category bar) but cuts the cards like tickets: a photo on top, a dashed tear line, details below. Food photography supplies the color; the UI stays calm and cool around it so the food looks warm. The Owner app borrows Wise's clarity (pill actions, ring shadows, press-and-shrink feedback) and reads like a ledger: dense rows, big tabular rupiah, status stamps. Same tokens, different density.

Boldness is spent in one place: the tear line and stamped table number on order surfaces. Everything else is quiet.

**Key Characteristics:**
- Cool paper ground (#F2F2F1), white ticket/panel surfaces, ballpoint cobalt (#1F3FB8) as the only brand hue
- Highlighter yellow (#FFE45C) is a fill behind ink text only, never text or a border; used only for the Baru pill and the Owner "Perlu tindakan" count
- Vermilion stamp (#C9361A / text #A82A12) reserved for unpaid, cancelled, error
- Mono face only for table numbers, rupiah and order/reservation IDs; never for labels, times, dates, quantities, phone numbers
- Signature: dashed tear line with side notches on order/receipt surfaces
- Pills for actions and chips; 12px panels; 20px ticket cards; no uniform rounding
- Press feedback: scale(0.97) on every tappable element
- Sentence-case Bahasa Indonesia labels; the only uppercase is the terminal-state stamp (LUNAS, SELESAI, DIKONFIRMASI, BELUM BAYAR, DIBATALKAN, HABIS)
- One selected style everywhere: ink fill with white content

## 2. Color Palette & Roles
### Primary
| Role | Hex | Usage |
|---|---|---|
| Primary (Tinta Kobalt) | #1F3FB8 | CTA fill, secondary button text, links, focus, toggle-on track, setup progress bar, unread dot, stepper done dot, Diproses pill text. Not for active tab label, selection, Baru/Menunggu |
| Primary Dark | #172F8F | CTA hover |
| Primary Pressed | #12266F | CTA active |
| Primary Light | #DDE4FA | Secondary button fill, Diproses pill fill, info tint. No longer means "selected" |
### Accent
| Role | Hex | Usage |
|---|---|---|
| Highlighter | #FFE45C | Baru pill, Owner "Perlu tindakan" count, fill only, ink text on top |
| Highlighter Dark | #F5CF1E | Highlighter hover/pressed |
| Highlighter Tint | #FFF3BF | Warning banner fill (text #6B5200) |
### Interactive States
| Role | Hex | Usage |
|---|---|---|
| Link Default | #1F3FB8 | Links |
| Link Hover | #172F8F | Hover |
| Link Visited | #172F8F | Visited (same as hover; app has few external links) |
| Focus Ring | #1F3FB8 | 2px white gap + 2px ring |
| Error (Stamp) | #C9361A | Error icon, solid error fills with white text on top (terminal stamps use #A82A12 border and text on transparent) |
| Error Text | #A82A12 | Error text/border on white, paper or #FCE6E0 |
| Error Tint | #FCE6E0 | Error banner and Batalkan button fill (no longer a stamp fill) |
| Success | #1B7444 | Lunas, selesai, dikonfirmasi (stamp border and text), tersedia |
| Success Tint | #DCF1E4 | Success banner fill; "Buka" pill fill (applied); no longer a stamp fill |
| Warning Text | #6B5200 | Text on #FFF3BF |
### Neutral Scale
| Role | Hex | Usage |
|---|---|---|
| Neutral 950 (Tinta) | #17181C | Primary text, dark button |
| Neutral 800 | #4B4E56 | Secondary text |
| Neutral 600 | #62656D | Tertiary text, placeholder, inactive nav |
| Neutral 400 | #85888F | Input border (3.55:1 on white), toggle-off track, disabled text |
| Neutral 200 | #D7D8DB | Borders, dividers |
| Neutral 100 | #E7E8EA | Disabled fill, sheet handle area, subtle bg |
| Neutral 50 | #F2F2F1 | Page ground (Paper) |
### Surface & Borders
| Role | Hex | Usage |
|---|---|---|
| Surface Primary | #FFFFFF | Tickets, panels, sheets, nav bar |
| Surface Secondary | #E7E8EA | Inset areas, disabled |
| Border Default | #85888F | Inputs (UI contrast >= 3:1) |
| Border Subtle | #D7D8DB | Dividers, card hairlines |
| Tear Line | #C4C6CB | Dashed perforation (decorative, no contrast requirement) |
| Desktop Backdrop | #DBDCDF | Behind phone frame on desktop |
### Shadow Colors (base rgb 23,24,28)
| Role | Value | Usage |
|---|---|---|
| Shadow Light | rgba(23,24,28,0.05) | Ambient |
| Shadow Medium | rgba(23,24,28,0.09) | Card lift |
| Shadow Heavy | rgba(23,24,28,0.18) | Sheet, modal |
### Photo placeholders (prototype only, replace with real photography)
#D9A066 · #8FA66B · #C65D3B · #E3B94F · #6E8FA3 · #B07A8A (flat blocks, ink label)

### Contrast (computed with exact WCAG 2.x luminance script, Phase 7 palette)
| Text / Background | Ratio | Need | OK |
|---|---|---|---|
| #17181C / #F2F2F1 | 15.84 | 4.5 | yes |
| #17181C / #FFFFFF | 17.74 | 4.5 | yes |
| #4B4E56 / #F2F2F1 | 7.43 | 4.5 | yes |
| #4B4E56 / #FFFFFF | 8.32 | 4.5 | yes |
| #4B4E56 / #E7E8EA | 6.79 | 4.5 | yes |
| #62656D / #F2F2F1 | 5.20 | 4.5 | yes |
| #62656D / #FFFFFF | 5.83 | 4.5 | yes |
| #62656D / #E7E8EA | 4.76 | 4.5 | yes (close) |
| #FFFFFF / #17181C | 17.74 | 4.5 | yes (selected chips) |
| #FFFFFF / #1F3FB8 | 8.53 | 4.5 | yes |
| #FFFFFF / #172F8F | 11.42 | 4.5 | yes |
| #1F3FB8 / #DDE4FA | 6.72 | 4.5 | yes |
| #1F3FB8 / #F2F2F1 | 7.62 | 4.5 | yes |
| #17181C / #FFE45C | 13.94 | 4.5 | yes |
| #FFFFFF / #C9361A | 5.22 | 4.5 | yes |
| #A82A12 / #FCE6E0 | 5.84 | 4.5 | yes |
| #A82A12 / #FFFFFF | 6.99 | 4.5 | yes (stamp) |
| #A82A12 / #F2F2F1 | 6.24 | 4.5 | yes (stamp on paper) |
| #C9361A / #FCE6E0 | 4.36 | 4.5 | NO: never use #C9361A as text on tint, use #A82A12 |
| #1B7444 / #FFFFFF | 5.79 | 4.5 | yes (stamp) |
| #1B7444 / #F2F2F1 | 5.17 | 4.5 | yes (stamp on paper) |
| #1B7444 / #DCF1E4 | 4.89 | 4.5 | yes |
| #6B5200 / #FFF3BF | 6.65 | 4.5 | yes |
| #85888F / #FFFFFF | 3.55 | 3.0 (UI) | yes, borders/icons/toggle track only, not text |
| #85888F / #F2F2F1 | 3.17 | 3.0 (UI) | yes (barely) |
| #85888F / #E7E8EA | 2.90 | 3.0 (UI) | NO |
| #FFE45C / #F2F2F1 | 1.14 | n/a | highlighter is never text or border |

## 3. Typography Rules
**Primary (display + headings):** Familjen Grotesk (Google Fonts) 500/600/700
**Secondary (body/UI):** Onest (Google Fonts) 400/500/600
**Mono (table numbers, rupiah, IDs only):** Spline Sans Mono (Google Fonts) 500/600, `font-variant-numeric: tabular-nums`
Fallbacks: `system-ui, sans-serif` / `ui-monospace, monospace`. Latin charset only (Bahasa Indonesia needs no extended set).

| Role | Font | Size | Weight | Line Height | Letter Spacing | Notes |
|---|---|---|---|---|---|---|
| Display Hero | Familjen Grotesk | 32px / 2rem | 700 | 1.1 | -0.02em | Login/onboarding only |
| Display Large | Familjen Grotesk | 26px / 1.625rem | 700 | 1.15 | -0.015em | Screen titles, restaurant name |
| Section Heading | Familjen Grotesk | 20px / 1.25rem | 700 | 1.25 | -0.01em | Section titles |
| Sub-heading | Familjen Grotesk | 17px / 1.0625rem | 600 | 1.3 | 0 | Card titles, menu item names |
| Body Large | Onest | 16px / 1rem | 400 | 1.5 | 0 | Lead text, input text (16px stops iOS zoom) |
| Body | Onest | 15px / 0.9375rem | 400 | 1.5 | 0 | Standard text |
| Button | Onest | 15px / 0.9375rem | 600 | 1 | 0.01em | All buttons, sentence case |
| Small | Onest | 13px / 0.8125rem | 400 | 1.45 | 0 | Metadata, helper text |
| Caption | Onest | 12px / 0.75rem | 500 | 1.4 | 0.01em | Chips, timestamps, badges (12px minimum) |
| Table Stamp | Spline Sans Mono | 40px / 2.5rem | 600 | 1 | -0.02em | Big table number only |
| Numeral | Spline Sans Mono | 15px / 0.9375rem | 500 | 1.3 | 0 | Rupiah, order/reservation ID, table-number badges and picker chips only |
| Numeral (other) | Onest | 13-15px | 500/600 | 1.3 | 0 | Times, dates, quantities, steppers, phone numbers, hours, distances, timestamps (tabular-nums) |
| Count tile | Familjen Grotesk | per tile | 700 | 1.1 | 0 | Owner Ringkasan count tiles; reservation date-chip day numbers use Familjen Grotesk 600 |

Rules: no uppercase tracking labels; the only uppercase allowed is the terminal-state stamp (Familjen 700, 12px, +0.04em). Mono is used only for table numbers, rupiah and order/reservation IDs.

## 4. Component Stylings
### Buttons (pill)
**Primary**
| Property | Value |
|---|---|
| Background | #1F3FB8 |
| Text Color | #FFFFFF |
| Font | Onest, 15px, 600 |
| Height / Padding | 48px (Owner compact 44px) / 0 24px |
| Border Radius | 9999px |
| Border | none |
| Shadow | none (L0) |
| Hover Background | #172F8F |
| Hover Shadow | 0 4px 12px rgba(31,63,184,0.25) |
| Focus Ring | 0 0 0 2px #FFFFFF, 0 0 0 4px #1F3FB8 |
| Active Background | #12266F |
| Active Transform | scale(0.97) |
| Disabled Background | #E7E8EA |
| Disabled Text | #85888F |
| Transition | transform 100ms ease, background 150ms ease |

**Secondary:** bg #DDE4FA, text #1F3FB8, hover bg #CBD6F6, same size/radius/press/focus.
**Dark/Inverse:** bg #17181C, text #FFFFFF, hover bg #232845, same size/radius/press/focus. Used for "Bayar sekarang" and destructive-confirm contexts needing weight.
**Destructive:** bg #FCE6E0, text #A82A12, hover bg #F8D3CA (Batalkan pesanan).
**Circular control:** 44x44, 9999px, bg #FFFFFF, shadow L2, icon #17181C 24px (back, heart-less carousel arrows, close).

### Cards
**Ticket card (Customer):**
| Property | Value |
|---|---|
| Background | #FFFFFF |
| Border | none (shadow carries edge) |
| Border Radius | 20px |
| Padding | photo full-bleed (16:10) / body 16px |
| Shadow | L2 |
| Hover Shadow | L3 |
| Tear line | 1.5px dashed #C4C6CB between photo and body (list cards) or between items and total (receipt); 12px semicircle notches at both ends in #F2F2F1 |
| Transition | box-shadow 200ms ease, transform 100ms (active scale 0.98) |

**Panel (Owner):** bg #FFFFFF, radius 12px, padding 16px, shadow L1 (ring), no hover shadow, active scale 0.98 if tappable.
**List row (Owner):** min-height 56px, padding 12px 16px, divider 1px #D7D8DB, tappable rows scale 0.99.

### Inputs
| Property | Value |
|---|---|
| Background | #FFFFFF |
| Border | 1.5px solid #85888F |
| Border Radius | 12px |
| Padding | 12px 16px (height 48px) |
| Font | Onest, 16px, 400, color #17181C |
| Placeholder Color | #62656D |
| Focus Border | #1F3FB8 |
| Focus Ring | 0 0 0 3px rgba(31,63,184,0.25) |
| Error Border | #A82A12 (+ message in #A82A12, Small) |
| Disabled Background | #E7E8EA |
Label above, Small 13px 500 #4B4E56. Toggle: 52x32 pill, on #1F3FB8, off #85888F (3.55:1 on white), knob #FFFFFF.

### Chips, Stamps, Badges
- **Category chip (pill bar):** 36px visual height (44px hit area), padding 0 16px, radius 9999px, Caption-to-Small 13px 500; off: bg #FFFFFF + shadow L1, text #17181C; on: bg #17181C, text #FFFFFF. Horizontal scroll, 8px gap.
- **Stamp (terminal/alarm states):** real stamps: transparent fill, 2px inside border and text in one color, radius 4px, Familjen 700 12px uppercase +0.04em, optional -2deg rotation (max one per screen). Success #1B7444: LUNAS, SELESAI, DIKONFIRMASI. Error #A82A12: BELUM BAYAR, DIBATALKAN, HABIS. #DCF1E4 and #FCE6E0 are no longer stamp fills.
- **Progress pill (in-progress states):** sentence case, radius 9999px, Onest 600 12px, no border. Baru #FFE45C/#17181C; Diproses #DDE4FA/#1F3FB8; Menunggu #E7E8EA/#4B4E56.
- **Buka pill (applied):** the 5 former "BUKA" chips are now a sentence-case "Buka" pill #DCF1E4/#1B7444 (Onest 600 12, radius 9999).
- **Selected rule:** one selected style = #17181C fill with white content, for table chips, date chips, time chips, category chips, the Dine-in/Take-away segment and the active tab pill. Selected payment row = 2px #17181C border + ink radio. #DDE4FA does not mean selected.
- **Date chip (reservasi):** day label + date in Onest 500/600 tabular; the day number uses Familjen Grotesk 600 (not mono); selected = #17181C fill with white content.
- **Time chip (reservasi):** 44px pill, 3 per row; off #FFFFFF + L1, text Onest 500 15 tabular #17181C; on #17181C with white text; full = #E7E8EA with "penuh" label in #85888F (disabled).
- **Owner menu row:** 48px thumb (8px radius), name Onest 15 500, price mono 15 (rupiah) under the name (not right-aligned, to leave room for the availability toggle on the right), toggle 52x32. Unavailable: name + price #62656D and a HABIS stamp (outlined #A82A12).
- **Owner setting row (toggle / stepper):** white 12px panel (L1), padding 12 16, label Onest 15 600 + helper 13 #4B4E56, control on the right.
- **Setup progress:** "Langkah N dari 3 · <step>" Onest 13 500 #4B4E56 over 3 segments, 4px high, 2px radius, done #1F3FB8, todo #D7D8DB. Owner setup steps: Profil, Menu, Meja (NFR-06 <= 30 min).
- **Setup banner:** #FFF3BF fill, 12px radius, title Onest 15 600 #17181C, body 13 #6B5200, chevron right; whole banner is the tap target.
- **Owner tab icons:** Ringkasan = bar chart, Pesanan = receipt, Menu = fork and knife, Meja = table, Pengaturan = sliders (stroke 1.75, 24px).
- **Notification row:** inside a white 20px panel (L2), 1px #D7D8DB dividers, bare 24px icon, title Onest 15 600, body 13 #4B4E56, time Onest 500 13 tabular #62656D (not mono); unread = 8px #1F3FB8 dot under the time.
- **Table badge:** 2px solid #17181C, radius 8px, padding 4px 10px; "Meja" Caption + number Table Stamp scaled to 28px mono 600. The 40px version is for order detail headers.
- **Order detail (Owner):** receipt ticket (20px, L2, tear line + notches) with 40px table badge, order id mono 20, status stamp, items with mono prices, total mono 20; state line 13px #4B4E56 under the ticket; destructive 'Batalkan pesanan' pill 44px (#FCE6E0/#A82A12) above the bottom bar; take-away uses a 'Bawa pulang' label (#E7E8EA, 8px radius) in the table-badge slot.
- **Tagihan (bill, Customer):** ticket card (20px, L2) with a dashed tear line and notches; total in mono, outlined BELUM BAYAR stamp (#A82A12), deadline line "Bayar sebelum 12.36" (Onest 13 #4B4E56), payment method name, then one method block at a time: QRIS = 180x180 QR placeholder + merchant line, transfer = bank, account number (mono) and name, e-wallet = number. Primary pill "Saya sudah bayar" below. Bound-text exception: a text node bound to a variable (total, pay/name, Owner "Pembayaran masuk" body) keeps one font for the whole node, so it stays Onest; the mono rule applies where the rupiah is its own unbound text.
- **Verifikasi pembayaran (Customer):** ticket card (20px, L2) with tear line and notches; a loading ring in cobalt #1F3FB8 on a #D7D8DB track, "Memeriksa pembayaran" (Familjen 600), "Menunggu konfirmasi dari" + the method name bound to pay/name, bound total, small line "Biasanya kurang dari 1 menit" (Onest 13 #4B4E56), and a bare text button "Simulasikan pembayaran gagal" (Onest 600 15, cobalt). The frame advances by AFTER_TIMEOUT to Status.
- **Pembayaran gagal (Customer):** same ticket card with an error icon (#C9361A, fill-only icon, no tinted square), "Pembayaran gagal", outlined BELUM BAYAR stamp (#A82A12), explanation (Onest 13 #4B4E56), total in mono + method. Bottom bar is two buttons, 140px high bar: "Coba bayar lagi" (primary) and "Ganti metode" (secondary).
- **Variable toggle (pattern):** a toggle that must drive other screens is not a Toggle component instance. Draw On and Off visuals as two stacked layers (track + knob), bind visibility of On to a boolean var (own/m_x) and of Off to its pair (own/m_x_off); the whole row is the tap target with a CONDITIONAL that flips both. Helper text such as "Nonaktif: pelanggan tidak melihat metode ini" is bound to the Off boolean. Used for the three payment methods in Owner Metode pembayaran.
- **Filter chips (second row, Owner Pesanan):** Semua / Lunas / Belum bayar under the status chips; same chip style (off = #FFFFFF + L1, selected = #17181C with white text, selected overlay bound to a variable); payment labels on rows are outlined stamps (LUNAS green, BELUM BAYAR red) with the method in Onest 13.
- **Dialogs and overlays (prototype rule):** a dialog is a scrim + card pair placed as an ABSOLUTE, full-frame (x 0, y 0, 390x844), topmost layer of the screen, never an auto-layout child of Body (the Status "Dialog batalkan" 62:26 / 62:47 bug: scrim started below the receipt, card sat off-screen at y~870 and blocked buttons). Scrim covers the whole frame; card sits around y=280 with the destructive confirm ("Ya, batalkan") and a safe exit ("Kembali"); visibility bound to a boolean (bt/dlg).
- **Cart bar copy:** the sticky bar on restaurant Detail reads "Lihat keranjang · N item" + total (the target is Keranjang, not the "Pesanan" history tab). Service mode terms: "Dine-in" and "Bawa pulang" (Owner badge, order meta).
- **Border contrast rule:** #85888F borders/toggle tracks on #FFFFFF (3.55:1) or #F2F2F1 (3.17:1); on #E7E8EA (2.90) they fail 3:1.

### Navigation
| Property | Value |
|---|---|
| Background | #FFFFFF, top ring 0 -1px 0 rgba(23,24,28,0.08) |
| Height | 64px + safe-area-inset-bottom |
| Link Color | #62656D (icon 24px + Caption label) |
| Link Hover Color | #17181C |
| Active Link Color | #17181C label (Onest 600 12); icon white on the pill |
| Active Indicator | 56x32 pill #17181C behind icon, icon white |
| Mobile Menu Background | n/a (bottom sheet #FFFFFF, radius 20px 20px 0 0, L3) |
Customer tabs (4): Jelajah, Pesanan, Reservasi, Notifikasi. Owner tabs (5): Ringkasan, Pesanan, Menu, Meja, Pengaturan. Top bar: 56px, title Display Large 26px or Section 20px, back = circular control.
Icons: Phosphor Regular, 24px, drawn inline as SVG, bare (never in tinted rounded squares). Active tab pill is the single exception (white icon on ink pill).

## 5. Layout Principles
**Base Spacing Unit:** 4px
**Spacing Scale:** 4, 8, 12, 16, 20, 24, 32, 40, 48, 64
**Grid:**
| Property | Value |
|---|---|
| Max Container Width | 390px app frame (viewport width on real phones) |
| Grid Columns | 4 |
| Column Gap | 12px |
| Row Gap | 16px |
| Screen padding | 16px |
**Section Spacing:**
| Context | Value |
|---|---|
| Between major sections | 32px |
| Between sub-sections | 24px |
| Between content blocks | 12px |
**Border Radius Scale:**
| Size | Value | Usage |
|---|---|---|
| Small | 8px | Table badge, thumbnails |
| XS | 4px | Terminal-state stamps |
| Medium | 12px | Inputs, Owner panels |
| Large | 20px | Ticket cards, bottom sheets (top corners) |
| Full | 9999px | Buttons, chips, progress pills, toggles, circular controls, avatars |
Customer: photo-first, ticket list is single column, 16:10 photos. Owner: single column, rows >= 56px, numbers right-aligned in mono, summary tiles 2-up.

## 6. Depth & Elevation
| Level | Name | CSS box-shadow | Usage |
|---|---|---|---|
| 0 | Flat | none | Page, text, buttons at rest |
| 1 | Ring | 0 0 0 1px rgba(23,24,28,0.12) | Owner panels, off-state chips |
| 2 | Ticket | 0 0 0 1px rgba(23,24,28,0.04), 0 2px 6px rgba(23,24,28,0.05), 0 6px 14px rgba(23,24,28,0.09) | Customer cards, circular controls |
| 3 | Raised | 0 0 0 1px rgba(23,24,28,0.04), 0 4px 12px rgba(23,24,28,0.10), 0 10px 24px rgba(23,24,28,0.10) | Hovered ticket, bottom sheet, sticky cart bar |
| 4 | Floating | 0 8px 20px rgba(23,24,28,0.14), 0 24px 48px rgba(23,24,28,0.18) | Modal, phone frame on desktop |
Motion: press scale 0.97 / 100ms; sheet 240ms cubic-bezier(0.2,0.8,0.2,1); everything off under `prefers-reduced-motion`.

## 7. Do's and Don'ts
### Do's
1. Put the table number in Table Stamp mono (#17181C on a 2px ink-bordered badge) on every dine-in surface.
2. Use #FFE45C only as a fill behind #17181C text (Baru pill, "perlu tindakan" count). Pending: Status stepper "now" marker (10:25, 13:238) still uses it. Masuk wordmark is now plain ink text (decided 2026-11-25).
3. Show every rupiah amount in Spline Sans Mono 500, tabular, right-aligned in lists: "Rp 28.000". Mono is only for table numbers, rupiah and order/reservation IDs.
4. Use the dashed tear line (#C4C6CB) plus 12px notches on order, receipt and payment surfaces only.
5. Pair every status color with a text label (Lunas, Belum bayar) so color is never the only signal.
6. Keep all tap targets >= 44x44 with >= 8px between them.
7. Use #A82A12 for error text, #C9361A only for stamp fills with white text.
8. Let food photography carry warm color; keep chrome cool (paper, ink, cobalt).
9. Apply scale(0.97) press feedback to every tappable element, no hover-only affordances.
10. Write labels in sentence-case Bahasa Indonesia ("Terima pesanan", not "TERIMA PESANAN").

### Don'ts
1. Don't use Inter, Roboto, Arial, Helvetica, Space Grotesk, Lato, Open Sans or Source Sans Pro.
2. Don't use mono for labels, headings, nav, times, dates, quantities or phone numbers; only table numbers, rupiah and IDs.
3. Don't use cream/terracotta, near-black with lime/yellow-on-black, Wise's #9FE870, Airbnb's #FF385C, or any purple gradient.
4. Don't put icons in tinted rounded squares; don't make 3-up feature-card rows; don't use decorative 01/02/03.
5. Don't round everything: panels 12px, tickets 20px, pills only for actions/chips.
6. Don't use #FFE45C or #C9361A as text, and don't use #85888F as body text.
7. Don't stack more than one rotated stamp per screen. Don't use #DDE4FA or #FFE45C to mean "selected".
8. Don't add features outside README FR-01..FR-14 (no delivery, ratings, multi-cabang, POS).
9. Don't use pure #000000 or pure grey shadows; shadows derive from rgb(23,24,28).
10. Don't invent a token that isn't in this file; add it here first.

### The AI Slop Test
> If someone saw this and was told AI made it, would they believe it? If yes, redesign.
Checked against: purple gradients, Inter-style neutral grotesk-only look, centered hero over three cards, uniform rounded-2xl shadow-lg, cream+terracotta+serif, near-black+acid accent, mono all-caps chrome, one colored headline word, decorative numbering. See plan review in context.md.

## 8. Responsive Behavior
### Breakpoints
| Name | Width | Columns | Container Padding |
|---|---|---|---|
| Mobile | 375px | 4 | 16px |
| Tablet | 768px | 4 (frame centered) | 16px inside 390px frame |
| Desktop | 1024px | 4 (frame centered) | 16px inside 390px frame |
| Large | 1280px | 4 (frame centered) | 16px inside 390px frame |
| XL | 1536px | 4 (frame centered) | 16px inside 390px frame |
Viewport meta: `width=device-width, initial-scale=1, viewport-fit=cover`. Below 600px the app fills the viewport. At >= 600px it renders in a 390x844 phone frame (radius 44px, L4, backdrop #DBDCDF, 8px #17181C bezel) centered on the page. Safe-area insets on top bar and tab bar.
### Touch Targets
- Minimum 44px x 44px; chips 36px visual with 44px hit area
- Minimum spacing between targets: 8px
### Typography Scaling
| Role | Mobile | Tablet | Desktop |
|---|---|---|---|
| Display Hero | 2rem | 2rem | 2rem |
| Display Large | 1.625rem | 1.625rem | 1.625rem |
| Section Heading | 1.25rem | 1.25rem | 1.25rem |
| Body | 0.9375rem | 0.9375rem | 0.9375rem |
Type does not scale on larger screens because the app stays inside the phone frame.
### Collapsing Strategy
- **Navigation:** bottom tab bar at all sizes (no hamburger); sheets rise from the bottom.
- **Grid layouts:** single column; Owner summary tiles 2-up.
- **Hero sections:** none; the restaurant detail uses a full-bleed 16:10 photo.
- **Cards:** full-width ticket stack; photos full-bleed inside the card.
- **Images:** full-bleed in ticket cards, 8px radius thumbnails in menu rows.

## 9. Agent Prompt Guide
### Quick Color Reference
- Primary: #1F3FB8 · Primary Dark: #172F8F · Accent (fill only): #FFE45C
- Text Primary: #17181C · Text Secondary: #4B4E56 · Background: #F2F2F1 · Surface: #FFFFFF
- Error text: #A82A12 · Success: #1B7444

### Example Component Prompts
**Restaurant ticket card:** "White card, 20px radius, shadow 0 0 0 1px rgba(23,24,28,0.04), 0 2px 6px rgba(23,24,28,0.05), 0 6px 14px rgba(23,24,28,0.09). Photo 16:10 full-bleed. Below it a 1.5px dashed #C4C6CB line with 12px notches in #F2F2F1 at both ends. Body padding 16px: name in Familjen Grotesk 17px 600 #17181C, cuisine and distance in Onest 13px 400 #4B4E56, 'Buka sampai 22.00' in Onest 12px 500 #1B7444."
**Order row (Owner):** "White panel, 12px radius, shadow 0 0 0 1px rgba(23,24,28,0.12), padding 16px. Table badge (2px #17181C border, 8px radius) left, order ID in Spline Sans Mono 15px 500, status pill 'Baru' (Onest 600 12px sentence case, #FFE45C bg, #17181C text, radius 9999) right. Total 'Rp 84.000' in Spline Sans Mono 500 #17181C right-aligned. Primary pill button 44px high 'Terima pesanan', bg #1F3FB8, text #FFFFFF, Onest 15px 600."
**Form field:** "Label Onest 13px 500 #4B4E56. Input white bg, 1.5px solid #85888F, 12px radius, 12px 16px padding, Onest 16px #17181C, placeholder #62656D, focus border #1F3FB8 with 0 0 0 3px rgba(31,63,184,0.25). Submit uses primary pill 48px."
**Bottom tab bar:** "White bar, 64px high, top ring 0 -1px 0 rgba(23,24,28,0.08). Four items: 24px icon + Caption 12px 500 label. Inactive #62656D; active label #17181C Onest 600 12, white icon on a 56x32 #17181C pill."

### CSS tokens
```css
:root{
--paper:#F2F2F1;--surface:#FFFFFF;--sheet:#E7E8EA;--ink:#17181C;--ink-2:#4B4E56;--ink-3:#62656D;
--line:#D7D8DB;--line-ui:#85888F;--tear:#C4C6CB;--cobalt:#1F3FB8;--cobalt-dk:#172F8F;--cobalt-pr:#12266F;
--cobalt-lt:#DDE4FA;--hl:#FFE45C;--hl-dk:#F5CF1E;--hl-tint:#FFF3BF;--warn-tx:#6B5200;
--stamp:#C9361A;--err-tx:#A82A12;--err-tint:#FCE6E0;--ok:#1B7444;--ok-tint:#DCF1E4;
--r-sm:8px;--r-md:12px;--r-lg:20px;--r-full:9999px;
--sh1:0 0 0 1px rgba(23,24,28,.12);
--sh2:0 0 0 1px rgba(23,24,28,.04),0 2px 6px rgba(23,24,28,.05),0 6px 14px rgba(23,24,28,.09);
--sh3:0 0 0 1px rgba(23,24,28,.04),0 4px 12px rgba(23,24,28,.10),0 10px 24px rgba(23,24,28,.10);
--sh4:0 8px 20px rgba(23,24,28,.14),0 24px 48px rgba(23,24,28,.18);
--f-display:'Familjen Grotesk',system-ui,sans-serif;--f-body:'Onest',system-ui,sans-serif;--f-mono:'Spline Sans Mono',ui-monospace,monospace;
}
```

## 10. Components
Main Figma file iexT3r7XJAueY1VxysUEIH, Section 'Komponen' (95:23) on the single page 'Customer app'.
| Component set | Node | Variants | Behavior |
|---|---|---|---|
| Toggle | 20:6 | State=On 20:4 (#1F3FB8), State=Off 20:2 (#85888F) | tap switches to the other state (CHANGE_TO); 16 instances in the Owner app (payment-method toggles are variable toggles) |

Table picker, payment method selection, date/time chips, cart steppers, payment-method on/off toggles and order states are NOT component variants. They are driven by variables (collection 'Nota state'), set by SET_VARIABLE / CONDITIONAL reactions and bound to text and visibility.

### Variables (collection 'Nota state', one mode, 139 variables)
- bt/*: Warung Bu Tini cart (total, count, texts, per-item q/qt/has/no/line/st, empty, any, live, cx = customer cancelled, dlg = cancel dialog, ntitle, msg1/msg2 = Customer Status message, ntime = notification time).
- kp/*: Kopi Senja cart (Gayo Caffe Latte, Es Kopi Susu Gula Aren, Tempe Mendoan), stat_txt (payment status line).
- pay/*: chosen payment method (name, s0..s2, stat_txt); BOOLEAN paid / unpaid (payment confirmed or not).
- res/*: reservation state. rbt/*, rkp/*: reservation date, time, guests for Bu Tini / Kopi Senja.
- own/*: Owner order state: st (0 baru, 1 diproses, 2 selesai, 3 dibatalkan), st_txt, is0..is3, cx_txt; BOOLEAN pf0..pf2 (filter chip), show_lunas/show_belum (row filter), cat_paket/cat_new (Kelola kategori), show_nasi/soto/gurame/esteh (Hapus item), cat_makanan/cat_minuman/cat_camilan (category delete), STRING cat_edit/cat_cnt (Ubah kategori), BOOLEAN m_qris/m_transfer/m_ewallet and m_*_off (payment method on / off visuals), a412_l/a412_b (Owner Pesanan A-0412 row LUNAS / BELUM BAYAR).

**Known limits:** Ringkasan count tiles and Menu terlaris are static; category name cannot be typed in Ubah kategori; deleting a menu item keeps its category heading; pay/paid is Bu Tini only (Kopi Senja uses kp/*); payment confirmation is a timer simulation; Owner Menu lacks Tempe Mendoan / Camilan / Paket rows; Meja 13 "Tidak tersedia" is static. Logic is built as flat single-block CONDITIONAL chains (no nesting), verified by INFO/scripts/logic/sim.py. (Owner "Batalkan pesanan" also cancels the customer order and hides LUNAS.)

- **Splash (entrance):** full cobalt #1F3FB8 frame, centered white receipt logo (zigzag tear edge) + "Nota" Familjen Grotesk Bold 44 white + tagline Onest 15 #DDE4FA (Customer) or white pill "untuk restoran" (Owner); 3 white loading dots at y=760; auto-advance after ~1.5 s with a 0.4 s dissolve.

**Pending decisions:** (1) Status stepper "now" marker (10:25, 13:238) still highlighter yellow; (2) Masuk wordmark: DECIDED, plain ink text, no fill. (The Buka pill decision is applied.)
