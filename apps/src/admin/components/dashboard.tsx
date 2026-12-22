import { CategoryRankChart } from "@/src/admin/components/category-rank-chart";
import { QuickActions } from "@/src/admin/components/quick-actions";
import { RefundReturnRateChart } from "@/src/admin/components/refund-return-rate-chart";
import { RevenueChart } from "@/src/admin/components/revenue-chart";
import { DashboardStats } from "@/src/admin/components/stats";

export function Dashboard() {
	return (
		<div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
			<DashboardStats />
			<RevenueChart />
			<RefundReturnRateChart />
			<CategoryRankChart />
			<QuickActions />
		</div>
	);
}
