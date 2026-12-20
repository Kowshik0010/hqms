import { useEffect, useState } from "react";
import { Card } from "primereact/card";
import { Chart } from "primereact/chart";
import { Dropdown } from "primereact/dropdown";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { useApi } from "../hooks/useApi";
import { ENDPOINTS } from "../api/endpoints";
import { useLoader } from "../hooks/useLoader";

export default function AnalyticsDashboard() {
  const { get } = useApi();
  const { showLoader, hideLoader } = useLoader();
  const [data, setData] = useState<any>(null);

  // Filters
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const years = [
    { label: `${currentYear}`, value: currentYear },
    { label: `${currentYear - 1}`, value: currentYear - 1 },
  ];

  const months = [
    { label: "Whole Year", value: null },
    { label: "Jan", value: 1 },
    { label: "Feb", value: 2 },
    { label: "Mar", value: 3 },
    { label: "Apr", value: 4 },
    { label: "May", value: 5 },
    { label: "Jun", value: 6 },
    { label: "Jul", value: 7 },
    { label: "Aug", value: 8 },
    { label: "Sep", value: 9 },
    { label: "Oct", value: 10 },
    { label: "Nov", value: 11 },
    { label: "Dec", value: 12 },
  ];

  const fetchStats = async () => {
    try {
      showLoader();
      let url = `${ENDPOINTS.ANALYTICS_STATS}?year=${selectedYear}`;
      if (selectedMonth !== null) url += `&month=${selectedMonth}`;
      const res = await get(url);
      setData(res.data);
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    } finally {
      hideLoader();
    }
  };

  useEffect(() => {
    fetchStats();
  }, [selectedYear, selectedMonth]);

  if (!data) return <div className="p-5">Loading analytics...</div>;

  const { stats, department_revenue, revenue_trend, trend_label } = data;

  const trendChartData = {
    labels: revenue_trend.map((t: any) => t.label),
    datasets: [
      {
        label: trend_label,
        data: revenue_trend.map((t: any) => t.revenue),
        backgroundColor: "rgba(34, 197, 94, 0.7)",
        borderColor: "rgb(34, 197, 94)",
        borderWidth: 2,
        borderRadius: 5,
      },
    ],
  };

  const deptChartData = {
    labels: department_revenue.map((d: any) => d.department),
    datasets: [
      {
        label: "Dept Revenue",
        data: department_revenue.map((d: any) => d.revenue),
        backgroundColor: "rgba(59, 130, 246, 0.7)",
        borderColor: "rgb(59, 130, 246)",
        borderWidth: 2,
        borderRadius: 5,
      },
    ],
  };

  const commonOptions = {
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      x: {
        ticks: {
          font: { size: 10, weight: "700" },
          color: "#334155",
          maxRotation: selectedMonth ? 45 : 0,
        },
      },
      y: {
        beginAtZero: true,
        ticks: {
          font: { size: 10 },
          color: "#334155",
          callback: (v: any) => "₹" + v.toLocaleString(),
        },
      },
    },
  };

  return (
    <div className="p-6 space-y-8 bg-slate-50 min-h-screen">
      {/* HEADER */}
      <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-md">
        <div>
          <h1 className="m-0 text-2xl font-black text-slate-800 tracking-tight">
            Finance Dashboard
          </h1>
          <p className="text-[11px] text-slate-400 font-bold uppercase tracking-widest mt-1">
            Lifeline Care
          </p>
        </div>
        <div className="flex gap-4">
          <Dropdown
            value={selectedYear}
            options={years}
            optionLabel="label"
            optionValue="value"
            onChange={(e) => setSelectedYear(e.value)}
            className="w-32 text-sm font-bold shadow-sm"
          />
          <Dropdown
            value={selectedMonth}
            options={months}
            optionLabel="label"
            optionValue="value"
            onChange={(e) => setSelectedMonth(e.value)}
            className="w-40 text-sm font-bold shadow-sm"
          />
        </div>
      </div>

      {/* KPI */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card className="shadow-md border-l-8 border-l-blue-500 rounded-2xl bg-white p-4">
          <div className="text-slate-400 text-xs font-black uppercase mb-1">
            Total Patients for Period
          </div>
          <div className="text-4xl font-black text-slate-800">
            {stats.today_patients.toLocaleString()}
          </div>
        </Card>
        <Card className="shadow-md border-l-8 border-l-green-500 rounded-2xl bg-white p-4">
          <div className="text-slate-400 text-xs font-black uppercase mb-1">
            Total Revenue Collected
          </div>
          <div className="text-4xl font-black text-green-600">
            ₹{stats.revenue_today.toLocaleString()}
          </div>
        </Card>
      </div>

      {/* CHARTS + TABLES (SIDE BY SIDE) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-12">
        {/* TREND CARD */}
        <Card className="shadow-lg border-none rounded-2xl bg-white">
          <h3 className="m-0 text-slate-800 font-bold mb-6 flex items-center gap-2">
            <i className="pi pi-chart-line text-green-500"></i> {trend_label}
          </h3>
          <div className="h-[500px]">
            <Chart
              type="bar"
              data={trendChartData}
              options={commonOptions}
              height="500"
            />
          </div>
          <div className="mt-8">
            <h4 className="text-xs font-black text-slate-400 uppercase mb-3 px-2">
              Data Breakdown
            </h4>
            <DataTable
              value={revenue_trend.filter((t: any) => t.revenue > 0)}
              size="small"
              scrollable
              scrollHeight="250px"
              className="text-xs"
            >
              <Column
                field="label"
                header="Date / Month"
                className="font-bold w-1/2"
              />
              <Column
                field="revenue"
                header="Revenue"
                body={(row) => (
                  <span className="text-green-600 font-bold">
                    ₹{row.revenue.toLocaleString()}
                  </span>
                )}
              />
            </DataTable>
          </div>
        </Card>

        {/* DEPT CARD */}
        <Card className="shadow-lg border-none rounded-2xl bg-white">
          <h3 className="m-0 text-slate-800 font-bold mb-6 flex items-center gap-2">
            <i className="pi pi-building text-blue-500"></i> Revenue: Dept Wise
          </h3>
          <div className="h-[500px]">
            <Chart
              type="bar"
              data={deptChartData}
              options={commonOptions}
              height="500"
            />
          </div>
          <div className="mt-8">
            <h4 className="text-xs font-black text-slate-400 uppercase mb-3 px-2">
              Department Breakdown
            </h4>
            <DataTable
              value={department_revenue}
              size="small"
              className="text-xs"
            >
              <Column
                field="department"
                header="Department"
                className="font-bold w-1/2"
              />
              <Column
                field="revenue"
                header="Total Revenue"
                body={(row) => (
                  <span className="text-blue-600 font-bold">
                    ₹{row.revenue.toLocaleString()}
                  </span>
                )}
              />
            </DataTable>
          </div>
        </Card>
      </div>
    </div>
  );
}
