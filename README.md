<div align="center">

<img src="assets/logos/logo-horizontal.svg" alt="Agro Teba International" width="380">

# منشئ خطابات أجرو طيبة
### Agro Teba Letter Studio

**اختار شكل الورقة ← اكتب الخطاب ← نزّله PDF أو Word**

### 🔗 [letter.agrotebaint.com](https://letter.agrotebaint.com/)

![HTML](https://img.shields.io/badge/HTML-1-E34F26) ![CSS](https://img.shields.io/badge/CSS-6_files-1572B6) ![JavaScript](https://img.shields.io/badge/JS-ES_Modules-F7DF1E) ![Lighthouse](https://img.shields.io/badge/Lighthouse-100_desktop-0E3B23) ![Vercel](https://img.shields.io/badge/Vercel-live-000000?logo=vercel)

</div>

<img src="assets/social/og-image.jpg" alt="Agro Teba Letter Studio" width="100%">

---

## 📑 المحتويات

1. [المميزات](#-المميزات)
2. [التشغيل في دقيقة](#-التشغيل-في-دقيقة)
3. [النشر على الإنترنت](#-النشر-على-الإنترنت)
4. [ترتيب الفولدرات](#-ترتيب-الفولدرات)
5. [إزاي الملفات بتستدعي بعض](#-إزاي-الملفات-بتستدعي-بعض)
6. [عايز أعدل حاجة؟](#-عايز-أعدل-حاجة)
7. [الـ SEO ومعاينة المشاركة](#-الـ-seo-ومعاينة-المشاركة)
8. [English summary](#-english-summary)

---

## ✨ المميزات

| | الميزة |
|:-:|---|
| 🧾 | **عرض سعر من واتساب**: الصق رسالة العميل، اكتب الأسعار، واختار أرض المصنع أو ميناء، والجدول والإجمالي يتعملوا لوحدهم |
| 🖼️ | **13 شكل ورقة**: 11 تصميم + ورقة بيضاء + ورقة بيضاء بعلامة مائية |
| 🔁 | **ارفع PDF وعدّله**: أي PDF، قديم أو جديد، بيتملي في الخانات |
| 🕘 | **سجل التنزيلات**: كل ملف نزل على الجهاز ده، تفتحه أو تحذفه بتأكيد وتراجع 10 ثواني |
| 📐 | مقاس **A4** و**Letter**، والقياسات بالسنتيمتر |
| 🗓️ | رقم الصادر، التاريخ، الموضوع — كل واحد يظهر أو يختفي، والنقط بتختفي لما تكتب |
| 📝 | محرر نص: **عريض**، محاذاة، قوائم، **جداول**، ولصق من Word بنفس الترتيب |
| 📄 | تقسيم صفحات تلقائي + «يتبع في الصفحة التالية» + تكرار رأس الجدول |
| 🖊️ | إمضاءين، مساحة إمضاء، ومساحة ختم **تحت** الإمضاء |
| ⬇️ | تنزيل **PDF** (200 / 300 DPI) أو **Word** قابل للتعديل |
| 🌐 | **6 لغات**: عربي، English، 中文، Русский، 日本語، हिन्दी للواجهة، وتنزيل الخطاب مترجم لأي لغة منهم |
| ⚡ | **Lighthouse:** 100 في كل البنود على الكمبيوتر — وعلى الموبايل 95+ أداء و 100 في الباقي |

> كل حاجة شغالة **جوه المتصفح ومجانًا** — مفيش سيرفر ولا قاعدة بيانات، والمكتبات والخطوط جوه المشروع. الترجمة بس بتستخدم خدمة MyMemory المجانية.

---

## 🚀 التشغيل في دقيقة

> ⚠️ لازم يتفتح من **سيرفر**، مش بدبل كليك على `index.html` (المتصفح بيمنع ES Modules من الملفات المحلية).

**بـ Python** (موجود على معظم الأجهزة):

```bash
python -m http.server 8080
```

**أو بـ Node.js:**

```bash
npm install
npm start
```

وبعدين افتح 👉 **http://localhost:8080**

---

## 🌍 النشر على الإنترنت

### Vercel (المستخدم حاليًا)

الموقع منشور على **[agro-teba-letter-studio.vercel.app](https://agro-teba-letter-studio.vercel.app/)** ومربوط بالمستودع ده:

- أي تعديل يتعمله `push` على فرع `main` ← Vercel يبني الموقع (`npm run build`) وينشره لوحده خلال دقيقة.
- كل إعدادات النشر موجودة في ملف [`vercel.json`](vercel.json): أمر البناء، فولدر `dist/`، والكاش.
- مجاني بالكامل على خطة Vercel Hobby.

### Hostinger: letter.agrotebaint.com

1. `tools/release/release.sh` بيبني الموقع ويرفعه على فرع `hostinger`.
2. على السيرفر: `~/deploy/agro-deploy.sh letter` بيسحب الفرع بعد نسخة احتياطية.

### أي استضافة تانية

```bash
npm install
npm run build      # بيطلع فولدر dist/ جاهز ومضغوط
```

ارفع محتوى **`dist/`** على الاستضافة.

### ⚠️ خطوة مهمة بعد ما تعرف رابط الموقع

عشان صورة المشاركة تظهر في واتساب وفيسبوك وغيرهم، اكتب رابطك الحقيقي مرة واحدة:

```bash
python tools/seo/set_site_url.py https://رابط-موقعك/
```

---

## 🗂️ ترتيب الفولدرات

```
agro-teba-letter-studio/
│
├── 📄 index.html            ← الصفحة (HTML)
│
├── 🎨 css/                  ← كل الستايل (CSS)
│   ├── main.css             ← الملف الرئيسي: بيستدعي الباقيين
│   ├── tokens.css           ← الألوان والخطوط
│   ├── base.css             ← الأساسيات
│   ├── layout.css           ← تقسيم الصفحة
│   ├── components.css       ← الأزرار، الحقول، القوائم، النوافذ
│   └── letter.css           ← شكل الخطاب المطبوع (بالمللي)
│
├── ⚙️ js/                   ← كل الكود (JavaScript)
│   ├── main.js              ← الملف الرئيسي: بيستدعي الباقيين
│   ├── config/              ← الإعدادات والمسارات
│   ├── shared/              ← أدوات صغيرة مشتركة
│   ├── domain/              ← قواعد الخطاب (من غير واجهة)
│   ├── application/         ← العمليات: تقسيم الصفحات، PDF، Word
│   ├── infrastructure/      ← التعامل مع المتصفح: تنزيل، حفظ، تحميل
│   └── ui/                  ← الواجهة: القوائم، المحرر، المعاينة
│
├── 📦 data/                 ← البيانات (JSON)
│   ├── designs.json         ← أشكال الورق وقياساتها
│   └── templates.json       ← نماذج الخطابات
│
├── 🖼️ assets/               ← الصور والملفات
│   ├── logos/               ← اللوجوهات (SVG + PNG) + الأصلية في source/
│   ├── letterheads/         ← خلفيات الورق (WebP للمعاينة، JPG للتصدير)
│   ├── thumbs/              ← صور مصغرة
│   ├── icons/               ← أيقونات الموقع والموبايل
│   ├── social/              ← صورة المشاركة 1200×630
│   ├── print/               ← PDF فيكتور لكل تصميم للمطبعة
│   ├── fonts/               ← Cairo + Montserrat
│   └── vendor/              ← مكتبات PDF و Word
│
├── 🛠️ tools/                ← أدوات المطوّر
│   ├── build.mjs            ← نسخة النشر المضغوطة (dist/)
│   ├── letterheads/         ← مولّد تصاميم الورق (Python)
│   └── seo/                 ← تغيير رابط الموقع
│
└── 📚 docs/ARCHITECTURE.md  ← شرح المعمارية بالتفصيل
```

---

## 🔗 إزاي الملفات بتستدعي بعض

```
index.html
 ├── <link href="css/main.css">
 │      └── @import tokens.css · base.css · layout.css · components.css · letter.css
 │
 └── <script type="module" src="js/main.js">
        └── import  ui/*  →  application/*  →  domain/*
                     └──→  infrastructure/*  →  config/* · shared/*
```

| الطبقة | دورها | مثال |
|---|---|---|
| `js/domain` | قواعد الخطاب، من غير أي واجهة | مكان الإمضاء بالمللي |
| `js/application` | العمليات الأساسية | تقسيم الصفحات، إنشاء PDF |
| `js/infrastructure` | التعامل مع المتصفح | تنزيل الملف، حفظ المسودة |
| `js/ui` | اللي بتشوفه وتضغط عليه | القوائم، المحرر، المعاينة |

> 💡 كل ملف في أوله تعليق بيشرح دوره، وكل جزء جواه عليه تعليق.

---

## 🛠️ عايز أعدل حاجة؟

| عايز تغيّر… | افتح الملف |
|---|---|
| اسم ومسمى الإمضاء الافتراضي، التحية، الختام | `js/domain/letter.js` |
| كلام الواجهة (عربي / إنجليزي) | `js/ui/i18n.js` |
| نماذج الخطابات الجاهزة | `data/templates.json` |
| الألوان والخطوط | `css/tokens.css` |
| بيانات التواصل في الورق أو شكل تصميم | `tools/letterheads/designs.py` ثم `python build.py` |
| العنوان والوصف وصورة المشاركة | `<head>` في `index.html` + `assets/social/og-image.jpg` |
| رابط الموقع | `python tools/seo/set_site_url.py https://…/` |

---

## 🔍 الـ SEO ومعاينة المشاركة

| | |
|---|---|
| 🏷️ **Meta** | عنوان، وصف، canonical، hreflang، robots |
| 💬 **Open Graph + Twitter** | صورة 1200×630 + عنوان + وصف ← بتظهر في واتساب، فيسبوك، تيليجرام، لينكدإن، X، Slack |
| 🧩 **JSON-LD** | بيانات منظمة للشركة والتطبيق لجوجل |
| 🗺️ **sitemap.xml + robots.txt** | للأرشفة |
| 📱 **manifest + icons** | تقدر تضيفه للشاشة الرئيسية في الموبايل |
| ⚡ **محتوى جاهز في HTML** | أول صفحة وقائمة التصاميم بيظهروا قبل JavaScript |

---

## 📝 ملاحظات

- **Word:** ثبّت خط [Cairo](https://fonts.google.com/specimen/Cairo) على الجهاز عشان الملف يطابق المعاينة.
- **PDF:** كل صفحة = خلفية التصميم + طبقة النص بدقة 200 أو 300 DPI، فالشكل مطابق للمعاينة.
- **المطبعة:** ملفات PDF فيكتور لكل تصميم في `assets/print/letterheads-vector`.
- **التراخيص:** الكود والتصاميم ملك Agro Teba International — المكتبات والخطوط في [NOTICE.md](NOTICE.md).

---

## 🇬🇧 English summary

**Agro Teba Letter Studio** — pick one of 13 letterheads, write the letter (rich text, lists, tables), watch it paginate live on A4/Letter, export **PDF** or editable **Word**. Arabic/English UI, responsive, no server.

```bash
python -m http.server 8080        # run locally → http://localhost:8080
npm install && npm run build      # optimised site → dist/
python tools/seo/set_site_url.py https://your-site/   # set the public URL for link previews
```

- `index.html` → links **one** stylesheet (`css/main.css`, which `@import`s the rest) and **one** script (`js/main.js`, which `import`s the rest).
- Code is layered (DDD): `js/domain` → `js/application` → `js/infrastructure` / `js/ui`. See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- Live on **Vercel**: https://agro-teba-letter-studio.vercel.app/ — every push to `main` is built (`npm run build`) and deployed automatically (`vercel.json`).
