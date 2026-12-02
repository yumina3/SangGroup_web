import StatCard from "@/components/dashboard/StatCard";

/**
 * Kartu ringkasan admin memakai komponen yang sama dengan dashboard agen agar
 * tipografi, jarak, dan ketebalan garis konsisten di seluruh portal.
 */
export default function SummaryCard(props) {
  return <StatCard {...props} />;
}
