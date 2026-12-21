// SUPABASE_URL / ANON_KEY: used only by the private ops/venue page, which is never published. The public archive
// pages read their frozen snapshot in data/ and call no database (the public view code is no longer needed here).
window.IX_CONFIG = {
  SUPABASE_URL: 'https://omkmkvgvspondsqfjiwc.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9ta21rdmd2c3BvbmRzcWZqaXdjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIzNTg1MDAsImV4cCI6MjA5NzkzNDUwMH0.wVRcXBVe5kAMqIJU-S8gLQay5qqCcjagCHzgMMU7aSM',
  EVENT_START: '2026-08-16T09:00:00+03:00', // countdown target
  REGISTRATION_FALLBACK: 'https://forms.gle/4FnP3cGyTWtifjZz9', // registration form (also set in app_settings)
  CALENDLY_URL: 'https://calendly.com/karimkhaled350/kareem-s-meeting',
  SHOW_SPEAKERS: true,   // live: speakers reveal automatically as each reveal_at date passes (server-side drip)
  SHOW_SCHEDULE: true,   // three-day agenda published (restored 2026-08-10 from AGENDA_backup_2026-07-22)
  EMAILS: {
    info: 'mahmoudkh@aims.ac.za',   // info@ mailbox not set up yet: route to Mahmoud for now
    workshops: 'workshops@indabax-egypt.com',
    applications: 'applications@indabax-egypt.com',
    sponsors: 'sponsorship_team@indabax-egypt.com'
  },
  FORMS: {
    workshop: 'https://forms.gle/sgPDn2ijqqWcw5St7',  // Workshop Interest & Skills
    poster: 'https://forms.gle/1mviPuoxdLoVEBMK7',    // Abstract submission (deadline 20 July 2026)
    sponsor: 'https://forms.gle/pjW4qEWYAVsgxjVcA'    // Sponsorship & Partnership brief (title-verified)
  }
};
