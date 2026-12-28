/* EcoTekk video walkthroughs for the Device Explorer (explore.html).

   ZERO-EFFORT MODE (recommended)
   1. Google Cloud console > create a project > enable "YouTube Data API v3" > Credentials > Create API key.
   2. Restrict the key to "HTTP referrers" = your site's address (a key in a web page is public, so the restriction is
      what protects it), and to the YouTube Data API only.
   3. Paste the key into apiKey below.
   Every guide then looks up an embeddable video for its exact problem + brand + model (safe-search strict) and caches
   the answer in the visitor's browser for 14 days. The free quota covers roughly 100 new searches a day.

   HAND-PICKED VIDEOS (always win over the automatic pick)
   Paste a YouTube link (watch, youtu.be, shorts or embed) or the 11-character id between the quotes, or use
   { url: '...', title: 'Play button text', credit: 'Channel name' }.

   SAFETY TOPICS (manualOnly)
   Guides listed in manualOnly never get an automatic video, because a search can surface videos that show unsafe
   methods (a heat gun on a swollen battery, for example). Give them a hand-picked video or leave them on the
   "search YouTube" button. */
window.EcoVideos = {
  apiKey: '',
  manualOnly: ['phone-battery-swollen', 'phone-liquid', 'phone-overheat', 'phone-body-damage'],
  'phone-battery-swollen': '',
  'phone-screen-cracked': '',
  'phone-body-damage': '',
  'phone-liquid': '',
  'phone-battery-health': '',
  'phone-port-loose': '',
  'phone-display-lines': '',
  'phone-ghost-touch': '',
  'phone-overheat': '',
  'phone-slow': '',
  'phone-camera': '',
  'phone-audio': '',
  'phone-buttons-bio': '',
  'phone-network': '',
  'phone-locked': '',
  'phone-sell': '',
};
