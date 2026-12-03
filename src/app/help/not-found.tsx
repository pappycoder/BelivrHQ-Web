import Link from "next/link";
import { Button } from "@/components/ui/button";
import { StatusPage } from "@/components/shared/status-page";
export default function HelpNotFound() {
  return <StatusPage compact kind="missing" title="We couldn’t find that guide" description="The link may have changed. Search the Help Centre to find the task you need." action={<Button asChild><Link href="/help">Browse the Help Centre</Link></Button>} />;
}
