const en = {
  // Navbar
  nav: {
    home: 'Home',
    menu: 'Menu',
    about: 'About',
    contact: 'Contact',
    locations: 'Locations',
    profile: 'Profile',
    cart: 'Cart',
  },

  // Landing page
  hero: {
    title: 'Breakfast, Baked Fresh',
    titleHighlight: 'Rolls & More',
    subtitle:
      'Try a cinnamon roll like the ones from home: dough hand-worked with fresh, organic ingredients, delicious cinnamon, and every little roll shaped with care. We bake them daily so they always come out tender and full of flavor. Perfect for breakfast, an after-meal treat, or to share with friends.',
    orderNow: 'Order Now',
    viewMenu: 'View Menu',
    viewLocations: 'View Locations',
    madeDaily: 'Breakfast & rolls, made fresh daily',
  },
  features: {
    quickPickup: 'Warm Pickup',
    quickPickupDesc: 'Order ahead and skip the wait. Your rolls, warm and ready for you.',
    multipleLocations: 'Neighborhood Bakeries',
    multipleLocationsDesc: 'Three cozy locations — find the one closest to your next craving.',
    securePayments: 'Easy Checkout',
    securePaymentsDesc: 'Pay safely online with Stripe. No accounts, no fuss, just rolls.',
  },
  favorites: {
    title: 'Most-Loved on the Menu',
    subtitle: 'From morning plates to afternoon rolls — the ones people come back for.',
    viewFullMenu: 'View the Full Menu',
  },
  about: {
    title: 'A small kitchen with a big heart',
    body: 'Our cinnamon rolls are handcrafted daily with fresh, organic ingredients. The dough is kneaded and every roll is shaped by hand to guarantee unmatched texture, aroma, and homemade flavor. Baked daily to bring you maximum freshness and quality.',
    pillOne: 'Real butter & fresh cream',
    pillTwo: 'Breakfast served from 7 AM',
    pillThree: 'Small-batch recipes',
  },
  testimonials: {
    title: 'What our neighbors are saying',
    subtitle: 'Real words from real sweet tooths.',
    items: [
      {
        name: 'Sofía M.',
        quote: 'The softest cinnamon rolls I have ever had. I drive across town just for these.',
      },
      {
        name: 'Daniel R.',
        quote: 'Warm, gooey, and the glaze is not too sweet. Our Sunday tradition.',
      },
      {
        name: 'Priya K.',
        quote: 'The salted caramel roll ruined every other bakery for me. Ten out of ten.',
      },
    ],
  },
  cta: {
    title: 'Come for breakfast. Stay for the rolls.',
    subtitle: 'Pick your pickup time, and we will have it warm and waiting.',
    startOrder: 'Start Your Order',
  },
  footer: {
    tagline: 'Freshly baked, hand-rolled, made with love.',
    quickLinks: 'Quick Links',
    contact: 'Contact',
    hours: 'Hours',
    hoursValue: 'Mon – Fri · 7 AM – 11 AM\n Everyday · 3 PM – 9 PM',
    rights: 'All rights reserved.',
    legal: 'Legal',
    privacy: 'Privacy Policy',
    accessibility: 'Accessibility',
    terms: 'Terms of Use',
  },

  // Locations page
  locationsPage: {
    title: 'Our Locations',
    subtitle: 'Pick a location to start your order.',
    noLocations: 'No locations yet',
    checkBack: 'Check back soon!',
    orderHere: 'Order Here',
  },

  // Order / Menu page
  menu: {
    title: 'Menu',
    subtitle: 'Pick your favorites',
    chooseLocation: 'Choose a Location',
    chooseLocationDesc: "Select where you'd like to pick up your order.",
    noItems: 'No items available',
    noItemsDesc: 'This category is empty right now.',
    add: 'Add',
    addToCart: 'Add to Cart',
    required: 'Required',
    change: 'change',
    changeLocation: 'Change Location?',
    changeLocationWarn: 'Changing location will clear your current cart. Do you want to continue?',
    keepCurrent: 'Keep Current',
    changeConfirm: 'Change & Clear Cart',
  },

  // Pickup time picker (order, cart and checkout pages)
  pickup: {
    label: 'Pickup',
    dialogTitle: 'When would you like to pick up?',
    summaryAt: '{day} at {time}',
    notChosen: '{label}: no time chosen yet',
    chooseToSeeMenu: 'Choose a pickup time to see the menu',
    choose: 'Choose a time',
    change: 'Change',
    chooseAria: 'Choose a pickup time',
    changeAria: 'Change pickup time',
    day: 'Day',
    today: 'Today',
    tomorrow: 'Tomorrow',
    loadingTimes: 'Loading pickup times\u2026',
    noTimesDay: 'No pickup times available on this day.',
    noTimesPeriod: 'No times left in this period.',
    noTimesWeek: 'No pickup times in the next 7 days at this location.',
    noTimesWeekHint: 'Check the opening hours or try another location.',
    viewLocations: 'View locations',
    loadError: "We couldn't load pickup times.",
    loadErrorHint: 'Check your connection and try again.',
    tryAgain: 'Try again',
    prepTime: 'Needs {n} min to prepare.',
    timeSet: 'Pickup time set to {day} at {time}.',
    // Order page states
    needTimeTitle: 'Choose a pickup time',
    needTimeDesc: 'The menu depends on when you pick up \u2014 breakfast in the morning, lunch later in the day.',
    closedTitle: 'That pickup time is no longer available',
    closedDesc: 'Choose another time to see what we are serving then.',
    chooseAnother: 'Choose another time',
    menuErrorTitle: "We couldn't load the menu",
    loadingMenu: 'Loading menu\u2026',
    conflictTitle: 'Some items in your cart are not available at this pickup time.',
    conflictHint: 'They are still in your cart. Remove them, or choose a time when they are served.',
    reviewCart: 'Review cart',
    changeTime: 'Change pickup time',
  },

  // Cart page
  cart: {
    title: 'Your Cart',
    items: 'items',
    empty: 'Your cart is empty',
    emptyDesc: 'Add some warm cinnamon rolls to get started.',
    browseMenu: 'Browse Menu',
    total: 'Total',
    checkout: 'Proceed to Checkout',
  },

  // Checkout page
  checkout: {
    title: 'Checkout',
    yourInfo: 'Your Information',
    name: 'Name',
    namePlaceholder: 'Your name',
    phone: 'Phone',
    phonePlaceholder: '(555) 123-4567',
    orderDetails: 'Order Details',
    specialInstructions: 'Special Instructions',
    specialPlaceholder: 'Allergies, special requests...',
    optional: '(optional)',
    orderSummary: 'Order Summary',
    total: 'Total',
    placeOrder: 'Place Order',
    processing: 'Processing...',
  },

  // Order confirmation
  confirmation: {
    title: 'Order Placed!',
    subtitle: 'Your order #{id} has been received.',
    status: 'Status',
    location: 'Location',
    total: 'Total',
    readyNotice: "We'll notify you when your order is ready for pickup.",
    orderMore: 'Order More',
  },

  // Profile
  profile: {
    title: 'Profile',
    signIn: 'Sign in to your account',
    signInDesc: 'Sign in with Google to save your orders, track order status, and speed up checkout.',
    signInButton: 'Sign in with Google',
    activeOrders: 'Active Orders',
    recentOrders: 'Past Orders',
    noOrders: 'No orders yet',
    noOrdersDesc: 'Your order history will appear here after you sign in.',
  },

  // Order tracking
  tracking: {
    title: 'Track Your Order',
    subtitle: 'Enter your order number to see its status.',
    orderNumber: 'Order Number',
    trackButton: 'Track Order',
    order: 'Order',
    received: 'Order Received',
    preparing: 'Being Prepared',
    ready: 'Ready for Pickup!',
    completed: 'Order Completed',
    pickupAt: 'Pickup Location',
    items: 'Order Items',
    total: 'Total',
    customer: 'Customer',
    date: 'Date',
    orderMore: 'Order More',
    notFound: 'Order not found',
    notFoundDesc: 'Check your order number and try again.',
    tryAgain: 'Try Again',
    trackOrder: 'Track Order',
    recentOrders: 'Your Recent Orders',
    lookupHint: 'Have a tracking code? Enter it below.',
  },

  // Screen-reader-only text and status announcements
  a11y: {
    skipToContent: 'Skip to main content',
    mainNav: 'Main',
    footerNav: 'Footer',
    opensInNewTab: '(opens in a new tab)',
    cartCount: '{n} items in cart',
    cartCountOne: '1 item in cart',
    addedToCart: '{name} added to cart. {n} items in cart.',
    addedToCartOne: '{name} added to cart. 1 item in cart.',
    removedFromCart: '{name} removed from cart.',
    quantityChanged: '{name}: quantity {n}.',
    decreaseQuantity: 'Decrease quantity of {name}',
    increaseQuantity: 'Increase quantity of {name}',
    removeItem: 'Remove {name} from cart',
    addItem: 'Add {name}',
    categories: 'Menu categories',
  },

  // Language
  lang: {
    switchTo: 'Espa\u00f1ol',
    flag: '🇺🇸',
  },
};

export default en;
