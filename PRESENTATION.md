<div lang="fa" dir="rtl" align="right">
<h1>مسیر اجرای برنامه در نیت‌لنگ</h1>
<p>درس طراحی زبان‌های برنامه‌سازی · از متن فایل تا خروجی</p>
<p>نیت‌لنگ ابتدا ساختار برنامه، نام‌ها و نوع‌ها را بررسی می‌کند. سپس دو مسیر برای اجرا دارد. فرمان <code>run</code> درخت برنامه را مستقیماً تفسیر می‌کند. فرمان <code>vm</code> ابتدا درخت را به بایت‌کد تبدیل می‌کند و سپس دستورها را در ماشین مجازی اجرا می‌کند.</p>
<h2>۱. نقشهٔ پردازش و نقطهٔ پایان هر فرمان</h2>
<p>در نمودار، مسیر عمودی ترتیب پردازش را نشان می‌دهد. هر فرمان در سمت راست، نتیجهٔ همان مرحله را در اختیار کاربر می‌گذارد. هر بار اجرای یک فرمان از خواندن فایل شروع می‌شود.</p>
<pre dir="ltr" align="left"><code>file.nit
   │  runCli → readFile
   ▼
SourceFile
   │  lex
   ▼
Token[] ─────────────────────────── tokens
   │  parseTokens
   ▼
Surface AST ─────────────────────── ast
   │  desugar
   ▼
Core AST ────────────────────────── core-ast
   │  resolve → TypeChecker.check
   ▼
CheckedProgram ──────────────────── check
   ├── Interpreter.run ──────────── run
   └── compile
          ▼
        Chunk ── disassemble ────── bytecode
          └───── VirtualMachine.run ─ vm</code></pre>
<p><strong>ورود به برنامه.</strong> در <a href="src/cli/main.ts"><code dir="ltr">src/cli/main.ts</code></a> آرگومان‌های خط فرمان به <a href="src/cli/cli.ts"><code>runCli</code></a> می‌رسند. این تابع فرمان و مسیر فایل را بررسی می‌کند، متن را می‌خواند و یک <a href="src/frontend/source-file.ts"><code>SourceFile</code></a> می‌سازد. این شیء متن و محل شروع خط‌ها را برای گزارش موقعیت توکن‌ها و خطاها نگه می‌دارد.</p>
<p><strong>انتخاب مسیر.</strong> سه فرمان <code>tokens</code>، <code>ast</code> و <code>core-ast</code> مستقیماً در خط فرمان پردازش می‌شوند. چهار فرمان دیگر به توابع <a href="src/pipeline.ts"><code dir="ltr">src/pipeline.ts</code></a> می‌رسند.</p>
<h2>۲. برنامهٔ نمونه و نتیجهٔ مورد انتظار</h2>
<p>در <a href="examples/02-control-flow.nit"><code dir="ltr">examples/02-control-flow.nit</code></a> حلقهٔ اول اعداد صفر تا پنج را به‌جز سه جمع می‌کند. حلقهٔ دوم مجموع را به ۱۵ می‌رساند.</p>
<pre dir="ltr" align="left"><code>let total = 0
for i in range(0, 6) {
  if i != 3 then {
    total = total + i
  }
}
while total &lt; 15 do {
  total = total + 1
}
print(total)
print(total == 15 or false)</code></pre>
<pre dir="ltr" align="left"><code>for    → 0 + 1 + 2 + 4 + 5 = 12
while  → 12 → 13 → 14 → 15
print  → 15
print  → true</code></pre>
<p>این نتیجه در هر دو مسیر یکسان است. تفاوت دو مسیر در نحوهٔ اجرای حلقه و تغییر مقدار <code>total</code> است.</p>
<h2>۳. از متن تا درخت برنامه</h2>
<h3>واژه‌کاوی · متن به توکن</h3>
<p>تابع <a href="src/frontend/lexer.ts"><code>lex</code></a> متن را از چپ به راست می‌خواند. فاصله‌ها و توضیح‌ها کنار گذاشته می‌شوند و هر واحد معنادار به یک توکن تبدیل می‌شود. <a href="src/frontend/token.ts">نوع توکن</a> مشخص می‌کند که با نام، عدد، کلیدواژه یا عملگر روبه‌رو هستیم.</p>
<p>چهار توکن اول فایل نمونه به خط دوم تعلق دارند، چون خط اول فایل توضیح است.</p>
<pre dir="ltr" align="left"><code>TYPE        LEXEME  LINE  COLUMN
let         let     2     1
identifier  total   2     5
=           =       2     11
integer     0       2     13</code></pre>
<h3>تحلیل نحوی · توکن‌ها به درخت سطحی</h3>
<p>در <a href="src/frontend/parser.ts"><code dir="ltr">src/frontend/parser.ts</code></a> تابع <code>parse</code> ابتدا <code>lex</code> و در صورت موفقیت <code>parseTokens</code> را فراخوانی می‌کند. تحلیلگر با روش <strong>نزول بازگشتی</strong> هر دستور را به اجزای کوچک‌تر می‌شکند. نتیجه یک درخت نحو انتزاعی یا <code>AST</code> است.</p>
<p>برای نمونه، در دستور زیر ریشهٔ درخت «انتساب» است. سمت چپ مقصد تغییر و سمت راست عبارت محاسباتی است.</p>
<pre dir="ltr" align="left"><code>total = total + 1
AssignmentStatement
├── target: Identifier(total)
└── value: BinaryExpression(+)
    ├── Identifier(total)
    └── IntegerLiteral(1)</code></pre>
<p>تابع <code>expression</code> با <a href="src/frontend/precedence.ts">جدول تقدم</a> ترتیب گروه‌بندی را تعیین می‌کند. مثلاً در آخرین خط، مقایسهٔ <code dir="ltr">total == 15</code> یک زیر‌درخت کامل در سمت چپ <code>or</code> می‌سازد. در این مرحله هنوز مقدار متغیر محاسبه نشده است.</p>
<h3>ساده‌سازی · درخت سطحی به درخت هسته</h3>
<p>تابع <a href="src/desugar/desugar.ts"><code>desugar</code></a> سازه‌های پیچیده‌تر را با دستورهای ساده‌تر بیان می‌کند. در مثال حاضر، درخت سطحی یک <code>for</code> و یک <code>while</code> دارد. درخت هسته دو <code>while</code> دارد.</p>
<p>شبه‌کد تبدیل حلقهٔ اول با نام‌های کوتاه‌شده برای متغیرهای داخلی</p>
<pre dir="ltr" align="left"><code>{
  let start = 0
  let end = 6
  let i = start
  while i &lt; end do {
    if i != 3 then { total = total + i }
    i = i + 1
  }
}</code></pre>
<p>دو کران بازه یک بار محاسبه می‌شوند. شرط <code dir="ltr">i &lt; end</code> عدد ۶ را از بازه خارج می‌کند. در خط آخر برنامه نیز <code>or</code> به یک عبارت شرطی تبدیل می‌شود. اگر مقایسه درست باشد، نتیجه بلافاصله درست است و سمت راست اجرا نمی‌شود.</p>
<h2>۴. بررسی معنایی و نقطهٔ انشعاب</h2>
<p>تابع <a href="src/pipeline.ts"><code>check</code></a> مراحل مشترک را به هم متصل می‌کند. ترتیب فراخوانی‌ها در حالت موفق، با باز کردن عبارت‌های تو‌در‌تو، به شکل زیر است.</p>
<pre dir="ltr" align="left"><code>const parsed = parse(source)
const core = desugar(parsed.program)
const resolution = resolve(core)
const checked = new TypeChecker(resolution).check(core)</code></pre>
<p><strong>حل نام‌ها.</strong> تابع <a href="src/semantic/resolver.ts"><code>resolve</code></a> برای هر تعریف شناسه‌ای یکتا می‌سازد. برای هر استفاده از یک نام، جست‌وجو از <a href="src/semantic/symbols/symbol-table.ts">جدول نمادهای</a> حوزهٔ جاری شروع می‌شود و در صورت نیاز به حوزهٔ والد می‌رسد. بنابراین هر دو کاربرد <code>total</code> در بدنهٔ حلقه به همان تعریف بیرونی با شناسهٔ صفر متصل می‌شوند.</p>
<p><strong>بررسی نوع‌ها.</strong> در <a href="src/semantic/type-checker.ts"><code>TypeChecker.check</code></a> نوع <code>total</code> از مقدار اولیهٔ صفر، <code>int</code> استنتاج می‌شود. حاصل جمع با نوع متغیر سازگار است و مقایسهٔ <code dir="ltr">total &lt; 15</code> مقدار منطقی مورد نیاز حلقه را تولید می‌کند.</p>
<p><strong>خروجی مشترک.</strong> شیء <code>CheckedProgram</code> سه بخش دارد. فرمان <code>check</code> در صورت موفقیت همین‌جا بدون چاپ پیام پایان می‌یابد.</p>
<table dir="rtl">
<tr><th dir="rtl" align="right" style="text-align: right;">فیلد</th><th dir="rtl" align="right" style="text-align: right;">اطلاعات موجود در نمونه</th></tr>
<tr><td><code>program</code></td><td>درخت هسته با دو حلقهٔ شرطی</td></tr>
<tr><td><code>resolution</code></td><td>ارتباط هر کاربرد نام با تعریف آن، از جمله شناسهٔ صفر برای مجموع</td></tr>
<tr><td><code>types</code></td><td>نوع عبارت‌ها، از جمله عدد صحیح برای جمع و مقدار منطقی برای مقایسه</td></tr>
</table>
<h2>۵. مسیر اول · اجرای مستقیم درخت</h2>
<pre dir="ltr" align="left"><code>run(source) → check(source) → Interpreter.run() → output</code></pre>
<p>در <a href="src/interpreter/interpreter.ts"><code dir="ltr">src/interpreter/interpreter.ts</code></a> متد <code>statement</code> دستورها را اجرا می‌کند و متد <code>expression</code> مقدار عبارت‌ها را به دست می‌آورد. مفسر در هر دور حلقه دوباره گره شرط را ارزیابی می‌کند.</p>
<p>در اولین دور حلقهٔ دوم مقدار مجموع ۱۲ است. اجرای <code dir="ltr">total = total + 1</code> سه گام دارد.</p>
<ol>
<li><a href="src/runtime/environment.ts"><code>Environment.lookup</code></a> با شناسهٔ صفر، نشانی خانهٔ متغیر را پیدا می‌کند.</li>
<li><a href="src/runtime/store.ts"><code>Store.read</code></a> مقدار ۱۲ را می‌خواند و <a href="src/runtime/primitive-operations.ts"><code>applyBinary</code></a> آن را با ۱ جمع می‌کند.</li>
<li><code>Store.write</code> مقدار ۱۳ را در همان خانه می‌نویسد. مفسر برای دور بعد به شرط حلقه برمی‌گردد.</li>
</ol>
<p>وقتی مقدار به ۱۵ می‌رسد، شرط نادرست می‌شود و مفسر به دستورهای چاپ می‌رسد. در این مسیر هیچ بایت‌کدی تولید نمی‌شود.</p>
<h2>۶. مسیر دوم · تولید بایت‌کد و اجرای آن</h2>
<pre dir="ltr" align="left"><code>runVm(source)
  ├── bytecode(source)
  │     ├── check(source) → CheckedProgram
  │     └── compile(checked.value) → Chunk
  └── VirtualMachine.run() → output</code></pre>
<p>تابع <a href="src/bytecode/compiler.ts"><code>compile</code></a> درخت را به آرایه‌ای از دستورها به نام <code>Chunk</code> تبدیل می‌کند. فرمان <code>bytecode</code> با <a href="src/bytecode/chunk.ts"><code>disassemble</code></a> متن خوانای دستورها را نمایش می‌دهد. فرمان <code>vm</code> همین ساختار را در حافظه به <a href="src/vm/vm.ts">ماشین مجازی</a> می‌دهد.</p>
<p><strong>حلقهٔ دوم در بایت‌کد واقعی نمونه</strong></p>
<pre dir="ltr" align="left"><code>0033 LOAD 0
0034 CONST int 15
0035 BINARY &lt;
0036 JUMP_IF_FALSE 44
0037 ENTER_SCOPE
0038 LOAD 0
0039 CONST int 1
0040 BINARY +
0041 STORE 0
0042 EXIT_SCOPE
0043 JUMP 33
0044 LOAD 0
0045 PRINT</code></pre>
<p>ماشین مجازی با شمارندهٔ <code>ip</code> دستور بعدی را انتخاب می‌کند و نتیجه‌های موقت را روی پشته نگه می‌دارد. جدول زیر همان تغییر ۱۲ به ۱۳ را در اولین دور حلقه دنبال می‌کند.</p>
<table dir="rtl">
<tr><th dir="rtl" align="right" style="text-align: right;">شمارهٔ دستور</th><th dir="rtl" align="right" style="text-align: right;">اثر روی ماشین</th></tr>
<tr><td>۳۳ تا ۳۶</td><td>مقایسهٔ ۱۲ با ۱۵ درست است. ماشین وارد بدنه می‌شود.</td></tr>
<tr><td>۳۷ تا ۳۹</td><td>حوزهٔ بدنه ایجاد می‌شود. پشته پس از بارگذاری دو عملوند به شکل <code dir="ltr">[12, 1]</code> است.</td></tr>
<tr><td>۴۰ و ۴۱</td><td>جمع دو مقدار را برمی‌دارد و ۱۳ را روی پشته می‌گذارد. سپس <code>STORE 0</code> آن را از پشته برداشته و در متغیر مجموع ذخیره می‌کند.</td></tr>
<tr><td>۴۲ و ۴۳</td><td>حوزهٔ بدنه بسته می‌شود و پرش به ۳۳ شرط را دوباره بررسی می‌کند.</td></tr>
<tr><td>۴۴ و ۴۵</td><td>پس از رسیدن مجموع به ۱۵، دستور ۳۶ به ۴۴ می‌پرد. ماشین مقدار مجموع را می‌خواند و چاپ می‌کند.</td></tr>
</table>
<p><strong>مقصد ۴۴ چطور مشخص می‌شود؟</strong> هنگام تولید دستور ۳۶ هنوز اندازهٔ بدنه معلوم نیست. کامپایلر ابتدا مقصد موقت ثبت می‌کند. پس از تولید بدنه و پرش به ابتدای حلقه، تابع <code>patch</code> شمارهٔ اولین دستور بعد از حلقه را در مقصد پرش می‌نویسد.</p>
<h2>۷. مسیر پردازش کجا متوقف می‌شود؟</h2>
<p>هر مرحله در صورت شکست، خطا را به فراخواننده برمی‌گرداند. خط فرمان با <a href="src/diagnostics/diagnostic.ts"><code>formatDiagnostic</code></a> نام فایل، خط، ستون و علت خطا را نمایش می‌دهد.</p>
<ul>
<li><code dir="ltr">let x =</code> توکن‌های معتبر دارد. فرمان <code>tokens</code> موفق است، اما <code>ast</code> به دلیل نبود مقدار اولیه متوقف می‌شود.</li>
<li><code dir="ltr">let x:int = true</code> درخت معتبر دارد، اما <code>check</code> ناسازگاری نوع را تشخیص می‌دهد.</li>
<li><code dir="ltr">print(1 / 0)</code> از بررسی نوع عبور می‌کند. تقسیم بر صفر هنگام اجرا خطا می‌دهد.</li>
<li><a href="examples/03-functions-closures.nit">مثال سوم</a> با مفسر اجرا می‌شود. کامپایلر فعلی از تعریف تابع پشتیبانی نمی‌کند، بنابراین مسیر <code>vm</code> در مرحلهٔ <code>compile</code> و پیش از شروع ماشین متوقف می‌شود.</li>
</ul>
<h2>۸. مشاهدهٔ مراحل در ترمینال</h2>
<p>فرمان‌های زیر از ریشهٔ پروژه در پوستهٔ باش اجرا می‌شوند. هر فرمان مستقل است و فایل نمونه را از ابتدا می‌خواند.</p>
<pre dir="ltr" align="left"><code>file=examples/02-control-flow.nit
bun run nitlang tokens "$file"
bun run nitlang ast "$file" | grep -E 'ForStatement|WhileStatement'
bun run nitlang core-ast "$file" | grep -E 'ForStatement|WhileStatement'
bun run nitlang check "$file"
bun run nitlang run "$file"
bun run nitlang bytecode "$file" | sed -n '34,46p'
bun run nitlang vm "$file"</code></pre>
<p><code>grep</code> فقط گره‌های حلقه را از دو درخت نمایش می‌دهد. <code>sed</code> سطرهای مربوط به دستورهای ۳۳ تا ۴۵ را جدا می‌کند. خروجی هر دو فرمان اجرا یکسان است.</p>
<pre dir="ltr" align="left"><code>15
true</code></pre>
<blockquote><p><strong>جمع‌بندی</strong> — نقطهٔ مشترک دو مسیر، درخت بررسی‌شده است. مفسر برای تکرار حلقه به گره شرط برمی‌گردد. ماشین مجازی برای همان کار، شمارندهٔ دستور را از ۴۳ به ۳۳ تغییر می‌دهد.</p></blockquote>
</div>
