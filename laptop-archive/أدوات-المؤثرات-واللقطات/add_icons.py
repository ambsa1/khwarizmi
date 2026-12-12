import re
P = r'C:\Users\ambsa\عمران\app\المناهج\الصف الخامس\علوم\علوم.md'
ICON = {1: ('رئتان: فكرة التنفس', 'lungs'), 2: ('صحن طعام بشوكة وسكين: بداية رحلة اللقمة', 'fork_and_knife_with_plate'),
 3: ('نبتة بأوراق خضراء: تصنيف النباتات', 'herb'), 4: ('زهرة: النباتات الزهرية', 'tulip'), 5: ('بادرة بفلقتين: الفلقة والفلقتان', 'seedling'),
 6: ('عظمة: الحيوان الفقاري له هيكل عظمي', 'bone'), 7: ('حلزون: حيوان بلا عمود فقري', 'snail'), 8: ('حنفية ماء: مصادر الماء واستخداماته', 'potable_water'),
 9: ('قطرة ماء: خواص الماء', 'droplet'), 10: ('سحابة ومطر: دورة الماء', 'cloud_with_rain'), 11: ('ماء لا يُشرب: تلوث الماء', 'non-potable_water'),
 12: ('دراجة: الحركة', 'bicycle'), 13: ('ورقة شجر تسقط: الجاذبية', 'fallen_leaf'), 14: ('بالون: الكهرباء الساكنة', 'balloon'),
 15: ('برق: التفريغ الكهربائي والصواعق', 'high_voltage'), 16: ('مصباح: الدائرة الكهربائية', 'light_bulb'), 17: ('مغناطيس', 'magnet'), 18: ('بوصلة: خصائص المغناطيس', 'compass')}
t = open(P, encoding='utf8').read(); a = t.index('## ٥.'); b = t.index('## ٦.'); s5 = t[a:b]
AR = '٠١٢٣٤٥٦٧٨٩'
def rep(m):
    n = int(m.group(1).translate(str.maketrans(AR, '0123456789'))); d, f = ICON[n]
    return m.group(0) + f'\n**الأيقونة:** {d} · `art/school/{f}.webp`'
s5n, k = re.subn(r'^### د(\S+) · [^\n]*$(?!\n\*\*الأيقونة)', rep, s5, flags=re.M)
open(P, 'w', encoding='utf8', newline='').write(t[:a] + s5n + t[b:]); print('icons added', k)
