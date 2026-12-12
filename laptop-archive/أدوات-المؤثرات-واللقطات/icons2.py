# read the book file from disk right now and change ONLY the «الأيقونة:» lines (rule ٨)
import re
P = r'C:\Users\ambsa\عمران\app\المناهج\الصف الخامس\علوم\علوم.md'
NEW = {1: ('رئتان مع القصبة الهوائية والشعب: فكرة التنفس', 'icon-lungs'), 2: ('رحلة الطعام: المريء ثم المعدة ثم الأمعاء', 'icon-digestion'),
 3: ('نبتة تظهر عروق أوراقها: تصنيف النباتات', 'icon-plant'), 4: ('زهرة على ساقها: النباتات الزهرية', 'icon-flower'), 5: ('بادرة بفلقتين خارجة من البذرة', 'icon-seedling'),
 6: ('هيكل سمكة يظهر العمود الفقري: الحيوانات الفقارية', 'icon-backbone'), 7: ('حلزون: حيوان بلا عمود فقري', 'icon-snail'), 8: ('حنفية ماء: مصادر الماء واستخداماته', 'icon-tap'),
 9: ('قطرة ماء: خواص الماء', 'icon-drop'), 10: ('سحابة ومطر: دورة الماء', 'icon-rain'), 11: ('كوب ماء عكر: تلوث الماء', 'icon-polluted'),
 12: ('كرة تتدحرج: الحركة', 'icon-motion'), 13: ('ثمرة مانجو تسقط من الغصن: الجاذبية', 'icon-gravity'), 14: ('بالون وشحنات: الكهرباء الساكنة', 'icon-static'),
 15: ('سحابة وبرق: التفريغ الكهربائي والصواعق', 'icon-lightning'), 16: ('مصباح مضيء في دائرة مغلقة', 'icon-circuit'), 17: ('مغناطيس على شكل حدوة', 'icon-magnet'), 18: ('بوصلة: خصائص المغناطيس', 'icon-compass')}
AR = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
t = open(P, encoding='utf8', newline='').read(); out = []; n = None; k = 0
for line in t.split('\n'):
    m = re.match(r'^### د(\S+) · ', line)
    if m: n = int(m.group(1).translate(AR))
    if line.startswith('**الأيقونة:**') and n in NEW:
        d, f = NEW[n]; line = f'**الأيقونة:** {d} (رسم أصلي بأسلوب الهوية) · `art/school/{f}.svg`'; k += 1
    out.append(line)
open(P, 'w', encoding='utf8', newline='').write('\n'.join(out)); print('icon lines changed', k)
