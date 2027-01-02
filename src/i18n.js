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
    nav: { home: 'الرئيسية', products: 'المنتجات', accessories: 'الإكسسوارات', maintenance: 'الصيانة', contact: 'تواصل معنا', articles: 'مقالات' },
    menu: 'القائمة', search: 'بحث',
    cats: { laptops: 'لابتوبات', desktops: 'كمبيوتر مكتبي', accessories: 'اكسسوارات', monitors: 'شاشات' },
    // One page per category, built only when the category has at least one published product.
    catPage: {
      laptops: {
        title: `لابتوبات استيراد استعمال خارج في ${CITY.ar} | الصالح للكمبيوتر`,
        desc: `تصفح لابتوبات HP وDell استعمال خارج في ${CITY.ar}، بمعالجات Core i5 وCore i7 وخيارات ذاكرة وتخزين مختلفة. استعرض المواصفات واسأل عن السعر.`,
        h1a: "لابتوبات استيراد (استعمال خارج)", h1b: `في ${CITY.ar}`,
        p: "تجد هنا لابتوبات HP وDell وارد الخارج، بمواصفات كل جهاز وخياراته المتوفرة. اختر حسب طبيعة عملك أو دراستك والميزانية التي تناسبك.",
        blocks: [
          { h: "كيف تختار اللابتوب المناسب؟", ps: [
            "للدراسة والعمل المكتبي: قارن المعالج والذاكرة وسعة التخزين. وجود SSD يساعد عادةً على سرعة تشغيل النظام والبرامج.",
            "للمهام الأكثر تطلبًا: قارن معالجات Core i7 والذاكرة وكروت الشاشة المخصصة في أجهزة Workstation، وتحقق من متطلبات برامجك قبل الاختيار."
          ] },
          { h: "قبل الشراء", ps: [
            "راجع المواصفات والحالة المعلنة لكل جهاز، واسألنا عن السعر الحالي والتفاصيل الخاصة بالوحدة مثل البطارية والشاحن."
          ] }
        ],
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
        title: "إكسسوارات الكمبيوتر وأذرع الألعاب | الصالح للكمبيوتر",
        desc: `تصفح دراعات الألعاب السلكية USB واللاسلكية المتاحة في الصالح للكمبيوتر ب${CITY.ar}. قارن التوافق والألوان والمواصفات والأسعار قبل الطلب.`,
        h1a: "إكسسوارات الكمبيوتر", h1b: "وأذرع الألعاب",
        p: "تشكيلة من أذرع التحكم السلكية واللاسلكية للعب، بألوان وتوصيلات مختلفة.",
        listH: 'الاكسسوارات اللي عندنا',
      },
      monitors: {
        title: `شاشات كمبيوتر استيراد في ${CITY.ar} | الصالح للكمبيوتر`,
        desc: `استعرض شاشات الكمبيوتر وارد الخارج لدى الصالح في ${CITY.ar}، ومنها HP EliteDisplay E243d بمقاس 23.8 بوصة وFull HD وUSB-C. اسأل عن السعر.`,
        h1a: "شاشات كمبيوتر استيراد", h1b: `في ${CITY.ar}`,
        p: "تصفح شاشات الكمبيوتر المتوفرة، وتعرّف على المقاس والدقة ونوع اللوحة والمنافذ قبل اختيار الشاشة المناسبة لمكان عملك.",
        listH: 'الشاشات اللي عندنا',
      }
    },
    phoneRole: { sales: 'مبيعات', service: 'صيانة ودعم' },
    waChoose: { h: 'تكلم مين؟', p: 'اختار مبيعات ولا صيانة، والرسالة بتوصلهم على واتساب.', sales: 'المبيعات', service: 'الصيانة', cancel: 'إلغاء' },
    maintCat: 'صيانة', bookCheck: 'احجز كشف',
    count1: 'منتج', countN: 'منتجات', soon: 'قريباً',
    home: {
      title: `لابتوبات استيراد وصيانة كمبيوتر في ${CITY.ar} | الصالح للكمبيوتر`,
      desc: `الصالح للكمبيوتر في ${CITY.ar}: لابتوبات وشاشات استعمال خارج، إكسسوارات كمبيوتر، وفحص وصيانة الأجهزة داخل المحل. استعرض المنتجات وتواصل معنا.`,
      h1a: 'لابتوبات استيراد', h1b: 'وصيانة كمبيوتر في ', h1hl: 'الإسكندرية', h1c: '',
      p: "اختَر جهازك بثقة. نوفر لابتوبات وشاشات وارد الخارج بمواصفات واضحة، وإكسسوارات للكمبيوتر، وخدمة فحص وصيانة داخل المحل.",
      shop: 'شوف الأجهزة', wa: 'كلمنا على واتساب',
      stat1: 'بيع', stat1s: 'لابتوبات وشاشات', stat2: 'صيانة', stat2s: 'داخل المحل',
      catsH: "تسوّق حسب احتياجك", allCats: 'كل الأقسام', newH: 'آخر اللي وصل', allProducts: 'شوف كل الأجهزة', all: 'الكل',
      show: {
        tabsLabel: "اختار استخدامك",
        use: { study: "للدراسة", office: "للشغل المكتبي", design: "للتصميم" },
        cta: "شوف الجهاز", ask: "اسأل على واتساب", price: "السعر على واتساب",
        all: "تصفح كل الأجهزة"
      },
      needH: "تسوّق حسب احتياجك",
      needPs: [
        "استعرض اللابتوبات المتاحة للدراسة والعمل والاستخدام اليومي، وأجهزة Workstation للأعمال التي تتطلب مواصفات أعلى.",
        "شاشات كمبيوتر وارد الخارج، وملحقات وأذرع تحكم للكمبيوتر بحسب المتوفر."
      ],
      srvH: "صيانة الكمبيوتر واللابتوب", srvP: "هل يعاني جهازك من بطء أو ارتفاع الحرارة أو مشكلة في التشغيل؟ تواصل معنا لتحديد موعد الفحص ومعرفة خيارات الإصلاح أو الترقية.",
      srv1: 'صيانة لابتوب وكمبيوتر', srv1s: 'شاشة مكسورة، لوحة مفاتيح مش شغالة، بطارية بتخلص بسرعة، سخونة، بطء، أو الجهاز مش بيفتح.',
      srv2: "محتار تختار أي جهاز؟", srv2s: "أرسل لنا استخدامك الأساسي وميزانيتك على واتساب، وسنساعدك على مقارنة الخيارات المتاحة."
    },
    cta: { h: 'مش لاقي اللي بتدور عليه؟', p: 'ابعتلنا على واتساب وقولنا بتدور على إيه، وهنقولك لو عندنا.', btn: 'كلمنا على واتساب', msg: 'عايز أسأل عن حاجة مش لاقيها على الموقع' },
    products: {
      title: "لابتوبات وشاشات وإكسسوارات | الصالح للكمبيوتر",
      desc: `استعرض اللابتوبات والشاشات المستوردة وإكسسوارات الكمبيوتر المتوفرة لدى الصالح في ${CITY.ar}. صفِّ النتائج حسب المواصفات وتواصل للسعر والطلب.`,
      h1a: "تصفح أجهزة الكمبيوتر", h1b: "والمستلزمات المتوفرة", p: "تسوّق اللابتوبات والشاشات وارد الخارج والإكسسوارات الجديدة في مكان واحد. استخدم البحث والفلاتر للوصول إلى المنتج المناسب.",
      searchPh: 'دور على Model أو مواصفات', filter: 'تصفية', sort: 'ترتيب',
      sortNew: 'الأحدث', sortName: 'الاسم', sortType: 'حسب النوع',
      filterH: 'تصفية المنتجات', clear: 'مسح الكل', cancel: 'إلغاء', show: 'عرض', resultsWord: 'منتج',
      fCat: 'القسم', fBrand: 'الماركة', fCpu: 'المعالج', fRam: "الذاكرة (RAM)", fStorage: "التخزين", fGpu: 'كارت الشاشة',
      gpuNone: 'مدمج', gpuAmd2: 'AMD منفصل 2 جيجا', gpuNvidia4: 'NVIDIA منفصل 4 جيجا', gpuNvidia2: 'NVIDIA منفصل 2 جيجا',
      countOne: 'منتج (بنسختين)', countWord: 'منتج', countWords: 'منتجات', clearFilters: 'مسح الفلاتر',
      emptyH: 'مفيش حاجة بالمواصفات دي',
      empty: 'جرّب تشيل الفلاتر، أو كلمنا على واتساب وقولنا بتدور على إيه.'
    },
    acc: {
      title: "إكسسوارات الكمبيوتر وأذرع الألعاب | الصالح للكمبيوتر",
      desc: `تصفح دراعات الألعاب السلكية USB واللاسلكية المتاحة في الصالح للكمبيوتر ب${CITY.ar}. قارن التوافق والألوان والمواصفات والأسعار قبل الطلب.`,
      crumb: 'ملحقات',
      h1a: "إكسسوارات الكمبيوتر", h1b: "وأذرع الألعاب",
      typeEmpty: 'مفيش منتجات في القسم ده دلوقتي.',
      p: "تشكيلة من أذرع التحكم السلكية واللاسلكية للعب، بألوان وتوصيلات مختلفة. اعثر على الدراع المناسب لجهازك.",
      listH: 'أقسام الملحقات',
      coversH: 'اللي في القسم ده', productsH: 'المنتجات المتاحة',
      note: 'الموجود بيتغير كل يوم، فاسأل على واتساب عن المتوفر دلوقتي.',
      credit: 'صورة: ',
      ask: 'اسأل عن المتوفر على واتساب',
      waMsg: 'عايز أسأل عن المتوفر في قسم',
      descTail: 'اسأل عن المتوفر على واتساب.',
      footH: 'الملحقات'
    },
    fb: {
      open: 'رأيك يهمنا', title: 'رأيك يهمنا', lead: 'تقييمك بيساعدنا نصلح اللي محتاج تصليح. الرسالة بتتجهز هنا وتتبعت من بريدك انت.',
      rate: 'تقييمك من 1 لـ5', rate5: 'ممتاز', rate1: 'ضعيف',
      comment: 'اكتبلنا رأيك', commentPh: 'إيه اللي عجبك، وإيه اللي محتاج يتحسن؟',
      name: 'الاسم (اختياري)', contact: 'وسيلة تواصل (اختياري)', contactPh: 'تليفون أو إيميل',
      kind: 'رأيك بخصوص', sale: 'بيع', service: 'صيانة',
      cancel: 'إلغاء', send: 'افتح الرسالة في بريدي',
      note: 'مفيش إرسال من الموقع نفسه: الرسالة بتتفتح جاهزة في برنامج البريد عندك وانت اللي بتدوس إرسال. التقييمات مش بتتنشر على الموقع.',
      need: 'اكتب رأيك الأول، وبعدها ابعت.',
      opened: 'الرسالة اتجهزت في برنامج البريد عندك. دوس إرسال من هناك.'
    },
    product: {
      home: 'الرئيسية', products: 'المنتجات',
      chooseVersion: 'اختار النسخة', price: 'السعر: تواصل معنا', priceHint: 'اسأل وهنقولك', priceIs: 'السعر: ', priceFrom: 'من ', priceSetHint: 'اطلب على واتساب',
      order: 'اطلبه', ask: 'اسأل السعر', details: 'التفاصيل',
      quick: 'نظرة سريعة', qvClose: 'إغلاق',
      specsH: 'المواصفات', descH: 'عن الجهاز', similarH: 'أجهزة تانية', faqH: 'أسئلة بتتكرر', navCond: 'الحالة', navLabel: 'أقسام الصفحة',
      condNew: 'جديد', condH: 'الحالة واللي اتشيك عليه', checked: 'متجرب ومتشيك عليه قبل ما يطلع من المحل',
      condP: 'الجهاز استعمال خارج (استيراد) درجة أولى. لو محتاج تعرف حاجة معينة فيه قبل ما تقرر، اسألنا عليها على واتساب.',
      longH: 'التفاصيل الكاملة',
      similarSoon: 'لسه فيه أجهزة جاية',
      cond: 'استعمال خارج · درجة أولى', condUsed: 'استعمال خارج (استيراد) · درجة أولى',
      inStore: 'متجرب ومتشيك عليه',
      rModel: 'Model', rCpu: 'المعالج', rRam: 'RAM', rStorage: 'Hard', rGpu: 'كارت الشاشة', rScreen: 'الشاشة', rCond: 'الحالة',
      gen6: 'الجيل السادس', inch: 'بوصة', gb: 'جيجا',
      ramBoth: '16 جيجا أو 8 جيجا، حسب النسخة',
      gpuBoth: 'النسخة 16: مدمج فقط<br>النسخة 8: AMD 2 جيجا',
      cpuChip: 'Core i5-6300U جيل سادس', ramChip: n => `RAM ${n} جيجا`, screenChip: '15.6 بوصة',
      gpuChip: { none: 'من غير كارت شاشة', amd2: 'كارت AMD 2 جيجا', nvidia4: 'كارت NVIDIA 4 جيجا', nvidia2: 'كارت NVIDIA 2 جيجا' },
      prev: 'الصورة السابقة', next: 'الصورة التالية', viewPhoto: 'عرض الصورة',
      zoomOpen: 'تكبير الصورة', lbLabel: 'صور المنتج', lbClose: 'إغلاق',
      lbZoomIn: 'تكبير', lbZoomOut: 'تصغير', lbReset: 'الحجم الأصلي', lbHint: 'اسحب لتتنقل، وقرّب بإصبعين أو بعجلة الماوس',
      exH: 'استكشف المكونات', exLead: 'اضغط على أي مكوّن عشان تشوف مكانه جوه الجهاز.',
      xpH: 'استكشف الجهاز', xpLead: 'اضغط على أي مواصفة تشوف قيمتها، ولو ليها صورة في المعرض الزر هيوديك عليها.', xpSeePhoto: 'شوفها في الصور', xpFoot: 'القيم دي من مواصفات الإعلان، مش قياس على الجهاز.', xpPhotoOf: 'صورة توضّح الموضع',
      exOpen: 'استكشف المكونات', exReset: 'عرض الجهاز بالكامل', exPart: 'الجزء',
      exChoose: 'اختر مكوّنًا', exPick: 'الجهاز من الداخل', exPickHint: 'اختر الرام أو الـSSD أو البطارية أو أي جزء من القائمة.',
      exFull: 'العرض الكامل', exFullHint: 'اختر أي مكوّن من القائمة.',
      illo: 'الصور دي صور تعريفية للموديل من المصنّع، مش صور الجهاز اللي في المخزن. اطلب صور الجهاز الفعلي على واتساب.',
      illoBadge: 'صورة توضيحية للموديل', grpIllo: 'صور الموديل', grpUnit: 'صور الجهاز الفعلي',
      exNote: 'المخطط مرجعي بيوضّح مكان القطعة، مش إثبات لحالة الجهاز الفعلية. المواصفات المكتوبة من إعلان المحل، وسعة البطارية وصحتها ونوع الـSSD تحتاج فحص الجهاز.',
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
      desc: `فحص وصيانة اللابتوب والكمبيوتر داخل محل الصالح في ${CITY.ar}: أعطال التشغيل والبطء والحرارة والشاشة والكيبورد والويندوز وترقية RAM وSSD.`,
      h1a: "صيانة اللابتوب والكمبيوتر", h1b: `في ${CITY.ar}`, p: "إذا كان جهازك لا يعمل بشكل طبيعي، نبدأ بالفحص لتحديد سبب المشكلة، ثم نوضح لك الحل المقترح قبل بدء الإصلاح داخل المحل.",
      fixH: "خدمات الصيانة",
      s1: "صيانة اللابتوب", s1s: "فحص أعطال الشاشة ولوحة المفاتيح والبطارية والحرارة ومشكلات التشغيل.",
      s2: "صيانة الكمبيوتر المكتبي", s2s: "تشخيص المشكلة وتحديد القطع التي تحتاج إلى إصلاح أو استبدال.",
      s3: "البرامج والنظام", s3s: "تثبيت Windows، والتعريفات، ومعالجة بعض مشكلات التشغيل والبرامج.",
      s4: "ترقية الأجهزة", s4s: "فحص توافق زيادة RAM أو استبدال HDD بوحدة SSD قبل تنفيذ الترقية.",
      startH: "خطوات الصيانة",
      st1: "تواصل معنا على واتساب", st1s: "اشرح المشكلة وموديل الجهاز.",
      st2: "أحضر الجهاز للمحل", st2s: "لفحصه وتحديد العطل.",
      st3: "نوضح العطل والحل والتكلفة", st3s: "قبل بدء العمل.",
      st4: "نبلغك عند اكتمال الإصلاح", st4s: "واستعداد الجهاز للاستلام.",
      faqH: "الأسئلة الشائعة",
      faq: [
        ["هل يمكنني إرسال الجهاز أم يجب إحضاره؟", "تتم الصيانة داخل المحل. تواصل معنا أولًا لمعرفة الخطوة المناسبة لحالتك."],
        ["هل تتعاملون مع جميع الماركات؟", "أرسل موديل الجهاز ووصف المشكلة لنتأكد من إمكانية فحصه وإصلاحه."],
        ["هل يمكن تحديد تكلفة الصيانة قبل الفحص؟", "تختلف التكلفة حسب العطل والقطع المطلوبة. نوضح لك الحل والتكلفة بعد الفحص وقبل بدء الإصلاح."]
      ],
      ctaH: 'جهازك فيه مشكلة؟', ctaP: 'ابعتلنا المشكلة على واتساب، وهنرد عليك.', ctaBtn: 'كلمنا على واتساب',
      msg: 'عايز أسأل عن صيانة جهاز'
,
      form: {
        h2: 'ابعث مشكلة جهازك',
        lead: 'قولنا الجهاز فيه إيه، واختار تبعت على واتساب الصيانة أو الإيميل. الصور والفيديو ترفقهم بنفسك في التطبيق قبل ما تبعت.',
        customer: 'اسم العميل', customerPh: 'اكتب اسمك', internalId: 'المعرف الداخلي', errName: 'اكتب اسمًا صحيحًا.',
        type: 'نوع الجهاز', typePh: 'اختار نوع الجهاز',
        types: ['لابتوب', 'كمبيوتر مكتبي', 'شاشة', 'جهاز آخر'],
        brand: 'الماركة', brandPh: 'HP / Dell / Lenovo',
        model: 'Model', modelPh: 'EliteBook 850 G5',
        fault: 'وصف العطل', faultPh: 'مثال: الجهاز بيسخن وبيفصل بعد نص ساعة',
        channel: 'وسيلة التواصل المناسبة', channelPh: 'اختار وسيلة التواصل',
        channels: ['واتساب', 'تليفون', 'بريد إلكتروني'],
        contact: 'رقم أو بريد للتواصل', contactPh: '01xxxxxxxxx أو بريدك',
        photos: 'صورة للجهاز وصورة للعطل بتوضح أكتر من الوصف. ترفقهم في واتساب أو الإيميل قبل ما تبعت.',
        wa: 'واتساب الصيانة', mail: 'البريد الإلكتروني',
        mailFallback: 'لو مافتحش، ابعت على salehlapstore@gmail.com واكتب الرقم المرجعي في أول الرسالة.',
        honest: 'واتساب أو الإيميل هيفتح برسالة فيها كل التفاصيل، لكن الصور والفيديو لازم ترفقهم انت قبل ما تبعت. الموقع مش بيبعت حاجة لوحده.',
        refLabel: 'الرقم المرجعي للمحادثة', refPlaceholder: 'يظهر بعد كتابة اسمك',
        askSent: 'اتبعت الرسالة؟', sent: 'اتبعت',
        newReq: 'طلب صيانة جديد', newConfirm: 'اضغط تاني للتأكيد', newDone: 'تمسح البيانات وتبدأ طلب جديد.',
        done: 'تمام. لو لسه مرفقتش الصور، ارفقها في نفس المحادثة. رقمك المرجعي: {ref}.',
        errReq: 'الحقل ده مطلوب.',
        errShort: 'اكتب وصف أطول شوية للعطل.',
        errPhone: 'اكتب رقم موبايل صحيح (11 رقم يبدأ بـ 01).',
        errMail: 'اكتب بريد صحيح.',
        msgFirst: 'طلب صيانة', msgType: 'نوع الجهاز', msgDevice: 'الجهاز', msgFault: 'العطل', msgContact: 'التواصل',
        msgAttach: 'هرفق صور الجهاز في نفس المحادثة.', subject: 'طلب صيانة', none: '—'
      }
    },
    contact: {
      title: `تواصل مع الصالح للكمبيوتر في ${CITY.ar}`,
      desc: `زوروا محل الصالح للكمبيوتر ب${CITY.ar}، يوميًا من 2 ظهرًا إلى 12 منتصف الليل. تواصلوا مع المبيعات أو الصيانة على واتساب أو البريد الإلكتروني.`,
      h1a: "تواصل مع", h1b: "الصالح للكمبيوتر", p: `سواء كنت تبحث عن لابتوب أو شاشة، أو تحتاج إلى فحص جهازك، تواصل مع القسم المناسب أو تفضل بزيارتنا في ${CITY.ar}.`,
      address: 'العنوان', hours: 'مواعيد العمل', sales: 'واتساب المبيعات', service: 'واتساب الصيانة', mail: 'البريد الإلكتروني', fb: 'الفيسبوك', fbSoon: 'قريباً',
      mapTitle: 'موقع المحل على خريطة جوجل', mapOpen: 'افتح الخريطة', openMaps: 'افتح في جوجل ماب',
      salesMsg: 'عايز أسأل عن منتج', serviceMsg: 'عايز أسأل عن صيانة جهاز'
    },
    footer: { pages: 'الصفحات', cats: 'الأقسام', rights: 'كل الحقوق محفوظة', wa: 'واتساب', email: 'البريد الإلكتروني', fb: 'فيسبوك', fbSoon: 'فيسبوك (قريباً)', tag: 'بيع • صيانة', credit: 'الموقع من ايديوتك' },
    nf: { title: 'الصفحة مش موجودة | الصالح للكمبيوتر', h: 'الصفحة مش موجودة', p: 'الرابط ده مش شغال. ارجع للرئيسية، أو كلمنا على واتساب.', back: 'الرئيسية' },
    // Favourites are kept on the visitor's own device, so the wording never promises an account,
    // a cart or anything the shop can see.
    fav: {
      add: 'أضف للمفضلة', remove: 'شيل من المفضلة', title: 'المفضلة', clear: 'امسح الكل',
      hold: 'اضغط واستمر لحد ما الدايرة تكتمل', holdKey: 'أو اضغط Space أو Enter واستمر',
      cleared: 'المفضلة اتمسحت من الجهاز ده.', local: 'محفوظة على جهازك بس',
      w1: 'محفوظة', wn: 'محفوظين'
    },
    js: { chips: { cat: 'القسم', brand: 'الماركة', cpu: 'المعالج', ram: 'الذاكرة (RAM)', storage: 'التخزين', gpu: 'كارت الشاشة', q: 'بحث' }, ramWord: n => `${n} جيجا` }
  },
  en: {
    dir: 'ltr', htmlLang: 'en', langSwitch: 'عربي', langSwitchLabel: 'عربي: التبديل إلى العربية',
    city: CITY.en,
    storeDesc: `Sales and repairs of imported laptops and desktop PCs in ${CITY.en}. Every device's specs are written out, and orders and questions go through WhatsApp.`,
    skip: 'Skip to content',
    nav: { home: 'Home', products: 'Products', accessories: 'Accessories', maintenance: 'Repairs', contact: 'Contact', articles: 'Articles' },
    menu: 'Menu', search: 'Search',
    cats: { laptops: 'Laptops', desktops: 'Desktop PCs', accessories: 'Accessories', monitors: 'Monitors' },
    catPage: {
      laptops: {
        title: `Used Imported Laptops in ${CITY.en} | Al-Saleh Computer`,
        desc: `Browse pre-owned HP and Dell laptops in ${CITY.en}, including Core i5 and i7 models with different RAM and storage configurations. Ask for current pricing.`,
        h1a: "Used imported laptops", h1b: `in ${CITY.en}`,
        p: "Compare available HP and Dell laptops by model, processor, memory and storage. Find a configuration that suits your work, studies and budget.",
        blocks: [
          { h: "Choosing the right laptop", ps: [
            "For study and office tasks, compare the processor, RAM and storage. An SSD generally improves startup and application loading.",
            "For more demanding work, compare workstation processors, memory and dedicated graphics against your software requirements."
          ] },
          { h: "Before you buy", ps: [
            "Review the advertised condition and configuration, then contact us for current pricing and unit-specific battery or charger details."
          ] }
        ],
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
        title: "PC Accessories & Game Controllers | Al-Saleh Computer",
        desc: `Shop wired USB and wireless game controllers in ${CITY.en}. Compare connection types, supported devices, colours and available prices before ordering.`,
        h1a: "Computer accessories", h1b: "and game controllers",
        p: "Browse wired and wireless controllers with different connection types and colour options.",
        listH: 'The accessories we have',
      },
      monitors: {
        title: `Used Computer Monitors in ${CITY.en} | Al-Saleh Computer`,
        desc: `Browse imported pre-owned PC monitors in ${CITY.en}, including the HP EliteDisplay E243d 23.8-inch Full HD USB-C docking display. Contact us for pricing.`,
        h1a: "Used computer monitors", h1b: `in ${CITY.en}`,
        p: "Explore available computer monitors and compare screen size, resolution, panel type and connectivity.",
        listH: 'The monitors we have',
      }
    },
    phoneRole: { sales: 'sales', service: 'repairs and support' },
    waChoose: { h: 'Who do you want to message?', p: 'Pick sales or repairs, and the message goes straight to them on WhatsApp.', sales: 'Sales', service: 'Repairs', cancel: 'Cancel' },
    maintCat: 'Repairs', bookCheck: 'Book a check-up',
    count1: 'product', countN: 'products', soon: 'Coming soon',
    home: {
      title: `Used Laptops & Computer Repair in ${CITY.en} | Al-Saleh Computer`,
      desc: `Browse used imported laptops, monitors and PC accessories at Al-Saleh Computer in ${CITY.en}. Contact us for pricing, advice and in-store computer repair.`,
      h1a: 'Imported laptops', h1b: 'and computer repair in ', h1hl: 'Alexandria', h1c: '',
      p: "Find the right device for your needs. Browse imported pre-owned laptops and monitors, PC accessories and in-store diagnostics and repair.",
      shop: 'See what we have', wa: 'Message us on WhatsApp',
      stat1: 'Sales', stat1s: 'Laptops and monitors', stat2: 'Repairs', stat2s: 'In the shop',
      catsH: "Shop by your needs", allCats: 'All categories', newH: 'Latest in the shop', allProducts: 'See everything', all: 'All',
      show: {
        tabsLabel: "Choose what you will use it for",
        use: { study: "For study", office: "For office work", design: "For design" },
        cta: "See the device", ask: "Ask on WhatsApp", price: "Price on WhatsApp",
        all: "Browse all devices"
      },
      needH: "Shop by your needs",
      needPs: [
        "Explore laptops for study, office work and everyday computing, plus mobile workstations for more demanding tasks.",
        "Browse available monitors and gaming controllers."
      ],
      srvH: "Laptop and PC repair", srvP: "Slow performance, overheating or a device that will not start? Contact us to discuss diagnosis, repair or upgrade options.",
      srv1: 'Laptop and desktop repairs', srv1s: 'Cracked screen, dead keyboard, a battery that dies fast, overheating, slow, or it will not turn on.',
      srv2: "Need help choosing?", srv2s: "Tell us your budget and intended use on WhatsApp. We can help you compare the available options."
    },
    cta: { h: 'Can\'t find what you\'re after?', p: "Message us on WhatsApp and tell us what you're looking for. If we have something close, we'll say so.", btn: 'Message us on WhatsApp', msg: 'Hi, I am looking for something I could not find on the site.' },
    products: {
      title: "Laptops, Monitors & PC Accessories | Al-Saleh Computer",
      desc: `Explore available imported pre-owned laptops and monitors, plus new PC accessories in ${CITY.en}. Filter by specifications and contact us for orders.`,
      h1a: "Browse available", h1b: "products", p: "Explore pre-owned imported laptops and monitors, plus new computer accessories. Use search and filters to find the right product.",
      searchPh: 'Search a model or a spec', filter: 'Filter', sort: 'Sort',
      sortNew: 'Latest', sortName: 'Name', sortType: 'By type',
      filterH: 'Filter products', clear: 'Clear all', cancel: 'Cancel', show: 'Show', resultsWord: 'products',
      fCat: 'Category', fBrand: 'Brand', fCpu: 'Processor', fRam: "Memory (RAM)", fStorage: "Storage", fGpu: 'Graphics',
      gpuNone: 'Integrated', gpuAmd2: 'AMD 2GB dedicated', gpuNvidia4: 'NVIDIA 4GB dedicated', gpuNvidia2: 'NVIDIA 2GB dedicated',
      countOne: 'product (two versions)', countWord: 'product', countWords: 'products', clearFilters: 'Clear filters',
      emptyH: 'Nothing matches that',
      empty: "Try clearing the filters, or message us on WhatsApp and tell us what you're after."
    },
    acc: {
      title: "PC Accessories & Game Controllers | Al-Saleh Computer",
      desc: `Shop wired USB and wireless game controllers in ${CITY.en}. Compare connection types, supported devices, colours and available prices before ordering.`,
      crumb: 'Accessories',
      h1a: "Computer accessories", h1b: "and game controllers",
      typeEmpty: 'Nothing in this section right now.',
      p: "Browse wired and wireless controllers with different connection types and colour options.",
      listH: 'Accessory categories',
      coversH: 'What is in this category', productsH: 'Products in this category',
      note: 'What we have changes daily, so ask on WhatsApp what is in stock right now.',
      credit: 'Photo: ',
      ask: 'Ask what is in stock',
      waMsg: 'Hi, I would like to ask what is in stock in the category',
      descTail: 'Ask what is in stock on WhatsApp.',
      footH: 'Accessories'
    },
    fb: {
      open: 'Your opinion matters', title: 'Your opinion matters', lead: 'What you tell us is what we fix. The message is written here and sent from your own mail app.',
      rate: 'Your rating, 1 to 5', rate5: 'Excellent', rate1: 'Poor',
      comment: 'Tell us what you think', commentPh: 'What worked, and what should be better?',
      name: 'Name (optional)', contact: 'How to reach you (optional)', contactPh: 'Phone or email',
      kind: 'This is about', sale: 'Sales', service: 'Repair',
      cancel: 'Cancel', send: 'Open the message in my mail app',
      note: 'Nothing is sent from the site itself: the message opens ready in your mail app and you press send. Reviews are not published on the site.',
      need: 'Write your comment first, then send.',
      opened: 'The message is ready in your mail app. Press send there.'
    },
    product: {
      home: 'Home', products: 'Products',
      chooseVersion: 'Choose the version', price: 'Price: contact us', priceHint: "Ask and we'll tell you", priceIs: 'Price: ', priceFrom: 'from ', priceSetHint: 'Order on WhatsApp',
      order: 'Order', ask: 'Ask price', details: 'Details',
      quick: 'Quick look', qvClose: 'Close',
      specsH: 'Specs', descH: 'About this device', similarH: 'Other devices', faqH: 'Questions we get', navCond: 'Condition', navLabel: 'On this page',
      condNew: 'New', condH: 'Condition and what was checked', checked: 'Tested and checked before it leaves the shop',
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
      gpuChip: { none: 'No dedicated card', amd2: 'AMD 2GB card', nvidia4: 'NVIDIA 4GB card', nvidia2: 'NVIDIA 2GB card' },
      prev: 'Previous photo', next: 'Next photo', viewPhoto: 'View photo',
      zoomOpen: 'Zoom the photo', lbLabel: 'Product photos', lbClose: 'Close',
      lbZoomIn: 'Zoom in', lbZoomOut: 'Zoom out', lbReset: 'Reset zoom', lbHint: 'Swipe to move between photos, pinch or use the mouse wheel to zoom',
      exH: 'Explore the parts', exLead: 'Tap any part to see where it sits inside the machine.',
      xpH: 'Explore the machine', xpLead: 'Tap a spec to see its value. Where a gallery photo shows it, the button takes you to that photo.', xpSeePhoto: 'See it in the photos', xpFoot: 'These values come from the listing, not from a measurement of the unit.', xpPhotoOf: 'Photo showing where it is',
      exOpen: 'Explore the parts', exReset: 'Show the whole machine', exPart: 'Part',
      exChoose: 'Pick a part', exPick: 'Inside the machine', exPickHint: 'Pick the RAM, the SSD, the battery or any part from the list.',
      exFull: 'Whole machine', exFullHint: 'Pick any part from the list.',
      illo: 'These are manufacturer photos of the model, not photos of the unit in stock. Ask on WhatsApp for photos of the actual machine.',
      illoBadge: 'Model illustration', grpIllo: 'Model images', grpUnit: 'Photos of the actual machine',
      exNote: 'The drawing is a reference for where a part sits, not evidence of the condition of this unit. The specs shown come from the shop listing; battery capacity and health, and the exact SSD type, need a check on the machine itself.',
    },
    art: {
      title: 'Articles on used laptops and repairs | Al-Saleh Computer',
      desc: 'Practical articles on buying a used laptop in Alexandria, what استعمال خارج, استيراد and درجة أولى actually mean, how to check a machine before you buy it, and when to repair or upgrade.',
      h1a: 'Articles', h1b: 'from the shop', p: 'What we tell customers in the shop, written down: how to choose, how to check, and when to repair instead of replace.',
      listH: 'The articles', count: 'articles', mins: 'min read', open: 'Read the article',
      catH: 'Articles for this section', beforeBuy: 'Read before you decide', more: 'More to read', all: 'All articles'
    },
    maint: {
      title: `Laptop & Desktop PC Repair in ${CITY.en} | Al-Saleh Computer`,
      desc: `In-store laptop and desktop diagnostics and repairs in ${CITY.en}: startup issues, overheating, screens, keyboards, Windows and compatible SSD or RAM upgrades.`,
      h1a: "Laptop and computer repair", h1b: `in ${CITY.en}`, p: "If your device is not working as expected, we start by diagnosing the issue and explain the proposed solution before repairing it in our shop.",
      fixH: "Repair services",
      s1: "Laptop diagnostics", s1s: "Screens, keyboards, batteries, overheating and startup issues.",
      s2: "Desktop PC diagnostics", s2s: "Identify faulty components and discuss repair or replacement.",
      s3: "Windows and software", s3s: "Installation, drivers and troubleshooting common software issues.",
      s4: "Upgrades", s4s: "Check compatibility for additional RAM or an SSD before upgrading.",
      startH: "How it works",
      st1: "Contact us on WhatsApp", st1s: "With your model and symptoms.",
      st2: "Bring the device to the shop", st2s: "For diagnosis.",
      st3: "We explain the issue and cost", st3s: "Before starting work.",
      st4: "We let you know when it is ready", st4s: "And you collect the device.",
      faqH: "Frequently asked questions",
      faq: [
        ["Should I bring my device in?", "Repairs are performed in the shop. Contact us first so we can advise on the next step."],
        ["Can you repair my brand?", "Tell us your model and symptoms so we can confirm what we can do."],
        ["Can you quote the repair before diagnosis?", "Cost depends on the fault and parts required. We explain the proposed solution and cost after diagnosis, before starting work."]
      ],
      ctaH: 'Something wrong with your machine?', ctaP: "Send us the problem on WhatsApp and we'll reply.", ctaBtn: 'Message us on WhatsApp',
      msg: 'Hi, I would like to ask about a repair.'
,
      form: {
        h2: 'Send us your device problem',
        lead: 'Tell us what the machine is doing, then send it on maintenance WhatsApp or email. You attach the photos and video yourself in the app before sending.',
        customer: 'Your name', customerPh: 'Enter your name', internalId: 'Internal ID', errName: 'Enter a valid name.',
        type: 'Device type', typePh: 'Choose a device type',
        types: ['Laptop', 'Desktop PC', 'Monitor', 'Other device'],
        brand: 'Brand', brandPh: 'HP / Dell / Lenovo',
        model: 'Model', modelPh: 'EliteBook 850 G5',
        fault: 'What is wrong', faultPh: 'e.g. it heats up and shuts down after half an hour',
        channel: 'Best way to reach you', channelPh: 'Choose a way to reach you',
        channels: ['WhatsApp', 'Phone call', 'Email'],
        contact: 'Phone or email', contactPh: '01xxxxxxxxx or your email',
        photos: 'A photo of the device and one of the fault says more than words. Attach them in WhatsApp or email before sending.',
        wa: 'Maintenance WhatsApp', mail: 'Email',
        mailFallback: 'If it does not open, send to salehlapstore@gmail.com and put the reference number at the start of your message.',
        honest: 'WhatsApp or email opens with all the details in the message, but you attach the photos and video yourself before sending. The site never sends anything by itself.',
        refLabel: 'Conversation reference', refPlaceholder: 'Enter your name to see your reference',
        askSent: 'Did you send it?', sent: 'I sent it',
        newReq: 'Start a new request', newConfirm: 'Press again to confirm', newDone: 'This clears the form and starts a new request.',
        done: 'Done. If you have not attached the photos yet, add them in the same conversation. Your reference: {ref}.',
        errReq: 'This field is required.',
        errShort: 'Please describe the fault in a bit more detail.',
        errPhone: 'Enter a valid Egyptian mobile number (11 digits starting 01).',
        errMail: 'Enter a valid email.',
        msgFirst: 'Repair request', msgType: 'Device type', msgDevice: 'Device', msgFault: 'Fault', msgContact: 'Contact',
        msgAttach: 'I will attach the device photos in this conversation.', subject: 'Repair request', none: '—'
      }
    },
    contact: {
      title: `Contact Al-Saleh Computer in ${CITY.en}`,
      desc: `Visit Al-Saleh Computer in ${CITY.en}, open daily 2 PM–midnight. Contact sales or repair support on WhatsApp, or send us an email.`,
      h1a: "Contact", h1b: "Al-Saleh Computer", p: `Get help choosing a laptop or monitor, arrange diagnostics or visit us at our ${CITY.en} shop.`,
      address: 'Address', hours: 'Opening hours', sales: 'Sales WhatsApp', service: 'Repairs WhatsApp', mail: 'Email', fb: 'Facebook page', fbSoon: 'Coming soon',
      mapTitle: 'Shop location on Google Maps', mapOpen: 'Open the map', openMaps: 'Open in Google Maps',
      salesMsg: 'Hi, I would like to ask about a product.', serviceMsg: 'Hi, I would like to ask about a repair.'
    },
    footer: { pages: 'Pages', cats: 'Categories', rights: 'All rights reserved', wa: 'WhatsApp', email: 'Email', fb: 'Facebook', fbSoon: 'Facebook (coming soon)', tag: 'SALES • SERVICE', credit: 'Site by Edu-tech' },
    nf: { title: 'Page not found | Al-Saleh Computer', h: 'Page not found', p: 'This link does not work. Go back home, or message us on WhatsApp.', back: 'Home' },
    fav: {
      add: 'Save to favourites', remove: 'Remove from favourites', title: 'Favourites', clear: 'Clear all',
      hold: 'Press and hold until the ring completes', holdKey: 'or hold Space or Enter',
      cleared: 'Favourites cleared on this device.', local: 'Saved on this device only',
      w1: 'saved item', wn: 'saved items'
    },
    js: { chips: { cat: 'Category', brand: 'Brand', cpu: 'Processor', ram: 'Memory (RAM)', storage: 'Storage', gpu: 'Graphics', q: 'Search' }, ramWord: n => `${n}GB` }
  }
};
module.exports = T;
