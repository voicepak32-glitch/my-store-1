export type LanguageCode = 'en' | 'ur';

export const TRANSLATIONS: Record<
  LanguageCode,
  {
    storeName: string;
    announcementFallback: string;
    searchPlaceholder: string;
    searchMobilePlaceholder: string;
    account: string;
    wishlist: string;
    cart: string;
    help: string;
    trackOrder: string;
    compare: string;
    adminPortal: string;
    langSwitchLabel: string;
    heroBadge: string;
    heroTitle: string;
    heroSubtitle: string;
    shopNow: string;
    viewDeals: string;
    browseCategories: string;
    seeAll: string;
    featuredProducts: string;
    featuredSubtitle: string;
    bestSellers: string;
    newArrivals: string;
    viewAll: string;
    addToCart: string;
    orderNow: string;
    orderOnWhatsApp: string;
    proceedToCheckout: string;
    orderViaWhatsApp: string;
    placeOrder: string;
    confirmOnWhatsApp: string;
    inStock: string;
    lowStock: string;
    outOfStock: string;
    codTitle: string;
    codDesc: string;
    genuineTitle: string;
    genuineDesc: string;
    supportTitle: string;
    supportDesc: string;
    newsletterTitle: string;
    newsletterDesc: string;
    newsletterPlaceholder: string;
    subscribe: string;
    newsletterConsent: string;
    allRightsReserved: string;
    aboutUs: string;
    helpSupport: string;
    policies: string;
    contactUs: string;
    faq: string;
    shippingDelivery: string;
    returnsExchanges: string;
    privacyPolicy: string;
    termsOfService: string;
    refundPolicy: string;
    codSecurity: string;
    emptyCartTitle: string;
    emptyCartDesc: string;
    continueShopping: string;
    shoppingCart: string;
    orderSummary: string;
    subtotal: string;
    discount: string;
    shipping: string;
    estimatedTotal: string;
    apply: string;
    enterCoupon: string;
    checkoutTitle: string;
    deliveryDetails: string;
    paymentMethod: string;
    whatsappNoticeTitle: string;
    whatsappNoticeBody: string;
    trackOrderTitle: string;
    trackOrderSubtitle: string;
    orderNumberLabel: string;
    phoneNumberLabel: string;
    checkStatus: string;
    myWishlist: string;
    productComparison: string;
    helpCenterTitle: string;
  }
> = {
  en: {
    storeName: 'YOUR STORE',
    announcementFallback: 'Free Nationwide Delivery on orders over Rs. 3,000 | Cash on Delivery available',
    searchPlaceholder: 'Search for products, brands and categories...',
    searchMobilePlaceholder: 'Search products...',
    account: 'Account',
    wishlist: 'Wishlist',
    cart: 'Cart',
    help: 'Help',
    trackOrder: 'Track Order',
    compare: 'Compare',
    adminPortal: 'Admin',
    langSwitchLabel: 'اردو (Urdu)',
    heroBadge: 'New Season Collection',
    heroTitle: 'Discover Quality & Value Delivered to Your Doorstep',
    heroSubtitle:
      'Shop the finest assortment of authentic electronics, lifestyle fashion, groceries, and home essentials across Pakistan.',
    shopNow: 'Shop Now',
    viewDeals: 'View Flash Deals',
    browseCategories: 'Browse Categories',
    seeAll: 'See All',
    featuredProducts: 'Featured Products',
    featuredSubtitle: 'Handpicked favorites loved by customers across Pakistan',
    bestSellers: 'Best Sellers',
    newArrivals: 'New Arrivals',
    viewAll: 'View All',
    addToCart: 'Add to Cart',
    orderNow: 'Order Now',
    orderOnWhatsApp: 'Order on WhatsApp',
    proceedToCheckout: 'Proceed to Checkout',
    orderViaWhatsApp: 'Order via WhatsApp',
    placeOrder: 'Place Order',
    confirmOnWhatsApp: 'Confirm on WhatsApp',
    inStock: 'In Stock',
    lowStock: 'Low Stock',
    outOfStock: 'Out of Stock',
    codTitle: 'Cash on Delivery',
    codDesc: 'Pay safely with cash upon receiving your order anywhere across Pakistan.',
    genuineTitle: '100% Genuine Products',
    genuineDesc: 'Direct sourcing from authorized distributors and verified local brands.',
    supportTitle: 'Dedicated Support',
    supportDesc: 'Friendly customer support team available via WhatsApp and helpline.',
    newsletterTitle: 'Join Our Newsletter',
    newsletterDesc: 'Subscribe for voucher codes, seasonal sales, and new arrival updates.',
    newsletterPlaceholder: 'Enter your email address',
    subscribe: 'Subscribe',
    newsletterConsent: 'I agree to receive promotional updates and accept the Privacy Policy.',
    allRightsReserved: 'All rights reserved.',
    aboutUs: 'About Us',
    helpSupport: 'Help & Support',
    policies: 'Policies',
    contactUs: 'Contact Us',
    faq: 'FAQ',
    shippingDelivery: 'Shipping & Delivery',
    returnsExchanges: 'Returns & Exchanges',
    privacyPolicy: 'Privacy Policy',
    termsOfService: 'Terms of Service',
    refundPolicy: 'Refund Policy',
    codSecurity: 'COD Verification',
    emptyCartTitle: 'Your shopping cart is empty',
    emptyCartDesc: 'Add products to your cart before checking out or sending a WhatsApp order.',
    continueShopping: 'Continue Shopping',
    shoppingCart: 'Shopping Cart',
    orderSummary: 'Order Summary',
    subtotal: 'Subtotal',
    discount: 'Discount',
    shipping: 'Delivery Fee',
    estimatedTotal: 'Estimated Total',
    apply: 'Apply',
    enterCoupon: 'Enter coupon code',
    checkoutTitle: 'Checkout',
    deliveryDetails: 'Delivery Details',
    paymentMethod: 'Payment Method',
    whatsappNoticeTitle: 'WhatsApp Confirmation Required',
    whatsappNoticeBody:
      'Orders remain Pending Confirmation until verified by our store team via WhatsApp.',
    trackOrderTitle: 'Track Your Order',
    trackOrderSubtitle: 'Enter your order number and checkout phone number to check live status.',
    orderNumberLabel: 'Order Number',
    phoneNumberLabel: 'Phone Number',
    checkStatus: 'Track Status',
    myWishlist: 'My Saved Wishlist',
    productComparison: 'Compare Products',
    helpCenterTitle: 'Help Center & Customer Care',
  },
  ur: {
    storeName: 'یور اسٹور',
    announcementFallback: 'تین ہزار روپے سے زائد آرڈر پر پورے پاکستان میں مفت ڈیلیوری | کیش آن ڈیلیوری دستیاب ہے',
    searchPlaceholder: 'مصنوعات، برانڈز اور کیٹیگریز تلاش کریں...',
    searchMobilePlaceholder: 'مصنوعات تلاش کریں...',
    account: 'اکاؤنٹ',
    wishlist: 'پسندیدہ',
    cart: 'ٹوکری',
    help: 'مدد',
    trackOrder: 'آرڈر ٹریک کریں',
    compare: 'موازنہ',
    adminPortal: 'ایڈمن',
    langSwitchLabel: 'English',
    heroBadge: 'نیا سیزن کلیکشن',
    heroTitle: 'معیاری اور مستند مصنوعات براہ راست آپ کی دہلیز پر',
    heroSubtitle:
      'پاکستان بھر کے صارفین کے لیے بہترین الیکٹرانکس، فیشن، گروسری اور گھریلو ضروریات کی مکمل رینج۔',
    shopNow: 'خریداری شروع کریں',
    viewDeals: 'فلیش آفرز دیکھیں',
    browseCategories: 'کیٹیگریز دیکھیں',
    seeAll: 'سب دیکھیں',
    featuredProducts: 'نمایاں مصنوعات',
    featuredSubtitle: 'پاکستان بھر کے صارفین کی پسندیدہ اور منتخب اشیاء',
    bestSellers: 'سب سے زیادہ فروخت ہونے والی',
    newArrivals: 'نئی آمد',
    viewAll: 'سب دیکھیں',
    addToCart: 'کارٹ میں شامل کریں',
    orderNow: 'ابھی آرڈر کریں',
    orderOnWhatsApp: 'واٹس ایپ پر آرڈر کریں',
    proceedToCheckout: 'چیک آؤٹ پر جائیں',
    orderViaWhatsApp: 'واٹس ایپ کے ذریعے آرڈر کریں',
    placeOrder: 'آرڈر مکمل کریں',
    confirmOnWhatsApp: 'واٹس ایپ پر تصدیق کریں',
    inStock: 'اسٹاک میں دستیاب',
    lowStock: 'محدود اسٹاک',
    outOfStock: 'اسٹاک ختم',
    codTitle: 'کیش آن ڈیلیوری',
    codDesc: 'پاکستان بھر میں آرڈر وصول کرتے وقت نقد رقم کے ذریعے محفوظ ادائیگی کریں۔',
    genuineTitle: 'سو فیصد اصل مصنوعات',
    genuineDesc: 'مستند ڈسٹری بیوٹرز اور مقامی برانڈز سے براہ راست خریداری۔',
    supportTitle: 'کسٹمر سپورٹ',
    supportDesc: 'واٹس ایپ اور ہیلپ لائن پر فوری اور دوستانہ رہنمائی۔',
    newsletterTitle: 'نیوز لیٹر میں شامل ہوں',
    newsletterDesc: 'نئے واؤچر کوڈز اور خصوصی آفرز کی معلومات حاصل کریں۔',
    newsletterPlaceholder: 'اپنا ای میل ایڈریس درج کریں',
    subscribe: 'سبسکرائب کریں',
    newsletterConsent: 'میں پروموشنل اپڈیٹس حاصل کرنے اور پرائیویسی پالیسی سے متفق ہوں۔',
    allRightsReserved: 'جملہ حقوق محفوظ ہیں۔',
    aboutUs: 'ہمارے بارے میں',
    helpSupport: 'مدد اور سپورٹ',
    policies: 'پالیسیاں',
    contactUs: 'رابطہ کریں',
    faq: 'عام سوالات',
    shippingDelivery: 'شپنگ اور ڈیلیوری',
    returnsExchanges: 'واپسی اور تبدیلی',
    privacyPolicy: 'پرائیویسی پالیسی',
    termsOfService: 'شرائط و ضوابط',
    refundPolicy: 'رقم واپسی کی پالیسی',
    codSecurity: 'سی او ڈی تصدیق',
    emptyCartTitle: 'آپ کی شاپنگ کارٹ خالی ہے',
    emptyCartDesc: 'آرڈر کرنے یا واٹس ایپ آرڈر بھیجنے کے لیے مصنوعات شامل کریں۔',
    continueShopping: 'خریداری جاری رکھیں',
    shoppingCart: 'شاپنگ کارٹ',
    orderSummary: 'آرڈر کا خلاصہ',
    subtotal: 'ذیلی کل',
    discount: 'رعایت',
    shipping: 'ڈیلیوری فیس',
    estimatedTotal: 'اندازاً کل رقم',
    apply: 'لاگو کریں',
    enterCoupon: 'کوپن کوڈ درج کریں',
    checkoutTitle: 'چیک آؤٹ',
    deliveryDetails: 'ڈیلیوری کی تفصیلات',
    paymentMethod: 'ادائیگی کا طریقہ',
    whatsappNoticeTitle: 'واٹس ایپ تصدیق درکار ہے',
    whatsappNoticeBody: 'اسٹور ٹیم کی واٹس ایپ تصدیق تک آپ کا آرڈر زیرِ تصدیق رہے گا۔',
    trackOrderTitle: 'اپنا آرڈر ٹریک کریں',
    trackOrderSubtitle: 'موجودہ صورتحال دیکھنے کے لیے آرڈر نمبر اور فون نمبر درج کریں۔',
    orderNumberLabel: 'آرڈر نمبر',
    phoneNumberLabel: 'فون نمبر',
    checkStatus: 'اسٹیٹس چیک کریں',
    myWishlist: 'میری پسندیدہ فہرست',
    productComparison: 'مصنوعات کا موازنہ',
    helpCenterTitle: 'ہیلپ سینٹر اور کسٹمر کیئر',
  },
};
