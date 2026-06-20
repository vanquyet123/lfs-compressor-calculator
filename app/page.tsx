'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, addDoc, query, orderBy, limit, onSnapshot, Timestamp } from 'firebase/firestore';
import { calculateRegressionPower, calculateTheoreticalPower } from '@/lib/calculations';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, TrendingUp, Clock } from 'lucide-react';

interface CalculationRecord {
  id: string;
  created_at: Timestamp;
  flow_rate: number;
  suction_temp: number;
  suction_press: number;
  discharge_temp: number;
  discharge_press: number;
  efficiency: number;
  asv_opening: number;
  power_actual: number;
  power_regression: number;
  power_theory: number;
  error_regression: number;
  error_theory: number;
}

export default function CompressorCalculator() {
  const [inputs, setInputs] = useState({
    flowRate: 5.5,
    suctionTemp: 38,
    suctionPress: 6.5,
    dischargeTemp: 95,
    dischargePress: 75,
    efficiency: 78,
    asvOpening: 5,
    powerActual: 2650,
  });

  const [results, setResults] = useState<any>(null);
  const [history, setHistory] = useState<CalculationRecord[]>([]);
  const [saving, setSaving] = useState(false);

  // Lắng nghe 10 kết quả gần nhất từ Firebase
  useEffect(() => {
    const q = query(
      collection(db, 'calculation_history'),
      orderBy('created_at', 'desc'),
      limit(10)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const records: CalculationRecord[] = [];
      snapshot.forEach((doc) => {
        records.push({ id: doc.id, ...doc.data() } as CalculationRecord);
      });
      setHistory(records.reverse());
    });

    return () => unsubscribe();
  }, []);

  const handleCalculate = async () => {
    const { flowRate, suctionTemp, suctionPress, dischargeTemp, dischargePress, efficiency, asvOpening, powerActual } = inputs;

    const powerRegression = calculateRegressionPower(flowRate, suctionTemp, suctionPress, dischargeTemp, dischargePress, efficiency, asvOpening);
    const powerTheory = calculateTheoreticalPower(flowRate, suctionTemp, suctionPress, dischargePress, efficiency);

    const errorRegression = Math.abs((powerActual - powerRegression) / powerActual) * 100;
    const errorTheory = Math.abs((powerActual - powerTheory) / powerActual) * 100;

    const newResults = {
      powerRegression: Math.round(powerRegression * 10) / 10,
      powerTheory: Math.round(powerTheory * 10) / 10,
      errorRegression: Math.round(errorRegression * 100) / 100,
      errorTheory: Math.round(errorTheory * 100) / 100,
      statusRegression: errorRegression <= 6 ? 'ĐẠT' : 'KHÔNG ĐẠT',
      statusTheory: errorTheory <= 6 ? 'ĐẠT' : 'KHÔNG ĐẠT',
    };

    setResults(newResults);
    await saveToHistory(newResults);
  };

  const saveToHistory = async (calcResults: any) => {
    setSaving(true);
    try {
      await addDoc(collection(db, 'calculation_history'), {
        flow_rate: inputs.flowRate,
        suction_temp: inputs.suctionTemp,
        suction_press: inputs.suctionPress,
        discharge_temp: inputs.dischargeTemp,
        discharge_press: inputs.dischargePress,
        efficiency: inputs.efficiency,
        asv_opening: inputs.asvOpening,
        power_actual: inputs.powerActual,
        power_regression: calcResults.powerRegression,
        power_theory: calcResults.powerTheory,
        error_regression: calcResults.errorRegression,
        error_theory: calcResults.errorTheory,
        created_at: Timestamp.now(),
      });
    } catch (error: any) {
      console.error("Lỗi khi lưu vào Firebase:", error);
      alert("Lỗi khi lưu lịch sử: " + error.message);
    } finally {
      setSaving(false); // ← Luôn reset nút
    }
  };

  const handleInputChange = (field: string, value: string) => {
    setInputs(prev => ({ ...prev, [field]: parseFloat(value) || 0 }));
  };

  // Dữ liệu cho biểu đồ
  const chartData = history.map((record) => ({
    time: new Date(record.created_at.toDate()).toLocaleTimeString('vi-VN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    }),
    'Công suất Thực tế': record.power_actual,
    'Công suất Hồi Quy': record.power_regression,
    'Công suất Lý Thuyết': record.power_theory,
  }));

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center gap-3">
          <div className="p-2 bg-blue-600 rounded-lg">
            <Activity className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Phần Mềm Đánh Giá Công Suất Máy Nén LFS</h1>
            <p className="text-sm text-slate-400">LFS Compressor Power Calculator</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Form + Kết quả */}
        <div className="grid lg:grid-cols-5 gap-8">
          {/* Form nhập liệu */}
          <div className="lg:col-span-3 bg-slate-900 rounded-2xl p-6 border border-slate-800">
            <h2 className="text-xl font-semibold mb-6 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-blue-400" /> Thông Số Đầu Vào
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
              {Object.keys(inputs).map((key) => {
                const unitMap: any = {
                  flowRate: 'MMSCMD', suctionTemp: '°C', suctionPress: 'barg',
                  dischargeTemp: '°C', dischargePress: 'barg', efficiency: '%',
                  asvOpening: '%', powerActual: 'kW'
                };
                return (
                  <div key={key}>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5 capitalize">
                      {key.replace(/([A-Z])/g, ' $1')}
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={inputs[key as keyof typeof inputs]}
                        onChange={(e) => handleInputChange(key, e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus:outline-none focus:border-blue-500"
                      />
                      <span className="absolute right-4 top-3.5 text-xs text-slate-400">{unitMap[key]}</span>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              onClick={handleCalculate}
              disabled={saving}
              className="mt-8 w-full bg-blue-600 hover:bg-blue-700 py-4 rounded-2xl font-semibold flex items-center justify-center gap-2 disabled:opacity-50 transition-all"
            >
              {saving ? 'Đang lưu vào lịch sử...' : 'Tính Công Suất & Lưu Lịch Sử'}
            </button>
          </div>

          {/* Kết quả */}
          <div className="lg:col-span-2 space-y-4">
            {results ? (
              <>
                <ResultCard title="Phương Trình Hồi Quy" results={results} type="regression" />
                <ResultCard title="Công Suất Lý Thuyết (GC)" results={results} type="theory" />
              </>
            ) : (
              <div className="h-full flex items-center justify-center bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-slate-400">
                Nhập thông số và nhấn nút Tính Công Suất
              </div>
            )}
          </div>
        </div>

        {/* Biểu đồ */}
        {history.length >= 2 && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-400" /> Biểu đồ Xu hướng Công Suất
            </h2>
            <div className="h-[380px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="time" stroke="#64748b" />
                  <YAxis stroke="#64748b" />
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: 'none', color: '#fff' }} />
                  <Legend />
                  <Line type="monotone" dataKey="Công suất Thực tế" stroke="#f59e0b" strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="Công suất Hồi Quy" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} />
                  <Line type="monotone" dataKey="Công suất Lý Thuyết" stroke="#10b981" strokeWidth={3} dot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Bảng Lịch sử */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-4">
            <Clock className="w-5 h-5 text-sky-400" />
            <h2 className="text-xl font-semibold">Lịch Sử 10 Kết Quả Gần Nhất</h2>
          </div>

          {history.length === 0 ? (
            <p className="text-slate-400 text-center py-8">Chưa có dữ liệu. Hãy tính toán vài lần để xem lịch sử.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-700 text-left text-slate-400">
                    <th className="py-3 px-2">Thời gian</th>
                    <th className="px-2">m (MMSCMD)</th>
                    <th className="px-2">P Thực tế</th>
                    <th className="px-2">P Hồi Quy</th>
                    <th className="px-2">P Lý Thuyết</th>
                    <th className="px-2">Sai số HQ</th>
                    <th className="px-2">Sai số GC</th>
                  </tr>
                </thead>
                <tbody>
                  {history.slice().reverse().map((record, idx) => (
                    <tr key={idx} className="border-b border-slate-800 hover:bg-slate-800/50">
                      <td className="py-2.5 px-2 text-xs text-slate-400">
                        {new Date(record.created_at.toDate()).toLocaleTimeString('vi-VN')}
                      </td>
                      <td className="px-2">{record.flow_rate}</td>
                      <td className="px-2 font-medium text-amber-400">{record.power_actual}</td>
                      <td className="px-2">{record.power_regression}</td>
                      <td className="px-2">{record.power_theory}</td>
                      <td className={`px-2 font-semibold ${record.error_regression <= 6 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {record.error_regression.toFixed(1)}%
                      </td>
                      <td className={`px-2 font-semibold ${record.error_theory <= 6 ? 'text-emerald-400' : 'text-red-400'}`}>
                        {record.error_theory.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

// Component Result Card
function ResultCard({ title, results, type }: { title: string; results: any; type: 'regression' | 'theory' }) {
  const isRegression = type === 'regression';
  const power = isRegression ? results.powerRegression : results.powerTheory;
  const error = isRegression ? results.errorRegression : results.errorTheory;
  const status = isRegression ? results.statusRegression : results.statusTheory;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
      <h3 className="font-semibold mb-3">{title}</h3>
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span>Công suất:</span> 
          <strong className="text-2xl">{power} <span className="text-sm">kW</span></strong>
        </div>
        <div className="flex justify-between">
          <span>Sai số:</span> 
          <span className={error <= 6 ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
            {error}%
          </span>
        </div>
        <div className={`mt-3 text-center py-2 rounded-xl font-bold ${status === 'ĐẠT' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'}`}>
          {status}
        </div>
      </div>
    </div>
  );
}