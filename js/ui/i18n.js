/**
 * UI — Interface strings (Arabic / English)
 * ---------------------------------------------------------------
 * Elements carry data-t="key" (text) or data-tp="key" (placeholder);
 * applyTexts() fills them. Letter wording lives in domain/letter.js.
 */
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
    dlTitle: 'تنزيل الخطاب', dlSub: 'اختار نوع الملف والمقاس، وبعدين اضغط تنزيل.', fileType: 'نوع الملف',
    pdfT: 'PDF للطباعة والإرسال', pdfS: 'نسخة نهائية ثابتة الشكل', wordT: 'Word قابل للتعديل', wordS: 'النص يفضل قابل للكتابة',
    size: 'مقاس الورقة', cm: 'سم', quality: 'الجودة', qStd: 'قياسية · 200 DPI · حجم أصغر', qHigh: 'عالية للطباعة · 300 DPI',
    docBg: 'خلفية الورقة', bgAll: 'التصميم في كل الصفحات', bgNone: 'بدون خلفية · للطباعة على ورق مطبوع',
    wordNote: 'ملف Word بيستخدم خط Cairo المجاني من Google Fonts، ثبته على جهازك عشان الشكل يطابق المعاينة.',
    dlPdf: 'تنزيل PDF', dlDoc: 'تنزيل Word', blank: 'خطاب فارغ', pick: 'اختر نموذجًا…', ph: 'اكتب نص الخطاب هنا…',
    working: 'جاري تجهيز الملف…', saved: 'تم الحفظ ✓', declined: 'تم إلغاء التنزيل', fail: 'حصلت مشكلة أثناء التجهيز:', lang: 'English', langA: 'تغيير لغة الواجهة إلى الإنجليزية', closingA: 'نص الختام', prevA: 'التصميم السابق', nextA: 'التصميم التالي',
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
    dlTitle: 'Download letter', dlSub: 'Pick a file type and page size, then download.', fileType: 'File type',
    pdfT: 'PDF to print and send', pdfS: 'Final, fixed layout', wordT: 'Editable Word', wordS: 'Text stays editable',
    size: 'Paper size', cm: 'cm', quality: 'Quality', qStd: 'Standard · 200 DPI · smaller file', qHigh: 'High print · 300 DPI',
    docBg: 'Letterhead', bgAll: 'Design on every page', bgNone: 'None · for pre-printed paper',
    wordNote: 'The Word file uses the free Cairo font from Google Fonts; install it so the file matches the preview.',
    dlPdf: 'Download PDF', dlDoc: 'Download Word', blank: 'Blank letter', pick: 'Choose a template…', ph: 'Write the letter here…',
    working: 'Preparing the file…', saved: 'Saved ✓', declined: 'Download cancelled', fail: 'Something went wrong:', lang: 'العربية', langA: 'Switch interface to Arabic', closingA: 'Closing line', prevA: 'Previous design', nextA: 'Next design',
    pages: n => (n === 1 ? '1 page' : `${n} pages`),
  },
};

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
