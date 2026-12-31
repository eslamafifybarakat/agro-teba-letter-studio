/**
 * UI — Interface strings (Arabic / English)
 * ---------------------------------------------------------------
 * Elements carry data-t="key" (text) or data-tp="key" (placeholder);
 * applyTexts() fills them. Letter wording lives in domain/letter.js.
 */
import zh from './locales/zh.js';
import ru from './locales/ru.js';
import ja from './locales/ja.js';
import hi from './locales/hi.js';

export const UI_TEXT = {
  ar: {
    appTitle: 'منشئ خطابات أجرو طيبة', download: 'تنزيل', tabEdit: 'تحرير', tabPreview: 'معاينة',
    design: 'شكل الورقة', details: 'بيانات الخطاب', startFrom: 'ابدأ من نموذج', letterLang: 'لغة الخطاب', digits: 'شكل الأرقام',
    refOn: 'إظهار رقم الصادر', dateOn: 'إظهار التاريخ', subjectOn: 'إظهار الموضوع', refNo: 'رقم الصادر', date: 'التاريخ', subject: 'الموضوع',
    heading: 'العنوان الرئيسي (تحت الموضوع)', headingCenter: 'توسيط العنوان الرئيسي', greeting: 'إظهار «تحية طيبة وبعد»',
    body: 'نص الخطاب', table: 'جدول', addRow: '+ صف', addCol: '+ عمود', delRow: '− صف', clear: 'مسح التنسيق', fontSize: 'حجم الخط', lineH: 'تباعد الأسطر',
    tip: 'الصق النص من Word أو أي مكان وهيتحفظ ترتيب الفقرات والقوائم والجداول. Enter لفقرة جديدة، وShift+Enter لسطر جديد داخل نفس الفقرة. لو المحتوى طويل، الصفحات بتتقسم لوحدها ويتكتب «يتبع».',
    closing: 'الختام', reset: 'استرجاع', showClosing: 'إظهار نص الختام',
    signature: 'الإمضاء', showSig: 'إظهار الإمضاء', sigTitle: 'المسمى الوظيفي', sigName: 'الاسم', sigLine: 'سطر التوقيع المنقط',
    stampGuide: 'دائرة مكان الختم (في المعاينة فقط، لما يكون فيه مساحة ختم)', sigSpace: 'مساحة الإمضاء', sp8: 'صغيرة · 0.8 سم', sp12: 'متوسطة · 1.2 سم', sp16: 'كبيرة · 1.6 سم',
    stampSpace: 'مساحة الختم (تحت الإمضاء)', st0: 'بدون', st18: '1.8 سم', st26: '2.6 سم', sig2On: 'إمضاء تاني (على الجهة المقابلة)',
    plain: 'ورقة بيضاء', plainWm: 'ورقة بيضاء بعلامة مائية', preview: 'المعاينة',
    dlTitle: 'تنزيل الخطاب', dlSub: 'اختار اللغة ونوع الملف والمقاس، وبعدين اضغط تنزيل.', fileType: 'نوع الملف',
    pdfT: 'PDF للطباعة والإرسال', pdfS: 'نسخة نهائية ثابتة الشكل', wordT: 'Word قابل للتعديل', wordS: 'النص يفضل قابل للكتابة',
    size: 'مقاس الورقة', cm: 'سم', quality: 'الجودة', qStd: 'قياسية · 200 DPI · حجم أصغر', qHigh: 'عالية للطباعة · 300 DPI',
    docBg: 'خلفية الورقة', bgAll: 'التصميم في كل الصفحات', bgNone: 'بدون خلفية · للطباعة على ورق مطبوع',
    wordNote: 'ملف Word بيستخدم خط Cairo المجاني من Google Fonts، ثبته على جهازك عشان الشكل يطابق المعاينة.',
    dlPdf: 'تنزيل PDF', dlDoc: 'تنزيل Word', blank: 'خطاب فارغ', pick: 'اختر نموذجًا…', ph: 'اكتب نص الخطاب هنا…',
    working: 'جاري تجهيز الملف…', declined: 'تم إلغاء التنزيل', fail: 'حصلت مشكلة أثناء التجهيز:', langA: 'لغة الموقع', closingA: 'نص الختام', prevA: 'التصميم السابق', nextA: 'التصميم التالي',
    qTitle: 'عرض سعر من واتساب', qCard: 'الصق رسالة العميل من واتساب، واكتب الأسعار، والعرض يطلع جاهز على ورق الشركة.', qOpen: 'الصق طلب واتساب',
    qPaste: '1. الصق طلب واتساب', qPastePh: 'انسخ رسالة العميل من واتساب والصقها هنا', qReadBtn: 'اقرا الطلب', qNew: 'عرض جديد فاضي',
    qNothing: 'ما قدرتش أقرا بيانات من الرسالة دي. اكتبها في الخانات تحت.', qFound: n => (n ? `تمت القراءة: ${n === 1 ? 'منتج واحد' : n === 2 ? 'منتجين' : `${n} منتجات`}. راجع البيانات واكتب الأسعار.` : 'اتقرت بيانات العميل. ضيف المنتجات.'),
    qNotes: 'ملاحظات العميل', qCustomer: '2. العميل', qCustName: 'اسم العميل أو الشركة', qPhone: 'رقم الواتساب (بكود الدولة لو بره مصر)', qLang: 'لغة العرض', qCurrency: 'العملة', qEGP: 'جنيه مصري', qUSD: 'دولار', qEUR: 'يورو',
    qItemsT: '3. المنتجات والأسعار', qName: 'اسم المنتج', qQty: 'الكمية', qUnit: 'الوحدة', qPrice: 'سعر الوحدة', qKg: 'وزن الوحدة بالكيلو (لحساب الأطنان)', qRemove: 'امسح المنتج', qAdd: '+ منتج', qLine: 'الإجمالي',
    qDelivery: '4. التسليم (اختياري)', qNone: 'بدون', qFactory: 'أرض المصنع', qPort: 'تصدير من ميناء', qPortName: 'اسم الميناء', qPortCost: 'تكلفة الميناء', qBasis: 'محسوبة', qPerTon: 'لكل طن', qLump: 'مبلغ إجمالي',
    qTons: 'إجمالي الأطنان (بيتحسب لوحده، واكتبه لو مختلف)', qDest: 'بلد الوصول',
    qTerms: '5. الشروط (اختياري)', qTransport: 'مصاريف النقل', qVatT: 'الضريبة', qVat0: 'ما تتذكرش', qVatIn: 'الأسعار شاملة', qVatEx: 'الأسعار غير شاملة', qVatAdd: 'تتضاف بنسبة', qVatRate: 'النسبة %', qVat: 'الضريبة',
    qSupply: 'مدة التوريد', qPayment: 'طريقة الدفع', qValidity: 'صلاحية العرض',
    qProducts: 'المنتجات', qFactoryTotal: 'على أرض المصنع', qTotal: 'الإجمالي النهائي', qNeed: 'ناقص:', qComma: '، ',
    qMissing: { items: 'منتج واحد على الأقل', name: 'اسم المنتج', qty: 'الكمية', price: 'سعر الوحدة', port: 'اسم الميناء', portCost: 'تكلفة الميناء', tons: 'وزن الوحدة أو إجمالي الأطنان', vatRate: 'نسبة الضريبة' },
    qMake: 'اعمل العرض على ورق الشركة', qChat: 'ابعت للعميل على واتساب، وبعدها ارفق الملف',
    st1: 'الرئيسية', st2: 'الورقة', st3: 'البيانات', st4: 'النص', st5: 'الإمضاء', next: 'التالي', back: 'السابق', langT: 'اختار اللغة',
    outLang: 'لغة الملف (تقدر تختار أكتر من لغة)', outNote: 'خطابك بيفضل زي ما كتبته. الترجمة بخدمة MyMemory المجانية، والنص بيتبعت لها. راجع الترجمة قبل ما تبعت الملف.',
    dlMany: n => `تنزيل ${n} ملفات`, trWorking: l => `بترجم الخطاب: ${l}…`, trFail: 'خدمة الترجمة مش متاحة دلوقتي. اتأكد من النت وجرب تاني، أو جرب بعد شوية.', trNums: 'راجع الأرقام: فيه رقم اتغير في الترجمة', trDone: 'الخطاب اترجم، راجعه',
    retry: 'جرب تاني', cancel: 'إلغاء', rdWorking: 'بقرا ملف الـ PDF…', rdDone: 'النص اتقرا من صورة. راجع الأسماء والأرقام، واكتب مكان كل «؟»', rdText: 'الـ PDF اتفتح، راجع المحتوى',
    ebTitle: 'بتعدل على ملف من السجل', ebHint: 'عدل براحتك، وبعدها تختار تحفظ على القديم ولا كجديد.', ebOld: 'احفظ على القديم', ebNew: 'احفظ كجديد',
    keepT: 'الحفظ في السجل', keepNew: 'احفظ كجديد', keepNewS: 'القديم يفضل زي ما هو', keepOld: 'بدل القديم', keepOldS: 'التعديل ياخد مكانه',
    hKept: 'محفوظ', hSavedOld: 'التعديل اتحفظ مكان القديم', hSavedNew: 'اتحفظ كملف جديد في السجل', hReplaced: 'القديم اتبدل بالجديد',
    hist: 'السجل', hSavedN: n => (n > 1 ? `نزلت الملفات (${n}) واتحفظت في السجل` : 'الملف نزل واتحفظ في السجل'), hHome: 'ارجع للرئيسية', upTitle: 'كمّل على خطاب قديم', upCard: 'ارفع أي PDF، قديم أو جديد، أو افتحه من السجل، والخانات تتملي لوحدها وتعدل عليها.', upBtn: 'ارفع PDF',
    upBad: 'ما قدرتش أقرا الملف ده. اختار PDF سليم ومن غير باسورد.',
    hTitle: 'سجل التنزيلات', hSub: 'كل ملف نزلته من الجهاز ده. اضغط على أي ملف عشان ترجعه وتعدل عليه.', hEmpty: 'لسه مفيش ملفات. أول ما تنزل PDF أو Word هيظهر هنا.',
    hUntitled: 'خطاب من غير موضوع', hDelete: 'احذف من السجل', hClear: 'حذف الكل', hNo: 'لا، سيبه',
    hAsk: 'هل تريد حذف الملف ده من السجل؟', hYes: 'أيوه، احذف', hAskAll: 'هل تريد حذف السجل كله؟', hYesAll: 'أيوه، احذف الكل',
    hAskAllSub: n => `عدد الملفات في السجل: ${n}. الملفات اللي نزلت على جهازك مش هتتمسح.`,
    hGone: 'الملف اتحذف من السجل', hGoneAll: n => `السجل اتحذف (${n})`, hOpened: 'الخطاب اتفتح، عدل عليه براحتك', undo: 'تراجع', close: 'اقفل',
    pages: n => (n === 1 ? 'صفحة واحدة' : n === 2 ? 'صفحتين' : `${n} صفحات`),
  },
  en: {
    appTitle: 'Agro Teba letter studio', download: 'Download', tabEdit: 'Edit', tabPreview: 'Preview',
    design: 'Letterhead design', details: 'Letter details', startFrom: 'Start from a template', letterLang: 'Letter language', digits: 'Digits',
    refOn: 'Show reference number', dateOn: 'Show date', subjectOn: 'Show subject', refNo: 'Reference no.', date: 'Date', subject: 'Subject',
    heading: 'Main heading (below subject)', headingCenter: 'Center the main heading', greeting: 'Show greeting line',
    body: 'Letter body', table: 'Table', addRow: '+ Row', addCol: '+ Col', delRow: '− Row', clear: 'Clear format', fontSize: 'Font size', lineH: 'Line spacing',
    tip: 'Paste from Word or anywhere: paragraphs, lists and tables keep their order. Enter starts a new paragraph, Shift+Enter a new line. Long letters split into pages with a “continued” note.',
    closing: 'Closing', reset: 'Reset', showClosing: 'Show closing line',
    signature: 'Signature', showSig: 'Show signature', sigTitle: 'Job title', sigName: 'Name', sigLine: 'Dotted signature line',
    stampGuide: 'Stamp guide circle (preview only)', sigSpace: 'Signature space', sp8: 'Small · 0.8 cm', sp12: 'Medium · 1.2 cm', sp16: 'Large · 1.6 cm',
    stampSpace: 'Stamp space (below signature)', st0: 'None', st18: '1.8 cm', st26: '2.6 cm', sig2On: 'Second signature (opposite side)',
    plain: 'Plain white paper', plainWm: 'Plain paper + watermark', preview: 'Preview',
    dlTitle: 'Download letter', dlSub: 'Pick the languages, file type and page size, then download.', fileType: 'File type',
    pdfT: 'PDF to print and send', pdfS: 'Final, fixed layout', wordT: 'Editable Word', wordS: 'Text stays editable',
    size: 'Paper size', cm: 'cm', quality: 'Quality', qStd: 'Standard · 200 DPI · smaller file', qHigh: 'High print · 300 DPI',
    docBg: 'Letterhead', bgAll: 'Design on every page', bgNone: 'None · for pre-printed paper',
    wordNote: 'The Word file uses the free Cairo font from Google Fonts; install it so the file matches the preview.',
    dlPdf: 'Download PDF', dlDoc: 'Download Word', blank: 'Blank letter', pick: 'Choose a template…', ph: 'Write the letter here…',
    working: 'Preparing the file…', declined: 'Download cancelled', fail: 'Something went wrong:', langA: 'Site language', closingA: 'Closing line', prevA: 'Previous design', nextA: 'Next design',
    qTitle: 'Quotation from WhatsApp', qCard: 'Paste the customer’s WhatsApp message, add the prices, and get the quotation on company paper.', qOpen: 'Paste a WhatsApp request',
    qPaste: '1. Paste the WhatsApp request', qPastePh: 'Copy the customer’s message from WhatsApp and paste it here', qReadBtn: 'Read the request', qNew: 'New empty quotation',
    qNothing: 'Nothing could be read from this message. Fill in the fields below.', qFound: n => (n ? `Found ${n} product${n === 1 ? '' : 's'}. Check the details and add the prices.` : 'Customer details found. Add the products.'),
    qNotes: 'Customer’s notes', qCustomer: '2. Customer', qCustName: 'Customer or company name', qPhone: 'WhatsApp number (with country code outside Egypt)', qLang: 'Quotation language', qCurrency: 'Currency', qEGP: 'Egyptian pound', qUSD: 'US dollar', qEUR: 'Euro',
    qItemsT: '3. Products and prices', qName: 'Product name', qQty: 'Quantity', qUnit: 'Unit', qPrice: 'Unit price', qKg: 'Weight of one unit in kg (to work out the tons)', qRemove: 'Remove product', qAdd: '+ Product', qLine: 'Total',
    qDelivery: '4. Delivery (optional)', qNone: 'None', qFactory: 'Ex-works', qPort: 'Export from a port', qPortName: 'Port name', qPortCost: 'Port cost', qBasis: 'Charged', qPerTon: 'Per ton', qLump: 'Lump sum',
    qTons: 'Total tons (worked out for you; type it if different)', qDest: 'Destination country',
    qTerms: '5. Terms (optional)', qTransport: 'Transport cost', qVatT: 'VAT', qVat0: 'Not mentioned', qVatIn: 'Prices include it', qVatEx: 'Prices exclude it', qVatAdd: 'Add at a rate', qVatRate: 'Rate %', qVat: 'VAT',
    qSupply: 'Supply time', qPayment: 'Payment', qValidity: 'Validity',
    qProducts: 'Products', qFactoryTotal: 'Ex-works', qTotal: 'Grand total', qNeed: 'Missing:', qComma: ', ',
    qMissing: { items: 'at least one product', name: 'product name', qty: 'quantity', price: 'unit price', port: 'port name', portCost: 'port cost', tons: 'unit weight or total tons', vatRate: 'VAT rate' },
    qMake: 'Put it on company paper', qChat: 'Message the customer on WhatsApp, then attach the file',
    st1: 'Home', st2: 'Paper', st3: 'Details', st4: 'Text', st5: 'Signature', next: 'Next', back: 'Back', langT: 'Choose a language',
    outLang: 'File languages (pick one or more)', outNote: 'Your letter stays as you wrote it. The free MyMemory service translates it, and the text is sent there. Check the translation before you send the file.',
    dlMany: n => `Download ${n} files`, trWorking: l => `Translating: ${l}…`, trFail: 'The translation service is not available. Check your connection and try again, or try later.', trNums: 'Check the numbers: one changed in the translation', trDone: 'Letter translated, please check it',
    retry: 'Try again', cancel: 'Cancel', rdWorking: 'Reading the PDF…', rdDone: 'Text read from an image. Check names and numbers, and fill in every “؟”', rdText: 'PDF opened, please check the text',
    ebTitle: 'Editing a file from the history', ebHint: 'Make your changes, then save over the old one or as a new one.', ebOld: 'Save over the old', ebNew: 'Save as new',
    keepT: 'Keep in the history', keepNew: 'Save as new', keepNewS: 'The old one stays', keepOld: 'Replace the old', keepOldS: 'This version takes its place',
    hKept: 'Saved', hSavedOld: 'Saved over the old version', hSavedNew: 'Saved as a new file in the history', hReplaced: 'The old version was replaced',
    hist: 'History', hSavedN: n => (n > 1 ? `${n} files downloaded and kept in the history` : 'File downloaded and kept in the history'), hHome: 'Back to the main page', upTitle: 'Continue an earlier letter', upCard: 'Upload any PDF, old or new, or open one from the history. The fields fill in and you can edit them.', upBtn: 'Upload PDF',
    upBad: 'This file could not be read. Choose a valid PDF without a password.',
    hTitle: 'Download history', hSub: 'Every file downloaded on this device. Tap one to open and edit it.', hEmpty: 'No files yet. A PDF or Word file appears here once you download it.',
    hUntitled: 'Letter without a subject', hDelete: 'Delete from history', hClear: 'Delete all', hNo: 'No, keep it',
    hAsk: 'Delete this file from the history?', hYes: 'Yes, delete', hAskAll: 'Delete the whole history?', hYesAll: 'Yes, delete all',
    hAskAllSub: n => `Files in the history: ${n}. Files already saved on your device stay there.`,
    hGone: 'File deleted from the history', hGoneAll: n => `History deleted (${n})`, hOpened: 'Letter opened and ready to edit', undo: 'Undo', close: 'Close',
    pages: n => (n === 1 ? '1 page' : `${n} pages`),
  },
};

// Export languages; anything missing there shows in English.
for (const [code, words] of Object.entries({ zh, ru, ja, hi })) UI_TEXT[code] = { ...UI_TEXT.en, ...words };

/** Fill every [data-t] / [data-tp] element and set the document direction. */
export function applyTexts(lang) {
  const t = UI_TEXT[lang];
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  document.title = t.appTitle;
  document.querySelectorAll('[data-t]').forEach(el => { const v = t[el.dataset.t]; if (typeof v === 'string') el.textContent = v; });
  document.querySelectorAll('[data-tp]').forEach(el => { const v = t[el.dataset.tp]; if (typeof v === 'string') el.placeholder = v; });
  document.querySelectorAll('[data-ta]').forEach(el => { const v = t[el.dataset.ta]; if (typeof v === 'string') el.setAttribute('aria-label', v); });
  return t;
}
