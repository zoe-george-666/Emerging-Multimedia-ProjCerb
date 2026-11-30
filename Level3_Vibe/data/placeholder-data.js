/* Placeholder content: clearly fake artists and tracks.
   Real Spotify data from scripts/fetch-spotify.mjs lands in data/spotify-data.js
   and replaces this automatically when present. */

window.ATOB_DATA = {
  source: "placeholder",
  playlists: [
    {
      id: "sunday-slow-pour",
      name: "Sunday Slow Pour",
      space: "Café · Brunch",
      art: 0,
      genres: ["Soul", "Acoustic", "Bossa nova"],
      moods: ["Warm", "Unhurried", "Golden hour"],
      forWho: "A neighbourhood café that wanted weekends to feel like a long exhale.",
      why: "Opens soft and acoustic while the espresso machine warms up, lifts into warm soul for the noon rush, then eases back down so tables turn without anyone feeling hurried.",
      tracks: [
        { id: "ssp1", name: "Oat Milk Morning",   artists: ["The Velvet Placeholders"], durationMs: 214000 },
        { id: "ssp2", name: "Window Seat",        artists: ["Mono Bloom"],              durationMs: 198000 },
        { id: "ssp3", name: "Brass & Honey",      artists: ["Juniper & the Late Shift"], durationMs: 241000 },
        { id: "ssp4", name: "Second Refill",      artists: ["Lo-Fi Lorraine"],          durationMs: 186000 },
        { id: "ssp5", name: "Corner Table Bossa", artists: ["Cassette Weather"],        durationMs: 227000 },
        { id: "ssp6", name: "Sugar in the Saucer", artists: ["Saffron Static"],         durationMs: 203000 },
        { id: "ssp7", name: "Linen Light",        artists: ["Nadia Nowhere"],           durationMs: 259000 },
        { id: "ssp8", name: "Last of the Croissants", artists: ["Kit & the Kettles"],  durationMs: 192000 },
      ],
    },
    {
      id: "last-call-velvet",
      name: "Last Call Velvet",
      space: "Cocktail bar · Late",
      art: 2,
      genres: ["Neo-soul", "Downtempo", "Jazz-funk"],
      moods: ["Low-lit", "Sultry", "Confident"],
      forWho: "A twelve-seat cocktail bar where the bartenders are the show.",
      why: "Tempo sits just under conversation pace until 11, then the bass comes up a notch. No vocals louder than the room, and nothing anyone will Shazam mid-sentence.",
      tracks: [
        { id: "lcv1", name: "Smoke on the Coupe", artists: ["Midnight Tab"],          durationMs: 233000 },
        { id: "lcv2", name: "Bitters",            artists: ["Odessa Fake"],           durationMs: 208000 },
        { id: "lcv3", name: "Velvet Rope Theory", artists: ["Glass Avenue"],          durationMs: 265000 },
        { id: "lcv4", name: "Stirred, Not Shaken Up", artists: ["Sonny Example"],     durationMs: 219000 },
        { id: "lcv5", name: "Bar Spoon Ballad",   artists: ["Basement Tulips"],       durationMs: 247000 },
        { id: "lcv6", name: "One More Round (Dub)", artists: ["The Sample Rates"],    durationMs: 288000 },
        { id: "lcv7", name: "Neon Tab Open",      artists: ["Blush Tape"],            durationMs: 201000 },
      ],
    },
    {
      id: "fitting-room-disco",
      name: "Fitting Room Disco",
      space: "Boutique · Daytime",
      art: 1,
      genres: ["Nu-disco", "Indie pop", "City pop"],
      moods: ["Bright", "Playful", "Stylish"],
      forWho: "An independent clothing shop that wanted browsing to feel like a party you're early to.",
      why: "Steady 110–118 BPM keeps people moving through the racks, with bright hooks that make the mirror moment feel like a music video.",
      tracks: [
        { id: "frd1", name: "Try It On",          artists: ["Paper Moon Radio"],      durationMs: 196000 },
        { id: "frd2", name: "Mirror Ball Receipt", artists: ["Blush Tape"],           durationMs: 224000 },
        { id: "frd3", name: "Size Up, Size Down", artists: ["Glass Avenue"],          durationMs: 207000 },
        { id: "frd4", name: "Tokyo Hanger",       artists: ["Cassette Weather"],      durationMs: 238000 },
        { id: "frd5", name: "Store Credit Love",  artists: ["Mono Bloom"],            durationMs: 189000 },
        { id: "frd6", name: "Tag Still On",       artists: ["The Velvet Placeholders"], durationMs: 211000 },
      ],
    },
  ],

  featured: [
    { id: "f1", name: "Placeholder Heart", artists: ["Saffron Static"],   durationMs: 222000, art: 3,
      note: "The one I open every new space with." },
    { id: "f2", name: "B-Side Sunrise",    artists: ["Nadia Nowhere"],    durationMs: 245000, art: 0,
      note: "Proof that the deep cuts are where the magic is." },
    { id: "f3", name: "Room Tone",         artists: ["Juniper & the Late Shift"], durationMs: 204000, art: 1,
      note: "Fills a quiet room without crowding it." },
  ],
};
