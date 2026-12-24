// Drawings bought in the shop. Each stands on the street, on the roof or in the sky.
const svg = (box, body) => `<svg viewBox="0 0 ${box}" aria-hidden="true">${body}</svg>`;
export const DECOR = {
  lamp: svg("40 90", '<path d="M18 26h4v60h-4z" fill="#17324d"/><path d="M12 86h16v4H12z" fill="#17324d"/><path d="M10 8h20l-4 18H14z" fill="#ffd447"/><path d="M8 4h24v5H8z" fill="#17324d"/>'),
  tree: svg("60 90", '<path d="M26 54h8v36h-8z" fill="#5d1809"/><circle cx="30" cy="30" r="24" fill="#1f5c33"/><circle cx="17" cy="44" r="15" fill="#1f5c33"/><circle cx="44" cy="44" r="14" fill="#1f5c33"/>'),
  cat: svg("60 44", '<path d="M14 44V24c0-8 6-12 14-12h10c8 0 12 6 12 14v18z" fill="#17324d"/><path d="M6 6l6 5h8l6-5v14c0 6-4 9-10 9S6 26 6 20z" fill="#17324d"/><path d="M50 42c8 0 9-8 5-16" fill="none" stroke="#17324d" stroke-width="4" stroke-linecap="round"/><circle cx="12.500" cy="17" r="1.800" fill="#ffd447"/><circle cx="20" cy="17" r="1.800" fill="#ffd447"/>'),
  flag: svg("50 34", '<path d="M0 2c14-6 22 8 48 1l-8 12 8 13C24 34 14 20 0 27z" fill="#c43d26"/>'),
  taxi: svg("110 46", '<path d="M4 36V24l18-4L34 4h38l14 16 20 4v12z" fill="#ffd447"/><path d="M38 9h14v11H30zM56 9h13l10 11H56z" fill="#17324d"/><path d="M46 0h16v4H46z" fill="#17324d"/><circle cx="28" cy="36" r="9" fill="#17324d"/><circle cx="82" cy="36" r="9" fill="#17324d"/><circle cx="28" cy="36" r="3.500" fill="#fff"/><circle cx="82" cy="36" r="3.500" fill="#fff"/>'),
  balloon: svg("60 90", '<path d="M30 2C12 2 4 15 4 28c0 16 14 28 20 38h12c6-10 20-22 20-38C56 15 48 2 30 2z" fill="#c43d26"/><path d="M30 2c-9 0-12 14-12 26 0 16 6 28 9 38h6c3-10 9-22 9-38C42 16 39 2 30 2z" fill="#ffd447"/><path d="M24 66l2 10M36 66l-2 10" stroke="#17324d" stroke-width="2"/><path d="M23 76h14v11H23z" fill="#5d1809"/>'),
  sunset: svg("60 60", '<path d="M0 0h60v60H0z" fill="#ffc49b"/><circle cx="30" cy="42" r="16" fill="#ffd447"/><path d="M0 44h60v16H0z" fill="#c43d26"/>'),
};
