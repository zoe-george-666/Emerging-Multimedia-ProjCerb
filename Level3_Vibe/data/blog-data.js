/* Blog posts. Each post pairs with one song.
   The songs below are fallbacks: data/blog-spotify-data.js (made by
   scripts/fetch-spotify.mjs from the "blog" section of playlists.config.json)
   swaps in the real Spotify tracks. */

window.ATOB_BLOG = {
  // Newest first. The first post is the big one at the top of the page.
  posts: [
    {
      id: "longer-nights",
      title: "Longer Nights",
      date: "2026-11-20",
      tags: ["Seasonal", "Late night"],
      art: 2,
      excerpt: "Seasons change and so do these melodies. Here’s what I’m listening to as the night gets longer and how I embrace the chill.",
      song: { id: "bs-longer", name: "Frost on the Fire Escape", artists: ["Hollow Pine Example"], durationMs: 236000 },
      notes: {
        "Tastes like": "Woodsmoke, candle wax, a voice right up close",
        "Pairs with": "Mulled cider, a window seat, 5pm darkness",
        "Best poured": "After the clocks go back",
      },
      body: [
        "Every November I go through the same thing. The light is gone by five, and the summer playlists suddenly sound like they’re trying too hard. Bright hooks in a dark room feel like someone laughing too loud at a funeral.",
        "So I slow it down. Not sad, just lower. More room in the mix, more space between notes. Warm basslines carry a lot of the weight in winter. They fill a room the way a radiator does.",
        "This week’s pairing is one I keep coming back to on the walk home. It starts almost empty and builds just enough. Play it in a café at 4:30 when the lamps come on and watch people decide to stay for one more.",
      ],
    },
    {
      id: "espresso-hour",
      title: "The Espresso Hour",
      date: "2026-11-06",
      tags: ["Café", "Mornings"],
      art: 1,
      excerpt: "The first hour of a café is a negotiation between the grinder and the music. Here’s how I let the grinder win.",
      song: { id: "bs-espresso", name: "Crema", artists: ["Lo-Fi Lorraine"], durationMs: 192000 },
      notes: {
        "Tastes like": "Toasted grain, warped synths, a slow breakbeat",
        "Pairs with": "A cortado and the first newspaper of the day",
        "Best poured": "7 to 8am, volume at 3",
      },
      body: [
        "Opening shifts taught me this: before 8am, nobody wants a vocal. They want texture. The steam wand and the grinder are already part of the mix, so the music has to sit underneath them.",
        "I build the first hour around instrumentals with soft attacks: brushed drums, Rhodes, nothing with a hard transient that fights the machine. Vocals come in around 8:30, when the line gets longer and people need something to hum.",
      ],
    },
    {
      id: "wiping-down-the-bar",
      title: "Songs for Wiping Down the Bar",
      date: "2026-10-23",
      tags: ["Late night", "Bars"],
      art: 0,
      excerpt: "Last call is a skill. The right close-out set gets people home smiling instead of shuffling out under the house lights.",
      song: { id: "bs-closing", name: "Stools Up", artists: ["The Sample Rates"], durationMs: 251000 },
      notes: {
        "Tastes like": "Amaro, sweeping strings, a long exhale",
        "Pairs with": "The last table settling up",
        "Best poured": "Twenty minutes before close",
      },
      body: [
        "Eleven years behind bars and counters, and the hardest part of the night is still the last twenty minutes. Turn the lights up too fast and you feel like a bouncer. Leave them down and nobody leaves.",
        "Music does it better. I drop the tempo a few BPM every song, pull out the low end, and finish on something everyone half-knows. People start reaching for their coats on their own.",
      ],
    },
    {
      id: "rain-check",
      title: "Rain Check",
      date: "2026-10-09",
      tags: ["Seasonal", "Café"],
      art: 3,
      excerpt: "Rainy days fill cafés with people who weren’t planning to be there. Play for the ones who just want to dry off.",
      song: { id: "bs-rain", name: "Puddle Jumper", artists: ["Cassette Weather"], durationMs: 205000 },
      notes: {
        "Tastes like": "Wet pavement, hazy beats, steamed milk",
        "Pairs with": "Damp umbrellas by the door",
        "Best poured": "Any grey afternoon",
      },
      body: [
        "A rainy day crowd is different. They didn’t choose you, the weather did. The music’s job is to make them glad it did.",
        "Hazy downtempo works every time: warm, a little swaying, and nothing that makes anyone feel they have to leave once the rain stops.",
      ],
    },
    {
      id: "shop-floor-tempo",
      title: "Shop Floor Tempo",
      date: "2026-09-25",
      tags: ["Shops", "Tempo"],
      art: 1,
      excerpt: "Why 110 to 118 BPM keeps people moving through the racks, and what happens when you go faster.",
      song: { id: "bs-shop", name: "118 on the Dot", artists: ["Paper Moon Radio"], durationMs: 214000 },
      notes: {
        "Tastes like": "Disco strings, bright hooks, fresh tags",
        "Pairs with": "The fitting room mirror",
        "Best poured": "Saturday, 1 to 4pm",
      },
      body: [
        "Tempo is the quiet tool of shop music. Too slow and browsing turns into loitering. Too fast and people grab one thing and bolt.",
        "Somewhere between 110 and 118 BPM is the sweet spot for most boutiques. It’s a walking pace with a little bounce, which is exactly what you want past the rails.",
      ],
    },
    {
      id: "wedding-playlist",
      title: "What a Wedding Taught Me",
      date: "2026-09-11",
      tags: ["Events"],
      art: 0,
      excerpt: "One night, 140 guests, three generations and a strict no-Macarena rule. Notes from my first wedding set.",
      song: { id: "bs-wedding", name: "Second Line Shuffle", artists: ["Brass Example Band"], durationMs: 268000 },
      notes: {
        "Tastes like": "Champagne, a borrowed disco hook, a slightly sticky dance floor",
        "Pairs with": "The moment the grandparents get up",
        "Best poured": "Right after the speeches",
      },
      body: [
        "Weddings are the hardest room there is: a nine-year-old and a ninety-year-old who both need to dance to the same song.",
        "The trick was building bridges: songs that carry something the older guests know inside something the younger ones grew up on. A ’90s hit built on a ’70s disco sample got all three generations on the floor at once.",
      ],
    },
    {
      id: "last-spritz",
      title: "Summer’s Last Spritz",
      date: "2026-08-28",
      tags: ["Seasonal", "Bars"],
      art: 3,
      excerpt: "Patio season is almost over. Send it off right with a long, golden aperitivo set.",
      song: { id: "bs-spritz", name: "Aperitivo Hour", artists: ["Saffron Static"], durationMs: 223000 },
      notes: {
        "Tastes like": "Orange peel, lounge organ, warm concrete",
        "Pairs with": "Patio lights at 7:45",
        "Best poured": "The last warm weekend",
      },
      body: [
        "The last patio weekend should feel like a toast. I go golden: Italian lounge, sunny bossa and a few slow disco tracks for when the lights come on.",
      ],
    },
  ],

  // "Recently playing" card: what I’ve had on repeat.
  recent: [
    { id: "rp1", name: "Northbound Streetcar", artists: ["Mono Bloom"],        durationMs: 222000 },
    { id: "rp2", name: "Woolen",               artists: ["Nadia Nowhere"],     durationMs: 245000 },
    { id: "rp3", name: "Half Past Dusk",       artists: ["Glass Avenue"],      durationMs: 198000 },
    { id: "rp4", name: "Radiator Hum",         artists: ["Basement Tulips"],   durationMs: 231000 },
    { id: "rp5", name: "Snow Day Static",      artists: ["Blush Tape"],        durationMs: 178000 },
  ],
};
