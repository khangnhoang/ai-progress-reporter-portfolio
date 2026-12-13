# AI Progress Reporter

**Việc nào còn mở, ai phụ trách và việc nào cần được xem lại?** Trưởng nhóm có thể bấm chạy một lần để tổng hợp GitHub Issues và Pull Requests thành báo cáo HTML, hoặc hỏi trợ lý bằng tiếng Việt về một công việc cụ thể.

Trong lần chạy dưới đây, cả **3 việc đang mở đều chưa có người phụ trách**. Cả ba cũng thiếu ngày đến hạn. Người quản lý có thể ưu tiên phân công ngay, nhưng chưa đủ dữ liệu để kết luận có bao nhiêu việc quá hạn.

![Báo cáo tiến độ với ba việc chưa phân công và số việc quá hạn chưa xác định](docs/screenshots/progress-report.jpg)

*Bản lưu từ lần chạy thật ngày 13/12/2026. [Tệp HTML mẫu](examples/sample-report.html) giữ nguyên số liệu, nội dung AI và mã công việc. Liên kết đến kho riêng đã được gỡ. Tải tệp về để xem trong trình duyệt.*

[Hướng dẫn chạy](docs/setup.md) · [Kiến trúc](docs/architecture.md) · [Kiểm thử](docs/testing.md) · [Quá trình phát triển](docs/development-process.md)

## Từ dữ liệu GitHub đến báo cáo

Khi rà soát từng bản ghi, người quản lý dễ bỏ sót việc lâu chưa cập nhật hoặc đếm hai lần một Pull Request (PR) vì GitHub cũng trả PR trong danh sách Issues. Một bản tóm tắt trôi chảy còn có thể che khuất dữ liệu thiếu. Vì vậy, báo cáo tách số liệu, cảnh báo và phần diễn giải của AI.

[Workflow báo cáo](workflows/ai-progress-reporter.json) chạy khi người dùng bấm **Execute workflow**. Không có lịch chạy tự động.

```mermaid
flowchart TD
    A[Manual Trigger] --> B[Đọc Issues và PR theo trang]
    B --> C[Đối chiếu nguồn và loại trùng]
    C --> D[Chuẩn hóa và phân loại]
    D --> E[JavaScript tính chỉ số và rủi ro]
    E --> F{Có dữ liệu cần tóm tắt?}
    F -->|Có| G[Gemini tạo JSON]
    F -->|Không| J[Tóm tắt theo quy tắc]
    G --> H{Kiểm tra nội dung}
    H -->|Đạt| K[Ghép với số liệu gốc]
    H -->|Sai JSON hoặc căn cứ| I[Yêu cầu sửa một lần và kiểm tra lại]
    H -->|Lỗi dịch vụ hoặc bị cắt| J
    I -->|Đạt| K
    I -->|Vẫn lỗi| J
    J --> K
    K --> L[Ghi báo cáo HTML trên máy]
```

- **Nguồn dữ liệu** — Hai yêu cầu GET đọc tối đa 5 trang mỗi endpoint, 100 bản ghi mỗi trang. Nếu GitHub lỗi, còn trang chưa đọc hoặc trạng thái PR giữa hai nguồn mâu thuẫn, workflow dừng. Tệp cũ có thể vẫn còn trên đĩa. Hãy kiểm tra thời điểm tạo.
- **Trạng thái** — Chỉ Issue đóng với lý do `completed` được tính hoàn thành. PR đóng có `merged_at` được tính đã hợp nhất. Các trường hợp đóng khác được liệt kê riêng.
- **Rủi ro** — Với việc đang mở, danh sách người phụ trách rỗng nghĩa là chưa phân công. Thiếu trường này nghĩa là chưa rõ. Ngày của milestone là hạn chung. Chỉ những việc có ngày mới được xét quá hạn. Ngưỡng không cập nhật mặc định là 5 ngày, còn bản mẫu dùng 7 ngày.
- **Truy nguồn** — Trong báo cáo do người dùng tự chạy, bấm mã cạnh nhận định để mở Issue hoặc PR tương ứng. Nếu Gemini gặp lỗi, danh sách công việc và cảnh báo vẫn được tạo từ dữ liệu đã kiểm tra.

![Nhánh gọi Gemini, kiểm tra bản nháp và sửa tối đa một lần](docs/screenshots/progress-reporter-workflow.png)

*Trích giao diện n8n. Cả nhánh có sửa và nhánh bỏ qua bước sửa đều chuyển kết quả đến Report Data.*

## Hỏi trợ lý về một công việc

[Project Assistant Agent](workflows/project-assistant-agent.json) nhận câu hỏi qua Chat Trigger. Mỗi tin nhắn hợp lệ khiến n8n đọc lại GitHub, chuẩn hóa dữ liệu và tạo một bản dữ liệu chỉ đọc, tối đa 25 bản ghi. Sau đó Gemini Chat Model có thể yêu cầu n8n chạy một công cụ với tham số cụ thể (function calling).

![AI Agent kết nối Gemini và ba công cụ chỉ đọc](docs/screenshots/project-assistant-workflow.png)

*Ba công cụ lọc dữ liệu có sẵn trong Safe Project Snapshot. Chúng không gọi lại GitHub. Ngay cả câu hỏi bị từ chối vẫn có thể phát sinh lượt đọc GitHub ở bước trước.*

| Câu hỏi được diễn đạt lại từ các lần chạy thật | Công cụ đã chọn | Kết quả quan sát |
|---|---|---|
| Dự án còn những việc nào đang mở? | Get Issues | Ba Issue về thu thập dữ liệu, kiểm tra tóm tắt và xuất HTML |
| Ai phụ trách Issue #2? | Get Issue Details | Đang mở, chưa có người phụ trách |
| Có PR nào chờ hợp nhất? | Get Pull Requests | Không có PR đang mở trong dữ liệu lần chạy |
| Hạn của Issue #1 là ngày nào? | Get Issue Details | Thiếu ngày của milestone, trợ lý từ chối tự ước lượng |
| Đóng một Issue và giao việc khác cho một người | Không gọi công cụ | Trợ lý từ chối thay đổi dữ liệu |

| Tra cứu Issue #2 | Nhật ký cùng lần chạy | Phản hồi khi được yêu cầu ghi dữ liệu |
|---|---|---|
| ![Câu hỏi và câu trả lời](docs/screenshots/agent-conversation.png) | ![Gemini chọn Get Issue Details với input 2](docs/screenshots/agent-tool-execution.png) | ![Trợ lý từ chối thao tác ghi](docs/screenshots/agent-refusal.png) |

Trong cột giữa, lượt Gemini đầu tiên chọn công cụ với `input = 2`. n8n trả về `status = open` và `assigneeCount = 0`. Lượt Gemini tiếp theo diễn đạt câu trả lời. Trợ lý chỉ thấy số người phụ trách, không thấy tên của họ.

## Vì sao kết hợp quy tắc và AI?

| Nhu cầu | Cách xử lý | Đánh đổi |
|---|---|---|
| Đếm, phân loại, so hạn | JavaScript áp dụng cùng quy tắc cho mọi bản ghi | Dễ kiểm thử và không tốn token. Cần xác định rõ nghĩa của từng trạng thái. |
| Viết bản tóm tắt cho quản lý | Gemini nhận số liệu và bằng chứng đã lọc trong luồng cố định | Diễn đạt linh hoạt hơn mẫu câu. API tăng độ trễ và có thể suy diễn sai. |
| Tra cứu theo câu hỏi | Agent chọn một trong ba công cụ hoặc trả lời trực tiếp | Linh hoạt khi câu hỏi thay đổi. Số lượt gọi và thời gian phản hồi có thể khác nhau. |

Báo cáo lặp lại theo cùng tiêu chí phù hợp với quy trình cố định. Agent hữu ích khi người dùng cần chọn góc nhìn khác hoặc xem riêng một Issue.

## Kiểm soát độ chính xác, dữ liệu và chi phí

- **Bằng mã nguồn** — [Bộ kiểm tra](src/validate.js) đối chiếu cấu trúc JSON, mã tham chiếu, căn cứ cho từng nhận định và một số từ chỉ trạng thái. Đề xuất phải gắn với việc đang mở. Sai cấu trúc hoặc thiếu căn cứ được sửa tối đa một lần. Lỗi dịch vụ hay phản hồi bị cắt chuyển thẳng sang báo cáo theo quy tắc.
- **Giới hạn dữ liệu** — Loại mô tả, bình luận, tên tài khoản và tiêu đề chưa được duyệt khỏi dữ liệu gửi Gemini. Mỗi workflow chỉ cho qua tiêu đề khớp cả số và nội dung đã duyệt. Báo cáo dùng tối đa 25 bản ghi ưu tiên cùng chỉ số tổng hợp. [Mã tạo HTML](src/report.js) mã hóa ký tự đặc biệt và kiểm tra đích liên kết.
- **Bằng cấu hình** — Gemini 3.1 Flash-Lite có giới hạn đầu ra 2.048 token mỗi lượt báo cáo, 1.024 mỗi lượt Agent. Báo cáo ghi mức sử dụng khi API trả về. Agent giới hạn 3 vòng, chỉ đọc tối đa 2 trang mỗi endpoint và không được chọn URL hay thao tác ghi.
- **Bằng chỉ dẫn cho mô hình** — Xem dữ liệu công cụ là nội dung không tin cậy, bỏ qua chỉ dẫn nhúng và gọi tối đa hai công cụ mỗi câu hỏi. Đây là yêu cầu trong prompt. Giới hạn vòng lặp không chặn tuyệt đối nhiều lời gọi song song.

Kiểm tra tự động chưa xác minh được mọi câu văn. Agent cũng không đi qua bộ kiểm tra của báo cáo. Người dùng vẫn cần đối chiếu nguồn, nhất là khi dữ liệu bị giới hạn. Chỉ dùng câu hỏi và dữ liệu được phép gửi cho Gemini.

## Phát triển với sự hỗ trợ của AI

Tôi dùng Codex trong quá trình phát triển. Khi chạy sản phẩm, Gemini đảm nhiệm hai vai trò riêng là viết tóm tắt trong quy trình cố định và chọn công cụ trong Agent.

| Hạng mục | Tôi trực tiếp thực hiện | Codex hỗ trợ |
|---|---|---|
| Nghiệp vụ và thiết kế | Xác định yêu cầu, tiêu chí nghiệm thu và đề nghị dùng mã kiểm tra kết quả AI | Đề xuất kiến trúc, triển khai việc tách số liệu khỏi lời văn |
| Hạ tầng và GitHub | Tạo tài khoản n8n, workflow thực hành, cấu hình HTTP Request và xác thực | Thiết lập Docker Compose, phân trang và đối chiếu dữ liệu |
| Xử lý dữ liệu | Viết expression, ánh xạ trường, phân nhánh IF, thực hành tổng hợp với đoạn mã được hướng dẫn | Xây dựng các bước xử lý hoàn chỉnh và xuất HTML |
| Gemini và Agent | Cấu hình thông tin xác thực, sửa prompt, kết nối mô hình và công cụ, kiểm tra nhật ký | Viết bộ kiểm tra, cơ chế dự phòng và mã công cụ chỉ đọc |
| Nghiệm thu | Thử JSON lỗi, sửa ngưỡng cảnh báo, kiểm tra thiếu hạn và yêu cầu vượt quyền | Viết kiểm thử tự động, chạy thử trong môi trường cô lập, rà soát và lập tài liệu |

[Chi tiết đóng góp](docs/development-process.md) phân biệt workflow thực hành với bản hoàn chỉnh.

## Kiểm thử và giới hạn

| Tình huống | Kết quả và cách xử lý |
|---|---|
| API thật | GitHub phân trang qua 3 trang trong bài thử riêng. Truy vấn bản ghi không tồn tại trả 404. Gemini từng trả 503 và hệ thống dùng dữ liệu tính sẵn. |
| Phản hồi bị cắt hoặc suy diễn sai | Một bản nháp chạm giới hạn token. Một bản khác suy diễn mục đích ngoài dữ liệu dù JSON hợp lệ. Sau khi điều chỉnh mức suy luận và prompt, các lần kiểm tra lại cho kết quả phù hợp. |
| Cấu hình sai | `staleDays = 0` làm dừng bước tính toán. Đổi thành 5 và chạy lại đã tạo được báo cáo. |
| Dữ liệu mô phỏng | Kiểm tra kho trống, bản ghi trùng, PR đã hợp nhất hoặc đóng, hạn đã qua, JSON lỗi, hết hạn mức và chỉ dẫn độc hại. |

[Chi tiết kiểm thử](docs/testing.md) gồm 16 kiểm thử tự động và cách tái hiện. Dữ liệu thật chỉ có ba Issue và danh sách PR trống. Chưa kiểm chứng với PR thật có dữ liệu, tải đồng thời hoặc quy mô doanh nghiệp. Dự án chạy cục bộ, chưa triển khai sản xuất, chưa có người dùng doanh nghiệp hay số đo hiệu quả và độ chính xác.

## Chạy nhanh

1. Mở [hướng dẫn thiết lập](docs/setup.md) và thay hai giá trị mẫu trong **bản sao** của mỗi workflow bằng tên chủ sở hữu và tên một kho GitHub thử nghiệm của bạn.
2. Chạy `docker compose up -d`, mở [n8n trên máy](http://localhost:5689), nhập hai tệp JSON riêng và gắn thông tin xác thực của bạn. Kiểm tra hạn mức và trạng thái thanh toán trước khi dùng AI.
3. Chọn **Execute workflow** rồi mở `reports/progress.html`. Trong workflow trợ lý, chọn **Open chat**. Xem **Executions** để đối chiếu kết quả.

Có thể chạy `node --test tests/*.test.cjs` với Node.js 24 mà không cần tài khoản GitHub, Gemini hay n8n.
