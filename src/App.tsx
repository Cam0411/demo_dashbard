import React, { useState, useEffect, useMemo } from 'react';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';
import { 
  LayoutDashboard, ShoppingBag, Music, ShoppingCart, 
  Globe, TrendingUp, DollarSign, Package, Activity, AlertCircle, RefreshCcw,
  ArrowDownRight, ArrowUpRight, Percent, Wallet, Search, Filter, ChevronRight,
  MoreVertical, Download, Calendar, User, Bell, Menu, X
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { RAW_DATA_STRING } from './data';

// --- CONSTANTS ---
const PLATFORM_COLORS: Record<string, string> = {
  shopee: '#EE4D2D',
  tiktok: '#000000',
  lazada: '#0F146D',
  'landing page': '#10B981',
  other: '#6B7280'
};

interface ProcessedItem {
  order_id: string;
  channel: string;
  order_date: string;
  customer_id: string;
  product_name: string;
  category: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  shipping_fee: number;
  platform_fee_rate: number;
  seller_voucher: number;
  platform_voucher: number;
  commission_rate: number;
  buyer_paid: number;
  payment_method: string;
  order_status: string;
  return_amount: number;
  traffic_source: string;
  campaign_id: string;
  
  gmv: number;
  total_discount: number;
  nmv: number;
  platform_fee: number;
  commission_fee: number;
  net_revenue: number;
  
  _date: string;
  _platform: string;
}

// --- COMPONENTS ---

const CustomTooltip = ({ active, payload, label, formatter }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-white/90 backdrop-blur-md p-4 border border-slate-200 shadow-xl rounded-xl">
        <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">{label}</p>
        <div className="space-y-1.5">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between space-x-8">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
                <span className="text-sm text-slate-600">{entry.name}</span>
              </div>
              <span className="text-sm font-bold text-slate-900">
                {formatter ? formatter(entry.value) : entry.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState('tổng quan');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // --- FILTER STATES ---
  const [statusFilter, setStatusFilter] = useState('All');
  const [trafficFilter, setTrafficFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: keyof ProcessedItem | null, direction: 'asc' | 'desc' }>({ key: null, direction: 'desc' });
  const [lastUpdated, setLastUpdated] = useState(new Date().toLocaleTimeString('vi-VN'));

  // --- DATA PROCESSING ---
  const processedData = useMemo(() => {
    try {
      const lines = RAW_DATA_STRING.trim().split('\n');
      const dataLines = lines.slice(1);

      const parseNum = (val: string) => {
        if (!val) return 0;
        return parseFloat(val.replace(/\./g, '').replace(',', '.')) || 0;
      };

      const parsePercent = (val: string) => {
        if (!val) return 0;
        return parseFloat(val.replace('%', '').replace(',', '.')) / 100 || 0;
      };

      return dataLines.map(line => {
        const cols = line.split('\t');
        const subtotal = parseNum(cols[8]);
        const shipping_fee = parseNum(cols[9]);
        const platform_fee_rate = parsePercent(cols[10]);
        const seller_voucher = parseNum(cols[11]);
        const platform_voucher = parseNum(cols[12]);
        const commission_rate = parsePercent(cols[13]);
        const return_amount = parseNum(cols[17]);
        const order_status = cols[16];

        const gmv = subtotal + shipping_fee;
        const total_discount = seller_voucher + platform_voucher;
        const nmv = gmv - total_discount;
        const platform_fee = subtotal * platform_fee_rate;
        const commission_fee = subtotal * commission_rate;
        
        let net_revenue = 0;
        if (order_status !== 'Cancelled') {
          net_revenue = (subtotal - return_amount) - platform_fee - commission_fee - seller_voucher;
        }

        const channel = cols[1];
        let normalizedPlat = 'other';
        const platName = channel.toLowerCase();
        if (platName.includes('shopee')) normalizedPlat = 'shopee';
        else if (platName.includes('tiktok')) normalizedPlat = 'tiktok';
        else if (platName.includes('lazada')) normalizedPlat = 'lazada';
        else if (platName.includes('landing')) normalizedPlat = 'landing page';

        return {
          order_id: cols[0],
          channel: cols[1],
          order_date: cols[2],
          customer_id: cols[3],
          product_name: cols[4],
          category: cols[5],
          quantity: parseInt(cols[6]) || 0,
          unit_price: parseNum(cols[7]),
          subtotal,
          shipping_fee,
          platform_fee_rate,
          seller_voucher,
          platform_voucher,
          commission_rate,
          buyer_paid: parseNum(cols[14]),
          payment_method: cols[15],
          order_status,
          return_amount,
          traffic_source: cols[18],
          campaign_id: cols[19],
          gmv,
          total_discount,
          nmv,
          platform_fee,
          commission_fee,
          net_revenue,
          _date: new Date(cols[2]).toLocaleDateString('vi-VN'),
          _platform: normalizedPlat
        };
      }).sort((a, b) => new Date(a.order_date).getTime() - new Date(b.order_date).getTime());
    } catch (err) {
      return [];
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setLoading(false), 1000);
    return () => clearTimeout(timer);
  }, []);

  // --- FILTERING ---
  const filteredData = useMemo(() => {
    let data = activeTab === 'tổng quan' 
      ? processedData 
      : processedData.filter(item => item._platform === activeTab);
    
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      data = data.filter(item => 
        item.order_id.toLowerCase().includes(q) || 
        item.product_name.toLowerCase().includes(q) ||
        item.customer_id.toLowerCase().includes(q)
      );
    }

    if (statusFilter !== 'All') {
      data = data.filter(item => item.order_status === statusFilter);
    }

    if (trafficFilter !== 'All') {
      data = data.filter(item => item.traffic_source === trafficFilter);
    }

    if (categoryFilter !== 'All') {
      data = data.filter(item => item.category === categoryFilter);
    }

    if (startDate) {
      data = data.filter(item => new Date(item.order_date) >= new Date(startDate));
    }

    if (endDate) {
      data = data.filter(item => new Date(item.order_date) <= new Date(endDate));
    }

    if (sortConfig.key) {
      data = [...data].sort((a, b) => {
        const aVal = a[sortConfig.key!];
        const bVal = b[sortConfig.key!];
        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    return data;
  }, [processedData, activeTab, searchQuery, statusFilter, trafficFilter, categoryFilter, startDate, endDate, sortConfig]);

  // --- UNIQUE VALUES FOR FILTERS ---
  const uniqueValues = useMemo(() => {
    return {
      statuses: Array.from(new Set(processedData.map(i => i.order_status))),
      trafficSources: Array.from(new Set(processedData.map(i => i.traffic_source))).filter(Boolean),
      categories: Array.from(new Set(processedData.map(i => i.category))).filter(Boolean)
    };
  }, [processedData]);

  const resetFilters = () => {
    setStatusFilter('All');
    setTrafficFilter('All');
    setCategoryFilter('All');
    setStartDate('');
    setEndDate('');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const setQuickDate = (days: number) => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - days);
    setStartDate(start.toISOString().split('T')[0]);
    setEndDate(end.toISOString().split('T')[0]);
  };

  // --- PAGINATION ---
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  // --- KPI CALCULATIONS ---
  const kpis = useMemo(() => {
    const totalGMV = filteredData.reduce((sum, item) => sum + item.gmv, 0);
    const totalNMV = filteredData.reduce((sum, item) => sum + item.nmv, 0);
    const totalNetRev = filteredData.reduce((sum, item) => sum + item.net_revenue, 0);
    const totalOrders = filteredData.length;
    const returnRate = totalOrders > 0 
      ? (filteredData.filter(i => i.order_status === 'Returned').length / totalOrders) * 100 
      : 0;
    
    return {
      gmv: totalGMV,
      nmv: totalNMV,
      netRev: totalNetRev,
      orders: totalOrders,
      returnRate,
      platformFee: filteredData.reduce((sum, item) => sum + item.platform_fee, 0),
      commissionFee: filteredData.reduce((sum, item) => sum + item.commission_fee, 0),
      discount: filteredData.reduce((sum, item) => sum + item.total_discount, 0),
    };
  }, [filteredData]);

  // --- CHART DATA ---
  const chartData = useMemo(() => {
    const grouped = filteredData.reduce((acc: Record<string, any>, item) => {
      if (!acc[item._date]) {
        acc[item._date] = { date: item._date, gmv: 0, netRev: 0, shopee: 0, tiktok: 0, lazada: 0, landing: 0 };
      }
      acc[item._date].gmv += item.gmv;
      acc[item._date].netRev += item.net_revenue;
      if (item._platform === 'shopee') acc[item._date].shopee += item.gmv;
      if (item._platform === 'tiktok') acc[item._date].tiktok += item.gmv;
      if (item._platform === 'lazada') acc[item._date].lazada += item.gmv;
      if (item._platform === 'landing page') acc[item._date].landing += item.gmv;
      return acc;
    }, {});
    return Object.values(grouped);
  }, [filteredData]);

  const pieData = useMemo(() => {
    const stats = filteredData.reduce((acc: Record<string, number>, item) => {
      acc[item._platform] = (acc[item._platform] || 0) + item.gmv;
      return acc;
    }, {});
    return Object.keys(stats).map(key => ({
      name: key.toUpperCase(),
      value: stats[key],
      color: PLATFORM_COLORS[key] || PLATFORM_COLORS.other
    })).filter(d => d.value > 0);
  }, [filteredData]);

  // --- FORMATTERS ---
  const formatCurrency = (v: number) => new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(v * 1000);

  return (
    <div className="flex h-screen bg-[#F8FAFC] font-sans overflow-hidden">
      {/* SIDEBAR */}
      <AnimatePresence mode="wait">
        {isSidebarOpen && (
          <motion.aside 
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            className="w-72 bg-white border-r border-slate-200 flex flex-col z-50"
          >
            <div className="p-8 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-200">
                  <Activity className="text-white" size={24} />
                </div>
                <span className="text-xl font-bold text-slate-900 tracking-tight">OmniDash</span>
              </div>
              <button onClick={() => setIsSidebarOpen(false)} className="lg:hidden p-2 hover:bg-slate-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <nav className="flex-1 px-4 space-y-1 overflow-y-auto custom-scrollbar">
              <p className="px-4 py-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Menu Chính</p>
              <SidebarItem active={activeTab === 'tổng quan'} onClick={() => setActiveTab('tổng quan')} icon={LayoutDashboard} label="Tổng quan" />
              
              <p className="px-4 pt-6 pb-2 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Kênh Bán Hàng</p>
              <SidebarItem active={activeTab === 'shopee'} onClick={() => setActiveTab('shopee')} icon={ShoppingBag} label="Shopee" color="#EE4D2D" />
              <SidebarItem active={activeTab === 'tiktok'} onClick={() => setActiveTab('tiktok')} icon={Music} label="TikTok Shop" color="#000000" />
              <SidebarItem active={activeTab === 'lazada'} onClick={() => setActiveTab('lazada')} icon={ShoppingCart} label="Lazada" color="#0F146D" />
              <SidebarItem active={activeTab === 'landing page'} onClick={() => setActiveTab('landing page')} icon={Globe} label="Landing Page" color="#10B981" />
            </nav>

            <div className="p-6 border-t border-slate-100">
              <div className="bg-slate-50 rounded-2xl p-4 flex items-center space-x-3">
                <div className="w-10 h-10 bg-slate-200 rounded-full overflow-hidden">
                  <img src="https://picsum.photos/seed/admin/100" alt="User" referrerPolicy="no-referrer" />
                </div>
                <div className="flex-1 overflow-hidden">
                  <p className="text-sm font-bold text-slate-900 truncate">Admin User</p>
                  <p className="text-xs text-slate-500 truncate">admin@omnidash.com</p>
                </div>
                <MoreVertical size={16} className="text-slate-400" />
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* HEADER */}
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-40">
          <div className="flex items-center space-x-4">
            {!isSidebarOpen && (
              <button onClick={() => setIsSidebarOpen(true)} className="p-2 hover:bg-slate-100 rounded-lg transition-colors">
                <Menu size={20} />
              </button>
            )}
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text" 
                placeholder="Tìm kiếm đơn hàng, sản phẩm..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2 bg-slate-100 border-none rounded-xl text-sm w-64 focus:ring-2 focus:ring-blue-500 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <button className="p-2.5 text-slate-500 hover:bg-slate-100 rounded-xl transition-colors relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
            </button>
            <div className="hidden md:flex flex-col items-end mr-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cập nhật lúc</span>
              <span className="text-xs font-bold text-slate-600">{lastUpdated}</span>
            </div>
            <div className="h-8 w-px bg-slate-200 mx-2" />
            <button className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold shadow-lg shadow-blue-200 transition-all">
              <Download size={16} />
              <span className="hidden sm:inline">Xuất báo cáo</span>
            </button>
          </div>
        </header>

        {/* SCROLLABLE CONTENT */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {/* STICKY SUB-HEADER */}
          <div className="sticky top-0 z-30 bg-[#F8FAFC]/80 backdrop-blur-md px-8 py-6 border-b border-slate-200/50">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight capitalize">
                  {activeTab === 'tổng quan' ? 'Báo cáo tổng hợp' : `Kênh ${activeTab}`}
                </h2>
                <div className="flex items-center space-x-2 mt-1 text-slate-500">
                  <Calendar size={14} />
                  <span className="text-xs font-medium">
                    {startDate || '01/01/2024'} - {endDate || '08/02/2024'}
                  </span>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <div className="hidden lg:flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
                  <button onClick={() => setQuickDate(7)} className="px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 rounded-lg transition-all">7 Ngày</button>
                  <button onClick={() => setQuickDate(30)} className="px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 rounded-lg transition-all">30 Ngày</button>
                  <button onClick={() => setQuickDate(90)} className="px-3 py-1.5 text-[10px] font-bold text-slate-600 hover:bg-slate-50 rounded-lg transition-all">90 Ngày</button>
                </div>
                <button 
                  onClick={() => setIsFilterOpen(!isFilterOpen)}
                  className={`flex items-center space-x-2 px-4 py-2 border rounded-xl text-sm font-bold transition-all shadow-sm ${
                    isFilterOpen ? 'bg-blue-600 border-blue-600 text-white shadow-blue-200' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Filter size={16} />
                  <span>{isFilterOpen ? 'Đóng bộ lọc' : 'Bộ lọc nâng cao'}</span>
                </button>
                <button onClick={() => { setLoading(true); resetFilters(); }} className="p-2 bg-white border border-slate-200 rounded-xl text-slate-700 hover:bg-slate-50 transition-all shadow-sm" title="Làm mới">
                  <RefreshCcw size={18} />
                </button>
              </div>
            </div>

            {/* ADVANCED FILTER PANEL (Inside Sticky) */}
            <AnimatePresence>
              {isFilterOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden"
                >
                  <div className="mt-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Trạng thái</label>
                      <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="w-full bg-slate-50 border-none rounded-xl text-sm px-4 py-2.5 focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="All">Tất cả trạng thái</option>
                        {uniqueValues.statuses.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Nguồn traffic</label>
                      <select 
                        value={trafficFilter}
                        onChange={(e) => setTrafficFilter(e.target.value)}
                        className="w-full bg-slate-50 border-none rounded-xl text-sm px-4 py-2.5 focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="All">Tất cả nguồn</option>
                        {uniqueValues.trafficSources.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Danh mục</label>
                      <select 
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="w-full bg-slate-50 border-none rounded-xl text-sm px-4 py-2.5 focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="All">Tất cả danh mục</option>
                        {uniqueValues.categories.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Khoảng ngày</label>
                      <div className="flex items-center space-x-2">
                        <input 
                          type="date" 
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="w-full bg-slate-50 border-none rounded-xl text-[10px] px-2 py-2.5 focus:ring-2 focus:ring-blue-500"
                        />
                        <span className="text-slate-300">-</span>
                        <input 
                          type="date" 
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="w-full bg-slate-50 border-none rounded-xl text-[10px] px-2 py-2.5 focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <div className="lg:col-span-4 flex justify-end">
                      <button 
                        onClick={resetFilters}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700 underline underline-offset-4"
                      >
                        Xóa tất cả bộ lọc
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="p-8 pt-4">
            <AnimatePresence mode="wait">
              {loading ? (
              <motion.div 
                key="loading"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="h-full flex flex-col items-center justify-center"
              >
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-4" />
                <p className="text-slate-500 font-medium animate-pulse">Đang tổng hợp dữ liệu thời gian thực...</p>
              </motion.div>
            ) : (
              <motion.div 
                key="content"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-8"
              >
                {/* PAGE TITLE & FILTERS - REMOVED AS IT IS NOW STICKY ABOVE */}

                {/* SMART INSIGHTS */}
                <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-8 text-white shadow-xl shadow-blue-200 relative overflow-hidden">
                  <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="max-w-2xl">
                      <div className="flex items-center space-x-2 mb-3">
                        <div className="px-2 py-1 bg-white/20 backdrop-blur-md rounded-lg text-[10px] font-bold uppercase tracking-wider">AI Insights</div>
                        <span className="text-blue-100 text-xs font-medium italic">Cập nhật 2 phút trước</span>
                      </div>
                      <h3 className="text-2xl font-bold mb-2">Chào buổi tối, Admin! 👋</h3>
                      <p className="text-blue-100 text-sm leading-relaxed">
                        Dựa trên dữ liệu hiện tại, doanh thu thuần của bạn đang <span className="font-bold text-emerald-300">tăng 12%</span> so với tuần trước. 
                        Kênh <span className="font-bold text-white">TikTok Shop</span> đang có tỷ lệ chuyển đổi cao nhất. 
                        Bạn nên cân nhắc tăng ngân sách quảng cáo cho chiến dịch <span className="font-bold text-white">CMP446</span>.
                      </p>
                    </div>
                    <button className="px-6 py-3 bg-white text-blue-600 rounded-2xl font-bold text-sm hover:bg-blue-50 transition-all shadow-lg">
                      Xem chi tiết gợi ý
                    </button>
                  </div>
                  {/* Decorative circles */}
                  <div className="absolute -right-20 -top-20 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
                  <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl" />
                </div>

                {/* KPI GRID */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  <KPICard title="Tổng GMV" value={formatCurrency(kpis.gmv)} icon={DollarSign} color="blue" trend="+12.5%" />
                  <KPICard title="Tổng NMV" value={formatCurrency(kpis.nmv)} icon={Wallet} color="indigo" trend="+10.2%" />
                  <KPICard title="Doanh thu thuần" value={formatCurrency(kpis.netRev)} icon={TrendingUp} color="emerald" trend="+8.4%" />
                  <KPICard title="Tỷ lệ Trả hàng" value={`${kpis.returnRate.toFixed(1)}%`} icon={Percent} color="red" trend="-2.1%" inverse />
                </div>

                {/* FINANCIAL BREAKDOWN */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <FinancialCard title="Phí sàn (Platform)" value={formatCurrency(kpis.platformFee)} color="orange" />
                  <FinancialCard title="Hoa hồng (Commission)" value={formatCurrency(kpis.commissionFee)} color="purple" />
                  <FinancialCard title="Khuyến mãi (Discount)" value={formatCurrency(kpis.discount)} color="pink" />
                </div>

                {/* CHARTS SECTION */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* MAIN TREND CHART */}
                  <div className="lg:col-span-2 bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <div className="flex items-center justify-between mb-8">
                      <h3 className="text-lg font-bold text-slate-900">Xu hướng tăng trưởng</h3>
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 rounded-full bg-blue-500" />
                          <span className="text-xs font-bold text-slate-500">GMV</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <div className="w-3 h-3 rounded-full bg-emerald-500" />
                          <span className="text-xs font-bold text-slate-500">Net Revenue</span>
                        </div>
                      </div>
                    </div>
                    <div className="h-[350px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="colorGmv" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#3B82F6" stopOpacity={0}/>
                            </linearGradient>
                            <linearGradient id="colorNet" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10B981" stopOpacity={0.1}/>
                              <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
                          <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 11}} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{fill: '#94A3B8', fontSize: 11}} tickFormatter={(v) => `${(v/1000).toFixed(0)}M`} />
                          <Tooltip content={<CustomTooltip formatter={formatCurrency} />} />
                          <Area type="monotone" dataKey="gmv" name="GMV" stroke="#3B82F6" strokeWidth={3} fillOpacity={1} fill="url(#colorGmv)" />
                          <Area type="monotone" dataKey="netRev" name="Net Revenue" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorNet)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* PIE CHART */}
                  <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900 mb-8">Tỷ trọng theo kênh</h3>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            cx="50%"
                            cy="50%"
                            innerRadius={70}
                            outerRadius={90}
                            paddingAngle={8}
                            dataKey="value"
                            stroke="none"
                          >
                            {pieData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip formatter={formatCurrency} />} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-4 space-y-3">
                      {pieData.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <div className="flex items-center space-x-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                            <span className="text-xs font-bold text-slate-600 capitalize">{item.name}</span>
                          </div>
                          <span className="text-xs font-bold text-slate-900">{((item.value / kpis.gmv) * 100).toFixed(1)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* DATA TABLE */}
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-8 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">Chi tiết giao dịch</h3>
                      <p className="text-sm text-slate-500">Hiển thị {filteredData.length} đơn hàng gần nhất</p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-bold transition-all">Tất cả</button>
                      <button className="px-4 py-2 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all">Thành công</button>
                      <button className="px-4 py-2 text-slate-500 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all">Đã trả</button>
                    </div>
                  </div>
                  <div className="overflow-x-auto custom-scrollbar">
                    {filteredData.length === 0 ? (
                      <div className="p-20 flex flex-col items-center justify-center text-slate-400">
                        <AlertCircle size={48} className="mb-4 opacity-20" />
                        <p className="font-medium">Không tìm thấy dữ liệu phù hợp với bộ lọc</p>
                        <button onClick={resetFilters} className="mt-4 text-blue-600 font-bold text-sm hover:underline">Xóa bộ lọc</button>
                      </div>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50/50 border-b border-slate-100">
                            <th 
                              className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors"
                              onClick={() => setSortConfig({ key: 'order_id', direction: sortConfig.key === 'order_id' && sortConfig.direction === 'asc' ? 'desc' : 'asc' })}
                            >
                              Đơn hàng {sortConfig.key === 'order_id' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                            </th>
                            <th 
                              className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors"
                              onClick={() => setSortConfig({ key: 'order_date', direction: sortConfig.key === 'order_date' && sortConfig.direction === 'asc' ? 'desc' : 'asc' })}
                            >
                              Kênh / Trạng thái {sortConfig.key === 'order_date' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                            </th>
                            <th 
                              className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right cursor-pointer hover:text-blue-600 transition-colors"
                              onClick={() => setSortConfig({ key: 'gmv', direction: sortConfig.key === 'gmv' && sortConfig.direction === 'asc' ? 'desc' : 'asc' })}
                            >
                              GMV {sortConfig.key === 'gmv' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                            </th>
                            <th className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right">Chi phí / KM</th>
                            <th 
                              className="px-8 py-4 text-[10px] font-bold text-slate-400 uppercase tracking-widest text-right cursor-pointer hover:text-blue-600 transition-colors"
                              onClick={() => setSortConfig({ key: 'net_revenue', direction: sortConfig.key === 'net_revenue' && sortConfig.direction === 'asc' ? 'desc' : 'asc' })}
                            >
                              Doanh thu thuần {sortConfig.key === 'net_revenue' && (sortConfig.direction === 'asc' ? '↑' : '↓')}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-50">
                          {paginatedData.map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50/50 transition-colors group">
                              <td className="px-8 py-5">
                                <div className="flex flex-col">
                                  <span className="text-sm font-bold text-slate-900">{row.order_id}</span>
                                  <span className="text-xs text-slate-500">{row.order_date}</span>
                                </div>
                              </td>
                              <td className="px-8 py-5">
                                <div className="flex items-center space-x-3">
                                  <div className="w-8 h-8 rounded-lg flex items-center justify-center border border-slate-100 shadow-sm">
                                    {row._platform === 'shopee' && <ShoppingBag size={14} className="text-[#EE4D2D]" />}
                                    {row._platform === 'tiktok' && <Music size={14} className="text-black" />}
                                    {row._platform === 'lazada' && <ShoppingCart size={14} className="text-[#0F146D]" />}
                                    {row._platform === 'landing page' && <Globe size={14} className="text-[#10B981]" />}
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-bold text-slate-700 capitalize">{row.channel}</span>
                                    <span className={`text-[10px] font-bold uppercase tracking-tighter ${
                                      row.order_status === 'Completed' ? 'text-emerald-600' : 
                                      row.order_status === 'Returned' ? 'text-red-600' : 'text-amber-600'
                                    }`}>
                                      {row.order_status}
                                    </span>
                                  </div>
                                </div>
                              </td>
                              <td className="px-8 py-5 text-right">
                                <span className="text-sm font-bold text-slate-900">{formatCurrency(row.gmv)}</span>
                              </td>
                              <td className="px-8 py-5 text-right">
                                <div className="flex flex-col">
                                  <span className="text-xs font-medium text-slate-500">Phí: {formatCurrency(row.platform_fee + row.commission_fee)}</span>
                                  <span className="text-xs font-medium text-pink-500">KM: {formatCurrency(row.total_discount)}</span>
                                </div>
                              </td>
                              <td className="px-8 py-5 text-right">
                                <span className="text-sm font-bold text-emerald-600">{formatCurrency(row.net_revenue)}</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                  <div className="p-6 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
                    <p className="text-xs font-medium text-slate-500">
                      Hiển thị {paginatedData.length} trên {filteredData.length} giao dịch
                    </p>
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="p-2 hover:bg-slate-200 rounded-lg disabled:opacity-30 transition-colors"
                      >
                        <ChevronRight size={16} className="rotate-180" />
                      </button>
                      
                      {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                        const pageNum = i + 1;
                        return (
                          <button 
                            key={pageNum}
                            onClick={() => setCurrentPage(pageNum)}
                            className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                              currentPage === pageNum ? 'bg-blue-600 text-white shadow-md' : 'hover:bg-slate-200 text-slate-600'
                            }`}
                          >
                            {pageNum}
                          </button>
                        );
                      })}
                      
                      {totalPages > 5 && <span className="text-slate-400 text-xs">...</span>}
                      
                      <button 
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="p-2 hover:bg-slate-200 rounded-lg disabled:opacity-30 transition-colors"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </main>
  </div>
);
}

function SidebarItem({ active, onClick, icon: Icon, label, color }: any) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center justify-between px-4 py-3 rounded-xl transition-all group ${
        active 
          ? 'bg-blue-600 text-white shadow-lg shadow-blue-200' 
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-900'
      }`}
    >
      <div className="flex items-center space-x-3">
        <Icon size={18} style={{ color: active ? 'white' : color }} className={active ? '' : 'opacity-70'} />
        <span className="text-sm font-bold">{label}</span>
      </div>
      {active && <ChevronRight size={14} />}
    </button>
  );
}

function KPICard({ title, value, icon: Icon, color, trend, inverse }: any) {
  const colors: any = {
    blue: 'bg-blue-50 text-blue-600',
    indigo: 'bg-indigo-50 text-indigo-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    red: 'bg-red-50 text-red-600'
  };

  const isUp = trend.startsWith('+');
  const isPositive = inverse ? !isUp : isUp;

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md transition-all group">
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-2xl ${colors[color]} transition-transform group-hover:scale-110`}>
          <Icon size={24} />
        </div>
        <div className={`flex items-center space-x-1 px-2 py-1 rounded-lg text-[10px] font-bold ${isPositive ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
          {isUp ? <ArrowUpRight size={12} /> : <ArrowDownRight size={12} />}
          <span>{trend}</span>
        </div>
      </div>
      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-1">{title}</p>
      <h3 className="text-2xl font-bold text-slate-900">{value}</h3>
    </div>
  );
}

function FinancialCard({ title, value, color }: any) {
  const colors: any = {
    orange: 'bg-orange-500',
    purple: 'bg-purple-500',
    pink: 'bg-pink-500'
  };

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center space-x-4">
      <div className={`w-1.5 h-10 rounded-full ${colors[color]}`} />
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-0.5">{title}</p>
        <p className="text-xl font-bold text-slate-900">{value}</p>
      </div>
    </div>
  );
}

