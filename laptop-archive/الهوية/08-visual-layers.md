# طبقات الخلفية والزجاج — مواصفات لـ Claude Code

الهدف: كل شاشة تتبني من **خمس طبقات** ثابتة، بدل الرسم المسطّح الحالي (الـ SVG المرسوم داخل الواجهة). كل الطبقات CSS وSVG، من غير صور ثقيلة.
المرجع المرئي: `identity/previews/entry_day_d.png` و`entry_night_d.png` (نفس شاشة الدخول الحية بعد الطبقات).
عرض حي للطريقة: `identity/tools/restyle.py` (بيحقن الطبقات في الموقع الحي ويصوّره).

---

## الطبقات بالترتيب (من تحت لفوق)

| # | الطبقة | من شنو | ملاحظة |
|---|---|---|---|
| ١ | الأساس | تدرّج خطّي ١٦٥° من ٣ درجات في نفس العائلة | ما لون سادة أبداً |
| ٢ | الهالات | ٢–٣ دوائر ضوء ضبابية (radial-gradient) | واحدة دافية ورا العنصر البطل (سراج)، وواحدة باردة في الركن المقابل |
| ٣ | النقش | أيقونات `identity/icons/*.svg` بخط واحد | شفافية ٠٫١٥–٠٫٣٠ + قناع بيخفيه تحت المحتوى |
| ٤ | الحبيبات | ضوضاء SVG خفيفة، `mix-blend-mode: overlay` | شفافية ٠٫٠٦–٠٫٠٨، ثابتة في كل الشاشات |
| ٥ | الأسطح الزجاجية | البطاقات والأزرار والفقاعات | `backdrop-filter` فوق الطبقات ٢ و٣ |

## الوصفتين الجاهزتين

### نهار (الافتراضي — الدخول، الخريطة، الجواز، الدروس)
```css
--bg-base: linear-gradient(165deg,#FFF8EC 0%,#F7E7CB 50%,#EAD5B7 100%);
--bg-orbs: radial-gradient(circle at 80% 28%,rgba(255,182,39,.42),transparent 34%),
           radial-gradient(circle at 8% 88%,rgba(31,95,173,.16),transparent 38%),
           radial-gradient(circle at 55% 112%,rgba(217,100,58,.22),transparent 42%);
--pattern-color: #B98F55;  --pattern-opacity: .30;
--glass-bg: rgba(255,251,243,.52);  --glass-edge: rgba(255,255,255,.75);
--glass-shadow: 0 1px 0 rgba(255,255,255,.9) inset, 0 18px 40px -14px rgba(91,59,38,.35);
--on-glass: #2B2118;
```

### ليل (وقت الراحة، بيتنا، الشهادات)
```css
--bg-base: linear-gradient(165deg,#232C52 0%,#1B2340 55%,#141A33 100%);
--bg-orbs: radial-gradient(circle at 80% 28%,rgba(255,182,39,.30),transparent 32%),
           radial-gradient(circle at 10% 85%,rgba(46,196,196,.18),transparent 38%),
           radial-gradient(circle at 50% 115%,rgba(123,97,201,.30),transparent 45%);
--pattern-color: #FFE08A;  --pattern-opacity: .16;
--glass-bg: rgba(255,255,255,.09);  --glass-edge: rgba(255,255,255,.22);
--glass-shadow: 0 1px 0 rgba(255,255,255,.18) inset, 0 18px 40px -14px rgba(0,0,0,.55);
--on-glass: #FFFFFF;
```

### العوالم الستة
نفس وصفة النهار، لكن الأساس والهالات من `tokens.worlds.<id>`:
- الأساس: `skyBottom` ← `ground`.
- الهالة الدافية: `primary`. الهالة الباردة: `water`.
- لون النقش: `primary` بشفافية ٠٫٢٥.
- النقش: أيقونات العالم الخمسة بس (جدول الاتجاهات تحت). الشاشات العامة: العشرين مع بعض.

## الزجاج
```css
.glass {
  background: var(--glass-bg);
  -webkit-backdrop-filter: blur(20px) saturate(1.5);
  backdrop-filter: blur(20px) saturate(1.5);
  border: 1px solid var(--glass-edge);
  box-shadow: var(--glass-shadow);
  border-radius: var(--radius-card); /* 24 */
  color: var(--on-glass);
}
/* الأجهزة الضعيفة أو المتصفحات اللي ما بتدعم الزجاج */
@supports not (backdrop-filter: blur(1px)) { .glass { background: color-mix(in srgb, var(--glass-bg) 100%, #FFFBF3 70%); } }
@media (prefers-reduced-transparency: reduce) { .glass { backdrop-filter: none; } }
```
- الزجاج بيشتغل بس لو في حاجة وراه: الهالات والنقش لازم يكونوا موجودين في كل شاشة فيها زجاج.
- ما أكتر من ٦ أسطح زجاجية ظاهرة في نفس الوقت (تكلفة الـ blur على الهواتف الضعيفة). القوائم الطويلة: البطاقات صلبة، والحاوية بس زجاج.
- التباين: نص على زجاج النهار = حبر (#2B2118)، وعلى زجاج الليل = أبيض. نفس حدود `tokens.contrast`.

## النقش (مكوّن واحد)
- مكوّن `<HeritagePattern set="all|east|west|north|center" />`: `<svg>` واحد فيه `<symbol>` لكل أيقونة، و`<use>` في شبكة متدرّجة (كل صف مزاح نص خانة).
- اللون عن طريق `currentColor` من `--pattern-color`. الأيقونات خط معبّى (ما stroke)، فبنضيف `stroke="currentColor"` بسماكة صغيرة عشان كل الأيقونات تطلع بنفس الوزن.
- مقاس الأيقونة: ١٥٠ بكسل حاسوب، ٧٠–٩٠ هاتف. المسافات: ٣٣٠ × ٢٦٠ حاسوب.
- الأيقونات العريضة (نسبة > ١٫٦: الكبري، قصر علي دينار، البرش): أوسع ×١٫٤٥.
- ترتيب الأيقونات بحيث ما في أيقونتين زي بعض جنب بعض، وفي «الكل» ما في أيقونتين من نفس الاتجاه جنب بعض.
- **القناع إلزامي:** النقش بيختفي تحت منطقة المحتوى وبيظهر في الأطراف:
```css
/* حاسوب */ mask-image: radial-gradient(ellipse 62% 48% at 50% 58%, transparent 35%, #000 85%);
/* هاتف */  mask-image: radial-gradient(ellipse 80% 42% at 50% 52%, transparent 30%, #000 82%);
```
  لكل شاشة، مركز القناع = مركز منطقة المحتوى من `identity/05-assets-paths.md`.

| الاتجاه | الأيقونات |
|---|---|
| الشرق (كسلا، سواكن) | suakin-gate, khulal, kassala-mountain, khanjar, iron-jabana |
| الغرب (مرة) | nugara, hashab, tabag, ali-dinar-palace, qutiya |
| الشمال (مروي، الساقية) | meroe-pyramids, nubian-door, nubian-plate, nubian-birish, nile-boat |
| الوسط (المقرن) | burj-alfateh, republican-palace, sudan-railways, blue-nile-bridge, cotton-boll |

## إصلاحات لاحظتها في الشاشة الحالية
1. وهج سراج ظاهر كمستطيل فاتح بحواف (واضح على الليل): لازم يكون `radial-gradient` دائري ناعم، أو يتشال ونعتمد على الهالة الدافية.
2. علامة «+» في «ضيف جديد» زرقاء على زجاج الليل = تباين ضعيف: على الليل تبقى بلون `glow`.
3. الحلقة المنقطة حوالين «+» تبقى بلون `--glass-edge` عشان تمشي مع الوصفتين.

## الحركة (اختياري، خفيف)
- الهالات تتحرك ببطء شديد (٢٠–٣٠ ثانية للدورة، إزاحة ≤ ٤٪)، وتقيف مع `prefers-reduced-motion`.
- النقش ثابت. ما في دوران ولا حركة للأيقونات.

## ممنوع
- خلفية لون سادة من غير الطبقات ٢ و٣.
- النقش بشفافية فوق ٠٫٣٥، أو من غير قناع.
- أكتر من ٤ عائلات لونية في الشاشة الواحدة (قاعدة الهوية).
- رسومات الحبر الكبيرة (`identity/stickers`) جوه النقش. دي بس للوحات الكبيرة (الشهادة، مدخل العالم) لو اتطلبت.
