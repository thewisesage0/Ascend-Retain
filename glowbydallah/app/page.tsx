import { Home } from "@/components/home";
import { isDemo } from "@/lib/checkout";

export default function Page() {
  return <Home demo={isDemo()} />;
}
