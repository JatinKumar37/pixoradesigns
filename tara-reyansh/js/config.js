/* ============================================================================
   WRITTEN IN THE STARS — one file to edit for every couple.
   Names, dates, venues, photos, music and RSVP settings all live here.
   ========================================================================== */
window.WEDDING = {
  couple: {
    bride: 'Tara', groom: 'Reyansh',
    brideFull: 'Tara Malhotra', groomFull: 'Reyansh Bajaj',
    monogram: ['T', 'R'],
    house: 'Maison Tara ✦ Reyansh',          // the "luxury brand" wordmark of the opening
    est: 'Est. MMXXVII',
    hashtag: '#TaraAndReyansh'
  },
  families: {
    bride: { label: 'Daughter of', parents: 'Mrs. Anjali & Mr. Vikram Malhotra', city: 'New Delhi' },
    groom: { label: 'Son of', parents: 'Mrs. Sunita & Mr. Rajesh Bajaj', city: 'Jaipur' },
    blessing: 'With the blessings of Smt. Kamla Devi & Late Shri Om Prakash Malhotra, and Smt. Savitri & Shri Hari Kishan Bajaj'
  },

  /* ---------- opening ---------- */
  intro: {
    pre: 'A celestial invitation',
    tap: 'Tap to open the sky',
    aligned: 'Our stars aligned',
    date: '27 · 11 · 2027',
    place: 'Chandni Mahal · Jaisalmer'
  },
  hero: {
    photo: 'assets/img/hero.webp', focus: '62% 30%', focusM: '66% 30%',
    eyebrow: 'Together with their families',
    line: 'invite you to celebrate the night our stars become one',
    dates: '25 — 28 November 2027',
    place: 'Chandni Mahal, Jaisalmer'
  },

  /* ---------- love story: each chapter is a star on the path ---------- */
  story: [
    { year: '2019', title: 'The first star', text: 'A rooftop in Delhi, a borrowed telescope and a friend\'s birthday. He pointed at Orion; she pointed out he had it upside down.', photo: 'assets/img/story-1.webp' },
    { year: '2021', title: 'Two cities, one sky', text: 'Delhi and Jaipur, 280 kilometres apart. Every night they sent each other a photo of the same moon.', photo: 'assets/img/story-2.webp' },
    { year: '2024', title: 'Under the Milky Way', text: 'A road trip to the Thar. Sand in their shoes, a sky full of stars, and the longest conversation of their lives.', photo: 'assets/img/story-3.webp' },
    { year: '2026', title: 'The question', text: 'Back on the same dunes, he spelled her name in lanterns. She said yes before he finished asking.', photo: 'assets/img/story-4.webp' },
    { year: '2027', title: 'Forever, written', text: 'Two families, four days, one desert sky. And now, you.', photo: 'assets/img/story-5.webp' }
  ],

  /* ---------- events: the five celebrations ---------- */
  events: [
    { id: 'haldi', name: 'Haldi', star: 'Surya · The Sun', shape: 'sun',
      date: '2027-11-25', start: '10:30', end: '13:30', day: 'Thursday, 25 November 2027',
      venue: 'Peela Chowk, the sunlit courtyard', dress: 'Sunflower yellow & ivory', swatches: ['#F2C94C', '#FFF4D6', '#E8A33D'],
      note: 'Turmeric, marigolds and a lot of laughter. Wear something you don\'t mind getting golden.', photo: 'assets/img/ev-haldi.webp' },
    { id: 'mehendi', name: 'Mehendi', star: 'Pushpa · The Bloom', shape: 'bloom',
      date: '2027-11-25', start: '16:30', end: '20:00', day: 'Thursday, 25 November 2027',
      venue: 'The Henna Garden', dress: 'Mint, sage & blush', swatches: ['#BFD8C2', '#8FAF95', '#EBC3C0'],
      note: 'Henna, folk songs and chai as the sun goes down over the fort.', photo: 'assets/img/ev-mehendi.webp' },
    { id: 'sangeet', name: 'Sangeet', star: 'Gandharva · The Song', shape: 'note',
      date: '2027-11-26', start: '19:30', end: '23:59', day: 'Friday, 26 November 2027',
      venue: 'The Dune Amphitheatre', dress: 'Indo-western · sequins & shine', swatches: ['#1F2A5C', '#C9A96E', '#B76E79'],
      note: 'Two families, one dance floor, and a performance the groom has been rehearsing for months.', photo: 'assets/img/ev-sangeet.webp' },
    { id: 'wedding', name: 'The Wedding', star: 'Agni · The Sacred Fire', shape: 'flame',
      date: '2027-11-27', start: '18:30', end: '23:30', day: 'Saturday, 27 November 2027',
      venue: 'The Star Mandap, on the dunes', dress: 'Traditional · ivory, gold & rani pink', swatches: ['#F6EFE2', '#D4AF6A', '#C2185B'],
      note: 'Baraat at 6:30 PM. Pheras at 9:15 PM, under an open desert sky.', photo: 'assets/img/ev-wedding.webp',
      schedule: [['6:30 PM', 'Baraat arrives'], ['7:30 PM', 'Varmala'], ['9:15 PM', 'Pheras under the stars'], ['11:00 PM', 'Vidaai & dinner']] },
    { id: 'reception', name: 'Reception', star: 'Mukut · The Crown', shape: 'crown',
      date: '2027-11-28', start: '19:30', end: '23:59', day: 'Sunday, 28 November 2027',
      venue: 'Sheesh Mahal, the hall of mirrors', dress: 'Black tie · midnight & champagne', swatches: ['#0E1430', '#E8D9B5', '#9AA4C7'],
      note: 'A thousand mirrors, a thousand candles, and our first dance as husband and wife.', photo: 'assets/img/ev-reception.webp' }
  ],

  countdown: { target: '2027-11-27T21:15:00+05:30', title: 'Until our stars meet' },

  venue: {
    name: 'Chandni Mahal', city: 'Jaisalmer, Rajasthan',
    address: 'Sam Sand Dunes Road, Jaisalmer, Rajasthan 345001',
    mapsQuery: 'Sam Sand Dunes, Jaisalmer, Rajasthan',
    photo: 'assets/img/venue.webp', photo2: 'assets/img/venue-2.webp',
    notes: [
      ['Fly in', 'Jaisalmer Airport (JSA) is 20 minutes away. Jodhpur (JDH) is a 4½-hour drive.'],
      ['By train', 'Jaisalmer railway station is 40 minutes from the palace.'],
      ['Desert nights', 'November nights fall to 12°C. Bring a shawl for the pheras under the sky.'],
      ['Stay', 'Rooms for all guests are held at the palace and the neighbouring camp, 25–29 Nov.']
    ]
  },

  gallery: ['assets/img/g-1.webp', 'assets/img/g-5.webp', 'assets/img/g-3.webp', 'assets/img/g-4.webp', 'assets/img/g-6.webp'],

  rsvp: {
    endpoint: '',                  // live site: POST URL of your RSVP backend (e.g. a Supabase edge function)
    deadline: '31 October 2027',
    maxGuests: 6,
    whatsapp: '918360590488',      // where guests can send their RSVP if no backend is connected
    success: 'Your star has joined our sky. We can\'t wait to celebrate with you!',
    regret: 'We\'ll miss you under the stars. Thank you for letting us know.'
  },
  blessings: {
    endpoint: '',                  // live site: URL of your blessings backend (GET list, POST new)
    stars: 30,                     // stars in the heart; each blessing lights one
    title: 'Light a star for us',
    sub: 'Tap an unlit star and leave your blessing. It will shine here for every guest to see, and together your blessings will complete our heart.'
  },
  contacts: [
    { name: 'Kabir Malhotra', role: 'Bride\'s brother', phone: '+91 98110 24567' },
    { name: 'Ananya Bajaj', role: 'Groom\'s sister', phone: '+91 98290 31478' }
  ],
  closing: { photo: 'assets/img/closing.webp', line: 'Written in the stars. Sealed with our families\' blessings.' },
  music: { enabled: true, src: '' }  // '' = original celestial score generated live (no copyright issues)
};
