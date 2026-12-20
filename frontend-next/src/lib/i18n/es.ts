const es = {
  // Navbar
  nav: {
    home: 'Inicio',
    menu: 'Men\u00fa',
    about: 'Nosotros',
    contact: 'Contacto',
    locations: 'Ubicaciones',
    profile: 'Perfil',
    cart: 'Carrito',
  },

  // Landing page
  hero: {
    title: 'Desayuno Reci\u00e9n Hecho',
    titleHighlight: 'y Rollos Todo el D\u00eda',
    subtitle:
      'Prueba un cinnamon roll como los de casa: masa trabajada a mano con ingredientes frescos y org\u00e1nicos, canela deliciosa y cada rollito enrollado con cari\u00f1o. Los horneamos a diario para que siempre est\u00e9n tiernos y llenos de sabor. Perfectos para tu desayuno, sobremesa o para compartir con amigos.',
    orderNow: 'Ordenar Ahora',
    viewMenu: 'Ver Men\u00fa',
    viewLocations: 'Ver Ubicaciones',
    madeDaily: 'Desayuno y rollos, hechos cada d\u00eda',
  },
  features: {
    quickPickup: 'Recogida Tibia',
    quickPickupDesc: 'Ordena con anticipaci\u00f3n y evita la espera. Tus rollos, tibios y listos.',
    multipleLocations: 'Panader\u00edas de Barrio',
    multipleLocationsDesc: 'Tres ubicaciones acogedoras \u2014 elige la m\u00e1s cercana a tu pr\u00f3ximo antojo.',
    securePayments: 'Pago F\u00e1cil',
    securePaymentsDesc: 'Paga seguro en l\u00ednea con Stripe. Sin cuentas, sin complicaciones, solo rollos.',
  },
  favorites: {
    title: 'Nuestros Rollos M\u00e1s Queridos',
    subtitle: 'Los favoritos de nuestros clientes \u2014 tibios, suaves y siempre frescos.',
    viewFullMenu: 'Ver el Men\u00fa Completo',
  },
  about: {
    title: 'Una peque\u00f1a panader\u00eda con gran coraz\u00f3n',
    body: 'Nuestros cinnamon rolls son elaborados a mano diariamente con ingredientes frescos y org\u00e1nicos. La masa se amasa y cada rollo se enrolla a mano para garantizar textura, aroma y un sabor casero inigualable. Horneados diariamente para ofrecerte la m\u00e1xima frescura y calidad.',
    pillOne: 'Mantequilla real y crema fresca',
    pillTwo: 'Hecho a mano cada ma\u00f1ana',
    pillThree: 'Recetas en lotes peque\u00f1os',
  },
  testimonials: {
    title: 'Lo que dicen nuestros vecinos',
    subtitle: 'Palabras reales de clientes con dulce paladar.',
    items: [
      {
        name: 'Sof\u00eda M.',
        quote: 'Los rollos de canela m\u00e1s suaves que he probado. Manejo al otro lado de la ciudad solo por ellos.',
      },
      {
        name: 'Daniel R.',
        quote: 'Tibios, suaves y el glaseado no es demasiado dulce. Nuestra tradici\u00f3n dominical.',
      },
      {
        name: 'Priya K.',
        quote: 'El rollo de caramelo salado arruin\u00f3 todas las dem\u00e1s panader\u00edas para m\u00ed. Diez de diez.',
      },
    ],
  },
  cta: {
    title: 'Ven por los rollos. Qu\u00e9date por el aroma.',
    subtitle: 'Ordena en l\u00ednea para recogida tibia, o visita una de nuestras panader\u00edas hoy.',
    startOrder: 'Comenzar tu Orden',
  },
  footer: {
    tagline: 'Reci\u00e9n horneado, hecho a mano, con amor.',
    quickLinks: 'Enlaces R\u00e1pidos',
    contact: 'Contacto',
    hours: 'Horario',
    hoursValue: 'Lun \u2013 Dom \u00b7 7 AM \u2013 7 PM',
    rights: 'Todos los derechos reservados.',
    legal: 'Legal',
    privacy: 'Pol\u00edtica de Privacidad',
    accessibility: 'Accesibilidad',
    terms: 'T\u00e9rminos de Uso',
  },

  // Locations page
  locationsPage: {
    title: 'Nuestras Ubicaciones',
    subtitle: 'Elige una ubicaci\u00f3n para comenzar tu orden.',
    noLocations: 'A\u00fan no hay ubicaciones',
    checkBack: '\u00a1Vuelve pronto!',
    orderHere: 'Ordenar Aqu\u00ed',
  },

  // Order / Menu page
  menu: {
    title: 'Men\u00fa',
    subtitle: 'Elige tus favoritos',
    chooseLocation: 'Elige una Ubicaci\u00f3n',
    chooseLocationDesc: 'Selecciona d\u00f3nde quieres recoger tu orden.',
    noItems: 'No hay productos disponibles',
    noItemsDesc: 'Esta categor\u00eda est\u00e1 vac\u00eda por ahora.',
    add: 'Agregar',
    addToCart: 'Agregar al Carrito',
    required: 'Requerido',
    change: 'cambiar',
    changeLocation: '\u00bfCambiar Ubicaci\u00f3n?',
    changeLocationWarn: 'Cambiar de ubicaci\u00f3n vaciar\u00e1 tu carrito actual. \u00bfDeseas continuar?',
    keepCurrent: 'Mantener Actual',
    changeConfirm: 'Cambiar y Vaciar',
  },

  // Selector de hora de recogida (orden, carrito y pago)
  pickup: {
    label: 'Recogida',
    dialogTitle: '\u00bfCu\u00e1ndo quieres recoger tu orden?',
    summaryAt: '{day} a las {time}',
    notChosen: '{label}: a\u00fan no eliges una hora',
    chooseToSeeMenu: 'Elige una hora de recogida para ver el men\u00fa',
    choose: 'Elegir hora',
    change: 'Cambiar',
    chooseAria: 'Elegir hora de recogida',
    changeAria: 'Cambiar hora de recogida',
    day: 'D\u00eda',
    today: 'Hoy',
    tomorrow: 'Ma\u00f1ana',
    loadingTimes: 'Cargando horarios de recogida\u2026',
    noTimesDay: 'No hay horarios de recogida este d\u00eda.',
    noTimesPeriod: 'Ya no quedan horarios en este periodo.',
    noTimesWeek: 'No hay horarios de recogida en los pr\u00f3ximos 7 d\u00edas en esta ubicaci\u00f3n.',
    noTimesWeekHint: 'Revisa el horario de atenci\u00f3n o prueba otra ubicaci\u00f3n.',
    viewLocations: 'Ver ubicaciones',
    loadError: 'No pudimos cargar los horarios de recogida.',
    loadErrorHint: 'Revisa tu conexi\u00f3n e int\u00e9ntalo de nuevo.',
    tryAgain: 'Intentar de nuevo',
    prepTime: 'Necesita {n} min de preparaci\u00f3n.',
    timeSet: 'Hora de recogida: {day} a las {time}.',
    // Estados de la p\u00e1gina de orden
    needTimeTitle: 'Elige una hora de recogida',
    needTimeDesc: 'El men\u00fa depende de la hora en que recoges: desayuno por la ma\u00f1ana, comida m\u00e1s tarde.',
    closedTitle: 'Esa hora de recogida ya no est\u00e1 disponible',
    closedDesc: 'Elige otra hora para ver lo que servimos en ese momento.',
    chooseAnother: 'Elegir otra hora',
    menuErrorTitle: 'No pudimos cargar el men\u00fa',
    loadingMenu: 'Cargando men\u00fa\u2026',
    conflictTitle: 'Algunos productos de tu carrito no est\u00e1n disponibles a esta hora de recogida.',
    conflictHint: 'Siguen en tu carrito. Elim\u00ednalos o elige una hora en la que se sirvan.',
    reviewCart: 'Revisar carrito',
    changeTime: 'Cambiar hora de recogida',
  },

  // Cart page
  cart: {
    title: 'Tu Carrito',
    items: 'productos',
    empty: 'Tu carrito est\u00e1 vac\u00edo',
    emptyDesc: 'Agrega unos rollos de canela tibios para comenzar.',
    browseMenu: 'Ver Men\u00fa',
    total: 'Total',
    checkout: 'Ir a Pagar',
  },

  // Checkout page
  checkout: {
    title: 'Pago',
    yourInfo: 'Tu Informaci\u00f3n',
    name: 'Nombre',
    namePlaceholder: 'Tu nombre',
    phone: 'Tel\u00e9fono',
    phonePlaceholder: '(555) 123-4567',
    orderDetails: 'Detalles del Pedido',
    specialInstructions: 'Instrucciones Especiales',
    specialPlaceholder: 'Alergias, peticiones especiales...',
    optional: '(opcional)',
    orderSummary: 'Resumen del Pedido',
    total: 'Total',
    placeOrder: 'Realizar Pedido',
    processing: 'Procesando...',
  },

  // Order confirmation
  confirmation: {
    title: '\u00a1Pedido Realizado!',
    subtitle: 'Tu orden #{id} ha sido recibida.',
    status: 'Estado',
    location: 'Ubicaci\u00f3n',
    total: 'Total',
    readyNotice: 'Te notificaremos cuando tu orden est\u00e9 lista para recoger.',
    orderMore: 'Ordenar M\u00e1s',
  },

  // Profile
  profile: {
    title: 'Perfil',
    signIn: 'Inicia sesi\u00f3n en tu cuenta',
    signInDesc: 'Inicia sesi\u00f3n con Google para guardar tus pedidos, ver el estado y agilizar el pago.',
    signInButton: 'Iniciar sesi\u00f3n con Google',
    activeOrders: 'Pedidos Activos',
    recentOrders: 'Pedidos Anteriores',
    noOrders: 'A\u00fan no hay pedidos',
    noOrdersDesc: 'Tu historial de pedidos aparecer\u00e1 aqu\u00ed despu\u00e9s de iniciar sesi\u00f3n.',
  },

  // Order tracking
  tracking: {
    title: 'Rastrear tu Pedido',
    subtitle: 'Ingresa tu n\u00famero de orden para ver su estado.',
    orderNumber: 'N\u00famero de Orden',
    trackButton: 'Rastrear Pedido',
    order: 'Orden',
    received: 'Orden Recibida',
    preparing: 'En Preparaci\u00f3n',
    ready: '\u00a1Lista para Recoger!',
    completed: 'Orden Completada',
    pickupAt: 'Recoger en',
    items: 'Productos',
    total: 'Total',
    customer: 'Cliente',
    date: 'Fecha',
    orderMore: 'Ordenar M\u00e1s',
    notFound: 'Orden no encontrada',
    notFoundDesc: 'Verifica tu n\u00famero de orden e intenta de nuevo.',
    tryAgain: 'Intentar de Nuevo',
    trackOrder: 'Rastrear Pedido',
    recentOrders: 'Tus Pedidos Recientes',
    lookupHint: '\u00bfTienes un c\u00f3digo de rastreo? Ingr\u00e9salo abajo.',
  },

  // Screen-reader-only text and status announcements
  a11y: {
    skipToContent: 'Saltar al contenido principal',
    mainNav: 'Principal',
    footerNav: 'Pie de p\u00e1gina',
    opensInNewTab: '(se abre en una pesta\u00f1a nueva)',
    cartCount: '{n} art\u00edculos en el carrito',
    cartCountOne: '1 art\u00edculo en el carrito',
    addedToCart: '{name} agregado al carrito. {n} art\u00edculos en el carrito.',
    addedToCartOne: '{name} agregado al carrito. 1 art\u00edculo en el carrito.',
    removedFromCart: '{name} eliminado del carrito.',
    quantityChanged: '{name}: cantidad {n}.',
    decreaseQuantity: 'Disminuir la cantidad de {name}',
    increaseQuantity: 'Aumentar la cantidad de {name}',
    removeItem: 'Eliminar {name} del carrito',
    addItem: 'Agregar {name}',
    categories: 'Categor\u00edas del men\u00fa',
  },

  // Language
  lang: {
    switchTo: 'English',
    flag: '🇲🇽',
  },
};

export default es;
