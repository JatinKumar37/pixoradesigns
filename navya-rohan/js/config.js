/* ============================================================================
   BOARDING PASS · a destination wedding invitation by Pixora Designs
   One file to edit for every couple: names, flight, dates, venue, photos, RSVP.
   Guests get a personal pass with ?to=Sharma%20Family in the link.
   ========================================================================== */
window.WEDDING = {
  couple: {
    bride: 'Navya', groom: 'Rohan',
    brideFull: 'Navya Sethi', groomFull: 'Rohan Khanna',
    initials: ['N', 'R'],
    airline: 'N&R Airways',
    hashtag: '#NavRoGoesToGoa'
  },
  families: {
    bride: { label: 'Daughter of', parents: 'Mrs. Ritu & Mr. Sanjay Sethi', city: 'New Delhi' },
    groom: { label: 'Son of', parents: 'Mrs. Neelam & Mr. Ashok Khanna', city: 'Chandigarh' },
    blessing: 'With the blessings of Smt. Kaushalya Sethi and Smt. Pushpa & Shri Mohan Lal Khanna'
  },

  /* ---------- the boarding pass ---------- */
  flight: {
    code: 'NR 2401',
    from: { code: 'HOME', city: 'Wherever you are' },
    to: { code: 'GOA', city: 'Mandrem, North Goa' },
    date: '24 JAN 2027',
    boarding: '4:30 PM',
    gate: 'LOVE',
    seat: 'FRONT ROW',
    cls: 'FAMILY CLASS',
    defaultGuest: 'Our Dearest Guest'
  },
  intro: {
    kicker: 'Now boarding',
    line: 'You are invited on a three-day journey to our forever.',
    board: 'Board now',
    sound: 'Sound on · tap to board'
  },
  hero: {
    photo: 'assets/img/hero.webp',
    eyebrow: 'Now boarding · the wedding of',
    line: 'Pack your bags. We\'re getting married by the sea, and our journey isn\'t complete without you.',
    dates: '22 — 25 January 2027',
    place: 'Coralwood Bay, Mandrem · North Goa'
  },

  /* ---------- the itinerary: every celebration is a stop on the flight path ---------- */
  events: [
    { id: 'mehendi', name: 'Mehendi & Welcome Lunch', code: 'MHD', gate: 'G1',
      date: '2027-01-22', start: '13:00', end: '18:00', day: 'Friday, 22 January 2027',
      venue: 'The Palm Grove', dress: 'Tropical prints · greens & corals', swatches: ['#2F6B4F', '#9CC5A1', '#E8836B'],
      weather: 'Sunny · typically 31° by day',
      note: 'Fresh coconut, henna cones and a lazy island lunch to welcome you in.' },
    { id: 'sangeet', name: 'Sangeet Night', code: 'SNG', gate: 'G2',
      date: '2027-01-22', start: '20:00', end: '23:59', day: 'Friday, 22 January 2027',
      venue: 'The Moonlight Deck, by the waves', dress: 'Indo-western · sequins & shimmer', swatches: ['#1C2541', '#C9A35B', '#B65F7E'],
      weather: 'Clear night · around 22°',
      note: 'Two families, one dance-off. The groom\'s side has been practising since Diwali.' },
    { id: 'haldi', name: 'Haldi by the Pool', code: 'HLD', gate: 'G3',
      date: '2027-01-23', start: '10:00', end: '12:30', day: 'Saturday, 23 January 2027',
      venue: 'The Poolside Lawn', dress: 'Sunshine yellow & white', swatches: ['#F4C542', '#FFF6DA', '#F29E4C'],
      weather: 'Bright sun · bring sunglasses',
      note: 'Turmeric, marigolds and a splash or two. Wear something you\'re happy to get golden.' },
    { id: 'wedding', name: 'The Wedding', code: 'WED', gate: 'G4', main: true,
      date: '2027-01-24', start: '16:30', end: '23:00', day: 'Sunday, 24 January 2027',
      venue: 'The Glass Mandap, on Mandrem Beach', dress: 'Traditional · ivory, blush & gold', swatches: ['#F7F1E6', '#E9B8B0', '#C29B5C'],
      weather: 'Sunset around 6:25 PM · sea breeze',
      note: 'Baraat on the sand, varmala at sunset, pheras under the first stars.',
      schedule: [['4:30 PM', 'Baraat on the beach'], ['6:00 PM', 'Varmala at sunset'], ['7:30 PM', 'Pheras'], ['9:30 PM', 'Dinner by the sea']] },
    { id: 'reception', name: 'Reception', code: 'RCP', gate: 'G5',
      date: '2027-01-25', start: '19:30', end: '23:59', day: 'Monday, 25 January 2027',
      venue: 'The Bay Lawn', dress: 'Black tie · midnight & champagne', swatches: ['#101828', '#E7D7B5', '#8A94B8'],
      weather: 'Warm evening · around 24°',
      note: 'One last night under the palms before the Republic Day holiday, and our first dance as husband and wife.' }
  ],

  countdown: { target: '2027-01-24T19:30:00+05:30', title: 'Departure to forever in' },

  /* ---------- the love story, seen through the window ---------- */
  story: [
    { tag: 'Departure', year: '2020', title: 'A delayed flight, a shared table', text: 'Delhi airport, a four-hour delay and the last free seat at the café. She had his order wrong; he didn\'t correct her.', photo: 'assets/img/story-1.webp', pos: '50% 35%' },
    { tag: 'Take-off', year: '2021', title: 'Cleared for take-off', text: 'Chandigarh and Delhi, five hours apart. Every Friday one of them was on a bus, a train or a plane.', photo: 'assets/img/story-2.webp', pos: '55% 30%' },
    { tag: 'Cruising', year: '2023', title: 'Our first trip together', text: 'A sunrise boat ride in Agra. He forgot the camera battery; she remembers every minute anyway.', photo: 'assets/img/story-3.webp', pos: '62% 72%' },
    { tag: 'Turbulence-free', year: '2026', title: 'The question', text: 'On a beach in Goa, at sunset, with the sky turning pink. She said yes before he found the ring.', photo: 'assets/img/story-4.webp', pos: '50% 45%' },
    { tag: 'Final approach', year: '2027', title: 'Back to the beach', text: 'Two families, three days, one sea. And this time, everyone we love is on board.', photo: 'assets/img/story-5.webp', pos: '50% 30%' }
  ],

  venue: {
    name: 'Coralwood Bay', city: 'Mandrem, North Goa',
    address: 'Coralwood Bay Resort, Mandrem Beach Road, Pernem, North Goa 403527',
    mapsQuery: 'Mandrem Beach, North Goa',
    photo: 'assets/img/venue.webp', photo2: 'assets/img/venue-2.webp',
    notes: [
      ['Fly in', 'Manohar International Airport, Mopa (GOX) is about 30 minutes away. Dabolim (GOI) is about 1 hr 45 min.'],
      ['By train', 'Thivim station is about 35 minutes from the resort. Cars will be waiting.'],
      ['Weather', 'January in Goa is warm and dry: about 31° by day and 20° at night. Pack light, bring sunglasses and a light shawl for the evenings.'],
      ['Stay', 'Rooms for every guest are held at Coralwood Bay from 21 to 26 January (Republic Day long weekend). We\'ll share your room details on WhatsApp.']
    ]
  },

  gallery: [
    { src: 'assets/img/g-1.webp', pos: '50% 30%' },
    { src: 'assets/img/g-2.webp', pos: '50% 35%' },
    { src: 'assets/img/g-3.webp', pos: '50% 45%', wide: true },
    { src: 'assets/img/g-4.webp', pos: '50% 60%' },
    { src: 'assets/img/g-5.webp', pos: '50% 45%' }
  ],

  rsvp: {
    endpoint: '',                // live site: POST URL of your RSVP backend (e.g. a Supabase edge function)
    deadline: '5 January 2027',
    maxGuests: 6,
    whatsapp: '918360590488',
    success: 'You\'re checked in! Here is your confirmed boarding pass. See you on the beach.',
    regret: 'We\'ll miss you on board, and we\'ll save you a slice of cake. Thank you for letting us know.'
  },
  contacts: [
    { name: 'Ishaan Sethi', role: 'Bride\'s brother · travel & rooms', phone: '+91 98111 40527' },
    { name: 'Meher Khanna', role: 'Groom\'s sister · events', phone: '+91 98762 18834' }
  ],
  closing: { photo: 'assets/img/closing.webp', line: 'Thank you for flying with us. Welcome to forever.' },
  music: { enabled: true, src: '' }   // '' = an original island score generated live (never autoplays)
};
