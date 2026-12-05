'use strict';
// All interface text, Arabic (default) and English.
const T = {
  ar: {
    dir: 'rtl', htmlLang: 'ar', langSwitch: 'EN', langSwitchLabel: 'EN: Switch to English',
    skip: 'تخطي إلى المحتوى',
    nav: { home: 'الرئيسية', products: 'المنتجات', maintenance: 'الصيانة', contact: 'تواصل معنا' },
    menu: 'القائمة', search: 'بحث',
    cats: { laptops: 'لابتوبات', desktops: 'كمبيوتر مكتبي', accessories: 'إكسسوارات', monitors: 'شاشات' },
    maintCat: 'صيانة', bookCheck: 'احجز كشف',
    count1: 'منتج', countN: 'منتجات', soon: 'قريباً',
    home: {
      title: 'الصالح للكمبيوتر | لابتوبات وأجهزة مكتبية وصيانة',
      desc: 'الصالح للكمبيوتر: لابتوبات وأجهزة مكتبية وإكسسوارات استيراد درجة أولى، وصيانة كل الأجهزة داخل المحل. اطلب عبر واتساب.',
      h1a: 'جهازك الجاي', h1b: 'من ', h1hl: 'الصالح', h1c: ' للكمبيوتر',
      p: 'لابتوبات وأجهزة مكتبية وإكسسوارات درجة أولى، وصيانة على إيد ناس فاهمة.',
      shop: 'تسوّق دلوقتي', wa: 'واتساب',
      stat1: 'بيع', stat1s: 'أجهزة وإكسسوارات', stat2: 'صيانة', stat2s: 'داخل المحل',
      catsH: 'تسوّق حسب القسم', allCats: 'كل الأقسام', newH: 'وصل حديثاً', allProducts: 'كل المنتجات', all: 'الكل',
      srvH: 'مش بس بيع.. احنا معاك بعدها', srvP: 'خدمات المحل الأساسية، كلها تحت سقف واحد',
      srv1: 'صيانة كل الأجهزة', srv1s: 'فحص وإصلاح لابتوب وكمبيوتر مكتبي',
      srv2: 'تجميعات حسب الطلب', srv2s: 'قولنا ميزانيتك ونرشحلك أنسب تجميعة'
    },
    cta: { h: 'مش لاقي اللي بتدور عليه؟', p: 'ابعتلنا على واتساب وهنجهزهولك أو نقترح عليك البديل الأنسب', btn: 'كلمنا واتساب', msg: 'عايز أسأل عن منتج مش موجود على الموقع' },
    products: {
      title: 'المنتجات | الصالح للكمبيوتر',
      desc: 'تصفح لابتوبات وأجهزة مكتبية وإكسسوارات استيراد درجة أولى من الصالح للكمبيوتر، وفلتر حسب الماركة والمعالج والرام والتخزين.',
      h1a: 'كل المنتجات', h1b: 'في مكان واحد', p: 'لابتوبات وأجهزة مكتبية وإكسسوارات استيراد درجة أولى.',
      searchPh: 'ابحث عن لابتوب أو موديل أو مواصفات', filter: 'فلترة', sort: 'ترتيب',
      sortNew: 'الأحدث', sortName: 'الاسم',
      filterH: 'فلترة المنتجات', clear: 'مسح الكل', cancel: 'إلغاء', show: 'عرض', resultsWord: 'منتج',
      fCat: 'القسم', fBrand: 'الماركة', fCpu: 'المعالج', fRam: 'الرام', fStorage: 'التخزين', fGpu: 'كارت الشاشة',
      gpuNone: 'مدمج', gpuAmd2: 'AMD منفصل 2GB',
      countOne: 'منتج (بنسختين)', countWord: 'منتج', countWords: 'منتجات',
      emptyH: 'مفيش نتائج مطابقة',
      empty: 'مفيش منتجات بالمواصفات دي. جرب تمسح الفلاتر أو كلمنا على واتساب.'
    },
    product: {
      home: 'الرئيسية', products: 'المنتجات',
      chooseVersion: 'اختار النسخة', price: 'السعر: تواصل معنا', priceHint: 'اسأل على واتساب',
      order: 'اطلب عبر واتساب', ask: 'اسأل عن السعر', details: 'التفاصيل', readyMsg: 'رسالة واتساب الجاهزة:', readyHint: '(بتتغير مع النسخة اللي تختارها)',
      specsH: 'المواصفات', descH: 'وصف المنتج', similarH: 'منتجات مشابهة', faqH: 'أسئلة شائعة',
      similarSoon: 'أجهزة جديدة بتتضاف',
      new: 'جديد', cond: 'استيراد درجة أولى', condUsed: 'استعمال خارج (استيراد)',
      inStore: 'متوفر في المحل',
      rModel: 'الموديل', rCpu: 'المعالج', rRam: 'الرام', rStorage: 'التخزين', rGpu: 'كارت الشاشة', rScreen: 'الشاشة', rCond: 'الحالة',
      gen6: 'الجيل السادس', inch: 'بوصة', gb: 'جيجا',
      ramBoth: '16 جيجا أو 8 جيجا حسب النسخة',
      gpuBoth: 'النسخة 16: مدمج فقط<br>النسخة 8: AMD 2GB',
      cpuChip: 'Core i5-6300U جيل سادس', ramChip: n => `رام ${n} جيجا`, screenChip: '15.6 بوصة',
      gpuChip: { none: 'من غير كارت منفصل', amd2: 'كارت AMD 2GB' },
      prev: 'الصورة السابقة', next: 'الصورة التالية', viewPhoto: 'عرض الصورة'
    },
    maint: {
      title: 'صيانة لابتوب وكمبيوتر مكتبي | الصالح للكمبيوتر',
      desc: 'صيانة اللابتوب والكمبيوتر المكتبي داخل المحل: شاشة، كيبورد، بطارية، تسخين، بطء، تنصيب ويندوز وترقية الأجهزة. كلمنا على واتساب.',
      h1a: 'صيانة', h1b: 'كل الأجهزة', p: 'فحص وإصلاح اللابتوب والكمبيوتر المكتبي داخل المحل.',
      fixH: 'إيه اللي بنصلحه',
      s1: 'صيانة اللابتوب', s1s: 'شاشة، كيبورد، بطارية، تسخين، بطء، وأعطال التشغيل.',
      s2: 'صيانة الكمبيوتر المكتبي', s2s: 'فحص وتغيير القطع وتظبيط الأداء.',
      s3: 'ويندوز وبرامج', s3s: 'تنصيب ويندوز وتعريفات وبرامج وتنظيف.',
      s4: 'ترقية الأجهزة', s4s: 'زيادة الرام أو تغيير الهارد لـ SSD عشان الجهاز يبقى أسرع.',
      startH: 'إزاي نبدأ',
      st1: 'كلمنا على واتساب', st1s: 'احكيلنا المشكلة وموديل الجهاز.',
      st2: 'هات الجهاز للمحل', st2s: 'بنفحصه ونحدد العطل.',
      st3: 'نقولك الحل', st3s: 'بنشرحلك المطلوب قبل ما نبدأ.',
      st4: 'نصلحه وتستلمه', st4s: 'بنبلغك أول ما يخلص.',
      faqH: 'أسئلة شائعة',
      faq: [
        ['أبعتلكم الجهاز ولا أجيبه المحل؟', 'الصيانة بتتم داخل المحل. ابعتلنا على واتساب الأول وهنقولك تعمل إيه.'],
        ['بتصلحوا كل الماركات؟', 'بنفحص كل الماركات الشائعة من لابتوب وكمبيوتر مكتبي. ابعتلنا الموديل على واتساب وهنقولك.'],
        ['أعرف إزاي العطل؟', 'بنفحص الجهاز ونشرحلك العطل والحل المطلوب قبل ما نبدأ أي إصلاح.']
      ],
      ctaH: 'جهازك فيه مشكلة؟', ctaP: 'ابعتلنا المشكلة على واتساب وهنرد عليك.', ctaBtn: 'كلمنا واتساب',
      msg: 'عايز أسأل عن صيانة جهاز'
    },
    contact: {
      title: 'تواصل معنا | الصالح للكمبيوتر',
      desc: 'تواصل مع الصالح للكمبيوتر على واتساب المبيعات أو واتساب الصيانة والدعم أو البريد الإلكتروني.',
      h1a: 'كلمنا في', h1b: 'أي وقت', p: 'فريق الصالح جاهز يرد على استفسارك، يحجزلك صيانة، أو يرشحلك أنسب جهاز لميزانيتك.',
      sales: 'واتساب مبيعات', service: 'واتساب صيانة ودعم', mail: 'البريد الإلكتروني', fb: 'صفحة الفيسبوك', fbSoon: 'قريباً',
      salesMsg: 'عايز أسأل عن منتج', serviceMsg: 'عايز أسأل عن صيانة جهاز'
    },
    footer: { pages: 'الصفحات', cats: 'الأقسام', rights: 'كل الحقوق محفوظة', wa: 'واتساب', email: 'البريد الإلكتروني', fb: 'فيسبوك', fbSoon: 'فيسبوك (قريباً)', tag: 'بيع • صيانة • شبكات' },
    nf: { title: 'الصفحة مش موجودة | الصالح للكمبيوتر', h: 'الصفحة مش موجودة', p: 'الرابط ده مش شغال. ارجع للرئيسية أو كلمنا على واتساب.', back: 'الرئيسية' },
    js: { chips: { cat: 'القسم', brand: 'الماركة', cpu: 'المعالج', ram: 'الرام', storage: 'التخزين', gpu: 'كارت الشاشة', q: 'بحث' }, ramWord: n => `${n} جيجا` }
  },
  en: {
    dir: 'ltr', htmlLang: 'en', langSwitch: 'عربي', langSwitchLabel: 'عربي: التبديل إلى العربية',
    skip: 'Skip to content',
    nav: { home: 'Home', products: 'Products', maintenance: 'Repairs', contact: 'Contact' },
    menu: 'Menu', search: 'Search',
    cats: { laptops: 'Laptops', desktops: 'Desktop PCs', accessories: 'Accessories', monitors: 'Monitors' },
    maintCat: 'Repairs', bookCheck: 'Book a check-up',
    count1: 'product', countN: 'products', soon: 'Coming soon',
    home: {
      title: 'Al-Saleh Computer | Laptops, desktop PCs and repairs',
      desc: 'Al-Saleh Computer: first-grade imported laptops, desktop PCs and accessories, plus repairs for all devices in our shop. Order on WhatsApp.',
      h1a: 'Your next device', h1b: 'from ', h1hl: 'Al-Saleh', h1c: ' Computer',
      p: 'First-grade laptops, desktop PCs and accessories, with repairs by people who know their work.',
      shop: 'Shop now', wa: 'WhatsApp',
      stat1: 'Sales', stat1s: 'Devices and accessories', stat2: 'Repairs', stat2s: 'In our shop',
      catsH: 'Shop by category', allCats: 'All categories', newH: 'New arrivals', allProducts: 'All products', all: 'All',
      srvH: 'We are with you after the sale', srvP: 'The shop\'s core services, all under one roof',
      srv1: 'Repairs for all devices', srv1s: 'Diagnosis and repair for laptops and desktop PCs',
      srv2: 'Custom builds', srv2s: 'Tell us your budget and we suggest the best build'
    },
    cta: { h: 'Can\'t find what you need?', p: 'Message us on WhatsApp and we will source it or suggest the best alternative', btn: 'Chat on WhatsApp', msg: 'Hi, I\'m looking for a product that is not on the website.' },
    products: {
      title: 'Products | Al-Saleh Computer',
      desc: 'Browse first-grade imported laptops, desktop PCs and accessories from Al-Saleh Computer. Filter by brand, processor, RAM and storage.',
      h1a: 'All products', h1b: 'in one place', p: 'First-grade imported laptops, desktop PCs and accessories.',
      searchPh: 'Search a laptop, model or specs', filter: 'Filter', sort: 'Sort',
      sortNew: 'Newest', sortName: 'Name',
      filterH: 'Filter products', clear: 'Clear all', cancel: 'Cancel', show: 'Show', resultsWord: 'product',
      fCat: 'Category', fBrand: 'Brand', fCpu: 'Processor', fRam: 'RAM', fStorage: 'Storage', fGpu: 'Graphics',
      gpuNone: 'Integrated', gpuAmd2: 'AMD 2GB dedicated',
      countOne: 'product (two versions)', countWord: 'product', countWords: 'products',
      emptyH: 'No matching products',
      empty: 'No products match these filters. Clear the filters or message us on WhatsApp.'
    },
    product: {
      home: 'Home', products: 'Products',
      chooseVersion: 'Choose a version', price: 'Price: contact us', priceHint: 'Ask on WhatsApp',
      order: 'Order on WhatsApp', ask: 'Ask for the price', details: 'Details', readyMsg: 'Ready WhatsApp message:', readyHint: '(changes with the version you pick)',
      specsH: 'Specifications', descH: 'Description', similarH: 'Similar products', faqH: 'Frequently asked questions',
      similarSoon: 'New devices are being added',
      new: 'New', cond: 'First-grade import', condUsed: 'Imported, used',
      inStore: 'Available in store',
      rModel: 'Model', rCpu: 'Processor', rRam: 'RAM', rStorage: 'Storage', rGpu: 'Graphics', rScreen: 'Screen', rCond: 'Condition',
      gen6: '6th generation', inch: 'inch', gb: 'GB',
      ramBoth: '16GB or 8GB depending on the version',
      gpuBoth: 'Version 16: integrated only<br>Version 8: AMD 2GB',
      cpuChip: 'Core i5-6300U 6th Gen', ramChip: n => `${n}GB RAM`, screenChip: '15.6" screen',
      gpuChip: { none: 'No dedicated GPU', amd2: 'AMD 2GB graphics' },
      prev: 'Previous photo', next: 'Next photo', viewPhoto: 'View photo'
    },
    maint: {
      title: 'Laptop and desktop PC repairs | Al-Saleh Computer',
      desc: 'Laptop and desktop PC repairs in our shop: screens, keyboards, batteries, overheating, slow performance, Windows installs and upgrades. Message us on WhatsApp.',
      h1a: 'Repairs for', h1b: 'all devices', p: 'Diagnosis and repair for laptops and desktop PCs in our shop.',
      fixH: 'What we fix',
      s1: 'Laptop repairs', s1s: 'Screens, keyboards, batteries, overheating, slow performance and startup faults.',
      s2: 'Desktop PC repairs', s2s: 'Diagnosis, part replacement and performance tuning.',
      s3: 'Windows and software', s3s: 'Windows installs, drivers, software and cleanup.',
      s4: 'Upgrades', s4s: 'More RAM or an SSD in place of the hard drive for a faster device.',
      startH: 'How to start',
      st1: 'Message us on WhatsApp', st1s: 'Tell us the problem and the device model.',
      st2: 'Bring it to the shop', st2s: 'We inspect it and find the fault.',
      st3: 'We tell you the fix', st3s: 'We explain what is needed before we start.',
      st4: 'We repair it, you collect it', st4s: 'We let you know as soon as it is ready.',
      faqH: 'Frequently asked questions',
      faq: [
        ['Do I send the device or bring it in?', 'Repairs are done in the shop. Message us on WhatsApp first and we will tell you what to do.'],
        ['Do you repair every brand?', 'We inspect all common laptop and desktop brands. Send us the model on WhatsApp and we will confirm.'],
        ['How will I know what is wrong?', 'We inspect the device and explain the fault and the fix before starting any repair.']
      ],
      ctaH: 'Is your device having a problem?', ctaP: 'Send us the problem on WhatsApp and we will reply.', ctaBtn: 'Chat on WhatsApp',
      msg: 'Hi, I\'d like to ask about a device repair.'
    },
    contact: {
      title: 'Contact | Al-Saleh Computer',
      desc: 'Contact Al-Saleh Computer on the sales WhatsApp, the repairs and support WhatsApp, or by email.',
      h1a: 'Talk to us', h1b: 'any time', p: 'The Al-Saleh team is ready to answer your questions, book a repair, or suggest the best device for your budget.',
      sales: 'Sales WhatsApp', service: 'Repairs and support WhatsApp', mail: 'Email', fb: 'Facebook page', fbSoon: 'Coming soon',
      salesMsg: 'Hi, I\'d like to ask about a product.', serviceMsg: 'Hi, I\'d like to ask about a device repair.'
    },
    footer: { pages: 'Pages', cats: 'Categories', rights: 'All rights reserved', wa: 'WhatsApp', email: 'Email', fb: 'Facebook', fbSoon: 'Facebook (coming soon)', tag: 'SALES • SERVICE • NETWORKS' },
    nf: { title: 'Page not found | Al-Saleh Computer', h: 'Page not found', p: 'This link does not work. Go back home or message us on WhatsApp.', back: 'Home' },
    js: { chips: { cat: 'Category', brand: 'Brand', cpu: 'Processor', ram: 'RAM', storage: 'Storage', gpu: 'Graphics', q: 'Search' }, ramWord: n => `${n}GB` }
  }
};
module.exports = T;
