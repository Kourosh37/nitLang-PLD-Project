<div lang="fa" dir="rtl" align="right">
<h1>از متن برنامه تا اجرا در زبان نیت‌لنگ</h1>
<p>درس طراحی زبان‌های برنامه‌سازی · معماری کامپایلر، مفسر و ماشین مجازی</p>
<p>نیت‌لنگ یک زبان آموزشی با بررسی ایستای نوع است. این پروژه دو روش اجرای برنامه را در کنار هم پیاده‌سازی می‌کند. مفسر مستقیماً درخت برنامه را پیمایش می‌کند و ماشین مجازی دستورهای تولیدشده توسط کامپایلر را اجرا می‌کند. هر دو مسیر از تحلیل واژگانی، نحوی و معنایی مشترک استفاده می‌کنند.</p>
<p><a href="#flow">نقشهٔ اجرا</a> · <a href="#parse">ساخت درخت</a> · <a href="#semantic">تحلیل معنایی</a> · <a href="#run">مفسر</a> · <a href="#vm">کامپایل و ماشین مجازی</a> · <a href="#demo">نمایش عملی</a> · <a href="#qa">پرسش‌های فنی</a></p>
<h2 id="flow">۱. مسیر پردازش برنامه از فایل ورودی تا خروجی</h2>
<p>در برنامهٔ نمونهٔ <code dir="ltr">demo.nit</code>، خط اول متغیر صحیح <code>x</code> را با یک عبارت حسابی مقداردهی می‌کند و خط دوم مقدار آن را چاپ می‌کند. این مثال نقش سه مرحله را در تعیین تقدم ضرب، بررسی نوع عملوندها و محاسبهٔ نتیجه نشان می‌دهد.</p>
<pre dir="ltr" align="left"><code>let x:int = 2 + 3 * 4
print(x)</code></pre>
<p><strong>ساخت ابزار و کامپایل برنامهٔ ورودی</strong> دو مرحلهٔ مستقل‌اند. فرمان ساخت لینوکس در <a href="package.json"><code dir="ltr">package.json</code></a> پیاده‌سازی تایپ‌اسکریپتی نیت‌لنگ را همراه با محیط اجرای <code>Bun</code> در یک فایل اجرایی بسته‌بندی می‌کند. این ابزار هنگام دریافت فایل <code dir="ltr">.nit</code>، بسته به فرمان انتخاب‌شده، برنامه را تحلیل، تفسیر یا به بایت‌کد تبدیل می‌کند.</p>
<pre dir="ltr" align="left"><code>bun run build:linux
./dist/linux-x64/nitlang run demo.nit
./dist/linux-x64/nitlang vm demo.nit</code></pre>
<p>هر دو فرمان اجرا عدد ۱۴ را چاپ می‌کنند. نمودار زیر مسیرهای پردازش در <a href="src/pipeline.ts"><code dir="ltr">src/pipeline.ts</code></a> و نقطهٔ پایان هر فرمان را نشان می‌دهد.</p>
<pre dir="ltr" align="left"><code>SourceFile
    │ lex
    ▼
  Token[] ────────────────────────────── tokens
    │ parse
    ▼
 Surface AST ─────────────────────────── ast
    │ desugar
    ▼
  Core AST ───────────────────────────── core-ast
    │ resolve + TypeChecker.check
    ▼
 CheckedProgram ──────────────────────── check
    ├── Interpreter.run ──────────────── run → 14
    └── compile → Chunk ──────────────── bytecode
                     └── VirtualMachine.run → vm → 14</code></pre>
<p>این شکل وابستگی مراحل را نشان می‌دهد. هر فرمان فایل را از ابتدا می‌خواند. برای اجرای <code>vm</code> لازم نیست قبلاً <code>bytecode</code> را اجرا کرده باشیم.</p>
<table dir="rtl">
<tr><th scope="col" dir="rtl" align="right" style="text-align: right;">نقطهٔ ورود</th><th scope="col" dir="rtl" align="right" style="text-align: right;">مسئولیت</th></tr>
<tr><td><a href="src/cli/main.ts"><code dir="ltr">src/cli/main.ts</code></a></td><td>آرگومان‌ها را از <code>Bun.argv</code> می‌گیرد، امکان خواندن فایل با رمزگذاری <code>UTF-8</code> و نوشتن خروجی و خطا را به <code>runCli</code> می‌دهد و کد خروج را تنظیم می‌کند.</td></tr>
<tr><td><a href="src/cli/cli.ts"><code dir="ltr">src/cli/cli.ts</code></a></td><td>نام فرمان و تعداد آرگومان‌ها را می‌سنجد و <code>SourceFile</code> می‌سازد. دو فرمان نمایش درخت مستقیماً تجزیه را صدا می‌زنند و درخت را به صورت <code>JSON</code> نشان می‌دهند.</td></tr>
<tr><td><a href="src/pipeline.ts"><code dir="ltr">src/pipeline.ts</code></a></td><td><code>check</code> نتیجهٔ تحلیل مشترک را می‌سازد. <code>run</code> و <code>bytecode</code> هر دو ابتدا آن را فراخوانی می‌کنند. <code>runVm</code> خودش <code>bytecode</code> را صدا می‌زند. شکست هر مرحله مانع ادامهٔ همان مسیر می‌شود.</td></tr>
</table>
<h2>۲. تحلیل واژگانی چگونه متن را به واحدهای معنادار می‌شکند؟</h2>
<p>کامپایلر در ابتدا فقط دنباله‌ای از نویسه‌ها دارد. <strong>توکن</strong> یک واحد قابل تشخیص مثل نام، عدد یا عملگر است. مثلاً متن <code>42</code> دو نویسه دارد اما یک توکن عددی می‌سازد. نوع توکن، متن اصلی آن و بازه‌اش در فایل به‌ترتیب در <code>kind</code>، <code>lexeme</code> و <code>span</code> قرار می‌گیرند.</p>
<p>در <a href="src/frontend/lexer.ts"><code dir="ltr">src/frontend/lexer.ts</code></a> تابع <code>scan</code> با یک مکان‌نما از چپ به راست پیش می‌رود. قواعد واژه‌ها و نمادها در <a href="src/frontend/token.ts"><code dir="ltr">src/frontend/token.ts</code></a> هستند.</p>
<ol>
<li><code>skipTrivia</code> فاصله، پایان خط و توضیح‌های تک‌خطی و چندخطی را رد می‌کند.</li>
<li>با دیدن حرف انگلیسی یا زیرخط، <code>identifier</code> کل نام را می‌خواند و بعد در جدول کلمات کلیدی جست‌وجو می‌کند. پس <code>let</code> کلیدواژه است ولی <code>letter</code> یک شناسهٔ کامل است.</li>
<li>برای رقم و گیومه به‌ترتیب <code>integer</code> و <code>string</code> اجرا می‌شوند. در رشته، دنباله‌ای مانند <code dir="ltr">\n</code> به نویسهٔ پایان خط تبدیل می‌شود.</li>
<li>برای نمادها، <code>symbol</code> ابتدا دو نویسه و سپس یک نویسه را امتحان می‌کند. این نمونه‌ای از قاعدهٔ «طولانی‌ترین تطبیق» است. به همین دلیل <code>==</code> یک عملگر برابری می‌شود.</li>
<li>در انتها توکن <code>eof</code> پایان ورودی را اعلام می‌کند.</li>
</ol>
<p>نمایش خلاصهٔ متن توکن‌های نمونه به ترتیب خواندن، با جداکنندهٔ عمودی آموزشی</p>
<pre dir="ltr" align="left"><code>let | x | : | int | = | 2 | + | 3 | * | 4 | print | ( | x | ) | eof</code></pre>
<details dir="rtl"><summary><strong>چطور خط و ستون خطا را پیدا می‌کنیم؟</strong></summary>
<p>در <a href="src/frontend/source-file.ts"><code dir="ltr">src/frontend/source-file.ts</code></a> سازنده با یک پیمایش، جای شروع هر خط را ذخیره می‌کند. برای نمونه اگر شروع خط‌ها ۰، ۱۰ و ۲۵ باشد، نویسهٔ شمارهٔ ۱۳ در خط دوم و ستون چهارم است. <code>positionAt</code> با جست‌وجوی دودویی نخستین شروع بزرگ‌تر از ۱۳ را پیدا می‌کند و یک خانه عقب می‌رود. شمارهٔ خط و ستون از یک شروع می‌شوند. ساخت فهرست برای n نویسه زمان <code dir="ltr">O(n)</code> و هر جست‌وجو برای L خط زمان <code dir="ltr">O(log L)</code> می‌برد. بنابراین هزینهٔ ساخت بازه‌ها را باید جدا از حرکت خطی اسکنر حساب کرد.</p>
</details>
<h2 id="parse">۳. تحلیل نحوی چگونه ترتیب عملیات را تعیین می‌کند؟</h2>
<p>تحلیلگر نحوی می‌پرسد آیا این توکن‌ها یک برنامهٔ معتبر می‌سازند و هر عملگر چه عملوندهایی دارد. خروجی، <strong>درخت نحو انتزاعی</strong> یا <code>AST</code> است. در این درخت رابطهٔ بین اجزا مهم است. مثلاً پرانتزهای فراخوانی فرزند جداگانه نیستند و خود گره فراخوانی رابطهٔ تابع و آرگومان را نشان می‌دهد.</p>
<p>در <a href="src/frontend/parser.ts"><code dir="ltr">src/frontend/parser.ts</code></a> از <strong>نزول بازگشتی</strong> استفاده شده است. هر بخش دستور زبان تابعی دارد. <code>program</code> اجزای سطح بالا را می‌خواند، <code>statement</code> نوع دستور را تشخیص می‌دهد و برای مقدار اولیهٔ متغیر به <code>expression</code> می‌رسد. <code>expect</code> حضور توکن لازم را کنترل می‌کند. شکل ساده‌شدهٔ قواعد مورد نیاز مثال چنین است.</p>
<pre dir="ltr" align="left"><code>declaration → "let" identifier [ ":" type ] "=" expression
expression  → unary { binaryOperator unary }
unary       → ("-" | "not") unary | primary
primary     → integer | identifier | "(" expression ")" | ...</code></pre>
<p>کروشه یعنی بخش اختیاری و آکولاد یعنی صفر یا چند تکرار. این خلاصه فقط شکل ورودی را نشان می‌دهد. گروه‌بندی عبارت‌های دوتایی را الگوریتم <strong>صعود تقدم</strong> تعیین می‌کند. در <a href="src/frontend/precedence.ts"><code dir="ltr">src/frontend/precedence.ts</code></a> عدد بزرگ‌تر به معنی تقدم بالاتر است.</p>
<pre dir="ltr" align="left"><code>1   or
2   and
3   ==  !=
4   &lt;   &gt;   &lt;=  &gt;=
5   +   -
6   *   /</code></pre>
<p><strong>ردگیری تجزیهٔ عبارت</strong> — در <code>expression(minimum)</code> ابتدا عملوند چپ خوانده می‌شود. تا وقتی تقدم عملگر بعدی دست‌کم برابر حداقل باشد، عملگر مصرف می‌شود و سمت راست با حداقل «تقدم فعلی به‌علاوهٔ یک» خوانده می‌شود.</p>
<ol>
<li>در <code>expression(1)</code> عدد ۲ خوانده می‌شود. جمع با تقدم ۵ پذیرفته می‌شود. برای سمت راست وارد <code>expression(6)</code> می‌شویم.</li>
<li>عدد ۳ خوانده می‌شود. ضرب با تقدم ۶ هنوز مجاز است. برای عملوند راست آن <code>expression(7)</code> عدد ۴ را می‌خواند و برمی‌گردد.</li>
<li>اول گره ضرب با فرزندان ۳ و ۴ ساخته می‌شود. بعد گره جمع، عدد ۲ و کل زیر‌درخت ضرب را به هم وصل می‌کند. هنوز هیچ محاسبه‌ای انجام نشده است.</li>
</ol>
<p>درخت ساده‌شدهٔ نمونه با حذف اطلاعات موقعیت و برخی فیلدها، مطابق تعریف گره‌ها در <a href="src/ast/surface/index.ts"><code dir="ltr">src/ast/surface/index.ts</code></a></p>
<pre dir="ltr" align="left"><code>Program
├── LetDeclaration (x : int)
│   └── BinaryExpression (+)
│       ├── IntegerLiteral (2)
│       └── BinaryExpression (*)
│           ├── IntegerLiteral (3)
│           └── IntegerLiteral (4)
└── ExpressionStatement
    └── CallExpression
        ├── Identifier (print)
        └── Identifier (x)</code></pre>
<details dir="rtl"><summary><strong>چرا در فراخوانی بازگشتی یک واحد اضافه می‌کنیم؟</strong></summary>
<p>در <code dir="ltr">10 - 3 - 2</code> تفریق دوم با تقدم ۵ اجازهٔ ورود به سمت راست با حداقل ۶ را ندارد. پس حلقهٔ بیرونی آن را بعداً می‌خواند. درخت به شکل <code dir="ltr">(10 - 3) - 2</code> ساخته می‌شود و جواب ۵ است. این ویژگی «شرکت‌پذیری چپ» نام دارد. تقدم، رقابت دو عملگر با اولویت متفاوت را حل می‌کند و شرکت‌پذیری، تکلیف اولویت مساوی را روشن می‌کند.</p>
</details>
<h2>۴. چرا دو درخت داریم؟</h2>
<p>درخت سطحی شکل نوشته‌شده را حفظ می‌کند. <a href="src/desugar/desugar.ts"><code dir="ltr">src/desugar/desugar.ts</code></a> با پیمایش بازگشتی در <code>Lowerer</code> شکل‌های راحت‌تر برای برنامه‌نویس را به سازه‌های ساده‌تر تبدیل می‌کند. تعریف درخت هسته در <a href="src/ast/core/index.ts"><code dir="ltr">src/ast/core/index.ts</code></a> است. ساختار عبارت حسابی نمونه در این تبدیل حفظ می‌شود. در مقابل، حلقهٔ شمارشی مثال دوم به چند دستور ساده‌تر تبدیل می‌شود.</p>
<pre dir="ltr" align="left"><code>for i in range(0, 6) {
  if i != 3 then { total = total + i }
}</code></pre>
<p>معادل آموزشی درخت هسته در شبه‌کد زیر آمده است. نام‌های دارای علامت <code>@</code> داخلی‌اند و نمی‌توان آن‌ها را مستقیماً در فایل زبان نوشت.</p>
<pre dir="ltr" align="left"><code>{
  let @rangeStart0:int = 0
  let @rangeEnd1:int = 6
  let i:int = @rangeStart0
  while i &lt; @rangeEnd1 do {
    { if i != 3 then { total = total + i } }
    i = i + 1
  }
}</code></pre>
<p>ابتدا و انتهای بازه فقط یک بار محاسبه می‌شوند. شرط کوچک‌تر باعث حذف کران بالا می‌شود. بدنهٔ اصلی بلوک خودش را حفظ می‌کند و شمارنده پس از آن افزایش می‌یابد. بلوک بیرونی عمر نام‌های موقت را محدود می‌کند. تحلیلگر نوع، مفسر و مولد بایت‌کد همگی از همان پیاده‌سازی <code>while</code> استفاده می‌کنند.</p>
<p><strong>ارزیابی کوتاه‌مدار</strong> — <code>Lowerer.expression</code> عملگرهای منطقی را به <code>ConditionalExpression</code> تبدیل می‌کند.</p>
<pre dir="ltr" align="left"><code>a and b  →  if a then b    else false
a or b   →  if a then true else b</code></pre>
<p>مثلاً <code dir="ltr">print(false and (1 / 0 == 0))</code> مقدار <code>false</code> چاپ می‌کند. تحلیلگر نوع هر دو شاخه را بررسی می‌کند اما هنگام اجرا فقط شاخهٔ لازم ارزیابی می‌شود. همچنین گره گروه‌بندی پرانتز حذف می‌شود، چون ساختار درخت قبلاً ترتیب عملیات را ثبت کرده است.</p>
<h2 id="semantic">۵. تحلیل معنایی، بخش اول — هر نام به کدام تعریف اشاره دارد؟</h2>
<p>عبارت <code dir="ltr">print(y)</code> از نظر نحو یک فراخوانی معتبر است. اگر هیچ تعریفی برای <code>y</code> وجود نداشته باشد، مشکل در مرحلهٔ <strong>حل نام</strong> پیدا می‌شود. در <a href="src/semantic/resolver.ts"><code dir="ltr">src/semantic/resolver.ts</code></a> تابع <code>resolve</code> درخت هسته را طبق ترتیب واژگانی برنامه می‌پیماید.</p>
<ol>
<li>هر حوزه یک <a href="src/semantic/symbols/symbol-table.ts"><code>SymbolTable</code></a> دارد. این جدول با یک نگاشت، نام را به رکوردی شامل شمارهٔ یکتا، نام و اجازهٔ تغییر وصل می‌کند. جدول داخلی به والدش اشاره دارد.</li>
<li>تابع <code>defineBinding</code> برای تعریف‌های برنامه از صفر به بالا شماره می‌سازد. <code>print</code> و <code>map</code> در حوزهٔ بیرونی به‌ترتیب شماره‌های <code dir="ltr">-1</code> و <code dir="ltr">-2</code> دارند.</li>
<li>برای هر استفاده، <code>lookup</code> از نزدیک‌ترین جدول شروع می‌کند و تا یافتن نام یا پایان زنجیره بالا می‌رود. تعریف تکراری در همان جدول خطاست. تعریف هم‌نام در جدول فرزند مجاز است و تعریف بیرونی را موقتاً می‌پوشاند.</li>
<li>نتیجه در <code>bindings</code> از نوع <code>WeakMap</code> ذخیره می‌شود. کلید، خود گره درخت است. بنابراین دو گره با متن یکسان می‌توانند به دو تعریف متفاوت وصل شوند.</li>
</ol>
<pre dir="ltr" align="left"><code>let x = 14       // x → 0
{
  let x = x + 1  // x₁ ← x₀ + 1
  print(x)       // 15
}
print(x)         // 14</code></pre>
<p>نکتهٔ مهم مثال این است که حل‌کننده ابتدا مقدار اولیهٔ <code>let</code> را بررسی می‌کند و سپس نام جدید را ثبت می‌کند. پس سمت راست هنوز به نام بیرونی دسترسی دارد. در تعریف تابع، نام تابع پیش از بررسی بدنه ثبت می‌شود تا تابع بتواند خودش را فراخوانی کند.</p>
<h2>۶. تحلیل معنایی، بخش دوم — آیا نوع‌ها سازگارند؟</h2>
<p>در <a href="src/semantic/type-checker.ts"><code dir="ltr">src/semantic/type-checker.ts</code></a> تابع <code>expressionType</code> بر اساس نوع گره تصمیم می‌گیرد. معمولاً ابتدا نوع فرزندان را پیدا می‌کند و از آن‌ها نوع والد را نتیجه می‌گیرد. گاهی نوع مورد انتظار از والد به فرزند هم داده می‌شود. مثلاً در تعریف متغیر، نوع نوشته‌شده به بررسی مقدار اولیه کمک می‌کند.</p>
<table dir="rtl">
<tr><th scope="col" dir="rtl" align="right" style="text-align: right;">گره نمونه</th><th scope="col" dir="rtl" align="right" style="text-align: right;">قاعده</th><th scope="col" dir="rtl" align="right" style="text-align: right;">نتیجهٔ تحلیل</th></tr>
<tr><td dir="ltr">2, 3, 4</td><td>هر عدد صحیح نوع مشخص دارد.</td><td dir="ltr">int</td></tr>
<tr><td dir="ltr">3 * 4</td><td>هر دو عملوند ضرب باید صحیح باشند.</td><td dir="ltr">int</td></tr>
<tr><td dir="ltr">2 + (3 * 4)</td><td>دو طرف جمع صحیح‌اند.</td><td dir="ltr">int</td></tr>
<tr><td dir="ltr">let x:int = …</td><td>نوع به‌دست‌آمده با نوع اعلام‌شده سازگار است.</td><td dir="ltr">bindingTypes[0] → int</td></tr>
<tr><td dir="ltr">print(x)</td><td>یک آرگومان صحیح قابل چاپ است و فراخوانی مقدار قابل مصرف ندارد.</td><td dir="ltr">void</td></tr>
</table>
<p>اگر <code dir="ltr">:int</code> را حذف کنیم، نوع <code>x</code> از مقدار اولیه استنتاج می‌شود. این زبان همچنان ایستاست و بعداً نمی‌توان یک مقدار منطقی در این متغیر گذاشت. متد <code>expression</code> نوع هر عبارت را در <code>types</code> ثبت می‌کند. بعد از موفقیت، <code>CheckedProgram</code> درخت و نتایج تحلیل را برای مسیر اجرا آماده دارد. تا اینجا عدد ۱۴ چاپ نشده است.</p>
<details dir="rtl"><summary><strong>پرسش پیشرفته — سازگاری نوع و بازگشت تابع چطور بررسی می‌شوند؟</strong></summary>
<p>در <a href="src/semantic/assignability.ts"><code dir="ltr">src/semantic/assignability.ts</code></a> تابع <code>isAssignable</code> برای کلاس‌ها از کلاس مبدأ به سمت والدها حرکت می‌کند تا شناسهٔ مقصد را پیدا کند. بنابراین نمونهٔ فرزند را می‌توان در متغیر از نوع والد قرار داد. برای عنصر فهرست و ارجاع، سازگاری در هر دو جهت بررسی می‌شود. این محدودیت برای ارجاع مانع می‌شود از راه ارجاع والد یک مقدار نامناسب در خانهٔ فرزند بنویسیم.</p>
<p>در بررسی نوع تابع، تعداد پارامترها باید یکی باشد، نوع هر پارامتر در هر دو جهت سازگار باشد و نوع نتیجهٔ مبدأ در مقصد پذیرفته شود. متد <code>terminates</code> ساختار بدنه را هم بررسی می‌کند. برای مثال، در تابعی با نتیجهٔ صحیح، یک شرط بدون شاخهٔ دوم که فقط در حالت درست مقدار برمی‌گرداند، به‌تنهایی کافی نیست. این بررسی ساختاری تضمین نمی‌کند که همهٔ حلقه‌ها در زمان اجرا پایان یابند.</p>
</details>
<h2 id="run">۷. مسیر اول — مفسر چطور درخت را اجرا می‌کند؟</h2>
<p>فرمان <code>run</code> پس از بررسی، <a href="src/interpreter/interpreter.ts"><code dir="ltr">Interpreter.run</code></a> را اجرا می‌کند. الگوریتم، پیمایش مستقیم درخت است. <code>statement</code> اثر دستورهایی مثل تعریف و انتساب را اعمال می‌کند و <code>expression</code> مقدار عبارت‌ها را بازمی‌گرداند.</p>
<ol>
<li>برای تعریف متغیر باید مقدار اولیه معلوم شود. مفسر وارد گره جمع می‌شود و سمت چپ را برابر ۲ به دست می‌آورد.</li>
<li>در سمت راست، فراخوانی بازگشتی فرزندان ضرب را ارزیابی می‌کند. <a href="src/runtime/primitive-operations.ts"><code>applyBinary</code></a> ابتدا ۱۲ و سپس در سطح جمع ۱۴ می‌سازد.</li>
<li><code>Store.allocate</code> خانه‌ای برای ۱۴ می‌سازد. <code>Environment.define</code> شناسهٔ صفر را به نشانی آن وصل می‌کند.</li>
<li>برای چاپ، <code>Environment.lookup</code> نشانی را پیدا می‌کند و <code>Store.read</code> مقدار آن را می‌خواند. عدد به متن تبدیل می‌شود و تابع خروجی آن را به ترمینال می‌فرستد.</li>
</ol>
<pre dir="ltr" align="left"><code>Resolver             Environment           Store
x ───► binding 0 ───► location L ─────────► 14
x = 20                location L ─────────► 20</code></pre>
<p>حرف <code>L</code> یک نشانی فرضی است. <a href="src/runtime/environment.ts"><code dir="ltr">src/runtime/environment.ts</code></a> رابطهٔ شناسه و نشانی را نگه می‌دارد. <a href="src/runtime/store.ts"><code dir="ltr">src/runtime/store.ts</code></a> رابطهٔ نشانی و مقدار را نگه می‌دارد. انتساب معمولی مقدار همان خانه را عوض می‌کند. این جداسازی برای توضیح ارجاع و فراخوانی‌های متعدد یک تابع مهم است.</p>
<details dir="rtl"><summary><strong>مثال ارجاع — فرق دو علامت انتساب چیست؟</strong></summary>
<pre dir="ltr" align="left"><code>let score = 10
let r = ref score
r := 25
print(score)</code></pre>
<p>مقدار <code>r</code> نشانی خانهٔ <code>score</code> است. عملگر <code>:=</code> در خانهٔ مقصد می‌نویسد و خروجی ۲۵ می‌شود. با <code dir="ltr">r = ref other</code> خود ارجاع عوض می‌شود. نمونهٔ کامل در <a href="examples/05-references.nit">مثال پنجم</a> است.</p>
</details>
<h3>تابعی که از تابع دیگری برمی‌گردد چطور متغیرهای قبلی را به یاد دارد؟</h3>
<p>در <a href="examples/03-functions-closures.nit">مثال سوم</a> تابع <code>makeAdder</code> یک «بستار» برمی‌گرداند. بستار ترکیب یک تابع و محیط واژگانی زمان تعریف آن است.</p>
<pre dir="ltr" align="left"><code>func makeAdder(base:int):Fn(int) -&gt; int = {
  return lambda (value:int) -&gt; base + value
}
let addTen = makeAdder(10)
print(addTen(7))</code></pre>
<p>فراخوانی اول برای <code>base</code> خانه‌ای با مقدار ۱۰ می‌سازد. لامبدا محیط آن فراخوانی را نگه می‌دارد. بعد از پایان <code>makeAdder</code>، متد <code>invoke</code> برای اجرای <code>addTen</code> محیط جدیدی با والد <code>callee.environment</code> می‌سازد. مقدار ۷ در محیط جدید و ۱۰ در والد پیدا می‌شود. حاصل ۱۷ است. این همان حوزه‌بندی واژگانی است. اگر دوباره <code dir="ltr">makeAdder(20)</code> را اجرا کنیم، همان تعریف ایستا این بار خانهٔ جداگانه‌ای خواهد داشت.</p>
<p>در <a href="src/runtime/completion.ts"><code dir="ltr">src/runtime/completion.ts</code></a> سیگنال <code>ControlSignal</code> اجازه می‌دهد <code>return</code> از چند بلوک تو‌در‌تو به مرز فراخوانی برسد یا <code>throw</code> به محل رسیدگی منتقل شود. خطایی مثل تقسیم بر صفر از نوع <code>DiagnosticError</code> است و <code>catch</code> زبان آن را مثل یک مقدار پرتاب‌شده دریافت نمی‌کند.</p>
<h2 id="vm">۸. مسیر دوم — کامپایل درخت به بایت‌کد</h2>
<p>در <a href="src/bytecode/compiler.ts"><code dir="ltr">src/bytecode/compiler.ts</code></a> تابع <code>compile</code> برنامهٔ بررسی‌شده را به دنباله‌ای خطی از دستورها تبدیل می‌کند. <code>emit</code> هر دستور را به انتهای آرایه اضافه می‌کند و شمارهٔ جای آن را برمی‌گرداند. قالب هر دستور در <a href="src/bytecode/instruction.ts"><code>instruction.ts</code></a> تعریف شده است. <a href="src/bytecode/chunk.ts"><code>disassemble</code></a> این آرایه را برای نمایش به متن تبدیل می‌کند. این پیاده‌سازی دستورها را به صورت شیء در حافظه نگه می‌دارد و فایل ماشین بومی تولید نمی‌کند.</p>
<p>برای عبارت دوتایی، ترتیب تولید کد <strong>پس‌ترتیب</strong> است. ابتدا کد فرزند چپ، بعد فرزند راست و در پایان دستور خود عملگر تولید می‌شود. هنگام رسیدن به عملگر هر دو مقدار روی پشته آماده‌اند. خروجی واقعی <code dir="ltr">nitlang bytecode demo.nit</code> چنین است.</p>
<pre dir="ltr" align="left"><code>0000 CONST int 2
0001 CONST int 3
0002 CONST int 4
0003 BINARY *
0004 BINARY +
0005 DEFINE 0
0006 LOAD 0
0007 PRINT
0008 HALT</code></pre>
<p>وجود هر دو دستور ضرب و جمع نشان می‌دهد این عبارت ثابت در زمان کامپایل به یک دستور بارگذاری ۱۴ تبدیل نشده است. می‌توان محاسبهٔ ثابت‌ها را به‌عنوان بهبود آینده پیشنهاد کرد.</p>
<h2>۹. ماشین مجازی چگونه همین کد را اجرا می‌کند؟</h2>
<p>در <a href="src/vm/vm.ts"><code dir="ltr">src/vm/vm.ts</code></a> وضعیت ماشین با سه ساختار مشخص می‌شود. <code>ip</code> شمارهٔ دستور بعدی است، <code>stack</code> نتیجه‌های موقت را نگه می‌دارد و <code>scopes</code> پشته‌ای از جدول‌های شناسه به مقدار است. در هر دور <code>VirtualMachine.run</code> دستور را واکشی می‌کند، شمارنده را یک واحد جلو می‌برد و با <code>switch</code> عملیات مربوط را انجام می‌دهد. دستور پرش می‌تواند شمارنده را دوباره تغییر دهد.</p>
<p>در جدول زیر بالای پشته سمت راست است. هر سطر وضعیت <strong>بعد از اجرای دستور</strong> را نشان می‌دهد.</p>
<table dir="rtl">
<tr><th scope="col" dir="rtl" align="right" style="text-align: right;">شماره</th><th scope="col" dir="rtl" align="right" style="text-align: right;">دستور</th><th scope="col" dir="rtl" align="right" style="text-align: right;">پشته</th><th scope="col" dir="rtl" align="right" style="text-align: right;">اثر دستور</th></tr>
<tr><td>۰</td><td dir="ltr">CONST int 2</td><td dir="ltr">[2]</td><td>عدد اول را نگه می‌داریم.</td></tr>
<tr><td>۱</td><td dir="ltr">CONST int 3</td><td dir="ltr">[2, 3]</td><td>عملوند چپ ضرب وارد می‌شود.</td></tr>
<tr><td>۲</td><td dir="ltr">CONST int 4</td><td dir="ltr">[2, 3, 4]</td><td>عملوند راست ضرب بالای پشته است.</td></tr>
<tr><td>۳</td><td dir="ltr">BINARY *</td><td dir="ltr">[2, 12]</td><td>۴ و سپس ۳ برداشته می‌شوند و حاصل ضرب برمی‌گردد.</td></tr>
<tr><td>۴</td><td dir="ltr">BINARY +</td><td dir="ltr">[14]</td><td>۲ و ۱۲ جمع می‌شوند.</td></tr>
<tr><td>۵</td><td dir="ltr">DEFINE 0</td><td dir="ltr">[]</td><td>۱۴ از پشته خارج و برای شناسهٔ صفر در حوزهٔ جاری ثبت می‌شود.</td></tr>
<tr><td>۶</td><td dir="ltr">LOAD 0</td><td dir="ltr">[14]</td><td>مقدار متغیر دوباره روی پشته می‌آید.</td></tr>
<tr><td>۷</td><td dir="ltr">PRINT</td><td dir="ltr">[]</td><td>مقدار برداشته و چاپ می‌شود.</td></tr>
<tr><td>۸</td><td dir="ltr">HALT</td><td dir="ltr">[]</td><td>اجرای ماشین پایان می‌یابد.</td></tr>
</table>
<p>برای تفریق، ترتیب برداشت حیاتی است. در پشتهٔ <code dir="ltr">[8, 3]</code> ابتدا ۳ به‌عنوان عملوند راست و سپس ۸ به‌عنوان عملوند چپ برداشته می‌شود تا پاسخ ۵ باشد. ماشین و مفسر هر دو از <code>applyBinary</code> استفاده می‌کنند.</p>
<h2>۱۰. حلقه چطور به پرش تبدیل می‌شود؟</h2>
<p>در <a href="examples/02-control-flow.nit">مثال دوم</a> حلقهٔ اول قبلاً به <code>while</code> تبدیل شده است. گزیدهٔ زیر بخش‌های مربوط به آزمون شرط و افزایش شمارنده را در بایت‌کد همین حلقه نشان می‌دهد.</p>
<pre dir="ltr" align="left"><code>0009 LOAD 3
0010 LOAD 2
0011 BINARY &lt;
0012 JUMP_IF_FALSE 32
...
0026 LOAD 3
0027 CONST int 1
0028 BINARY +
0029 STORE 3
0030 EXIT_SCOPE
0031 JUMP 9
0032 EXIT_SCOPE</code></pre>
<p>شناسهٔ ۳ شمارنده و شناسهٔ ۲ کران بالاست. دستورهای ۹ تا ۱۱ شرط را می‌سازند. دستور ۱۲ نتیجه را از پشته برمی‌دارد. اگر نادرست باشد به ۳۲ می‌پرد. در غیر این صورت بدنه و افزایش شمارنده اجرا می‌شوند. دستور ۳۱ دوباره کنترل را به ۹ می‌فرستد.</p>
<p><strong>تعیین مقصد پرش رو به جلو</strong> — هنگام تولید دستور ۱۲، طول بدنه و در نتیجه نشانی خروج هنوز مشخص نیست. کامپایلر با استفاده از تابع <code>patch</code> مقصد را پس از تولید بدنه تعیین می‌کند. این روش <code>Backpatching</code> نام دارد.</p>
<ol>
<li>ابتدای شرط را با طول فعلی آرایه ثبت می‌کنیم. مقصد پرش به عقب از همین حالا معلوم است.</li>
<li>برای خروج، یک پرش شرطی با مقصد موقت <code dir="ltr">-1</code> تولید می‌کنیم و شمارهٔ خود دستور را نگه می‌داریم.</li>
<li>بدنه و پرش به عقب را تولید می‌کنیم. حالا طول آرایه، شمارهٔ اولین دستور بعد از حلقه است. <code>patch</code> همین مقدار را جایگزین مقصد موقت می‌کند.</li>
</ol>
<p>برای شرط دوشاخه هم یک پرش شرطی به شروع شاخهٔ دوم و یک پرش بی‌قید از انتهای شاخهٔ اول به پایان کل شرط لازم است. به همین روش عملگرهای کوتاه‌مدار فقط شاخهٔ لازم را اجرا می‌کنند.</p>
<h2>۱۱. خطا را در کدام مرحله پیدا می‌کنیم؟</h2>
<p>هر سطر جدول یک برنامهٔ مستقل است. چهار مورد نخست در مرحلهٔ بررسی با فرمان <code>check</code> شناسایی می‌شوند. مورد آخر تنها هنگام اجرای عبارت رخ می‌دهد.</p>
<table dir="rtl">
<tr><th scope="col" dir="rtl" align="right" style="text-align: right;">ورودی</th><th scope="col" dir="rtl" align="right" style="text-align: right;">مرحلهٔ تشخیص</th><th scope="col" dir="rtl" align="right" style="text-align: right;">علت</th></tr>
<tr><td dir="ltr">print(@)</td><td>واژه‌کاو</td><td>علامت داخلی در متن ورودی مجاز نیست.</td></tr>
<tr><td dir="ltr">let x =</td><td>تحلیلگر نحوی</td><td>بعد از علامت انتساب عبارت لازم است.</td></tr>
<tr><td dir="ltr">print(y)</td><td>حل نام</td><td>تعریفی برای نام پیدا نمی‌شود.</td></tr>
<tr><td dir="ltr">let x:int = true</td><td>بررسی نوع</td><td>نوع منطقی با نوع صحیح سازگار نیست.</td></tr>
<tr><td dir="ltr">print(1 / 0)</td><td>زمان اجرا</td><td>هر دو عملوند صحیح‌اند و بررسی نوع موفق است. اجرای تقسیم خطا می‌دهد.</td></tr>
</table>
<p>در این پروژه دو مورد اول با عنوان <code>Syntax Error</code> و دو مورد بعد با عنوان <code>Type Error</code> گزارش می‌شوند. پس عنوان پیام به‌تنهایی مرحلهٔ دقیق را مشخص نمی‌کند. <a href="src/diagnostics/diagnostic.ts"><code>formatDiagnostic</code></a> از بازهٔ منبع برای نمایش خط و علامت زیر محل خطا استفاده می‌کند. نمونهٔ واقعی برای فایلی با نام <code>error.nit</code></p>
<pre dir="ltr" align="left"><code>error.nit:1:7: Runtime Error: Division by zero.
  print(1 / 0)
        ^^^^^</code></pre>
<p>کد خروج صفر یعنی موفقیت، یک یعنی خطای گزارش‌شده در برنامه و دو یعنی اشکال فرمان یا خواندن فایل. اگر آخر برنامه خطای نوع داشته باشیم، حتی چاپ‌های ابتدای آن اجرا نمی‌شوند، چون بررسی پیش از اجرا انجام می‌شود. در خطای زمان اجرا ممکن است خروجی‌های قبلی را دیده باشیم.</p>
<h2 id="demo">۱۲. اجرای نمونه‌ها و مقایسهٔ خروجی‌ها</h2>
<p>نمونه‌ها برای اجرای متوالی در پوستهٔ <code>Bash</code> از ریشهٔ پروژه روی لینوکس <code>x64</code> تنظیم شده‌اند. متغیر <code>nit</code> مسیر فایل اجرایی را نگه می‌دارد.</p>
<h3>نمایش اول — از درخت تا ۱۴</h3>
<p>فرمان‌های زیر برنامهٔ دوخطی را در یک پوشهٔ موقت ایجاد می‌کنند. در درخت، ضرب فرزند جمع است و در بایت‌کد، دستور ضرب پیش از دستور جمع قرار می‌گیرد.</p>
<pre dir="ltr" align="left"><code>bun run build:linux
nit=./dist/linux-x64/nitlang
work=$(mktemp -d)
printf '%s\n' 'let x:int = 2 + 3 * 4' 'print(x)' &gt; "$work/demo.nit"
"$nit" ast "$work/demo.nit"
"$nit" check "$work/demo.nit"
"$nit" bytecode "$work/demo.nit"
"$nit" run "$work/demo.nit"
"$nit" vm "$work/demo.nit"</code></pre>
<p>بررسی موفق بدون پیام پایان می‌یابد. هر دو مسیر اجرا عدد ۱۴ را چاپ می‌کنند. با تغییر عبارت به <code dir="ltr">(2 + 3) * 4</code>، ضرب در ریشهٔ درخت قرار می‌گیرد و نتیجه به ۲۰ تغییر می‌کند.</p>
<h3>نمایش دوم — حلقه در دو نمایش</h3>
<pre dir="ltr" align="left"><code>file=examples/02-control-flow.nit
"$nit" ast "$file" | grep -E 'ForStatement|WhileStatement'
"$nit" core-ast "$file" | grep -E 'ForStatement|WhileStatement'
"$nit" bytecode "$file" | grep JUMP
"$nit" run "$file"
"$nit" vm "$file"</code></pre>
<p>ابتدا یک حلقهٔ شمارشی و یک حلقهٔ شرطی دیده می‌شود. در هسته دو حلقهٔ شرطی داریم. جمع صفر تا پنج با کنار گذاشتن سه برابر ۱۲ است. حلقهٔ دوم سه واحد اضافه می‌کند. هر دو مسیر ابتدا <code>15</code> و بعد <code>true</code> چاپ می‌کنند.</p>
<h3>نمایش سوم — مرز پشتیبانی ماشین مجازی</h3>
<pre dir="ltr" align="left"><code>"$nit" check examples/03-functions-closures.nit
"$nit" run examples/03-functions-closures.nit
"$nit" vm examples/03-functions-closures.nit</code></pre>
<p>بررسی موفق است و مفسر برای فاکتوریل پنج و جمع‌کننده، ۱۲۰ و ۱۷ چاپ می‌کند. دستور آخر عمداً شکست می‌خورد. نخستین تعریف تابع در <code>compile</code> به <code>unsupported</code> می‌رسد و پیش از شروع ماشین پیام زیر صادر می‌شود.</p>
<pre dir="ltr" align="left"><code>Type Error: The bytecode backend does not support this construct.</code></pre>
<p>ماشین از مقادیر اولیه، تعریف و تغییر متغیر، بلوک، شرط، حلقه و چاپ مستقیم پشتیبانی می‌کند. مفسر علاوه بر این موارد از توابع تعریف‌شده توسط کاربر، کلاس، فهرست، ارجاع، استثنا و تطبیق الگو نیز پشتیبانی می‌کند.</p>
<h2 id="qa">۱۳. پرسش‌های فنی دربارهٔ طراحی زبان</h2>
<details dir="rtl"><summary><strong>این پروژه کامپایلر است یا مفسر؟</strong></summary><p>هر دو مسیر را دارد. بخش تحلیل مشترک است. فرمان اجرای عادی درخت هسته را تفسیر می‌کند. در مسیر ماشین مجازی، کامپایلر زیرمجموعه‌ای از زبان را به دستورهای پشته‌ای تبدیل می‌کند و ماشین آن دستورها را اجرا می‌کند.</p></details>
<details dir="rtl"><summary><strong>چرا از روی درخت سطحی مستقیماً اجرا نمی‌کنیم؟</strong></summary><p>با یک بار تعریف تبدیل حلقه و عملگرهای منطقی، لازم نیست معنای آن‌ها را جداگانه در مفسر و مولد بایت‌کد پیاده کنیم. بازهٔ منبع نیز در تبدیل حفظ می‌شود تا خطا به کد نوشته‌شده وصل بماند.</p></details>
<details dir="rtl"><summary><strong>تفاوت جدول نماد، محیط و حافظه چیست؟</strong></summary><p>جدول نماد هنگام تحلیل از روی نام، تعریف را پیدا می‌کند. محیط هنگام اجرا تعریف را به خانه وصل می‌کند. حافظه مقدار فعلی خانه را نگه می‌دارد. یک پارامتر در متن تابع یک تعریف دارد ولی در چند فراخوانی هم‌زمان می‌تواند چند خانهٔ متفاوت داشته باشد.</p></details>
<details dir="rtl"><summary><strong>آیا شناسهٔ صفر در دستور بارگذاری یعنی اولین خانهٔ پشته؟</strong></summary><p>خیر. صفر شمارهٔ تعریف است. ماشین در جدول‌های حوزه از داخل به بیرون جست‌وجو می‌کند و مقدار پیدا‌شده را روی پشته می‌گذارد. <code>DEFINE</code> در حوزهٔ جاری تعریف می‌کند و <code>STORE</code> تعریف موجود را به‌روز می‌کند.</p></details>
<details dir="rtl"><summary><strong>آیا ماشین مجازی حتماً سریع‌تر است؟</strong></summary><p>بدون اندازه‌گیری نمی‌توان چنین نتیجه‌ای گرفت. ماشین به‌جای پیمایش درخت، دستورهای خطی را اجرا می‌کند ولی تولید دستور و انتخاب عملیات هم هزینه دارد. برای مقایسه باید برنامهٔ مشترک، تعداد تکرار و سهم زمان کامپایل را مشخص کنیم.</p></details>
<details dir="rtl"><summary><strong>برابری رفتار دو مسیر چگونه آزمایش می‌شود؟</strong></summary><p>در <a href="tests/differential.test.ts"><code dir="ltr">tests/differential.test.ts</code></a> یک متن ورودی به هر دو مسیر داده می‌شود و آرایهٔ خروجی‌ها مقایسه می‌شود. برای حلقهٔ مثال دوم، پاسخ مورد انتظار نیز جداگانه بررسی می‌شود. این آزمون‌ها شواهدی برای نمونه‌های آزموده‌شده می‌دهند. برابری برای همهٔ ورودی‌ها از این راه اثبات نمی‌شود.</p></details>
<details dir="rtl"><summary><strong>اگر بخواهیم عملگر جدیدی اضافه کنیم از کجا شروع کنیم؟</strong></summary><p>ابتدا نماد را در <a href="src/frontend/token.ts">توکن‌ها</a> و نوع عملگر را در <a href="src/language/operators.ts">تعریف عملگرها</a> اضافه می‌کنیم. سپس تقدم، قاعدهٔ نوع و رفتار اجرایی را تعیین می‌کنیم. اگر عملگر دوتایی معمولی باشد، مسیر عمومی <code>BINARY</code> می‌تواند همان عملگر را حمل کند. برای عملگری که نباید هر دو طرف را اجرا کند، باید کنترل جریان را هم طراحی کنیم. در پایان برای تقدم، نوع نادرست و برابری خروجی دو مسیر آزمون می‌نویسیم.</p></details>
<h2>۱۴. جمع‌بندی</h2>
<blockquote><p>در مثال اول، تحلیلگر نحوی با جدول تقدم تصمیم گرفت ضرب زیرمجموعهٔ جمع باشد. تحلیلگر نوع تأیید کرد هر دو عملیات روی عدد صحیح مجازند. در مسیر اول، مفسر هنگام بازگشت از پیمایش درخت به ۱۴ رسید. در مسیر دوم، کامپایلر دستور ضرب را پیش از جمع تولید کرد و ماشین با اجرای آن‌ها روی پشته به همان ۱۴ رسید. این مثال نشان می‌دهد تعیین ساختار، بررسی درستی و محاسبهٔ مقدار سه مسئولیت جداگانه‌اند.</p></blockquote>
<p>مستندات تکمیلی · <a href="docs/LANGUAGE.md">قواعد زبان</a> · <a href="docs/RUNBOOK.md">راهنمای اجرا</a></p>
</div>
