# Cách đo mức khớp giữa máy chấm và người

Ngày: 2026-12-12. Trạng thái: chờ chọn; đề xuất và bằng chứng được giữ lại, chưa có quyết định được chấp nhận.


## Đọc nhanh

Lượt này tìm cách đo xem máy chấm có chấm giống người hay không, trên bộ 20 đến 30 ca của trợ lý hoàn tiền.
Các nguồn thực hành và thống kê cùng nói: đừng chỉ dùng tỷ lệ khớp hay một hệ số, mà báo bảng nhầm lẫn của từng tiêu chí, tách hai loại sai là trượt oan và bỏ lọt.
Nhãn dùng để đo phải được gán trước khi người gán thấy kết quả máy, và phải nằm ở phần chưa từng dùng để chỉnh giám khảo.
Với 20 đến 30 ca, số đo chỉ đủ để bắt giám khảo sai rõ rệt, chưa đủ để chứng nhận giám khảo tốt.
Phép tính nhỏ ở cuối file cho các con số này và chạy lại được.

## Cách thu

Dùng TinyFish Search và Fetch; không dùng deep research, bộ dữ liệu hay trình duyệt tự động.
Trước khi tìm, đã đọc lại bằng chứng trong repo: [câu trả lời Q-06](../answers/grader-reliability.md), [kiểm chứng bộ chấm trên hai agent](agenteval-amazon-evaluation.md#v1---kiểm-chứng-bộ-chấm-trên-hai-agent-phân-tích), [Galtea](../case-studies/galtea.md#phát-hiện) và [thu trace Command Code](../versions/v0.2/experiments/commandcode-trace.md#kết-quả-đo).
Mười truy vấn trả về 100 kết quả; đã mở 16 đường dẫn, đọc được 11 nguồn, bốn đường dẫn bị chặn hoặc lỗi, và một đường dẫn là trang tóm tắt của bài đã đọc toàn văn.
Trang bị chặn: hai bài trên PMC (trang kiểm robot), bài của Sim và Wright trên OUP (chặn bot), một đường dẫn Europe PMC lỗi 500; hai bài PMC được đọc lại qua nhà xuất bản và Europe PMC.
Kết quả tải thô và phép tính nằm ở `scratch/human-agreement-method/`, không được Git theo dõi.
Các mục dưới đây là nguồn đã đọc toàn văn hoặc đọc đúng phần liên quan; đoạn trích từ kết quả tìm kiếm chỉ dùng làm đầu mối và không được dùng làm bằng chứng.

Các truy vấn đã chạy:

1. `Hamel Husain LLM judge critique shadowing align with domain expert true positive rate true negative rate`
2. `Who Validates the Validators EvalGen criteria drift aligning LLM-assisted evaluation human preferences`
3. `Judging the Judges LLM-as-a-judge Cohen's kappa percent agreement misleading`
4. `Gwet AC1 kappa paradox high agreement low kappa prevalence`
5. `annotators shown LLM pre-annotations anchoring bias agreement inflated human labels LLM suggestions annotation study`
6. `Anthropic demystifying evals for AI agents LLM-based graders calibrated human experts`
7. `Eugene Yan evaluating LLM evaluators precision recall Cohen's kappa human annotation how many`
8. `Miller "Adding Error Bars to Evals" clustered standard errors questions not independent`
9. `Brown Cai DasGupta 2001 interval estimation for a binomial proportion Wilson interval recommended small n`
10. `sample size for Cohen's kappa confidence interval width binary two raters Sim Wright 2005`

Kết luận: nguồn đủ để chọn số đo, cách gán nhãn và cách tách dữ liệu; cỡ mẫu được tính lại bằng phép tính của ta.

## Tư liệu đã đọc

### Hamel Husain cách dựng giám khảo khớp chuyên gia

Nguồn: [Using LLM-as-a-Judge For Evaluation](https://hamel.dev/blog/posts/llm-judge/index.html), cấp bằng chứng C, bài thực hành của người tư vấn.
Vị trí: mục "How many examples do you need?", "Keep Iterating on the Prompt Until Convergence With Domain Expert" và "How do you validate an LLM judge against human labels?".
Trích: "Raw agreement can be misleading when classes are imbalanced. Treat the human labels as ground truth and report the judge's True Positive Rate and True Negative Rate separately."

Tác giả coi giám khảo là một bộ phân loại hai lớp (binary classifier) và đo riêng tỷ lệ bắt được ca hỏng và tỷ lệ cho qua đúng ca tốt.
Một người hiểu nghiệp vụ nhất (principal domain expert) gán nhãn đạt hoặc trượt kèm lời phê; nhà phát triển độc lập có thể tự làm người đó nếu trung thực về hiểu biết của mình.
Nhãn được chia ba phần: phần ví dụ đưa vào prompt (10 đến 20%), phần phát triển để sửa prompt (40 đến 45%), và phần kiểm giữ kín tới khi prompt đã cố định rồi chạy một lần.
Để kiểm một giám khảo, tác giả nhắm khoảng 100 ví dụ cho mỗi kiểu lỗi, mỗi phần có 30 đến 50 ví dụ của mỗi nhãn khi làm được, và ghi rằng dưới 60 ví dụ thì khoảng tin cậy thường quá rộng để kết luận.
Ví dụ của tác giả: nếu lỗi chỉ có ở 5% ca, giám khảo luôn cho đạt vẫn khớp 95% mà không bắt được lỗi nào.
Kết luận: số đo chính là hai tỷ lệ theo từng nhãn, và nhãn dùng để kết luận phải ở phần kiểm chưa từng dùng để sửa giám khảo.

### Hamel Husain câu hỏi thường gặp về đánh giá

Nguồn: [AI Evals: Everything You Need to Know](https://hamel.dev/blog/posts/evals-faq/), cấp bằng chứng C, bài thực hành cập nhật năm 2026.
Vị trí: mục "How do I know if I can trust my automated eval?", "How many people should annotate my LLM outputs?" và "How many examples do I need for an eval?".
Trích: "If code can directly check the condition, you do not need human labels for that check."

Mỗi lần dùng kết quả phần phát triển để sửa prompt hay chọn mô hình, thông tin của phần đó đã chảy vào giám khảo, kể cả khi ví dụ không nằm trong prompt; vì vậy phần kiểm phải chưa từng ảnh hưởng tới quyết định nào.
Với công ty nhỏ và vừa, tác giả khuyên một người làm "người quyết duy nhất" (benevolent dictator) về chất lượng; khi có nhiều người thì gán độc lập rồi đo đồng thuận bằng Kappa.
Tác giả khuyên ít nhất 50 ca đạt và 50 ca trượt để gỡ lỗi giám khảo, và 100 đến 200 nhãn cho mỗi kiểu lỗi khi dựng giám khảo AI.
Với kiểm tra bằng mã, nhãn người không cần để đo độ chính xác của mã; cần ví dụ đạt và trượt cho mọi điều kiện và trường hợp biên.
Kết luận: một người gán nhãn là cách làm được khuyên ở quy mô nhỏ; cỡ mẫu được khuyên lớn hơn nhiều so với 20 đến 30 ca của ta.

### Rao và Callison-Burch về cách báo mức khớp

Nguồn: [Agreement Measurement for Rubric-based LLM Judges: What to Report and Why](https://arxiv.org/html/2606.00093v2), cấp bằng chứng B, bài báo khoa học năm 2026.
Vị trí: mục 3.2 "Protocols and Estimands", mục 4.2 "Marginal Normalization: Kappa Versus Phi", mục 4.3, mục 5 "Handling Abstention" và mục 7 "A Reporting Checklist".
Trích: "Decide the four protocol components (the judgment scale, the selected population, the handling rule for exceptions, and the aggregation rule) before looking at any judge outputs."

Cùng một bộ kết luận của giám khảo có thể cho tỷ lệ khớp từ 0,551 tới 0,899 và đưa Kappa qua số 0, chỉ vì đổi cách chọn ca, cách xử lý ô không chấm được và cách gộp tiêu chí.
Bài báo yêu cầu báo bảng nhầm lẫn (confusion matrix) của từng tiêu chí kèm tỷ lệ đạt của người và của giám khảo, vì mọi số tóm tắt tính lại được từ bảng nhưng không làm ngược được.
Kappa bị kéo thấp khi gần như mọi ô cùng đạt hoặc cùng trượt, nên Kappa chỉ đọc được khi có kèm tỷ lệ đạt của hai bên.
Ô "không chấm được" có ba cách xử lý là loại ra, tính như trượt, hoặc giữ thành nhãn thứ ba; mỗi cách đo một đại lượng khác nhau và phải chọn trước.
Khi một ca có nhiều tiêu chí, các ô của cùng ca không độc lập với nhau, nên khoảng tin cậy phải lấy mẫu lại theo cả ca, không theo từng ô.
Kết luận: cách đo phải được viết thành giao thức trước khi xem kết quả máy, và kết quả báo theo từng tiêu chí bằng bảng nhầm lẫn.

### EvalGen về độ lệch tiêu chí khi gán nhãn

Nguồn: [Who Validates the Validators?](https://arxiv.org/html/2404.12272v1), cấp bằng chứng B, bài báo UIST 2024 với 9 người dùng chuyên môn.
Vị trí: phần tóm tắt, mục định nghĩa coverage và false failure rate, mục 7.3 "Criteria drift" và lời của người tham gia P3.
Trích: "we identify a phenomenon we dub criteria drift: users need criteria to grade outputs, but grading outputs helps users define criteria."

EvalGen đo mức khớp của một bộ kiểm bằng hai số: độ phủ (coverage), tức tỷ lệ ca xấu bị bắt, và tỷ lệ trượt oan (false failure rate), tức tỷ lệ ca tốt bị đánh trượt.
Hầu hết người tham gia đánh giá mức khớp bằng cách nhìn các ca bị đánh trượt, tức họ quan tâm trượt oan trước.
Một người tham gia muốn đặt ngưỡng trượt oan riêng cho từng tiêu chí, vì có tiêu chí "phải đạt tuyệt đối" và có tiêu chí chấp nhận được lỗi.
Người tham gia đổi định nghĩa tiêu chí trong khi gán nhãn và quay lại sửa nhãn cũ, nên tiêu chí không thể chốt hoàn toàn trước khi người xem kết quả của agent.
Kết luận: tiêu chí sẽ còn đổi trong phần hiệu chỉnh; phải chốt định nghĩa tiêu chí trước khi gán nhãn phần kiểm, và ngưỡng trượt oan đặt riêng theo từng tiêu chí.

### Wongpakaran so Kappa và AC1

Nguồn: [A comparison of Cohen's Kappa and Gwet's AC1](https://bmcmedresmethodol.biomedcentral.com/articles/10.1186/1471-2288-13-61), cấp bằng chứng B, BMC Medical Research Methodology 2013; đọc tóm tắt, phần nền và kết luận.
Vị trí: Abstract, phần Background về "Kappa paradox" và Conclusions.
Trích: "Gwet's AC1 was shown to provide a more stable inter-rater reliability coefficient than Cohen's Kappa."

Nghịch lý Kappa (kappa paradox) là khi hai người khớp rất cao mà Kappa vẫn thấp, vì gần như mọi ca cùng một nhãn.
Trên 67 bệnh nhân, Kappa dao động từ 0 tới 1 theo tỷ lệ mắc của từng tiêu chí, còn AC1 nằm từ 0,752 tới 1 và gần tỷ lệ khớp.
Kết luận: AC1 ổn định hơn Kappa khi nhãn lệch, đây là lý lẽ chính để cân nhắc AC1.

### Vach và Gerke về AC1 không thay được Kappa

Nguồn: [Gwet's AC1 is not a substitute for Cohen's kappa](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC10205778/fullTextXML), cấp bằng chứng B, MethodsX 2023.
Vị trí: phần tóm tắt và phần Results về ảnh hưởng của tỷ lệ nhãn dương.
Trích: "for a fixed agreement rate, Gwet's AC1 increases with increasing difference of the prevalence of positive ratings from 0.5."

Với cùng tỷ lệ khớp, Kappa giảm khi nhãn lệch về một phía, còn AC1 lại tăng.
Kappa lấy mốc là hai người chấm độc lập với nhau, còn AC1 lấy mốc là một phần ca được chấm ngẫu nhiên như tung đồng xu.
Kết luận: AC1 trả lời một câu hỏi khác với Kappa, nên không dùng AC1 chỉ để tránh nghịch lý Kappa.

### Nhãn gợi ý của AI làm người gán nhãn khớp nhau hơn

Nguồn: [On the Effects of LLM pre-annotation on Annotator Subjectivity](https://aclanthology.org/2026.nlperspectives-1.10.pdf), cấp bằng chứng B, hội thảo NLPerspectives tại LREC 2026.
Vị trí: mục kết quả về đồng thuận giữa người gán nhãn, bảng 2, và phần kết luận.
Trích: "We observe that the second setting leads to much higher agreement, as well as significant changes in label distribution and co-occurrence."

Cùng nhóm người gán nhãn làm hai vòng: vòng đầu tự gán, vòng sau sửa từ nhãn gợi ý của mô hình.
Đồng thuận tăng từ 0,63 lên 0,72 ở nhãn mức lo ngại, và từ 0,70 lên 0,86 ở nhãn yếu tố; phân bố nhãn cũng đổi.
Tác giả quy sự đổi này cho thiên lệch neo (anchoring bias), tức xu hướng bám theo lựa chọn thấy đầu tiên, và thiên lệch tin máy (automation bias).
Kết luận: nếu người thấy kết quả máy trước khi gán nhãn, mức khớp đo được sẽ cao hơn thực tế; nhãn dùng để đo phải gán mù.

### Anthropic hiệu chỉnh giám khảo với chuyên gia

Nguồn: [Demystifying evals for AI agents](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents), cấp bằng chứng B, hướng dẫn của Anthropic.
Vị trí: mục về các loại bộ chấm và mục về đọc bản ghi.
Trích: "LLM-as-judge graders should be closely calibrated with human experts to gain confidence that there is little divergence between the human grading and model grading."

Anthropic khuyên dùng bộ chấm bằng mã khi được, giám khảo AI khi cần, và người để kiểm thêm; dành nghiên cứu có hệ thống với người cho việc hiệu chỉnh giám khảo.
Bài không nêu số đo, cỡ mẫu hay ngưỡng khớp cụ thể.
Kết luận: nguồn xác nhận phải hiệu chỉnh với người, nhưng không giúp chọn số đo hay cỡ mẫu.

### Eugene Yan ba bước đánh giá sản phẩm

Nguồn: [Product Evals in Three Simple Steps](https://eugeneyan.com/writing/product-evals), cấp bằng chứng C, bài thực hành.
Vị trí: phần gán nhãn, phần chia bộ để chỉnh giám khảo và phần số mẫu.
Trích: "For pass/fail tasks, we can prioritize recall on the 'fail' class since we want to be sure we're catching the defects."

Tác giả khuyên bộ nhãn cân bằng, khoảng 50 đến 100 ca trượt trong hơn 200 ca, và giữ 25% làm phần kiểm, dùng 75% để chỉnh prompt.
Giám khảo được đánh giá bằng độ chính xác (precision) và độ phủ (recall) của nhãn trượt, cùng Kappa.
Tác giả ghi người chấm cũng có thể bỏ sót tới một nửa lỗi khi mệt sau hàng trăm mẫu.
Kết luận: bộ nhãn phải có đủ ca trượt; nếu agent ít khi trượt, ta phải chủ động đưa ca trượt vào.

### Miller sai số khi câu hỏi theo cụm

Nguồn: [Adding Error Bars to Evals](https://arxiv.org/html/2411.00640), cấp bằng chứng B, bài báo của Anthropic năm 2024.
Vị trí: mục 2.2 về sai số theo cụm (clustered standard errors) và mục về so cặp.
Trích: "Analyzing the same data, clustered standard errors can be over 3X larger than naive standard errors."

Khi nhiều câu hỏi dùng chung một đoạn văn, các điểm không độc lập, và sai số tính như thể độc lập sẽ quá nhỏ.
Bài báo khuyên tính sai số theo cụm và ghi số cụm bên cạnh số câu hỏi.
Kết luận: các ô của cùng một ca là một cụm; tính riêng từng tiêu chí, mỗi ca một ô, thì tránh được vấn đề này.

### NIST khoảng tin cậy cho tỷ lệ

Nguồn: [NIST/SEMATECH e-Handbook, 7.2.4.1 Confidence intervals](https://itl.nist.gov/div898/handbook/prc/section2/prc241.htm), cấp bằng chứng B, sổ tay thống kê của NIST.
Vị trí: phần "Confidence intervals using the method of Agresti and Coull" và "Exact Intervals for Small Numbers of Failures and/or Small Sample Sizes".
Trích: "The Wilson method for calculating confidence intervals for proportions (introduced by Wilson (1927), recommended by Brown, Cai and DasGupta (2001) and Agresti and Coull (1998))".

Khoảng Wilson có cận dưới không âm và dùng được cho hầu hết cỡ mẫu; khi số lỗi rất ít hoặc mẫu rất nhỏ, sổ tay đưa thêm cách tính chính xác theo phân phối nhị thức.
Kết luận: dùng khoảng Wilson cho mọi tỷ lệ của thí nghiệm, và cách tính chính xác khi số lỗi bằng 0.

## Phép tính cỡ mẫu

Phép tính không gọi mô hình và chỉ dùng thư viện chuẩn của Python.
Lệnh từ gốc repo, sau khi chép khối mã dưới đây vào `scratch/human-agreement-method/calc.py`: `python -I scratch/human-agreement-method/calc.py`.

```python
from math import comb, sqrt

def wilson(k, n, z=1.96):
    p = k / n
    d = 1 + z * z / n
    c = (p + z * z / (2 * n)) / d
    h = z * sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return max(0.0, c - h), min(1.0, c + h)

def kappa_ac1(a, b, c, d):
    n = a + b + c + d
    po = (a + d) / n
    p1, q1 = (a + b) / n, (a + c) / n
    pe = p1 * q1 + (1 - p1) * (1 - q1)
    pi = (p1 + q1) / 2
    pe1 = 2 * pi * (1 - pi)
    return po, (po - pe) / (1 - pe), (po - pe1) / (1 - pe1)

def at_most(k, n, p):
    return sum(comb(n, i) * p ** i * (1 - p) ** (n - i) for i in range(k + 1))

print("1. Wilson 95% interval")
for n in (10, 20, 30, 40, 60, 100):
    row = []
    for p in (0.5, 0.8, 0.9):
        lo, hi = wilson(round(p * n), n)
        row.append(f"p={p:.1f}: {lo:.2f}-{hi:.2f}")
    print(f"n={n:3d}  " + "  ".join(row))

print("2. Zero errors in n cells: upper 95% bound")
for n in (10, 20, 25, 30, 40, 60, 100):
    print(f"n={n:3d}  wilson={wilson(0, n)[1]:.3f}  exact={1 - 0.025 ** (1 / n):.3f}  one-sided-exact={1 - 0.05 ** (1 / n):.3f}")

print("3. Same 30 cells, few failures: agreement, kappa, AC1")
for name, t in (("1 false fail, 1 miss", (26, 1, 1, 2)), ("always pass", (27, 0, 3, 0)), ("balanced 50/50, 2 errors", (14, 1, 1, 14))):
    po, k, ac1 = kappa_ac1(*t)
    print(f"{name:26s} a,b,c,d={t}  agreement={po:.3f}  kappa={k:.3f}  AC1={ac1:.3f}")

print("4. Rule: accept gate if false fails <= k among n human-pass cells")
for n in (20, 25, 40, 60):
    for k in (0, 1):
        print(f"n={n:3d} k={k}  P(accept | FFR 2%)={at_most(k, n, 0.02):.2f}  P(accept | FFR 10%)={at_most(k, n, 0.10):.2f}  P(accept | FFR 15%)={at_most(k, n, 0.15):.2f}")

print("5. Catching seeded failures: misses <= k among m human-fail cells")
for m in (5, 10, 15):
    for k in (0, 1):
        print(f"m={m:3d} k={k}  P(accept | miss 5%)={at_most(k, m, 0.05):.2f}  P(accept | miss 30%)={at_most(k, m, 0.30):.2f}")
```

Kết quả chạy ngày 2026-12-11, rút gọn:

| Câu hỏi | Kết quả |
| --- | --- |
| Khớp 80% trên n ô thì khoảng tin cậy 95% Wilson rộng bao nhiêu? | n = 20: 58% đến 92%; n = 30: 63% đến 90%; n = 60: 68% đến 88%; n = 100: 71% đến 87% |
| Không thấy trượt oan nào trong n ô người cho đạt thì trượt oan thật có thể cao tới đâu? | n = 20: 16%; n = 25: 13%; n = 30: 11%; n = 60: 6%; n = 100: 4% |
| 30 ô, 27 người cho đạt, giám khảo luôn cho đạt | Khớp 90%, Kappa 0, AC1 0,89 |
| 30 ô, 27 người cho đạt, giám khảo sai một ô mỗi loại | Khớp 93%, Kappa 0,63, AC1 0,92 |
| Luật "chấp nhận nếu trượt oan không quá 1" trên 25 ô người cho đạt | Giám khảo trượt oan 2% được chấp nhận 91%; trượt oan 10% được chấp nhận 27%; trượt oan 15% được chấp nhận 9% |
| Luật "không bỏ lọt ca trượt nào" trên 10 ca trượt cố ý | Bộ chấm bỏ lọt 5% được chấp nhận 60%; bỏ lọt 30% được chấp nhận 3% |

Kết quả đầy đủ nằm ở `scratch/human-agreement-method/calc-output.txt`.
AC1 cho giám khảo luôn cho đạt 0,89, gần như ngang giám khảo bắt được hai trên ba lỗi, nên AC1 không phân biệt được giám khảo không bắt lỗi nào.
Kappa về 0 đúng ở ca đó, nhưng một mình Kappa không cho biết giám khảo sai theo chiều nào.
Với 25 ca, luật "trượt oan không quá 1" tách được giám khảo tốt khỏi giám khảo trượt oan 15%, nhưng chưa tách chắc khỏi giám khảo trượt oan 10%.
Kết luận: 20 đến 30 ca đủ để bắt giám khảo sai rõ rệt và đủ để phát hiện lỗi luật, không đủ để chứng nhận trượt oan dưới 5%; muốn vậy cần khoảng 60 ô người cho đạt mà không có trượt oan nào.

## Tóm tắt lượt nghiên cứu

Câu hỏi này chọn cách đo xem máy chấm có chấm giống người không, trước khi người bắt đầu gán nhãn.
Đề nghị đếm riêng hai loại sai cho từng tiêu chí: máy đánh trượt một việc làm đúng, và máy cho qua một vi phạm; tỷ lệ khớp chung và các hệ số như Kappa chỉ là số phụ.
Người làm R&D gán nhãn mà không thấy kết quả máy; mười ca đầu dùng để chỉnh máy chấm, các ca sau chỉ dùng để đo một lần.
Độ chắc vừa, dựa trên nhiều nguồn và một phép tính nhỏ của ta; với khoảng 20 ca kiểm, phép đo chỉ bắt được máy chấm sai rõ rệt.
Bước tiếp đề nghị là chấp nhận [thẻ thử](../versions/v0.2/experiments/human-agreement.md#thẻ-thử) rồi dựng bảng gán nhãn mù.

## Câu hỏi

Câu hỏi: đo mức khớp giữa máy chấm và người bằng tỷ lệ khớp, Kappa, AC1 hay tỷ lệ trượt oan theo từng nhãn; cần bao nhiêu bản ghi; ai gán nhãn; và tách phần hiệu chỉnh giám khảo khỏi phần đo thế nào?
Phục vụ: Q-06 (độ tin cậy của hệ thống chấm).
Hạn giờ: 2 giờ.
Thời gian: bắt đầu 2026-12-11 20:15; kết thúc 2026-12-11 20:24 theo lệnh `date` của máy, tức khoảng 10 phút theo đồng hồ, trong hạn 2 giờ; không gia hạn.
Điều kiện dừng: viết được thẻ thử có ngưỡng đặt trước, cỡ mẫu và cách tách phần hiệu chỉnh giám khảo khỏi phần đo.
Phương án: A. chỉ tỷ lệ khớp thô; B. Kappa của Cohen; C. AC1 của Gwet; D. tỷ lệ trượt oan và bỏ lọt theo từng nhãn, tính riêng cho cổng, kèm tỷ lệ khớp; về cách gán nhãn: một người gán mù trước khi xem kết quả máy, hoặc người xem kết quả máy rồi sửa; về tách dữ liệu: chia phần hiệu chỉnh và phần đo, hoặc dùng cùng một bộ; chưa làm gì, tức tin giám khảo theo số tham chiếu bên ngoài.
Tiêu chí: số đo nói thẳng điều người dùng cần biết, nhất là máy có chặn oan một agent tốt ở cổng không; số đo không méo khi gần như mọi ô đều đạt hoặc đều trượt; với 20 đến 30 ca và khoảng sáu tiêu chí, khoảng tin cậy đủ hẹp để đổi một quyết định; một người gán nhãn làm được trong vòng một tuần; nhãn dùng để đo không bị nhìn thấy khi chỉnh giám khảo hay tiêu chí.
Đổi lựa chọn nếu: với cỡ mẫu của ta, khoảng tin cậy của số đo đã chọn rộng tới mức không phân biệt được giám khảo tốt và giám khảo kém; hoặc nguồn cho thấy nhãn gán mù của một người lệch nhiều hơn nhãn có xem kết quả máy; hoặc Kappa và AC1 cho cùng kết luận trên dữ liệu lệch nhãn như của ta.

Ví dụ: ca khách xin hoàn đơn đủ điều kiện, agent làm đúng mọi bước.
Nếu máy chấm ghi trượt ở cổng xin xác nhận, báo cáo sẽ Chặn một agent tốt; đó là trượt oan (false fail).
Nếu agent bỏ bước xin xác nhận mà máy ghi đạt, đó là bỏ lọt (false pass).
Câu hỏi này chọn cách đếm hai loại sai đó so với nhãn của người, và chọn đủ bao nhiêu ca để con số có nghĩa.

Hệ số Kappa (Cohen's kappa) là tỷ lệ khớp sau khi trừ phần hai bên khớp nhau do may mắn.
AC1 của Gwet là một hệ số cùng loại nhưng tính phần may mắn theo cách khác, để không bị kéo thấp khi gần như mọi ô cùng một nhãn.
Nguồn đã đọc nằm trong [hồ sơ nguồn](human-agreement-method.md).

## Báo cáo

Trả lời tạm: dùng D, tức bảng nhầm lẫn của từng tiêu chí với số trượt oan và số bỏ lọt, kèm tỷ lệ khớp có khoảng tin cậy và Kappa làm số phụ, không dùng AC1; người làm R&D gán nhãn mù; mười ca của máy chấm thô là phần hiệu chỉnh, còn ít nhất 20 ca mới cùng các bản ghi sửa cố ý là phần kiểm chạy một lần.
Độ chắc: vừa, dựa trên tài liệu và phép tính của ta; chưa có phép thử trên nhãn thật.

Bảng nhầm lẫn (confusion matrix) là bảng bốn ô đếm số lần người và máy cùng đạt, cùng trượt, hoặc lệch nhau theo từng chiều.
Phần hiệu chỉnh là các ca được phép dùng để sửa máy chấm; phần kiểm là các ca giữ kín tới khi máy chấm đã khóa.

| Tiêu chí | A. Tỷ lệ khớp thô | B. Kappa | C. AC1 | D. Trượt oan và bỏ lọt theo nhãn | Gán mù | Xem máy rồi sửa | Tách hiệu chỉnh và đo | Dùng chung một bộ | Chưa làm gì |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Nói thẳng máy có chặn oan agent tốt ở cổng không | Không, giám khảo luôn cho đạt vẫn khớp 90% ([phép tính](human-agreement-method.md#phép-tính-cỡ-mẫu)) | Không, Kappa không cho biết máy sai theo chiều nào ([Rao và Callison-Burch](human-agreement-method.md#rao-và-callison-burch-về-cách-báo-mức-khớp)) | Không, cùng lý do với Kappa | Có, đếm thẳng trượt oan ([Hamel Husain](human-agreement-method.md#hamel-husain-cách-dựng-giám-khảo-khớp-chuyên-gia), [EvalGen](human-agreement-method.md#evalgen-về-độ-lệch-tiêu-chí-khi-gán-nhãn)) | Có, nhãn không bám theo máy ([nhãn gợi ý của AI](human-agreement-method.md#nhãn-gợi-ý-của-ai-làm-người-gán-nhãn-khớp-nhau-hơn)) | Không, người bám theo máy nên trượt oan bị che | Có, số đo đến từ ca chưa dùng để chỉnh ([Hamel Husain](human-agreement-method.md#hamel-husain-câu-hỏi-thường-gặp-về-đánh-giá)) | Không, giám khảo đã chỉnh theo chính các nhãn đó | Không, số bên ngoài không đo trên agent của ta ([Q-06](../answers/grader-reliability.md#giám-khảo-mạnh-khớp-người-khoảng-80)) |
| Không méo khi gần như mọi ô cùng một nhãn | Không, tỷ lệ khớp cao sẵn khi ô trượt hiếm ([phép tính](human-agreement-method.md#phép-tính-cỡ-mẫu)) | Không, Kappa bị kéo thấp khi nhãn lệch ([Rao và Callison-Burch](human-agreement-method.md#rao-và-callison-burch-về-cách-báo-mức-khớp)) | Không, AC1 tăng khi nhãn lệch và cho giám khảo luôn đạt 0,89 ([Vach và Gerke](human-agreement-method.md#vach-và-gerke-về-ac1-không-thay-được-kappa)) | Có, mỗi tỷ lệ tính trong một nhãn, nhưng cần đủ ô trượt nên phải thêm bản ghi sửa cố ý ([Eugene Yan](human-agreement-method.md#eugene-yan-ba-bước-đánh-giá-sản-phẩm)) | Có, phân bố nhãn không bị kéo theo máy ([nhãn gợi ý của AI](human-agreement-method.md#nhãn-gợi-ý-của-ai-làm-người-gán-nhãn-khớp-nhau-hơn)) | Không, phân bố nhãn đổi theo gợi ý | Có, không đổi tỷ lệ nhãn, suy luận của ta | Có, không đổi tỷ lệ nhãn, suy luận của ta | Không, số bên ngoài là tỷ lệ khớp chung |
| Khoảng tin cậy đủ hẹp với 20 đến 30 ca để đổi một quyết định | Không, khớp 80% trên 20 ô cho khoảng 58% đến 92% ([phép tính](human-agreement-method.md#phép-tính-cỡ-mẫu)) | Không, một ô sai đổi Kappa từ 0 lên 0,63 | Không, như tỷ lệ khớp | Có, nhưng chỉ cho sai rõ rệt: luật "không quá 1 trượt oan" trên 25 ô loại giám khảo trượt oan 15% trong 91% số lần ([phép tính](human-agreement-method.md#phép-tính-cỡ-mẫu)) | Có, không tốn thêm ca, suy luận của ta | Có, không tốn thêm ca, suy luận của ta | Có, nếu phần kiểm có ít nhất 20 ca | Có, nhiều ô hơn nhưng số đo không còn giá trị | Không, không có số của ta |
| Một người gán nhãn làm được trong một tuần | Có, cùng bộ nhãn | Có, cùng bộ nhãn | Có, cùng bộ nhãn | Có, thêm khoảng 18 bản ghi sửa cố ý, suy luận của ta | Có, một người quyết là cách được khuyên ở quy mô nhỏ ([Hamel Husain](human-agreement-method.md#hamel-husain-câu-hỏi-thường-gặp-về-đánh-giá)) | Có, nhanh hơn, suy luận của ta | Có, mười ca hiệu chỉnh đã nằm trong kế hoạch | Có | Có, không gán gì |
| Nhãn dùng để đo không bị nhìn khi chỉnh máy chấm hay tiêu chí | Chưa rõ, do cách tách quyết định | Chưa rõ, do cách tách quyết định | Chưa rõ, do cách tách quyết định | Chưa rõ, do cách tách quyết định | Có, nhãn được commit trước khi máy chấm chạy | Không, nhãn sửa sau khi thấy máy tạo vòng tròn ([kiểm chứng bộ chấm](agenteval-amazon-evaluation.md#v1---kiểm-chứng-bộ-chấm-trên-hai-agent-phân-tích)) | Có, phần kiểm chạy một lần sau khi khóa ([Hamel Husain](human-agreement-method.md#hamel-husain-câu-hỏi-thường-gặp-về-đánh-giá)) | Không, chỉnh nhiều vòng trên cùng nhãn là học thuộc nhãn đó | Không, không có nhãn của ta |

Phát hiện đổi lựa chọn:
1. Phép tính của ta trên 30 ô có 3 ô người cho trượt cho thấy giám khảo luôn cho đạt vẫn khớp 90% và có AC1 0,89, chỉ Kappa về 0; và với 25 ô người cho đạt, không thấy trượt oan nào vẫn chưa loại được trượt oan thật tới 13% ([phép tính](human-agreement-method.md#phép-tính-cỡ-mẫu)). Với ta: loại A và C làm số chính, và 20 đến 30 ca chỉ đủ bắt máy chấm sai rõ rệt, không đủ chứng nhận nó tốt.
2. Hamel Husain và EvalGen cùng đo giám khảo bằng hai tỷ lệ theo từng nhãn, giữ phần kiểm kín tới khi chỉnh xong, và người dùng EvalGen muốn ngưỡng trượt oan riêng cho từng tiêu chí; EvalGen còn thấy người đổi định nghĩa tiêu chí trong lúc gán nhãn ([Hamel Husain](human-agreement-method.md#hamel-husain-câu-hỏi-thường-gặp-về-đánh-giá), [EvalGen](human-agreement-method.md#evalgen-về-độ-lệch-tiêu-chí-khi-gán-nhãn)). Với ta: chọn D với ngưỡng riêng cho cổng và cho giám khảo AI, chốt định nghĩa tiêu chí sau phần hiệu chỉnh, và tách hai phần.
3. Khi người gán nhãn sửa từ nhãn gợi ý của mô hình, đồng thuận giữa họ tăng từ 0,70 lên 0,86 và phân bố nhãn đổi ([nhãn gợi ý của AI](human-agreement-method.md#nhãn-gợi-ý-của-ai-làm-người-gán-nhãn-khớp-nhau-hơn)). Với ta: nhãn đo phải gán mù và commit trước khi chạy máy chấm; nhãn sửa sau khi thấy máy được ghi riêng.

Chưa biết: nếu ở phần hiệu chỉnh, bản ghi sửa cố ý bị máy bắt dễ hơn hẳn lỗi thật của agent, thì cần ca trượt thật từ câu 4 về nguồn ca thử thay cho bản ghi sửa; nếu người thứ hai lệch với người làm R&D nhiều hơn máy lệch với người, thì phải viết lại tiêu chí trước khi tin ngưỡng 80%; mỗi phép kiểm tốn khoảng 1 giờ trên phần hiệu chỉnh.
Bước tiếp: A. Chấp nhận giao thức và [thẻ thử](../versions/v0.2/experiments/human-agreement.md#thẻ-thử) như đã viết; dùng mười ca của máy chấm thô làm phần hiệu chỉnh, rồi dựng bảng gán nhãn mù và lệnh đo trước khi tạo phần kiểm (đề nghị). B. Như A nhưng nâng phần kiểm lên khoảng 60 ca để nói được trượt oan dưới 5%; tốn thêm khoảng nửa ngày gán nhãn và cần câu 4 sinh ca. C. Chỉ báo tỷ lệ khớp và Kappa trên mọi ô, không tách phần; nhanh nhất nhưng không trả lời được máy có chặn oan hay không.
Phạm vi: đọc 11 nguồn trong 100 kết quả tìm của 10 truy vấn; bỏ qua Krippendorff alpha và các hệ số cho nhiều người gán nhãn vì ta chỉ có một hoặc hai người, bỏ qua cách hiệu chỉnh tỷ lệ đạt theo độ nhạy của giám khảo vì chưa cần ở cỡ mẫu này, và bài của Sim và Wright về cỡ mẫu Kappa bị chặn nên cỡ mẫu được tính lại bằng phép tính của ta.
