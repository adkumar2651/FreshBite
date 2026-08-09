/* ==========================================================================
   FreshBite — Homepage JavaScript
   --------------------------------------------------------------------------
   01. Utilities
   02. Content data
   03. Renderers (marquee, categories, restaurants, dishes, offers, reviews)
   04. Header: scroll state, progress bar, active link
   05. Mobile menu & header search
   06. Cart, favourites & "coming soon" actions
   07. Dish filters
   08. Category rail controls
   09. Testimonial slider
   10. Counters & scroll reveal
   11. Ripple effect
   12. Clipboard & offer countdown
   13. Newsletter form & contact form
   14. Misc (topbar, scroll-to-top, year)
   15. Accounts: auth, profile, addresses & order history
   16. Toast notifications
   17. Init
   ========================================================================== */

(function () {
  "use strict";

  /* ========================================================================
     01. UTILITIES
     ===================================================================== */
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

  /** Wikimedia Commons thumbnail base (used by the verified Indian dish photos). */
  const C = "https://upload.wikimedia.org/wikipedia/commons/thumb/";

  /**
   * Commons "resolve by file name" endpoint. Used by the four corrected dish
   * photos so the URL stays readable instead of a hashed thumbnail path.
   */
  const CF = (file, w = 960) =>
    `https://commons.wikimedia.org/wiki/Special:FilePath/${file}?width=${w}`;

  /**
   * Build an image URL.
   * Accepts either a bare Unsplash photo id (existing data) or an absolute
   * URL (the verified Wikimedia Commons photos), so both sources work.
   */
  const img = (id, w = 800, h = 0) => {
    if (/^https?:\/\//i.test(id)) return id;
    const size = h ? `w=${w}&h=${h}` : `w=${w}`;
    return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&${size}&q=80`;
  };

  /** Decode stored entities (e.g. "Smoke &amp; Sear") so search can match plain text. */
  const plain = (value) => String(value == null ? "" : value).replace(/&amp;/g, "&");

  /** Escape a value before injecting it into an innerHTML template. */
  const esc = (value) =>
    plain(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

  const money = (value) => `\u20B9${value}`;

  const debounce = (fn, wait = 150) => {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  };

  const prefersReducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ========================================================================
     02. CONTENT DATA
     ===================================================================== */
  const CATEGORIES = [
    { name: "Pizza",    count: "86 places", photo: "1513104890138-7c749659a591" },
    { name: "Burgers",  count: "74 places", photo: "1568901346375-23c9450c58cd" },
    { name: "Biryani",  count: "62 places", photo: "1563379091339-03b21ab4a4f8" },
    { name: "Pasta",    count: "48 places", photo: "1473093295043-cdd812d0e601" },
    { name: "Desserts", count: "91 places", photo: "1488477181946-6428a0291777" },
    { name: "Coffee",   count: "58 places", photo: "1509042239860-f550ce710b93" },
    { name: "Sushi",    count: "27 places", photo: "1579871494447-9811cf80d66c" },
    { name: "Healthy",  count: "39 places", photo: "1546069901-ba9599a7e63c" }
  ];

  const RESTAURANTS = [
    {
      name: "Bella Napoli",
      cuisine: "Italian · Wood-fired Pizza",
      rating: 4.8,
      time: "22 min",
      price: 450,
      distance: "1.8 km",
      badge: { text: "50% OFF", type: "" },
      photo: "1517248135467-4c7edcad34c4"
    },
    {
      name: "Smoke &amp; Sear",
      cuisine: "American · Burgers · Grills",
      rating: 4.7,
      time: "26 min",
      price: 380,
      distance: "2.4 km",
      badge: { text: "Bestseller", type: "badge--best" },
      photo: "1550547660-d9450f859349"
    },
    {
      name: "Hyderabad House",
      cuisine: "Mughlai · Biryani · Kebabs",
      rating: 4.9,
      time: "31 min",
      price: 520,
      distance: "3.1 km",
      badge: { text: "Top rated", type: "badge--best" },
      photo: "1601050690597-df0568f70950"
    },
    {
      name: "Sakura Table",
      cuisine: "Japanese · Sushi · Ramen",
      rating: 4.6,
      time: "34 min",
      price: 690,
      distance: "4.2 km",
      badge: { text: "New", type: "badge--new" },
      photo: "1579871494447-9811cf80d66c"
    },
    {
      name: "The Green Bowl",
      cuisine: "Salads · Poke · Healthy",
      rating: 4.5,
      time: "19 min",
      price: 340,
      distance: "1.2 km",
      badge: { text: "Pure Veg", type: "badge--new" },
      photo: "1512621776951-a57141f2eefd"
    },
    {
      name: "Sugar &amp; Spoon",
      cuisine: "Bakery · Desserts · Coffee",
      rating: 4.8,
      time: "24 min",
      price: 300,
      distance: "2.0 km",
      badge: { text: "Free delivery", type: "" },
      photo: "1488477181946-6428a0291777"
    }
  ];

  /* Categories used by the Phase 3 category filter row. */
  const FOOD_CATEGORIES = ["All", "Pizza", "Burgers", "Indian", "Biryani", "Chinese",
    "Pasta", "Desserts", "Beverages", "Snacks", "Healthy"];

  /**
   * Two category tiles are not menu categories: "Coffee" lives under Beverages
   * and "Sushi" is a single dish inside Healthy. Without this map both tiles
   * fell through to a plain-text search and landed on "No results found".
   */
  const TAG_ALIASES = {
    Coffee: { category: "Beverages" },
    Sushi: { search: "sushi" }
  };

  /**
   * Master food catalogue.
   * Every `photo` is either a verified Unsplash id or an absolute Wikimedia
   * Commons URL whose subject was confirmed against the file's own category.
   */
  const FOOD_ITEMS = [
    {
      id: 1,
      category: "Pizza",
      dietaryType: "veg",
      deliveryTime: 20,
      popular: true,
      ingredients: ["San Marzano tomato", "Fior di latte", "Basil"],
      name: "Margherita Pizza",
      place: "Bella Napoli",
      desc: "San Marzano tomato, fior di latte and torn basil on a 48-hour dough.",
      price: 249,
      was: 349,
      rating: 4.8,
      time: "20 min",
      veg: true,
      tags: ["veg", "bestseller"],
      badge: { text: "Bestseller", type: "badge--best" },
      photo: "1513104890138-7c749659a591"
    },
    {
      id: 2,
      category: "Burgers",
      dietaryType: "nonveg",
      deliveryTime: 18,
      popular: true,
      ingredients: ["Beef patty", "Aged cheddar", "Pickles"],
      name: "Double Smash Burger",
      place: "Smoke &amp; Sear",
      desc: "Two seared patties, aged cheddar, house pickles and burger sauce.",
      price: 199,
      was: 279,
      rating: 4.7,
      time: "18 min",
      veg: false,
      tags: ["nonveg", "bestseller"],
      badge: { text: "Bestseller", type: "badge--best" },
      photo: "1568901346375-23c9450c58cd"
    },
    {
      id: 3,
      category: "Biryani",
      dietaryType: "nonveg",
      deliveryTime: 28,
      popular: true,
      ingredients: ["Basmati rice", "Saffron", "Chicken", "Fried onion"],
      glutenFree: true,
      name: "Hyderabadi Chicken Biryani",
      place: "Hyderabad House",
      desc: "Dum-cooked basmati, saffron, slow-marinated chicken and fried onion.",
      price: 329,
      was: 429,
      rating: 4.9,
      time: "28 min",
      veg: false,
      tags: ["nonveg", "bestseller"],
      badge: { text: "Top rated", type: "" },
      photo: "https://authenticroyal.com/wp-content/uploads/2024/10/royal-rice-may-220461.jpg"
    },
    {
      id: 4,
      category: "Pasta",
      dietaryType: "veg",
      deliveryTime: 24,
      popular: false,
      ingredients: ["Tagliatelle", "Wild mushrooms", "Truffle oil"],
      name: "Truffle Mushroom Pasta",
      place: "Bella Napoli",
      desc: "Fresh tagliatelle tossed in cream, wild mushrooms and truffle oil.",
      price: 289,
      was: 359,
      rating: 4.6,
      time: "24 min",
      veg: true,
      tags: ["veg"],
      badge: null,
      photo: "https://somuchfoodblog.com/wp-content/uploads/2025/03/Truffle-Mushroom-Pasta9.jpg"
    },
    {
      id: 5,
      category: "Desserts",
      dietaryType: "veg",
      deliveryTime: 22,
      popular: true,
      ingredients: ["Dark chocolate", "Cocoa sponge", "Ganache"],
      name: "Belgian Chocolate Cake",
      place: "Sugar &amp; Spoon",
      desc: "Five layers of dark chocolate sponge with a warm molten centre.",
      price: 179,
      was: 229,
      rating: 4.8,
      time: "22 min",
      veg: true,
      tags: ["veg", "dessert"],
      badge: { text: "Sweet pick", type: "badge--new" },
      photo: "https://5.imimg.com/data5/SELLER/Default/2024/1/380414867/ZZ/GH/VZ/107587018/belgium-chocolate-cake.jpg"
    },
    {
      id: 6,
      category: "Beverages",
      dietaryType: "veg",
      deliveryTime: 15,
      popular: false,
      ingredients: ["Espresso", "Hazelnut syrup", "Chilled milk"],
      /* Extra search terms so the Coffee tile/chip reaches this cup. */
      keywords: ["coffee", "latte", "espresso", "cafe", "cafes"],
      name: "Iced Hazelnut Latte",
      place: "Sugar &amp; Spoon",
      desc: "Double-shot espresso, roasted hazelnut and chilled milk over ice.",
      price: 149,
      was: 199,
      rating: 4.5,
      time: "15 min",
      veg: true,
      tags: ["veg"],
      badge: null,
      photo: "1509042239860-f550ce710b93"
    },
    {
      id: 7,
      category: "Healthy",
      dietaryType: "nonveg",
      deliveryTime: 32,
      popular: false,
      ingredients: ["Salmon", "Sushi rice", "Wasabi"],
      glutenFree: true,
      /* Extra search terms so the Sushi tile/chip reaches this platter. */
      keywords: ["sushi", "nigiri", "sashimi", "japanese", "salmon"],
      name: "Salmon Nigiri Platter",
      place: "Sakura Table",
      desc: "Eight pieces of hand-pressed nigiri with wasabi and pickled ginger.",
      price: 549,
      was: 699,
      rating: 4.7,
      time: "32 min",
      veg: false,
      tags: ["nonveg"],
      badge: { text: "Chef's pick", type: "" },
      photo: "1579871494447-9811cf80d66c"
    },
    {
      id: 8,
      category: "Healthy",
      dietaryType: "veg",
      deliveryTime: 17,
      popular: false,
      ingredients: ["Quinoa", "Avocado", "Chickpeas", "Tahini"],
      glutenFree: true,
      name: "Avocado Power Bowl",
      place: "The Green Bowl",
      desc: "Quinoa, avocado, chickpeas and greens with a lemon-tahini dressing.",
      price: 269,
      was: 329,
      rating: 4.5,
      time: "17 min",
      veg: true,
      tags: ["veg"],
      badge: { text: "Healthy", type: "badge--new" },
      photo: "1546069901-ba9599a7e63c"
    },

    /* ---- Pizza ---- */
    { id: 9, category: "Pizza", dietaryType: "nonveg", deliveryTime: 23, popular: true,
      ingredients: ["Pepperoni", "Mozzarella", "Oregano"],
      name: "Pepperoni Feast Pizza", place: "Bella Napoli",
      desc: "A generous double layer of cured pepperoni over molten mozzarella.",
      price: 379, was: 469, rating: 4.7, time: "23 min", veg: false,
      tags: ["nonveg", "bestseller"], badge: { text: "Bestseller", type: "badge--best" },
      photo: "1565299624946-b28f40a0ae38" },

    { id: 10, category: "Pizza", dietaryType: "veg", deliveryTime: 21, popular: false,
      ingredients: ["Paneer tikka", "Capsicum", "Red onion"],
      name: "Paneer Tikka Pizza", place: "Bella Napoli",
      desc: "Tandoori-spiced paneer, peppers and onion on a hand-stretched base.",
      price: 329, was: 399, rating: 4.6, time: "21 min", veg: true,
      tags: ["veg"], badge: null,
      // Was the plain Margherita photo — now a paneer/veg-topped pizza.
      photo: CF("Paneer_Tikka_Pizza.jpg"),
      photoAlts: [
        CF("Paneer_tikka_pizza.jpg"),
        CF("Paneer_Pizza.jpg"),
        "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=960&q=80"
      ] },

    /* ---- Burgers ---- */
    { id: 11, category: "Burgers", dietaryType: "nonveg", deliveryTime: 22, popular: false,
      ingredients: ["Grilled chicken", "Lettuce", "Chipotle mayo"],
      name: "Grilled Chicken Burger", place: "Smoke &amp; Sear",
      desc: "Flame-grilled chicken thigh with crisp lettuce and smoky chipotle mayo.",
      price: 229, was: 289, rating: 4.6, time: "22 min", veg: false,
      tags: ["nonveg"], badge: null,
      photo: "1550547660-d9450f859349" },

    { id: 12, category: "Burgers", dietaryType: "nonveg", deliveryTime: 25, popular: true,
      ingredients: ["Beef patty", "Cheddar", "Fries"],
      name: "Burger &amp; Fries Combo", place: "Smoke &amp; Sear",
      desc: "Our signature burger with a side of salted skin-on fries and a dip.",
      price: 299, was: 389, rating: 4.7, time: "25 min", veg: false,
      tags: ["nonveg", "bestseller"], badge: { text: "Combo", type: "badge--new" },
      photo: "1571091718767-18b5b1457add" },

    /* ---- Indian ---- */
    { id: 13, category: "Indian", dietaryType: "nonveg", deliveryTime: 30, popular: true,
      ingredients: ["Chicken", "Tomato gravy", "Cream", "Fenugreek"], glutenFree: true,
      name: "Butter Chicken", place: "Hyderabad House",
      desc: "Tandoor-charred chicken simmered in a silky tomato and cream gravy.",
      price: 349, was: 429, rating: 4.9, time: "30 min", veg: false,
      tags: ["nonveg", "bestseller"], badge: { text: "Top rated", type: "badge--best" },
      photo: C + "e/e5/Butter_Chicken_0000x0000_0.jpg/960px-Butter_Chicken_0000x0000_0.jpg" },

    { id: 14, category: "Indian", dietaryType: "nonveg", deliveryTime: 29, popular: false,
      ingredients: ["Chicken", "Butter", "Cashew paste"],
      name: "Murgh Makhani Bowl", place: "Hyderabad House",
      desc: "The classic makhani, served with steamed rice in a single-portion bowl.",
      price: 319, was: 389, rating: 4.7, time: "29 min", veg: false,
      tags: ["nonveg"], badge: null,
      photo: C + "3/3c/Chicken_makhani.jpg/960px-Chicken_makhani.jpg" },

    { id: 15, category: "Indian", dietaryType: "nonveg", deliveryTime: 34, popular: true,
      ingredients: ["Chicken", "Yoghurt", "Tandoori masala"], glutenFree: true,
      name: "Tandoori Chicken", place: "Hyderabad House",
      desc: "Half a bird marinated overnight and finished in a blistering clay oven.",
      price: 389, was: 479, rating: 4.8, time: "34 min", veg: false,
      tags: ["nonveg", "bestseller"], badge: { text: "Chef's pick", type: "" },
      photo: C + "5/53/Tandoori_chicken_laccha_piyaz1_%2836886283595%29.jpg/960px-Tandoori_chicken_laccha_piyaz1_%2836886283595%29.jpg" },

    { id: 16, category: "Indian", dietaryType: "veg", deliveryTime: 26, popular: false,
      ingredients: ["Paneer", "Cashew gravy", "Kasuri methi"], glutenFree: true,
      name: "Shahi Paneer", place: "Hyderabad House",
      desc: "Soft paneer cubes in a mildly sweet, royal cashew and tomato gravy.",
      price: 289, was: 359, rating: 4.6, time: "26 min", veg: true,
      tags: ["veg"], badge: null,
      photo: C + "1/10/Shahi_Paneer_Masala.JPG/960px-Shahi_Paneer_Masala.JPG" },

    { id: 17, category: "Indian", dietaryType: "veg", deliveryTime: 27, popular: true,
      ingredients: ["Chickpeas", "Bhature", "Pickled onion"],
      name: "Chole Bhature", place: "Punjabi Rasoi",
      desc: "Slow-cooked spiced chickpeas with two pillowy, freshly fried bhature.",
      price: 199, was: 259, rating: 4.7, time: "27 min", veg: true,
      tags: ["veg", "bestseller"], badge: { text: "Bestseller", type: "badge--best" },
      photo: C + "9/9e/Chole_Bhature_from_Nagpur.JPG/960px-Chole_Bhature_from_Nagpur.JPG" },

    { id: 18, category: "Indian", dietaryType: "veg", deliveryTime: 23, popular: false,
      ingredients: ["Rice batter", "Potato masala", "Coconut chutney"], glutenFree: true,
      name: "Masala Dosa", place: "Dakshin Tiffins",
      desc: "A crisp, golden dosa folded over spiced potato, with chutney and sambar.",
      price: 149, was: 189, rating: 4.6, time: "23 min", veg: true,
      tags: ["veg"], badge: null,
      // Was "Chicken masala dosa" — this dish is vegetarian, so it now uses
      // a plain (veg) masala dosa photo.
      photo: CF("Masala_Dosa.jpg"),
      photoAlts: [CF("Masala_dosa.jpg"), CF("Mysore_Masala_Dosa.jpg"), CF("Dosa.jpg")] },

    { id: 19, category: "Indian", dietaryType: "veg", deliveryTime: 18, popular: false,
      ingredients: ["Refined flour", "Butter", "Yoghurt"],
      name: "Butter Naan Basket", place: "Punjabi Rasoi",
      desc: "Four tandoor-baked naan, brushed generously with melted butter.",
      price: 129, was: 159, rating: 4.5, time: "18 min", veg: true,
      tags: ["veg"], badge: null,
      photo: C + "b/ba/A_Naan_and_Cottage_Cheese_Naan_from_Tuen_Mun_Curry_House.jpg/960px-A_Naan_and_Cottage_Cheese_Naan_from_Tuen_Mun_Curry_House.jpg" },

    { id: 20, category: "Indian", dietaryType: "veg", deliveryTime: 25, popular: false,
      ingredients: ["Mixed vegetables", "Tomato", "Garam masala"],
      name: "Veg Kadai Curry", place: "Punjabi Rasoi",
      desc: "Seasonal vegetables tossed in a robust, freshly ground kadai masala.",
      price: 249, was: 309, rating: 4.4, time: "25 min", veg: true,
      tags: ["veg"], badge: null,
      photo: "https://curryandvanilla.com/wp-content/uploads/2019/03/mixed-vegetable-kadai-masala-curry-2b.jpg" },

    /* ---- Biryani ---- */
    { id: 21, category: "Biryani", dietaryType: "nonveg", deliveryTime: 31, popular: true,
      ingredients: ["Basmati rice", "Chicken", "Whole spices"], glutenFree: true,
      name: "Lucknowi Chicken Biryani", place: "Hyderabad House",
      desc: "Delicate awadhi-style dum biryani, layered and sealed before cooking.",
      price: 359, was: 449, rating: 4.8, time: "31 min", veg: false,
      tags: ["nonveg", "bestseller"], badge: { text: "Top rated", type: "badge--best" },
      photo:"https://www.licious.in/blog/wp-content/uploads/2022/06/chicken-biryani-awadhi-01-600x600.jpg" },

    { id: 22, category: "Biryani", dietaryType: "veg", deliveryTime: 26, popular: false,
      ingredients: ["Basmati rice", "Vegetables", "Mint", "Saffron"], glutenFree: true,
      name: "Veg Dum Biryani", place: "Hyderabad House",
      desc: "Garden vegetables and saffron rice, sealed and slow-cooked on dum.",
      price: 279, was: 349, rating: 4.5, time: "26 min", veg: true,
      tags: ["veg"], badge: null,
      // Was the meat biryani shared with the Hyderabadi Chicken Biryani.
      photo: CF("Vegetable_biryani.jpg"),
      photoAlts: [
        CF("Veg_Biryani.jpg"),
        CF("Veg_biryani.jpg"),
        C + "4/4b/Choi_Hung_Estate_restaurant_fried_rice_08-01-2024.jpg/960px-Choi_Hung_Estate_restaurant_fried_rice_08-01-2024.jpg"
      ] },

    /* ---- Chinese ---- */
    { id: 23, category: "Chinese", dietaryType: "veg", deliveryTime: 22, popular: true,
      ingredients: ["Rice", "Spring onion", "Soy sauce"],
      name: "Veg Fried Rice", place: "Wok &amp; Roll",
      desc: "Wok-tossed rice with crunchy vegetables and a hit of dark soy.",
      price: 189, was: 239, rating: 4.5, time: "22 min", veg: true,
      tags: ["veg", "bestseller"], badge: { text: "Bestseller", type: "badge--best" },
      photo: C + "4/4b/Choi_Hung_Estate_restaurant_fried_rice_08-01-2024.jpg/960px-Choi_Hung_Estate_restaurant_fried_rice_08-01-2024.jpg" },

    { id: 24, category: "Chinese", dietaryType: "veg", deliveryTime: 24, popular: true,
      ingredients: ["Cauliflower", "Garlic", "Chilli", "Soy"],
      name: "Gobi Manchurian", place: "Wok &amp; Roll",
      desc: "Crisp battered cauliflower tossed in a sticky garlic-chilli sauce.",
      price: 209, was: 259, rating: 4.6, time: "24 min", veg: true,
      tags: ["veg", "bestseller"], badge: null,
      photo: C + "8/8d/Cryspy_gobi_manchuri.jpg/960px-Cryspy_gobi_manchuri.jpg" },

    { id: 25, category: "Chinese", dietaryType: "nonveg", deliveryTime: 26, popular: false,
      ingredients: ["Rice", "Egg", "Chicken", "Spring onion"],
      name: "Chicken Fried Rice", place: "Wok &amp; Roll",
      desc: "Classic street-style fried rice with shredded chicken and egg.",
      price: 229, was: 289, rating: 4.4, time: "26 min", veg: false,
      tags: ["nonveg"], badge: null,
      // Was the same plain fried rice as the veg version — now chicken.
      photo: CF("Chicken_fried_rice.jpg"),
      photoAlts: [
        CF("Chicken_Fried_Rice.jpg"),
        CF("Chicken_fried_rice_01.jpg"),
        C + "4/4b/Choi_Hung_Estate_restaurant_fried_rice_08-01-2024.jpg/960px-Choi_Hung_Estate_restaurant_fried_rice_08-01-2024.jpg"
      ] },

    /* ---- Pasta ---- */
    { id: 26, category: "Pasta", dietaryType: "veg", deliveryTime: 23, popular: false,
      ingredients: ["Penne", "Tomato", "Chilli flakes", "Garlic"],
      name: "Penne Arrabbiata", place: "Bella Napoli",
      desc: "Penne in a fiery tomato sauce with garlic, chilli and fresh parsley.",
      price: 259, was: 319, rating: 4.5, time: "23 min", veg: true,
      tags: ["veg"], badge: null,
      photo: "https://theplantbasedschool.com/wp-content/uploads/2022/04/Penne-arrabbiata-with-sausage-4.jpg" },

    /* ---- Desserts ---- */
    { id: 27, category: "Desserts", dietaryType: "veg", deliveryTime: 20, popular: true,
      ingredients: ["Khoya", "Sugar syrup", "Cardamom"],
      name: "Gulab Jamun", place: "Sugar &amp; Spoon",
      desc: "Six warm milk dumplings soaking in rose and cardamom syrup.",
      price: 119, was: 149, rating: 4.8, time: "20 min", veg: true,
      tags: ["veg", "dessert", "bestseller"], badge: { text: "Bestseller", type: "badge--best" },
      photo: C + "e/ed/Gulab_Jamun_%28Homemade%29.jpg/960px-Gulab_Jamun_%28Homemade%29.jpg" },

    { id: 28, category: "Desserts", dietaryType: "veg", deliveryTime: 19, popular: false,
      ingredients: ["Flour", "Sugar syrup", "Saffron"],
      name: "Crisp Jalebi", place: "Sugar &amp; Spoon",
      desc: "Coils of batter fried to a shatter and drenched in saffron syrup.",
      price: 99, was: 129, rating: 4.6, time: "19 min", veg: true,
      tags: ["veg", "dessert"], badge: null,
      photo: C + "4/48/Jalebi_-_Closeup_View_of_Jalebis.JPG/960px-Jalebi_-_Closeup_View_of_Jalebis.JPG" },

    { id: 29, category: "Desserts", dietaryType: "veg", deliveryTime: 21, popular: false,
      ingredients: ["Chhena", "Thickened milk", "Pistachio"], glutenFree: true,
      name: "Rasmalai", place: "Sugar &amp; Spoon",
      desc: "Feather-light cheese discs resting in chilled saffron-pistachio milk.",
      price: 139, was: 179, rating: 4.7, time: "21 min", veg: true,
      tags: ["veg", "dessert"], badge: null,
      photo: C + "a/ae/Ras_Malai_2.JPG/960px-Ras_Malai_2.JPG" },

    { id: 30, category: "Desserts", dietaryType: "veg", deliveryTime: 24, popular: false,
      ingredients: ["Assorted mithai", "Nuts", "Silver leaf"],
      name: "Festive Sweet Box", place: "Sugar &amp; Spoon",
      desc: "A curated dozen of house-made Indian sweets, boxed for sharing.",
      price: 449, was: 549, rating: 4.6, time: "24 min", veg: true,
      tags: ["veg", "dessert"], badge: { text: "Gift box", type: "badge--new" },
      photo: "1551024506-0bccd828d307" },

    /* ---- Beverages ---- */
    { id: 31, category: "Beverages", dietaryType: "veg", deliveryTime: 14, popular: true,
      ingredients: ["Assam tea", "Ginger", "Cardamom", "Milk"], glutenFree: true,
      name: "Masala Chai", place: "Sugar &amp; Spoon",
      desc: "Strong Assam leaves brewed with ginger, cardamom and plenty of milk.",
      price: 69, was: 89, rating: 4.7, time: "14 min", veg: true,
      tags: ["veg", "bestseller"], badge: null,
      photo: C + "0/04/Masala_Chai.JPG/960px-Masala_Chai.JPG" },

    /* ---- Snacks ---- */
    { id: 32, category: "Snacks", dietaryType: "veg", deliveryTime: 16, popular: true,
      ingredients: ["Potato", "Peas", "Pastry"],
      name: "Kerala Samosa", place: "Dakshin Tiffins",
      desc: "Four hot samosas with a spiced potato filling and mint chutney.",
      price: 89, was: 119, rating: 4.6, time: "16 min", veg: true,
      tags: ["veg", "bestseller"], badge: { text: "Bestseller", type: "badge--best" },
      photo: C + "4/4c/Kerala_samosa.jpg/960px-Kerala_samosa.jpg" },

    { id: 33, category: "Snacks", dietaryType: "veg", deliveryTime: 24, popular: true,
      ingredients: ["Mixed vegetables", "Pav", "Butter"],
      name: "Pav Bhaji", place: "Mumbai Chowpatty",
      desc: "Buttery mashed vegetable bhaji with two toasted pav and raw onion.",
      price: 169, was: 219, rating: 4.7, time: "24 min", veg: true,
      tags: ["veg", "bestseller"], badge: null,
      photo: C + "a/a4/Delicious_Pav_Bhaji.JPG/960px-Delicious_Pav_Bhaji.JPG" },

    { id: 34, category: "Snacks", dietaryType: "nonveg", deliveryTime: 21, popular: false,
      ingredients: ["Chicken tenders", "Potato fries", "Dip"],
      name: "Crispy Fries &amp; Tenders", place: "Smoke &amp; Sear",
      desc: "Golden chicken tenders with a basket of fries and a house dip.",
      price: 249, was: 309, rating: 4.5, time: "21 min", veg: false,
      tags: ["nonveg"], badge: null,
      photo: C + "a/a9/Basket_of_Slim_Chickens_tenders_and_french_fries%2C_with_sauce.jpg/960px-Basket_of_Slim_Chickens_tenders_and_french_fries%2C_with_sauce.jpg" },

    { id: 35, category: "Snacks", dietaryType: "nonveg", deliveryTime: 19, popular: false,
      ingredients: ["Toasted bread", "Chicken", "Egg", "Lettuce"],
      name: "Club Sandwich", place: "The Green Bowl",
      desc: "A triple-decker toasted club, stacked and skewered into quarters.",
      price: 199, was: 249, rating: 4.4, time: "19 min", veg: false,
      tags: ["nonveg"], badge: null,
      photo: C + "b/bd/Club-sandwich.jpg/960px-Club-sandwich.jpg" },

    /* ---- Healthy ---- */
    { id: 36, category: "Healthy", dietaryType: "veg", deliveryTime: 18, popular: false,
      ingredients: ["Cucumber", "Olives", "Feta", "Tomato"], glutenFree: true,
      name: "Greek Salad Bowl", place: "The Green Bowl",
      desc: "Crunchy cucumber, ripe tomato, kalamata olives and creamy feta.",
      price: 239, was: 299, rating: 4.5, time: "18 min", veg: true,
      tags: ["veg"], badge: { text: "Healthy", type: "badge--new" },
      photo: "1512621776951-a57141f2eefd" }
  ];

  /**
   * Fix #3 safety net. The corrected photos above are resolved by file name,
   * so a renamed file would leave a broken image on the card. This chains each
   * dish's alternates and ends on a photo already verified in this project, so
   * a card can never fall back to the wrong food again.
   */
  const PHOTO_FALLBACKS = new Map();
  FOOD_ITEMS.forEach((item) => {
    if (!item.photoAlts || !item.photoAlts.length) return;
    const chain = [item.photo].concat(item.photoAlts);
    chain.forEach((url, i) => {
      if (chain[i + 1]) PHOTO_FALLBACKS.set(url, chain[i + 1]);
    });
  });

  const OFFERS = [
    {
      tag: "New users",
      title: "50% off your first order",
      text: "Up to \u20B9150 off on any kitchen, no minimum order value.",
      code: "FRESH50",
      photo: "1565299624946-b28f40a0ae38",
      grad: "linear-gradient(135deg, rgba(45,27,18,.88), rgba(255,107,53,.78))"
    },
    {
      tag: "Weekend only",
      title: "Free delivery all weekend",
      text: "Zero delivery fee on every order above \u20B9199, Saturday and Sunday.",
      code: "WEEKEND0",
      photo: "1571091718767-18b5b1457add",
      grad: "linear-gradient(135deg, rgba(20,145,91,.86), rgba(45,27,18,.86))"
    },
    {
      tag: "Sweet tooth",
      title: "Buy 1 get 1 on desserts",
      text: "Pick any two desserts from partner bakeries and pay for just one.",
      code: "SWEET2X",
      photo: "1551024506-0bccd828d307",
      grad: "linear-gradient(135deg, rgba(214,74,21,.84), rgba(45,27,18,.9))"
    }
  ];

  const TESTIMONIALS = [
    {
      stars: 5,
      text: "The biryani arrived hotter than when I have eaten it at the restaurant. Twenty-four minutes, door to door. I have genuinely stopped cooking on weeknights.",
      name: "Ananya Rao",
      role: "Product designer · Indiranagar",
      photo: "1494790108377-be9c29b29330"
    },
    {
      stars: 5,
      text: "I order lunch for a team of twelve every Friday. Not one wrong item in four months, and support actually answers within a minute when I need something changed.",
      name: "Rohit Menon",
      role: "Engineering lead · HSR Layout",
      photo: "1500648767791-00dcc994a43e"
    },
    {
      stars: 4,
      text: "The live tracking is the part I love. I can see the rider leave the kitchen, so I know exactly when to step away from my desk. No more cold food.",
      name: "Sara Fernandes",
      role: "Architect · Koramangala",
      photo: "1534528741775-53994a69daeb"
    },
    {
      stars: 5,
      text: "Prices match the restaurant menu exactly. After years of paying a hidden premium on other apps, that honesty alone made me switch everything over.",
      name: "Vikram Shetty",
      role: "Chartered accountant · Jayanagar",
      photo: "1507003211169-0a1dd7228f2d"
    },
    {
      stars: 5,
      text: "As someone who eats only vegetarian, the filters here actually work. I have never once received something I could not eat, which was a weekly problem before.",
      name: "Priya Iyer",
      role: "Doctor · Whitefield",
      photo: "1517841905240-472988babdf9"
    },
    {
      stars: 5,
      text: "Packaging deserves a mention. Curries sealed properly, sides packed separately, nothing leaks in the bag. Someone clearly thought about the whole journey.",
      name: "Arjun Nair",
      role: "Photographer · Ulsoor",
      photo: "1506794778202-cad84cf45f1d"
    }
  ];

  const MARQUEE_ITEMS = [
    { icon: "fa-shield-halved", text: "Hygiene verified kitchens" },
    { icon: "fa-bolt", text: "30-minute delivery promise" },
    { icon: "fa-leaf", text: "100% recyclable packaging" },
    { icon: "fa-wallet", text: "No hidden charges, ever" },
    { icon: "fa-location-arrow", text: "Live order tracking" },
    { icon: "fa-headset", text: "24/7 human support" },
    { icon: "fa-star", text: "4.8 average rating" }
  ];

  /* ========================================================================
     03. RENDERERS
     ===================================================================== */
  const starMarkup = (count) => {
    let out = "";
    for (let i = 1; i <= 5; i += 1) {
      out += `<i class="fa-${i <= count ? "solid" : "regular"} fa-star"></i>`;
    }
    return out;
  };

  function renderMarquee() {
    const track = $("#marqueeTrack");
    if (!track) return;
    // Rendered twice so the CSS -50% translation loops seamlessly.
    const row = MARQUEE_ITEMS.map(
      (item) => `<span class="marquee__item"><i class="fa-solid ${item.icon}"></i>${item.text}</span>`
    ).join("");
    track.innerHTML = row + row;
  }

  function renderCategories() {
    const rail = $("#categoryRail");
    if (!rail) return;
    rail.innerHTML = CATEGORIES.map(
      (cat) => `
      <li>
        <button class="cat" type="button" data-tag="${cat.name}">
          <span class="cat__img"><img src="${img(cat.photo, 200, 200)}" alt="${cat.name}" width="200" height="200" loading="lazy" /></span>
          <span class="cat__name">${cat.name}</span>
          <span class="cat__count">${cat.count}</span>
        </button>
      </li>`
    ).join("");
  }

  /* ---- Restaurant view state: cuisine + rating + price compose ---- */
  const restState = { cuisine: "all", rating: "all", price: "all" };

  /** First word of the cuisine string is the primary cuisine ("Italian · Wood-fired Pizza"). */
  const cuisineOf = (place) => plain(place.cuisine).split("·")[0].trim();

  /** Price-for-two buckets used by the price filter. */
  const priceBandOf = (place) => {
    if (place.price < 350) return "budget";
    if (place.price <= 500) return "mid";
    return "premium";
  };

  /** Unique cuisines, alphabetical — feeds the cuisine <select>. */
  const restaurantCuisines = () =>
    [...new Set(RESTAURANTS.map(cuisineOf))].sort((a, b) => a.localeCompare(b));

  /** Apply the cuisine + rating + price filters. */
  function getVisibleRestaurants() {
    return RESTAURANTS.filter((place) => {
      if (restState.cuisine !== "all" && cuisineOf(place) !== restState.cuisine) return false;
      if (restState.rating !== "all" && place.rating < Number(restState.rating)) return false;
      if (restState.price !== "all" && priceBandOf(place) !== restState.price) return false;
      return true;
    });
  }

  function renderRestaurants() {
    const grid = $("#restaurantGrid");
    if (!grid) return;

    const list = getVisibleRestaurants();

    const count = $("#restCount");
    if (count) {
      count.textContent = list.length
        ? `${list.length} restaurant${list.length > 1 ? "s" : ""}`
        : "No matches";
    }

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty">
          <i class="fa-solid fa-shop-slash" aria-hidden="true"></i>
          <p>No restaurants match these filters.</p>
          <button class="btn btn--outline btn--sm" type="button" id="clearRestFilters">
            <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Reset filters
          </button>
        </div>`;
      return;
    }

    grid.innerHTML = list.map(
      (place) => `
      <article class="card reveal">
        <div class="card__media">
          <img class="card__img" src="${img(place.photo, 600, 420)}" alt="${place.name}" width="600" height="420" loading="lazy" />
          ${place.badge ? `<div class="card__badges"><span class="badge ${place.badge.type}">${place.badge.text}</span></div>` : ""}
          <button class="card__fav" type="button" aria-label="Save ${place.name}" aria-pressed="false">
            <i class="fa-regular fa-heart"></i>
          </button>
          <span class="card__time"><i class="fa-regular fa-clock"></i> ${place.time}</span>
        </div>
        <div class="card__body">
          <div class="card__top">
            <h3 class="card__title">${place.name}</h3>
            <span class="rating"><i class="fa-solid fa-star"></i> ${place.rating}</span>
          </div>
          <p class="card__meta">${place.cuisine}</p>
          <div class="card__foot">
            <span class="card__dist"><i class="fa-solid fa-location-dot"></i> ${place.distance}</span>
            <span class="card__dist">${money(place.price)} for two</span>
          </div>
        </div>
      </article>`
    ).join("");

    revealAll(grid);
  }

  /** Fill the cuisine dropdown from the restaurant data (keeps the "All" option). */
  function renderCuisineOptions() {
    const select = $("#restCuisine");
    if (!select) return;
    select.innerHTML =
      `<option value="all">All cuisines</option>` +
      restaurantCuisines().map((name) => `<option value="${esc(name)}">${esc(name)}</option>`).join("");
    select.value = restState.cuisine;
  }

  /* ---- Menu view state: search + category + dietary + sort compose ---- */
  const menuState = { search: "", category: "All", dietary: "all", sort: "popular" };

  const SORTERS = {
    popular: (a, b) => (Number(b.popular) - Number(a.popular)) || b.rating - a.rating,
    rating: (a, b) => b.rating - a.rating,
    priceLow: (a, b) => a.price - b.price,
    priceHigh: (a, b) => b.price - a.price,
    fastest: (a, b) => a.deliveryTime - b.deliveryTime
  };

  /** Find a catalogue item by its id. */
  const findItem = (id) => FOOD_ITEMS.find((item) => item.id === Number(id)) || null;

  /** Apply search + category + dietary filters, then sort. */
  function getVisibleItems() {
    const term = menuState.search.trim().toLowerCase();

    const list = FOOD_ITEMS.filter((item) => {
      if (menuState.category !== "All" && item.category !== menuState.category) return false;

      const diet = menuState.dietary;
      if (diet !== "all") {
        if (diet === "veg" && item.dietaryType !== "veg") return false;
        if (diet === "nonveg" && item.dietaryType !== "nonveg") return false;
        if (diet === "glutenfree" && !item.glutenFree) return false;
        if (diet !== "veg" && diet !== "nonveg" && diet !== "glutenfree" && !item.tags.includes(diet)) {
          return false;
        }
      }

      if (!term) return true;
      // Searchable across dish name, restaurant, category and extra keywords.
      const haystack = [plain(item.name), plain(item.place), item.category]
        .concat(item.keywords || [])
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });

    return list.sort(SORTERS[menuState.sort] || SORTERS.popular);
  }

  /** Build the category chip row from FOOD_CATEGORIES. */
  function renderCategoryChips() {
    const row = $("#dishCategories");
    if (!row) return;
    row.innerHTML = FOOD_CATEGORIES.map(
      (name) => `
      <button class="chip chip--cat${name === menuState.category ? " is-active" : ""}" type="button"
              role="tab" aria-selected="${name === menuState.category}" data-category="${name}">
        ${name}
      </button>`
    ).join("");
  }

  function renderDishes() {
    const grid = $("#dishGrid");
    if (!grid) return;

    const list = getVisibleItems();
    const count = $("#dishCount");
    if (count) {
      count.textContent = list.length
        ? `${list.length} dish${list.length > 1 ? "es" : ""}`
        : "No matches";
    }

    if (!list.length) {
      grid.innerHTML = `
        <div class="empty">
          <i class="fa-solid fa-magnifying-glass"></i>
          <h3>No results found</h3>
          <p>
            ${menuState.search ? `Nothing matches “${esc(menuState.search)}”.` : "Nothing matches these filters."}
            Try a different dish, kitchen or category.
          </p>
          <button class="btn btn--outline btn--sm" type="button" id="clearFilters">
            <i class="fa-solid fa-rotate-left"></i> Clear filters
          </button>
        </div>`;
      return;
    }

    grid.innerHTML = list
      .map((dish) => {
        const saved = wishlist.includes(dish.id);
        const dietLabel = dish.dietaryType === "veg" ? "Pure Veg" : "Non-Veg";
        return `
      <article class="card reveal">
        <div class="card__media">
          <img class="card__img" src="${img(dish.photo, 600, 420)}" alt="${esc(dish.name)}" width="600" height="420" loading="lazy" />
          <button class="card__peek" type="button" data-details="${dish.id}" aria-label="View details for ${esc(dish.name)}">
            <span class="card__peek-label"><i class="fa-regular fa-eye"></i> View details</span>
          </button>
          ${dish.badge ? `<div class="card__badges"><span class="badge ${dish.badge.type}">${dish.badge.text}</span></div>` : ""}
          <button class="card__fav${saved ? " is-active" : ""}" type="button" data-fav="${dish.id}"
                  aria-label="Save ${esc(dish.name)}" aria-pressed="${saved}">
            <i class="fa-${saved ? "solid" : "regular"} fa-heart"></i>
          </button>
          <span class="card__time"><i class="fa-regular fa-clock"></i> ${dish.deliveryTime} min</span>
        </div>
        <div class="card__body">
          <div class="card__top">
            <h3 class="card__title">
              <span class="veg-dot ${dish.veg ? "" : "veg-dot--nonveg"}" aria-hidden="true"></span>
              ${esc(dish.name)}
            </h3>
            <span class="rating"><i class="fa-solid fa-star"></i> ${dish.rating}</span>
          </div>
          <p class="card__meta">${esc(dish.place)}</p>
          <p class="card__desc">${esc(dish.desc)}</p>
          <div class="card__tags">
            <span class="diet diet--${dish.dietaryType}">
              <i class="fa-solid fa-${dish.dietaryType === "veg" ? "leaf" : "drumstick-bite"}"></i> ${dietLabel}
            </span>
            ${dish.glutenFree ? `<span class="diet diet--gf"><i class="fa-solid fa-wheat-awn-circle-exclamation"></i> Gluten-Free</span>` : ""}
            <span class="diet diet--cat">${dish.category}</span>
          </div>
          <div class="card__foot">
            <span class="price"><strong>${money(dish.price)}</strong><s>${money(dish.was)}</s></span>
          </div>
          <div class="card__actions">
            <button class="btn btn--outline btn--sm card__btn" type="button" data-details="${dish.id}" aria-haspopup="dialog">
              <i class="fa-solid fa-circle-info"></i> Details
            </button>
            <button class="btn btn--outline btn--sm card__btn" type="button" data-add="${dish.id}">
              <i class="fa-solid fa-cart-plus"></i> Add to Cart
            </button>
            <button class="btn btn--primary btn--sm card__btn" type="button" data-buy="${dish.id}">
              <i class="fa-solid fa-bolt"></i> Buy Now
            </button>
          </div>
        </div>
      </article>`;
      })
      .join("");

    revealAll(grid);
  }

  function renderOffers() {
    const grid = $("#offerGrid");
    if (!grid) return;
    grid.innerHTML = OFFERS.map(
      (offer) => `
      <article class="offer reveal" style="--offer-grad: ${offer.grad}">
        <div class="offer__media">
          <img src="${img(offer.photo, 700, 480)}" alt="" width="700" height="480" loading="lazy" />
        </div>
        <div class="offer__body">
          <span class="offer__tag">${offer.tag}</span>
          <h3 class="offer__title">${offer.title}</h3>
          <p class="offer__text">${offer.text}</p>
          <button class="offer__code" type="button" data-copy="${offer.code}">
            <span>${offer.code}</span> <i class="fa-regular fa-copy" aria-hidden="true"></i>
          </button>
        </div>
      </article>`
    ).join("");
  }

  function renderTestimonials() {
    const track = $("#testimonialTrack");
    if (!track) return;
    track.innerHTML = TESTIMONIALS.map(
      (item) => `
      <article class="tcard">
        <span class="tcard__quote" aria-hidden="true"><i class="fa-solid fa-quote-right"></i></span>
        <div class="stars" aria-label="${item.stars} out of 5 stars">${starMarkup(item.stars)}</div>
        <p class="tcard__text">${item.text}</p>
        <div class="tcard__user">
          <img class="tcard__avatar" src="${img(item.photo, 120, 120)}" alt="${item.name}" width="120" height="120" loading="lazy" />
          <div>
            <p class="tcard__name">${item.name}</p>
            <p class="tcard__role">${item.role}</p>
          </div>
        </div>
      </article>`
    ).join("");
  }

  /* ========================================================================
     04. HEADER: SCROLL STATE, PROGRESS, ACTIVE LINK
     ===================================================================== */
  function initHeader() {
    const header = $("#header");
    const progress = $("#scrollProgress");
    const toTop = $("#toTop");
    const links = $$(".nav__link, .mobile-menu__nav a");
    const sections = $$("main section[id]");

    const onScroll = () => {
      const y = window.scrollY;

      if (header) header.classList.toggle("is-stuck", y > 12);

      if (progress) {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        progress.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;
      }

      if (toTop) toTop.hidden = y < 600;

      // Highlight the section currently under the header.
      const offset = y + (header ? header.offsetHeight : 70) + 80;
      let current = sections.length ? sections[0].id : "";
      sections.forEach((section) => {
        // Skip collapsed sections (e.g. #checkout): hidden nodes report offsetTop 0
        // and would otherwise always win and clear the active nav link.
        if (section.hidden) return;
        if (section.offsetTop <= offset) current = section.id;
      });

      links.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.nav === current);
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (toTop) {
      toTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      });
    }
  }

  /* ========================================================================
     05. MOBILE MENU & HEADER SEARCH
     ===================================================================== */
  function initMobileMenu() {
    const menu = $("#mobileMenu");
    const toggle = $("#menuToggle");
    const close = $("#menuClose");
    const backdrop = $("#backdrop");
    if (!menu || !toggle || !backdrop) return;

    const openMenu = () => {
      menu.classList.add("is-open");
      menu.setAttribute("aria-hidden", "false");
      toggle.classList.add("is-open");
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Close menu");
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add("is-open"));
      document.body.classList.add("is-locked");
    };

    const closeMenu = () => {
      menu.classList.remove("is-open");
      menu.setAttribute("aria-hidden", "true");
      toggle.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open menu");
      backdrop.classList.remove("is-open");
      setTimeout(() => { backdrop.hidden = true; }, 280);
      document.body.classList.remove("is-locked");
    };

    toggle.addEventListener("click", () => {
      menu.classList.contains("is-open") ? closeMenu() : openMenu();
    });
    if (close) close.addEventListener("click", closeMenu);
    backdrop.addEventListener("click", closeMenu);

    $$(".mobile-menu__nav a", menu).forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.classList.contains("is-open")) closeMenu();
    });

    // Close automatically when returning to the desktop breakpoint.
    window.addEventListener(
      "resize",
      debounce(() => {
        if (window.innerWidth > 1024 && menu.classList.contains("is-open")) closeMenu();
      }, 200)
    );
  }

  function initHeaderSearch() {
    const toggle = $("#searchToggle");
    const panel = $("#headerSearch");
    const form = $("#headerSearchForm");
    const input = $("#headerSearchInput");
    if (!toggle || !panel) return;

    const closePanel = () => {
      panel.hidden = true;
      toggle.classList.remove("is-active");
      toggle.setAttribute("aria-expanded", "false");
    };

    toggle.addEventListener("click", () => {
      const isOpen = !panel.hidden;
      if (isOpen) {
        closePanel();
      } else {
        panel.hidden = false;
        toggle.classList.add("is-active");
        toggle.setAttribute("aria-expanded", "true");
        if (input) input.focus();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !panel.hidden) {
        closePanel();
        toggle.focus();
      }
    });

    if (form) {
      form.addEventListener("submit", (event) => {
        event.preventDefault();
        handleSearch(input ? input.value : "");
        closePanel();
      });
    }
  }

  /** Shared handler for every search entry point. */
  function handleSearch(query, options = {}) {
    const term = String(query || "").trim();
    menuState.search = term;

    // Keep all three search inputs in sync.
    [$("#dishSearch"), $("#heroQuery"), $("#headerSearchInput")].forEach((input) => {
      if (input && input.value !== term) input.value = term;
    });

    renderDishes();

    if (options.announce !== false) {
      const found = getVisibleItems().length;
      if (!term) {
        toast("info", "Showing the full menu", "Search cleared — every dish is back on the list.");
      } else if (found) {
        toast("success", `${found} result${found > 1 ? "s" : ""} for “${term}”`, "Scroll down to see the matches.");
      } else {
        toast("error", "No results found", `Nothing matches “${term}”. Try another dish or kitchen.`);
      }
    }

    if (options.scroll !== false) scrollToSection("#dishes");
  }

  function scrollToSection(hash) {
    const target = $(hash);
    if (!target) return;
    target.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }

  /* ========================================================================
     06. CART, WISHLIST & LOCAL STORAGE
     ===================================================================== */
  const STORAGE = {
    cart: "freshbite.cart",
    wishlist: "freshbite.wishlist",
    user: "freshbite.user",     // the signed-in session: { email }
    users: "freshbite.users",   // registered demo accounts
    orders: "freshbite.orders"  // completed orders, newest first
  };

  /* Fee rules — kept here so the drawer and checkout never disagree. */
  const FEES = { freeOver: 499, delivery: 39, expressFee: 49, taxRate: 0.05 };

  /** cart = [{ id, qty }] · wishlist = [id] */
  let cart = [];
  let wishlist = [];
  let deliveryMode = "standard";

  const readStore = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : null;
      return Array.isArray(parsed) ? parsed : fallback;
    } catch (error) {
      return fallback;
    }
  };

  const writeStore = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (error) {
      /* Storage can be full or blocked (private mode) — never break the UI. */
    }
  };

  /** readStore only accepts arrays; the session is a plain object, so it needs its own reader. */
  const readObject = (key, fallback) => {
    try {
      const parsed = JSON.parse(localStorage.getItem(key));
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : fallback;
    } catch (error) {
      return fallback;
    }
  };

  function loadCart() {
    // Drop anything that no longer exists in the catalogue, and clamp quantities.
    cart = readStore(STORAGE.cart, [])
      .filter((row) => row && findItem(row.id))
      .map((row) => ({ id: Number(row.id), qty: Math.max(1, parseInt(row.qty, 10) || 1) }));
    wishlist = readStore(STORAGE.wishlist, [])
      .map(Number)
      .filter((id) => findItem(id));
  }

  function saveCart() {
    writeStore(STORAGE.cart, cart);
  }

  function saveWishlist() {
    writeStore(STORAGE.wishlist, wishlist);
  }

  const cartQty = () => cart.reduce((sum, row) => sum + row.qty, 0);

  /** Subtotal, fees, tax and grand total for the current cart. */
  function calculateCartTotal() {
    const subtotal = cart.reduce((sum, row) => {
      const item = findItem(row.id);
      return sum + (item ? item.price * row.qty : 0);
    }, 0);

    const baseDelivery = !subtotal || subtotal >= FEES.freeOver ? 0 : FEES.delivery;
    const express = deliveryMode === "express" && subtotal ? FEES.expressFee : 0;
    const delivery = baseDelivery + express;
    const taxes = Math.round(subtotal * FEES.taxRate);

    return { subtotal, delivery, express, baseDelivery, taxes, total: subtotal + delivery + taxes };
  }

  function updateCartCount() {
    const count = cartQty();
    const badge = $("#cartCount");
    const label = $("#cartCountLabel");
    if (badge) {
      badge.textContent = count;
      badge.classList.toggle("is-empty", count === 0);
      badge.classList.remove("is-bump");
      void badge.offsetWidth; // restart the animation
      badge.classList.add("is-bump");
    }
    if (label) label.textContent = `${count} item${count === 1 ? "" : "s"} in cart`;
  }

  /** Add an item, or bump its quantity when it is already in the cart. */
  function addToCart(id, quantity = 1) {
    const item = findItem(id);
    if (!item) return null;

    const existing = cart.find((row) => row.id === item.id);
    if (existing) {
      existing.qty += quantity;
    } else {
      cart.push({ id: item.id, qty: quantity });
    }

    saveCart();
    updateCartCount();
    renderCart();
    return item;
  }

  function removeFromCart(id) {
    const item = findItem(id);
    cart = cart.filter((row) => row.id !== Number(id));
    saveCart();
    updateCartCount();
    renderCart();
    if (item) toast("info", "Removed from cart", `${plain(item.name)} is no longer in your bag.`);
  }

  function increaseQuantity(id) {
    const row = cart.find((entry) => entry.id === Number(id));
    if (!row) return;
    row.qty += 1;
    saveCart();
    updateCartCount();
    renderCart();
  }

  /** Never drops below 1 — removing is an explicit action. */
  function decreaseQuantity(id) {
    const row = cart.find((entry) => entry.id === Number(id));
    if (!row) return;
    if (row.qty <= 1) {
      toast("info", "Minimum is one", "Use the bin icon to take this item out of the cart.");
      return;
    }
    row.qty -= 1;
    saveCart();
    updateCartCount();
    renderCart();
  }

  function toggleWishlist(id) {
    const item = findItem(id);
    if (!item) return;

    const at = wishlist.indexOf(item.id);
    if (at > -1) {
      wishlist.splice(at, 1);
      toast("info", "Removed from wishlist", `${plain(item.name)} is off your saved list.`);
    } else {
      wishlist.push(item.id);
      toast("success", "Added to wishlist", `${plain(item.name)} is saved for later.`);
    }

    saveWishlist();

    // Repaint just the affected hearts rather than the whole grid.
    const saved = wishlist.includes(item.id);
    $$(`[data-fav="${item.id}"]`).forEach((btn) => {
      btn.classList.toggle("is-active", saved);
      btn.setAttribute("aria-pressed", String(saved));
      const icon = $("i", btn);
      if (icon) icon.className = `fa-${saved ? "solid" : "regular"} fa-heart`;
    });

    // Keep the account panel in step with the hearts on the cards.
    renderWishlistPanel();
  }

  /** Paint the cart drawer, its totals, and the checkout panel. */
  function renderCart() {
    const list = $("#cartList");
    const totals = calculateCartTotal();

    if (list) {
      if (!cart.length) {
        list.innerHTML = `
          <li class="cart-empty">
            <span class="cart-empty__ico"><i class="fa-solid fa-bag-shopping"></i></span>
            <h3>Your cart is empty</h3>
            <p>Browse the menu and add something you fancy — it only takes a tap.</p>
            <button class="btn btn--primary btn--sm" type="button" data-cart-close data-goto="#dishes">
              <i class="fa-solid fa-utensils"></i> Browse the menu
            </button>
          </li>`;
      } else {
        list.innerHTML = cart
          .map((row) => {
            const item = findItem(row.id);
            if (!item) return "";
            return `
          <li class="cart-row">
            <img class="cart-row__img" src="${img(item.photo, 160, 160)}" alt="${esc(item.name)}" width="160" height="160" loading="lazy" />
            <div class="cart-row__body">
              <p class="cart-row__name">${esc(item.name)}</p>
              <p class="cart-row__place">${esc(item.place)}</p>
              <p class="cart-row__price">${money(item.price)} <span>each</span></p>
            </div>
            <div class="cart-row__side">
              <div class="qty" role="group" aria-label="Quantity for ${esc(item.name)}">
                <button class="qty__btn" type="button" data-dec="${item.id}" aria-label="Decrease quantity">
                  <i class="fa-solid fa-minus"></i>
                </button>
                <span class="qty__val">${row.qty}</span>
                <button class="qty__btn" type="button" data-inc="${item.id}" aria-label="Increase quantity">
                  <i class="fa-solid fa-plus"></i>
                </button>
              </div>
              <p class="cart-row__line">${money(item.price * row.qty)}</p>
              <button class="cart-row__del" type="button" data-remove="${item.id}" aria-label="Remove ${esc(item.name)}">
                <i class="fa-regular fa-trash-can"></i>
              </button>
            </div>
          </li>`;
          })
          .join("");
      }
    }

    const setText = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };

    setText("#cartSubtotal", money(totals.subtotal));
    setText("#cartDelivery", totals.delivery ? money(totals.delivery) : "FREE");
    setText("#cartTotal", money(totals.total));

    const foot = $("#cartFoot");
    if (foot) foot.hidden = cart.length === 0;

    const note = $("#cartNote");
    if (note) {
      const gap = FEES.freeOver - totals.subtotal;
      note.textContent = !cart.length
        ? ""
        : gap > 0
          ? `Add ${money(gap)} more for free delivery.`
          : "Free delivery unlocked on this order.";
    }

    renderCheckout();
  }

  /* ---- Checkout ---- */
  function renderCheckout() {
    const wrap = $("#checkoutItems");
    if (!wrap) return;

    const totals = calculateCartTotal();

    if (!cart.length) {
      wrap.innerHTML = `
        <li class="cart-empty cart-empty--flat">
          <span class="cart-empty__ico"><i class="fa-solid fa-receipt"></i></span>
          <h3>Nothing to check out yet</h3>
          <p>Add a dish to your cart and your order summary will appear here.</p>
        </li>`;
    } else {
      wrap.innerHTML = cart
        .map((row) => {
          const item = findItem(row.id);
          if (!item) return "";
          return `
        <li class="co-row">
          <img class="co-row__img" src="${img(item.photo, 160, 160)}" alt="${esc(item.name)}" width="160" height="160" loading="lazy" />
          <div class="co-row__body">
            <p class="co-row__name">${esc(item.name)}</p>
            <p class="co-row__place"><i class="fa-solid fa-shop"></i> ${esc(item.place)}</p>
            <p class="co-row__meta">
              <span class="diet diet--${item.dietaryType}">${item.dietaryType === "veg" ? "Veg" : "Non-Veg"}</span>
              <span><i class="fa-regular fa-clock"></i> ${item.deliveryTime} min</span>
            </p>
          </div>
          <div class="co-row__nums">
            <div class="qty qty--sm" role="group" aria-label="Quantity for ${esc(item.name)}">
              <button class="qty__btn" type="button" data-dec="${item.id}" aria-label="Decrease quantity">
                <i class="fa-solid fa-minus"></i>
              </button>
              <span class="qty__val">${row.qty}</span>
              <button class="qty__btn" type="button" data-inc="${item.id}" aria-label="Increase quantity">
                <i class="fa-solid fa-plus"></i>
              </button>
            </div>
            <p class="co-row__unit">${money(item.price)} each</p>
            <p class="co-row__line">${money(item.price * row.qty)}</p>
            <button class="cart-row__del" type="button" data-remove="${item.id}" aria-label="Remove ${esc(item.name)}">
              <i class="fa-regular fa-trash-can"></i>
            </button>
          </div>
        </li>`;
        })
        .join("");
    }

    const eta = cart.reduce((slowest, row) => {
      const item = findItem(row.id);
      return item ? Math.max(slowest, item.deliveryTime) : slowest;
    }, 0);

    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };

    set("#coCount", `${cartQty()} item${cartQty() === 1 ? "" : "s"}`);
    set("#coSubtotal", money(totals.subtotal));
    set("#coDelivery", totals.delivery ? money(totals.delivery) : "FREE");
    set("#coTaxes", money(totals.taxes));
    set("#coTotal", money(totals.total));
    set("#coEta", cart.length ? `${deliveryMode === "express" ? Math.max(12, eta - 8) : eta} min` : "—");

    const payBtn = $("#placeOrder");
    if (payBtn) payBtn.disabled = cart.length === 0;
  }

  /* ---- Drawer + checkout visibility ---- */
  function openCart() {
    const drawer = $("#cartDrawer");
    const backdrop = $("#backdrop");
    if (!drawer) return;
    renderCart();
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    if (backdrop) {
      backdrop.hidden = false;
      requestAnimationFrame(() => backdrop.classList.add("is-open"));
    }
    document.body.classList.add("is-locked");
  }

  function closeCart() {
    const drawer = $("#cartDrawer");
    const backdrop = $("#backdrop");
    if (!drawer) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    if (backdrop) {
      backdrop.classList.remove("is-open");
      setTimeout(() => { backdrop.hidden = true; }, 280);
    }
    document.body.classList.remove("is-locked");
  }

  /** Reveal the in-page checkout section and scroll to it. */
  function openCheckout() {
    const section = $("#checkout");
    if (!section) return;
    closeCart();
    closeDishModal();
    section.hidden = false;
    section.classList.add("is-open");
    // A previous confirmation must not hang around above a fresh order.
    if (cart.length) hideOrderSuccess();
    renderCheckout();
    // Let the section paint before scrolling, otherwise the offset is wrong.
    requestAnimationFrame(() => scrollToSection("#checkout"));
  }

  /* ---- Buy Now: add (or reuse), persist, then jump straight to checkout ---- */
  function buyNow(id) {
    const item = findItem(id);
    if (!item) return;

    const existing = cart.find((row) => row.id === item.id);
    if (!existing) addToCart(item.id, 1);

    saveCart();
    updateCartCount();
    openCheckout();
    toast("success", "Buy Now", `${plain(item.name)} is ready at checkout.`);
  }

  /* ========================================================================
     06c. PRODUCT DETAILS MODAL
     --------------------------------------------------------------------
     Reads the selected dish straight out of FOOD_ITEMS and reuses the
     existing [data-add] / [data-buy] / [data-fav] hooks, so the single
     delegated listener below drives everything inside it too.
     ===================================================================== */
  let lastDishTrigger = null;

  function dishModalMarkup(dish) {
    const saved = wishlist.includes(dish.id);
    const dietLabel = dish.dietaryType === "veg" ? "Pure Veg" : "Non-Veg";
    const off = dish.was > dish.price ? Math.round(((dish.was - dish.price) / dish.was) * 100) : 0;

    return `
      <div class="dish-modal__media">
        <img src="${img(dish.photo, 900, 660)}" alt="${esc(dish.name)}" width="900" height="660" />
        ${dish.badge ? `<div class="card__badges"><span class="badge ${dish.badge.type}">${dish.badge.text}</span></div>` : ""}
        <button class="card__fav${saved ? " is-active" : ""}" type="button" data-fav="${dish.id}"
                aria-label="Save ${esc(dish.name)}" aria-pressed="${saved}">
          <i class="fa-${saved ? "solid" : "regular"} fa-heart"></i>
        </button>
        <span class="card__time"><i class="fa-regular fa-clock"></i> ${dish.deliveryTime} min</span>
      </div>

      <div class="dish-modal__body">
        <p class="dish-modal__place"><i class="fa-solid fa-shop"></i> ${esc(dish.place)}</p>
        <h2 class="dish-modal__title" id="dishModalTitle">
          <span class="veg-dot ${dish.veg ? "" : "veg-dot--nonveg"}" aria-hidden="true"></span>
          ${esc(dish.name)}
        </h2>

        <div class="dish-modal__meta">
          <span class="rating"><i class="fa-solid fa-star"></i> ${dish.rating}</span>
          <span class="diet diet--${dish.dietaryType}">
            <i class="fa-solid fa-${dish.dietaryType === "veg" ? "leaf" : "drumstick-bite"}"></i> ${dietLabel}
          </span>
          ${dish.glutenFree ? `<span class="diet diet--gf"><i class="fa-solid fa-wheat-awn-circle-exclamation"></i> Gluten-Free</span>` : ""}
          <span class="diet diet--cat">${dish.category}</span>
          <span class="dish-modal__time"><i class="fa-regular fa-clock"></i> ${dish.deliveryTime} min delivery</span>
        </div>

        <p class="dish-modal__desc">${esc(dish.desc)}</p>

        <div class="dish-modal__price">
          <span class="price"><strong>${money(dish.price)}</strong><s>${money(dish.was)}</s></span>
          ${off ? `<span class="dish-modal__off">${off}% OFF</span>` : ""}
        </div>

        <div class="dish-modal__ing">
          <h3><i class="fa-solid fa-mortar-pestle"></i> Ingredients</h3>
          <ul>${dish.ingredients.map((one) => `<li>${esc(one)}</li>`).join("")}</ul>
        </div>

        <div class="dish-modal__actions">
          <button class="btn btn--outline" type="button" data-add="${dish.id}">
            <i class="fa-solid fa-cart-plus"></i> Add to Cart
          </button>
          <button class="btn btn--primary" type="button" data-buy="${dish.id}">
            <i class="fa-solid fa-bolt"></i> Buy Now
          </button>
        </div>
      </div>`;
  }

  function openDishModal(id, trigger) {
    const dish = findItem(id);
    const modal = $("#dishModal");
    const body = $("#dishModalBody");
    if (!dish || !modal || !body) return;

    body.innerHTML = dishModalMarkup(dish);
    lastDishTrigger = trigger || null;

    closeCart();
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => modal.classList.add("is-open"));
    document.body.classList.add("is-locked");

    const close = $("[data-dish-close]", modal);
    if (close) setTimeout(() => close.focus(), 120);
  }

  function closeDishModal() {
    const modal = $("#dishModal");
    if (!modal || modal.hidden) return;

    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    setTimeout(() => { modal.hidden = true; }, 240);

    const auth = $("#authModal");
    // The sign-in dialog may have opened on top, so only unlock if it is closed.
    if (!auth || auth.hidden) document.body.classList.remove("is-locked");

    if (lastDishTrigger && document.contains(lastDishTrigger)) lastDishTrigger.focus();
    lastDishTrigger = null;
  }

  /* ========================================================================
     06b. DELEGATED ACTIONS (one listener for the whole document)
     ===================================================================== */
  function initActions() {
    document.addEventListener("click", (event) => {
      const target = event.target;

      // --- Cart: add ---
      const addBtn = target.closest("[data-add]");
      if (addBtn) {
        const item = addToCart(addBtn.dataset.add, 1);
        if (item) toast("success", "Added to cart", `${plain(item.name)} added to cart.`);
        return;
      }

      // --- Cart: buy now ---
      const buyBtn = target.closest("[data-buy]");
      if (buyBtn) {
        buyNow(buyBtn.dataset.buy);
        return;
      }

      // --- Product details ---
      const detailsBtn = target.closest("[data-details]");
      if (detailsBtn) {
        openDishModal(detailsBtn.dataset.details, detailsBtn);
        return;
      }

      // Close button, or a click on the dimmed area around the panel.
      if (target.closest("[data-dish-close]") || target.id === "dishModal") {
        closeDishModal();
        return;
      }

      // --- Cart: quantity and removal ---
      const incBtn = target.closest("[data-inc]");
      if (incBtn) {
        increaseQuantity(incBtn.dataset.inc);
        return;
      }

      const decBtn = target.closest("[data-dec]");
      if (decBtn) {
        decreaseQuantity(decBtn.dataset.dec);
        return;
      }

      const delBtn = target.closest("[data-remove]");
      if (delBtn) {
        removeFromCart(delBtn.dataset.remove);
        return;
      }

      // --- Wishlist ---
      const fav = target.closest("[data-fav]");
      if (fav) {
        toggleWishlist(fav.dataset.fav);
        return;
      }

      // --- Drawer controls ---
      if (target.closest("[data-cart-close]")) {
        const goto = target.closest("[data-cart-close]").dataset.goto;
        closeCart();
        if (goto) scrollToSection(goto);
        return;
      }

      if (target.closest("[data-checkout-open]")) {
        openCheckout();
        return;
      }

      // --- Category chips ---
      const catBtn = target.closest("[data-category]");
      if (catBtn) {
        setCategory(catBtn.dataset.category);
        return;
      }

      // --- Category tiles / hero trending chips ---
      const tagBtn = target.closest("[data-tag]");
      if (tagBtn) {
        const tag = tagBtn.dataset.tag;
        const alias = TAG_ALIASES[tag];

        // Filter by category when the tag is a real category, otherwise search it.
        if (FOOD_CATEGORIES.includes(tag)) {
          setCategory(tag);
          toast("info", `${tag} it is`, "Showing every dish in that category.");
        } else if (alias && alias.category) {
          // Coffee → the Beverages category it actually lives in.
          setCategory(alias.category, { clearSearch: true });
          toast("info", `${tag} it is`, `Showing everything under ${alias.category}.`);
        } else if (alias && alias.search) {
          // Sushi → a keyword search across every category.
          setCategory("All", { clearSearch: true, scroll: false, render: false });
          handleSearch(alias.search);
        } else {
          handleSearch(tag);
        }
        return;
      }

      // --- Account: tab switching and shortcuts ---
      const accTab = target.closest("[data-account-tab]");
      if (accTab) {
        setAccountTab(accTab.dataset.accountTab);
        return;
      }

      const accOpen = target.closest("[data-account-open]");
      if (accOpen) {
        openAccount(accOpen.dataset.accountOpen);
        return;
      }

      // --- Auth modal: login/register tabs and password visibility ---
      const authTab = target.closest("[data-auth-tab]");
      if (authTab) {
        setAuthTab(authTab.dataset.authTab);
        return;
      }

      const pwBtn = target.closest("[data-pw-toggle]");
      if (pwBtn) {
        togglePassword(pwBtn);
        return;
      }

      // --- Order history: reorder a past order ---
      const again = target.closest("[data-order-again]");
      if (again) {
        reorder(again.dataset.orderAgain);
        return;
      }

      // --- Saved addresses ---
      const useAddr = target.closest("[data-address-use]");
      if (useAddr) {
        useAddress(useAddr.dataset.addressUse);
        return;
      }

      const delAddr = target.closest("[data-address-remove]");
      if (delAddr) {
        removeAddress(delAddr.dataset.addressRemove);
        return;
      }

      // --- Informational buttons ---
      const notify = target.closest("[data-notify]");
      if (notify) {
        toast("info", "Coming soon", notify.dataset.notify);
      }
    });

    // Image safety net for the corrected dish photos. `error` does not bubble
    // from <img>, so this listens in the capture phase.
    document.addEventListener(
      "error",
      (event) => {
        const el = event.target;
        if (!el || el.tagName !== "IMG") return;
        const next = PHOTO_FALLBACKS.get(el.src);
        if (next) el.src = next;
      },
      true
    );

    // Cart button now opens the real drawer.
    const cartBtn = $("#cartBtn");
    if (cartBtn) cartBtn.addEventListener("click", openCart);

    const cartClose = $("#cartClose");
    if (cartClose) cartClose.addEventListener("click", closeCart);

    // Esc closes the dish details, then the sign-in dialog, then the drawer.
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      const dish = $("#dishModal");
      if (dish && !dish.hidden) {
        closeDishModal();
        return;
      }
      const modal = $("#authModal");
      if (modal && !modal.hidden) {
        closeAuth();
        return;
      }
      const drawer = $("#cartDrawer");
      if (drawer && drawer.classList.contains("is-open")) closeCart();
    });

    // Backdrop closes the drawer too (the mobile menu binds its own handler).
    const backdrop = $("#backdrop");
    if (backdrop) backdrop.addEventListener("click", closeCart);

    // Header + mobile account button: the account panel when signed in, otherwise sign-in.
    [$("#loginBtn"), $("#mobileLogin")].forEach((btn) => {
      if (!btn) return;
      btn.addEventListener("click", () => {
        // The slide-in menu owns its own close logic, so reuse its button.
        const menu = $("#mobileMenu");
        const menuClose = $("#menuClose");
        if (menu && menu.classList.contains("is-open") && menuClose) menuClose.click();

        if (currentUser()) openAccount("profile");
        else openAuth("login");
      });
    });

    const locationBtn = $("#locationBtn");
    if (locationBtn) {
      locationBtn.addEventListener("click", () => {
        toast("info", "Delivering to Koramangala", "Location switching arrives with the next update.");
      });
    }

    const heroForm = $("#heroSearchForm");
    if (heroForm) {
      heroForm.addEventListener("submit", (event) => {
        event.preventDefault();
        const query = $("#heroQuery");
        handleSearch(query ? query.value : "");
      });
    }

    // Delivery speed + fake order placement.
    const speed = $("#coSpeed");
    if (speed) {
      speed.addEventListener("change", (event) => {
        const choice = event.target.closest("input[name='coSpeed']");
        if (!choice) return;
        deliveryMode = choice.value;
        renderCheckout();
      });
    }

    const placeOrder = $("#placeOrder");
    if (placeOrder) placeOrder.addEventListener("click", placeOrderFlow);
  }

  /* ========================================================================
     07. SEARCH, CATEGORY, DIETARY & SORT CONTROLS
     ===================================================================== */
  function setCategory(name, options = {}) {
    menuState.category = FOOD_CATEGORIES.includes(name) ? name : "All";

    // Tile clicks start a fresh view, so a stale search term must not survive.
    if (options.clearSearch) {
      menuState.search = "";
      [$("#dishSearch"), $("#heroQuery"), $("#headerSearchInput")].forEach((input) => {
        if (input) input.value = "";
      });
    }

    renderCategoryChips();
    if (options.render !== false) renderDishes();
    if (options.scroll !== false) scrollToSection("#dishes");
  }

  function initFilters() {
    // Existing dietary chips — untouched behaviour, now feeding the shared pipeline.
    const filters = $("#dishFilters");
    if (filters) {
      filters.addEventListener("click", (event) => {
        const btn = event.target.closest("[data-filter]");
        if (!btn) return;

        $$("[data-filter]", filters).forEach((chip) => {
          const active = chip === btn;
          chip.classList.toggle("is-active", active);
          chip.setAttribute("aria-selected", String(active));
        });

        menuState.dietary = btn.dataset.filter;
        renderDishes();
      });
    }

    // Live search in the menu toolbar.
    const search = $("#dishSearch");
    if (search) {
      search.addEventListener(
        "input",
        debounce(() => handleSearch(search.value, { announce: false, scroll: false }), 200)
      );
      search.addEventListener("search", () =>
        handleSearch(search.value, { announce: false, scroll: false })
      );
    }

    const searchForm = $("#dishSearchForm");
    if (searchForm) {
      searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        handleSearch(search ? search.value : "", { scroll: false });
      });
    }

    // Sorting.
    const sort = $("#dishSort");
    if (sort) {
      sort.addEventListener("change", () => {
        menuState.sort = sort.value;
        renderDishes();
      });
    }

    // "Clear filters" inside the no-results state.
    const grid = $("#dishGrid");
    if (grid) {
      grid.addEventListener("click", (event) => {
        if (!event.target.closest("#clearFilters")) return;
        menuState.search = "";
        menuState.category = "All";
        menuState.dietary = "all";
        if (search) search.value = "";
        if (sort) sort.value = menuState.sort;

        $$("[data-filter]", filters || document).forEach((chip) => {
          const isAll = chip.dataset.filter === "all";
          chip.classList.toggle("is-active", isAll);
          chip.setAttribute("aria-selected", String(isAll));
        });

        renderCategoryChips();
        renderDishes();
        toast("info", "Filters cleared", "Showing the full FreshBite menu again.");
      });
    }
  }

  /* ========================================================================
     07b. RESTAURANT FILTERS (cuisine · rating · price)
     ===================================================================== */
  function resetRestaurantFilters(options = {}) {
    restState.cuisine = "all";
    restState.rating = "all";
    restState.price = "all";

    const cuisine = $("#restCuisine");
    const rating = $("#restRating");
    const price = $("#restPrice");
    if (cuisine) cuisine.value = "all";
    if (rating) rating.value = "all";
    if (price) price.value = "all";

    renderRestaurants();
    if (options.announce !== false) {
      toast("info", "Filters reset", "Showing every FreshBite kitchen again.");
    }
  }

  function initRestaurantFilters() {
    // The cuisine list is derived from the restaurant data, not hard-coded.
    renderCuisineOptions();

    const bind = (selector, key) => {
      const select = $(selector);
      if (!select) return;
      select.addEventListener("change", () => {
        restState[key] = select.value;
        renderRestaurants();
      });
    };

    bind("#restCuisine", "cuisine");
    bind("#restRating", "rating");
    bind("#restPrice", "price");

    const reset = $("#restReset");
    if (reset) reset.addEventListener("click", () => resetRestaurantFilters());

    // "Reset filters" inside the no-results state.
    const grid = $("#restaurantGrid");
    if (grid) {
      grid.addEventListener("click", (event) => {
        if (event.target.closest("#clearRestFilters")) resetRestaurantFilters();
      });
    }
  }

  /* ========================================================================
     07c. CONTACT FORM (front-end validation only — nothing is sent)
     ===================================================================== */
  function initContactForm() {
    const form = $("#contactForm");
    if (!form) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      const name = val("contactName");
      const email = val("contactEmail");
      const message = val("contactMessage");

      let ok = setError("contactName", name.length >= 2 ? "" : "Please tell us your name.");
      ok = setError("contactEmail", validEmail(email) ? "" : "That email does not look quite right.") && ok;
      ok = setError("contactMessage", message.length >= 10 ? "" : "Please add at least 10 characters.") && ok;

      if (!ok) {
        toast("error", "Check the form", "A couple of fields still need your attention.");
        return;
      }

      form.reset();
      clearErrors(form);
      toast("success", "Message sent", `Thanks ${name.split(" ")[0]} — we will reply within 24 hours.`);
    });

    // Typing clears the error on that field, matching the auth forms.
    $$(".input", form).forEach((input) => {
      input.addEventListener("input", () => {
        input.classList.remove("is-invalid");
        const box = $(`#${input.id}Err`);
        if (box) box.textContent = "";
      });
    });
  }

  /* ========================================================================
     08. CATEGORY RAIL CONTROLS
     ===================================================================== */
  function initRails() {
    $$("[data-rail-prev], [data-rail-next]").forEach((btn) => {
      const id = btn.dataset.railPrev || btn.dataset.railNext;
      const rail = document.getElementById(id);
      if (!rail) return;
      const direction = btn.dataset.railPrev ? -1 : 1;

      btn.addEventListener("click", () => {
        rail.scrollBy({
          left: direction * Math.max(rail.clientWidth * 0.8, 240),
          behavior: prefersReducedMotion() ? "auto" : "smooth"
        });
      });
    });
  }

  /* ========================================================================
     09. TESTIMONIAL SLIDER
     ===================================================================== */
  function initSlider() {
    const track = $("#testimonialTrack");
    const dotsWrap = $("#testimonialDots");
    const prev = $("#testimonialPrev");
    const next = $("#testimonialNext");
    if (!track || !track.children.length) return;

    let index = 0;
    let timer = null;

    const perView = () => {
      if (window.innerWidth <= 640) return 1;
      if (window.innerWidth <= 1024) return 2;
      return 3;
    };

    const maxIndex = () => Math.max(0, track.children.length - perView());

    const update = () => {
      index = Math.min(index, maxIndex());
      const card = track.children[0];
      const gap = parseFloat(getComputedStyle(track).columnGap) || 24;
      const step = card.getBoundingClientRect().width + gap;
      track.style.transform = `translateX(-${index * step}px)`;

      $$("button", dotsWrap || document.createElement("div")).forEach((dot, i) => {
        dot.classList.toggle("is-active", i === index);
      });
    };

    const buildDots = () => {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = "";
      for (let i = 0; i <= maxIndex(); i += 1) {
        const dot = document.createElement("button");
        dot.type = "button";
        dot.setAttribute("aria-label", `Go to review group ${i + 1}`);
        dot.addEventListener("click", () => {
          index = i;
          update();
        });
        dotsWrap.appendChild(dot);
      }
    };

    const go = (delta) => {
      const limit = maxIndex();
      index += delta;
      if (index < 0) index = limit;
      if (index > limit) index = 0;
      update();
    };

    if (prev) prev.addEventListener("click", () => { go(-1); restart(); });
    if (next) next.addEventListener("click", () => { go(1); restart(); });

    const start = () => {
      if (prefersReducedMotion()) return;
      timer = setInterval(() => go(1), 6000);
    };
    const stop = () => clearInterval(timer);
    const restart = () => { stop(); start(); };

    const slider = track.closest(".testimonials");
    if (slider) {
      slider.addEventListener("mouseenter", stop);
      slider.addEventListener("mouseleave", start);
      slider.addEventListener("focusin", stop);
      slider.addEventListener("focusout", start);
    }

    window.addEventListener("resize", debounce(() => { buildDots(); update(); }, 200));

    buildDots();
    update();
    start();
  }

  /* ========================================================================
     10. COUNTERS & SCROLL REVEAL
     ===================================================================== */
  function animateCounter(el) {
    const target = parseFloat(el.dataset.count);
    const decimals = parseInt(el.dataset.decimals || "0", 10);
    const suffix = el.dataset.suffix || "";
    if (Number.isNaN(target)) return;

    if (prefersReducedMotion()) {
      el.textContent = target.toFixed(decimals) + suffix;
      return;
    }

    const duration = 1600;
    const startTime = performance.now();

    const tick = (now) => {
      const progress = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (progress < 1) requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  }

  function initCounters() {
    const counters = $$("[data-count]");
    if (!counters.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          animateCounter(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.4 }
    );

    counters.forEach((el) => observer.observe(el));
  }

  let revealObserver = null;

  function revealAll(scope = document) {
    const items = $$(".reveal:not(.is-visible)", scope);
    if (!items.length) return;

    if (prefersReducedMotion()) {
      items.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    if (!revealObserver) {
      revealObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add("is-visible");
            revealObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
      );
    }

    items.forEach((el, i) => {
      // Stagger siblings for a gentle cascade.
      el.style.transitionDelay = `${Math.min(i % 6, 5) * 70}ms`;
      revealObserver.observe(el);
    });
  }

  /* ========================================================================
     11. RIPPLE EFFECT
     ===================================================================== */
  function initRipple() {
    document.addEventListener("click", (event) => {
      const btn = event.target.closest(".btn");
      if (!btn || prefersReducedMotion()) return;

      const rect = btn.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement("span");
      ripple.className = "ripple";
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 620);
    });
  }

  /* ========================================================================
     12. CLIPBOARD & OFFER COUNTDOWN
     ===================================================================== */
  function initClipboard() {
    document.addEventListener("click", (event) => {
      const btn = event.target.closest("[data-copy]");
      if (!btn) return;

      const code = btn.dataset.copy;
      const done = () => toast("success", "Coupon copied", `Use ${code} at checkout to claim the deal.`);
      const fail = () => toast("info", `Your code is ${code}`, "Copy it manually — the clipboard is blocked here.");

      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(code).then(done).catch(fail);
      } else {
        const helper = document.createElement("textarea");
        helper.value = code;
        helper.setAttribute("readonly", "");
        helper.style.position = "fixed";
        helper.style.opacity = "0";
        document.body.appendChild(helper);
        helper.select();
        try {
          document.execCommand("copy");
          done();
        } catch (error) {
          fail();
        }
        helper.remove();
      }
    });
  }

  function initCountdown() {
    const el = $("#offerCountdown");
    if (!el) return;

    const tick = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(24, 0, 0, 0);

      const diff = midnight - now;
      const hours = String(Math.floor(diff / 3600000)).padStart(2, "0");
      const minutes = String(Math.floor((diff % 3600000) / 60000)).padStart(2, "0");
      const seconds = String(Math.floor((diff % 60000) / 1000)).padStart(2, "0");

      el.textContent = `${hours}:${minutes}:${seconds}`;
    };

    tick();
    setInterval(tick, 1000);
  }

  /* ========================================================================
     13. NEWSLETTER FORM
     ===================================================================== */
  function initNewsletter() {
    const form = $("#newsletterForm");
    const input = $("#newsletterEmail");
    const msg = $("#newsletterMsg");
    if (!form || !input || !msg) return;

    const pattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const value = input.value.trim();

      if (!value) {
        input.classList.add("is-invalid");
        msg.textContent = "Please enter your email address.";
        msg.className = "form__msg is-error";
        input.focus();
        return;
      }

      if (!pattern.test(value)) {
        input.classList.add("is-invalid");
        msg.textContent = "That email does not look quite right.";
        msg.className = "form__msg is-error";
        input.focus();
        return;
      }

      input.classList.remove("is-invalid");
      msg.textContent = "You are on the list. Check your inbox on Friday.";
      msg.className = "form__msg is-ok";
      form.reset();
      toast("success", "Subscribed", "Weekly deals are heading to your inbox.");
    });

    input.addEventListener("input", () => {
      input.classList.remove("is-invalid");
      msg.textContent = "";
      msg.className = "form__msg";
    });
  }

  /* ========================================================================
     14. MISC
     ===================================================================== */
  function initMisc() {
    const topbar = $("#topbar");
    const topbarClose = $("#topbarClose");
    if (topbar && topbarClose) {
      topbarClose.addEventListener("click", () => topbar.classList.add("is-hidden"));
    }

    const year = $("#year");
    if (year) year.textContent = new Date().getFullYear();
  }

  /* ========================================================================
     15. ACCOUNTS: AUTH, PROFILE, ADDRESSES & ORDER HISTORY
     --------------------------------------------------------------------
     Everything here is a front-end simulation persisted in localStorage.
     There is no server, so "passwords" are only lightly obfuscated — this
     is a demo account system, never a secure one.
     ===================================================================== */

  /** users = [{ id, name, email, phone, pass, joined, addresses[] }] */
  let users = [];
  let session = null;          // { email } of whoever is signed in
  let orders = [];             // newest first
  let pendingAfterAuth = null; // e.g. "checkout" when Place Order triggered the login

  /* ---- Persistence ---- */
  function loadAccount() {
    users = readStore(STORAGE.users, []).filter((user) => user && user.email);
    orders = readStore(STORAGE.orders, []).filter((order) => order && order.id);
    const stored = readObject(STORAGE.user, null);
    // Only trust the session if that account still exists.
    session = stored && users.some((user) => user.email === stored.email) ? stored : null;
  }

  const saveUsers = () => writeStore(STORAGE.users, users);
  const saveOrders = () => writeStore(STORAGE.orders, orders);
  const saveSession = () => writeStore(STORAGE.user, session);

  /** The signed-in user object, or null. */
  const currentUser = () =>
    (session && users.find((user) => user.email === session.email)) || null;

  const myOrders = () => {
    const user = currentUser();
    return user ? orders.filter((order) => order.email === user.email) : [];
  };

  /**
   * djb2 digest. This only stops a casual glance at localStorage — it is not
   * password security, and it is not pretending to be.
   */
  function hashPassword(value) {
    let hash = 5381;
    for (let i = 0; i < value.length; i += 1) {
      hash = ((hash << 5) + hash + value.charCodeAt(i)) >>> 0;
    }
    return `fb${hash.toString(36)}`;
  }

  const uid = (prefix) =>
    `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`.toUpperCase();

  /* ---- Validation helpers ---- */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const digitsOf = (value) => String(value).replace(/\D/g, "");
  const validEmail = (value) => EMAIL_RE.test(String(value).trim());
  const validPhone = (value) => {
    const digits = digitsOf(value);
    return digits.length >= 10 && digits.length <= 13;
  };

  /** Show or clear the message under a field, and flag the input. */
  function setError(inputId, message) {
    const input = $(`#${inputId}`);
    const box = $(`#${inputId}Err`);
    if (input) input.classList.toggle("is-invalid", Boolean(message));
    if (box) box.textContent = message || "";
    return !message;
  }

  const clearErrors = (form) => {
    if (!form) return;
    $$(".form__err", form).forEach((el) => { el.textContent = ""; });
    $$(".input", form).forEach((el) => el.classList.remove("is-invalid"));
  };

  const val = (id) => {
    const el = $(`#${id}`);
    return el ? el.value.trim() : "";
  };

  /* ---- Auth modal ---- */
  function openAuth(mode = "login", intro) {
    const modal = $("#authModal");
    if (!modal) return;

    const note = $("#authIntro");
    if (note) {
      note.textContent = intro || "Sign in to track orders, save addresses and keep your wishlist.";
    }

    setAuthTab(mode);
    closeCart();
    modal.hidden = false;
    modal.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => modal.classList.add("is-open"));
    document.body.classList.add("is-locked");

    const first = $(mode === "register" ? "#regName" : "#loginEmail");
    if (first) setTimeout(() => first.focus(), 120);
  }

  function closeAuth() {
    const modal = $("#authModal");
    if (!modal) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    setTimeout(() => { modal.hidden = true; }, 240);
    document.body.classList.remove("is-locked");
    pendingAfterAuth = null;
  }

  function setAuthTab(mode) {
    const isRegister = mode === "register";
    const loginForm = $("#loginForm");
    const registerForm = $("#registerForm");
    if (!loginForm || !registerForm) return;

    loginForm.hidden = isRegister;
    registerForm.hidden = !isRegister;
    clearErrors(loginForm);
    clearErrors(registerForm);

    $$("[data-auth-tab].authtab").forEach((tab) => {
      const active = (tab.dataset.authTab === "register") === isRegister;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });

    const title = $("#authTitle");
    if (title) title.textContent = isRegister ? "Create your account" : "Welcome to FreshBite";
  }

  /** Eye icon on password fields. */
  function togglePassword(btn) {
    const input = $(`#${btn.dataset.pwToggle}`);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.setAttribute("aria-label", show ? "Hide password" : "Show password");
    const icon = $("i", btn);
    if (icon) icon.className = `fa-regular fa-eye${show ? "-slash" : ""}`;
  }

  /* ---- Register / login / logout ---- */
  function handleRegister(event) {
    event.preventDefault();

    const name = val("regName");
    const email = val("regEmail").toLowerCase();
    const phone = val("regPhone");
    const pass = val("regPassword");
    const confirm = val("regConfirm");

    let ok = setError("regName", name.length >= 2 ? "" : "Please enter your full name.");
    ok = setError("regEmail",
      !validEmail(email) ? "That email does not look quite right."
        : users.some((user) => user.email === email) ? "This email is already registered — log in instead."
          : "") && ok;
    ok = setError("regPhone", validPhone(phone) ? "" : "Enter a valid phone number (at least 10 digits).") && ok;
    ok = setError("regPassword", pass.length >= 6 ? "" : "Use at least 6 characters.") && ok;
    ok = setError("regConfirm", confirm === pass ? "" : "Both passwords must match.") && ok;
    if (!ok) return;

    const user = {
      id: uid("U"),
      name,
      email,
      phone,
      pass: hashPassword(pass),
      joined: new Date().toISOString(),
      addresses: []
    };

    users.push(user);
    saveUsers();
    signIn(user, `Welcome aboard, ${name.split(" ")[0]}!`);
    event.target.reset();
  }

  function handleLogin(event) {
    event.preventDefault();

    const email = val("loginEmail").toLowerCase();
    const pass = val("loginPassword");

    let ok = setError("loginEmail", validEmail(email) ? "" : "Enter the email you registered with.");
    ok = setError("loginPassword", pass ? "" : "Please enter your password.") && ok;
    if (!ok) return;

    const user = users.find((entry) => entry.email === email);
    if (!user) {
      setError("loginEmail", "No account found for this email. Register first.");
      return;
    }
    if (user.pass !== hashPassword(pass)) {
      setError("loginPassword", "That password does not match our records.");
      return;
    }

    signIn(user, `Welcome back, ${user.name.split(" ")[0]}!`);
    event.target.reset();
  }

  /** Shared tail of register + login. */
  function signIn(user, greeting) {
    session = { email: user.email };
    saveSession();

    const next = pendingAfterAuth;
    closeAuth();
    renderAuthState();
    prefillCheckout(user);
    toast("success", greeting, "Your cart, wishlist and orders now travel with this account.");

    if (next === "checkout") placeOrderFlow();
    else openAccount("profile");
  }

  function logout() {
    const user = currentUser();
    session = null;
    saveSession();
    renderAuthState();
    closeAccount();
    toast("info", "Logged out", user ? `See you soon, ${user.name.split(" ")[0]}.` : "You are signed out.");
  }

  /* ---- Header + section state ---- */
  function renderAuthState() {
    const user = currentUser();
    const firstName = user ? user.name.split(" ")[0] : "";

    const label = $("#loginBtnLabel");
    if (label) label.textContent = user ? firstName : "Login";
    const icon = $("#loginBtnIcon");
    if (icon) icon.className = `fa-${user ? "solid fa-circle-user" : "regular fa-user"}`;

    const mLabel = $("#mobileLoginLabel");
    if (mLabel) mLabel.textContent = user ? `My account (${firstName})` : "Login";
    const mIcon = $("#mobileLoginIcon");
    if (mIcon) mIcon.className = `fa-${user ? "solid fa-circle-user" : "regular fa-user"}`;

    const btn = $("#loginBtn");
    if (btn) btn.setAttribute("aria-label", user ? `My account, signed in as ${user.name}` : "Login or register");

    if (user) renderAccount();
    else closeAccount();
  }

  function openAccount(tab = "profile") {
    const user = currentUser();
    if (!user) {
      openAuth("login", "Log in to see your profile, addresses and order history.");
      return;
    }

    const section = $("#account");
    if (!section) return;

    closeCart();
    section.hidden = false;
    section.classList.add("is-open");
    renderAccount();
    setAccountTab(tab);
    requestAnimationFrame(() => scrollToSection("#account"));
  }

  function closeAccount() {
    const section = $("#account");
    if (!section) return;
    section.hidden = true;
    section.classList.remove("is-open");
  }

  function setAccountTab(name) {
    const tabs = { profile: "panelProfile", orders: "panelOrders", addresses: "panelAddresses", wishlist: "panelWishlist" };
    const panelId = tabs[name] ? name : "profile";

    Object.keys(tabs).forEach((key) => {
      const panel = $(`#${tabs[key]}`);
      if (panel) panel.hidden = key !== panelId;
    });

    $$("[data-account-tab]").forEach((tab) => {
      const active = tab.dataset.accountTab === panelId;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  }

  /* ---- Account rendering ---- */
  function renderAccount() {
    const user = currentUser();
    if (!user) return;

    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };

    const initials = user.name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");

    set("#accountAvatar", initials || "FB");
    set("#accountName", user.name);
    set("#accountEmail", user.email);
    set("#accountSince", `Member since ${formatDate(user.joined, { month: "long", year: "numeric" })}`);

    const mine = myOrders();
    const spent = mine.reduce((sum, order) => sum + order.total, 0);
    set("#statOrders", mine.length);
    set("#statSpent", money(spent));
    set("#statSaved", wishlist.length);
    set("#ordersBadge", mine.length);
    set("#addressBadge", (user.addresses || []).length);
    set("#wishlistBadge", wishlist.length);

    const nameInput = $("#profileName");
    const phoneInput = $("#profilePhone");
    const emailInput = $("#profileEmail");
    if (nameInput && document.activeElement !== nameInput) nameInput.value = user.name;
    if (phoneInput && document.activeElement !== phoneInput) phoneInput.value = user.phone;
    if (emailInput) emailInput.value = user.email;

    renderOrders();
    renderAddresses();
    renderWishlistPanel();
  }

  const formatDate = (iso, options) =>
    new Date(iso).toLocaleDateString("en-IN", options || { day: "numeric", month: "short", year: "numeric" });

  const formatTime = (iso) =>
    new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

  /** Orders age into their next stage, so history feels alive on a static site. */
  function orderStage(order) {
    const minutes = (Date.now() - new Date(order.placedAt).getTime()) / 60000;
    if (minutes < 10) return { label: "Preparing", icon: "fa-utensils", tone: "warm" };
    if (minutes < order.eta + 10) return { label: "On the way", icon: "fa-motorcycle", tone: "live" };
    return { label: "Delivered", icon: "fa-circle-check", tone: "done" };
  }

  function renderOrders() {
    const list = $("#ordersList");
    if (!list) return;

    const mine = myOrders();
    if (!mine.length) {
      list.innerHTML = `
        <li class="accempty">
          <span class="accempty__ico"><i class="fa-solid fa-receipt"></i></span>
          <h3>No orders yet</h3>
          <p>Once you place an order it will appear here with its full receipt.</p>
          <button class="btn btn--primary btn--sm" type="button" data-cart-close data-goto="#dishes">
            <i class="fa-solid fa-utensils"></i> Browse the menu
          </button>
        </li>`;
      return;
    }

    list.innerHTML = mine
      .map((order) => {
        const stage = orderStage(order);
        const thumbs = order.items
          .slice(0, 4)
          .map((row) => `<img src="${img(row.photo, 120, 120)}" alt="${esc(row.name)}" width="120" height="120" loading="lazy" />`)
          .join("");
        const names = order.items.map((row) => `${esc(row.name)} × ${row.qty}`).join(", ");

        return `
        <li class="order">
          <div class="order__head">
            <div>
              <p class="order__id">${esc(order.id)}</p>
              <p class="order__when">${formatDate(order.placedAt)} · ${formatTime(order.placedAt)}</p>
            </div>
            <span class="order__status order__status--${stage.tone}">
              <i class="fa-solid ${stage.icon}"></i> ${stage.label}
            </span>
          </div>

          <div class="order__body">
            <div class="order__thumbs">${thumbs}</div>
            <div class="order__info">
              <p class="order__items">${names}</p>
              <p class="order__meta">
                <span><i class="fa-solid fa-location-dot"></i> ${esc(order.address.line)}, ${esc(order.address.city)}</span>
                <span><i class="fa-solid fa-${order.payment === "cod" ? "indian-rupee-sign" : order.payment === "card" ? "credit-card" : "mobile-screen-button"}"></i> ${esc(order.paymentLabel)}</span>
              </p>
            </div>
          </div>

          <div class="order__foot">
            <dl class="order__totals">
              <div><dt>Items</dt><dd>${order.qty}</dd></div>
              <div><dt>Subtotal</dt><dd>${money(order.subtotal)}</dd></div>
              <div><dt>Delivery</dt><dd>${order.delivery ? money(order.delivery) : "FREE"}</dd></div>
              <div><dt>Taxes</dt><dd>${money(order.taxes)}</dd></div>
              <div class="order__totals-grand"><dt>Total</dt><dd>${money(order.total)}</dd></div>
            </dl>
            <button class="btn btn--outline btn--sm" type="button" data-order-again="${esc(order.id)}">
              <i class="fa-solid fa-rotate-right"></i> Reorder
            </button>
          </div>
        </li>`;
      })
      .join("");
  }

  function renderAddresses() {
    const list = $("#addressList");
    const user = currentUser();
    if (!list || !user) return;

    const saved = user.addresses || [];
    if (!saved.length) {
      list.innerHTML = `
        <li class="accempty">
          <span class="accempty__ico"><i class="fa-solid fa-location-dot"></i></span>
          <h3>No saved addresses</h3>
          <p>Save one above and it will drop straight into checkout next time.</p>
        </li>`;
      return;
    }

    list.innerHTML = saved
      .map(
        (addr) => `
      <li class="address">
        <span class="address__ico" aria-hidden="true"><i class="fa-solid fa-location-dot"></i></span>
        <div class="address__body">
          <p class="address__label">${esc(addr.label)}</p>
          <p class="address__line">${esc(addr.line)}, ${esc(addr.city)} ${esc(addr.pin)}</p>
          <p class="address__phone"><i class="fa-solid fa-phone"></i> ${esc(addr.phone)}</p>
        </div>
        <div class="address__actions">
          <button class="btn btn--outline btn--sm" type="button" data-address-use="${esc(addr.id)}">
            <i class="fa-solid fa-truck-fast"></i> Use at checkout
          </button>
          <button class="iconbtn-danger" type="button" data-address-remove="${esc(addr.id)}"
                  aria-label="Remove the ${esc(addr.label)} address">
            <i class="fa-regular fa-trash-can"></i>
          </button>
        </div>
      </li>`
      )
      .join("");
  }

  /** The wishlist panel mirrors the hearts on the dish cards. */
  function renderWishlistPanel() {
    const list = $("#wishlistList");
    if (!list) return;

    const badge = $("#wishlistBadge");
    if (badge) badge.textContent = wishlist.length;
    const saved = $("#statSaved");
    if (saved) saved.textContent = wishlist.length;

    const items = wishlist.map(findItem).filter(Boolean);
    if (!items.length) {
      list.innerHTML = `
        <li class="accempty">
          <span class="accempty__ico"><i class="fa-regular fa-heart"></i></span>
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart on any dish and it will be waiting for you here.</p>
          <button class="btn btn--primary btn--sm" type="button" data-cart-close data-goto="#dishes">
            <i class="fa-solid fa-utensils"></i> Find something to love
          </button>
        </li>`;
      return;
    }

    list.innerHTML = items
      .map(
        (item) => `
      <li class="wish">
        <img class="wish__img" src="${img(item.photo, 160, 160)}" alt="${esc(item.name)}" width="160" height="160" loading="lazy" />
        <div class="wish__body">
          <p class="wish__name">${esc(item.name)}</p>
          <p class="wish__place"><i class="fa-solid fa-shop"></i> ${esc(item.place)}</p>
          <p class="wish__meta">
            <span class="rating"><i class="fa-solid fa-star"></i> ${item.rating}</span>
            <span><i class="fa-regular fa-clock"></i> ${item.deliveryTime} min</span>
            <strong>${money(item.price)}</strong>
          </p>
        </div>
        <div class="wish__actions">
          <button class="btn btn--outline btn--sm" type="button" data-add="${item.id}">
            <i class="fa-solid fa-cart-plus"></i> Add
          </button>
          <button class="iconbtn-danger" type="button" data-fav="${item.id}" aria-pressed="true"
                  aria-label="Remove ${esc(item.name)} from wishlist">
            <i class="fa-solid fa-heart"></i>
          </button>
        </div>
      </li>`
      )
      .join("");
  }

  /* ---- Profile & addresses ---- */
  function handleProfileSave(event) {
    event.preventDefault();
    const user = currentUser();
    if (!user) return;

    const name = val("profileName");
    const phone = val("profilePhone");

    let ok = setError("profileName", name.length >= 2 ? "" : "Please enter your full name.");
    ok = setError("profilePhone", validPhone(phone) ? "" : "Enter a valid phone number.") && ok;
    if (!ok) return;

    user.name = name;
    user.phone = phone;
    saveUsers();
    renderAuthState();
    prefillCheckout(user);
    toast("success", "Profile updated", "Your details are saved on this device.");
  }

  function handleAddressAdd(event) {
    event.preventDefault();
    const user = currentUser();
    if (!user) return;

    const label = val("addrLabel");
    const phone = val("addrPhone");
    const line = val("addrLine");
    const city = val("addrCity");
    const pin = val("addrPin");

    let ok = setError("addrLabel", label ? "" : "Give this address a short label.");
    ok = setError("addrPhone", validPhone(phone) ? "" : "Enter a valid phone number.") && ok;
    ok = setError("addrLine", line.length >= 5 ? "" : "Enter the full street address.") && ok;
    ok = setError("addrCity", city ? "" : "Which city is this?") && ok;
    ok = setError("addrPin", digitsOf(pin).length === 6 ? "" : "An Indian PIN code has 6 digits.") && ok;
    if (!ok) return;

    user.addresses = user.addresses || [];
    user.addresses.push({ id: uid("A"), label, phone, line, city, pin, name: user.name });
    saveUsers();
    renderAccount();
    event.target.reset();
    toast("success", "Address saved", `${label} is ready to use at checkout.`);
  }

  function removeAddress(id) {
    const user = currentUser();
    if (!user) return;
    const addr = (user.addresses || []).find((entry) => entry.id === id);
    user.addresses = (user.addresses || []).filter((entry) => entry.id !== id);
    saveUsers();
    renderAccount();
    if (addr) toast("info", "Address removed", `${plain(addr.label)} is no longer saved.`);
  }

  /** Drop a saved address into the checkout fields. */
  function useAddress(id) {
    const user = currentUser();
    if (!user) return;
    const addr = (user.addresses || []).find((entry) => entry.id === id);
    if (!addr) return;

    setValue("#coName", addr.name || user.name);
    setValue("#coPhone", addr.phone);
    setValue("#coAddress", addr.line);
    setValue("#coCity", addr.city);
    setValue("#coPin", addr.pin);

    openCheckout();
    toast("success", "Address applied", `Delivering to your ${plain(addr.label)} address.`);
  }

  function setValue(selector, value) {
    const el = $(selector);
    if (el) el.value = value;
  }

  /** Sign-in should personalise checkout, but never overwrite a saved address in use. */
  function prefillCheckout(user) {
    if (!user) return;
    setValue("#coName", user.name);
    setValue("#coPhone", user.phone);
    const addr = (user.addresses || [])[0];
    if (addr) {
      setValue("#coAddress", addr.line);
      setValue("#coCity", addr.city);
      setValue("#coPin", addr.pin);
    }
  }

  /* ---- Placing an order ---- */
  const PAYMENT_LABELS = { upi: "UPI", card: "Card", cod: "Cash on delivery" };

  function placeOrderFlow() {
    if (!cart.length) return;

    const user = currentUser();
    if (!user) {
      // Orders belong to an account, so ask for one — then finish automatically.
      pendingAfterAuth = "checkout";
      openAuth("login", "Log in or register to place your order — your cart is safe.");
      toast("info", "One quick step", "Sign in so we can save this order to your history.");
      return;
    }

    const totals = calculateCartTotal();
    const paymentInput = $("input[name='coPay']:checked");
    const payment = paymentInput ? paymentInput.value : "upi";
    const eta = cart.reduce((slowest, row) => {
      const item = findItem(row.id);
      return item ? Math.max(slowest, item.deliveryTime) : slowest;
    }, 0);

    const order = {
      id: uid("FB-"),
      email: user.email,
      placedAt: new Date().toISOString(),
      // Snapshot the items so history survives any later catalogue change.
      items: cart.map((row) => {
        const item = findItem(row.id);
        return {
          id: row.id,
          qty: row.qty,
          name: item.name,
          place: item.place,
          photo: item.photo,
          price: item.price
        };
      }),
      qty: cartQty(),
      subtotal: totals.subtotal,
      delivery: totals.delivery,
      taxes: totals.taxes,
      total: totals.total,
      deliveryMode,
      eta: deliveryMode === "express" ? Math.max(12, eta - 8) : eta,
      payment,
      paymentLabel: PAYMENT_LABELS[payment] || "UPI",
      address: {
        name: val("coName") || user.name,
        phone: val("coPhone") || user.phone,
        line: val("coAddress"),
        city: val("coCity"),
        pin: val("coPin")
      }
    };

    orders.unshift(order);
    saveOrders();

    cart = [];
    saveCart();
    updateCartCount();
    renderCart();

    renderAccount();
    showOrderSuccess(order);
    toast("success", "Order placed", `${money(order.total)} confirmed — ${order.id} is on its way.`, 5200);
  }

  function showOrderSuccess(order) {
    const panel = $("#orderSuccess");
    if (!panel) return;

    const user = currentUser();
    const set = (selector, value) => {
      const el = $(selector);
      if (el) el.textContent = value;
    };

    set("#osName", user ? user.name.split(" ")[0] : "friend");
    set("#osId", order.id);
    set("#osTime", `${formatDate(order.placedAt)} at ${formatTime(order.placedAt)}`);
    set("#osItems", `${order.qty} item${order.qty === 1 ? "" : "s"}`);
    set("#osTotal", money(order.total));
    set("#osEta", `${order.eta} min`);
    set("#osAddress", `${order.address.line}, ${order.address.city}`);

    panel.hidden = false;
    requestAnimationFrame(() => panel.classList.add("is-in"));
    requestAnimationFrame(() => scrollToSection("#checkout"));
  }

  function hideOrderSuccess() {
    const panel = $("#orderSuccess");
    if (!panel) return;
    panel.hidden = true;
    panel.classList.remove("is-in");
  }

  /** Reorder: push every still-available item from a past order back into the cart. */
  function reorder(id) {
    const order = orders.find((entry) => entry.id === id);
    if (!order) return;

    let added = 0;
    let missing = 0;
    order.items.forEach((row) => {
      if (findItem(row.id)) {
        addToCart(row.id, row.qty);
        added += 1;
      } else {
        missing += 1;
      }
    });

    if (!added) {
      toast("error", "Nothing to reorder", "None of those dishes are on the menu right now.");
      return;
    }

    openCart();
    toast(
      "success",
      "Added to your cart",
      missing
        ? `${added} item${added === 1 ? "" : "s"} restored — ${missing} is no longer available.`
        : `Everything from ${order.id} is back in your bag.`
    );
  }

  /* ---- Bindings (each element listens once) ---- */
  function initAccount() {
    const modal = $("#authModal");
    if (modal) {
      // Clicking the dimmed area — never the panel itself — closes the dialog.
      modal.addEventListener("click", (event) => {
        if (event.target === modal) closeAuth();
      });
    }

    const close = $("#authClose");
    if (close) close.addEventListener("click", closeAuth);

    const loginForm = $("#loginForm");
    if (loginForm) loginForm.addEventListener("submit", handleLogin);

    const registerForm = $("#registerForm");
    if (registerForm) registerForm.addEventListener("submit", handleRegister);

    const profileForm = $("#profileForm");
    if (profileForm) profileForm.addEventListener("submit", handleProfileSave);

    const addressForm = $("#addressForm");
    if (addressForm) addressForm.addEventListener("submit", handleAddressAdd);

    const logoutBtn = $("#logoutBtn");
    if (logoutBtn) logoutBtn.addEventListener("click", logout);

    // Typing clears the error on that field.
    $$("#authModal .input, #profileForm .input, #addressForm .input").forEach((input) => {
      input.addEventListener("input", () => {
        input.classList.remove("is-invalid");
        const box = $(`#${input.id}Err`);
        if (box) box.textContent = "";
      });
    });
  }

  /* ========================================================================
     16. TOAST NOTIFICATIONS
     ===================================================================== */
  const TOAST_ICONS = {
    success: "fa-circle-check",
    error: "fa-circle-exclamation",
    info: "fa-circle-info"
  };

  function toast(type, title, message, duration = 3800) {
    const wrap = $("#toasts");
    if (!wrap) return;

    // Never stack more than three at once.
    while (wrap.children.length >= 3) wrap.firstElementChild.remove();

    const el = document.createElement("div");
    el.className = `toast toast--${type}`;
    el.innerHTML = `
      <span class="toast__ico"><i class="fa-solid ${TOAST_ICONS[type] || TOAST_ICONS.info}"></i></span>
      <div class="toast__body">
        <p class="toast__title">${title}</p>
        <p class="toast__msg">${message}</p>
      </div>
      <button class="toast__close" type="button" aria-label="Dismiss notification">
        <i class="fa-solid fa-xmark"></i>
      </button>
      <span class="toast__bar" style="animation-duration:${duration}ms"></span>`;

    const remove = () => {
      el.classList.add("is-leaving");
      setTimeout(() => el.remove(), 280);
    };

    $(".toast__close", el).addEventListener("click", remove);
    wrap.appendChild(el);
    setTimeout(remove, duration);
  }

  /* ========================================================================
     17. INIT
     ===================================================================== */
  function init() {
    // Restore persisted state before the first paint so hearts and counts are right.
    loadCart();
    loadAccount();

    // Content first, so behaviour can bind to rendered nodes.
    renderMarquee();
    renderCategories();
    renderRestaurants();
    renderCategoryChips();
    renderDishes();
    renderOffers();
    renderTestimonials();

    updateCartCount();
    renderCart();

    initHeader();
    initMobileMenu();
    initHeaderSearch();
    initActions();
    initFilters();
    initRestaurantFilters();
    initContactForm();
    initRails();
    initSlider();
    initCounters();
    initRipple();
    initClipboard();
    initCountdown();
    initNewsletter();
    initMisc();
    initAccount();

    // Paint the signed-in state (header label, account panel) after everything exists.
    renderAuthState();

    revealAll();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
