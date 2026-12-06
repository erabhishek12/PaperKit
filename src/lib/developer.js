// Developer / app metadata. Links open externally (portfolio, socials, donate).
export const DEVELOPER = {
  name: 'Abhishek Kumar',
  role: 'Web Developer · B.Tech CSE',
  location: 'Bihar, India',
  bio: 'A 2nd-year B.Tech Computer Science student at A.M.I.T Shivdham who builds fast, privacy-first web apps and practical tools for students and small businesses. 16+ shipped projects.',
  portfolio: 'https://erabhi.in',
  github: 'https://github.com/erabhishek12',
  instagram: 'https://www.instagram.com/naturelensbyabhi',
  whatsapp: 'https://wa.me/919546983729',
  email: 'abhishekyadav954698@gmail.com',
  donate: 'https://buymeacoffee.com/im_er_abhishek',
  photo: 'https://erabhi.in/assets/images/profile/id-card-photo.jpg',
};

export const APP = {
  name: 'PaperKit',
  version: '1.15',
  versionCode: 16,
  tagline: 'Private PDF & Image tools — 100% on-device.',
  privacyUpdated: '2026-11-28',
};

// In-app update distribution. Host a small static JSON manifest (see
// public/app-update.json) next to the site, or point this at a GitHub release.
// When you ship a new APK: bump version/versionCode, set apkUrl + sha256 + size.
export const UPDATE = {
  manifestUrl: 'https://paperkittoll.netlify.app/app-update.json',
  releasesUrl: 'https://paperkittoll.netlify.app/',
};
