"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { poreDistribution } from "@/lib/demo-data";

export function PoreDistributionChart() {
  return (
    <div className="h-[238px] w-full" aria-label="孔隙等效直径分布图">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={poreDistribution} margin={{ top: 12, right: 6, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="currentDistribution" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0f8b80" stopOpacity={0.3} />
              <stop offset="100%" stopColor="#0f8b80" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#e8e9e5" vertical={false} strokeDasharray="3 3" />
          <XAxis
            dataKey="range"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#777b76", fontSize: 11 }}
            dy={8}
            unit=" µm"
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "#92958f", fontSize: 10 }}
            tickFormatter={(value: number) => `${Math.round(value / 1000)}k`}
          />
          <Tooltip
            cursor={{ stroke: "#b9bcb6", strokeWidth: 1 }}
            contentStyle={{
              border: "1px solid #e1e3de",
              borderRadius: 6,
              boxShadow: "0 8px 28px rgba(20, 27, 24, 0.1)",
              fontSize: 12,
            }}
            formatter={(value, name) => [
              Number(value).toLocaleString("zh-CN"),
              name === "count" ? "当前批次" : "参考基线",
            ]}
            labelFormatter={(label) => `孔径 ${label} µm`}
          />
          <Area
            type="monotone"
            dataKey="baseline"
            stroke="#a9ada6"
            strokeWidth={1.4}
            strokeDasharray="5 4"
            fill="transparent"
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke="#0f8b80"
            strokeWidth={2.1}
            fill="url(#currentDistribution)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
