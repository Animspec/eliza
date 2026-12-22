export const Path2D = window.Path2D;
export const createCanvas = (width: number, height: number) =>
  Object.assign(document.createElement("canvas"), { width, height });
export const FONTS = {
  plex: {
    key: "plex",
    family: "Plex",
    label: "IBM Plex Mono",
    licence: "OFL-1.1",
  },
};
export const resolveFontFamily = () => FONTS.plex.family;
