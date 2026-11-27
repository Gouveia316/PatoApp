export type CatalogEntry = { name: string; emoji: string }

/** Display data for shop items. Prices live in the database (shop_items). */
export const CATALOG: Record<string, CatalogEntry> = {
  hat_party: { name: 'Party hat', emoji: '🥳' },
  hat_beanie: { name: 'Cozy beanie', emoji: '🧶' },
  hat_flower: { name: 'Flower clip', emoji: '🌸' },
  hat_cowboy: { name: 'Cowboy hat', emoji: '🤠' },
  hat_top: { name: 'Top hat', emoji: '🎩' },
  hat_crown: { name: 'Royal crown', emoji: '👑' },
  glasses_round: { name: 'Nerdy glasses', emoji: '👓' },
  glasses_sun: { name: 'Sunglasses', emoji: '🕶️' },
  glasses_heart: { name: 'Heart glasses', emoji: '💕' },
  neck_bow: { name: 'Bow tie', emoji: '🎀' },
  neck_scarf: { name: 'Warm scarf', emoji: '🧣' },
  neck_bandana: { name: 'Bandana', emoji: '🟢' },
  neck_pearls: { name: 'Pearl necklace', emoji: '📿' },
  room_rug: { name: 'Fluffy rug', emoji: '🟠' },
  room_plant: { name: 'Monstera', emoji: '🪴' },
  room_lamp: { name: 'Floor lamp', emoji: '💡' },
  room_bed: { name: 'Duck bed', emoji: '🛏️' },
  room_frame: { name: 'Couple photo', emoji: '🖼️' },
  room_shelf: { name: 'Bookshelf', emoji: '📚' },
  room_lights: { name: 'Fairy lights', emoji: '✨' },
  room_pond: { name: 'Mini pond', emoji: '💧' },
  room_wallpaper: { name: 'Heart wallpaper', emoji: '💗' },
  room_ducky: { name: 'Rubber ducky', emoji: '🐤' },
  room_clock: { name: 'Wall clock', emoji: '🕰️' },
}

export const CATEGORIES = [
  { id: 'hat', label: 'Hats' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'neck', label: 'Neck' },
  { id: 'room', label: 'Room' },
] as const

export const PRESET_MESSAGES = [
  'I believe in you! 💪',
  'So proud of you 🥹',
  "You've got this! ✨",
  'Keep going, love ❤️',
  'One more push! 🔥',
  "Don't forget this one 😘",
]

export const REACTIONS = ['❤️', '🔥', '👏', '🥳', '🐤']

export const HABIT_ICONS = [
  '💧', '🏋️', '🏃', '🧘', '🥗', '🍎', '😴', '📚', '✍️', '💼', '🧹', '🪥', '💊', '🚭', '🎸', '🎨',
  '🌱', '🐕', '🚶', '🚴', '🏊', '📵', '🧠', '💰', '🗣️', '❤️', '📞', '🛁', '☀️', '✨',
]
export const GOAL_ICONS = ['🎯', '💪', '🥦', '💼', '📈', '🏠', '✈️', '🎓', '💰', '🧘', '❤️', '🌍', '⚖️', '🏆', '🌟', '🚀']
export const REWARD_ICONS = ['🍣', '🍕', '🍔', '🎬', '🍿', '💆', '🛍️', '🍦', '🍷', '🎮', '🌮', '☕', '🏖️', '🎳', '💐', '🎁']

export const REWARD_IDEAS = [
  { icon: '🍣', title: 'Sushi night', joint: true },
  { icon: '🎬', title: 'Cinema date', joint: true },
  { icon: '🍷', title: 'Dinner out', joint: true },
  { icon: '💆', title: '30 min massage', joint: false },
  { icon: '🍕', title: 'I pick dinner', joint: false },
  { icon: '🎮', title: 'Gaming afternoon', joint: false },
]
