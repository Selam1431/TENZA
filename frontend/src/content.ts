// Words and pictures only. Every price, size, topping and recipe comes from the backend menu (see menu.tsx).

import type { SigType, ToppingCategory } from "./api/types";

export const PHOTOS = {
  A: { f: "/photos/A.jpg", by: "Matthee", id: "TfRcoMs_f2Y", alt: "A lit restaurant front on a wet street at night, rain falling" },
  C: { f: "/photos/C.jpg", by: "Sam Melchor", id: "eYfusaPyqV0", alt: "Rain running down a window, amber light behind it" },
  D: { f: "/photos/D.jpg", by: "Valeriia Ruban", id: "lnxy5w2Mm6E", alt: "A restaurant counter under warm hanging bulbs" },
  E: { f: "/photos/E.jpg", by: "Jahanzeb Ahsan", id: "nMwm6JeNxTI", alt: "Lanterns glowing over evening tables outside a restaurant" },
  G: { f: "/photos/G.jpg", by: "Nik Owens", id: "40OJLYVWeeM", alt: "A pizza on a wooden board with the oven fire behind" },
  H: { f: "/photos/H.jpg", by: "Edoardo Cuoghi", id: "L_xJ6LzGrv8", alt: "Hands scattering cheese over stretched dough" },
  L: { f: "/photos/L.jpg", by: "iKshana Productions", id: "7eSYtfR6V9E", alt: "Red chili powder in a brass cup on dried chilies" },
  M: { f: "/photos/M.jpg", by: "Amanuel Kebede", id: "v-NdnkoKEQs", alt: "Coffee poured from a clay jebena into a small cup" },
  N: { f: "/photos/N.jpg", by: "Aurélien Lemasson-Théobald", id: "x00CzBt4Dfk", alt: "A blistered round pizza with basil" },
  P: { f: "/photos/P.jpg", by: "blackieshoot", id: "zJnhOqGDru0", alt: "Cola poured over ice in a glass" },
  Q: { f: "/photos/Q.jpg", by: "Zahrin Lukman", id: "VSNoQdimlQQ", alt: "Dried chilies, garlic, rosemary and spices on a board" },
  R: { f: "/photos/R.jpg", by: "Polina Kuzovkova", id: "S7zZpgsIyYw", alt: "Autumn leaves floating on rain-rippled water" },
  TIBS: { f: "/photos/tibs-supreme.jpg", by: "Nathan Wong", id: "ywl4D-Qdtu8", alt: "Pizza topped with seared beef, red onion and herbs" },
  TSOM: { f: "/photos/tsom-garden.jpg", by: "Aditya Sethia", id: "s8N_cT7jJqE", alt: "A vegetable pizza with green peppers and golden cubes on a wooden tray" },
  KNOTS: { f: "/photos/garlic-knots.jpg", by: "Tejash Shah", id: "CTec86U7rPM", alt: "Garlic knots dusted with herbs on a wooden board, with a dip" },
  DOUGH: { f: "/photos/inside-dough.jpg", by: "Arturrro", id: "4yzEtTQLdL4", alt: "Floured hands holding a ball of pizza dough" },
} as const;
export type PhotoKey = keyof typeof PHOTOS;

export const SIG_ROUTE: Record<SigType, string> = { TIBS_SUPREME: "tibs-supreme", TSOM_GARDEN: "tsom-garden" };

export const SIG_TEXT: Record<SigType, {
  am: string; amSay: string; amMeaning: string; title: string; story: string[];
  main: PhotoKey; mainNote: string; a: PhotoKey; aCap: string; b: PhotoKey; bCap: string;
  detail: { am: string; say: string; text: string }; stitch: string[];
}> = {
  TIBS_SUPREME: {
    am: "ጥብስ", amSay: "tibs", amMeaning: "seared, pan-fried meat",
    title: "For the nights worth celebrating.",
    story: [
      "Tibs is what an Ethiopian kitchen cooks when there is something to celebrate: beef seared fast in a very hot pan with onion, peppers, rosemary and chili, eaten straight from the plate with friends.",
      "We put the same flavours on a pizza: seasoned beef, red onions and bell peppers over marinara and mozzarella, with rosemary and a dusting of berbere, the red spice blend at the heart of Ethiopian cooking.",
    ],
    main: "TIBS", mainNote: "Reference photo, not our own pizza.",
    a: "Q", aCap: "Chili, garlic and rosemary: the tibs pan's pantry.",
    b: "L", bCap: "Berbere: chili ground with fenugreek, ginger and Ethiopian cardamom. Reference photo.",
    detail: { am: "የጥብስ ቅጠል", say: "ye-tibs k'itel", text: "In Amharic, rosemary is often called 'the leaf for tibs'. It goes on fresh, so it chars a little in the oven." },
    stitch: ["#c9a24a", "#8d2a24", "#c8642b"],
  },
  TSOM_GARDEN: {
    am: "ጾም", amSay: "tsom", amMeaning: "fasting",
    title: "For fasting days, and every other day.",
    story: [
      "On fasting days, Orthodox Ethiopian tables go without meat, dairy and eggs, and lentils, chickpeas and vegetables take over the table.",
      "Tsom Garden keeps that rule. It's vegan as it comes: seasoned tofu, lentils and chickpeas with spinach, mushrooms, red onions, bell peppers, cherry tomatoes and basil, over olive oil instead of cheese.",
    ],
    main: "TSOM", mainNote: "Reference photo. Our Tsom Garden is vegan, with no cheese.",
    a: "M", aCap: "Even on a fasting day, the table ends with buna, poured from a clay jebena.",
    b: "N", bCap: "Fresh basil goes on after the bake. Reference photo.",
    detail: { am: "ጾመኛ", say: "tsomegna", text: "Someone keeping the fast is a tsomegna. A tsomegna can order this pizza as it comes." },
    stitch: ["#c9a24a", "#4f5b32", "#c8642b"],
  },
};

export const CRUST_NOTES: Record<string, string> = {
  THIN: "Crisp, cracker-edged",
  REGULAR: "Our everyday crust, blistered in the oven",
  THICK: "Soft and deep, for the hungry",
  CAULIFLOWER: "Lighter, with a nutty edge (usually made with egg and cheese)",
  WHOLE_WHEAT: "Whole grain and nutty, with more fiber than regular",
};

export const CATEGORY_LABEL: Record<ToppingCategory, string> = {
  MEAT: "Meat",
  CHEESE: "Cheese",
  PLANT_PROTEIN: "Plant protein",
  REGULAR: "Vegetables, herbs and more",
};
export const CATEGORY_ORDER: ToppingCategory[] = ["MEAT", "CHEESE", "PLANT_PROTEIN", "REGULAR"];

export const COFFEE_STORY = [
  "In an Ethiopian home, coffee is a ceremony. Green beans are roasted in a pan until they crackle and smoke, the smoke is passed around the room, and the grounds are brewed in a clay jebena.",
  "It's poured from high up into small cups without handles, often three rounds: abol, tona and baraka. We serve it the same way, one cup at a time.",
];
