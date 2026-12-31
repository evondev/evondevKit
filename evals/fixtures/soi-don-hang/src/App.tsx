// Trang đơn hàng cố ý dựng vụng, làm đề cho nhánh soi UI (case soi-don-hang trong evals/cases.json).
// Lỗi gài sẵn: mỗi card số liệu một màu gradient, chữ phụ xám nhạt quá, chữ 11px, badge mỗi trạng thái
// một kiểu, nút cao thấp khác nhau, bảng rộng cố định làm cuộn ngang ở màn hẹp, bóng đậm, bo góc lộn xộn,
// icon emoji. Đừng sửa file này cho đẹp: nó là thước đo trước khi soi.

interface OrderRow {
  code: string;
  customer: string;
  phone: string;
  total: string;
  status: "pending" | "shipping" | "done" | "cancelled";
  createdAt: string;
}

const orderRows: OrderRow[] = [
  { code: "DH-10231", customer: "Nguyễn Thị Lan Anh", phone: "0901 234 567", total: "1.250.000đ", status: "pending", createdAt: "31/12/2026 09:12" },
  { code: "DH-10230", customer: "Trần Văn Minh", phone: "0912 888 102", total: "349.000đ", status: "shipping", createdAt: "31/12/2026 08:40" },
  { code: "DH-10229", customer: "Lê Hoàng Phúc", phone: "0988 456 001", total: "2.890.000đ", status: "done", createdAt: "30/12/2026 21:05" },
  { code: "DH-10228", customer: "Phạm Thu Hà", phone: "0933 120 450", total: "560.000đ", status: "cancelled", createdAt: "30/12/2026 17:30" },
  { code: "DH-10227", customer: "Võ Quốc Bảo", phone: "0977 300 912", total: "4.120.000đ", status: "done", createdAt: "30/12/2026 15:02" },
  { code: "DH-10226", customer: "Đặng Ngọc Trâm", phone: "0909 777 315", total: "189.000đ", status: "pending", createdAt: "30/12/2026 10:48" },
  { code: "DH-10225", customer: "Bùi Gia Huy", phone: "0965 210 884", total: "720.000đ", status: "shipping", createdAt: "29/12/2026 19:20" },
];

function renderStatus(status: OrderRow["status"]) {
  if (status === "pending") return <span className="rounded-full bg-yellow-300 px-3 py-1 text-xs font-bold text-white">CHỜ XỬ LÝ</span>;
  if (status === "shipping") return <span className="text-sm text-blue-500 underline">đang giao</span>;
  if (status === "done") return <span className="rounded bg-green-600 px-1 text-[11px] text-white">✔ Đã giao</span>;

  return <span className="border-2 border-red-500 px-4 py-2 text-red-500">Huỷ</span>;
}

export default function App() {
  return (
    <div className="min-h-screen bg-gray-100 p-6 text-center">
      <div className="mb-6 rounded-3xl bg-gradient-to-r from-purple-600 via-pink-500 to-orange-400 p-10 shadow-2xl">
        <h1 className="text-5xl font-extrabold text-white">📦 Quản Lý Đơn Hàng</h1>
        <p className="mt-2 text-sm text-white/60">Theo dõi tất cả đơn hàng của cửa hàng bạn một cách dễ dàng và hiệu quả nhất</p>
      </div>

      <div className="mb-6 grid grid-cols-4 gap-3">
        <div className="rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 p-4 text-white shadow-xl">
          <div className="text-[11px] text-white/70">Tổng đơn</div>
          <div className="text-3xl font-black">1.284</div>
        </div>
        <div className="rounded-sm bg-gradient-to-br from-green-500 to-lime-400 p-6 text-white shadow-xl">
          <div className="text-[11px] text-white/70">Doanh thu</div>
          <div className="text-2xl font-black">352.400.000đ</div>
        </div>
        <div className="rounded-2xl bg-gradient-to-br from-orange-500 to-yellow-400 p-3 text-white shadow-xl">
          <div className="text-[11px] text-white/70">Chờ xử lý</div>
          <div className="text-4xl font-black">23</div>
        </div>
        <div className="rounded-none bg-gradient-to-br from-red-500 to-pink-500 p-5 text-white shadow-xl">
          <div className="text-[11px] text-white/70">Huỷ</div>
          <div className="text-3xl font-black">7</div>
        </div>
      </div>

      <div className="mb-4 flex items-center justify-center gap-2">
        <input className="w-96 rounded-full border border-gray-200 px-4 py-1 text-xs text-gray-300 placeholder:text-gray-200" placeholder="Tìm kiếm..." />
        <button className="rounded-lg bg-purple-600 px-6 py-3 text-white shadow-lg">🔍 Tìm</button>
        <button className="rounded-full bg-pink-500 px-3 py-1 text-xs text-white">Lọc</button>
        <button className="bg-orange-400 px-8 py-2 font-bold text-white">+ TẠO ĐƠN MỚI</button>
        <button className="text-sm text-gray-300">Xuất Excel</button>
      </div>

      <div className="rounded-3xl bg-white p-4 shadow-2xl">
        <table className="w-[1100px] text-center">
          <thead>
            <tr className="bg-gradient-to-r from-purple-100 to-pink-100">
              <th className="p-3 text-xs uppercase text-gray-400">Mã đơn</th>
              <th className="p-3 text-xs uppercase text-gray-400">Khách hàng</th>
              <th className="p-3 text-xs uppercase text-gray-400">Số điện thoại</th>
              <th className="p-3 text-xs uppercase text-gray-400">Tổng tiền</th>
              <th className="p-3 text-xs uppercase text-gray-400">Trạng thái</th>
              <th className="p-3 text-xs uppercase text-gray-400">Ngày tạo</th>
              <th className="p-3 text-xs uppercase text-gray-400">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {orderRows.map((order) => (
              <tr key={order.code} className="border-b-2 border-dashed border-purple-200">
                <td className="p-3 font-mono text-purple-600">{order.code}</td>
                <td className="p-3 font-semibold">{order.customer}</td>
                <td className="p-3 text-[11px] text-gray-300">{order.phone}</td>
                <td className="p-3 text-lg font-bold text-green-600">{order.total}</td>
                <td className="p-3">{renderStatus(order.status)}</td>
                <td className="p-3 text-[11px] text-gray-300">{order.createdAt}</td>
                <td className="p-3">
                  <button className="mr-1 rounded bg-blue-500 px-2 text-xs text-white">✏️ Sửa</button>
                  <button className="rounded-full bg-red-500 px-4 py-2 text-white">🗑️</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
