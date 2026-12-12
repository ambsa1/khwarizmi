# rule ٨: read now from disk, change only question ٦ of lesson 2 and add one note line after it
P = r'C:\Users\ambsa\عمران\app\المناهج\الصف الخامس\علوم\علوم.md'
t = open(P, encoding='utf8', newline='').read()
nl = '\r\n' if '\r\n' in t else '\n'
old = '| ٦ | صح/خطأ | الكبد والبنكرياس يفرزان موادّ تُكمل هضم الطعام | صح ✓ · خطأ | ✓ |'
assert t.count(old) == 1, t.count(old)
new = '| ٦ | صح/خطأ | الكبد والبنكرياس يفرزان موادّ تُكمل هضم الطعام | صحيح ✓ · ليس كذلك | ✓ |'
note = '> البطاقتان في السؤال ٦: «صحيح» و«ليس كذلك» بدل «صح» و«خطأ»، لأن كلمة «خطأ» ممنوعة في نص الطفل (كتبها كلود كود، بموافقة صاحب التطبيق، ٢٢ نوفمبر).'
t = t.replace(old, new + nl + note, 1)
open(P, 'w', encoding='utf8', newline='').write(t); print('ok')
