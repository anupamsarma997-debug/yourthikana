# YourThikana — safe Google AdSense rollout

## Placement decision

- Start with exactly one responsive AdSense display unit at the very bottom of the public Customer Home page, after the destination guide links and before the site footer.
- Render it only when at least four real, active properties match the current customer filters. This avoids putting an ad on a thin/empty results screen.
- Do not render ads in Owner Dashboard, Admin Dashboard, sign-in, property submission/edit forms, payment/UTR/proof screens, subscription, Blue Tick, Search Boost, WhatsApp enquiry, chat, or property detail screens.
- Do not use pop-ups, pop-unders, sticky/floating ads, interstitials, auto-refresh, or ads next to search/filter/WhatsApp/navigation buttons.
- Keep the existing YourThikana direct-sold BannerSlider placements separate; do not style Google ads to look like property cards or direct-sold banners.

## Activation gate

The AdSense component returns no markup and makes no Google request unless BOTH Vercel environment variables exist:

- VITE_ADSENSE_CLIENT = the exact publisher client ID shown in the approved AdSense account (format ca-pub-...).
- VITE_ADSENSE_SLOT_HOME = the exact display ad unit ID created in AdSense.

Do not use sample IDs or guessed values. Keep both variables unset until the site is approved and the real ad unit is created. Add them to Vercel Production only after preview checks and the account owner confirms the values.

## Before turning ads on

1. Apply for/confirm AdSense approval for https://mythikana.vercel.app.
2. Review and update the Privacy Policy for advertising cookies, data use, and user choices; implement a suitable consent solution for regions where Google requires one.
3. Create one responsive Display ad unit in AdSense and copy its real publisher client and slot IDs.
4. Add the publisher's exact ads.txt record only from the AdSense account instructions. Never guess the publisher ID or seller relationship.
5. Test mobile and desktop, slow network, blocked ad script, no-fill, and page layout shift. Confirm no ad overlaps buttons or obscures content.
6. Review Google AdSense and Publisher Policies before production activation.

## Safety notes

- Never click your own ads or ask customers, owners, staff, friends, or family to click ads.
- Never pay or reward people for ad views/clicks or buy traffic designed to generate ad impressions.
- A blank/no-fill ad area must not block search or navigation.
- The code logs a warning only if Google script initialization fails; it does not block marketplace actions.
