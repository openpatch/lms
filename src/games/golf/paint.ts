/** One colour per letter, so a parcel or letter is recognisable wherever it goes. */
const colors = [
  "#ffa995",
  "#91d4ff",
  "#ffdb76",
  "#a7e6bf",
  "#d0baff",
  "#ffb5d7",
  "#82e1dd",
];
export const paint = (letter: string) =>
  colors[letter.charCodeAt(0) - 65] ?? "#f3f4f6";
