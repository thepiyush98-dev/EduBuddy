/* ==========================================================================
   GENX — CURATED DEMO DATA & THEMES
   Preserves the original 6 themes, quiz questions, and core study topics,
   expanded across all five EduBuddy pillars.
   ========================================================================== */

(function (global) {
  "use strict";

  const THEMES = [
    {
      id: 0,
      name: "Bhalu",
      mascot: "assets/mascots/sage-botanical.png",
      mascotAlt: "Pixel bear companion",
      legacyName: "Bhalu",
      c: ["#F5FAF5", "#4A4B4B", "#FEF6F4", "#63443C", "#659462", "#CDB2DB"],
      vars: {
        bg: "#F5FAF5", surface: "#FFFFFF", surface2: "#FEF6F4",
        ink: "#4A4B4B", muted: "#687168", line: "#E2EAE0",
        green: "#659462", deep: "#344E32", brown: "#63443C", lav: "#CDB2DB",
        heroBg: "#63443C", heroInk: "#FFFFFF", heroMuted: "#F2E7E3",
        heroBtnBg: "#DCEBD8", heroBtnInk: "#344E32", accentInk: "#FFFFFF",
        softGreen: "#E8F2E6", softLav: "#F3ECF8", softWarm: "#FAF0EC",
        neuHi: "rgba(255,255,255,0.9)", neuLo: "rgba(48,67,48,0.10)",
        glassBg: "rgba(255,255,255,0.85)"
      }
    },
    {
      id: 1,
      name: "Lavender Day",
      mascot: "assets/mascots/lavender-day.png",
      mascotAlt: "Pixel bunny companion",
      legacyName: "Lavender day",
      c: ["#F8F4FB", "#403C49", "#FFF8FC", "#73566F", "#8E78B4", "#CDB2DB"],
      vars: {
        bg: "#F8F4FB", surface: "#FFFFFF", surface2: "#FFF8FC",
        ink: "#403C49", muted: "#6A6475", line: "#EAE3F2",
        green: "#8E78B4", deep: "#534173", brown: "#73566F", lav: "#CDB2DB",
        heroBg: "#534173", heroInk: "#FFFFFF", heroMuted: "#EFE9F7",
        heroBtnBg: "#EFE6FA", heroBtnInk: "#433163", accentInk: "#FFFFFF",
        softGreen: "#EFEAF8", softLav: "#F6ECFA", softWarm: "#F9EFF5",
        neuHi: "rgba(255,255,255,0.92)", neuLo: "rgba(64,60,73,0.10)",
        glassBg: "rgba(255,255,255,0.86)"
      }
    },
    {
      id: 2,
      name: "Ocean Calm",
      mascot: "assets/mascots/ocean-calm.png",
      mascotAlt: "Pixel penguin companion",
      legacyName: "Ocean calm",
      c: ["#F2F8FA", "#39494D", "#F8F5F1", "#5D5149", "#5D94A0", "#AFC9D9"],
      vars: {
        bg: "#F2F8FA", surface: "#FFFFFF", surface2: "#F8F5F1",
        ink: "#39494D", muted: "#5F7277", line: "#DFECEF",
        green: "#5D94A0", deep: "#2C5963", brown: "#5D5149", lav: "#AFC9D9",
        heroBg: "#2C5963", heroInk: "#FFFFFF", heroMuted: "#E4F1F4",
        heroBtnBg: "#E3F2F5", heroBtnInk: "#254952", accentInk: "#FFFFFF",
        softGreen: "#E6F2F4", softLav: "#EAF2F7", softWarm: "#F7F1EB",
        neuHi: "rgba(255,255,255,0.92)", neuLo: "rgba(57,73,77,0.10)",
        glassBg: "rgba(255,255,255,0.86)"
      }
    },
    {
      id: 3,
      name: "Peach & Blossom",
      mascot: "assets/mascots/peach-blossom.png",
      mascotAlt: "Pixel fox companion",
      legacyName: "Peach study",
      c: ["#FFF7F2", "#514441", "#FFF0E8", "#8A5E4E", "#B77B62", "#E6B8CC"],
      vars: {
        bg: "#FFF7F2", surface: "#FFFFFF", surface2: "#FFF0E8",
        ink: "#514441", muted: "#7B6B67", line: "#F2E4DC",
        green: "#B77B62", deep: "#6F4332", brown: "#8A5E4E", lav: "#E6B8CC",
        heroBg: "#6F4332", heroInk: "#FFFFFF", heroMuted: "#F8EBE4",
        heroBtnBg: "#FBECE5", heroBtnInk: "#5C3526", accentInk: "#FFFFFF",
        softGreen: "#F8ECE6", softLav: "#FAEEF4", softWarm: "#FCEFE8",
        neuHi: "rgba(255,255,255,0.92)", neuLo: "rgba(81,68,65,0.10)",
        glassBg: "rgba(255,255,255,0.86)"
      }
    },
    {
      id: 4,
      name: "Forest Notes",
      mascot: "assets/mascots/forest-notes.png",
      mascotAlt: "Pixel bird companion",
      legacyName: "Forest notes",
      c: ["#F3F7F0", "#3D493D", "#FAF4E9", "#5B4B3A", "#527C56", "#B8CBA7"],
      vars: {
        bg: "#F3F7F0", surface: "#FFFFFF", surface2: "#FAF4E9",
        ink: "#3D493D", muted: "#627062", line: "#E1E9DC",
        green: "#527C56", deep: "#2B4A2E", brown: "#5B4B3A", lav: "#B8CBA7",
        heroBg: "#2B4A2E", heroInk: "#FFFFFF", heroMuted: "#E7EFE5",
        heroBtnBg: "#E4EFE2", heroBtnInk: "#28442B", accentInk: "#FFFFFF",
        softGreen: "#E7F0E5", softLav: "#EDF3E8", softWarm: "#F7EFE2",
        neuHi: "rgba(255,255,255,0.92)", neuLo: "rgba(61,73,61,0.10)",
        glassBg: "rgba(255,255,255,0.86)"
      }
    },
    {
      id: 5,
      name: "Velvet Aubergine & Rose Gold",
      legacyName: "Velvet Aubergine & Rose Gold",
      mascot: "assets/mascots/velvet-aubergine.png",
      mascotAlt: "Pixel puppy companion",
      c: ["#0E0A0C", "#F8F4F6", "#181216", "#2B2127", "#E2A08D", "#9D4EDD"],
      vars: {
        bg: "#0E0A0C", surface: "#181216", surface2: "#20181D",
        ink: "#F8F4F6", muted: "#A89BA2", line: "#2B2127",
        green: "#E2A08D", deep: "#F3CFC4", brown: "#D59C8C", lav: "#9D4EDD",
        heroBg: "#181216", heroInk: "#F8F4F6", heroMuted: "#A89BA2",
        heroBtnBg: "#E2A08D", heroBtnInk: "#0E0A0C", accentInk: "#0E0A0C",
        softGreen: "#251B20", softLav: "#23172C", softWarm: "#21181C",
        neuHi: "rgba(248,244,246,0.045)", neuLo: "rgba(0,0,0,0.52)",
        glassBg: "rgba(24,18,22,0.92)"
      }
    }
  ];

  const GARDEN_STAGES = [
    { stage: 0, name: "Seed", minXp: 0, badge: "🌰", desc: "A quiet seed resting in warm soil, ready for your first real step." },
    { stage: 1, name: "Sprout", minXp: 50, badge: "🌱", desc: "A tender pixel sprout breaks through the earth—momentum has begun." },
    { stage: 2, name: "Young Plant", minXp: 130, badge: "🌿", desc: "Two steady leaves catch the morning light across your study and habits." },
    { stage: 3, name: "Growing Plant", minXp: 250, badge: "🪴", desc: "Strong stems and branching foliage show balanced weekly consistency." },
    { stage: 4, name: "Mature Plant", minXp: 400, badge: "🌳", desc: "Deep roots, lush canopy, and fireflies/pollinators visiting your sanctuary." },
    { stage: 5, name: "Blooming Plant", minXp: 600, badge: "🌸", desc: "Full botanical bloom! A flourishing ecosystem shaped by curiosity and discipline." }
  ];

  const DAILY_GARDEN_CAP = 120;

  const STUDY_PACKS = [
    {
      id: "memory-science",
      title: "How Memory Works",
      subject: "Cognitive Science",
      icon: "🧠",
      sourceType: "demo-pack",
      pages: 14,
      duration: "12 min",
      progress: 68,
      topics: ["Encoding & Attention", "Working vs Long-Term Memory", "Spaced Repetition", "Active Recall & Consolidation"],
      shortSummary: "Memory isn't a video recording—it's a 3-stage biological process of encoding, consolidation, and retrieval. Attention gates what gets encoded, sleep strengthens neural pathways, and active retrieval beats passive rereading.",
      detailedSummary: [
        { heading: "1. Encoding & Attention", body: "Information enters sensory registers briefly. Only attended concepts transfer into working memory. Linking new facts to existing mental schemas (elaborative encoding) dramatically raises retention." },
        { heading: "2. Working vs Long-Term Memory", body: "Working memory holds ~4 chunks of information at once and fatigues quickly. Long-term memory stores networks across cortex regions through synaptic remodeling." },
        { heading: "3. Spaced Repetition", body: "Ebbinghaus' forgetting curve shows rapid decay within 24 hours unless reviewed. Reviewing right before forgetting resets the curve and flattens decay." },
        { heading: "4. Active Recall & Consolidation", body: "Testing yourself forces reconstruction of neural traces, strengthening pathways far better than highlighting. Deep slow-wave sleep transfers hippocampal traces into durable cortical storage." }
      ],
      simplifiedNotes: [
        "Focus first: multitasking starves encoding before memory even starts.",
        "Chunking = grouping 10 separate digits into 3 meaningful blocks.",
        "Close the book and explain the concept aloud—struggling to recall IS the workout.",
        "Review intervals: Day 1 → Day 3 → Day 7 → Day 21."
      ],
      topicExplanations: {
        "Encoding & Attention": "Think of attention as a spotlight in a dark library. Without pointing the beam at a page, the brain never photographs it into working memory.",
        "Working vs Long-Term Memory": "Working memory is a tiny sticky note (4–7 slots). Long-term memory is an interconnected filing archive that grows stronger when files link to each other.",
        "Spaced Repetition": "Watering a plant 10 times in one hour floods the pot; watering once every few days helps roots absorb deeply. Spaced review works the same way.",
        "Active Recall & Consolidation": "Retrieval practice acts like lifting weights for neurons. Sleep then repairs and reinforces those connections overnight."
      },
      flashcards: [
        { front: "Three core stages of memory", back: "Encoding → Storage (Consolidation) → Retrieval" },
        { front: "Why does active recall beat rereading?", back: "Reconstructing an answer strengthens retrieval routes rather than creating familiarity illusions." },
        { front: "Working memory capacity", back: "Roughly 4 meaningful chunks at once without rehearsal." },
        { front: "Role of sleep in learning", back: "Transfers fragile hippocampal memories into stable neocortical networks." }
      ],
      questions: [
        { id: "m1", topic: "Encoding & Attention", q: "Which factor most directly determines whether sensory input enters working memory?", a: ["Font size of notes", "Focused attention", "Highlighting color", "Room temperature"], correct: 1, why: "Attention acts as the filter that moves sensory input into working memory." },
        { id: "m2", topic: "Working vs Long-Term Memory", q: "Roughly how many independent chunks can typical working memory hold simultaneously?", a: ["Around 4 chunks", "Around 25 chunks", "Unlimited chunks", "Exactly 1 chunk"], correct: 0, why: "Modern cognitive research estimates working memory holds ~4 chunks at a time." },
        { id: "m3", topic: "Spaced Repetition", q: "What does Ebbinghaus' forgetting curve demonstrate?", a: ["Memory improves without review", "Forgetting happens steepest soon after learning unless reviewed", "Sleep erases procedural memory", "Cramming doubles long-term retention"], correct: 1, why: "Most forgetting occurs rapidly after initial exposure; spaced reviews flatten the curve." },
        { id: "m4", topic: "Active Recall & Consolidation", q: "Which study technique generates the strongest long-term retrieval pathways?", a: ["Passive rereading three times", "Self-testing without looking at notes", "Copying slides word-for-word", "Listening at 2x speed without pauses"], correct: 1, why: "Active retrieval forces reconstruction of memory traces, reinforcing them." },
        { id: "m5", topic: "Active Recall & Consolidation", q: "During which state does the brain primarily consolidate new declarative memories?", a: ["High-stress multitasking", "Deep sleep cycles", "Scrolling short videos", "Continuous caffeine intake"], correct: 1, why: "Sleep replays and consolidates hippocampal traces into long-term cortical storage." },
        { id: "m6", topic: "Encoding & Attention", q: "Connecting a new biology term to a real-life kitchen analogy is an example of…", a: ["Elaborative encoding", "Sensory decay", "Retroactive interference", "Rote priming"], correct: 0, why: "Elaborative encoding anchors new ideas to existing knowledge networks." }
      ]
    },
    {
      id: "space-stars",
      title: "Space & The Stars",
      subject: "Astronomy",
      icon: "🪐",
      sourceType: "demo-pack",
      pages: 18,
      duration: "10 min",
      progress: 32,
      topics: ["Star Formation & Fusion", "Planetary Orbits", "Measuring Cosmic Distance", "Exoplanets & Habitability"],
      shortSummary: "Stars form inside collapsing molecular clouds when core temperatures ignite nuclear fusion. Planets remain in stable orbits through a balance of inertia and gravity, while astronomers measure vast distances using light-years and parallax.",
      detailedSummary: [
        { heading: "1. Star Formation & Fusion", body: "Giant clouds of hydrogen and dust collapse under gravity into dense protostars. Once core heat exceeds ~10 million K, hydrogen fuses into helium, releasing outward radiation pressure." },
        { heading: "2. Planetary Orbits", body: "Kepler's laws describe elliptical orbits around the Sun. Gravity pulls planets inward while tangential orbital velocity keeps them continually falling around the star." },
        { heading: "3. Measuring Cosmic Distance", body: "A light-year is the distance light travels in one Earth year (~9.46 trillion km). Nearby stars are measured via stellar parallax as Earth orbits the Sun." },
        { heading: "4. Exoplanets & Habitability", body: "Astronomers detect exoplanets via tiny dips in starlight (transit method) or stellar wobble (radial velocity) and examine whether planets lie inside the liquid-water habitable zone." }
      ],
      simplifiedNotes: [
        "Stars shine because nuclear fusion squeezes hydrogen atoms into helium.",
        "Gravity pulls inward; outward fusion pressure keeps a star from collapsing.",
        "Light-year measures DISTANCE, not time!",
        "The transit method looks for a planet's tiny shadow passing across its star."
      ],
      topicExplanations: {
        "Star Formation & Fusion": "Imagine squeezing a giant cloud of gas tighter and tighter until the center gets hot enough to fuse atoms together—that balance of inward gravity and outward light is a living star.",
        "Planetary Orbits": "If you throw a ball sideways fast enough on a curve, it keeps missing the ground. Planets do that continuously around the Sun.",
        "Measuring Cosmic Distance": "Hold a thumb in front of your face and wink left/right—your thumb shifts against the background. Astronomers do that using Earth's orbit six months apart (parallax).",
        "Exoplanets & Habitability": "The habitable zone is the 'Goldilocks' distance from a star—not too hot to boil water, not too cold to freeze it solid."
      },
      flashcards: [
        { front: "Light-year", back: "Distance light travels in one year (~9.46 trillion km)." },
        { front: "Closest star to Earth", back: "The Sun (next nearest is Proxima Centauri at 4.24 light-years)." },
        { front: "Transit method", back: "Detecting exoplanets by measuring periodic dips in a star's brightness." },
        { front: "Saturn's rings composition", back: "Mostly water ice particles and rocky debris." }
      ],
      questions: [
        { id: "s1", topic: "Star Formation & Fusion", q: "What reaction powers a main-sequence star like the Sun?", a: ["Chemical combustion", "Nuclear fusion of hydrogen into helium", "Magnetic friction", "Tidal heating"], correct: 1, why: "Stars fuse hydrogen nuclei into helium in their cores." },
        { id: "s2", topic: "Planetary Orbits", q: "Which planet is famous for its bright icy ring system?", a: ["Mars", "Saturn", "Mercury", "Venus"], correct: 1, why: "Saturn's rings are composed mainly of water ice and rocky particles." },
        { id: "s3", topic: "Measuring Cosmic Distance", q: "What does a light-year measure?", a: ["Time", "Distance", "Brightness", "Mass"], correct: 1, why: "A light-year is a unit of distance—how far light travels in one year." },
        { id: "s4", topic: "Measuring Cosmic Distance", q: "Which is the closest star to Earth?", a: ["Sirius", "The Sun", "Polaris", "Proxima Centauri"], correct: 1, why: "The Sun is our nearest star at ~8 light-minutes away." },
        { id: "s5", topic: "Exoplanets & Habitability", q: "How does the transit method find exoplanets?", a: ["Listening to radio signals", "Measuring tiny dips in starlight when a planet crosses in front", "Sending probes directly to stars", "Weighing asteroids"], correct: 1, why: "A transiting planet blocks a small fraction of its host star's light." }
      ]
    },
    {
      id: "python-dsa",
      title: "Python & Problem Solving",
      subject: "Computer Science",
      icon: "💻",
      sourceType: "demo-pack",
      pages: 22,
      duration: "15 min",
      progress: 45,
      topics: ["Data Structures (Lists vs Dicts)", "Time Complexity Basics", "Functions & Clean Logic", "Recursion & Edge Cases"],
      shortSummary: "Choosing the right data structure turns slow nested loops into instant lookups. Hash maps (dicts) provide O(1) average lookup, clean functions isolate side effects, and edge-case checks keep algorithms resilient.",
      detailedSummary: [
        { heading: "1. Lists vs Dictionaries", body: "Lists preserve order and shine for sequential scans, while dictionaries map keys to values via hashing for O(1) average-time lookup." },
        { heading: "2. Time Complexity Basics", body: "Big-O describes how runtime grows with input size n. Eliminating nested loops over the same array often drops O(n²) down to O(n)." },
        { heading: "3. Functions & Clean Logic", body: "Small single-purpose functions with early returns reduce nesting and make code easy to test and reuse." },
        { heading: "4. Recursion & Edge Cases", body: "Every recursive function needs a clear base case and progress toward it. Always test empty inputs, single items, and duplicates." }
      ],
      simplifiedNotes: [
        "Need fast membership checks? Use a `set` or `dict` instead of scanning a `list`.",
        "O(n) grows steadily; O(n²) explodes when data multiplies by 10x.",
        "Guard against empty inputs (`[]`, `\"\"`, `None`) at the top of your function.",
        "Recursion without a base case triggers `RecursionError`."
      ],
      topicExplanations: {
        "Data Structures (Lists vs Dicts)": "A list is like searching a bookshelf one spine at a time; a dictionary is knowing the exact shelf code immediately.",
        "Time Complexity Basics": "If shaking hands with everyone in a room takes n² steps while counting hats takes n steps, the difference gets huge at 1,000 guests.",
        "Functions & Clean Logic": "Think of a function like a kitchen appliance—one clear input, one reliable output, no surprise mess left on the counter.",
        "Recursion & Edge Cases": "Russian nesting dolls only work if there's a smallest solid doll inside (the base case)."
      },
      flashcards: [
        { front: "Average lookup time in a Python dict", back: "O(1) constant time via hash table." },
        { front: "Why include a base case in recursion?", back: "To stop recursive calls from running infinitely." },
        { front: "Python `set` superpower", back: "Unique elements + O(1) average membership testing." }
      ],
      questions: [
        { id: "p1", topic: "Data Structures (Lists vs Dicts)", q: "Which Python structure offers O(1) average membership checking for unique items?", a: ["list", "tuple", "set", "string"], correct: 2, why: "Sets use hashing, making `x in my_set` O(1) on average." },
        { id: "p2", topic: "Time Complexity Basics", q: "Replacing a nested loop lookup with a dictionary lookup typically reduces complexity from…", a: ["O(n²) to O(n)", "O(1) to O(n²)", "O(log n) to O(n!)", "O(n) to O(n³)"], correct: 0, why: "Hash-map lookups convert an inner O(n) scan into O(1), yielding O(n) overall." },
        { id: "p3", topic: "Functions & Clean Logic", q: "What makes early-return guards helpful inside functions?", a: ["They remove all variables", "They reduce nesting and handle invalid/edge cases first", "They double runtime speed", "They disable parameters"], correct: 1, why: "Early returns keep happy-path logic flat and readable." },
        { id: "p4", topic: "Recursion & Edge Cases", q: "What happens if a recursive function lacks a reachable base case?", a: ["It returns 0 automatically", "It hits maximum recursion depth (RecursionError)", "Python converts it to a dict", "It runs faster"], correct: 1, why: "Without a terminating base case, call frames stack until Python raises RecursionError." }
      ]
    }
  ];

  // Original Weekly Curiosity Quiz questions preserved + integrated
  const CURIOSITY_QUIZ = [
    { topic: "Astronomy", q: "Which planet is known for its beautiful rings?", a: ["Mars", "Saturn", "Mercury", "Venus"], correct: 1, why: "Saturn's bright ring system is made mostly of ice and rocky particles." },
    { topic: "Biology", q: "Plants use sunlight to make their food through…", a: ["Photosynthesis", "Gravity", "Evaporation", "Magnetism"], correct: 0, why: "Photosynthesis converts light energy into chemical energy." },
    { topic: "Astronomy", q: "Which is the closest star to Earth?", a: ["Sirius", "The Sun", "Polaris", "Proxima Centauri"], correct: 1, why: "The Sun is our nearest star." },
    { topic: "Earth Science", q: "What does a compass help you find?", a: ["Temperature", "Direction", "Mass", "Time"], correct: 1, why: "A compass aligns with Earth's magnetic field to indicate direction." },
    { topic: "Technology", q: "Which one is a programming language?", a: ["Python", "Jupiter", "Oxygen", "Granite"], correct: 0, why: "Python is a popular programming language used in many fields." }
  ];

  const DISCOVER_ITEMS = [
    { id: "d-photo", title: "Urban Botanical Sketching", category: "Creative Arts", type: "Hobby", icon: "🎨", time: "20 min/week", level: "Beginner", desc: "Observe leaves, shadows, and street flora with a pocket sketchbook and fineliner.", starter: ["Pick one plant on your walk today.", "Spend 5 minutes drawing only its silhouette.", "Label two details you hadn't noticed before."] },
    { id: "d-astro", title: "Backyard Sky & Star Atlas", category: "Science & Tech", type: "Hobby", icon: "🔭", time: "15 min/night", level: "Beginner", desc: "Learn constellations, track lunar phases, and spot bright planets after sunset.", starter: ["Locate Orion or the Big Dipper.", "Sketch the moon's phase across 5 nights.", "Note which planet appears brightest near dusk."] },
    { id: "d-pixel", title: "Cozy Pixel Art & Sprites", category: "Creative Arts", type: "Skill Club", icon: "👾", time: "30 min", level: "All levels", desc: "Design tiny 16×16 botanical sprites, isometric rooms, and retro UI icons.", starter: ["Start on a strict 16×16 canvas.", "Limit yourself to 4 colors (like Sage Botanical).", "Use hue shifting for shadows instead of pure black."] },
    { id: "d-hack", title: "Campus GreenTech Mini-Challenge", category: "Competitions & Events", type: "Demo Event", icon: "🏆", time: "Sample Sprint", level: "Team / Solo", desc: "Illustrative student challenge: design a low-waste campus habit tracker or solar study lamp concept.", starter: ["Pick one everyday campus sustainability friction.", "Interview 3 peers about their routine.", "Sketch a 1-page prototype solution."] },
    { id: "d-chess", title: "Tactical Chess & Logic Circle", category: "Clubs & Communities", type: "Community", icon: "♟️", time: "Weekly meetup", level: "Curious", desc: "Practice pattern recognition, calm endgame thinking, and friendly peer matches.", starter: ["Solve 3 mate-in-2 puzzles.", "Review one blunder without judgment.", "Play a 10+5 rapid game focusing on development."] },
    { id: "d-trail", title: "Morning Trail Walk & Audio Journaling", category: "Sports & Outdoors", type: "Habit Hobby", icon: "🥾", time: "25 min", level: "All levels", desc: "Combine light cardio outdoors with offline reflection away from screens.", starter: ["Leave headphones in your pocket for 10 minutes.", "Notice 3 sounds and 3 textures along your route.", "Record one voice note or reflection afterward."] },
    { id: "d-robotics", title: "Microcontroller & Sensor Tinkering", category: "Science & Tech", type: "Club", icon: "🤖", time: "Weekend lab", level: "Intermediate", desc: "Build soil-moisture monitors for real desk plants using simple microcontrollers.", starter: ["Explore how capacitive soil sensors work.", "Map LED states to moisture thresholds.", "Connect your real plant care to your EduBuddy study breaks."] },
    { id: "d-debate", title: "Civic Storytelling & Debate Guild", category: "Clubs & Communities", type: "Community", icon: "🎙️", time: "Bi-weekly", level: "Open", desc: "Sharpen structured argumentation, active listening, and public speaking clarity.", starter: ["Summarize an opposing view in 30 seconds fairly.", "Structure points using Claim → Evidence → Impact.", "Practice a 2-minute impromptu talk."] }
  ];

  const CAREER_PATHS = [
    {
      id: "cp-fullstack",
      title: "Full-Stack Product Builder",
      category: "Engineering & Software",
      icon: "🛠️",
      summary: "Design accessible web interfaces, reliable APIs, and student-ready products end to end.",
      requiredSkills: ["HTML/CSS & Responsive UI", "JavaScript / TypeScript", "REST APIs & Databases", "Git & Testing"],
      milestones: ["Ship 1 deployed static/interactive web app", "Build an API-backed CRUD project", "Write automated tests & clean README"]
    },
    {
      id: "cp-data-ai",
      title: "Data & Applied AI Analyst",
      category: "Data & Research",
      icon: "📊",
      summary: "Turn messy datasets into clear insights, statistical models, and ethical decision tools.",
      requiredSkills: ["Python & Pandas", "SQL Querying", "Data Visualization", "Experiment Design & Stats"],
      milestones: ["Clean & visualize a public dataset", "Write a reproducible analysis notebook", "Present 3 actionable findings clearly"]
    },
    {
      id: "cp-ux",
      title: "UX & Learning Experience Designer",
      category: "Design & EdTech",
      icon: "✨",
      summary: "Craft intuitive, human-centered digital tools that reduce friction and spark curiosity.",
      requiredSkills: ["User Research & Interviews", "Wireframing & Design Systems", "Accessibility (WCAG)", "Interactive Prototyping"],
      milestones: ["Run 3 usability tests on a prototype", "Document a reusable token/component kit", "Publish 2 detailed UX case studies"]
    },
    {
      id: "cp-biotech",
      title: "Bioinformatics & Life Sciences Researcher",
      category: "Science & Health",
      icon: "🧬",
      summary: "Bridge molecular biology and computational analysis to answer real health & climate questions.",
      requiredSkills: ["Molecular Biology Core", "Python / R Scripting", "Scientific Literature Review", "Experimental Statistics"],
      milestones: ["Reproduce a published dataset chart", "Summarize 5 peer-reviewed papers clearly", "Complete a lab or computational mini-project"]
    }
  ];

  const DEMO_OPPORTUNITIES = [
    { id: "opp-1", title: "Summer EdTech Frontend Fellowship (Demo)", org: "LearnCraft Lab · Sample", type: "Internship", mode: "Remote", tag: "Frontend / UI", deadline: "Sample Cohort · Spring", stipend: "Illustrative Stipend" },
    { id: "opp-2", title: "Undergraduate Data Storytelling Grant (Demo)", org: "Civic Insights Initiative · Sample", type: "Fellowship", mode: "Hybrid", tag: "Data / Python", deadline: "Sample Cohort · Rolling", stipend: "Mini-grant" },
    { id: "opp-3", title: "Student Botanical & Climate Design Sprint (Demo)", org: "GreenCampus Collective · Sample", type: "Competition", mode: "Online", tag: "UX / Sustainability", deadline: "Sample Cohort · 2 Weeks", stipend: "Mentorship Award" },
    { id: "opp-4", title: "Open-Source Accessibility Mentorship (Demo)", org: "A11y Commons · Sample", type: "Mentorship", mode: "Remote", tag: "Engineering / A11y", deadline: "Sample Cohort · Summer", stipend: "Certificate & Portfolio" }
  ];

  const INTERVIEW_BANK = [
    { id: "iq-1", category: "Behavioral", q: "Tell me about a time you struggled with a difficult topic or project and how you turned it around.", tip: "Use STAR: Situation, Task, specific Action (e.g. broke it down, tested yourself), and measurable Result." },
    { id: "iq-2", category: "Collaboration", q: "Describe a disagreement inside a group project and how you helped reach a solution.", tip: "Focus on listening first, aligning on shared goals, and testing a compromise objectively." },
    { id: "iq-3", category: "Technical / Craft", q: "Walk through a project you built—what trade-offs did you make and what would you improve next?", tip: "Explain constraints clearly (time, scope, browser-only) and why your architectural choice made sense." },
    { id: "iq-4", category: "Growth Mindset", q: "What is one skill you are actively developing right now, and how are you practicing it weekly?", tip: "Connect your daily habits or project milestones to concrete evidence of progress." }
  ];

  const RESUME_CHECKLIST = [
    { id: "rc-1", label: "Clear 1-page layout with readable typography and consistent dates" },
    { id: "rc-2", label: "Action verbs + measurable outcomes on 2+ projects or roles" },
    { id: "rc-3", label: "Tailored skills section grouped cleanly (Core / Tools / Concepts)" },
    { id: "rc-4", label: "Working links to portfolio, GitHub, or live demos checked" },
    { id: "rc-5", label: "Zero typos and verified contact details" }
  ];

  global.GENX_DATA = {
    THEMES,
    GARDEN_STAGES,
    DAILY_GARDEN_CAP,
    STUDY_PACKS,
    CURIOSITY_QUIZ,
    DISCOVER_ITEMS,
    CAREER_PATHS,
    DEMO_OPPORTUNITIES,
    INTERVIEW_BANK,
    RESUME_CHECKLIST
  };
})(window);
