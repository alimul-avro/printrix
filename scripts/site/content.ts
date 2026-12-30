import type { Printer } from "../../shared/types.js";
import { computeMatchScore, getGoalPresetWeights } from "../../shared/scoring.js";

export interface Guide {
  slug: string;
  title: string;
  h1: string;
  description: string;
  intro: string[];
  tips: Array<[string, string]>;
  rankedBy: string;
  filter: (p: Printer) => boolean;
  score: (p: Printer) => number;
  /** Lower is better (used for noise). */
  ascending?: boolean;
  scoreLabel: string;
  scoreText?: (p: Printer) => string;
}

const price = (p: Printer) => p.priceUsd ?? Infinity;
const isSls = (p: Printer) => /SLS/i.test(p.model);
const fdm = (p: Printer) => p.technology === "FDM" && !isSls(p);
const resin = (p: Printer) => p.technology === "Resin" && !isSls(p);
const minSide = (p: Printer) => Math.min(p.buildX ?? 0, p.buildY ?? 0, p.buildZ ?? 0);
const goal = (id: string) => (p: Printer) => computeMatchScore(p, getGoalPresetWeights(id), "US", id);

const VALUE = "PRINTRIX value score, which combines the spec score with price, reliability and ease ratings";

export const GUIDES: Guide[] = [
  {
    slug: "3d-printers-under-200",
    title: "Best 3D Printers Under $200 (2026 Comparison)",
    h1: "Best 3D printers under $200",
    description: "Filament and resin 3D printers with a recorded US price of $200 or less, ranked by value score, with build size, speed and the main catch of each.",
    intro: [
      "At this price you can get a small, fast filament printer that levels its own bed, or an entry-level resin printer for miniatures. You will usually give up an enclosure, a camera and a large build plate.",
      "If this is your first printer, choose filament unless you mainly want small, detailed figures. Resin needs gloves, good airflow and a way to wash and cure each print, and those extras cost money too.",
    ],
    tips: [
      ["Automatic bed leveling", "It removes the most common cause of failed first prints. Treat it as a must."],
      ["Build size", "180 mm is enough for most household parts. Helmets and large props have to be split and glued."],
      ["Total cost", "Add at least one spool of PLA. For resin, add gloves, isopropyl alcohol and a curing light."],
    ],
    rankedBy: VALUE,
    filter: (p) => price(p) <= 200,
    score: (p) => p.budgetScore,
    scoreLabel: "Value score",
  },
  {
    slug: "3d-printers-under-300",
    title: "Best 3D Printers Under $300 (2026 Comparison)",
    h1: "Best 3D printers under $300",
    description: "3D printers with a recorded US price of $300 or less, ranked by value score. Compare enclosed CoreXY, bed-slinger and resin models side by side.",
    intro: [
      "Around $300 is where enclosed CoreXY machines start to appear next to larger open-frame printers. An enclosure keeps heat in, so plastics such as ABS and ASA warp less, and it keeps drafts, pets and small hands out.",
      "Open-frame printers at this price are often easier to repair and give more build area for the money. They suit PLA and PETG well.",
    ],
    tips: [
      ["Enclosed or open", "Pick enclosed if you want outdoor or car parts in ASA. Open is fine for PLA models and household prints."],
      ["Nozzle material", "A hardened steel nozzle is needed for carbon-fibre filaments. Brass wears out quickly with them."],
      ["Colour printing", "Some models can add a multi-colour unit later. Check its price before you decide."],
    ],
    rankedBy: VALUE,
    filter: (p) => price(p) <= 300,
    score: (p) => p.budgetScore,
    scoreLabel: "Value score",
  },
  {
    slug: "3d-printers-under-500",
    title: "Best 3D Printers Under $500 (2026 Comparison)",
    h1: "Best 3D printers under $500",
    description: "3D printers with a recorded US price between $300 and $500, ranked by value score, with enclosure, speed, build volume and drawbacks compared.",
    intro: [
      "This is the busiest part of the market. Most machines here are fast, level themselves and are enclosed, so the differences are in size, the plastics they can handle and how closed the software is.",
      "This list covers printers from $300 to $500. Cheaper models are in the under $300 guide.",
    ],
    tips: [
      ["Hotend temperature", "300 °C covers PLA, PETG, ABS, ASA and many nylons."],
      ["Working without the cloud", "Look for local network printing if you do not want files to pass through a maker's server."],
      ["Spare parts", "Check that nozzles and hotends are sold separately in your country."],
    ],
    rankedBy: VALUE,
    filter: (p) => price(p) > 300 && price(p) <= 500,
    score: (p) => p.budgetScore,
    scoreLabel: "Value score",
  },
  {
    slug: "3d-printers-under-1000",
    title: "Best 3D Printers Under $1,000 (2026 Comparison)",
    h1: "Best 3D printers under $1,000",
    description: "3D printers with a recorded US price between $500 and $1,000, ranked by hardware spec score. Heated chambers, larger beds and multi-tool machines compared.",
    intro: [
      "Above $500 you pay for engineering plastics, bigger parts or cleaner multi-colour prints. Actively heated chambers, larger beds and machines with several toolheads all appear here.",
      "If you print only PLA models, a cheaper printer will probably give you the same result. The extra money helps when parts must be strong, heat resistant or large.",
    ],
    tips: [
      ["Heated chamber", "An actively heated chamber matters for large ABS, ASA, nylon and polycarbonate parts."],
      ["Several toolheads", "Printers with separate toolheads waste far less plastic when changing colour or material."],
      ["Weight and size", "Many of these weigh over 20 kg. Measure your table first."],
    ],
    rankedBy: "PRINTRIX spec score, which looks only at the hardware and ignores price",
    filter: (p) => price(p) > 500 && price(p) <= 1000,
    score: (p) => p.rawBenchmarkScore,
    scoreLabel: "Spec score",
  },
  {
    slug: "3d-printers-for-beginners",
    title: "Best 3D Printers for Beginners in 2026",
    h1: "Best 3D printers for beginners",
    description: "Easy first 3D printers under $600: quick setup, automatic leveling and simple apps, ranked for learning, with what to buy on the first day.",
    intro: [
      "A good first printer should print a clean model on the day it arrives. That means automatic leveling, short assembly and software that already has a profile for the machine.",
      "Every printer here uses filament. Resin prints are more detailed, but the chemicals and cleaning make resin a harder place to start.",
    ],
    tips: [
      ["Start with PLA", "It prints easily, smells little and needs no enclosure."],
      ["Keep the first jobs small", "Print the test model that comes with the printer, then something under two hours."],
      ["Learn the slicer", "The slicer turns a 3D model into layers. The glossary explains each setting in plain words."],
    ],
    rankedBy: "fit score for the Learning goal, which gives most weight to ease of use and reliability",
    filter: (p) => fdm(p) && price(p) <= 600 && p.autoLeveling,
    score: goal("learning"),
    scoreLabel: "Fit score",
  },
  {
    slug: "resin-3d-printers-for-miniatures",
    title: "Best Resin 3D Printers for Miniatures in 2026",
    h1: "Best resin 3D printers for miniatures",
    description: "Resin 3D printers under $1,000 for tabletop miniatures and figures, ranked for detail, with XY resolution, plate size and safety needs compared.",
    intro: [
      "For 28 mm and 32 mm figures, resin shows detail that a filament nozzle cannot. The number to look at is XY resolution in microns: a smaller number means finer edges.",
      "Plate size decides how many figures you print at once. A resin printer takes the same time for one figure as for a full plate, so a bigger plate saves time only if you fill it.",
    ],
    tips: [
      ["Safety", "Wear nitrile gloves, work in a ventilated room and never pour resin down the sink."],
      ["Budget for washing and curing", "Every print has to be washed and cured under UV light."],
      ["Resolution has limits", "Below about 25 microns, exposure settings and supports matter more than the screen."],
    ],
    rankedBy: "fit score for the Miniatures goal",
    filter: (p) => resin(p) && price(p) <= 1000,
    score: goal("miniatures"),
    scoreLabel: "Fit score",
  },
  {
    slug: "large-format-3d-printers",
    title: "Best Large 3D Printers (300 mm and Bigger), 2026",
    h1: "Best large 3D printers",
    description: "Filament 3D printers that print at least 300 mm in every direction, for helmets, cosplay and big parts, ranked by size and quality under $2,500.",
    intro: [
      "Every printer here can print at least 300 mm in width, depth and height, which is enough for most adult helmets in one piece.",
      "Large prints take a long time. A full-size helmet can run for more than a day, so reliability counts for more than top speed.",
    ],
    tips: [
      ["Measure the table", "Printers with a moving bed need clear space in front and behind."],
      ["Enclosure", "Tall ABS and ASA parts crack without one. PLA and PETG are fine in the open."],
      ["Power cuts", "Look for resume after power loss if your supply is not steady."],
    ],
    rankedBy: "fit score for the Big prints goal",
    filter: (p) => fdm(p) && minSide(p) >= 300 && price(p) <= 2500,
    score: goal("big"),
    scoreLabel: "Fit score",
  },
  {
    slug: "enclosed-3d-printers",
    title: "Best Enclosed 3D Printers Under $1,000 in 2026",
    h1: "Best enclosed 3D printers",
    description: "Enclosed filament 3D printers under $1,000 for ABS, ASA and quieter printing at home, ranked by value, with chamber type and filter compared.",
    intro: [
      "An enclosure holds heat around the part, which stops ABS and ASA from warping and splitting. It also cuts noise a little and keeps drafts, pets and children away from hot parts.",
      "There are two kinds. A passive enclosure is warmed only by the bed. An active one has its own heater and suits large parts in tougher plastics.",
    ],
    tips: [
      ["Ventilation", "ABS and ASA give off fumes. A carbon filter helps, but an open window or a duct is better."],
      ["PLA in an enclosure", "Open the lid or door for long PLA prints so the filament does not soften in the extruder."],
      ["Filter costs", "Carbon filters need replacing. Check the price of spares."],
    ],
    rankedBy: VALUE,
    filter: (p) => fdm(p) && p.enclosure === "Enclosed" && price(p) <= 1000,
    score: (p) => p.budgetScore,
    scoreLabel: "Value score",
  },
  {
    slug: "multicolor-3d-printers",
    title: "Best Multicolor 3D Printers in 2026",
    h1: "Best multicolor 3D printers",
    description: "3D printers under $1,500 that change colour or material by themselves, ranked by value. Filament changers and multi-toolhead machines compared.",
    intro: [
      "There are two ways to print in several colours. A filament changer feeds many spools into one nozzle and purges a little plastic at each change. A machine with several toolheads keeps each colour in its own nozzle and wastes far less.",
      "Filament changers cost less. Multiple toolheads are better if you change colour on almost every layer or mix materials.",
    ],
    tips: [
      ["Check what is in the box", "Some models support colour printing but sell the changer separately."],
      ["Print several copies at once", "Purge waste is the same for one copy or six, so filling the plate wastes less for each part."],
      ["Drying", "Some changers also dry the filament, which helps in humid places."],
    ],
    rankedBy: VALUE,
    filter: (p) => fdm(p) && p.multiMaterialBool && price(p) <= 1500,
    score: (p) => p.budgetScore,
    scoreLabel: "Value score",
  },
  {
    slug: "open-source-3d-printers",
    title: "Best Open Source 3D Printers in 2026",
    h1: "Best open source 3D printers",
    description: "3D printers with open firmware, local control and parts you can replace yourself, ranked by openness, including Voron, Prusa, Sovol and RatRig.",
    intro: [
      "Open printers run firmware you can read and change, such as Klipper or Marlin, and work without a maker's cloud account. They are easier to repair years later because the parts are common.",
      "Kits such as Voron and RatRig take days to build. Models from Prusa and Sovol give you much of the same freedom with less assembly.",
    ],
    tips: [
      ["Kit or assembled", "A kit teaches you every part of the machine, but plan for 10 to 40 hours."],
      ["Firmware updates", "Mainline Klipper gets updates from its community and does not depend on one company."],
      ["Print quality", "A well-tuned open printer can match closed ones. Tuning takes more of your time."],
    ],
    rankedBy: "fit score for the Open source goal",
    filter: (p) => fdm(p) && p.scores.open >= 8 && price(p) <= 3000,
    score: goal("opensource"),
    scoreLabel: "Fit score",
  },
  {
    slug: "3d-printers-for-strong-parts",
    title: "Best 3D Printers for Nylon, ABS and Carbon Fiber in 2026",
    h1: "Best 3D printers for strong parts",
    description: "Filament 3D printers for ABS, ASA, nylon and carbon-fibre blends under $2,500: chamber heat, hotend limit and hardened nozzle compared.",
    intro: [
      "Strong, heat-resistant plastics need three things: a hot nozzle, a warm chamber and a nozzle that does not wear out. Every printer here is enclosed and reaches at least 300 °C.",
      "Nylon and polycarbonate soak up water from the air, so plan for a filament dryer as well.",
    ],
    tips: [
      ["Chamber temperature", "Around 60 °C is enough for most ABS and ASA parts."],
      ["Hardened nozzle", "Carbon and glass fibre ruin a brass nozzle within a few spools."],
      ["Fumes", "Run these plastics in a ventilated room, even with a filter."],
    ],
    rankedBy: "fit score for the Strong parts goal",
    filter: (p) => fdm(p) && p.enclosure === "Enclosed" && (p.hotendMax ?? 0) >= 300 && price(p) <= 2500,
    score: goal("strong"),
    scoreLabel: "Fit score",
  },
  {
    slug: "quiet-3d-printers",
    title: "Quietest 3D Printers by Published dB (2026)",
    h1: "Quietest 3D printers",
    description: "3D printers sorted by published noise level in decibels, for bedrooms, dorms and offices. Only models with a published figure are listed.",
    intro: [
      "Only some makers publish a noise figure, so this list covers fewer printers than the other guides. The figures come from the makers and are measured in different ways, so small differences mean little.",
      "As a guide, 40 dB is a quiet library and 50 dB is a running fridge or light rain. Fans make most of the noise, and they run hardest with PLA at full speed.",
    ],
    tips: [
      ["Use silent mode", "Most recent printers can run slower and quieter from the screen or app."],
      ["Put it on something heavy", "A paving slab on a foam mat stops the table from passing on the vibration."],
      ["Sleeping next to a printer", "Avoid it. Even a quiet printer gives off some fumes and particles."],
    ],
    rankedBy: "published noise level, quietest first",
    filter: (p) => p.noiseDb != null && price(p) <= 2500,
    score: (p) => p.noiseDb ?? 999,
    ascending: true,
    scoreLabel: "Noise",
    scoreText: (p) => `${Math.round(p.noiseDb!)} dB`,
  },
];

/** Pairs that buyers really choose between: similar price, or neighbours in one maker's range. */
export const PAIRS: Array<[string, string]> = [
  ["bambu-p1s", "bambu-p2s"],
  ["bambu-a1", "bambu-a1-mini"],
  ["bambu-a1", "bambu-p1s"],
  ["bambu-p1s", "elegoo-centauri-carbon"],
  ["bambu-p1s", "creality-k1c"],
  ["bambu-p1s", "prusa-core-one"],
  ["bambu-p1s", "qidi-q2"],
  ["bambu-p1s", "anycubic-kobra-s1"],
  ["bambu-p2s", "bambu-x2d"],
  ["bambu-p2s", "snapmaker-u1"],
  ["bambu-h2s", "bambu-h2d"],
  ["bambu-h2s", "creality-k2-plus"],
  ["bambu-h2d", "prusa-xl-5t"],
  ["bambu-a1", "prusa-mk4s"],
  ["bambu-a1-mini", "creality-ender-3-v3-se"],
  ["bambu-a1-mini", "flashforge-adventurer-5m"],
  ["elegoo-centauri-carbon", "elegoo-centauri-carbon-2"],
  ["elegoo-centauri-carbon", "qidi-q2c"],
  ["creality-k2", "creality-k2-pro"],
  ["creality-k2-plus", "qidi-max4"],
  ["creality-hi", "bambu-a1"],
  ["prusa-core-one", "prusa-mk4s"],
  ["qidi-plus4", "qidi-q2"],
  ["sovol-sv08", "voron-2-4"],
  ["anycubic-kobra-x", "bambu-a1"],
  ["elegoo-mars-5-ultra", "elegoo-saturn-4-ultra-16k"],
  ["elegoo-saturn-4-ultra-16k", "anycubic-photon-mono-m7-pro"],
  ["elegoo-saturn-4-ultra-16k", "uniformation-gk3"],
  ["elegoo-saturn-4-ultra-16k", "creality-halot-x1"],
  ["elegoo-mars-5-ultra", "anycubic-photon-mono-4-ultra"],
];
