# Find My Home

Static, bilingual (Arabic default, English mirror) website for the Find My Home home-finding service.

Plain HTML, CSS and a little JavaScript. No build step.

- Language switch: button in the header, or add `?lang=en` / `?lang=ar` to any page URL.
- Pages: `index`, `request` (three steps), `how-it-works`, `shortlist`, `unit`, `viewing`, `viewing-confirmed`, `about`, `contact` (with FAQ), `received`, `states`, `404`.
- Items in yellow brackets, such as `[000 000 0000]`, are placeholders for company facts that are not settled yet.
- WhatsApp number: set `WHATSAPP_NUMBER` at the top of `site.js`.
- Forms have no backend yet. They keep the entered data in the browser and hand the brief over through a WhatsApp message.
