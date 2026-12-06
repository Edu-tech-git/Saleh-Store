'use strict';
// All interface text, Arabic (default) and English.
// The city appears in page copy and in the structured data; change it here, in one place.
const CITY = { ar: 'الإسكندرية', en: 'Alexandria' };
const T = {
  ar: {
    dir: 'rtl', htmlLang: 'ar', langSwitch: 'EN', langSwitchLabel: 'EN: Switch to English',
    city: CITY.ar,
    storeDesc: `بيع وصيانة اللابتوبات وأجهزة الكمبيوتر الاستيراد في ${CITY.ar}. المواصفات مكتوبة لكل جهاز، والطلب والاستفسار على واتساب.`,
    skip: 'تخطي إلى المحتوى',
    nav: { home: 'الرئيسية', products: 'المنتجات', maintenance: 'الصيانة', contact: 'تواصل معنا', articles: 'مقالات' },
    menu: 'القائمة', search: 'بحث',
    cats: { laptops: 'لابتوبات', desktops: 'كمبيوتر مكتبي', accessories: 'ملحقات', monitors: 'شاشات' },
    // One page per category, built only when the category has at least one published product.
    catPage: {
      laptops: {
        title: `لابتوب استعمال خارج في ${CITY.ar} | الصالح للكمبيوتر`,
        desc: 'لابتوبات استيراد استعمال خارج متاحة دلوقتي، ومواصفات كل جهاز مكتوبة بالتفصيل: المعالج والذاكرة والتخزين والشاشة. شوف المتاح واسأل عن السعر على واتساب.',
        h1a: 'لابتوبات', h1b: 'استعمال خارج',
        p: 'لابتوبات استعمال خارج درجة أولى، وكل واحد مواصفاته مكتوبة تحت.',
        listH: 'اللابتوبات اللي عندنا',
      },
      desktops: {
        title: `كمبيوتر مكتبي استعمال خارج في ${CITY.ar} | الصالح للكمبيوتر`,
        desc: 'أجهزة كمبيوتر مكتبي استيراد استعمال خارج، بمواصفات مكتوبة وواضحة لكل جهاز. شوف المتاح دلوقتي واسأل عن السعر على واتساب.',
        h1a: 'كمبيوتر مكتبي', h1b: 'استعمال خارج',
        p: 'كمبيوترات مكتبية استعمال خارج، مواصفاتها مكتوبة تحت.',
        listH: 'الكمبيوترات اللي عندنا',
      },
      accessories: {
        title: `إكسسوارات كمبيوتر ولابتوب في ${CITY.ar} | الصالح للكمبيوتر`,
        desc: 'إكسسوارات ومستلزمات كمبيوتر ولابتوب متاحة في المحل. شوف المتاح دلوقتي واسأل عن السعر أو التوفر على واتساب.',
        h1a: 'إكسسوارات', h1b: 'للكمبيوتر واللابتوب',
        p: 'إكسسوارات ومستلزمات للكمبيوتر واللابتوب، والموجود دلوقتي تحت.',
        listH: 'الإكسسوارات اللي عندنا',
      },
      monitors: {
        title: `شاشات كمبيوتر في ${CITY.ar} | الصالح للكمبيوتر`,
        desc: 'شاشات كمبيوتر متاحة في المحل، بمواصفات مكتوبة لكل شاشة. شوف المتاح دلوقتي واسأل عن السعر على واتساب.',
        h1a: 'شاشات', h1b: 'كمبيوتر',
        p: 'شاشات بمقاساتها ومواصفاتها، والموجود دلوقتي تحت.',
        listH: 'الشاشات اللي عندنا',
      }
    },
    phoneRole: { sales: 'مبيعات', service: 'صيانة ودعم' },
    waChoose: { h: 'تكلم مين؟', p: 'اختار مبيعات ولا صيانة، والرسالة بتوصلهم على واتساب.', sales: 'المبيعات', service: 'الصيانة', cancel: 'إلغاء' },
    maintCat: 'صيانة', bookCheck: 'احجز كشف',
    count1: 'منتج', countN: 'منتجات', soon: 'قريباً',
    home: {
      title: `الصالح للكمبيوتر | لابتوبات استعمال خارج وصيانة في ${CITY.ar}`,
      desc: `لابتوبات وأجهزة كمبيوتر استيراد استعمال خارج في ${CITY.ar}، بمواصفات مكتوبة لكل جهاز، وصيانة داخل المحل. اسأل عن السعر على واتساب.`,
      h1a: 'جهازك الجاي', h1b: 'من ', h1hl: 'الصالح', h1c: ' للكمبيوتر',
      p: 'لابتوبات وكمبيوترات استعمال خارج، وكل جهاز متجرب ومتشيك عليه قبل ما يطلع من المحل. ولو جهازك تعبان، بنصلحه.',
      shop: 'شوف الأجهزة', wa: 'كلمنا على واتساب',
      stat1: 'بيع', stat1s: 'لابتوب وكمبيوتر', stat2: 'صيانة', stat2s: 'داخل المحل',
      catsH: 'بتدور على إيه؟', allCats: 'كل الأقسام', newH: 'آخر اللي وصل', allProducts: 'شوف كل الأجهزة', all: 'الكل',
      srvH: 'والصيانة كمان عندنا', srvP: 'مش بنبيع وخلاص. لو جهازك فيه مشكلة، هاته وهنشوفه.',
      srv1: 'صيانة لابتوب وكمبيوتر', srv1s: 'شاشة مكسورة، لوحة مفاتيح مش شغالة، بطارية بتخلص بسرعة، سخونة، بطء، أو الجهاز مش بيفتح.',
      srv2: 'بنرشحلك جهاز في حدود ميزانيتك', srv2s: 'قولنا الميزانية وبتستخدمه في إيه، وبنقولك على الأنسب.'
    },
    cta: { h: 'مش لاقي اللي بتدور عليه؟', p: 'ابعتلنا على واتساب وقولنا بتدور على إيه، وهنقولك لو عندنا.', btn: 'كلمنا على واتساب', msg: 'عايز أسأل عن حاجة مش لاقيها على الموقع' },
    products: {
      title: 'لابتوبات وأجهزة كمبيوتر استعمال خارج | الصالح للكمبيوتر',
      desc: 'كل الأجهزة المتاحة عندنا: لابتوبات وأجهزة مكتبية وملحقات استيراد استعمال خارج، وتصفية حسب الماركة والمعالج والذاكرة والتخزين. اسأل عن السعر على واتساب.',
      h1a: 'الأجهزة اللي', h1b: 'عندنا دلوقتي', p: 'لابتوبات وكمبيوترات استعمال خارج وملحقات. المواصفات مكتوبة تحت كل جهاز، والسعر على واتساب.',
      searchPh: 'دور على طراز أو مواصفات', filter: 'تصفية', sort: 'ترتيب',
      sortNew: 'الأحدث', sortName: 'الاسم',
      filterH: 'تصفية المنتجات', clear: 'مسح الكل', cancel: 'إلغاء', show: 'عرض', resultsWord: 'منتج',
      fCat: 'القسم', fBrand: 'الماركة', fCpu: 'المعالج', fRam: 'الذاكرة (RAM)', fStorage: 'التخزين', fGpu: 'كارت الشاشة',
      gpuNone: 'مدمج', gpuAmd2: 'AMD منفصل 2 جيجا',
      countOne: 'منتج (بنسختين)', countWord: 'منتج', countWords: 'منتجات',
      emptyH: 'مفيش حاجة بالمواصفات دي',
      empty: 'جرّب تشيل الفلاتر، أو كلمنا على واتساب وقولنا بتدور على إيه.'
    },
    product: {
      home: 'الرئيسية', products: 'المنتجات',
      chooseVersion: 'اختار النسخة', price: 'السعر: تواصل معنا', priceHint: 'اسأل وهنقولك',
      order: 'اطلبه على واتساب', ask: 'اسأل عن السعر', details: 'التفاصيل',
      specsH: 'المواصفات', descH: 'عن الجهاز', similarH: 'أجهزة تانية', faqH: 'أسئلة بتتكرر',
      condH: 'الحالة واللي اتشيك عليه', checked: 'متجرب ومتشيك عليه قبل ما يطلع من المحل',
      condP: 'الجهاز استعمال خارج (استيراد) درجة أولى. لو محتاج تعرف حاجة معينة فيه قبل ما تقرر، اسألنا عليها على واتساب.',
      longH: 'التفاصيل الكاملة',
      similarSoon: 'لسه فيه أجهزة جاية',
      cond: 'استعمال خارج · درجة أولى', condUsed: 'استعمال خارج (استيراد) · درجة أولى',
      inStore: 'متجرب ومتشيك عليه',
      rModel: 'الطراز', rCpu: 'المعالج', rRam: 'الذاكرة (RAM)', rStorage: 'التخزين', rGpu: 'كارت الشاشة', rScreen: 'الشاشة', rCond: 'الحالة',
      gen6: 'الجيل السادس', inch: 'بوصة', gb: 'جيجا',
      ramBoth: '16 جيجا أو 8 جيجا، حسب النسخة',
      gpuBoth: 'النسخة 16: مدمج فقط<br>النسخة 8: AMD 2 جيجا',
      cpuChip: 'Core i5-6300U جيل سادس', ramChip: n => `ذاكرة ${n} جيجا`, screenChip: '15.6 بوصة',
      gpuChip: { none: 'من غير كارت شاشة', amd2: 'كارت AMD 2 جيجا' },
      prev: 'الصورة السابقة', next: 'الصورة التالية', viewPhoto: 'عرض الصورة'
    },
    art: {
      title: `مقالات عن اللابتوب المستعمل والصيانة | الصالح للكمبيوتر`,
      desc: 'مقالات عملية عن شراء لابتوب مستعمل في الإسكندرية، ومعنى استعمال خارج واستيراد ودرجة أولى، وإزاي تفحص الجهاز قبل ما تشتريه، والصيانة والتسريع.',
      h1a: 'مقالات', h1b: 'من المحل', p: 'بنكتب هنا اللي بنقوله للزبون في المحل: إزاي تختار، إزاي تفحص، وإمتى تصلح وإمتى تغير.',
      listH: 'المقالات', count: 'مقالات', mins: 'دقايق قراءة', open: 'اقرا المقال',
      catH: 'مقالات تخص القسم ده', beforeBuy: 'اقرا قبل ما تقرر', more: 'اقرا كمان', all: 'كل المقالات'
    },
    maint: {
      title: `صيانة لابتوب وكمبيوتر في ${CITY.ar} | الصالح للكمبيوتر`,
      desc: `صيانة اللابتوب والكمبيوتر المكتبي داخل المحل في ${CITY.ar}: شاشة، لوحة مفاتيح، بطارية، تسخين، بطء، تنصيب ويندوز وترقية الأجهزة. كلمنا على واتساب.`,
      h1a: 'صيانة', h1b: 'لابتوب وكمبيوتر', p: 'بنفحص الجهاز ونقولك فيه إيه، والإصلاح هنا في المحل.',
      fixH: 'إيه اللي بنصلحه',
      s1: 'صيانة اللابتوب', s1s: 'شاشة مكسورة، لوحة مفاتيح مش شغالة، بطارية بتخلص بسرعة، سخونة، بطء، أو مش بيفتح.',
      s2: 'صيانة الكمبيوتر المكتبي', s2s: 'بنفحصه، ونغير القطعة اللي فيها المشكلة، ونظبط الأداء.',
      s3: 'ويندوز وبرامج', s3s: 'تنصيب ويندوز والتعريفات والبرامج، وتنضيف الجهاز.',
      s4: 'ترقية الأجهزة', s4s: 'زيادة ذاكرة أو تغيير القرص إلى SSD، والجهاز يبقى أسرع.',
      startH: 'بنمشي إزاي',
      st1: 'كلمنا على واتساب', st1s: 'احكيلنا المشكلة وطراز الجهاز.',
      st2: 'هات الجهاز للمحل', st2s: 'بنفحصه ونطلع العطل.',
      st3: 'نقولك الحل', st3s: 'بنشرحلك المطلوب قبل ما نبدأ.',
      st4: 'نصلحه وتستلمه', st4s: 'بنكلمك لما يخلص.',
      faqH: 'أسئلة بتتكرر',
      faq: [
        ['أبعتلكم الجهاز ولا أجيبه المحل؟', 'الصيانة بتتعمل هنا في المحل. ابعتلنا على واتساب الأول وقولنا المشكلة، وهنقولك تعمل إيه.'],
        ['بتصلحوا كل الماركات؟', 'ابعتلنا الطراز على واتساب، وهنقولك نقدر نصلحه ولا لأ.'],
        ['أعرف العطل إزاي؟', 'بنفحصه ونقولك العطل والحل قبل ما نبدأ أي شغل.']
      ],
      ctaH: 'جهازك فيه مشكلة؟', ctaP: 'ابعتلنا المشكلة على واتساب، وهنرد عليك.', ctaBtn: 'كلمنا على واتساب',
      msg: 'عايز أسأل عن صيانة جهاز'
    },
    contact: {
      title: 'تواصل معنا | الصالح للكمبيوتر',
      desc: 'تواصل مع الصالح للكمبيوتر على واتساب المبيعات أو واتساب الصيانة والدعم أو البريد الإلكتروني. بنرد على استفسارات الأسعار وحجز الصيانة.',
      h1a: 'كلمنا', h1b: 'على واتساب', p: 'سؤال عن جهاز، أو محتاج صيانة، أو مش عارف تختار؟ ابعتلنا على واتساب.',
      address: 'العنوان', sales: 'واتساب المبيعات', service: 'واتساب الصيانة', mail: 'البريد الإلكتروني', fb: 'الفيسبوك', fbSoon: 'قريباً',
      mapTitle: 'موقع المحل على خريطة جوجل', openMaps: 'افتح في جوجل ماب',
      salesMsg: 'عايز أسأل عن منتج', serviceMsg: 'عايز أسأل عن صيانة جهاز'
    },
    footer: { pages: 'الصفحات', cats: 'الأقسام', rights: 'كل الحقوق محفوظة', wa: 'واتساب', email: 'البريد الإلكتروني', fb: 'فيسبوك', fbSoon: 'فيسبوك (قريباً)', tag: 'بيع • صيانة', credit: 'الموقع من ايديوتك' },
    nf: { title: 'الصفحة مش موجودة | الصالح للكمبيوتر', h: 'الصفحة مش موجودة', p: 'الرابط ده مش شغال. ارجع للرئيسية، أو كلمنا على واتساب.', back: 'الرئيسية' },
    js: { chips: { cat: 'القسم', brand: 'الماركة', cpu: 'المعالج', ram: 'الذاكرة', storage: 'التخزين', gpu: 'كارت الشاشة', q: 'بحث' }, ramWord: n => `${n} جيجا` }
  },
  en: {
    dir: 'ltr', htmlLang: 'en', langSwitch: 'عربي', langSwitchLabel: 'عربي: التبديل إلى العربية',
    city: CITY.en,
    storeDesc: `Sales and repairs of imported laptops and desktop PCs in ${CITY.en}. Every device's specs are written out, and orders and questions go through WhatsApp.`,
    skip: 'Skip to content',
    nav: { home: 'Home', products: 'Products', maintenance: 'Repairs', contact: 'Contact', articles: 'Articles' },
    menu: 'Menu', search: 'Search',
    cats: { laptops: 'Laptops', desktops: 'Desktop PCs', accessories: 'Accessories', monitors: 'Monitors' },
    catPage: {
      laptops: {
        title: `Used laptops in ${CITY.en} | Al-Saleh Computer`,
        desc: 'Imported used laptops in stock now, with the specs written for each one: processor, RAM, storage and screen. See what is available and ask the price on WhatsApp.',
        h1a: 'Used laptops', h1b: 'we have now',
        p: 'Used imported laptops, first grade, and every one has its specs written underneath.',
        listH: 'The laptops we have',
      },
      desktops: {
        title: `Used desktop PCs in ${CITY.en} | Al-Saleh Computer`,
        desc: 'Imported used desktop PCs with clear, written specs for each machine. See what is in stock and ask for the price on WhatsApp.',
        h1a: 'Desktop PCs', h1b: 'used and imported',
        p: 'Used imported desktop PCs, with their specs written underneath.',
        listH: 'The desktops we have',
      },
      accessories: {
        title: `Computer and laptop accessories in ${CITY.en} | Al-Saleh Computer`,
        desc: 'Computer and laptop accessories available in the shop. See what is in stock and ask about price or availability on WhatsApp.',
        h1a: 'Accessories', h1b: 'for laptops and desktops',
        p: 'Accessories and parts for laptops and desktops. What we have is below.',
        listH: 'The accessories we have',
      },
      monitors: {
        title: `Computer monitors in ${CITY.en} | Al-Saleh Computer`,
        desc: 'Computer monitors available in the shop, with the specs written for each one. See what is in stock and ask for the price on WhatsApp.',
        h1a: 'Computer', h1b: 'monitors',
        p: 'Monitors with their size and specs. What we have is below.',
        listH: 'The monitors we have',
      }
    },
    phoneRole: { sales: 'sales', service: 'repairs and support' },
    waChoose: { h: 'Who do you want to message?', p: 'Pick sales or repairs, and the message goes straight to them on WhatsApp.', sales: 'Sales', service: 'Repairs', cancel: 'Cancel' },
    maintCat: 'Repairs', bookCheck: 'Book a check-up',
    count1: 'product', countN: 'products', soon: 'Coming soon',
    home: {
      title: `Al-Saleh Computer | Used laptops and repairs in ${CITY.en}`,
      desc: `Imported used laptops and desktop PCs in ${CITY.en}, with the specs written out for every device, plus repairs in the shop. Ask for the price on WhatsApp.`,
      h1a: 'Your next device', h1b: 'from ', h1hl: 'Al-Saleh', h1c: ' Computer',
      p: "Used imported laptops and desktops, and every one is tested and checked before it leaves the shop. If your machine is acting up, we'll repair it too.",
      shop: 'See what we have', wa: 'Message us on WhatsApp',
      stat1: 'Sales', stat1s: 'Laptops and desktops', stat2: 'Repairs', stat2s: 'In the shop',
      catsH: 'What are you after?', allCats: 'All categories', newH: 'Latest in the shop', allProducts: 'See everything', all: 'All',
      srvH: 'We repair too', srvP: "We don't just sell. If your machine has a problem, bring it in and we'll look at it.",
      srv1: 'Laptop and desktop repairs', srv1s: 'Cracked screen, dead keyboard, a battery that dies fast, overheating, slow, or it will not turn on.',
      srv2: 'We help you pick, within your budget', srv2s: "Tell us the budget and what you use it for, and we'll tell you what fits."
    },
    cta: { h: 'Can\'t find what you\'re after?', p: "Message us on WhatsApp and tell us what you're looking for. If we have something close, we'll say so.", btn: 'Message us on WhatsApp', msg: 'Hi, I am looking for something I could not find on the site.' },
    products: {
      title: 'Used laptops, desktop PCs and accessories | Al-Saleh Computer',
      desc: 'Everything we have right now: imported used laptops, desktop PCs and accessories. Filter by brand, processor, RAM and storage, and ask for the price on WhatsApp.',
      h1a: 'What we have', h1b: 'right now', p: 'Used imported laptops and desktops, plus accessories. Every device has its specs written underneath, and you get the price on WhatsApp.',
      searchPh: 'Search a model or a spec', filter: 'Filter', sort: 'Sort',
      sortNew: 'Latest', sortName: 'Name',
      filterH: 'Filter products', clear: 'Clear all', cancel: 'Cancel', show: 'Show', resultsWord: 'products',
      fCat: 'Category', fBrand: 'Brand', fCpu: 'Processor', fRam: 'RAM', fStorage: 'Storage', fGpu: 'Graphics',
      gpuNone: 'Integrated', gpuAmd2: 'AMD 2GB dedicated',
      countOne: 'product (two versions)', countWord: 'product', countWords: 'products',
      emptyH: 'Nothing matches that',
      empty: "Try clearing the filters, or message us on WhatsApp and tell us what you're after."
    },
    product: {
      home: 'Home', products: 'Products',
      chooseVersion: 'Choose the version', price: 'Price: contact us', priceHint: "Ask and we'll tell you",
      order: 'Order it on WhatsApp', ask: 'Ask the price', details: 'Details',
      specsH: 'Specs', descH: 'About this device', similarH: 'Other devices', faqH: 'Questions we get',
      condH: 'Condition and what was checked', checked: 'Tested and checked before it leaves the shop',
      condP: 'Used and imported, first grade. If you need to know something specific about this machine before you decide, ask us on WhatsApp.',
      longH: 'The full description',
      similarSoon: 'More devices are on the way',
      cond: 'Used, imported · First grade', condUsed: 'Used, imported · First grade',
      inStore: 'Tested and checked',
      rModel: 'Model', rCpu: 'Processor', rRam: 'RAM', rStorage: 'Storage', rGpu: 'Graphics', rScreen: 'Screen', rCond: 'Condition',
      gen6: '6th generation', inch: 'inch', gb: 'GB',
      ramBoth: '16GB or 8GB, depending on the version',
      gpuBoth: '16 version: integrated only<br>8 version: AMD 2GB',
      cpuChip: 'Core i5-6300U, 6th gen', ramChip: n => `${n}GB RAM`, screenChip: '15.6" screen',
      gpuChip: { none: 'No dedicated card', amd2: 'AMD 2GB card' },
      prev: 'Previous photo', next: 'Next photo', viewPhoto: 'View photo'
    },
    art: {
      title: 'Articles on used laptops and repairs | Al-Saleh Computer',
      desc: 'Practical articles on buying a used laptop in Alexandria, what استعمال خارج, استيراد and درجة أولى actually mean, how to check a machine before you buy it, and when to repair or upgrade.',
      h1a: 'Articles', h1b: 'from the shop', p: 'What we tell customers in the shop, written down: how to choose, how to check, and when to repair instead of replace.',
      listH: 'The articles', count: 'articles', mins: 'min read', open: 'Read the article',
      catH: 'Articles for this section', beforeBuy: 'Read before you decide', more: 'More to read', all: 'All articles'
    },
    maint: {
      title: `Laptop and desktop PC repairs in ${CITY.en} | Al-Saleh Computer`,
      desc: `Laptop and desktop PC repairs in our shop in ${CITY.en}: screens, keyboards, batteries, overheating, slow performance and Windows installs. Message us on WhatsApp.`,
      h1a: 'Repairs', h1b: 'for laptops and desktops', p: "We look at the machine and tell you what's wrong with it. The repair happens here in the shop.",
      fixH: 'What we fix',
      s1: 'Laptop repairs', s1s: 'Cracked screen, keyboard not working, a battery that dies fast, overheating, slow, or it will not turn on.',
      s2: 'Desktop repairs', s2s: "We check it, replace the part that's failing, and tune it up.",
      s3: 'Windows and software', s3s: 'Windows installs, drivers, programs, and a clean-up.',
      s4: 'Upgrades', s4s: 'More RAM, or an SSD instead of the hard drive, and the machine gets faster.',
      startH: 'How it goes',
      st1: 'Message us on WhatsApp', st1s: 'Tell us the problem and the model.',
      st2: 'Bring it to the shop', st2s: 'We check it and find the fault.',
      st3: 'We tell you the fix', st3s: "We explain what's needed before we start.",
      st4: 'We fix it, you collect it', st4s: "We'll call you when it's ready.",
      faqH: 'Questions we get',
      faq: [
        ['Do I send it or bring it in?', "Repairs happen here in the shop. Message us on WhatsApp first with the problem and we'll tell you what to do."],
        ['Do you repair every brand?', "Send us the model on WhatsApp and we'll tell you whether we can fix it."],
        ['How do I know what is wrong with it?', 'We check it and tell you the fault and the fix before we start any work.']
      ],
      ctaH: 'Something wrong with your machine?', ctaP: "Send us the problem on WhatsApp and we'll reply.", ctaBtn: 'Message us on WhatsApp',
      msg: 'Hi, I would like to ask about a repair.'
    },
    contact: {
      title: 'Contact | Al-Saleh Computer',
      desc: 'Contact Al-Saleh Computer on the sales WhatsApp, the repairs and support WhatsApp, or by email. We answer price questions and book repairs.',
      h1a: 'Message us', h1b: 'on WhatsApp', p: 'A question about a device, a repair, or not sure what to pick? Send us a message on WhatsApp.',
      address: 'Address', sales: 'Sales WhatsApp', service: 'Repairs WhatsApp', mail: 'Email', fb: 'Facebook page', fbSoon: 'Coming soon',
      mapTitle: 'Shop location on Google Maps', openMaps: 'Open in Google Maps',
      salesMsg: 'Hi, I would like to ask about a product.', serviceMsg: 'Hi, I would like to ask about a repair.'
    },
    footer: { pages: 'Pages', cats: 'Categories', rights: 'All rights reserved', wa: 'WhatsApp', email: 'Email', fb: 'Facebook', fbSoon: 'Facebook (coming soon)', tag: 'SALES • SERVICE', credit: 'Site by Edu-tech' },
    nf: { title: 'Page not found | Al-Saleh Computer', h: 'Page not found', p: 'This link does not work. Go back home, or message us on WhatsApp.', back: 'Home' },
    js: { chips: { cat: 'Category', brand: 'Brand', cpu: 'Processor', ram: 'RAM', storage: 'Storage', gpu: 'Graphics', q: 'Search' }, ramWord: n => `${n}GB` }
  }
};
module.exports = T;
