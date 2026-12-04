import type { ImageSource } from 'expo-image';

export interface IconDefinition {
  source: ImageSource | number;
  /** Size of the drawn glyph when the icon box is 24pt. Defaults to the full box. */
  glyph?: { width: number; height: number };
  /** Multi-colour marks (brand logos) keep their own colours and ignore `color`. */
  multicolor?: boolean;
}

/**
 * Every icon the app uses, exported from Figma as SVG (assets/icons).
 *
 * The Figma "Icons" page is the "Huge Icons" set (huge-icon/<category>/<outline|solid|bulk>/<name>),
 * but it is not the npm Hugeicons library: names and shapes differ, and screens also use
 * icons from other sets (the login sheet's mail is Iconsax, the chevron is Feather). So we
 * export exactly what each screen uses. To add one: download the node as SVG from Figma
 * into assets/icons, register it here under the Figma layer name, and note the node.
 */
export const icons = {
  // Mobile v2 (App Design 2): Nav/Bottom Bar 1954:2722 and Nav/Group Bar 1958:3886.
  // Outline icons fill the 24pt box; solid glyphs are inset, so they carry their glyph size.
  /** Figma: "Huge-icon/smart house/outline/home". */
  'v2-home': { source: require('../../../assets/icons/v2-home.svg') },
  /** Figma: "Huge-icon/smart house/solid/home". */
  'v2-home-solid': { source: require('../../../assets/icons/v2-home-solid.svg'), glyph: { width: 18, height: 20 } },
  /** Figma: "Huge-icon/time and date/solid/calendar 01" (outline is `calendar`). */
  'v2-calendar-solid': { source: require('../../../assets/icons/v2-calendar-solid.svg'), glyph: { width: 18, height: 20.75 } },
  /** Figma: "Huge-icon/user/outline/users 01". */
  'v2-users': { source: require('../../../assets/icons/v2-users.svg') },
  /** Figma: "Huge-icon/user/solid/users 01". */
  'v2-users-solid': { source: require('../../../assets/icons/v2-users-solid.svg'), glyph: { width: 18, height: 18 } },
  /** Figma: "Huge-icon/menu/outline/menu-line-horizontal" (drawn at 28pt in the bar; no solid version). */
  'v2-menu': { source: require('../../../assets/icons/v2-menu.svg') },
  /** Figma: "Huge-icon/interface/outline/star". */
  'v2-star': { source: require('../../../assets/icons/v2-star.svg') },
  /** Figma: "Huge-icon/interface/solid/star". */
  'v2-star-solid': { source: require('../../../assets/icons/v2-star-solid.svg') },
  /** Figma: "Huge-icon/education/outline/idea". */
  'v2-idea': { source: require('../../../assets/icons/v2-idea.svg') },
  /** Figma: "Huge-icon/education/solid/idea". */
  'v2-idea-solid': { source: require('../../../assets/icons/v2-idea-solid.svg'), glyph: { width: 14, height: 20 } },
  /** Figma: "Huge-icon/communication/outline/chat". */
  'v2-chat': { source: require('../../../assets/icons/v2-chat.svg') },
  /** Figma: "Huge-icon/communication/solid/chat". */
  'v2-chat-solid': { source: require('../../../assets/icons/v2-chat-solid.svg'), glyph: { width: 20, height: 18 } },
  /** Figma: "huge-icon/health/outline/eye" in the password field (2009:3227), 20pt. */
  'v2-eye': { source: require('../../../assets/icons/v2-eye.svg') },
  /** v2 auth (App Design 2 2008:2992): Huge Icons, 1.5 stroke, full icon box. */
  'v2-apple': { source: require('../../../assets/icons/v2-apple.svg') },
  'v2-google': { source: require('../../../assets/icons/v2-google.svg') },
  'v2-facebook': { source: require('../../../assets/icons/v2-facebook.svg') },
  'v2-pin': { source: require('../../../assets/icons/v2-pin.svg') },
  'v2-notification': { source: require('../../../assets/icons/v2-notification.svg') },
  'v2-mail': { source: require('../../../assets/icons/v2-mail.svg') },
  'v2-eye-scanner': { source: require('../../../assets/icons/v2-eye-scanner.svg') },
  'v2-calendar': { source: require('../../../assets/icons/v2-calendar.svg') },
  // Home 1988:3862: header, search and the category row.
  /** Figma: "Huge-icon/navigation maps/outline/pin" (18pt header pin; glyph 14.6 x 15 in an 18pt box). */
  'v2-pin-outline': { source: require('../../../assets/icons/v2-pin-outline.svg'), glyph: { width: 19.47, height: 20 } },
  /** Figma: "Huge-icon/communication/outline/chat" (Button/Chat). */
  'v2-chat-bubble': { source: require('../../../assets/icons/v2-chat-bubble.svg') },
  /** Figma: "huge-icon/health/outline/heart" (Button/Saved). */
  'v2-heart': { source: require('../../../assets/icons/v2-heart.svg') },
  /** Figma: "Huge-icon/interface/outline/share" (Business details 1990:4023). */
  'v2-share': { source: require('../../../assets/icons/v2-share.svg') },
  /** Figma: "huge-icon/education/outline/pencil" (List options, Rename list 2000:4307). */
  'v2-pencil': { source: require('../../../assets/icons/v2-pencil.svg') },
  /** Figma: "Huge-icon/interface/outline/trash" (Delete list 2000:4314 / 4549). */
  'v2-trash': { source: require('../../../assets/icons/v2-trash.svg') },
  /** Figma: "Huge-icon/interface/outline/more-vertical" (List detail 1999:3281). */
  'v2-more-vertical': { source: require('../../../assets/icons/v2-more-vertical.svg') },
  /** Group types (Create group 1 1976:4272): Trip crew, Wedding, Fitness, Study. */
  'v2-backpack': { source: require('../../../assets/icons/v2-backpack.svg') },
  'v2-diamond': { source: require('../../../assets/icons/v2-diamond.svg') },
  'v2-activity': { source: require('../../../assets/icons/v2-activity.svg') },
  'v2-teacher': { source: require('../../../assets/icons/v2-teacher.svg') },
  /** Figma: "Icon/Solid/Search". */
  'v2-search': { source: require('../../../assets/icons/v2-search.svg') },
  /** Figma: "Icon/Solid/Filter". */
  'v2-filter': { source: require('../../../assets/icons/v2-filter.svg') },
  // Search and filters 2003:2918. Rotated 45 degrees, the plus is the close cross
  // (Button/close 2003:3323 at 22pt, the search field's clear key 2003:2955 at 14pt).
  /** Figma: "Huge-icon/ecommerce/outline/cart" (22pt, Bookings header 1996:3393). */
  'v2-cart': { source: require('../../../assets/icons/v2-cart.svg') },
  /** Figma: "Huge-icon/device/outline/lock" (Menu 2013:2718). */
  'v2-lock': { source: require('../../../assets/icons/v2-lock.svg') },
  /** Figma: "Huge-icon/menu/outline/apps" (Menu Offers tile 2013:2678). */
  'v2-apps': { source: require('../../../assets/icons/v2-apps.svg') },
  /** Figma: "Huge-icon/communication/outline/send" (22pt, Chat composer 1996:3699). */
  'v2-send': { source: require('../../../assets/icons/v2-send.svg') },
  /** Figma: "Huge-icon/navigation maps/outline/pin", the pin on a stand (Booking details address 1996:3453; glyph 17.5 x 18 in a 22pt box). */
  'v2-landmark': { source: require('../../../assets/icons/v2-landmark.svg'), glyph: { width: 19.11, height: 19.64 } },
  /** Figma: "Huge-icon/interface/outline/plus" (22pt). */
  'v2-plus':{ source: require('../../../assets/icons/v2-plus-22.svg') },
  /** Figma: "Huge-icon/interface/outline/plus" (14pt, keeps its 1.5 stroke). */
  'v2-plus-sm': { source: require('../../../assets/icons/v2-plus-14.svg') },
  /** Figma: "Huge-icon/interface/outline/diamond" (Category/Beauty). */
  'v2-cat-beauty': { source: require('../../../assets/icons/v2-cat-beauty.svg') },
  /** Figma: "huge-icon/education/outline/teacher" (Category/Tutoring). */
  'v2-cat-tutoring': { source: require('../../../assets/icons/v2-cat-tutoring.svg') },
  /** Figma: "huge-icon/health/outline/activity" (Category/Fitness). */
  'v2-cat-fitness': { source: require('../../../assets/icons/v2-cat-fitness.svg') },
  /** Figma: "Huge-icon/smart house/outline/home" (Category/Repairs). */
  'v2-cat-repairs': { source: require('../../../assets/icons/v2-cat-repairs.svg') },
  /** Figma: "huge-icon/education/outline/backpack" (Category/Trips). */
  'v2-cat-trips': { source: require('../../../assets/icons/v2-cat-trips.svg') },
  /** Figma: "Huge-icon/menu/outline/apps" (Category/More). */
  'v2-cat-more': { source: require('../../../assets/icons/v2-cat-more.svg') },
  /** Figma: "Apple" on the login sheet (1825:2884). */
  apple: { source: require('../../../assets/icons/apple.svg') },
  /** Figma: "Huge-icon/time and date/outline/calendar 01" on Finish signing up (12:1059). */
  calendar: { source: require('../../../assets/icons/calendar.svg') },
  /** Figma: "chevron-down" in the phone field (1825:2869). */
  'chevron-down': { source: require('../../../assets/icons/chevron-down.svg') },
  /** Figma: "chevron-left" back button (7:396). */
  'chevron-left': { source: require('../../../assets/icons/chevron-left.svg') },
  /** Figma: "Huge-icon/interface/outline/eye" (12:1045): password visible. */
  eye: { source: require('../../../assets/icons/eye.svg') },
  /** Figma: "Huge-icon/interface/outline/eye-disable" on Enter Password (12:1043): password hidden. */
  'eye-disable': { source: require('../../../assets/icons/eye-disable.svg') },
  /** Figma: Facebook logo component (7:335) on Sign in with email. */
  facebook: { source: require('../../../assets/icons/facebook.svg'), multicolor: true },
  /** Figma: Google logo component (7:308). 39.2 x 40 mark drawn 24pt tall. */
  google: {
    source: require('../../../assets/icons/google.svg'),
    glyph: { width: 23.52, height: 24 },
    multicolor: true,
  },
  /** Figma: "house-door" in the Button component (6:1740). */
  'house-door': { source: require('../../../assets/icons/house-door.svg') },
  /** Figma: "Icon/Fill/Mail" on the login sheet (1825:2881). */
  mail: { source: require('../../../assets/icons/mail.svg') },
  /** Figma: "Icon/Solid/Padlock" on Enter verification code (7:1080). 48pt, P Shade 2 stroke. */
  padlock: { source: require('../../../assets/icons/padlock.svg'), multicolor: true },
  /** Figma: "mobile" on the email login sheet. 14 x 20 glyph in a 24pt box. */
  mobile: { source: require('../../../assets/icons/mobile.svg'), glyph: { width: 14, height: 20 } },
  /** Figma: Button loading state ("Frame 15", 6:1702). */
  spinner: { source: require('../../../assets/icons/spinner.svg') },

  // Home (Figma 13:1487, 17:1027)
  /** "arrow-right" on section headers (15:1049). The glyph points up; draw it rotated 90°. */
  'arrow-up': { source: require('../../../assets/icons/arrow-right.svg'), glyph: { width: 9.5, height: 13.5 } }, // 11.08 x 15.75 in Figma's 28pt box
  /** "Huge-icon/interface/outline/search 03" in the search bar (52:9618). */
  search: { source: require('../../../assets/icons/search.svg') },
  /** "Icon/Solid/Filter" in the search bar (52:9619). */
  filter: { source: require('../../../assets/icons/filter.svg') },
  /** "huge-icon/health/outline/heart" next to the search bar (52:9621). */
  heart: { source: require('../../../assets/icons/heart.svg') },
  /** "vuesax/linear/heart" on card photos: white outline over a 50% black fill (13:1551). */
  'heart-on-photo': { source: require('../../../assets/icons/heart-on-photo.svg'), multicolor: true },
  /** Rating star on cards (13:1540), 14pt, its own amber. */
  star: { source: require('../../../assets/icons/star.svg'), multicolor: true },
  /** "location.fill" next to the distance on card photos (13:1544), 20pt white. */
  'location-fill': { source: require('../../../assets/icons/location-fill.svg') },
  /** "person.crop.circle.badge.questionmark" on the Adventure Quiz card (13:1499), 40pt. */
  'quiz-badge': { source: require('../../../assets/icons/quiz-badge.svg') },
  /** "Huge-icon/navigation maps/outline/location-add" on the Recommend button (18:1062), 16pt. */
  'location-add': { source: require('../../../assets/icons/location-add.svg') },
  /** More to explore chips (17:1261 ...). Figma draws four; the rest come from the Icons page. */
  'category-adventure': { source: require('../../../assets/icons/category-adventure.svg'), glyph: { width: 24, height: 21 } },
  'category-tours': { source: require('../../../assets/icons/category-tours.svg'), multicolor: true },
  'category-food': { source: require('../../../assets/icons/category-food.svg') },
  'category-wellness': { source: require('../../../assets/icons/category-wellness.svg') },
  'category-arts': { source: require('../../../assets/icons/category-arts.svg') },
  'category-day-trips': { source: require('../../../assets/icons/category-day-trips.svg') },
  'category-water': { source: require('../../../assets/icons/category-water.svg') },

  // Search Filter (Figma 22:1336)
  /** "Huge-icon/interface/solid/remove": the close cross on Filters / Search Results (22:1366); 11.65pt glyph in 28pt. */
  close: { source: require('../../../assets/icons/close.svg'), glyph: { width: 10, height: 10 } },
  /** "x" closing bottom sheets (22:1611), 28pt. */
  x: { source: require('../../../assets/icons/x.svg') },
  /** "Icon/Solid/Search" in sheet search fields (22:1598). */
  'search-solid': { source: require('../../../assets/icons/search-solid.svg') },
  /** Unselected radio in pickers (22:1612), 20pt. */
  radio: { source: require('../../../assets/icons/radio.svg') },
  /** Filters "Pick Category" chips (22:1372 ...). */
  'category-art': { source: require('../../../assets/icons/category-art.svg'), glyph: { width: 19.2, height: 19.2 } },
  'category-beauty': { source: require('../../../assets/icons/category-beauty.svg') },
  'category-entertainment': { source: require('../../../assets/icons/category-entertainment.svg') },
  'category-tours-solid': { source: require('../../../assets/icons/category-tours-solid.svg'), glyph: { width: 22, height: 22 } },

  // Tab bar (outline, tinted: lime when active)
  /** Figma "home" (13:1583), as an outline. */
  'tab-home': { source: require('../../../assets/icons/tab-home.svg') },
  /** Figma "moment" (13:1588): the Moment mark, for Bookings. */
  'tab-bookings': { source: require('../../../assets/icons/tab-bookings.svg'), glyph: { width: 20.21, height: 17.82 } },
  /** Figma "users" (13:1595). */
  'tab-groups': { source: require('../../../assets/icons/tab-groups.svg') },
  /** Figma Explore compass (13:1603), 30pt in the raised circle. */
  'tab-explore': { source: require('../../../assets/icons/tab-explore.svg') },
  /** "Huge-icon/user/outline/user" (4:14358): Profile for guests. */
  'tab-profile': { source: require('../../../assets/icons/tab-profile.svg') },

  // Bucket List (Figma 22:2329 ... 25:1723)
  /** "heart" on the save sheet (23:1230), 28pt. */
  'heart-outline': { source: require('../../../assets/icons/heart-outline-28.svg') },
  /** "users" on "Add to Groups" (23:1236), 28pt. */
  users: { source: require('../../../assets/icons/users.svg') },
  /** "plus" on "Create a new bucketlist" (24:1429), 28pt. */
  plus: { source: require('../../../assets/icons/plus.svg') },
  /** "share" next to a list's title (24:2161): 21pt glyph in a 28pt box. */
  share: { source: require('../../../assets/icons/share.svg'), glyph: { width: 18, height: 18 } },
  /** "•••" next to a list's title (24:2167): 24 x 6 in a 28pt box. */
  more: { source: require('../../../assets/icons/more.svg'), glyph: { width: 20.6, height: 5.1 } },
  /** "share-2" on "Share a link" (24:2458), 28pt. */
  'share-link': { source: require('../../../assets/icons/share-2.svg') },
  /** Two users and a plus on "Invite others" (24:2459), 28pt. */
  'user-add': { source: require('../../../assets/icons/user-add.svg') },
  /** "file-edit" (25:1508) and "trash-2" (25:1507) on the list menu, 28pt. */
  'file-edit': { source: require('../../../assets/icons/file-edit.svg') },
  trash: { source: require('../../../assets/icons/trash.svg') },
  /** Tick on lists that already hold the listing. Not in Figma: drawn to match the 2pt stroke icons. */
  check: { source: require('../../../assets/icons/check.svg') },

  // Business page (Figma 25:2265 ... 47:7419)
  /** Verified badge next to a business name (P Shade 2), drawn at 14.6pt. */
  verified: { source: require('../../../assets/icons/verified.svg'), multicolor: true },
  /** "location.fill" pin before the address, 18pt. */
  'location-pin': { source: require('../../../assets/icons/location-pin.svg') },
  /** "navigation.fill" arrow before the distance, 18pt. */
  navigation: { source: require('../../../assets/icons/navigation.svg') },
  /** Play badge over the business logo (25:2265), 28pt. */
  'play-circle': { source: require('../../../assets/icons/play-circle.svg') },
  /** Panel handle: an up chevron (15 x 5) in S Tint 3; rotated to point down when expanded. */
  'handle-chevron': { source: require('../../../assets/icons/handle-chevron.svg'), glyph: { width: 15, height: 5.1 } },
  /** Red "remove service" button (47:1828), 40pt. */
  'remove-circle': { source: require('../../../assets/icons/remove-circle.svg'), multicolor: true },
  /** Red outline trash in the cart bar (47:1828). */
  'trash-red': { source: require('../../../assets/icons/trash-red.svg'), multicolor: true },
  /** "file-signature" on membership services and "Write a review" (47:3101, 47:2080). */
  'file-signature': { source: require('../../../assets/icons/file-signature.svg') },
  /** Upload cloud in the review media dropzone (47:7344), 32pt. */
  'upload-cloud': { source: require('../../../assets/icons/upload-cloud.svg'), multicolor: true },
  /** Big rating stars on "Write a review" (47:7344): amber and grey. */
  'star-rate': { source: require('../../../assets/icons/star-rate.svg'), multicolor: true },
  'star-rate-empty': { source: require('../../../assets/icons/star-rate-empty.svg'), multicolor: true },
  /** Share sheet (47:2457): brand marks keep their colours; utility icons sit on grey circles. */
  'share-facebook': { source: require('../../../assets/icons/share-facebook.svg'), multicolor: true },
  'share-twitter': { source: require('../../../assets/icons/share-twitter.svg'), multicolor: true },
  'share-messenger': { source: require('../../../assets/icons/share-messenger.svg'), multicolor: true },
  'share-whatsapp': { source: require('../../../assets/icons/share-whatsapp.svg'), multicolor: true },
  'share-sms': { source: require('../../../assets/icons/share-sms.svg') },
  'share-email': { source: require('../../../assets/icons/share-email.svg') },
  'share-link-copy': { source: require('../../../assets/icons/share-link-copy.svg'), glyph: { width: 17.6, height: 17.6 } },
  'share-more': { source: require('../../../assets/icons/share-more.svg') },

  // Booking Flow (Figma 47:3637 ... 48:7876)
  /** Clock before a session's time (47:4198), 14pt. */
  clock: { source: require('../../../assets/icons/clock.svg') },
  /** Guest stepper minus / plus (47:4596), 28pt in a 32pt grey circle. */
  minus: { source: require('../../../assets/icons/minus.svg') },
  'plus-thin': { source: require('../../../assets/icons/plus-thin.svg') },
  /** Payment Method row (47:5143). */
  creditcard: { source: require('../../../assets/icons/creditcard.svg') },
  /** Small chevron (18pt) at the end of rows; points down, rotate for right. */
  'chevron-small': { source: require('../../../assets/icons/chevron-small.svg') },
  /** Promo code row (47:5143). */
  ticket: { source: require('../../../assets/icons/ticket.svg') },
  /** Promo applied / invalid (48:7600, 48:7743): keep their green and red. */
  'check-circle': { source: require('../../../assets/icons/check-circle.svg'), multicolor: true },
  'x-circle': { source: require('../../../assets/icons/x-circle.svg'), multicolor: true },
  /** Moment mark on "Contact Moment Support" (47:5143): 19 x 17 in a 28pt box. */
  'moment-mark': { source: require('../../../assets/icons/moment-mark.svg'), glyph: { width: 16.5, height: 14.5 } },
  /** White check in the success sheet (47:5045), 56pt. */
  'check-large': { source: require('../../../assets/icons/check-large.svg') },
  /** Open-in-new arrow on session cards (47:4198): 21pt glyph in a 28pt box. */
  'open-external': { source: require('../../../assets/icons/open-external.svg'), glyph: { width: 18, height: 18 } },

  // Booking Status (Figma 52:8373 ... 52:9442)
  /** Header cart and ••• on Bookings (52:8565), 28pt. */
  cart: { source: require('../../../assets/icons/cart.svg') },
  'more-dots': { source: require('../../../assets/icons/more-dots.svg'), glyph: { width: 24, height: 6 } },
  /** Filter on All Bookings (52:9094). */
  sliders: { source: require('../../../assets/icons/sliders.svg') },
  'chevron-right': { source: require('../../../assets/icons/chevron-right.svg') },
  /** Reservation info rows (47:6385). */
  'calendar-days': { source: require('../../../assets/icons/calendar-days.svg') },
  'clock-outline': { source: require('../../../assets/icons/clock-outline.svg') },
  'map-pin': { source: require('../../../assets/icons/map-pin.svg') },
  'credit-card': { source: require('../../../assets/icons/credit-card.svg') },
  /** Status icons after the reservation title: keep their greens. */
  'status-pending': { source: require('../../../assets/icons/status-pending.svg'), multicolor: true },
  'status-confirmed': { source: require('../../../assets/icons/status-confirmed.svg'), multicolor: true },
  'status-completed': { source: require('../../../assets/icons/status-completed.svg'), multicolor: true },
  /** Chat button on the reservation (52:9299), 30pt. */
  message: { source: require('../../../assets/icons/message.svg') },
  /** Close on the reservation photo and chat header (1.5 stroke). */
  'close-thin': { source: require('../../../assets/icons/close-thin.svg') },
  /** Chat (47:5940, 52:9442). */
  call: { source: require('../../../assets/icons/call.svg') },
  'add-file': { source: require('../../../assets/icons/add-file.svg') },
  mic: { source: require('../../../assets/icons/mic.svg') },
  /** Paper plane inside the black send button: 12pt glyph. */
  send: { source: require('../../../assets/icons/send.svg'), glyph: { width: 14, height: 14 } },

  // Explore, Experience details, Host Profile (48:2341 ... 48:4223)
  /** Filled map pin: meeting area and first itinerary step (48:6527). */
  'pin-fill': { source: require('../../../assets/icons/pin-fill.svg') },
  /** Report host (48:4175), 28pt. */
  flag: { source: require('../../../assets/icons/flag.svg') },
  /** Host Profile "Language" row. */
  languages: { source: require('../../../assets/icons/languages.svg') },
  /** Explore: locate button (crosshair), mode switch arrows (white), panel chevron (26 x 5.5 in a 28 box). */
  locate: { source: require('../../../assets/icons/locate.svg') },
  'arrow-up-down': { source: require('../../../assets/icons/arrow-up-down.svg') },
  'handle-up': { source: require('../../../assets/icons/handle-up.svg'), glyph: { width: 28, height: 7.6 } },

  // Groups (48:3071 ... 48:5243)
  /** Group menu: Group Settings (48:4832), 28pt. */
  settings: { source: require('../../../assets/icons/settings.svg') },
  /** Groups list: link sharing is on (48:3142), keeps its green. */
  'eye-privacy': { source: require('../../../assets/icons/eye-privacy.svg'), multicolor: true },
  /** New Group cover picker: grey circle with a camera (48:4074), 41pt. */
  'camera-button': { source: require('../../../assets/icons/camera-button.svg'), multicolor: true },

  // Profile (48:3255 ... 48:6483)
  /** Profile header: Notifications (48:3423), 28pt. */
  bell: { source: require('../../../assets/icons/bell.svg') },
  /** Profile rows (48:3255): Membership, Wallet, Offers, Privacy & sharing. */
  award: { source: require('../../../assets/icons/award.svg') },
  wallet: { source: require('../../../assets/icons/wallet.svg') },
  percent: { source: require('../../../assets/icons/percent.svg') },
  'file-key': { source: require('../../../assets/icons/file-key.svg') },
  /** Profile rows (48:3255): Get started, Receive help, feedback, Follow us, Rate us, legal. */
  rocket: { source: require('../../../assets/icons/rocket.svg') },
  'help-circle': { source: require('../../../assets/icons/help-circle.svg') },
  'message-square': { source: require('../../../assets/icons/message-square.svg') },
  smile: { source: require('../../../assets/icons/smile.svg') },
  'star-outline': { source: require('../../../assets/icons/star-outline.svg') },
  'file-text': { source: require('../../../assets/icons/file-text.svg') },
  'heart-handshake': { source: require('../../../assets/icons/heart-handshake.svg') },
  /** Red "!" after the name while identity isn't verified (48:3423), 14.6pt. */
  'alert-badge': { source: require('../../../assets/icons/alert-badge.svg'), multicolor: true },
  /** Show profile: empty photo (48:3951), 134pt incl. the white ring. */
  'avatar-placeholder': { source: require('../../../assets/icons/avatar-placeholder.svg'), multicolor: true },
  /** Show profile: black camera badge on the photo (48:3951), 30pt. */
  'camera-badge': { source: require('../../../assets/icons/camera-badge.svg'), multicolor: true },
  /** Identity Verification row: red shield (48:3951), 40pt. */
  'shield-alert': { source: require('../../../assets/icons/shield-alert.svg'), multicolor: true },
  /** Verified mark after the name (48:6140), 15 x 18. */
  'verified-shield': { source: require('../../../assets/icons/verified-shield.svg'), glyph: { width: 20, height: 24 }, multicolor: true },
  /** Nature Lover badge glyph (48:3951 44pt, 48:3686 100pt). */
  'badge-nature': { source: require('../../../assets/icons/badge-nature.svg') },
  /** Wallet: Deposit (48:5297), stroke 1.5. */
  add: { source: require('../../../assets/icons/add.svg') },
  /** Wallet: Transaction History arrow (48:5297), 28pt. */
  'arrow-forward': { source: require('../../../assets/icons/arrow-forward.svg') },
  /** Choose Location: Use current location (48:4398), 28pt. */
  'mappin-ellipse': { source: require('../../../assets/icons/mappin-ellipse.svg') },
  /** Follow us sheet (48:5772). */
  'social-instagram': { source: require('../../../assets/icons/social-instagram.svg') },
  'social-facebook': { source: require('../../../assets/icons/social-facebook.svg') },
  'social-tiktok': { source: require('../../../assets/icons/social-tiktok.svg'), glyph: { width: 20.9, height: 24 } },
  'social-linkedin': { source: require('../../../assets/icons/social-linkedin.svg'), glyph: { width: 22, height: 22 }, multicolor: true },
  'social-x': { source: require('../../../assets/icons/social-x.svg') },
} satisfies Record<string, IconDefinition>;

export type IconName = keyof typeof icons;
